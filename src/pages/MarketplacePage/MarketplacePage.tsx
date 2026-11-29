import React, { useState } from 'react';
import { CyberCorner } from '../../components/atoms/CyberCorner/CyberCorner';
import { CyberSidebar } from '../../components/molecules/CyberSidebar/CyberSidebar';
import { PageTopHeader } from '../../components/molecules/PageTopHeader/PageTopHeader';
import { ItemGraphic } from '../../components/atoms/ItemGraphic/ItemGraphic';
import { INITIAL_MARKETPLACE_ITEMS, MARKETPLACE_TABS } from '../../data/marketplaceData';
import { MarketplaceCategory, MarketplaceItem } from '../../types/inventory';
import { useCyberAudio } from '../../hooks/useCyberAudio';

interface MarketplacePageProps {
  onNavigate: (routeId: string) => void;
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [activeTab, setActiveTab] = useState<MarketplaceCategory>('weapons');
  const [credits, setCredits] = useState<number>(52340);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOption, setSortOption] = useState<string>('price-low');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [items] = useState<MarketplaceItem[]>(INITIAL_MARKETPLACE_ITEMS);
  const [selectedItemId, setSelectedItemId] = useState<string>('malorian-arms-3516');
  const [detailSubTab, setDetailSubTab] = useState<'description' | 'attachments'>('description');
  const [buyFeedback, setBuyFeedback] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<number>(1);

  const selectedItem = items.find(it => it.id === selectedItemId) || items[0];

  // Filter & Sort
  const filteredItems = items.filter(it => {
    const matchesCategory = activeTab === 'weapons' 
      ? it.category === 'weapons' || it.category === 'consumables' || it.category === 'vehicles' || it.category === 'ripperdocs' // in design all 16 show in grid
      : it.category === activeTab;
    const matchesSearch = it.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          it.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || it.type.toLowerCase() === typeFilter.toLowerCase();
    return matchesCategory && matchesSearch && matchesType;
  }).sort((a, b) => {
    if (sortOption === 'price-low') return a.price - b.price;
    if (sortOption === 'price-high') return b.price - a.price;
    if (sortOption === 'name') return a.name.localeCompare(b.name);
    return 0;
  });

  const handleBuy = (item: MarketplaceItem) => {
    if (credits < item.price) {
      playModalSfx();
      setBuyFeedback('INSUFFICIENT CREDITS!');
      setTimeout(() => setBuyFeedback(null), 2500);
      return;
    }
    playClickSfx();
    setCredits(prev => prev - item.price);
    setBuyFeedback(`PURCHASED: ${item.name}! DELIVERED TO STASH.`);
    setTimeout(() => setBuyFeedback(null), 3000);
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

        {/* Top Header with Currency Wallet */}
        <PageTopHeader
          title="MARKETPLACE"
          subtitle="BUY // SELL // UPGRADE"
          characterName="Raven Cruz"
          progress={83}
          onHover={playHoverSfx}
          actionRight={
            <div
              style={{
                background: 'rgba(255, 183, 0, 0.12)',
                border: '1.5px solid #ffb700',
                padding: '6px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
                boxShadow: '0 0 12px rgba(255, 183, 0, 0.3)'
              }}
            >
              <span style={{ color: '#ffb700', fontSize: '15px' }}>💳</span>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '16px', fontWeight: 900, color: '#ffb700', letterSpacing: '1px' }}>
                  ¥ {credits.toLocaleString()}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'rgba(255, 255, 255, 0.6)', letterSpacing: '1px' }}>
                  [CREDITS]
                </span>
              </div>
            </div>
          }
        />

        {/* 2-Column Grid: Left Sidebar + Center/Right Marketplace */}
        <main style={{ display: 'grid', gridTemplateColumns: '310px 1fr', gap: '20px' }}>
          {/* Left Sidebar */}
          <CyberSidebar
            activeId="marketplace"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          {/* Right Main Workstation */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top Marketplace Tabs */}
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
              {MARKETPLACE_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      setActiveTab(tab.id);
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
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* Notification Banner when bought */}
            {buyFeedback && (
              <div
                style={{
                  background: buyFeedback.includes('INSUFFICIENT') ? 'rgba(255, 0, 60, 0.25)' : 'rgba(0, 204, 85, 0.25)',
                  border: '1px solid ' + (buyFeedback.includes('INSUFFICIENT') ? 'var(--red-neon)' : '#00ff66'),
                  color: buyFeedback.includes('INSUFFICIENT') ? '#ff3366' : '#00ff66',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '8px 14px',
                  borderRadius: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <span>{buyFeedback.includes('INSUFFICIENT') ? '⚠' : '✓'}</span>
                <span>{buyFeedback}</span>
              </div>
            )}

            {/* Marketplace Content Layout: Grid (Left) + Detail & Buy Studio (Right) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.45fr 1.15fr', gap: '16px' }}>
              {/* Product Grid Area */}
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
                {/* Search & Sort Controls */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Search items..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      flex: 1,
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
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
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
                    <option value="assault rifle">Assault Rifle</option>
                    <option value="shotgun">Shotgun</option>
                    <option value="sniper rifle">Sniper Rifle</option>
                    <option value="melee">Melee</option>
                    <option value="vehicle">Vehicle</option>
                    <option value="consumable">Consumable</option>
                  </select>
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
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
                    <option value="price-low">Sort by: Price (Low)</option>
                    <option value="price-high">Sort by: Price (High)</option>
                    <option value="name">Sort by: Name</option>
                  </select>
                </div>

                {/* 4x4 Products Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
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
                          background: isSelected ? 'rgba(255, 0, 60, 0.18)' : 'rgba(15, 15, 22, 0.75)',
                          border: `1.5px solid ${isSelected ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.25)'}`,
                          padding: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          cursor: 'pointer',
                          position: 'relative',
                          boxShadow: isSelected ? '0 0 14px rgba(255, 0, 60, 0.5)' : 'none',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {/* Top Category Badge */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--red-neon)', fontSize: '11px' }}>
                            {item.category === 'vehicles' ? '🚗' : item.category === 'consumables' ? '💊' : '🔫'}
                          </span>
                        </div>

                        {/* Image Graphic */}
                        <div style={{ width: '100%', height: '65px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#050508', border: '1px solid rgba(255, 0, 60, 0.15)' }}>
                          <ItemGraphic id={item.id} style={{ width: '85%', height: '85%' }} />
                        </div>

                        {/* Title & Price */}
                        <div>
                          <div style={{ fontFamily: 'var(--font-display)', fontSize: '11.5px', fontWeight: 800, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.name}
                          </div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255, 255, 255, 0.6)' }}>
                            {item.type}
                          </div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 800, color: 'var(--red-neon)', marginTop: '2px' }}>
                            ¥ {item.price.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Controls */}
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setActivePage(p => Math.max(1, p - 1))}
                    style={{ background: 'transparent', border: '1px solid rgba(255,0,60,0.3)', color: '#ffffff', padding: '3px 8px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}
                  >
                    &lt;
                  </button>
                  {[1, 2, 3, 4, 5].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setActivePage(p)}
                      style={{
                        background: activePage === p ? 'var(--red-neon)' : 'transparent',
                        border: '1px solid ' + (activePage === p ? '#ff3366' : 'rgba(255,0,60,0.3)'),
                        color: '#ffffff',
                        padding: '3px 8px',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        fontWeight: activePage === p ? 700 : 400
                      }}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setActivePage(p => Math.min(5, p + 1))}
                    style={{ background: 'transparent', border: '1px solid rgba(255,0,60,0.3)', color: '#ffffff', padding: '3px 8px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}
                  >
                    &gt;
                  </button>
                </div>
              </div>

              {/* Product Inspection & Purchasing Studio */}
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
                  {/* Top Bar: Title & Price Tag */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 900, color: '#ffffff', letterSpacing: '1.5px', margin: 0 }}>
                        {selectedItem.name}
                      </h2>
                      <span style={{ display: 'inline-block', marginTop: '4px', background: 'var(--red-neon)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '10px', fontWeight: 800, padding: '2px 6px', letterSpacing: '1px' }}>
                        {selectedItem.type.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 900, color: 'var(--red-neon)' }}>
                      ¥ {selectedItem.price.toLocaleString()}
                    </div>
                  </div>

                  {/* High-Res Preview & Buy Button */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div
                      style={{
                        width: '100%',
                        height: '140px',
                        background: 'radial-gradient(circle at center, rgba(255, 0, 60, 0.2) 0%, #060609 80%)',
                        border: '1px solid rgba(255, 0, 60, 0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '10px'
                      }}
                    >
                      <ItemGraphic id={selectedItem.id} style={{ width: '85%', height: '85%' }} />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuy(selectedItem)}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: 'var(--red-neon)',
                        border: '1.5px solid #ff3366',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '14.5px',
                        fontWeight: 900,
                        letterSpacing: '1.5px',
                        padding: '10px 16px',
                        cursor: 'pointer',
                        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))',
                        boxShadow: '0 0 16px rgba(255, 0, 60, 0.55)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                      }}
                    >
                      <span>🛒</span>
                      <span>BUY (¥ {selectedItem.price.toLocaleString()})</span>
                    </button>
                  </div>

                  {/* Description */}
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '12.5px', lineHeight: '1.5', color: 'rgba(255, 255, 255, 0.85)', margin: 0 }}>
                    {selectedItem.description}
                  </p>

                  {/* Weapon Stats Meters & Requirements */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '10px', background: 'rgba(5, 5, 8, 0.6)', padding: '10px', border: '1px solid rgba(255, 0, 60, 0.2)' }}>
                    {/* Weapon Stats */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
                        WEAPON STATS
                      </span>
                      {selectedItem.specs && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'rgba(255,255,255,0.7)' }}>DAMAGE</span>
                            <span style={{ color: '#ff003c', fontWeight: 700 }}>{selectedItem.specs.damage || '4d6'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'rgba(255,255,255,0.7)' }}>RANGE</span>
                            <span style={{ color: '#ffffff' }}>{selectedItem.specs.range || 'Medium'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'rgba(255,255,255,0.7)' }}>ROF</span>
                            <span style={{ color: '#ffffff' }}>{selectedItem.specs.rof || 'Semi-Auto'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'rgba(255,255,255,0.7)' }}>MAGAZINE</span>
                            <span style={{ color: '#ffffff' }}>{selectedItem.specs.magazine || '12'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'rgba(255,255,255,0.7)' }}>CALIBER</span>
                            <span style={{ color: '#ffffff' }}>{selectedItem.specs.caliber || '9mm'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'rgba(255,255,255,0.7)' }}>WEIGHT</span>
                            <span style={{ color: '#ffffff' }}>{selectedItem.specs.weight || '1.2 kg'}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Requirements */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
                        REQUIREMENTS
                      </span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ color: 'var(--red-neon)' }}>🎯</span>
                          <span>{selectedItem.requirements?.skill || 'Handgun'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ color: '#00f0ff' }}>⚡</span>
                          <span>{selectedItem.requirements?.ref || 8} REF</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ color: '#ffb700' }}>🔧</span>
                          <span>{selectedItem.requirements?.tech || 5} TECH</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Attachments Summary */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
                      ATTACHMENTS
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 6px', background: 'rgba(255,0,60,0.06)' }}>
                        <span style={{ color: 'rgba(255,255,255,0.6)' }}>Muzzle:</span>
                        <span style={{ color: '#ffffff' }}>(Empty)</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 6px', background: 'rgba(255,0,60,0.06)' }}>
                        <span style={{ color: 'rgba(255,255,255,0.6)' }}>Optics:</span>
                        <span style={{ color: '#ffffff' }}>(Empty)</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 6px', background: 'rgba(255,0,60,0.06)' }}>
                        <span style={{ color: 'rgba(255,255,255,0.6)' }}>Underbarrel:</span>
                        <span style={{ color: '#ffffff' }}>(Empty)</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 6px', background: 'rgba(255,0,60,0.06)' }}>
                        <span style={{ color: 'rgba(255,255,255,0.6)' }}>Magazine:</span>
                        <span style={{ color: '#00f0ff' }}>Standard</span>
                      </div>
                    </div>
                  </div>

                  {/* Sub-Tabs: DESCRIPTION & COMPATIBLE ATTACHMENTS */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid rgba(255, 0, 60, 0.3)', paddingBottom: '3px' }}>
                      <button
                        type="button"
                        onClick={() => setDetailSubTab('description')}
                        style={{
                          background: detailSubTab === 'description' ? 'rgba(255, 0, 60, 0.25)' : 'transparent',
                          border: '1px solid ' + (detailSubTab === 'description' ? 'var(--red-neon)' : 'transparent'),
                          color: detailSubTab === 'description' ? '#ffffff' : 'rgba(255, 255, 255, 0.65)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          cursor: 'pointer'
                        }}
                      >
                        DESCRIPTION
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailSubTab('attachments')}
                        style={{
                          background: detailSubTab === 'attachments' ? 'rgba(255, 0, 60, 0.25)' : 'transparent',
                          border: '1px solid ' + (detailSubTab === 'attachments' ? 'var(--red-neon)' : 'transparent'),
                          color: detailSubTab === 'attachments' ? '#ffffff' : 'rgba(255, 255, 255, 0.65)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          cursor: 'pointer'
                        }}
                      >
                        COMPATIBLE ATTACHMENTS
                      </button>
                    </div>

                    <div style={{ background: 'rgba(5, 5, 8, 0.7)', padding: '8px', border: '1px solid rgba(255, 0, 60, 0.2)' }}>
                      {detailSubTab === 'description' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.85)' }}>
                          {(selectedItem.detailsBullets || [
                            '9mm caliber',
                            'Semi-automatic',
                            '12 round magazine',
                            'Reliable, durable, and easy to maintain'
                          ]).map((b, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ color: 'var(--red-neon)' }}>•</span>
                              <span>{b}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.85)' }}>
                          <div>• Muzzle: Suppressor, Compensator, Flash Hider</div>
                          <div>• Optics: Holographic Sight, Smart Scope</div>
                          <div>• Magazine: Extended 18-rnd Mag</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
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
            <span>NIGHT CITY MARKETPLACE</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>! NIGHT CITY</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
