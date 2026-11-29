import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './NightCityInteractiveMap.css';

import { MAP_CONFIG, NIGHT_CITY_DISTRICTS, NIGHT_CITY_MARKERS } from '../../../data/nightCityMapData';
import { MapLayerType, POICategory, MapMarker, DistrictZone } from '../../../types/map';
import { getAssetUrl } from '../../../utils/assets';

interface NightCityInteractiveMapProps {
  onHover?: () => void;
  onClickSFX?: () => void;
}

export const NightCityInteractiveMap: React.FC<NightCityInteractiveMapProps> = ({
  onHover,
  onClickSFX
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null);

  const [activeLayer, setActiveLayer] = useState<MapLayerType>('default');
  const [selectedCategory, setSelectedCategory] = useState<POICategory | 'all'>('all');
  const [cursorCoords, setCursorCoords] = useState<{ lat: string; lng: string }>({
    lat: '0.723034',
    lng: '-0.759817'
  });
  const [currentZoom, setCurrentZoom] = useState<number>(MAP_CONFIG.defaultZoom);
  const [activeDistrict, setActiveDistrict] = useState<string>('City Center');
  const [showAssetModal, setShowAssetModal] = useState<boolean>(false);

  // Custom Cyberpunk Leaflet DivIcon
  const createCyberIcon = useCallback((marker: MapMarker) => {
    return L.divIcon({
      className: 'cyber-poi-icon',
      html: `
        <div style="position: relative; width: 22px; height: 22px;">
          <!-- Outer Pulsing Halo -->
          <div class="neon-marker-halo" style="
            position: absolute;
            top: 50%;
            left: 50%;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: ${marker.iconColor};
            filter: blur(2px);
          "></div>
          <!-- Solid Core Marker -->
          <div style="
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: ${marker.iconColor};
            border: 2px solid #ffffff;
            box-shadow: 0 0 10px ${marker.iconColor}, 0 0 20px ${marker.iconColor};
            cursor: pointer;
          "></div>
        </div>
      `,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      popupAnchor: [0, -14]
    });
  }, []);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // 1. Initialize Map
    const map = L.map(mapContainerRef.current, {
      center: MAP_CONFIG.center,
      zoom: MAP_CONFIG.defaultZoom,
      minZoom: MAP_CONFIG.minZoom,
      maxZoom: MAP_CONFIG.maxZoom,
      zoomControl: false,
      attributionControl: false
    });

    mapRef.current = map;

    // 2. Custom Zoom Control
    L.control.zoom({ position: 'topright' }).addTo(map);

    // 3. Add Tile Layer (Default View)
    const initialTileUrl = MAP_CONFIG.tileUrls[activeLayer];
    const tileLayer = L.tileLayer(initialTileUrl, {
      minZoom: MAP_CONFIG.minZoom,
      maxZoom: MAP_CONFIG.maxZoom,
      maxNativeZoom: MAP_CONFIG.maxNativeZoom,
      tileSize: 256,
      noWrap: true
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    // 4. Marker Layer Group
    const markerGroup = L.layerGroup().addTo(map);
    markerLayerGroupRef.current = markerGroup;

    // 5. Track Mouse Movement for Telemetry
    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({
        lat: e.latlng.lat.toFixed(6),
        lng: e.latlng.lng.toFixed(6)
      });
    });

    // 6. Track Zoom
    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update Tile Layer when user toggles Default / Satellite
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return;

    tileLayerRef.current.setUrl(MAP_CONFIG.tileUrls[activeLayer]);
  }, [activeLayer]);

  // Update Markers when filter changes
  useEffect(() => {
    if (!markerLayerGroupRef.current) return;

    markerLayerGroupRef.current.clearLayers();

    const filtered = selectedCategory === 'all'
      ? NIGHT_CITY_MARKERS
      : NIGHT_CITY_MARKERS.filter(m => m.category === selectedCategory);

    filtered.forEach((m) => {
      const marker = L.marker([m.lat, m.lng], { icon: createCyberIcon(m) });

      // Cyberpunk Popup HTML
      const popupHtml = `
        <div style="font-family: var(--font-body); padding: 6px 4px; min-width: 220px;">
          <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; border-bottom: 1px solid rgba(255, 0, 60, 0.3); padding-bottom: 4px;">
            <strong style="color: ${m.iconColor}; font-family: var(--font-display); font-size: 13px; letter-spacing: 1px; text-transform: uppercase;">
              ${m.name}
            </strong>
          </div>
          
          <div style="display: flex; gap: 6px; margin-bottom: 6px;">
            <span style="font-family: var(--font-mono); font-size: 9px; padding: 1px 5px; background: rgba(255,0,60,0.15); border: 1px solid rgba(255,0,60,0.4); color: var(--red-bright); text-transform: uppercase;">
              ${m.district} ${m.subdistrict ? `// ${m.subdistrict}` : ''}
            </span>
            ${m.threatLevel ? `
              <span style="font-family: var(--font-mono); font-size: 9px; padding: 1px 5px; background: ${m.threatLevel === 'EXTREME' ? '#ff003c' : m.threatLevel === 'HIGH' ? '#ff6600' : '#00f0ff'}; color: #000; font-weight: bold;">
                ${m.threatLevel} THREAT
              </span>
            ` : ''}
          </div>

          <p style="font-size: 11px; color: #dedede; line-height: 1.4; margin: 0 0 6px 0;">
            ${m.description}
          </p>

          ${m.details ? `
            <div style="font-family: var(--font-mono); font-size: 9.5px; color: #00f0ff; background: rgba(0, 240, 255, 0.08); padding: 4px 6px; border-left: 2px solid #00f0ff;">
              INTEL: ${m.details}
            </div>
          ` : ''}
        </div>
      `;

      marker.bindPopup(popupHtml, { className: 'cyber-leaflet-popup' });
      markerLayerGroupRef.current?.addLayer(marker);
    });
  }, [selectedCategory, createCyberIcon]);

  // Jump to District
  const handleFlyToDistrict = (zone: DistrictZone) => {
    onClickSFX?.();
    setActiveDistrict(zone.name);
    mapRef.current?.flyTo(zone.center, zone.zoomLevel, {
      duration: 1.4,
      easeLinearity: 0.25
    });
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        position: 'relative'
      }}
    >
      {/* Top Map Control Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          padding: '10px 14px',
          background: 'rgba(8, 8, 14, 0.96)',
          borderBottom: '1px solid var(--red-border)',
          zIndex: 10
        }}
      >
        {/* Layer Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', marginRight: '4px' }}>
            LAYER:
          </span>
          <button
            type="button"
            onClick={() => {
              onClickSFX?.();
              setActiveLayer('default');
            }}
            onMouseEnter={onHover}
            style={{
              background: activeLayer === 'default' ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.1)',
              border: '1px solid ' + (activeLayer === 'default' ? '#ff3366' : 'rgba(216, 17, 36, 0.4)'),
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '6px 12px',
              cursor: 'pointer',
              clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)'
            }}
          >
            TACTICAL GRID
          </button>
          <button
            type="button"
            onClick={() => {
              onClickSFX?.();
              setActiveLayer('satellite');
            }}
            onMouseEnter={onHover}
            style={{
              background: activeLayer === 'satellite' ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.1)',
              border: '1px solid ' + (activeLayer === 'satellite' ? '#ff3366' : 'rgba(216, 17, 36, 0.4)'),
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '6px 12px',
              cursor: 'pointer',
              clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)'
            }}
          >
            SATELLITE AERIAL
          </button>
          <button
            type="button"
            onClick={() => {
              onClickSFX?.();
              setShowAssetModal(true);
            }}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(0, 240, 255, 0.12)',
              border: '1px solid rgba(0, 240, 255, 0.45)',
              color: '#00f0ff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '6px 12px',
              cursor: 'pointer',
              clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>💾</span> MAP ASSETS & TILES
          </button>
        </div>

        {/* POI Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', marginRight: '4px' }}>
            FILTERS:
          </span>
          {[
            { id: 'all', label: 'ALL POI' },
            { id: 'ripperdoc', label: 'RIPPERDOCS' },
            { id: 'fixer', label: 'FIXERS' },
            { id: 'bar', label: 'BARS & CLUBS' },
            { id: 'corpo', label: 'CORPO HQS' },
            { id: 'trauma', label: 'TRAUMA TEAM' },
            { id: 'danger', label: 'DANGER ZONES' }
          ].map(f => {
            const isSelected = selectedCategory === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  onClickSFX?.();
                  setSelectedCategory(f.id as any);
                }}
                onMouseEnter={onHover}
                style={{
                  background: isSelected ? 'rgba(255, 0, 60, 0.25)' : 'transparent',
                  border: '1px solid ' + (isSelected ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.3)'),
                  color: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.75)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  padding: '4px 9px',
                  cursor: 'pointer',
                  borderRadius: '2px',
                  boxShadow: isSelected ? '0 0 6px rgba(255, 0, 60, 0.5)' : 'none'
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Map View Area */}
      <div style={{ position: 'relative', width: '100%', height: 'calc(100vh - 210px)', minHeight: '740px', overflow: 'hidden' }}>
        <div
          ref={mapContainerRef}
          style={{
            width: '100%',
            height: '100%',
            background: '#040407'
          }}
        />

        {/* Overlay Telemetry HUD (Bottom Left) */}
        <div
          style={{
            position: 'absolute',
            bottom: '14px',
            left: '14px',
            zIndex: 1000,
            background: 'rgba(5, 5, 8, 0.94)',
            border: '1px solid var(--red-border)',
            padding: '8px 16px',
            fontFamily: 'var(--font-mono)',
            fontSize: '12.5px',
            color: 'var(--red-bright)',
            display: 'flex',
            gap: '16px',
            pointerEvents: 'none',
            boxShadow: '0 0 14px rgba(255, 0, 60, 0.3)'
          }}
        >
          <span>LAT: <strong style={{ color: '#ffffff' }}>{cursorCoords.lat}</strong></span>
          <span>LNG: <strong style={{ color: '#ffffff' }}>{cursorCoords.lng}</strong></span>
          <span>ZOOM: <strong style={{ color: 'var(--red-neon)' }}>{currentZoom}X</strong></span>
          <span>DISTRICT: <strong style={{ color: '#00f0ff' }}>{activeDistrict}</strong></span>
        </div>

        {/* Floating District Fast Travel Bar (Top Left) */}
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            zIndex: 1000,
            background: 'rgba(5, 5, 8, 0.94)',
            border: '1px solid var(--red-border)',
            padding: '8px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
            maxWidth: '210px',
            boxShadow: '0 0 15px rgba(255, 0, 60, 0.25)'
          }}
        >
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: 'var(--red-neon)', fontWeight: 800, letterSpacing: '1px' }}>
            DISTRICT SECTOR JUMP
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {NIGHT_CITY_DISTRICTS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => handleFlyToDistrict(d)}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(255, 0, 60, 0.08)',
                  border: '1px solid rgba(255, 0, 60, 0.28)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  textAlign: 'left',
                  padding: '4px 8px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span>{d.name}</span>
                <span style={{ color: d.threat === 'EXTREME' ? '#ff003c' : '#00f0ff', fontSize: '9px', fontWeight: 'bold' }}>
                  {d.threat}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cyberpunk Map Assets & Diagnostics Modal */}
      {showAssetModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(2, 2, 5, 0.85)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
          onClick={() => setShowAssetModal(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '820px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#0a0a12',
              border: '2px solid var(--red-neon)',
              boxShadow: '0 0 35px rgba(255, 0, 60, 0.45), inset 0 0 20px rgba(255, 0, 60, 0.1)',
              padding: '24px',
              clipPath: 'polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid rgba(255, 0, 60, 0.35)',
                paddingBottom: '14px',
                marginBottom: '18px'
              }}
            >
              <div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', letterSpacing: '1px' }}>
                  SYSTEM DIAGNOSTIC // CARTOGRAPHY ASSET REGISTRY
                </span>
                <h3
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '20px',
                    color: '#ffffff',
                    letterSpacing: '2px',
                    margin: 0
                  }}
                >
                  MAP IMAGES & TILE ENDPOINTS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAssetModal(false)}
                style={{
                  background: 'rgba(255, 0, 60, 0.2)',
                  border: '1px solid var(--red-neon)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  padding: '6px 14px',
                  cursor: 'pointer'
                }}
              >
                CLOSE [X]
              </button>
            </div>

            {/* Diagnostic Resolution Banner */}
            <div
              style={{
                background: 'rgba(0, 240, 255, 0.08)',
                border: '1px solid rgba(0, 240, 255, 0.35)',
                padding: '12px 16px',
                marginBottom: '20px',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                lineHeight: '1.6',
                color: 'rgba(255, 255, 255, 0.9)'
              }}
            >
              <strong style={{ color: '#00f0ff' }}>DIAGNOSTIC STATUS: RESOLVED // TILE AXIS FIX</strong>
              <p style={{ margin: '6px 0 0 0', color: 'rgba(255, 255, 255, 0.8)' }}>
                Map tiles were previously appearing jumbled because MapGenie's server organizes tiles in <code>/&#123;z&#125;/&#123;y&#125;/&#123;x&#125;.jpg</code> order (Row before Column), whereas standard Leaflet defaults to <code>&#123;z&#125;/&#123;x&#125;/&#123;y&#125;</code> (Column before Row). This transposed the horizontal and vertical coordinates across the diagonal. Correcting the placeholder pattern to <code>/&#123;z&#125;/&#123;y&#125;/&#123;x&#125;.jpg</code> and configuring <code>maxNativeZoom: 16</code> restores seamless tile alignment.
              </p>
            </div>

            {/* Local Static Image Assets */}
            <div style={{ marginBottom: '22px' }}>
              <h4
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '14px',
                  color: 'var(--red-bright)',
                  letterSpacing: '1px',
                  margin: '0 0 10px 0'
                }}
              >
                1. LOCAL STATIC MAP IMAGES (IN /public/images/)
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '12px' }}>
                {[
                  {
                    title: 'FULL HIGH-RES MAP',
                    path: getAssetUrl('/images/map-full.png'),
                    size: '471 KB',
                    desc: 'Full Night City cartographic atlas render with high contrast district zones.'
                  },
                  {
                    title: 'TACTICAL OVERVIEW',
                    path: getAssetUrl('/images/map-overview.png'),
                    size: '358 KB',
                    desc: 'Clean overview map extracted directly from the cybernetic interface guide.'
                  },
                  {
                    title: 'HOMEPAGE SECTOR CROP',
                    path: getAssetUrl('/images/map.jpg'),
                    size: '51 KB',
                    desc: 'Optimized compressed asset displayed in the dashboard thumbnail widget.'
                  }
                ].map((asset, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'rgba(15, 15, 24, 0.8)',
                      border: '1px solid rgba(255, 0, 60, 0.25)',
                      padding: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}
                  >
                    <div style={{ width: '100%', height: '110px', overflow: 'hidden', background: '#000', border: '1px solid rgba(255, 0, 60, 0.2)' }}>
                      <img
                        src={asset.path}
                        alt={asset.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff' }}>
                          {asset.title}
                        </strong>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--red-neon)' }}>
                          {asset.size}
                        </span>
                      </div>
                      <p style={{ fontFamily: 'var(--font-body)', fontSize: '11px', color: 'rgba(255,255,255,0.65)', margin: '4px 0' }}>
                        {asset.desc}
                      </p>
                      <a
                        href={asset.path}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-block',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10px',
                          color: '#00f0ff',
                          textDecoration: 'none',
                          borderBottom: '1px solid #00f0ff',
                          marginTop: '4px'
                        }}
                      >
                        OPEN RAW IMAGE &#8599;
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Remote Live Tile CDN */}
            <div>
              <h4
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '14px',
                  color: 'var(--red-bright)',
                  letterSpacing: '1px',
                  margin: '0 0 10px 0'
                }}
              >
                2. REMOTE MAPGENIE TILE CDN ENDPOINTS
              </h4>
              <div
                style={{
                  background: 'rgba(15, 15, 24, 0.8)',
                  border: '1px solid rgba(255, 0, 60, 0.25)',
                  padding: '12px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  lineHeight: '1.7',
                  color: 'rgba(255, 255, 255, 0.85)'
                }}
              >
                <div>
                  <span style={{ color: 'var(--red-neon)' }}>TACTICAL LAYER PATTERN:</span>{' '}
                  <code style={{ background: '#050508', padding: '2px 6px', border: '1px solid rgba(255,0,60,0.3)', color: '#ffffff' }}>
                    https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/&#123;z&#125;/&#123;y&#125;/&#123;x&#125;.jpg
                  </code>
                </div>
                <div style={{ marginTop: '6px' }}>
                  <span style={{ color: 'var(--red-neon)' }}>SATELLITE LAYER PATTERN:</span>{' '}
                  <code style={{ background: '#050508', padding: '2px 6px', border: '1px solid rgba(255,0,60,0.3)', color: '#ffffff' }}>
                    https://tiles.mapgenie.io/games/cyberpunk-2077/new/sat-v1/&#123;z&#125;/&#123;y&#125;/&#123;x&#125;.jpg
                  </code>
                </div>
                <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <span style={{ color: '#00f0ff' }}>DIRECT SAMPLE TILE (Zoom 11, City Center):</span>{' '}
                  <a
                    href="https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/11/1019/1019.jpg"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#00f0ff', textDecoration: 'underline' }}
                  >
                    https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/11/1019/1019.jpg
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
