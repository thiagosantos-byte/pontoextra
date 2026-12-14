#pragma once

// Copie este arquivo para secrets.h e preencha somente no computador/dispositivo.
// NUNCA publique credenciais reais no GitHub ou no Padlet.
#define WIFI_SSID "NOME_DA_REDE"
#define WIFI_PASSWORD "SENHA_DA_REDE"
#define MQTT_HOST "192.168.1.10" // IP do Raspberry Pi na rede local
#define MQTT_PORT 1883           // Em produção, prefira MQTT sobre TLS.
#define MQTT_USERNAME "esp32_est001"
#define MQTT_PASSWORD "TROQUE_POR_UMA_SENHA_FORTE"
#define DEVICE_ID "EST-001"
#define MQTT_TOPIC_PREFIX "vigia" // Deve ser igual a MQTT_TOPIC_PREFIX no backend.
