# Preparação do Raspberry Pi (sem Docker)

Esta etapa não deve ser executada em uma rede pública. O objetivo é preparar um broker MQTT local para testes de bancada.

## 1. Instalar Mosquitto

Em Raspberry Pi OS/Debian:

```bash
sudo apt update
sudo apt install -y mosquitto mosquitto-clients
sudo systemctl enable mosquitto
```

## 2. Criar usuários e ACL

```bash
sudo mosquitto_passwd -c /etc/mosquitto/passwd vigia_backend
sudo mosquitto_passwd /etc/mosquitto/passwd esp32_est001
```

Copie `gateway/mosquitto/acl.example` para `/etc/mosquitto/acl` e ajuste o nome do usuário, o ID real do dispositivo e os tópicos permitidos. Restrinja as permissões para que cada ESP32 publique apenas no próprio tópico e leia somente o próprio canal de comandos.

Copie `gateway/mosquitto/mosquitto.conf` para `/etc/mosquitto/conf.d/vigia.conf` ou adapte a configuração existente. Confirme o caminho de `password_file` e `acl_file` antes de reiniciar:

```bash
sudo systemctl restart mosquitto
sudo systemctl status mosquitto
```

## 3. Testar o broker

Em um terminal do Raspberry Pi:

```bash
mosquitto_sub -h 127.0.0.1 -p 1883 -u vigia_backend -P 'SENHA' -t 'vigia/devices/+/telemetry' -v
```

Em outro terminal:

```bash
mosquitto_pub -h 127.0.0.1 -p 1883 -u esp32_est001 -P 'SENHA' \
  -t 'vigia/devices/EST-001/telemetry' \
  -m '{"deviceId":"EST-001","waterLevelM":0.85,"rssiDbm":-61,"firmware":"bench-test"}'
```

O payload acima é um teste sintético de bancada, não uma medição de água real.

## 4. Conectar a API

Na máquina que executa a API, configure no `.env`:

```env
MQTT_URL=mqtt://IP_DO_RASPBERRY_PI:1883
MQTT_USERNAME=vigia_backend
MQTT_PASSWORD=SENHA_DO_USUARIO_BACKEND
MQTT_TOPIC_PREFIX=vigia
```

Reinicie a API e consulte `/api/health`. O campo `mqtt` deve indicar `connected`.

## 5. Segurança

- Não faça port-forward da porta 1883 para a internet.
- Não use `allow_anonymous true`.
- Não reutilize senhas entre dispositivos.
- Em produção, configure TLS com certificados e ACLs por dispositivo.
- Mantenha `HARDWARE_COMMANDS_ENABLED=false` durante os testes iniciais.
- O arquivo de ACL de exemplo é um ponto de partida; revise as permissões antes de utilizá-lo.
