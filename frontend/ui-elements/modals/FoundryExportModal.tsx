import React, { useEffect, useState } from 'react';
import { CampaignEdition } from '../../types/campaign';
import {
  getStoredSnapshotHistory,
  StoredSnapshotRecord,
} from '../../services/foundry/foundryExportMetadata';
import {
  downloadFoundryExportFile,
  loadAndBuildFoundryExport,
} from '../../services/foundry/foundryExportService';
import {
  FoundryExportBuildResult,
  ValidationIssueStatus,
} from '../../services/foundry/foundryTypes';

interface FoundryExportModalProps {
  isOpen: boolean;
  campaignId: string;
  campaignName: string;
  campaignEdition: CampaignEdition;
  characterId: string | null;
  characterName: string;
  hasUnsavedChanges?: boolean;
  isParentLoading?: boolean;
  onClose: () => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

const STATUS_META: Record<
  ValidationIssueStatus,
  { label: string; color: string; border: string; bg: string }
> = {
  successfully_mapped: {
    label: 'SUCCESSFULLY MAPPED',
    color: '#00ff88',
    border: '#00ff88',
    bg: 'rgba(0, 255, 136, 0.12)',
  },
  missing_optional_information: {
    label: 'MISSING OPTIONAL INFORMATION',
    color: '#00f0ff',
    border: '#00f0ff',
    bg: 'rgba(0, 240, 255, 0.10)',
  },
  item_conversion_warning: {
    label: 'ITEM CONVERSION WARNING',
    color: '#ffb700',
    border: '#ffb700',
    bg: 'rgba(255, 183, 0, 0.12)',
  },
  unsupported_information: {
    label: 'UNSUPPORTED INFORMATION PRESERVED',
    color: '#ffb700',
    border: '#ffb700',
    bg: 'rgba(255, 183, 0, 0.12)',
  },
  missing_required_information: {
    label: 'MISSING REQUIRED INFORMATION',
    color: 'var(--accent-label)',
    border: 'var(--red-neon)',
    bg: 'var(--red-tint-md)',
  },
};

export const FoundryExportModal: React.FC<FoundryExportModalProps> = ({
  isOpen,
  campaignId,
  campaignName,
  campaignEdition,
  characterId,
  characterName,
  hasUnsavedChanges = false,
  isParentLoading = false,
  onClose,
  onHover,
  onClickSfx,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<FoundryExportBuildResult | null>(null);
  const [snapshotHistory, setSnapshotHistory] = useState<StoredSnapshotRecord[]>([]);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDownloadMsg(null);
    setLoadError(null);
    setExportResult(null);

    if (isParentLoading) {
      return;
    }

    if (!campaignId || !characterId) {
      setLoadError('Save this character to Supabase before exporting to Foundry VTT.');
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setSnapshotHistory(getStoredSnapshotHistory(characterId));

    void loadAndBuildFoundryExport({
      campaignId,
      characterId,
      campaignName,
      campaignEdition,
    }).then((res) => {
      if (cancelled) return;
      setIsLoading(false);
      if (res.error || !res.result) {
        setLoadError(res.error || 'Failed preparing Foundry VTT character export.');
        return;
      }
      setExportResult(res.result);
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, campaignId, campaignName, campaignEdition, characterId, isParentLoading]);

  if (!isOpen) return null;

  const report = exportResult?.validationReport;
  const statusBadge = report ? STATUS_META[report.overallStatus] : null;
  const latestPreviousSnapshot = snapshotHistory[0] ?? null;

  const handleDownload = () => {
    if (!exportResult || !exportResult.canDownload) return;
    onClickSfx?.();
    downloadFoundryExportFile(exportResult);
    setSnapshotHistory(getStoredSnapshotHistory(exportResult.metadata.sourceCharacterId));
    setDownloadMsg(
      `Downloaded ${exportResult.fileName} (Snapshot v${exportResult.metadata.snapshotVersion}). Website record unchanged.`
    );
  };

  return (
    <div
      className="cyber-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Export Character to Foundry VTT v12"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(3, 4, 8, 0.88)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="cyber-modal-dialog"
        style={{
          width: 'min(96vw, 760px)',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#080a10',
          border: '2px solid var(--red-neon)',
          boxShadow: '0 0 36px var(--red-glow), inset 0 0 24px var(--red-tint-xs)',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          fontFamily: 'var(--font-mono)',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            borderBottom: '1px solid var(--red-border)',
            paddingBottom: '10px',
          }}
        >
          <div>
            <div style={{ fontSize: '10.5px', color: '#00f0ff', letterSpacing: '1.2px' }}>
              MANUAL ONE-WAY EXPORT // SUPABASE → FOUNDRY VTT v12
            </div>
            <h2
              style={{
                margin: '4px 0 0',
                fontFamily: 'var(--font-display)',
                fontSize: '20px',
                color: '#ffffff',
                letterSpacing: '1.2px',
              }}
            >
              FOUNDRY VTT CHARACTER EXPORT // {(report?.characterName || characterName).toUpperCase()}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onClose();
            }}
            onMouseEnter={onHover}
            style={{
              background: 'var(--red-tint-sm)',
              border: '1px solid var(--red-border)',
              color: 'var(--accent-label)',
              padding: '5px 10px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ✕ CLOSE
          </button>
        </div>

        {/* Unsaved Local Edits Warning */}
        {hasUnsavedChanges && (
          <div
            style={{
              background: 'rgba(255, 183, 0, 0.14)',
              border: '1.5px solid #ffb700',
              color: '#ffd27d',
              padding: '10px 12px',
              fontSize: '12px',
              lineHeight: 1.45,
            }}
          >
            ⚠ <strong>UNSAVED LOCAL EDITS DETECTED:</strong> This export loads strictly from the last saved character in Supabase. Save your changes first if you want recent edits included.
          </div>
        )}

        {/* Loading / Error State */}
        {(isParentLoading || isLoading) && (
          <div
            style={{
              padding: '24px',
              textAlign: 'center',
              border: '1px solid rgba(0, 240, 255, 0.35)',
              color: '#00f0ff',
              fontSize: '12.5px',
            }}
          >
            LOADING LATEST SAVED CHARACTER DATA FROM SUPABASE &amp; VALIDATING FOUNDRY SCHEMA...
          </div>
        )}

        {!isParentLoading && !isLoading && loadError && (
          <div
            role="alert"
            style={{
              background: 'var(--red-tint-md)',
              border: '1.5px solid var(--red-neon)',
              color: 'var(--accent-label)',
              padding: '12px 14px',
              fontSize: '12.5px',
            }}
          >
            ⛔ {loadError}
          </div>
        )}

        {/* Ready Report & Summary */}
        {!isParentLoading && !isLoading && exportResult && report && statusBadge && (
          <>
            {/* Target Metadata & Compatibility Status */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                gap: '8px',
              }}
            >
              <MetaBox label="CHARACTER NAME" value={report.characterName} color="#ffffff" />
              <MetaBox label="FOUNDRY VTT VERSION" value={`Foundry VTT v${report.targetFoundryVersion}`} color="#00f0ff" />
              <MetaBox label="TARGET GAME SYSTEM" value={report.targetSystemId} color="#00f0ff" />
              <MetaBox
                label="EXPORT COMPATIBILITY"
                value={statusBadge.label}
                color={statusBadge.color}
                borderColor={statusBadge.border}
                bgColor={statusBadge.bg}
              />
            </div>

            {/* Mapping Counts Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '8px',
              }}
            >
              <CountCard label="ATTRIBUTES MAPPED" value={`${report.attributesMappedCount} / 10`} accent="#00ff88" />
              <CountCard label="SKILLS MAPPED" value={report.skillsMappedCount} accent="#00f0ff" />
              <CountCard label="ITEMS MAPPED" value={report.totalItemsMappedCount} accent="#ffb700" />
              <CountCard
                label="UNSUPPORTED ITEMS"
                value={report.unsupportedItemsCount}
                accent={report.unsupportedItemsCount > 0 ? '#ffb700' : '#00ff88'}
              />
            </div>

            <div style={{ fontSize: '11px', color: '#a8a8be', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <span>Roles: <strong style={{ color: '#fff' }}>{report.rolesMappedCount}</strong></span>
              <span>Cyberware: <strong style={{ color: '#fff' }}>{report.cyberwareMappedCount}</strong></span>
              <span>Weapons: <strong style={{ color: '#fff' }}>{report.weaponsMappedCount}</strong></span>
              <span>Armor: <strong style={{ color: '#fff' }}>{report.armorMappedCount}</strong></span>
              <span>Gear/Ammo: <strong style={{ color: '#fff' }}>{report.inventoryItemsMappedCount}</strong></span>
              <span>Snapshot: <strong style={{ color: '#00ff88' }}>v{exportResult.metadata.snapshotVersion}</strong></span>
            </div>

            {/* Re-export / Snapshot Notice */}
            {latestPreviousSnapshot && (
              <div
                style={{
                  background: 'rgba(0, 240, 255, 0.08)',
                  border: '1px solid rgba(0, 240, 255, 0.35)',
                  padding: '9px 12px',
                  fontSize: '11.5px',
                  color: '#ccf7ff',
                  lineHeight: 1.45,
                }}
              >
                <strong>RE-EXPORT SNAPSHOT NOTICE:</strong> Previous download recorded (Snapshot v{latestPreviousSnapshot.snapshotVersion} at{' '}
                {new Date(latestPreviousSnapshot.exportedAt).toLocaleString()}). Importing a new JSON as a second blank Actor in Foundry creates a duplicate Actor — to update your existing Actor instead, right-click it in Foundry and choose <strong>Import Data</strong> or use the optional <strong>Cyberpunk RED Buddy Importer</strong> module.
              </div>
            )}

            {/* Validation Issues / Warnings */}
            <div
              style={{
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(6, 7, 12, 0.9)',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                maxHeight: '185px',
                overflowY: 'auto',
              }}
            >
              <div style={{ fontSize: '11px', color: '#00f0ff', fontWeight: 800 }}>
                VALIDATION REPORT &amp; WARNINGS ({report.issues.length})
              </div>
              {report.issues.length === 0 ? (
                <div style={{ fontSize: '11.5px', color: '#00ff88' }}>
                  ✓ All character stats, skills, role abilities, cyberware, weapons, armor, and items mapped cleanly with zero warnings.
                </div>
              ) : (
                report.issues.map((issue) => {
                  const color =
                    issue.severity === 'error'
                      ? 'var(--accent-label)'
                      : issue.severity === 'warning'
                      ? '#ffb700'
                      : '#a8d8e8';
                  return (
                    <div
                      key={issue.id}
                      style={{
                        fontSize: '11.5px',
                        color,
                        borderLeft: `2px solid ${color}`,
                        paddingLeft: '8px',
                        lineHeight: 1.4,
                      }}
                    >
                      <span style={{ opacity: 0.85, fontSize: '10px' }}>
                        [{issue.status.toUpperCase()}]
                      </span>{' '}
                      {issue.message}
                    </div>
                  );
                })
              )}
            </div>

            {downloadMsg && (
              <div
                style={{
                  background: 'rgba(0, 255, 136, 0.14)',
                  border: '1.5px solid #00ff88',
                  color: '#00ff88',
                  padding: '9px 12px',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                ✓ {downloadMsg}
              </div>
            )}

            {/* Footer Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                borderTop: '1px solid rgba(255,255,255,0.12)',
                paddingTop: '12px',
              }}
            >
              <div style={{ fontSize: '10.5px', color: '#9b9bb5' }}>
                ID: <strong style={{ color: '#e0e0f0' }}>{exportResult.metadata.sourceCharacterId}</strong> • Format v{exportResult.metadata.exportFormatVersion} • One-way offline JSON
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    onClickSfx?.();
                    onClose();
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.28)',
                    color: '#ffffff',
                    padding: '9px 14px',
                    fontFamily: 'var(--font-mono)',
                    cursor: 'pointer',
                  }}
                >
                  CLOSE
                </button>
                <button
                  type="button"
                  disabled={!exportResult.canDownload}
                  onClick={handleDownload}
                  onMouseEnter={onHover}
                  style={{
                    background: exportResult.canDownload ? 'var(--red-neon)' : 'rgba(100,100,120,0.35)',
                    border: `1px solid ${exportResult.canDownload ? 'var(--accent-highlight)' : 'rgba(255,255,255,0.2)'}`,
                    color: exportResult.canDownload ? 'var(--accent-contrast-text)' : '#a0a0b4',
                    padding: '9px 18px',
                    fontFamily: 'var(--font-display)',
                    fontSize: '13px',
                    fontWeight: 900,
                    letterSpacing: '0.8px',
                    cursor: exportResult.canDownload ? 'pointer' : 'not-allowed',
                  }}
                >
                  ⬇ DOWNLOAD JSON
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const MetaBox: React.FC<{
  label: string;
  value: string;
  color: string;
  borderColor?: string;
  bgColor?: string;
}> = ({ label, value, color, borderColor = 'rgba(255,255,255,0.14)', bgColor = 'rgba(12,14,22,0.92)' }) => (
  <div style={{ background: bgColor, border: `1px solid ${borderColor}`, padding: '8px 10px' }}>
    <div style={{ fontSize: '9.5px', color: '#9b9bb5', letterSpacing: '0.7px' }}>{label}</div>
    <div style={{ fontSize: '12px', fontWeight: 800, color, marginTop: '2px', overflowWrap: 'anywhere' }}>
      {value}
    </div>
  </div>
);

const CountCard: React.FC<{ label: string; value: string | number; accent: string }> = ({
  label,
  value,
  accent,
}) => (
  <div style={{ background: 'rgba(10, 12, 19, 0.94)', border: `1px solid ${accent}`, padding: '9px 10px', textAlign: 'center' }}>
    <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>{label}</div>
    <div style={{ fontSize: '20px', fontWeight: 900, color: accent, marginTop: '2px' }}>{value}</div>
  </div>
);
