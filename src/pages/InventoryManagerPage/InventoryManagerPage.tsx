import React, { useState } from 'react';
import { CyberCorner } from '../../components/atoms/CyberCorner/CyberCorner';
import { CyberSidebar } from '../../components/molecules/CyberSidebar/CyberSidebar';
import { PageTopHeader } from '../../components/molecules/PageTopHeader/PageTopHeader';
import { ItemGraphic } from '../../components/atoms/ItemGraphic/ItemGraphic';
import { INITIAL_INVENTORY_ITEMS, INITIAL_QUICK_SLOTS, CATEGORY_COUNTS } from '../../data/inventoryData';
import { InventoryItem, ItemCategory } from '../../types/inventory';
import { useCyberAudio } from '../../hooks/useCyberAudio';

interface InventoryManagerPageProps {
  onNavigate: (routeId: string) => void;
}

export const InventoryManagerPage: React.FC<InventoryManagerPageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [activeTab, setActiveTab] = useState<string>('inventory');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [items, setItems] = useState<InventoryItem[]>(INITIAL_INVENTORY_ITEMS);
  const [selectedItemId, setSelectedItemId] = useState<string>('arasaka-1204');
  const [isSavedRecently, setIsSavedRecently] = useState<boolean>(false);

  const selectedItem = items.find(i => i.id === selectedItemId) || items[0];

  // Filter items
  const filteredItems = items.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleToggleEquip = (id: string) => {
    playClickSfx();
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, isEquipped: !item.isEquipped };
      }
      return item;
    }));
  };

  const handleDropItem = (id: string) => {
    playModalSfx();
    setItems(prev => prev.filter(item => item.id !== id));
    if (selectedItemId === id && items.length > 1) {
      const remaining = items.filter(item => item.id !== id);
      setSelectedItemId(remaining[0].id);
    }
  };

  const handleSaveChanges = () => {
    playModalSfx();
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2200);
  };

  // Calculate current weight
  const currentWeight = items.reduce((acc, it) => acc + (it.weightKg * it.qty), 0).toFixed(1);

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
        {/* Corner Accents */}
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Top Header */}
        <PageTopHeader
          title="INVENTORY MANAGER"
          subtitle="GEAR // ITEMS // EQUIPMENT"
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

        {/* Main 2-Column Grid: Left Sidebar + Center/Right Workstation */}
        <main style={{ display: 'grid', gridTemplateColumns: '310px 1fr', gap: '20px' }}>
          {/* Left Sidebar */}
          <CyberSidebar
            activeId="inventory"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          {/* Right Main Workstation */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top Sub-Tabs */}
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
              {['INVENTORY', 'EQUIPMENT', 'CONSUMABLES', 'CYBERWARE', 'CURRENCY'].map((tab) => {
                const isActive = activeTab === tab.toLowerCase();
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      setActiveTab(tab.toLowerCase());
                    }}
                    onMouseEnter={playHoverSfx}
                    style={{
                      padding: '11px 24px',
                      fontFamily: 'var(--font-display)',
                      fontSize: '14.5px',
                      fontWeight: 700,
                      letterSpacing: '1.5px',
                      cursor: 'pointer',
                      textTransform: 'uppercase',
                      color: isActive ? '#ffffff' : 'var(--red-bright)',
                      background: isActive
                        ? 'var(--red-neon)'
                        : 'linear-gradient(180deg, rgba(255, 0, 60, 0.08) 0%, rgba(10, 10, 15, 0.95) 100%)',
                      border: '1px solid ' + (isActive ? '#ff3366' : 'rgba(216, 17, 36, 0.4)'),
                      borderBottom: 'none',
                      clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                      boxShadow: isActive ? '0 0 16px rgba(255, 0, 60, 0.65)' : 'none',
                      transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                      outline: 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {tab}
                  </button>
                );
              })}
            </nav>

            {/* Inventory Workspace: 3 Columns (Categories, Table, Item Inspector) */}
            <div style={{ display: 'grid', gridTemplateColumns: '220px 1.4fr 1.3fr', gap: '16px' }}>
              {/* Column 1: Categories Panel */}
              <div
                style={{
                  background: 'rgba(10, 10, 16, 0.92)',
                  border: '1px solid var(--red-border)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255, 0, 60, 0.25)', paddingBottom: '8px', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--red-neon)', fontSize: '14px' }}>✂</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                    CATEGORIES
                  </h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {CATEGORY_COUNTS.map(cat => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setSelectedCategory(cat.id as ItemCategory);
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '9px 12px',
                          background: isSelected ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.05)',
                          border: '1px solid ' + (isSelected ? '#ff3366' : 'rgba(255, 0, 60, 0.25)'),
                          color: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.85)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '13px',
                          fontWeight: isSelected ? 700 : 500,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'left'
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{cat.icon}</span>
                          <span>{cat.label}</span>
                        </span>
                        <span
                          style={{
                            background: isSelected ? '#ffffff' : 'rgba(255, 0, 60, 0.2)',
                            color: isSelected ? '#ff003c' : 'var(--red-bright)',
                            padding: '1px 6px',
                            borderRadius: '2px',
                            fontSize: '11px',
                            fontWeight: 800
                          }}
                        >
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: Inventory Items Table */}
              <div
                style={{
                  background: 'rgba(10, 10, 16, 0.92)',
                  border: '1px solid var(--red-border)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 0, 60, 0.25)', paddingBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--red-neon)', fontSize: '14px' }}>⚔</span>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                      INVENTORY ITEMS
                    </h3>
                  </div>
                </div>

                {/* Search Bar & Dropdown */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <input
                      type="text"
                      placeholder="Search items..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        background: '#07070b',
                        border: '1px solid rgba(255, 0, 60, 0.4)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        padding: '6px 10px',
                        borderRadius: '2px',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as ItemCategory)}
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
                    <option value="all">All Items</option>
                    <option value="weapons">Weapons</option>
                    <option value="armor">Armor</option>
                    <option value="cyberware">Cyberware</option>
                    <option value="consumables">Consumables</option>
                    <option value="tools">Tools</option>
                    <option value="clothing">Clothing</option>
                    <option value="misc">Miscellaneous</option>
                  </select>
                </div>

                {/* Table Header */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.4fr 1fr 50px 70px 24px',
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
                  <span style={{ textAlign: 'center' }}>QTY</span>
                  <span style={{ textAlign: 'right' }}>WEIGHT</span>
                  <span></span>
                </div>

                {/* Items Rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '420px', overflowY: 'auto' }}>
                  {filteredItems.map(item => {
                    const isSelected = selectedItemId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          playClickSfx();
                          setSelectedItemId(item.id);
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1.4fr 1fr 50px 70px 24px',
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
                            <ItemGraphic id={item.id} style={{ width: '24px', height: '18px' }} />
                          </div>
                          <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: isSelected ? 700 : 500, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.name}
                          </span>
                        </div>

                        {/* Type */}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.7)' }}>
                          {item.type}
                        </span>

                        {/* Qty */}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: '#ffffff', textAlign: 'center' }}>
                          {item.qty}
                        </span>

                        {/* Weight */}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', textAlign: 'right' }}>
                          {item.weightKg} kg
                        </span>

                        {/* Arrow */}
                        <span style={{ color: isSelected ? 'var(--red-neon)' : 'rgba(255, 255, 255, 0.4)', textAlign: 'right', fontWeight: 'bold' }}>
                          &gt;
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Column 3: Item Inspection / Detail Card */}
              {selectedItem && (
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
                  {/* Equipped Tag */}
                  {selectedItem.isEquipped && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        background: 'var(--red-neon)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        letterSpacing: '1px',
                        clipPath: 'polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 0 100%)'
                      }}
                    >
                      EQUIPPED
                    </div>
                  )}

                  {/* Main Graphic Preview */}
                  <div
                    style={{
                      width: '100%',
                      height: '140px',
                      background: 'radial-gradient(circle at center, rgba(255, 0, 60, 0.15) 0%, #060609 75%)',
                      border: '1px solid rgba(255, 0, 60, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden'
                    }}
                  >
                    <ItemGraphic id={selectedItem.id} style={{ width: '85%', height: '85%' }} />
                  </div>

                  {/* Title & Type */}
                  <div>
                    <h2
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '22px',
                        fontWeight: 900,
                        color: 'var(--red-neon)',
                        letterSpacing: '1.5px',
                        margin: 0,
                        textTransform: 'uppercase'
                      }}
                    >
                      {selectedItem.name}
                    </h2>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.65)', letterSpacing: '1px' }}>
                      {selectedItem.type.toUpperCase()} · {selectedItem.rarity || 'STANDARD'}
                    </span>
                  </div>

                  {/* Description */}
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '1.5', color: 'rgba(255, 255, 255, 0.85)', margin: 0 }}>
                    {selectedItem.description}
                  </p>

                  {/* Specs & Mods Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: 'rgba(5, 5, 8, 0.6)', padding: '10px', border: '1px solid rgba(255, 0, 60, 0.2)' }}>
                    {/* Left: Specs */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                      {selectedItem.specs?.damage && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--red-bright)' }}>DAMAGE</span>
                          <span style={{ color: '#ffffff', fontWeight: 700 }}>{selectedItem.specs.damage}</span>
                        </div>
                      )}
                      {selectedItem.specs?.range && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--red-bright)' }}>RANGE</span>
                          <span style={{ color: '#ffffff' }}>{selectedItem.specs.range}</span>
                        </div>
                      )}
                      {selectedItem.specs?.rof && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--red-bright)' }}>ROF</span>
                          <span style={{ color: '#ffffff' }}>{selectedItem.specs.rof}</span>
                        </div>
                      )}
                      {selectedItem.specs?.magazine && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--red-bright)' }}>MAGAZINE</span>
                          <span style={{ color: '#ffffff' }}>{selectedItem.specs.magazine}</span>
                        </div>
                      )}
                      {selectedItem.specs?.caliber && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--red-bright)' }}>CALIBER</span>
                          <span style={{ color: '#ffffff' }}>{selectedItem.specs.caliber}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--red-bright)' }}>WEIGHT</span>
                        <span style={{ color: '#ffffff' }}>{selectedItem.weightKg} kg</span>
                      </div>
                    </div>

                    {/* Right: Mods */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                      <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>MODS</span>
                      {selectedItem.mods && selectedItem.mods.length > 0 ? (
                        selectedItem.mods.map((mod, idx) => (
                          <div key={idx} style={{ color: '#00f0ff', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span>•</span>
                            <span>{mod}</span>
                          </div>
                        ))
                      ) : (
                        <span style={{ color: 'rgba(255, 255, 255, 0.4)' }}>No installed mods</span>
                      )}
                    </div>
                  </div>

                  {/* Condition Meter */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                      <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>CONDITION</span>
                      <span style={{ color: '#ffffff', fontWeight: 700 }}>{selectedItem.condition || 100}%</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#111', border: '1px solid var(--red-border)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${selectedItem.condition || 100}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #ff003c 0%, #ff3366 100%)',
                          boxShadow: '0 0 6px rgba(255, 0, 60, 0.6)'
                        }}
                      />
                    </div>
                  </div>

                  {/* Actions: UNEQUIP / EQUIP & DROP */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '8px', marginTop: 'auto' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleEquip(selectedItem.id)}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: selectedItem.isEquipped ? 'transparent' : 'var(--red-neon)',
                        border: '1.5px solid var(--red-neon)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '13px',
                        fontWeight: 700,
                        letterSpacing: '1px',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
                        boxShadow: selectedItem.isEquipped ? 'none' : '0 0 12px rgba(255, 0, 60, 0.5)'
                      }}
                    >
                      {selectedItem.isEquipped ? 'UNEQUIP' : 'EQUIP'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDropItem(selectedItem.id)}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: 'rgba(255, 0, 60, 0.1)',
                        border: '1px solid rgba(255, 0, 60, 0.35)',
                        color: 'var(--red-bright)',
                        fontFamily: 'var(--font-display)',
                        fontSize: '13px',
                        fontWeight: 700,
                        letterSpacing: '1px',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <span>🗑</span>
                      <span>DROP</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Row: Quick Slots + Loadout Summary + Backpack */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: '16px', marginTop: '6px' }}>
              {/* Quick Slots */}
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
                    QUICK SLOTS
                  </h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px' }}>
                  {INITIAL_QUICK_SLOTS.map(qs => (
                    <div
                      key={qs.slot}
                      style={{
                        height: '64px',
                        background: '#06060a',
                        border: '1px solid rgba(255, 0, 60, 0.35)',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: 'inset 0 0 8px rgba(0,0,0,0.8)'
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
                      {qs.count && (
                        <span style={{ position: 'absolute', bottom: '2px', right: '4px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-neon)', fontWeight: 700 }}>
                          {qs.count}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255, 255, 255, 0.45)' }}>
                  Drag items here for quick access in-game.
                </span>
              </div>

              {/* Loadout Summary */}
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
                  <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>👤</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '13px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                    LOADOUT SUMMARY
                  </h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'rgba(255,255,255,0.7)' }}>🔫 Weapons</span>
                    <span style={{ color: '#ffffff', fontWeight: 700 }}>2</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'rgba(255,255,255,0.7)' }}>🛡️ Armor</span>
                    <span style={{ color: '#ffffff', fontWeight: 700 }}>1</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'rgba(255,255,255,0.7)' }}>🧠 Cyberware</span>
                    <span style={{ color: '#ffffff', fontWeight: 700 }}>1</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'rgba(255,255,255,0.7)' }}>💊 Consumables</span>
                    <span style={{ color: '#ffffff', fontWeight: 700 }}>5</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,0,60,0.2)', paddingTop: '4px' }}>
                    <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>⚖ Total Weight</span>
                    <span style={{ color: 'var(--red-neon)', fontWeight: 800 }}>{currentWeight} kg</span>
                  </div>
                </div>

                {/* Weight Bar */}
                <div style={{ width: '100%', height: '6px', background: '#111', border: '1px solid var(--red-border)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ width: `${(parseFloat(currentWeight) / 20.0) * 100}%`, height: '100%', background: 'var(--red-neon)' }} />
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255,255,255,0.5)', textAlign: 'right' }}>
                  {currentWeight} / 20.0 kg
                </span>
              </div>

              {/* Backpack */}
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
                  <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>🎒</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '13px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                    BACKPACK
                  </h3>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '60px', height: '60px', background: '#050508', border: '1px solid rgba(255, 0, 60, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ItemGraphic id="backpack" style={{ width: '48px', height: '48px' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>
                      Standard Backpack
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#00f0ff' }}>
                      +50 kg capacity
                    </span>
                    <button
                      type="button"
                      onClick={() => playClickSfx()}
                      onMouseEnter={playHoverSfx}
                      style={{
                        marginTop: '4px',
                        background: 'transparent',
                        border: '1px solid var(--red-border)',
                        color: 'var(--red-bright)',
                        fontFamily: 'var(--font-display)',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '3px 8px',
                        cursor: 'pointer',
                        width: 'fit-content'
                      }}
                    >
                      UPGRADE
                    </button>
                  </div>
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
            <span>INVENTORY MANAGER</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>! NIGHT CITY</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
