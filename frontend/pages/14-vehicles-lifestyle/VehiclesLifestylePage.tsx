import React, { useEffect, useMemo, useState } from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { PlayerCharacterContextBar } from '../../ui-elements/characters/PlayerCharacterContextBar';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { gearItemToInventoryItem } from '../../utils/characterEquipmentMapper';
import { LockedFeaturePreview } from '../../ui-elements/characters/LockedFeaturePreview';

interface VehiclesLifestylePageProps {
  onNavigate: (routeId: string) => void;
}

export const VehiclesLifestylePage: React.FC<VehiclesLifestylePageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx } = useCyberAudio();
  const {
    activeCharacter,
    isLoadingActiveCharacter,
    isLoadingPlayerCharacters,
    activeCharacterError,
    refreshActiveCharacter,
    updateActiveCharacterData,
    playerAccessState,
  } = useCampaign();
  const [housingLocation, setHousingLocation] = useState('');
  const [housingRent, setHousingRent] = useState('');
  const [lifestyle, setLifestyle] = useState('');
  const [fashion, setFashion] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const inventory = activeCharacter?.characterData.inventory;
    setHousingLocation(inventory?.housingLocation || '');
    setHousingRent(inventory?.housingRent || '');
    setLifestyle(inventory?.lifestyle || '');
    setFashion(inventory?.fashion || '');
    setSaveError(null);
    setSaved(false);
  }, [activeCharacter?.id, activeCharacter?.characterData.inventory]);

  const vehicles = useMemo(
    () =>
      (activeCharacter?.characterData.inventory.gear || [])
        .map(gearItemToInventoryItem)
        .filter((item) => item.category === 'vehicles'),
    [activeCharacter?.characterData.inventory.gear]
  );

  const handleSaveLifestyle = async () => {
    if (!activeCharacter || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const result = await updateActiveCharacterData({
        ...activeCharacter.characterData,
        inventory: {
          ...activeCharacter.characterData.inventory,
          housingLocation,
          housingRent,
          lifestyle,
          fashion,
        },
      });
      if (!result.success) {
        setSaveError(result.error || 'Unable to save lifestyle details.');
        return;
      }
      setSaved(true);
    } catch (error: unknown) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save lifestyle details.');
    } finally {
      setIsSaving(false);
    }
  };

  const isLocked = playerAccessState.isFeatureLocked('inventory');

  return (
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', padding: '12px 18px', boxSizing: 'border-box' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.95)',
          boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
          padding: '16px 22px 14px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <PageTopHeader
          title="VEHICLES & LIFESTYLE"
          subtitle="OWNED TRANSPORT // HOUSING // LIFESTYLE"
          characterName={activeCharacter?.characterName || ''}
          readOnlyName
          progress={83}
          onHover={playHoverSfx}
        />

        <main className="cyber-page-layout">
          <CyberSidebar activeId="vehicles-lifestyle" onNavigate={onNavigate} onHover={playHoverSfx} />
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            {isLocked ? (
              isLoadingPlayerCharacters ? (
                <div role="status" style={{ padding: '36px', color: '#00f0ff', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
                  VERIFYING CHARACTER ACCESS...
                </div>
              ) : (
                <LockedFeaturePreview
                  feature="inventory"
                  onNavigate={onNavigate}
                  onHover={playHoverSfx}
                  onClickSfx={playClickSfx}
                />
              )
            ) : (
              <>
                <PlayerCharacterContextBar onNavigate={onNavigate} onActivated={refreshActiveCharacter} />
                {activeCharacterError && (
                  <div role="alert" className="vehicles-error-banner">⚠ {activeCharacterError}</div>
                )}
                {saveError && (
                  <div role="alert" className="vehicles-error-banner">⚠ {saveError}</div>
                )}
                {isLoadingActiveCharacter ? (
                  <div role="status" className="vehicles-empty-state">LOADING ACTIVE CHARACTER...</div>
                ) : !activeCharacter ? (
                  <div className="vehicles-empty-state">
                    Select an active character to view their owned vehicles and lifestyle details.
                  </div>
                ) : (
                  <>
                    <section className="vehicles-panel">
                      <div className="vehicles-section-heading">
                        <div>
                          <h2>OWNED VEHICLES</h2>
                          <p>Showing only vehicles already recorded in {activeCharacter.characterName}'s inventory.</p>
                        </div>
                        <span className="vehicles-count">{vehicles.length} {vehicles.length === 1 ? 'VEHICLE' : 'VEHICLES'}</span>
                      </div>
                      {vehicles.length === 0 ? (
                        <div className="vehicles-empty-state">No vehicles are recorded in this character's inventory.</div>
                      ) : (
                        <div className="vehicles-card-grid">
                          {vehicles.map((vehicle) => (
                            <article key={vehicle.id} className="vehicles-card">
                              <div className="vehicles-card-image">
                                <ItemGraphic id={vehicle.id} style={{ width: '82%', height: '82%' }} />
                              </div>
                              <div className="vehicles-card-content">
                                <div className="vehicles-card-title">
                                  <div>
                                    <h3>{vehicle.name}</h3>
                                    <span>{vehicle.type}</span>
                                  </div>
                                  <strong>QTY {vehicle.qty}</strong>
                                </div>
                                {vehicle.description && <p>{vehicle.description}</p>}
                                <div className="vehicles-card-stats">
                                  <span>TOP SPEED <b>{vehicle.specs?.range || 'Not recorded'}</b></span>
                                  <span>WEIGHT <b>{vehicle.weightKg ? `${vehicle.weightKg} kg` : 'Not recorded'}</b></span>
                                  <span>PRICE <b>{typeof vehicle.price === 'number' ? `${vehicle.price.toLocaleString()} eb` : 'Not recorded'}</b></span>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="vehicles-panel">
                      <div className="vehicles-section-heading">
                        <div>
                          <h2>HOUSING & LIFESTYLE</h2>
                          <p>Update this character's existing housing and lifestyle fields.</p>
                        </div>
                        <button
                          type="button"
                          className="vehicles-save-button"
                          disabled={isSaving}
                          onClick={() => {
                            playClickSfx();
                            void handleSaveLifestyle();
                          }}
                          onMouseEnter={playHoverSfx}
                        >
                          {isSaving ? 'SAVING...' : saved ? 'SAVED' : 'SAVE DETAILS'}
                        </button>
                      </div>
                      <div className="vehicles-lifestyle-grid">
                        <label>
                          HOUSING LOCATION
                          <input value={housingLocation} onChange={(event) => setHousingLocation(event.target.value)} />
                        </label>
                        <label>
                          RENT / COST
                          <input value={housingRent} onChange={(event) => setHousingRent(event.target.value)} />
                        </label>
                        <label>
                          LIFESTYLE
                          <input value={lifestyle} onChange={(event) => setLifestyle(event.target.value)} />
                        </label>
                        <label>
                          FASHION
                          <input value={fashion} onChange={(event) => setFashion(event.target.value)} />
                        </label>
                      </div>
                    </section>
                  </>
                )}
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};
