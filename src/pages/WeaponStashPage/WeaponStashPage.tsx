import React, { useState } from 'react';
import { CyberCorner } from '../../components/atoms/CyberCorner/CyberCorner';
import { CyberSidebar } from '../../components/molecules/CyberSidebar/CyberSidebar';
import { PageTopHeader } from '../../components/molecules/PageTopHeader/PageTopHeader';
import { ItemGraphic } from '../../components/atoms/ItemGraphic/ItemGraphic';
import { INITIAL_STASH_WEAPONS, WEAPON_CLASSES, AVAILABLE_ATTACHMENTS } from '../../data/weaponStashData';
import { INITIAL_QUICK_SLOTS } from '../../data/inventoryData';
import { StashWeapon, WeaponClass, WeaponAttachment } from '../../types/inventory';
import { useCyberAudio } from '../../hooks/useCyberAudio';

interface WeaponStashPageProps {
  onNavigate: (routeId: string) => void;
}

export const WeaponStashPage: React.FC<WeaponStashPageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [activeClass, setActiveClass] = useState<WeaponClass>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [rarityFilter, setRarityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('name');
  const [weapons, setWeapons] = useState<StashWeapon[]>(INITIAL_STASH_WEAPONS);
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>('arasaka-1204');
  const [editingSubTab, setEditingSubTab] = useState<'attachments' | 'stats' | 'mods' | 'details'>('attachments');
  const [attachmentSlotFilter, setAttachmentSlotFilter] = useState<'muzzle' | 'optics' | 'underbarrel' | 'siderail' | 'magazine'>('muzzle');
  const [isSavedRecently, setIsSavedRecently] = useState<boolean>(false);
  const [appliedFeedback, setAppliedFeedback] = useState<boolean>(false);

  const selectedWeapon = weapons.find(w => w.id === selectedWeaponId) || weapons[0];

  // Filtering & Sorting
  const filteredWeapons = weapons.filter(w => {
    const matchesClass = activeClass === 'all' || w.weaponClass === activeClass;
    const matchesSearch = w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          w.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRarity = rarityFilter === 'all' || w.rarity.toLowerCase() === rarityFilter.toLowerCase();
    return matchesClass && matchesSearch && matchesRarity;
  }).sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'damage') return (b.damage || '').localeCompare(a.damage || '');
    if (sortBy === 'weight') return b.weightKg - a.weightKg;
    return 0;
  });

  const handleToggleEquip = (id: string) => {
    playClickSfx();
    setWeapons(prev => prev.map(w => {
      if (w.id === id) {
        return { ...w, status: w.status === 'Equipped' ? 'Stashed' : 'Equipped' };
      }
      return w;
    }));
  };

  const handleInstallAttachment = (attachment: WeaponAttachment) => {
    playClickSfx();
    setWeapons(prev => prev.map(w => {
      if (w.id === selectedWeaponId) {
        return {
          ...w,
          attachments: {
            ...w.attachments,
            [attachment.slot]: attachment.name
          }
        };
      }
      return w;
    }));
  };

  const handleRemoveAttachment = (slot: 'muzzle' | 'optics' | 'underbarrel' | 'siderail' | 'magazine') => {
    playClickSfx();
    setWeapons(prev => prev.map(w => {
      if (w.id === selectedWeaponId) {
        return {
          ...w,
          attachments: {
            ...w.attachments,
            [slot]: undefined
          }
        };
      }
      return w;
    }));
  };

  const handleApplyChanges = () => {
    playModalSfx();
    setAppliedFeedback(true);
    setTimeout(() => setAppliedFeedback(false), 2000);
  };

  const handleSaveChanges = () => {
    playModalSfx();
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2200);
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.95)',
          boxShadow: '0 0 25px rgba(255, 0, 60, 0.15), inset 0 0 35px rgba(255, 0, 60, 0.04)',
          padding: '16px 22px 14px 22px'
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Top Header */}
        <PageTopHeader
          title="WEAPON STASH"
          subtitle="MANAGE // CUSTOMIZE // ARM YOURSELF"
          characterName="Raven Cruz"
          progress={83}
          onHover={playHoverSfx}
          actionRight={
            <button
              type="button"
              onClick={handleSaveChanges}
              onMouseEnter={playHoverSfx}
              style={{
                background: isSavedRecently ? '#00cc55' : 'var(--red-neon)',
                border: '1px solid ' + (isSavedRecently ? '#00ff66' : '#ff3366'),
                color: '#ffffff',
                padding: '8px 18px',
                fontFamily: 'var(--font-display)',
                fontSize: '13.5px',
                fontWeight: 700,
                letterSpacing: '1px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
                boxShadow: '0 0 10px rgba(255, 0, 60, 0.4)',
                transition: 'all 0.2s ease'
              }}
            >
              <span>💾</span>
              <span>{isSavedRecently ? 'SAVED!' : 'SAVE CHANGES'}</span>
            </button>
          }
        />

        {/* 2-Column Grid: Left Sidebar + Center Workstation */}
        <main style={{ display: 'grid', gridTemplateColumns: '310px 1fr', gap: '20px' }}>
          {/* Left Sidebar */}
          <CyberSidebar
            activeId="weapons"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          {/* Right Main Workstation */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top Weapon Class Tabs */}
            <nav
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                borderBottom: '1.5px solid var(--red-border)',
                paddingBottom: '2px',
                overflowX: 'auto'
              }}
            >
              {WEAPON_CLASSES.map((wc) => {
                const isActive = activeClass === wc.id;
                return (
                  <button
                    key={wc.id}
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      setActiveClass(wc.id);
                    }}
                    onMouseEnter={playHoverSfx}
                    style={{
                      padding: '10px 18px',
                      fontFamily: 'var(--font-display)',
                      fontSize: '13px',
                      fontWeight: 700,
                      letterSpacing: '1.2px',
                      cursor: 'pointer',
                      textTransform: 'uppercase',
                      color: isActive ? '#ffffff' : 'var(--red-bright)',
                      background: isActive
                        ? 'var(--red-neon)'
                        : 'linear-gradient(180deg, rgba(255, 0, 60, 0.08) 0%, rgba(10, 10, 15, 0.95) 100%)',
                      border: '1px solid ' + (isActive ? '#ff3366' : 'rgba(216, 17, 36, 0.4)'),
                      borderBottom: 'none',
                      clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                      boxShadow: isActive ? '0 0 16px rgba(255, 0, 60, 0.65)' : 'none',
                      transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                      outline: 'none',
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>{wc.icon}</span>
                    <span>{wc.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Stash Content Area: 2 Columns (Table on Left, Edit Weapon Studio on Right) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1.25fr', gap: '16px' }}>
              {/* Left Column: Table & Filters */}
              <div
                style={{
                  background: 'rgba(10, 10, 16, 0.92)',
                  border: '1px solid var(--red-border)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)'
                }}
              >
                {/* Search & Multi-Filters */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    placeholder="Search weapons..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: '130px',
                      background: '#07070b',
                      border: '1px solid rgba(255, 0, 60, 0.4)',
                      color: '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '13px',
                      padding: '6px 10px',
                      borderRadius: '2px',
                      outline: 'none'
                    }}
                  />
                  <select
                    value={activeClass}
                    onChange={(e) => setActiveClass(e.target.value as WeaponClass)}
                    style={{
                      background: '#07070b',
                      border: '1px solid rgba(255, 0, 60, 0.4)',
                      color: '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      padding: '6px 8px',
                      borderRadius: '2px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">All Types</option>
                    <option value="pistol">Pistol</option>
                    <option value="smg">SMG</option>
                    <option value="assault_rifle">Assault Rifle</option>
                    <option value="shotgun">Shotgun</option>
                    <option value="sniper">Sniper</option>
                    <option value="melee">Melee</option>
                    <option value="heavy">Heavy</option>
                  </select>
                  <select
                    value={rarityFilter}
                    onChange={(e) => setRarityFilter(e.target.value)}
                    style={{
                      background: '#07070b',
                      border: '1px solid rgba(255, 0, 60, 0.4)',
                      color: '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      padding: '6px 8px',
                      borderRadius: '2px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">All Rarities</option>
                    <option value="common">Common</option>
                    <option value="standard">Standard</option>
                    <option value="rare">Rare</option>
                    <option value="iconic">Iconic</option>
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{
                      background: '#07070b',
                      border: '1px solid rgba(255, 0, 60, 0.4)',
                      color: '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      padding: '6px 8px',
                      borderRadius: '2px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="name">Sort by: Name</option>
                    <option value="damage">Sort by: Damage</option>
                    <option value="weight">Sort by: Weight</option>
                  </select>
                </div>

                {/* Stash Table Header */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.4fr 1fr 60px 60px 65px 75px 65px',
                    padding: '6px 8px',
                    background: 'rgba(255, 0, 60, 0.1)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: 'var(--red-bright)',
                    borderBottom: '1px solid var(--red-border)'
                  }}
                >
                  <span>NAME</span>
                  <span>TYPE</span>
                  <span style={{ textAlign: 'center' }}>DAMAGE</span>
                  <span style={{ textAlign: 'center' }}>AMMO</span>
                  <span style={{ textAlign: 'right' }}>WEIGHT</span>
                  <span style={{ textAlign: 'center' }}>STATUS</span>
                  <span style={{ textAlign: 'center' }}>ACTION</span>
                </div>

                {/* Stash Table Rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '460px', overflowY: 'auto' }}>
                  {filteredWeapons.map(w => {
                    const isSelected = selectedWeaponId === w.id;
                    const isEquipped = w.status === 'Equipped';
                    return (
                      <div
                        key={w.id}
                        onClick={() => {
                          playClickSfx();
                          setSelectedWeaponId(w.id);
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1.4fr 1fr 60px 60px 65px 75px 65px',
                          alignItems: 'center',
                          padding: '7px 8px',
                          background: isSelected ? 'rgba(255, 0, 60, 0.22)' : 'rgba(15, 15, 22, 0.65)',
                          border: '1px solid ' + (isSelected ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.15)'),
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {/* Name + Thumbnail */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '28px', height: '22px', background: '#050508', border: '1px solid rgba(255, 0, 60, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <ItemGraphic id={w.id} style={{ width: '24px', height: '18px' }} />
                          </div>
                          <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: isSelected ? 700 : 500, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {w.name}
                          </span>
                        </div>

                        {/* Type */}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.7)' }}>
                          {w.type}
                        </span>

                        {/* Damage */}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#ff3366', fontWeight: 700, textAlign: 'center' }}>
                          {w.damage}
                        </span>

                        {/* Ammo */}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#ffffff', textAlign: 'center' }}>
                          {w.ammo}
                        </span>

                        {/* Weight */}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', textAlign: 'right' }}>
                          {w.weightKg} kg
                        </span>

                        {/* Status */}
                        <div style={{ textAlign: 'center' }}>
                          {isEquipped ? (
                            <span style={{ background: 'rgba(0, 204, 85, 0.2)', border: '1px solid #00cc55', color: '#00ff66', fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '2px' }}>
                              Equipped
                            </span>
                          ) : (
                            <span style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: '12px' }}>-</span>
                          )}
                        </div>

                        {/* Edit Button */}
                        <div style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playClickSfx();
                              setSelectedWeaponId(w.id);
                            }}
                            style={{
                              background: isSelected ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.1)',
                              border: '1px solid rgba(255, 0, 60, 0.4)',
                              color: '#ffffff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              cursor: 'pointer'
                            }}
                          >
                            EDIT
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: EDIT WEAPON Customization Studio */}
              {selectedWeapon && (
                <div
                  style={{
                    background: 'rgba(10, 10, 16, 0.95)',
                    border: '1.5px solid var(--red-border)',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    position: 'relative',
                    boxShadow: '0 0 15px rgba(255, 0, 60, 0.2)',
                    clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)'
                  }}
                >
                  {/* Studio Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 0, 60, 0.3)', paddingBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: 'var(--red-neon)', fontSize: '15px' }}>🔧</span>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 800, color: '#ffffff', letterSpacing: '1.5px', margin: 0 }}>
                        EDIT WEAPON
                      </h2>
                    </div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.45)' }}>
                      ID: {selectedWeapon.id}
                    </span>
                  </div>

                  {/* Weapon Preview & Meta */}
                  <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '14px', alignItems: 'center' }}>
                    <div
                      style={{
                        height: '90px',
                        background: 'radial-gradient(circle at center, rgba(255, 0, 60, 0.2) 0%, #060609 80%)',
                        border: '1px solid rgba(255, 0, 60, 0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px'
                      }}
                    >
                      <ItemGraphic id={selectedWeapon.id} style={{ width: '90%', height: '90%' }} />
                    </div>

                    <div>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 900, color: 'var(--red-neon)', letterSpacing: '1px', margin: 0 }}>
                        {selectedWeapon.name}
                      </h3>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: 'rgba(255, 255, 255, 0.65)' }}>
                        {selectedWeapon.type} · Standard · {selectedWeapon.rarity}
                      </span>
                      <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.8)', margin: '4px 0 0 0', lineHeight: '1.4' }}>
                        {selectedWeapon.description}
                      </p>
                    </div>
                  </div>

                  {/* Weapon Stats & Active Mods */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '10px', background: 'rgba(5, 5, 8, 0.6)', padding: '10px', border: '1px solid rgba(255, 0, 60, 0.2)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--red-bright)' }}>DAMAGE</span>
                        <span style={{ color: '#ffffff', fontWeight: 700 }}>{selectedWeapon.specs.damage}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--red-bright)' }}>RANGE</span>
                        <span style={{ color: '#ffffff' }}>{selectedWeapon.specs.range || 'Medium'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--red-bright)' }}>ROF</span>
                        <span style={{ color: '#ffffff' }}>{selectedWeapon.specs.rof || 'Semi-Auto'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--red-bright)' }}>MAGAZINE</span>
                        <span style={{ color: '#ffffff' }}>{selectedWeapon.specs.magazine || '12'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--red-bright)' }}>CALIBER</span>
                        <span style={{ color: '#ffffff' }}>{selectedWeapon.specs.caliber || '9mm'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--red-bright)' }}>WEIGHT</span>
                        <span style={{ color: '#ffffff' }}>{selectedWeapon.weightKg} kg</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                      <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>MODS</span>
                      {selectedWeapon.mods.map((mod, i) => (
                        <div key={i} style={{ color: '#00f0ff', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span>⚙</span>
                          <span>{mod}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Sub-Tabs: ATTACHMENTS / STATS / MODS / DETAILS */}
                  <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid rgba(255, 0, 60, 0.3)', paddingBottom: '4px' }}>
                    {(['attachments', 'stats', 'mods', 'details'] as const).map(tabKey => (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setEditingSubTab(tabKey);
                        }}
                        style={{
                          background: editingSubTab === tabKey ? 'rgba(255, 0, 60, 0.25)' : 'transparent',
                          border: '1px solid ' + (editingSubTab === tabKey ? 'var(--red-neon)' : 'transparent'),
                          color: editingSubTab === tabKey ? '#ffffff' : 'rgba(255, 255, 255, 0.65)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '4px 8px',
                          cursor: 'pointer',
                          textTransform: 'uppercase'
                        }}
                      >
                        {tabKey}
                      </button>
                    ))}
                  </div>

                  {/* Interactive Attachment Slots Blueprint */}
                  {editingSubTab === 'attachments' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
                        ATTACHMENTS SLOTS
                      </span>

                      {/* 5 Slots Interactive Cards */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }}>
                        {[
                          { slot: 'muzzle' as const, label: 'Muzzle' },
                          { slot: 'optics' as const, label: 'Optics' },
                          { slot: 'underbarrel' as const, label: 'Underbarrel' },
                          { slot: 'siderail' as const, label: 'Side Rail' },
                          { slot: 'magazine' as const, label: 'Magazine' }
                        ].map(s => {
                          const installed = selectedWeapon.attachments[s.slot];
                          const isFilterActive = attachmentSlotFilter === s.slot;
                          return (
                            <div
                              key={s.slot}
                              onClick={() => {
                                playClickSfx();
                                setAttachmentSlotFilter(s.slot);
                              }}
                              style={{
                                background: isFilterActive ? 'rgba(255, 0, 60, 0.2)' : '#07070b',
                                border: '1px solid ' + (installed ? 'var(--red-neon)' : isFilterActive ? '#00f0ff' : 'rgba(255, 0, 60, 0.25)'),
                                padding: '6px 4px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                textAlign: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)', fontWeight: 700 }}>
                                {s.label}
                              </span>
                              <span style={{ fontFamily: 'var(--font-body)', fontSize: '10.5px', color: installed ? '#ffffff' : 'rgba(255,255,255,0.4)', marginTop: '2px', fontWeight: installed ? 700 : 400 }}>
                                {installed ? installed : '(Empty)'}
                              </span>
                              {installed && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveAttachment(s.slot);
                                  }}
                                  style={{
                                    marginTop: '4px',
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#ff3366',
                                    fontSize: '9px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  [REMOVE]
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Available Attachments Selector */}
                      <div style={{ marginTop: '4px', background: 'rgba(5, 5, 8, 0.7)', border: '1px solid rgba(255, 0, 60, 0.2)', padding: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: '10.5px', color: 'var(--red-neon)', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>
                          AVAILABLE ATTACHMENTS ({attachmentSlotFilter.toUpperCase()})
                        </span>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '6px' }}>
                          {AVAILABLE_ATTACHMENTS.filter(att => att.slot === attachmentSlotFilter).map(att => {
                            const isInstalled = selectedWeapon.attachments[att.slot] === att.name;
                            return (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => handleInstallAttachment(att)}
                                style={{
                                  background: isInstalled ? 'rgba(0, 240, 255, 0.2)' : 'rgba(255, 0, 60, 0.08)',
                                  border: '1px solid ' + (isInstalled ? '#00f0ff' : 'rgba(255, 0, 60, 0.3)'),
                                  color: '#ffffff',
                                  padding: '5px',
                                  textAlign: 'left',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '2px'
                                }}
                              >
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 700 }}>
                                  {att.name}
                                </span>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: '#00f0ff' }}>
                                  {att.perk} {isInstalled && '✓'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {editingSubTab === 'stats' && (
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', padding: '10px', background: 'rgba(5,5,8,0.7)' }}>
                      <p>Weapon Accuracy Base: +2 with Smart Link</p>
                      <p>Muzzle Velocity: 410 m/s</p>
                      <p>Jam Probability: 2.1% under adverse environmental conditions</p>
                    </div>
                  )}

                  {editingSubTab === 'mods' && (
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', padding: '10px', background: 'rgba(5,5,8,0.7)' }}>
                      <p>Smart Link: Pairs with subdermal grip or Smart Glasses</p>
                      <p>Suppressor: Reduces acoustic signature by 80%, grants +1 to Stealth checks</p>
                    </div>
                  )}

                  {editingSubTab === 'details' && (
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', padding: '10px', background: 'rgba(5,5,8,0.7)' }}>
                      <p>Manufacturer: Arasaka Arms Division</p>
                      <p>Serial Number: AR-1204-992-NC</p>
                      <p>Origin: Tokyo / Night City Security Forces</p>
                    </div>
                  )}

                  {/* Actions: UNEQUIP, APPLY CHANGES, CLOSE */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '8px', marginTop: 'auto' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleEquip(selectedWeapon.id)}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: selectedWeapon.status === 'Equipped' ? 'transparent' : 'var(--red-neon)',
                        border: '1.5px solid var(--red-neon)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '13px',
                        fontWeight: 700,
                        letterSpacing: '1px',
                        padding: '8px 12px',
                        cursor: 'pointer'
                      }}
                    >
                      {selectedWeapon.status === 'Equipped' ? 'UNEQUIP' : 'EQUIP'}
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyChanges}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: appliedFeedback ? '#00cc55' : 'var(--red-neon)',
                        border: '1px solid ' + (appliedFeedback ? '#00ff66' : '#ff3366'),
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '13px',
                        fontWeight: 700,
                        letterSpacing: '1px',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        boxShadow: '0 0 10px rgba(255, 0, 60, 0.4)'
                      }}
                    >
                      {appliedFeedback ? 'CHANGES APPLIED!' : 'APPLY CHANGES'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Section: Quick Access Bar & Total Weight */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '16px', marginTop: '4px' }}>
              <div
                style={{
                  background: 'rgba(10, 10, 16, 0.92)',
                  border: '1px solid var(--red-border)',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>🎯</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '13px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                    QUICK ACCESS
                  </h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px' }}>
                  {INITIAL_QUICK_SLOTS.map(qs => (
                    <div
                      key={qs.slot}
                      style={{
                        height: '60px',
                        background: '#06060a',
                        border: '1px solid rgba(255, 0, 60, 0.35)',
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <span style={{ position: 'absolute', top: '2px', left: '4px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-neon)', fontWeight: 800 }}>
                        {qs.slot}
                      </span>
                      <ItemGraphic id={qs.itemId} style={{ width: '80%', height: '50%' }} />
                      {qs.ammo && (
                        <span style={{ position: 'absolute', bottom: '2px', right: '4px', fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#ffffff', fontWeight: 700 }}>
                          {qs.ammo}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Weight Monitor */}
              <div
                style={{
                  background: 'rgba(10, 10, 16, 0.92)',
                  border: '1px solid var(--red-border)',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: '8px',
                  clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>TOTAL STASH WEIGHT</span>
                  <span style={{ color: 'var(--red-neon)', fontWeight: 800 }}>18.4 / 50.0 kg</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#111', border: '1px solid var(--red-border)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ width: `${(18.4 / 50.0) * 100}%`, height: '100%', background: 'var(--red-neon)' }} />
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '12px',
            marginTop: '16px',
            borderTop: '1px solid var(--red-border)',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            letterSpacing: '2px',
            color: 'var(--red-bright)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>CYBERPUNK RED</span>
            <span>//</span>
            <span>WEAPON STASH</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>! NIGHT CITY</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
