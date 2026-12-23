import React, { useMemo, useState } from 'react';
import { CompleteCharacter } from '../../types/character';
import {
  CyberneticAssetRecord,
  CyberneticsBodySystem,
  InstalledCyberneticView,
} from '../../types/cybernetics';
import {
  buildQuickchangeInstallMutation,
  buildQuickchangeRemoveMutation,
  buildQuickchangeSwapMutation,
  evaluateQuickchangeEligibility,
  getBodySystemLabel,
} from '../../utils/cyberwareQuickchange';
import { evaluateCharacterCyberneticEffects } from '../../utils/cyberneticEffectProcessor';

interface CyberwareQuickchangeModalProps {
  isOpen: boolean;
  character: CompleteCharacter;
  ownedReadyAssets: CyberneticAssetRecord[];
  isBusy: boolean;
  onClose: () => void;
  onExecuteQuickchange: (params: {
    action: 'install' | 'remove' | 'swap';
    bodySystem: CyberneticsBodySystem;
    installAssetId?: string | null;
    removeAssetId?: string | null;
    removeSlotId?: string | null;
    removeItemName?: string;
    nextCharacter: CompleteCharacter;
    summaryMessage: string;
  }) => Promise<void>;
}

export const CyberwareQuickchangeModal: React.FC<CyberwareQuickchangeModalProps> = ({
  isOpen,
  character,
  ownedReadyAssets,
  isBusy,
  onClose,
  onExecuteQuickchange,
}) => {
  const [selectedInstallAssetId, setSelectedInstallAssetId] = useState<string>('');
  const [selectedTargetSystem, setSelectedTargetSystem] = useState<CyberneticsBodySystem | ''>('');
  const [localError, setLocalError] = useState<string | null>(null);

  const eligibility = useMemo(
    () => evaluateQuickchangeEligibility(character, ownedReadyAssets),
    [character, ownedReadyAssets]
  );

  const effects = useMemo(
    () => evaluateCharacterCyberneticEffects(character),
    [character]
  );

  if (!isOpen) return null;

  const handleInstallModule = async (
    asset: CyberneticAssetRecord,
    defaultSystem: CyberneticsBodySystem
  ) => {
    setLocalError(null);
    const chosenSystem =
      (selectedTargetSystem &&
        eligibility.compatibleSystems.includes(selectedTargetSystem) &&
        selectedTargetSystem) ||
      defaultSystem;
    const mutation = buildQuickchangeInstallMutation(character, asset, chosenSystem);
    if (mutation.error || !mutation.character) {
      setLocalError(mutation.error || 'Incompatible module or insufficient slots.');
      return;
    }
    await onExecuteQuickchange({
      action: 'install',
      bodySystem: chosenSystem,
      installAssetId: asset.id,
      nextCharacter: mutation.character,
      summaryMessage: `Quickchange installed ${asset.itemName} into ${getBodySystemLabel(chosenSystem)}.`,
    });
  };

  const handleRemoveModule = async (installed: InstalledCyberneticView) => {
    setLocalError(null);
    const mutation = buildQuickchangeRemoveMutation(character, installed);
    if (mutation.error || !mutation.character) {
      setLocalError(mutation.error || 'Cannot remove module.');
      return;
    }
    await onExecuteQuickchange({
      action: 'remove',
      bodySystem: installed.bodySystem,
      removeAssetId: installed.assetId || null,
      removeSlotId: installed.slotId,
      removeItemName: installed.name,
      nextCharacter: mutation.character,
      summaryMessage: `Quickchange stored ${installed.name} back into Owned Inventory.`,
    });
  };

  const handleSwapModule = async (installed: InstalledCyberneticView) => {
    setLocalError(null);
    const chosen = eligibility.compatibleOwnedAssets.find(
      (entry) => entry.asset.id === selectedInstallAssetId
    );
    if (!chosen) {
      setLocalError('Select an owned available module on the right before swapping.');
      return;
    }
    const mutation = buildQuickchangeSwapMutation(character, installed, chosen.asset);
    if (mutation.error || !mutation.character) {
      setLocalError(mutation.error || 'Swap failed compatibility or slot limits.');
      return;
    }
    await onExecuteQuickchange({
      action: 'swap',
      bodySystem: installed.bodySystem,
      installAssetId: chosen.asset.id,
      removeAssetId: installed.assetId || null,
      removeSlotId: installed.slotId,
      removeItemName: installed.name,
      nextCharacter: mutation.character,
      summaryMessage: `Quickchange swapped ${installed.name} → ${chosen.asset.itemName}.`,
    });
    setSelectedInstallAssetId('');
  };

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3100,
        background: 'rgba(4, 4, 9, 0.88)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={isBusy ? undefined : onClose}
    >
      <div
        className="cyber-modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '860px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#090a10',
          border: '1.5px solid #00f0ff',
          padding: '20px',
          display: 'grid',
          gap: '14px',
          boxShadow: '0 0 32px rgba(0, 240, 255, 0.3)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '10.5px', color: '#00f0ff', letterSpacing: '1.2px' }}>
              MODULAR QUICKCHANGE SYSTEM // NO EXTRA INSTALL COST
            </div>
            <h3 style={{ margin: '2px 0 0', color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '19px' }}>
              CYBERWARE QUICKCHANGE // {character.profile.name.toUpperCase()}
            </h3>
          </div>
          {!isBusy && (
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#ffffff',
                padding: '4px 10px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Active Mounts + Slot Capacity Telemetry */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {eligibility.mounts.map((m, idx) => (
            <div
              key={`${m.hostSystem}-${idx}`}
              style={{
                padding: '6px 10px',
                background: 'rgba(0, 240, 255, 0.08)',
                border: '1px solid rgba(0, 240, 255, 0.45)',
                fontSize: '11px',
                color: '#00f0ff',
              }}
            >
              <strong>{m.mountName}</strong> ({getBodySystemLabel(m.hostSystem)})
            </div>
          ))}
          {eligibility.compatibleSystems.map((sys) => {
            const cap = effects.slotCapacities[sys];
            if (!cap) return null;
            return (
              <div
                key={sys}
                style={{
                  padding: '6px 10px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  fontSize: '11px',
                  color: '#d5d5e2',
                }}
              >
                {cap.label}:{' '}
                <strong style={{ color: cap.installedCount >= cap.totalCapacity ? '#ffb700' : '#00ff88' }}>
                  {cap.installedCount} / {cap.totalCapacity} slots
                </strong>
              </div>
            );
          })}
        </div>

        <div style={{ fontSize: '11px', color: '#9ea0b6' }}>
          Quickchange swaps only compatible modules already owned in your inventory into compatible Quickchange mounts. Humanity and derived stats recalculate automatically. Permanent surgery &amp; new cyberware purchases still require the normal installation workflow.
        </div>

        {localError && (
          <div role="alert" style={{ padding: '8px 10px', border: '1px solid var(--accent-highlight)', color: '#ff8ea2', fontSize: '12px' }}>
            {localError}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '14px' }}>
          {/* Column 1: Currently Installed Compatible Modules */}
          <div style={{ border: '1px solid rgba(0, 255, 136, 0.35)', padding: '12px', display: 'grid', gap: '8px', alignContent: 'start' }}>
            <strong style={{ color: '#00ff88', fontSize: '12px' }}>
              CURRENTLY INSTALLED ({eligibility.compatibleInstalled.length})
            </strong>
            {eligibility.compatibleInstalled.length === 0 ? (
              <div style={{ fontSize: '11.5px', color: '#8f8fa0' }}>
                No compatible modular options currently slotted in your Quickchange mount(s).
              </div>
            ) : (
              eligibility.compatibleInstalled.map((inst) => (
                <div
                  key={inst.slotId}
                  style={{
                    padding: '9px 10px',
                    background: 'rgba(255, 255, 255, 0.035)',
                    border: '1px solid rgba(0, 255, 136, 0.3)',
                    display: 'grid',
                    gap: '6px',
                    fontSize: '11.5px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                    <strong style={{ color: '#ffffff' }}>{inst.name}</strong>
                    <span style={{ color: '#00f0ff', fontSize: '10.5px' }}>
                      {inst.slotsConsumed || 1} slot(s)
                    </span>
                  </div>
                  <div style={{ color: '#9ea0b6', fontSize: '10.5px' }}>
                    Mount: {getBodySystemLabel(inst.bodySystem)} // HL -{inst.humanityLoss}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRemoveModule(inst)}
                      style={{
                        background: 'var(--red-tint-sm)',
                        border: '1px solid var(--accent-highlight)',
                        color: '#ff8ea2',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '4px 9px',
                        cursor: 'pointer',
                      }}
                    >
                      REMOVE TO INVENTORY
                    </button>
                    {selectedInstallAssetId && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSwapModule(inst)}
                        style={{
                          background: 'rgba(255, 183, 0, 0.16)',
                          border: '1px solid #ffb700',
                          color: '#ffd166',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '4px 9px',
                          cursor: 'pointer',
                        }}
                      >
                        SWAP WITH SELECTED
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Column 2: Available Compatible Modules in Inventory */}
          <div style={{ border: '1px solid rgba(0, 240, 255, 0.35)', padding: '12px', display: 'grid', gap: '8px', alignContent: 'start' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <strong style={{ color: '#00f0ff', fontSize: '12px' }}>
                AVAILABLE MODULES IN INVENTORY ({eligibility.compatibleOwnedAssets.length})
              </strong>
              {eligibility.compatibleSystems.length > 1 && (
                <select
                  value={selectedTargetSystem}
                  onChange={(e) => setSelectedTargetSystem(e.target.value as CyberneticsBodySystem | '')}
                  style={{
                    background: '#050509',
                    border: '1px solid rgba(0, 240, 255, 0.4)',
                    color: '#ffffff',
                    fontSize: '10.5px',
                    padding: '3px 6px',
                  }}
                >
                  <option value="">Auto Mount Target</option>
                  {eligibility.compatibleSystems.map((sys) => (
                    <option key={sys} value={sys}>
                      Install into: {getBodySystemLabel(sys)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {eligibility.compatibleOwnedAssets.length === 0 ? (
              <div style={{ fontSize: '11.5px', color: '#8f8fa0' }}>
                No unequipped compatible modules in Owned Inventory.
              </div>
            ) : (
              eligibility.compatibleOwnedAssets.map((entry) => {
                const isSelected = selectedInstallAssetId === entry.asset.id;
                return (
                  <div
                    key={entry.asset.id}
                    onClick={() =>
                      setSelectedInstallAssetId((curr) =>
                        curr === entry.asset.id ? '' : entry.asset.id
                      )
                    }
                    style={{
                      cursor: 'pointer',
                      padding: '9px 10px',
                      background: isSelected ? 'rgba(0, 240, 255, 0.12)' : 'rgba(255, 255, 255, 0.035)',
                      border: `1px solid ${isSelected ? '#00f0ff' : 'rgba(255, 255, 255, 0.16)'}`,
                      display: 'grid',
                      gap: '5px',
                      fontSize: '11.5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                      <strong style={{ color: '#ffffff' }}>{entry.asset.itemName}</strong>
                      <span style={{ color: '#ffb700', fontSize: '10.5px' }}>
                        Needs {entry.slotsRequired} slot(s)
                      </span>
                    </div>
                    {entry.description && (
                      <div style={{ color: '#b4b4c4', fontSize: '10.5px' }}>
                        {entry.description}
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color: 'var(--accent-label)', fontSize: '10.5px' }}>
                        HL -{entry.humanityLoss} // {getBodySystemLabel(entry.targetSystem)}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleInstallModule(entry.asset, entry.targetSystem);
                        }}
                        style={{
                          background: '#00ff88',
                          color: '#05060a',
                          border: 'none',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '4px 10px',
                          cursor: 'pointer',
                        }}
                      >
                        QUICK INSTALL
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
