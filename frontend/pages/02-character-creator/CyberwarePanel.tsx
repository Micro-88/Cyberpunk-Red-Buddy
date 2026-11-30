import React, { useState } from 'react';
import { CyberwareData, FoundationalCyberware, CyberwareOptionSlot } from '../../types/character';
import { AnatomicalWireframe } from './AnatomicalWireframe';

interface CyberwarePanelProps {
  cyberware: CyberwareData;
  onChangeCyberware?: (updated: CyberwareData) => void;
  onChangeFoundational?: (slotKey: keyof CyberwareData, updated: Partial<FoundationalCyberware>) => void;
  onHover?: () => void;
}

type TabFilter = 'all' | 'senses_neural' | 'limbs' | 'body_mods';

interface CyberwareTableCardProps {
  title: string;
  icon: string;
  isFoundational?: boolean;
  baseInstalled?: boolean;
  baseRequiresCheckbox?: boolean;
  onToggleBase?: (installed: boolean) => void;
  items: CyberwareOptionSlot[];
  onAddItem: (name: string, description: string, hl: number) => void;
  onDeleteItem: (id: string) => void;
  onUpdateItem?: (id: string, updated: Partial<CyberwareOptionSlot>) => void;
  onHover?: () => void;
}

const CyberwareTableCard: React.FC<CyberwareTableCardProps> = ({
  title,
  icon,
  isFoundational = false,
  baseInstalled = false,
  baseRequiresCheckbox = false,
  onToggleBase,
  items,
  onAddItem,
  onDeleteItem,
  onUpdateItem,
  onHover
}) => {
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newHl, setNewHl] = useState('2');

  const canAddOptions = !baseRequiresCheckbox || baseInstalled;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAddOptions || !newName.trim()) return;
    const parsedHl = Math.max(0, parseInt(newHl, 10) || 0);
    onAddItem(newName.trim(), newDesc.trim(), parsedHl);
    setNewName('');
    setNewDesc('');
    setNewHl('2');
  };

  return (
    <div
      onMouseEnter={onHover}
      style={{
        background: '#07070b',
        border: '1px solid ' + (baseInstalled || !baseRequiresCheckbox ? 'rgba(255, 0, 60, 0.35)' : 'rgba(255, 255, 255, 0.12)'),
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
        position: 'relative'
      }}
    >
      {/* Table Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255, 0, 60, 0.2)',
          paddingBottom: '6px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '13px' }}>{icon}</span>
          <strong
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '13px',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '1px',
              textTransform: 'uppercase'
            }}
          >
            {title}
          </strong>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              color: 'var(--red-bright)',
              background: 'rgba(255, 0, 60, 0.1)',
              padding: '1px 5px',
              borderRadius: '2px'
            }}
          >
            {items.length} {items.length === 1 ? 'SLOT' : 'SLOTS'}
          </span>
        </div>

        {/* Foundational Checkbox */}
        {baseRequiresCheckbox && onToggleBase && (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              userSelect: 'none',
              background: baseInstalled ? 'rgba(0, 255, 102, 0.12)' : 'rgba(255, 0, 60, 0.08)',
              border: '1px solid ' + (baseInstalled ? '#00ff66' : 'rgba(255, 0, 60, 0.3)'),
              padding: '2px 8px',
              borderRadius: '2px'
            }}
          >
            <input
              type="checkbox"
              checked={baseInstalled}
              onChange={(e) => onToggleBase(e.target.checked)}
              style={{ cursor: 'pointer', accentColor: 'var(--red-neon)' }}
            />
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 700,
                color: baseInstalled ? '#00ff66' : 'rgba(255, 255, 255, 0.6)'
              }}
            >
              {baseInstalled ? 'BASE INSTALLED' : 'INSTALL BASE'}
            </span>
          </label>
        )}
      </div>

      {/* Warning if base is required but not installed */}
      {baseRequiresCheckbox && !baseInstalled && (
        <div
          style={{
            background: 'rgba(255, 170, 0, 0.08)',
            border: '1px dashed rgba(255, 170, 0, 0.35)',
            padding: '7px 10px',
            color: '#ffbb33',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span>🔒</span>
          <span>Base hardware required. Check box above to install and mount options.</span>
        </div>
      )}

      {/* Cybernetics Items Table */}
      {items.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 1.8fr 45px 24px',
              gap: '4px',
              background: 'rgba(255, 0, 60, 0.12)',
              padding: '3px 6px',
              fontFamily: 'var(--font-mono)',
              fontSize: '9.5px',
              color: 'var(--red-bright)',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}
          >
            <span>Cybernetic</span>
            <span>Description</span>
            <span style={{ textAlign: 'center' }}>HL</span>
            <span style={{ textAlign: 'center' }}></span>
          </div>

          {items.map((slot) => (
            <div
              key={slot.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '1.2fr 1.8fr 45px 24px',
                gap: '4px',
                alignItems: 'center',
                background: 'rgba(20, 20, 28, 0.85)',
                border: '1px solid rgba(255, 0, 60, 0.15)',
                padding: '4px 6px',
                fontSize: '11px'
              }}
            >
              {/* Name */}
              <input
                type="text"
                value={slot.name}
                onChange={(e) => onUpdateItem?.(slot.id, { name: e.target.value })}
                placeholder="Name"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 600,
                  outline: 'none',
                  width: '100%'
                }}
              />

              {/* Description */}
              <input
                type="text"
                value={slot.data || ''}
                onChange={(e) => onUpdateItem?.(slot.id, { data: e.target.value })}
                placeholder="Description / Effect"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  outline: 'none',
                  width: '100%'
                }}
              />

              {/* Humanity Loss */}
              <div style={{ textAlign: 'center' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10px',
                    fontWeight: 700,
                    color: slot.humanityLoss > 0 ? 'var(--red-neon)' : '#00ff66'
                  }}
                >
                  {slot.humanityLoss > 0 ? `-${slot.humanityLoss}` : '0'}
                </span>
              </div>

              {/* Delete Button */}
              <button
                type="button"
                onClick={() => onDeleteItem(slot.id)}
                title="Remove cyberware item"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ff3366',
                  cursor: 'pointer',
                  fontSize: '12px',
                  lineHeight: '14px',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      ) : (
        canAddOptions && (
          <div
            style={{
              padding: '8px 10px',
              fontFamily: 'var(--font-mono)',
              fontSize: '10.5px',
              color: 'rgba(255, 255, 255, 0.4)',
              textAlign: 'center',
              border: '1px dashed rgba(255, 0, 60, 0.15)'
            }}
          >
            No cybernetics installed in this table. Add below:
          </div>
        )
      )}

      {/* Add New Cyberware Row */}
      <form
        onSubmit={handleAdd}
        style={{
          display: 'grid',
          gridTemplateColumns: '1.2fr 1.8fr 50px 60px',
          gap: '4px',
          alignItems: 'center',
          marginTop: '2px',
          opacity: canAddOptions ? 1 : 0.4,
          pointerEvents: canAddOptions ? 'auto' : 'none'
        }}
      >
        <input
          type="text"
          placeholder={canAddOptions ? 'Add implant name...' : 'Base required'}
          disabled={!canAddOptions}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          style={{
            background: '#09090e',
            border: '1px solid rgba(255, 0, 60, 0.3)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            padding: '4px 6px',
            borderRadius: '2px',
            outline: 'none'
          }}
        />

        <input
          type="text"
          placeholder={canAddOptions ? 'Description / effect...' : 'Install base above'}
          disabled={!canAddOptions}
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          style={{
            background: '#09090e',
            border: '1px solid rgba(255, 0, 60, 0.3)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            padding: '4px 6px',
            borderRadius: '2px',
            outline: 'none'
          }}
        />

        <input
          type="number"
          min={0}
          max={30}
          placeholder="HL"
          disabled={!canAddOptions}
          value={newHl}
          onChange={(e) => setNewHl(e.target.value)}
          style={{
            background: '#09090e',
            border: '1px solid rgba(255, 0, 60, 0.3)',
            color: 'var(--red-neon)',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            fontWeight: 700,
            textAlign: 'center',
            padding: '4px 2px',
            borderRadius: '2px',
            outline: 'none'
          }}
        />

        <button
          type="submit"
          disabled={!canAddOptions || !newName.trim()}
          style={{
            background: canAddOptions && newName.trim() ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.15)',
            border: '1px solid var(--red-border)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '10.5px',
            fontWeight: 700,
            padding: '4px 8px',
            borderRadius: '2px',
            cursor: canAddOptions && newName.trim() ? 'pointer' : 'not-allowed',
            transition: 'all 0.15s ease'
          }}
        >
          + ADD
        </button>
      </form>
    </div>
  );
};

