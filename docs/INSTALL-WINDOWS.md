# Instalação no Windows

## 1. Preparar a pasta

Extraia `vigia-dagua.zip` para uma pasta simples, por exemplo `C:\Users\SEU_USUARIO\Downloads\vigia-dagua`.

Abra Git Bash ou PowerShell nessa pasta.

## 2. Instalar dependências

```bash
npm install
```

Se o PowerShell bloquear `npm.ps1`, execute:

```powershell
npm.cmd install
```

## 3. Criar configuração local

No Git Bash:

```bash
cp .env.example .env
```

No PowerShell:

```powershell
Copy-Item .env.example .env
```

Mantenha `HARDWARE_COMMANDS_ENABLED=false` e `MQTT_URL=` enquanto não houver Raspberry Pi/broker pronto.

## 4. Iniciar frontend e API

```bash
npm run dev
```

No PowerShell, se necessário:

```powershell
npm.cmd run dev
```

Abra `http://localhost:5173`.

## 5. Acessar em outros dispositivos da mesma rede

Descubra o IPv4 do computador que está executando o Vite (`ipconfig` no PowerShell). Em outro celular/computador conectado à mesma rede, abra:

`http://IP_DO_COMPUTADOR:5173`

O Vite encaminha `/api` para a API local. O firewall do Windows pode solicitar autorização para Node.js na rede privada. Não habilite acesso em rede pública.

O mapa exige acesso à internet para carregar a base cartográfica. A interface e os dados demonstrativos continuam disponíveis sem os tiles.
