import type { HTMLAttributes } from 'react';

export type Esp32BoardStatus = 'online' | 'warning' | 'offline';

const statusText: Record<Esp32BoardStatus, string> = {
  online: 'TELEMETRIA ATIVA',
  warning: 'FALHA NO SENSOR',
  offline: 'SEM COMUNICAÇÃO',
};

export function Esp32Board3D({
  status = 'online',
  sourceLabel = 'MODELO VISUAL · ESP32 DEVKIT',
  className = '',
  ...rest
}: {
  status?: Esp32BoardStatus;
  sourceLabel?: string;
  className?: string;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`esp32-twin-visual esp32-simulation-model status-${status} ${className}`}
      role="img"
      aria-label={`Modelo tridimensional ilustrativo de uma placa ESP32. Estado: ${statusText[status]}.`}
      {...rest}
    >
      <div className="twin-glow" />
      <div className="esp32-board" aria-hidden="true">
        <div className="board-antenna"><span /><span /><span /><span /><span /></div>
        <div className="board-pin-row pins-left">{Array.from({ length: 8 }, (_, index) => <i key={`l-${index}`} />)}</div>
        <div className="board-pin-row pins-right">{Array.from({ length: 8 }, (_, index) => <i key={`r-${index}`} />)}</div>
        <div className="board-usb"><span /></div>
        <div className="board-chip"><small>ESPRESSIF</small><strong>ESP32</strong><span>DUAL CORE · 2.4 GHz</span></div>
        <div className="board-component component-a" />
        <div className="board-component component-b" />
        <div className="board-component component-c" />
        <div className="board-component component-d" />
        <div className="board-led led-power" />
        <div className="board-led led-status" />
        <div className="board-sensor-port"><span /><span /><span /><span /></div>
        <div className="board-silkscreen">VIGIA · IOT</div>
      </div>
      <div className="twin-shadow" />
      <div className="twin-caption">
        <span>{sourceLabel}</span>
        <span>{statusText[status]}</span>
      </div>
    </div>
  );
}
