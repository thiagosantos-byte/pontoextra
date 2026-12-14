import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { Marker, type Map as MapLibreMap } from 'maplibre-gl';
import { Building2, Crosshair, Layers3, Mountain, RotateCcw, Waves } from 'lucide-react';
import type { Device } from '../types';
import { GlassCard, SectionHeading, SourceTag } from '../components/GlassCard';

const statusText = { online: 'Operacional', warning: 'Atenção', offline: 'Sem comunicação' };
const GLOBAL_TERRAIN_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

export default function MapPage({ devices }: { devices: Device[] }) {
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState(devices[0]?.id ?? '');
  const [mapIssue, setMapIssue] = useState(false);
  const [terrainIssue, setTerrainIssue] = useState(false);
  const [terrainEnabled, setTerrainEnabled] = useState(true);
  const [buildingsEnabled, setBuildingsEnabled] = useState(true);
  const [showLegend, setShowLegend] = useState(true);
  const selected = useMemo(() => devices.find((device) => device.id === selectedId) ?? devices[0], [devices, selectedId]);
  const hasRealDevices = devices.some((device) => device.source === 'REAL');
  const hasDemoDevices = devices.some((device) => device.source === 'DEMO');
  const mapSource = hasRealDevices && hasDemoDevices ? 'MIXED' : hasRealDevices ? 'REAL' : 'DEMO';

  useEffect(() => {
    if (!mapNode.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapNode.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [-38.501, -12.973],
      zoom: 13.2,
      pitch: 62,
      bearing: -17,
      maxPitch: 78,
      minZoom: 9,
      maxZoom: 18,
      attributionControl: {},
      fadeDuration: 180,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    map.on('error', (event) => {
      const sourceId = (event as unknown as { sourceId?: string }).sourceId;
      if (sourceId === 'vigia-dem') setTerrainIssue(true);
      else setMapIssue(true);
    });
    map.on('load', () => {
      setMapIssue(false);
      const labelLayerId = map.getStyle().layers?.find((layer) => layer.type === 'symbol' && layer.layout && 'text-field' in layer.layout)?.id;

      // Edifícios extrudados a partir do esquema OpenMapTiles/OpenFreeMap.
      if (!map.getSource('vigia-buildings')) {
        map.addSource('vigia-buildings', { type: 'vector', url: 'https://tiles.openfreemap.org/planet' });
      }
      if (!map.getLayer('vigia-buildings-3d')) {
        map.addLayer({
          id: 'vigia-buildings-3d',
          source: 'vigia-buildings',
          'source-layer': 'building',
          type: 'fill-extrusion',
          minzoom: 13,
          filter: ['!=', ['get', 'hide_3d'], true],
          paint: {
            'fill-extrusion-color': [
              'interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 0],
              0, '#b8e4e9', 20, '#8bcbd4', 60, '#4ca8bb', 140, '#267d9d', 260, '#245c82',
            ],
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 15, ['coalesce', ['get', 'render_height'], 0]],
            'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 13, 0, 15, ['coalesce', ['get', 'render_min_height'], 0]],
            'fill-extrusion-opacity': 0.84,
            'fill-extrusion-vertical-gradient': true,
          },
        }, labelLayerId);
      }

      // Relevo global Terrarium (AWS Open Data / Mapzen). A cobertura é mundial,
      // mas resolução/linhagem variam por região e não substituem DEM oficial validado.
      if (!map.getSource('vigia-dem')) {
        const terrainTileJson = import.meta.env.VITE_TERRAIN_TILEJSON_URL;
        const terrainEncoding = import.meta.env.VITE_TERRAIN_ENCODING || 'terrarium';
        map.addSource('vigia-dem', terrainTileJson
          ? { type: 'raster-dem', url: terrainTileJson, tileSize: 256, encoding: terrainEncoding as 'terrarium' | 'mapbox' }
          : { type: 'raster-dem', tiles: [GLOBAL_TERRAIN_TILES], tileSize: 256, minzoom: 0, maxzoom: 15, encoding: 'terrarium', attribution: 'Elevação: Mapzen / AWS Terrain Tiles' });
      }
      if (!map.getLayer('vigia-hillshade')) {
        map.addLayer({
          id: 'vigia-hillshade',
          type: 'hillshade',
          source: 'vigia-dem',
          paint: {
            'hillshade-exaggeration': 0.38,
            'hillshade-shadow-color': '#42647a',
            'hillshade-highlight-color': '#f4ffff',
            'hillshade-illumination-direction': 315,
          },
        }, labelLayerId);
      }
      try { map.setTerrain({ source: 'vigia-dem', exaggeration: 1.18 }); }
      catch { setTerrainIssue(true); }
      setMapLoaded(true);
    });
    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapLoaded(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    if (map.getLayer('vigia-buildings-3d')) {
      map.setLayoutProperty('vigia-buildings-3d', 'visibility', buildingsEnabled ? 'visible' : 'none');
    }
    try {
      map.setTerrain(terrainEnabled && !terrainIssue ? { source: 'vigia-dem', exaggeration: 1.18 } : null);
    } catch { setTerrainIssue(true); }
  }, [terrainEnabled, terrainIssue, buildingsEnabled, mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];
    devices.filter((device) => device.lat !== null && device.lng !== null).forEach((device) => {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = `map-marker marker-${device.status}`;
      element.setAttribute('aria-label', `${device.name}: ${statusText[device.status]}`);
      element.title = `${device.name} · ${statusText[device.status]} · ${device.source}`;
      element.innerHTML = '<span></span>';
      element.addEventListener('click', () => setSelectedId(device.id));
      const popupContent = document.createElement('div');
      popupContent.className = 'map-popup-content';
      const name = document.createElement('strong');
      name.textContent = device.name;
      const state = document.createElement('span');
      state.textContent = `${statusText[device.status]} · ${device.source}`;
      popupContent.append(name, state);
      const marker = new Marker({ element, anchor: 'center' })
        .setLngLat([device.lng as number, device.lat as number])
        .setPopup(new maplibregl.Popup({ offset: 18, closeButton: false }).setDOMContent(popupContent))
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [devices, mapLoaded]);

  useEffect(() => {
    if (selected && selected.lat !== null && selected.lng !== null) {
      mapRef.current?.flyTo({ center: [selected.lng, selected.lat], zoom: 14.2, pitch: 64, duration: 750 });
    }
    // Só acompanha a identidade selecionada; não reanima a câmera em cada atualização de telemetria.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  if (!selected) return <GlassCard><p>Nenhuma estação disponível para exibir.</p></GlassCard>;
  const rainValue = selected.source === 'REAL' ? selected.rainfallSinceBoot : selected.rainfall24h;
  const rainLabel = selected.source === 'REAL' ? 'Chuva desde boot' : 'Chuva / 24h';

  return (
    <div className="page-stack">
      <SectionHeading eyebrow="GEOPROCESSAMENTO · MAPLIBRE 3D" title="Mapa 3D operacional" description="Explore edifícios extrudados, relevo global de elevação e telemetria georreferenciada. Pontos demonstrativos e limites da fonte altimétrica permanecem identificados." action={<SourceTag source={mapSource}/>}/>
      <div className="map-layout">
        <GlassCard className="map-shell">
          <div className="map-toolbar">
            <div className="map-toolbar-title"><span className="live-dot"/> Salvador · mapa com relevo 3D</div>
            <div className="map-toolbar-actions">
              <button className={`icon-button ${terrainEnabled ? 'active' : ''}`} onClick={() => setTerrainEnabled((value) => !value)} title="Alternar relevo 3D" aria-pressed={terrainEnabled}><Mountain size={17}/></button>
              <button className={`icon-button ${buildingsEnabled ? 'active' : ''}`} onClick={() => setBuildingsEnabled((value) => !value)} title="Alternar edifícios 3D" aria-pressed={buildingsEnabled}><Building2 size={17}/></button>
              <button className={`icon-button ${showLegend ? 'active' : ''}`} onClick={() => setShowLegend((value) => !value)} title="Alternar legenda" aria-pressed={showLegend}><Layers3 size={17}/></button>
              <button className="icon-button" onClick={() => mapRef.current?.flyTo({ center: [-38.501, -12.973], zoom: 13.2, pitch: 62, bearing: -17, duration: 700 })} title="Centralizar mapa"><Crosshair size={17}/></button>
              <button className="icon-button" onClick={() => mapRef.current?.easeTo({ pitch: 0, bearing: 0, duration: 600 })} title="Vista superior"><RotateCcw size={17}/></button>
            </div>
          </div>
          <div className="map-canvas-wrap">
            <div ref={mapNode} className="map-canvas" aria-label="Mapa 3D de Salvador com edifícios e estações"/>
            {mapIssue && <div className="map-offline-note"><Waves size={18}/> A cartografia não respondeu. Verifique sua conexão; a lista e os dados locais continuam disponíveis.</div>}
            {terrainIssue && <div className="map-terrain-note"><Mountain size={15}/> Relevo DEM indisponível. Edifícios e marcadores continuam ativos.</div>}
            {showLegend && <div className="map-legend glass-floating"><span><i className="legend-dot green"/> Operacional</span><span><i className="legend-dot amber"/> Atenção</span><span><i className="legend-dot grey"/> Offline</span></div>}
            <div className="map-data-note">{terrainEnabled && !terrainIssue ? 'RELEVO GLOBAL · NÃO OFICIAL' : 'EDIFÍCIOS 3D · OPENFREEMAP'} · {mapSource === 'REAL' ? 'PONTOS REAIS' : mapSource === 'MIXED' ? 'PONTOS MISTOS' : 'PONTOS FICTÍCIOS'}</div>
          </div>
          <div className="map-footer"><span>Edifícios: OpenFreeMap / OpenMapTiles. Elevação: AWS Terrain Tiles / Mapzen; dados globais não validados como risco local de inundação.</span><span>© OpenStreetMap</span></div>
        </GlassCard>
        <div className="map-side-stack">
          <GlassCard className="selected-station-card">
            <div className="card-topline"><span className="eyebrow">ESTAÇÃO SELECIONADA</span><SourceTag source={selected.source}/></div>
            <h3>{selected.name}</h3>
            <p className="muted small">{selected.location}</p>
            <div className="selected-level"><strong>{selected.waterLevel === null ? '—' : `${selected.waterLevel.toFixed(2)} m`}</strong><span>Nível de água · {selected.source === 'REAL' ? 'última telemetria válida' : 'valor de demonstração'}</span></div>
            <div className="mini-metric-grid">
              <div><span>{rainLabel}</span><strong>{rainValue === null ? '—' : `${rainValue.toFixed(1)} mm`}</strong></div>
              <div><span>Bateria</span><strong>{selected.battery === null ? 'N/D' : `${selected.battery}%`}</strong></div>
              <div><span>Sinal Wi-Fi</span><strong>{selected.rssi === null ? 'N/D' : `${selected.rssi} dBm`}</strong></div>
              <div><span>Distância do sensor</span><strong>{selected.distanceToWater === null ? 'N/D' : `${selected.distanceToWater.toFixed(2)} m`}</strong></div>
              <div><span>Firmware</span><strong>{selected.firmware}</strong></div>
            </div>
            <p className="device-note">{selected.notes}</p>
          </GlassCard>
          <GlassCard className="station-list-card">
            <div className="card-heading-row"><div><h3>Estações</h3><p className="muted small">Selecione um ponto para focar o mapa</p></div><MapPinnedIcon/></div>
            <div className="station-list">
              {devices.map((device) => (
                <button key={device.id} className={`station-list-item ${selected.id === device.id ? 'selected' : ''}`} onClick={() => setSelectedId(device.id)}>
                  <span className={`status-dot ${device.status}`}/>
                  <span className="station-list-info"><strong>{device.name}</strong><small>{device.id} · {device.source}</small></span>
                  <span className="station-list-value">{device.waterLevel === null ? '—' : `${device.waterLevel.toFixed(2)} m`}</span>
                </button>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

function MapPinnedIcon() { return <Layers3 size={19}/>; }
