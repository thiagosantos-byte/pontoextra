# Firmware ESP32 — VIGIA D’ÁGUA 0.2.0

## Hardware de referência

- ESP32 DevKit (confirmar a variante e a pinagem da placa).
- Sensor ultrassônico compatível com medição de distância (ex.: JSN-SR04T).
- Pluviômetro basculante com saída reed switch.
- Raspberry Pi ou outro gateway local com Mosquitto acessível na LAN.

| Sinal | GPIO | Observação |
|---|---:|---|
| TRIG ultrassônico | 5 | Saída do ESP32 |
| ECHO ultrassônico | 18 | Entrada 3,3 V; usar divisor/conversor se o módulo entregar 5 V |
| Reed switch do pluviômetro | 27 | `INPUT_PULLUP`, contato para GND |

## Segurança elétrica e calibração

- Confirme a tensão lógica do sensor ultrassônico. O ECHO de módulos alimentados em 5 V não pode ser ligado diretamente a um GPIO de 3,3 V.
- Instale a placa em caixa apropriada para ambiente externo, com prensa-cabos e proteção elétrica adequada. Não exponha conexões à água.
- `SENSOR_MOUNT_HEIGHT_M` precisa ser medido a partir do plano de referência adotado no local.
- `MM_PER_RAIN_TIP` é um valor inicial; calibre com o pluviômetro instalado.
- A bateria é publicada como `null`, pois a placa ainda não possui circuito divisor/ADC definido.

## Configurar e compilar

1. Instale PlatformIO no VS Code.
2. Copie `src/secrets.example.h` para `src/secrets.h`.
3. Informe SSID/senha, IP do broker, credenciais MQTT e um `DEVICE_ID` único.
4. Revise pinos, altura, condicionamento de tensão e calibração.
5. Compile e teste em bancada antes de instalar em campo.

## Comunicação MQTT

- Telemetria: `<MQTT_TOPIC_PREFIX>/devices/<deviceId>/telemetry`
- Estado/LWT: `<MQTT_TOPIC_PREFIX>/devices/<deviceId>/status`
- Comandos: `<MQTT_TOPIC_PREFIX>/devices/<deviceId>/commands`
- O prefixo padrão é `vigia`; configure o mesmo valor no `.env` do backend e no `secrets.h` do ESP32.
- QoS 1 na inscrição de comandos e estado retido para a condição do nó.
- Reconexão Wi-Fi com intervalo de 10 s e tentativa MQTT com intervalo de 5 s; o loop continua chamando `mqttClient.loop()` quando conectado.
- Keepalive MQTT: 30 s; timeout de socket: 3 s.

Payload de telemetria contém `waterLevelM`, `distanceM`, `sensorStatus`, `rainTipsSinceBoot`, `rainfallSinceBootMm`, `rssiDbm`, `uptimeSeconds`, `readIntervalSeconds` e `batteryPct` (nulo até existir medição física).

**Importante sobre chuva:** o firmware calcula acumulado desde o boot. Ele não envia `rainfall24hMm`, pois ainda não implementa RTC/NTP e janela móvel de 24 horas. A interface exibe essa grandeza separadamente e não a converte em chuva de 24h.

## Comandos aceitos pelo firmware

- `request_status`
- `set_read_interval` com `payload.seconds` entre 5 e 300
- `reboot`

O backend mantém `HARDWARE_COMMANDS_ENABLED=false` por padrão e exige token administrativo quando a funcionalidade for explicitamente habilitada. Não habilite comandos físicos sem autenticação forte, ACL MQTT por tópico, TLS, trilha de auditoria e testes de bancada. O firmware não possui atuadores de risco nem OTA nesta versão.

## Limitações conhecidas

- Sem OTA, assinatura de firmware, rollback ou provisioning seguro.
- Sem TLS MQTT no exemplo de firmware.
- Sem buffer persistente local durante perda prolongada de Wi-Fi.
- Sem chuva móvel de 24 h e sem medição de bateria.
- O ultrassônico precisa de validação contra respingos, ecos falsos, zona morta e geometria do canal.