export const CyberwarePanel: React.FC<CyberwarePanelProps> = ({
  cyberware,
  onChangeCyberware,
  onChangeFoundational,
  onHover
}) => {
  const [activeFilter, setActiveFilter] = useState<TabFilter>('all');
  const [showWireframe, setShowWireframe] = useState<boolean>(true);

  // Helper to commit cyberware update
  const updateCyberware = (updater: (prev: CyberwareData) => CyberwareData) => {
    if (onChangeCyberware) {
      onChangeCyberware(updater(cyberware));
    }
  };

  // Foundational Slot Mutators
  const handleToggleFoundationalBase = (key: keyof CyberwareData, installed: boolean) => {
    if (onChangeCyberware) {
      updateCyberware(prev => ({
        ...prev,
        [key]: {
          ...(prev[key] as FoundationalCyberware),
          installed
        }
      }));
    } else if (onChangeFoundational) {
      onChangeFoundational(key, { installed });
    }
  };

  const handleAddFoundationalItem = (key: keyof CyberwareData, name: string, description: string, humanityLoss: number) => {
    const newItem: CyberwareOptionSlot = {
      id: `opt_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name,
      installed: true,
      humanityLoss,
      data: description
    };

    if (onChangeCyberware) {
      updateCyberware(prev => {
        const found = prev[key] as FoundationalCyberware;
        return {
          ...prev,
          [key]: {
            ...found,
            slots: [...(found.slots || []), newItem]
          }
        };
      });
    }
  };

  const handleDeleteFoundationalItem = (key: keyof CyberwareData, itemId: string) => {
    if (onChangeCyberware) {
      updateCyberware(prev => {
        const found = prev[key] as FoundationalCyberware;
        return {
          ...prev,
          [key]: {
            ...found,
            slots: (found.slots || []).filter(s => s.id !== itemId)
          }
        };
      });
    }
  };

  const handleUpdateFoundationalItem = (key: keyof CyberwareData, itemId: string, updated: Partial<CyberwareOptionSlot>) => {
    if (onChangeCyberware) {
      updateCyberware(prev => {
        const found = prev[key] as FoundationalCyberware;
        return {
          ...prev,
          [key]: {
            ...found,
            slots: (found.slots || []).map(s => (s.id === itemId ? { ...s, ...updated } : s))
          }
        };
      });
    }
  };

  // Freestanding Array Mutators (Internal, External, Fashionware, Borgware)
  const handleAddArrayItem = (key: 'internalCyberware' | 'externalCyberware' | 'fashionware' | 'borgware', name: string, description: string, humanityLoss: number) => {
    const newItem: CyberwareOptionSlot = {
      id: `opt_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name,
      installed: true,
      humanityLoss,
      data: description
    };

    if (onChangeCyberware) {
      updateCyberware(prev => ({
        ...prev,
        [key]: [...(prev[key] || []), newItem]
      }));
    }
  };

  const handleDeleteArrayItem = (key: 'internalCyberware' | 'externalCyberware' | 'fashionware' | 'borgware', itemId: string) => {
    if (onChangeCyberware) {
      updateCyberware(prev => ({
        ...prev,
        [key]: (prev[key] || []).filter(s => s.id !== itemId)
      }));
    }
  };

  const handleUpdateArrayItem = (key: 'internalCyberware' | 'externalCyberware' | 'fashionware' | 'borgware', itemId: string, updated: Partial<CyberwareOptionSlot>) => {
    if (onChangeCyberware) {
      updateCyberware(prev => ({
        ...prev,
        [key]: (prev[key] || []).map(s => (s.id === itemId ? { ...s, ...updated } : s))
      }));
    }
  };

  // Calculate Total Humanity Loss
  const calculateTotalHL = () => {
    let hl = 0;
    const foundationalKeys: (keyof CyberwareData)[] = [
      'rightCybereye', 'leftCybereye', 'cyberaudioSuite',
      'rightCyberarm', 'leftCyberarm', 'neuralLink',
      'rightCyberleg', 'leftCyberleg'
    ];

    foundationalKeys.forEach(k => {
      const f = cyberware[k] as FoundationalCyberware;
      if (f && f.installed) {
        (f.slots || []).forEach(s => {
          if (s.installed) hl += s.humanityLoss || 0;
        });
      }
    });

    (cyberware.internalCyberware || []).forEach(s => { if (s.installed) hl += s.humanityLoss || 0; });
    (cyberware.externalCyberware || []).forEach(s => { if (s.installed) hl += s.humanityLoss || 0; });
    (cyberware.fashionware || []).forEach(s => { if (s.installed) hl += s.humanityLoss || 0; });
    (cyberware.borgware || []).forEach(s => { if (s.installed) hl += s.humanityLoss || 0; });
    return hl;
  };

  const totalHL = calculateTotalHL();
  const empPenalty = Math.floor(totalHL / 10);

  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.94)',
        padding: '14px 16px',
        position: 'relative',
        boxShadow: '0 0 15px rgba(255, 0, 60, 0.1)',
        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
      }}
    >
      {/* Top Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '14px',
          paddingBottom: '10px',
          borderBottom: '1px solid rgba(255, 0, 60, 0.25)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: 'var(--red-neon)', fontSize: '16px' }}>🦾</span>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '16px',
              fontWeight: 800,
              letterSpacing: '1.5px',
              color: '#ffffff',
              textTransform: 'uppercase',
              margin: 0
            }}
          >
            CYBERWARE ARCHITECTURE
          </h2>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'var(--red-bright)',
              background: 'rgba(255, 0, 60, 0.12)',
              padding: '2px 8px',
              border: '1px solid var(--red-border)',
              borderRadius: '2px'
            }}
          >
            12 ARCHITECTURAL TABLES
          </span>
        </div>

        {/* Humanity Loss Counter & Wireframe Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setShowWireframe(!showWireframe)}
            onMouseEnter={onHover}
            style={{
              background: showWireframe ? 'rgba(255, 0, 60, 0.18)' : 'transparent',
              border: '1px solid var(--red-border)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              padding: '4px 10px',
              cursor: 'pointer',
              borderRadius: '2px'
            }}
          >
            {showWireframe ? 'HIDE WIREFRAME' : 'SHOW WIREFRAME'}
          </button>

          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              color: '#ffffff',
              background: 'rgba(255, 0, 60, 0.15)',
              padding: '4px 10px',
              border: '1px solid var(--red-border)',
              borderRadius: '2px'
            }}
          >
            TOTAL HL: <strong style={{ color: 'var(--red-neon)' }}>{totalHL} HL</strong>
            {empPenalty > 0 && (
              <span style={{ marginLeft: '6px', color: '#ff3366', fontWeight: 700 }}>
                (-{empPenalty} EMP)
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '14px',
          flexWrap: 'wrap',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          paddingBottom: '8px'
        }}
      >
        {[
          { id: 'all', label: 'ALL 12 TABLES' },
          { id: 'senses_neural', label: '1. SENSORY & NEURAL (4)' },
          { id: 'limbs', label: '2. CYBERLIMBS (4)' },
          { id: 'body_mods', label: '3. BODY MODS & PLATING (4)' }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id as TabFilter)}
            onMouseEnter={onHover}
            style={{
              background: activeFilter === tab.id ? 'var(--red-neon)' : '#07070b',
              border: '1px solid ' + (activeFilter === tab.id ? 'var(--red-bright)' : 'rgba(255, 0, 60, 0.3)'),
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              fontWeight: activeFilter === tab.id ? 700 : 400,
              padding: '5px 12px',
              cursor: 'pointer',
              borderRadius: '2px',
              transition: 'all 0.15s ease'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Center Wireframe (Optional Visual Header) */}
      {showWireframe && (
        <div
          style={{
            marginBottom: '16px',
            background: '#050508',
            border: '1px solid rgba(255, 0, 60, 0.25)',
            padding: '10px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <AnatomicalWireframe onHover={onHover} />
        </div>
      )}

      {/* Main 12-Table Content Sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* =========================================================================
            SECTION 1: SENSORY & NEURAL HARDWARE (Require Base Hardware Installation)
            ========================================================================= */}
        {(activeFilter === 'all' || activeFilter === 'senses_neural') && (
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '12.5px',
                fontWeight: 800,
                color: 'var(--red-bright)',
                letterSpacing: '1px',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>🧠</span>
              <span>SENSORY &amp; NEURAL HARDWARE (CHECKBOX REQUIRED FOR OPTIONS)</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '12px' }}>
              {/* 1. Cyberaudio suite */}
              <CyberwareTableCard
                title="Cyberaudio suite"
                icon="🦻"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.cyberaudioSuite?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('cyberaudioSuite', inst)}
                items={cyberware.cyberaudioSuite?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('cyberaudioSuite', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('cyberaudioSuite', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('cyberaudioSuite', id, up)}
                onHover={onHover}
              />

              {/* 2. Neural Link */}
              <CyberwareTableCard
                title="Neural Link"
                icon="🧠"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.neuralLink?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('neuralLink', inst)}
                items={cyberware.neuralLink?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('neuralLink', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('neuralLink', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('neuralLink', id, up)}
                onHover={onHover}
              />

              {/* 3. Right Cybereye */}
              <CyberwareTableCard
                title="Right Cybereye"
                icon="👁️"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.rightCybereye?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('rightCybereye', inst)}
                items={cyberware.rightCybereye?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('rightCybereye', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('rightCybereye', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('rightCybereye', id, up)}
                onHover={onHover}
              />

              {/* 4. Left Cybereye */}
              <CyberwareTableCard
                title="Left Cybereye"
                icon="👁️"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.leftCybereye?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('leftCybereye', inst)}
                items={cyberware.leftCybereye?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('leftCybereye', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('leftCybereye', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('leftCybereye', id, up)}
                onHover={onHover}
              />
            </div>
          </div>
        )}

        {/* =========================================================================
            SECTION 2: CYBERNETIC LIMBS
            ========================================================================= */}
        {(activeFilter === 'all' || activeFilter === 'limbs') && (
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '12.5px',
                fontWeight: 800,
                color: 'var(--red-bright)',
                letterSpacing: '1px',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>🦾</span>
              <span>CYBERNETIC LIMBS (ARMS &amp; LEGS)</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '12px' }}>
              {/* 5. Right Cyberarm */}
              <CyberwareTableCard
                title="Right Cyberarm"
                icon="🦾"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.rightCyberarm?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('rightCyberarm', inst)}
                items={cyberware.rightCyberarm?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('rightCyberarm', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('rightCyberarm', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('rightCyberarm', id, up)}
                onHover={onHover}
              />

              {/* 6. Left Cyberarm */}
              <CyberwareTableCard
                title="Left Cyberarm"
                icon="🦾"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.leftCyberarm?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('leftCyberarm', inst)}
                items={cyberware.leftCyberarm?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('leftCyberarm', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('leftCyberarm', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('leftCyberarm', id, up)}
                onHover={onHover}
              />

              {/* 7. Right Cyberleg */}
              <CyberwareTableCard
                title="Right Cyberleg"
                icon="🦿"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.rightCyberleg?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('rightCyberleg', inst)}
                items={cyberware.rightCyberleg?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('rightCyberleg', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('rightCyberleg', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('rightCyberleg', id, up)}
                onHover={onHover}
              />

              {/* 8. Left Cyberleg */}
              <CyberwareTableCard
                title="Left Cyberleg"
                icon="🦿"
                isFoundational
                baseRequiresCheckbox
                baseInstalled={cyberware.leftCyberleg?.installed || false}
                onToggleBase={(inst) => handleToggleFoundationalBase('leftCyberleg', inst)}
                items={cyberware.leftCyberleg?.slots || []}
                onAddItem={(name, desc, hl) => handleAddFoundationalItem('leftCyberleg', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteFoundationalItem('leftCyberleg', id)}
                onUpdateItem={(id, up) => handleUpdateFoundationalItem('leftCyberleg', id, up)}
                onHover={onHover}
              />
            </div>
          </div>
        )}

        {/* =========================================================================
            SECTION 3: BODY IMPLANTS, PLATING, FASHIONWARE & BORGWARE
            ========================================================================= */}
        {(activeFilter === 'all' || activeFilter === 'body_mods') && (
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '12.5px',
                fontWeight: 800,
                color: 'var(--red-bright)',
                letterSpacing: '1px',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>🧬</span>
              <span>BODY IMPLANTS, EXTERNAL PLATING &amp; MODS</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '12px' }}>
              {/* 9. Internal Cyberware */}
              <CyberwareTableCard
                title="Internal Cyberware"
                icon="🫀"
                items={cyberware.internalCyberware || []}
                onAddItem={(name, desc, hl) => handleAddArrayItem('internalCyberware', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteArrayItem('internalCyberware', id)}
                onUpdateItem={(id, up) => handleUpdateArrayItem('internalCyberware', id, up)}
                onHover={onHover}
              />

              {/* 10. External Cyberware */}
              <CyberwareTableCard
                title="External Cyberware"
                icon="🛡️"
                items={cyberware.externalCyberware || []}
                onAddItem={(name, desc, hl) => handleAddArrayItem('externalCyberware', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteArrayItem('externalCyberware', id)}
                onUpdateItem={(id, up) => handleUpdateArrayItem('externalCyberware', id, up)}
                onHover={onHover}
              />

              {/* 11. Fashionware */}
              <CyberwareTableCard
                title="Fashionware"
                icon="✨"
                items={cyberware.fashionware || []}
                onAddItem={(name, desc, hl) => handleAddArrayItem('fashionware', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteArrayItem('fashionware', id)}
                onUpdateItem={(id, up) => handleUpdateArrayItem('fashionware', id, up)}
                onHover={onHover}
              />

              {/* 12. Borgware */}
              <CyberwareTableCard
                title="Borgware"
                icon="☠️"
                items={cyberware.borgware || []}
                onAddItem={(name, desc, hl) => handleAddArrayItem('borgware', name, desc, hl)}
                onDeleteItem={(id) => handleDeleteArrayItem('borgware', id)}
                onUpdateItem={(id, up) => handleUpdateArrayItem('borgware', id, up)}
                onHover={onHover}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
