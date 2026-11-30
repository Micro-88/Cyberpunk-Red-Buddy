import React, { useState } from 'react';
import { WeaponItem, ArmorSection } from '../../types/character';
import { PRESET_WEAPONS, PRESET_ARMORS } from './characterRulesData';

interface WeaponsArmorPanelProps {
  weapons: WeaponItem[];
  armor: ArmorSection;
  onAddWeapon: (weapon: WeaponItem) => void;
  onRemoveWeapon: (weaponId: string) => void;
  onUpdateWeapon: (weaponId: string, updated: Partial<WeaponItem>) => void;
  onUpdateArmor: (slot: keyof ArmorSection, updated: any) => void;
  onHover?: () => void;
}

export const WeaponsArmorPanel: React.FC<WeaponsArmorPanelProps> = ({
  weapons,
  armor,
  onAddWeapon,
  onRemoveWeapon,
  onUpdateWeapon,
  onUpdateArmor,
  onHover
}) => {
  const [selectedPreset, setSelectedPreset] = useState<string>('');

  const handleAddPreset = () => {
    const found = PRESET_WEAPONS.find(w => w.id === selectedPreset);
    if (found) {
      onAddWeapon({ ...found, id: `${found.id}_${Date.now()}` });
      setSelectedPreset('');
    }
  };

  const handleAddCustom = () => {
    onAddWeapon({
      id: `custom_${Date.now()}`,
      name: 'Custom Firearm',
      dmg: '3D6',
      ammo: '12 (Med Pstl)',
      rof: 2,
      notes: 'Standard custom setup'
    });
  };

  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.92)',
        padding: '14px 16px',
        position: 'relative',
        boxShadow: '0 0 15px rgba(255, 0, 60, 0.1)',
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
          borderBottom: '1px solid rgba(255, 0, 60, 0.25)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>⚔</span>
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
            WEAPONS AND ARMOR
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <select
            value={selectedPreset}
            onChange={(e) => setSelectedPreset(e.target.value)}
            style={{
              background: '#07070b',
              border: '1px solid rgba(255, 0, 60, 0.4)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              padding: '3px 6px',
              borderRadius: '2px'
            }}
          >
            <option value="">Preset Weapons...</option>
            {PRESET_WEAPONS.map(w => (
              <option key={w.id} value={w.id}>{w.name} ({w.dmg})</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddPreset}
            disabled={!selectedPreset}
            style={{
              background: 'rgba(255, 0, 60, 0.15)',
              border: '1px solid var(--red-border)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              padding: '3px 8px',
              cursor: selectedPreset ? 'pointer' : 'not-allowed'
            }}
          >
            + ADD
          </button>
          <button
            type="button"
            onClick={handleAddCustom}
            style={{
              background: 'transparent',
              border: '1px solid var(--red-border)',
              color: 'var(--red-bright)',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              padding: '3px 8px',
              cursor: 'pointer'
            }}
          >
            + CUSTOM
          </button>
        </div>
      </div>

      {/* Two Column Layout: Weapons Table on Left, Armor Table on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '16px' }}>
        {/* Weapons List */}
        <div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 50px 70px 40px 1fr 24px',
              gap: '4px',
              background: 'rgba(255, 0, 60, 0.15)',
              padding: '4px 6px',
              borderBottom: '1px solid var(--red-border)',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              color: 'var(--red-bright)',
              fontWeight: 700
            }}
          >
            <span>WEAPON</span>
            <span style={{ textAlign: 'center' }}>DMG</span>
            <span style={{ textAlign: 'center' }}>AMMO</span>
            <span style={{ textAlign: 'center' }}>ROF</span>
            <span>NOTES</span>
            <span></span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px' }}>
            {weapons.length === 0 && (
              <div
                style={{
                  color: 'rgba(255, 255, 255, 0.4)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  padding: '16px 12px',
                  textAlign: 'center',
                  border: '1px dashed rgba(255, 0, 60, 0.25)',
                  background: 'rgba(5, 5, 8, 0.6)'
                }}
              >
                NO WEAPONS EQUIPPED // SELECT PRESET OR + CUSTOM ABOVE
              </div>
            )}
            {weapons.map((w) => (
              <div
                key={w.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 50px 70px 40px 1fr 24px',
                  gap: '4px',
                  alignItems: 'center',
                  background: '#07070b',
                  border: '1px solid rgba(255, 0, 60, 0.2)',
                  padding: '4px 6px',
                  fontSize: '11px'
                }}
              >
                <input
                  type="text"
                  value={w.name}
                  onChange={(e) => onUpdateWeapon(w.id, { name: e.target.value })}
                  style={{ background: 'transparent', border: 'none', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
                />
                <input
                  type="text"
                  value={w.dmg}
                  onChange={(e) => onUpdateWeapon(w.id, { dmg: e.target.value })}
                  style={{ background: 'transparent', border: 'none', color: 'var(--red-neon)', fontWeight: 700, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
                />
                <input
                  type="text"
                  value={w.ammo}
                  onChange={(e) => onUpdateWeapon(w.id, { ammo: e.target.value })}
                  style={{ background: 'transparent', border: 'none', color: '#dedede', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '10.5px', outline: 'none' }}
                />
                <input
                  type="number"
                  min={1}
                  max={2}
                  value={w.rof}
                  onChange={(e) => onUpdateWeapon(w.id, { rof: parseInt(e.target.value, 10) || 1 })}
                  style={{ background: 'transparent', border: 'none', color: '#ffffff', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
                />
                <input
                  type="text"
                  value={w.notes}
                  onChange={(e) => onUpdateWeapon(w.id, { notes: e.target.value })}
                  style={{ background: 'transparent', border: 'none', color: 'rgba(255, 255, 255, 0.6)', fontFamily: 'var(--font-mono)', fontSize: '10px', outline: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => onRemoveWeapon(w.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#ff3366',
                    cursor: 'pointer',
                    fontSize: '12px',
                    padding: 0
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Armor Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '60px 1fr 40px 50px',
              gap: '6px',
              background: 'rgba(255, 0, 60, 0.15)',
              padding: '4px 6px',
              borderBottom: '1px solid var(--red-border)',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              color: 'var(--red-bright)',
              fontWeight: 700
            }}
          >
            <span>ARMOR</span>
            <span>TYPE</span>
            <span style={{ textAlign: 'center' }}>SP</span>
            <span style={{ textAlign: 'center' }}>PENALTY</span>
          </div>

          {/* Head Armor */}
          <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr 40px 50px', gap: '6px', alignItems: 'center', background: '#07070b', border: '1px solid rgba(255,0,60,0.2)', padding: '4px 6px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', fontWeight: 700 }}>Head</span>
            <input
              type="text"
              value={armor.head.name}
              onChange={(e) => onUpdateArmor('head', { ...armor.head, name: e.target.value })}
              style={{ background: 'transparent', border: 'none', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
            />
            <input
              type="number"
              min={0}
              max={25}
              value={armor.head.sp}
              onChange={(e) => onUpdateArmor('head', { ...armor.head, sp: parseInt(e.target.value, 10) || 0 })}
              style={{ background: 'transparent', border: 'none', color: 'var(--red-neon)', fontWeight: 800, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', outline: 'none' }}
            />
            <input
              type="number"
              value={armor.head.penalty}
              onChange={(e) => onUpdateArmor('head', { ...armor.head, penalty: parseInt(e.target.value, 10) || 0 })}
              style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
            />
          </div>

          {/* Body Armor */}
          <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr 40px 50px', gap: '6px', alignItems: 'center', background: '#07070b', border: '1px solid rgba(255,0,60,0.2)', padding: '4px 6px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', fontWeight: 700 }}>Body</span>
            <input
              type="text"
              value={armor.body.name}
              onChange={(e) => onUpdateArmor('body', { ...armor.body, name: e.target.value })}
              style={{ background: 'transparent', border: 'none', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
            />
            <input
              type="number"
              min={0}
              max={25}
              value={armor.body.sp}
              onChange={(e) => onUpdateArmor('body', { ...armor.body, sp: parseInt(e.target.value, 10) || 0 })}
              style={{ background: 'transparent', border: 'none', color: 'var(--red-neon)', fontWeight: 800, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', outline: 'none' }}
            />
            <input
              type="number"
              value={armor.body.penalty}
              onChange={(e) => onUpdateArmor('body', { ...armor.body, penalty: parseInt(e.target.value, 10) || 0 })}
              style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
            />
          </div>

          {/* Shield */}
          <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr 40px 50px', gap: '6px', alignItems: 'center', background: '#07070b', border: '1px solid rgba(255,0,60,0.2)', padding: '4px 6px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', fontWeight: 700 }}>Shield</span>
            <input
              type="text"
              value={armor.shield.name}
              onChange={(e) => onUpdateArmor('shield', { ...armor.shield, name: e.target.value })}
              style={{ background: 'transparent', border: 'none', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
            />
            <input
              type="number"
              min={0}
              max={30}
              value={armor.shield.sp}
              onChange={(e) => onUpdateArmor('shield', { ...armor.shield, sp: parseInt(e.target.value, 10) || 0 })}
              style={{ background: 'transparent', border: 'none', color: 'var(--red-neon)', fontWeight: 800, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', outline: 'none' }}
            />
            <span style={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', fontSize: '11px' }}>—</span>
          </div>

          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--red-neon)', fontStyle: 'italic', marginTop: '2px' }}>
            * Armor penalty applies directly to REF, DEX &amp; MOVE when worn.
          </span>
        </div>
      </div>
    </div>
  );
};
