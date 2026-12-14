# Arquitetura técnica — VIGIA D’ÁGUA

## Visão geral

O protótipo é composto por uma aplicação web React/TypeScript, API Node/Express, armazenamento PostgreSQL opcional, broker MQTT opcional no Raspberry Pi e firmware ESP32.

```mermaid
flowchart TD
  U[Computador / celular / tablet] --> WEB[Frontend React + Liquid Glass]
  WEB <--> API[API Node.js / Express]
  API <--> DB[(PostgreSQL)]
  API <--> MQTT[Broker Mosquitto]
  MQTT <--> ESP[ESP32 + sensores]
  API <--> AI[NÁIA - adaptador de IA]
  API --> SIM[Laboratório de simulação isolado]
```

## Fluxo de telemetria

1. ESP32 coleta distância até a superfície da água e pulsos do pluviômetro.
2. O firmware publica JSON em `{MQTT_TOPIC_PREFIX}/devices/{deviceId}/telemetry`; o prefixo precisa coincidir no firmware e no backend (padrão: `vigia`).
3. Mosquitto encaminha mensagens ao serviço API inscrito nesse tópico.
4. A API normaliza o payload e atualiza o estado da estação.
5. Se `DATABASE_URL` estiver configurada, a API persiste a estação e a leitura no PostgreSQL.
6. O frontend consulta a API e atualiza a visão operacional.
7. A tela Dispositivos consulta `GET /api/telemetry/:id` e exibe a curva de nível quando o PostgreSQL possui leituras persistidas; sem série real, não inventa uma curva.

## Fluxo de comando

A rota `POST /api/devices/:id/commands` só publica comandos quando `HARDWARE_COMMANDS_ENABLED=true`, um token administrativo válido é enviado no header `x-admin-token` e o broker está conectado. A configuração padrão mantém o controle físico desativado.

Para produção, substituir o token compartilhado por autenticação real, autorização por função/dispositivo, tokens de curta duração, TLS, ACL por tópico, auditoria persistente e confirmação do comando no dispositivo.

## Fontes de dados

- `DEMO`: valores de exemplo para apresentação e teste visual.
- `REAL`: telemetria recebida por MQTT de dispositivo real.
- `MIXED`: conjunto com ambos os tipos.

Cada dado e ocorrência deve carregar sua origem. O front-end não deve remover ou esconder o rótulo de origem.

## Mapa

O módulo utiliza MapLibre, estilo Liberty do OpenFreeMap, edifícios vetoriais extrudados, camada DEM/hillshade e marcadores. O DEM padrão usa tiles globais Terrarium do AWS Open Data/Mapzen; as estações que acompanham o repositório são fictícias e possuem coordenadas aproximadas apenas para demonstração. Para análise espacial real, é necessário cadastrar coordenadas verificadas, validar rede hidrográfica, modelo de elevação, dados de chuva e camadas oficiais de risco.

## Offline

O gateway local deve continuar recebendo telemetria e armazenando leituras durante a perda de internet. Esta fundação ainda não implementa a fila de sincronização completa nem o mecanismo de reconciliação; esses itens são etapa posterior. A interface web e a API podem operar localmente na mesma LAN quando o gateway estiver configurado.


## Semântica de telemetria

- `waterLevelM` e `distanceM` podem ser `null`; um `null` explícito representa falha da leitura atual e não pode reutilizar silenciosamente o último valor.
- `rainfallSinceBootMm` é o acumulado desde a inicialização do ESP32. Não equivale a chuva em 24 horas.
- `rainfall24hMm` só deve ser preenchido quando o dispositivo ou backend tiver uma janela móvel de 24 h válida.
- `batteryPct` permanece nulo até existir circuito de medição calibrado.
- O gêmeo digital na interface é uma representação de estado, não um modelo elétrico/físico validado do circuito.
