import React from 'react';
import { InventoryData, InventoryGearItem, InventoryAmmoItem } from '../../types/character';

interface InventoryDetailsPanelProps {
  inventory: InventoryData;
  onChange: (updated: Partial<InventoryData>) => void;
  readOnlyCash?: boolean;
  onHover?: () => void;
}

export const InventoryDetailsPanel: React.FC<InventoryDetailsPanelProps> = ({
  inventory,
  onChange,
  readOnlyCash = true,
  onHover
}) => {
  const handleAddGear = () => {
    const newItem: InventoryGearItem = {
      id: `gear_${Date.now()}`,
      item: 'New Gear / Supply Item',
      notes: 'Notes & tactical utility'
    };
    onChange({ gear: [...inventory.gear, newItem] });
  };

  const handleRemoveGear = (id: string) => {
    onChange({ gear: inventory.gear.filter(g => g.id !== id) });
  };

  const handleUpdateGear = (id: string, updated: Partial<InventoryGearItem>) => {
    onChange({
      gear: inventory.gear.map(g => (g.id === id ? { ...g, ...updated } : g))
    });
  };

  const handleAddAmmo = () => {
    const newAmmo: InventoryAmmoItem = {
      id: `ammo_${Date.now()}`,
      type: 'Heavy Pistol Ammo',
      qty: 30
    };
    onChange({ ammo: [...inventory.ammo, newAmmo] });
  };

  const handleRemoveAmmo = (id: string) => {
    onChange({ ammo: inventory.ammo.filter(a => a.id !== id) });
  };

  const handleUpdateAmmo = (id: string, updated: Partial<InventoryAmmoItem>) => {
    onChange({
      ammo: inventory.ammo.map(a => (a.id === id ? { ...a, ...updated } : a))
    });
  };

  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.92)',
        padding: '14px 16px',
        position: 'relative',
        boxShadow: '0 0 15px var(--red-tint-sm)',
        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          paddingBottom: '8px',
          borderBottom: '1px solid var(--red-tint-md)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>🎒</span>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '14px',
              fontWeight: 800,
              letterSpacing: '1.5px',
              color: '#ffffff',
              textTransform: 'uppercase',
              margin: 0
            }}
          >
            INVENTORY / PERSONAL DETAILS
          </h2>
        </div>

        {/* Cash Eurodollars */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
            CASH:
          </span>
          <input
            type="number"
            min={0}
            value={inventory.cash}
            readOnly={readOnlyCash}
            disabled={readOnlyCash}
            title={readOnlyCash ? 'Eurobucks are managed by the GM and economy systems' : undefined}
            onChange={(e) => {
              if (!readOnlyCash) {
                onChange({ cash: parseInt(e.target.value, 10) || 0 });
              }
            }}
            style={{
              background: readOnlyCash ? 'rgba(7, 7, 11, 0.7)' : '#07070b',
              border: readOnlyCash ? '1px solid rgba(255,255,255,0.16)' : '1px solid var(--red-border)',
              color: '#00ff66',
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              fontWeight: 800,
              width: '85px',
              textAlign: 'center',
              padding: '2px 4px',
              outline: 'none',
              cursor: readOnlyCash ? 'not-allowed' : 'text',
              opacity: readOnlyCash ? 0.85 : 1
            }}
          />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00ff66', fontWeight: 700 }}>
            eb
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '16px' }}>
        {/* Gear and Notes */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', fontWeight: 700 }}>
              Gear and Notes
            </span>
            <button
              type="button"
              onClick={handleAddGear}
              onMouseEnter={onHover}
              style={{
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-border)',
                color: 'var(--red-bright)',
                fontFamily: 'var(--font-mono)',
                fontSize: '9.5px',
                padding: '2px 6px',
                cursor: 'pointer'
              }}
            >
              + Add Item
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {inventory.gear.length === 0 && (
              <div
                style={{
                  color: 'rgba(255, 255, 255, 0.4)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  padding: '12px 8px',
                  textAlign: 'center',
                  border: '1px dashed var(--red-tint-md)',
                  background: 'rgba(5, 5, 8, 0.5)'
                }}
              >
                NO GEAR REGISTERED // CLICK + ADD ITEM
              </div>
            )}
            {inventory.gear.map((g) => (
              <div
                key={g.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 20px',
                  gap: '6px',
                  background: '#07070b',
                  border: '1px solid var(--red-tint-md)',
                  padding: '3px 6px',
                  alignItems: 'center'
                }}
              >
                <input
                  type="text"
                  value={g.item}
                  onChange={(e) => handleUpdateGear(g.id, { item: e.target.value })}
                  style={{ background: 'transparent', border: 'none', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
                />
                <input
                  type="text"
                  value={g.notes}
                  onChange={(e) => handleUpdateGear(g.id, { notes: e.target.value })}
                  style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.6)', fontFamily: 'var(--font-mono)', fontSize: '10.5px', outline: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => handleRemoveGear(g.id)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--accent-highlight)', cursor: 'pointer', fontSize: '11px', padding: 0 }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Ammunition & Housing Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Ammunition */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', fontWeight: 700 }}>
                Ammunition
              </span>
              <button
                type="button"
                onClick={handleAddAmmo}
                style={{ background: 'transparent', border: '1px solid var(--red-border)', color: 'var(--red-bright)', fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '1px 5px', cursor: 'pointer' }}
              >
                + Add
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {inventory.ammo.length === 0 && (
                <div
                  style={{
                    color: 'rgba(255, 255, 255, 0.4)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10px',
                    padding: '8px 6px',
                    textAlign: 'center',
                    border: '1px dashed var(--red-tint-md)',
                    background: 'rgba(5, 5, 8, 0.5)'
                  }}
                >
                  NO AMMO REGISTERED // CLICK + ADD
                </div>
              )}
              {inventory.ammo.map(a => (
                <div key={a.id} style={{ display: 'grid', gridTemplateColumns: '1fr 50px 18px', gap: '4px', background: '#07070b', border: '1px solid var(--red-tint-md)', padding: '2px 4px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={a.type}
                    onChange={(e) => handleUpdateAmmo(a.id, { type: e.target.value })}
                    style={{ background: 'transparent', border: 'none', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', outline: 'none' }}
                  />
                  <input
                    type="number"
                    min={0}
                    value={a.qty}
                    onChange={(e) => handleUpdateAmmo(a.id, { qty: parseInt(e.target.value, 10) || 0 })}
                    style={{ background: 'transparent', border: 'none', color: 'var(--red-neon)', fontWeight: 700, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveAmmo(a.id)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--accent-highlight)', cursor: 'pointer', fontSize: '10px', padding: 0 }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Housing & Lifestyle */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', background: '#07070a', border: '1px solid var(--red-tint-strong)', padding: '6px' }}>
            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: 'rgba(255,255,255,0.6)' }}>
                Housing Location
              </label>
              <input
                type="text"
                value={inventory.housingLocation}
                onChange={(e) => onChange({ housingLocation: e.target.value })}
                style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', padding: '3px 4px' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: 'rgba(255,255,255,0.6)' }}>
                  Rent
                </label>
                <input
                  type="text"
                  value={inventory.housingRent}
                  onChange={(e) => onChange({ housingRent: e.target.value })}
                  style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', padding: '3px 4px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: 'rgba(255,255,255,0.6)' }}>
                  Lifestyle
                </label>
                <input
                  type="text"
                  value={inventory.lifestyle}
                  onChange={(e) => onChange({ lifestyle: e.target.value })}
                  style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', padding: '3px 4px' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
