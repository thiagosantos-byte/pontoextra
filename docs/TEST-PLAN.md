# Plano inicial de testes

## Frontend

- [ ] Navegar em todos os módulos por mouse e teclado.
- [ ] Alternar Crystal Light / Ocean Glass.
- [ ] Conferir legibilidade em largura de 320 px, 375 px, tablet e desktop.
- [ ] Confirmar que toda área com dado fictício mostra `DEMONSTRAÇÃO`.
- [ ] Selecionar cada estação no mapa e verificar dados.
- [ ] Executar cada cenário no laboratório e confirmar que não publica MQTT.
- [ ] Exportar CSV e conferir separador, codificação e rótulo da fonte.
- [ ] Abrir NÁIA, enviar perguntas sobre sensores, chuva, MQTT e simulação.

## API

- [ ] `GET /api/health` retorna status e estado das integrações.
- [ ] `GET /api/dashboard`, `/api/devices` e `/api/occurrences` retornam dados.
- [ ] `POST /api/simulation` valida intensidade 0–100 e cenários permitidos.
- [ ] `POST /api/assistant` rejeita mensagens vazias e limita tamanho.
- [ ] `POST /api/devices/:id/commands` retorna 403 por padrão.
- [ ] Comando físico só pode ser publicado com chave de ativação, token válido e MQTT conectado.

## Hardware (quando disponível)

- [ ] Verificar divisor de tensão do pino ECHO.
- [ ] Validar distância em condições secas e molhadas, com zona morta documentada.
- [ ] Calibrar o pluviômetro por volume conhecido.
- [ ] Conferir mensagens MQTT e LWT offline.
- [ ] Testar perda e recuperação do Wi-Fi.
- [ ] Testar persistência do Raspberry Pi após reinicialização.
- [ ] Não habilitar comando remoto nem instalar em campo antes de revisão elétrica, ambiental e de segurança.
