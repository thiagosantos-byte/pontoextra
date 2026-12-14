# Estado da entrega revisada

## Melhorias incorporadas

- [x] Identidade visual Ocean Crystal / Liquid Glass revisada, com transparência por camadas, bordas especulares, modo claro/escuro e contraste ajustado.
- [x] Tipografia Space Grotesk para títulos, Manrope para interface e IBM Plex Mono para telemetria; números com dígitos tabulares, hierarquia e tamanhos reforçados.
- [x] Mapa MapLibre com edifícios 3D, relevo DEM/hillshade global Terrarium (AWS Open Data/Mapzen), controles independentes, legenda e avisos de indisponibilidade.
- [x] Núcleo de dispositivos com gêmeo digital conceitual do ESP32, status MQTT, RSSI, nível, distância, uptime e chuva acumulada desde o boot.
- [x] Histórico por estação conectado à rota `/api/telemetry/:id`; a tela consome a série real quando há dados persistidos.
- [x] Laboratório com saídas específicas para chuva/elevação, falha do sensor, perda de comunicação e recuperação, sem comandos ao hardware.
- [x] Backend distingue `null` explícito de campo ausente e não mantém nível antigo como leitura atual após falha do sensor.
- [x] Métricas não misturam silenciosamente estações reais com estações de demonstração.
- [x] Relatórios e exportação CSV separam chuva 24 h de chuva desde o boot.
- [x] Firmware ESP32 0.2.0 com reconexão temporizada, LWT/status, intervalo de leitura, telemetria com campos explícitos e prefixo MQTT configurável.
- [x] `secrets.h` local e arquivos de chave ignorados pelo Git.

## Auditoria: problemas identificados e correções

| Achado | Efeito | Tratamento aplicado |
|---|---|---|
| Firmware publicava chuva acumulada desde boot, enquanto a UI sugeria janela de 24 h | Indicador poderia ser interpretado incorretamente | Campo separado `rainfallSinceBootMm`; chuva 24 h fica nula até cálculo válido |
| Leitura inválida do sensor podia preservar nível anterior | Aparência de leitura atual mesmo após falha | `null` MQTT explícito zera a leitura atual e marca estação em atenção |
| Cenários do laboratório não tinham resultados realmente distintos | Simulação enganosa/inconsistente | Cada cenário agora retorna estado, valores e mensagem próprios |
| Gráfico temporal real não consumia a rota de histórico existente | Dados persistidos sem visualização por estação | Tela Dispositivos passa a buscar e desenhar o histórico persistido |
| Firmware e API podiam usar prefixos MQTT divergentes | Nó sem integração mesmo com broker conectado | Prefixo configurável no arquivo local do firmware e documentado |
| Visualização 3D não indicava limite das fontes | Confusão entre prédios/relevo demonstrativo e dado geográfico oficial | Controle de camadas e avisos de DEM demonstrativo/indisponível |
| Configuração local de segredo não estava explicitamente ignorada | Risco de versionar credenciais reais | `secrets.h`, `.pem` e `.key` adicionados ao `.gitignore` |

## O que ainda exige configuração ou desenvolvimento

- Instalar dependências npm e executar build completo. Nesta sessão, a instalação não concluiu por indisponibilidade/timeout no registro npm; os comandos de typecheck param porque faltam pacotes e tipos (`react`, `express`, `zod`, `pg`, `@types/node` etc.). A saída não permite afirmar que o build passou.
- Validar em navegador real as camadas MapLibre, carregamento de tiles, responsividade e modo escuro. O mapa depende de conexão com os serviços cartográficos externos, salvo se for preparada infraestrutura local de tiles.
- Validar se a resolução e a linhagem do DEM global são adequadas para Salvador e, se necessário, substituir por modelo de elevação local/oficial com precisão e licença documentadas; inserir hidrografia, drenagem e polígonos oficiais de risco.
- Cadastrar dispositivos reais com nome, coordenadas validadas e identidade única. O firmware atual cria a estação a partir da primeira telemetria, mas não fornece fluxo de cadastro administrativo/georreferenciamento.
- Configurar Mosquitto, `MQTT_URL`, credenciais e ACLs; alinhar `MQTT_TOPIC_PREFIX` no `.env` e em `firmware/esp32/src/secrets.h`.
- Compilar o firmware com PlatformIO e testar fisicamente o sensor ultrassônico e pluviômetro. Não foi possível compilar nem testar hardware nesta sessão.
- O ESP32 de referência não calcula janela móvel de chuva de 24 h, não mede bateria e não tem fila persistente de telemetria offline.
- Implementar autenticação/RBAC real, TLS, auditoria persistente, provisionamento seguro e confirmação dos comandos antes de habilitar controle físico. `HARDWARE_COMMANDS_ENABLED=false` deve permanecer como padrão.
- Validar NÁIA com provedor definido, política de privacidade, custo e controle de ferramentas.
- Persistência de ocorrências, migrações formais do banco, sincronização offline completa, OTA segura e modelo preditivo ainda não fazem parte desta versão validada.

## Conclusão de validação

Foram feitas inspeções estáticas e revisão das ligações entre frontend, API, armazenamento e firmware. A tentativa de `npm install` excedeu o tempo disponível e não deixou dependências instaladas. `npm run typecheck` foi executado, mas falhou exclusivamente em grande parte por módulos/tipos ausentes; portanto não é possível declarar build, teste de navegador ou compilação do ESP32 aprovados. Esta é uma entrega revisada de protótipo, não uma versão pronta para operação de risco ou produção.

## Atualização do laboratório ESP32 3D

- [x] A cena ilustrativa de paisagem estática foi substituída por uma bancada de simulação com modelo visual tridimensional da placa ESP32 DevKit.
- [x] A placa apresenta perspectiva, PCB, blindagem do módulo, antena, pinos laterais, USB, componentes e LEDs de estado.
- [x] O modelo é reutilizável em `apps/web/src/components/Esp32Board3D.tsx` e sua indicação visual responde ao cenário selecionado.
- [x] A bancada apresenta instrumento vertical de nível, indicador de chuva e fluxo Sensor → ESP32 → MQTT.
- [x] Falha de sensor, perda de comunicação e recuperação alteram LEDs, fluxo e mensagens da cena. O ensaio continua isolado e não envia comandos ao hardware.
- [ ] O modelo é uma representação visual em CSS 3D, não um modelo CAD/WebGL dimensionado nem confirmação de circuito físico conectado.
- [ ] O build e a validação visual em navegador precisam ser executados no ambiente com dependências instaladas. Nesta sessão, `npm install` excedeu o tempo limite.
