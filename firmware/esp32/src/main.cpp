#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <math.h>
#include "secrets.h"

// Firmware de referência: ESP32 + ultrassônico + pluviômetro reed switch.
// Valide pinagem, tensão lógica, altura de montagem e calibração antes de ligar.

constexpr uint8_t TRIG_PIN = 5;
constexpr uint8_t ECHO_PIN = 18;
constexpr uint8_t RAIN_PIN = 27;
constexpr float SENSOR_MOUNT_HEIGHT_M = 2.50f; // Sensor até o plano de referência.
constexpr float MM_PER_RAIN_TIP = 0.2794f;     // Calibrar com o pluviômetro instalado.
constexpr unsigned long DEFAULT_READ_INTERVAL_MS = 10000UL;
constexpr unsigned long WIFI_RETRY_MS = 10000UL;
constexpr unsigned long MQTT_RETRY_MS = 5000UL;
constexpr unsigned long RAIN_DEBOUNCE_MS = 80UL;

#ifndef MQTT_TOPIC_PREFIX
#define MQTT_TOPIC_PREFIX "vigia"
#endif

WiFiClient networkClient;
PubSubClient mqttClient(networkClient);
volatile uint32_t rainTipsSinceBoot = 0;
volatile unsigned long lastRainDebounceMs = 0;
unsigned long readIntervalMs = DEFAULT_READ_INTERVAL_MS;
unsigned long lastPublishMs = 0;
unsigned long lastWifiAttemptMs = 0;
unsigned long lastMqttAttemptMs = 0;
bool wifiAttempted = false;
bool mqttAttempted = false;

String telemetryTopic() { return String(MQTT_TOPIC_PREFIX) + "/devices/" + DEVICE_ID + "/telemetry"; }
String statusTopic() { return String(MQTT_TOPIC_PREFIX) + "/devices/" + DEVICE_ID + "/status"; }
String commandTopic() { return String(MQTT_TOPIC_PREFIX) + "/devices/" + DEVICE_ID + "/commands"; }

void IRAM_ATTR onRainTip() {
  const unsigned long now = millis();
  if (now - lastRainDebounceMs >= RAIN_DEBOUNCE_MS) {
    rainTipsSinceBoot++;
    lastRainDebounceMs = now;
  }
}

float readDistanceMeters() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(3);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  // Timeout evita bloquear o ciclo se o sensor não responder.
  const unsigned long duration = pulseIn(ECHO_PIN, HIGH, 35000UL);
  if (duration == 0) return NAN;
  const float distanceM = (duration * 0.000343f) / 2.0f;
  if (!isfinite(distanceM) || distanceM < 0.02f || distanceM >= SENSOR_MOUNT_HEIGHT_M) return NAN;
  return distanceM;
}

void publishStatus(const char* status) {
  if (!mqttClient.connected()) return;
  JsonDocument doc;
  doc["deviceId"] = DEVICE_ID;
  doc["status"] = status;
  doc["firmware"] = "0.2.0";
  doc["uptimeSeconds"] = millis() / 1000UL;
  doc["readIntervalSeconds"] = readIntervalMs / 1000UL;
  char buffer[320];
  const size_t length = serializeJson(doc, buffer, sizeof(buffer));
  if (!mqttClient.publish(statusTopic().c_str(), buffer, length, true)) {
    Serial.println("[MQTT] Falha ao publicar status.");
  }
}

void handleCommand(char* topic, byte* payload, unsigned int length) {
  (void)topic;
  if (length == 0 || length > 512) {
    Serial.println("[CMD] Payload fora do limite; ignorado.");
    return;
  }

  JsonDocument command;
  const DeserializationError error = deserializeJson(command, payload, length);
  if (error) {
    Serial.printf("[CMD] JSON inválido: %s\n", error.c_str());
    return;
  }

  const char* name = command["command"] | "";
  if (strcmp(name, "request_status") == 0) {
    publishStatus("online");
  } else if (strcmp(name, "set_read_interval") == 0) {
    const unsigned long requested = command["payload"]["seconds"] | 0UL;
    if (requested >= 5 && requested <= 300) {
      readIntervalMs = requested * 1000UL;
      publishStatus("configuration_updated");
      Serial.printf("[CFG] Intervalo atualizado para %lu s.\n", requested);
    } else {
      Serial.println("[CFG] Intervalo recusado: permitido entre 5 e 300 segundos.");
    }
  } else if (strcmp(name, "reboot") == 0) {
    publishStatus("reboot_scheduled");
    Serial.println("[CMD] Reinicialização solicitada pelo backend autorizado.");
    delay(300);
    ESP.restart();
  } else {
    Serial.println("[CMD] Comando desconhecido; ignorado.");
  }
  // Atuadores, bombas, comportas e OTA não são expostos neste firmware de referência.
}

void connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  const unsigned long now = millis();
  if (wifiAttempted && now - lastWifiAttemptMs < WIFI_RETRY_MS) return;
  wifiAttempted = true;
  lastWifiAttemptMs = now;
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  Serial.printf("[WiFi] Tentando conectar à rede %s...\n", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

void connectMqtt() {
  if (mqttClient.connected() || WiFi.status() != WL_CONNECTED) return;
  const unsigned long now = millis();
  if (mqttAttempted && now - lastMqttAttemptMs < MQTT_RETRY_MS) return;
  mqttAttempted = true;
  lastMqttAttemptMs = now;

  const String clientId = String(DEVICE_ID) + "-" + String((uint32_t)ESP.getEfuseMac(), HEX);
  const String willPayload = String("{\"deviceId\":\"") + DEVICE_ID + "\",\"status\":\"offline\",\"firmware\":\"0.2.0\"}";
  Serial.printf("[MQTT] Conectando ao broker %s:%u...\n", MQTT_HOST, MQTT_PORT);
  if (mqttClient.connect(clientId.c_str(), MQTT_USERNAME, MQTT_PASSWORD,
                         statusTopic().c_str(), 1, true, willPayload.c_str())) {
    mqttClient.subscribe(commandTopic().c_str(), 1);
    publishStatus("online");
    Serial.println("[MQTT] Conectado; tópico de comandos inscrito.");
  } else {
    Serial.printf("[MQTT] Falha na conexão. Código PubSubClient: %d. Nova tentativa em %lu ms.\n", mqttClient.state(), MQTT_RETRY_MS);
  }
}

void publishTelemetry() {
  if (!mqttClient.connected()) return;
  const float distanceM = readDistanceMeters();
  const bool distanceValid = isfinite(distanceM);
  const float waterLevelM = distanceValid ? SENSOR_MOUNT_HEIGHT_M - distanceM : NAN;

  uint32_t rainTips;
  noInterrupts();
  rainTips = rainTipsSinceBoot;
  interrupts();

  JsonDocument doc;
  doc["deviceId"] = DEVICE_ID;
  doc["firmware"] = "0.2.0";
  doc["sensorStatus"] = distanceValid ? "ok" : "invalid_reading";
  if (distanceValid) doc["waterLevelM"] = waterLevelM; else doc["waterLevelM"] = nullptr;
  if (distanceValid) doc["distanceM"] = distanceM; else doc["distanceM"] = nullptr;
  doc["rainTipsSinceBoot"] = rainTips;
  // Esta versão não possui RTC/NTP nem janela móvel persistente de 24 h.
  // Portanto publica explicitamente acumulado desde boot e NÃO publica rainfall24hMm.
  doc["rainfallSinceBootMm"] = rainTips * MM_PER_RAIN_TIP;
  doc["batteryPct"] = nullptr; // Sem circuito de medição de bateria especificado.
  doc["rssiDbm"] = WiFi.RSSI();
  doc["uptimeSeconds"] = millis() / 1000UL;
  doc["readIntervalSeconds"] = readIntervalMs / 1000UL;

  char buffer[512];
  const size_t length = serializeJson(doc, buffer, sizeof(buffer));
  if (!mqttClient.publish(telemetryTopic().c_str(), buffer, length, false)) {
    Serial.println("[MQTT] Falha ao publicar telemetria; pacote não confirmado pelo cliente.");
  } else {
    Serial.printf("[TEL] nível=%s | chuva desde boot=%.1f mm | RSSI=%d dBm\n",
                  distanceValid ? String(waterLevelM, 2).c_str() : "N/D",
                  rainTips * MM_PER_RAIN_TIP, WiFi.RSSI());
  }
}

void setup() {
  Serial.begin(115200);
  delay(150);
  Serial.println("\n[VIGIA D'AGUA] Firmware ESP32 0.2.0 iniciando...");

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RAIN_PIN, INPUT_PULLUP);
  digitalWrite(TRIG_PIN, LOW);
  attachInterrupt(digitalPinToInterrupt(RAIN_PIN), onRainTip, FALLING);

  mqttClient.setServer(MQTT_HOST, MQTT_PORT);
  mqttClient.setCallback(handleCommand);
  mqttClient.setBufferSize(768);
  mqttClient.setKeepAlive(30);
  mqttClient.setSocketTimeout(3);
  connectWifi();
}

void loop() {
  connectWifi();
  connectMqtt();
  if (mqttClient.connected()) mqttClient.loop();

  const unsigned long now = millis();
  if (mqttClient.connected() && now - lastPublishMs >= readIntervalMs) {
    lastPublishMs = now;
    publishTelemetry();
  }
  delay(5);
}
