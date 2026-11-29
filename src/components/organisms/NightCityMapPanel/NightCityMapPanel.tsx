import React from 'react';
import { CyberIcon } from '../../atoms/CyberIcon/CyberIcon';
import { DistrictHotspot } from '../../molecules/DistrictHotspot/DistrictHotspot';
import { CoordinatesBar } from '../../molecules/CoordinatesBar/CoordinatesBar';
import { DistrictData } from '../../../types/cyberpunk';
import { getAssetUrl } from '../../../utils/assets';

interface NightCityMapPanelProps {
  districts: DistrictData[];
  onSelectDistrict: (district: DistrictData) => void;
  onHover?: () => void;
}

export const NightCityMapPanel: React.FC<NightCityMapPanelProps> = ({
  districts,
  onSelectDistrict,
  onHover
}) => {
  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          background: '#060609',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          boxShadow: '0 0 20px rgba(255, 0, 60, 0.2)',
          position: 'relative',
          height: '100%',
          clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(255, 0, 60, 0.3)'
          }}
        >
          <div style={{ width: '18px', height: '18px', filter: 'drop-shadow(0 0 6px var(--red-neon))' }}>
            <CyberIcon name="diamond" size={18} color="var(--red-neon)" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '20px',
                fontWeight: 800,
                letterSpacing: '1.8px',
                color: '#ffffff',
                lineHeight: 1.1,
                margin: 0
              }}
            >
              NIGHT CITY
            </h2>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                color: 'var(--red-bright)',
                letterSpacing: '1.4px',
                textTransform: 'uppercase',
                marginTop: '3px'
              }}
            >
              SECTOR CARTOGRAPHY & TELEMETRY
            </span>
          </div>
        </div>

        {/* Map Display Container */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            flex: 1,
            minHeight: 'clamp(360px, 48vh, 620px)',
            border: '1px solid rgba(216, 17, 36, 0.45)',
            background: '#040406',
            overflow: 'hidden',
            cursor: 'crosshair'
          }}
        >
          <img
            src={getAssetUrl('/images/map.jpg')}
            alt="Night City Map"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              filter: 'contrast(1.15) brightness(1.05)'
            }}
          />

          {/* Interactive District Hotspots */}
          {districts.map(district => (
            <DistrictHotspot
              key={district.id}
              district={district}
              onClick={() => onSelectDistrict(district)}
              onHover={onHover}
            />
          ))}
        </div>

        {/* Coordinates Bar */}
        <CoordinatesBar />
      </div>
    </aside>
  );
};
