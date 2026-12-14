# VIGIA D’ÁGUA — protótipo full stack

Plataforma web para monitoramento inteligente de alagamentos, concebida para integrar ESP32, Raspberry Pi, MQTT, telemetria, mapa operacional e a assistente NÁIA.

> **Estado desta entrega:** protótipo revisado, ainda não homologado. A interface e os fluxos demonstrativos funcionam sem hardware; telemetria real exige broker, PostgreSQL e ESP32 configurados. Nenhum dispositivo físico é controlado por padrão.

## Requisitos

- Node.js 22 ou superior
- npm 10 ou superior
- Acesso à internet para instalar dependências e carregar os tiles do OpenStreetMap no mapa

## Executar

Na pasta `vigia-dagua`:

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend: http://localhost:5173
- API via proxy do Vite: http://localhost:5173/api/health
- API direta: http://localhost:4000/api/health

O Vite escuta na rede (`0.0.0.0`). Para outros dispositivos na mesma LAN, abra `http://IP_DO_COMPUTADOR:5173`; o proxy encaminha `/api` para a API local. O acesso remoto pela internet exige hospedagem, HTTPS e configuração de domínio/proxy.

No Windows PowerShell, se `npm` for bloqueado pela política de scripts, use `npm.cmd`.

## O que já funciona nesta fundação

- Navegação responsiva entre Central, Mapa, Dispositivos, Simulação, Ocorrências e Relatórios.
- Tema Ocean Crystal nos modos claro/escuro, com Liquid Glass mais transparente, desfoque em camadas, bordas especulares e contraste reforçado.
- Paleta branco/ciano e tipografia Space Grotesk, Manrope e IBM Plex Mono via pacotes Fontsource.
- Dashboard com métricas identificadas como demonstrativas.
- Mapa MapLibre inclinado com edifícios 3D do OpenFreeMap/OpenMapTiles, relevo DEM global AWS Terrain Tiles/Mapzen e estações georreferenciadas; o relevo não representa risco oficial de inundação.
- Núcleo de dispositivos com gêmeo digital visual ESP32, estado MQTT, sinal, nível, distância, chuva desde boot, uptime, diagnóstico contextual e histórico consultado no PostgreSQL quando disponível.
- Laboratório de cenários com resultados distintos para chuva/elevação, falha de sensor, perda de comunicação e recuperação, isolado da telemetria real.
- Central de ocorrências demonstrativas.
- Assistente NÁIA com mascote golfinho e respostas contextuais em modo demonstrativo.
- API Node/Express com endpoints de health, resumo, dispositivos, ocorrências, simulação e assistente.
- Conector MQTT opcional; se `MQTT_URL` não estiver configurado, permanece desconectado.
- Comandos para hardware físico desativados por padrão e protegidos por token no backend.
- Firmware ESP32 0.2.0 para sensor ultrassônico e pluviômetro reed switch, com reconexão MQTT temporizada, status/LWT e payload de telemetria explicitamente tipado.
- Configuração inicial de Mosquitto para rede local.

## Observações sobre o mapa

O mapa usa OpenFreeMap (estilo Liberty), dados de edifícios do OpenMapTiles/OSM e, por padrão, tiles globais Terrarium do AWS Open Data/Mapzen para relevo. O conjunto é global, mas sua resolução e suas fontes variam por região; não o use como camada oficial de inundação. Para análises territoriais, valide um DEM local/oficial, sua licença, precisão e cobertura. Para substituir a fonte, configure `VITE_TERRAIN_TILEJSON_URL` e `VITE_TERRAIN_ENCODING` (`terrarium` ou `mapbox`). Os pontos de demonstração não são sensores implantados; áreas oficiais de risco, drenagem e hidrografia ainda dependem de bases validadas.

## MQTT

Configure no `.env`:

```env
MQTT_URL=mqtt://IP_DO_RASPBERRY_PI:1883
MQTT_USERNAME=vigia_backend
MQTT_PASSWORD=SENHA_FORTE
MQTT_TOPIC_PREFIX=vigia
```

O prefixo precisa coincidir com `MQTT_TOPIC_PREFIX` em `firmware/esp32/src/secrets.h` (copie primeiro `secrets.example.h`).

Tópico esperado para telemetria:

`vigia/devices/<deviceId>/telemetry`

Tópico de comando:

`vigia/devices/<deviceId>/commands`

O broker deve exigir autenticação. O firmware 0.2.0 tenta reconectar com temporização e publica `rainfallSinceBootMm`; ele não publica chuva em 24h. O backend mantém nulo quando o sensor reporta `waterLevelM: null`, em vez de reutilizar a medição anterior como se fosse atual. Para produção, use MQTT sobre TLS, ACLs por tópico e credenciais individuais por dispositivo. A configuração inicial é para laboratório em rede confiável, não para exposição direta à internet.

## IA NÁIA

Sem configuração de provedor, a NÁIA opera em modo demonstrativo com respostas baseadas no contexto de demonstração. Para ativar um provedor compatível com a API Chat Completions, configure `AI_MODE=provider`, `AI_BASE_URL`, `AI_API_KEY` e `AI_MODEL` no backend. Nunca coloque a chave no frontend. A integração externa exige seleção do provedor/modelo e validação de privacidade, custos e políticas.

## Controle físico

Por padrão:

```env
HARDWARE_COMMANDS_ENABLED=false
```

Mantenha assim enquanto estiver em demonstração. Não habilite comandos de hardware sem autenticação de operadores, token forte, TLS, ACL MQTT, confirmação, auditoria e testes em bancada. Os perfis do front-end são apenas seletores de demonstração, não autenticação de produção.

## Estrutura

```text
apps/
  web/       Frontend React + Vite + TypeScript
  api/       API Node.js + Express + MQTT opcional
firmware/
  esp32/     Firmware de referência 0.2.0
 gateway/
  mosquitto/ Configuração inicial do broker local
 docs/       Documentação de arquitetura e próximos passos
```

## Próximas etapas técnicas

1. Definir modelo exato do ESP32, sensor de nível, pluviômetro e condicionamento elétrico.
2. Validar firmware com hardware real (incluindo divisor de tensão no ECHO do sensor ultrassônico, se aplicável).
3. Instalar Mosquitto no Raspberry Pi e configurar ACLs/credenciais.
4. Definir estratégia de migrações, retenção e backup para o PostgreSQL opcional.
5. Substituir pontos demonstrativos por estações georreferenciadas reais e fontes geoespaciais oficiais.
6. Implementar autenticação real e autorização server-side antes de qualquer controle físico.
7. Validar em bancada o firmware e a calibração do conjunto ESP32/sensores; só então provisionar os nós reais.
