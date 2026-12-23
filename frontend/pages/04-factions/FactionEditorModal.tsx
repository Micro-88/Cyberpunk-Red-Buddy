import React, { useEffect, useState } from 'react';
import { uploadFactionImage } from '../../../backend/campaigns/factionsService';
import {
  FactionCategory,
  FactionEditorInput,
  HybridFactionRecord,
  ThreatLevel,
} from '../../types/factions';

interface FactionEditorModalProps {
  isOpen: boolean;
  campaignId: string;
  initialRecord: HybridFactionRecord | null;
  defaultCategory?: FactionCategory;
  isSaving: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSave: (input: FactionEditorInput) => Promise<void>;
}

const THREAT_OPTIONS: ThreatLevel[] = ['Low', 'Moderate', 'High', 'Very High', 'Extreme'];
const CATEGORY_OPTIONS: { value: FactionCategory; label: string }[] = [
  { value: 'megacorp', label: 'Megacorporation' },
  { value: 'gang', label: 'Street Gang / Boostergang' },
  { value: 'organization', label: 'Organization / Syndicate / Agency' },
  { value: 'faction', label: 'Custom Faction / Cell' },
];

const ACCENT_PRESETS = ['var(--red-neon)', '#00f0ff', '#ffb700', '#00ff88', '#b478ff', '#ff5500'];

function listToText(items?: string[]): string {
  return Array.isArray(items) ? items.join('\n') : '';
}

function textToList(raw: string): string[] {
  return raw
    .split(/\r?\n|,/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const FactionEditorModal: React.FC<FactionEditorModalProps> = ({
  isOpen,
  campaignId,
  initialRecord,
  defaultCategory = 'faction',
  isSaving,
  errorMessage,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [alias, setAlias] = useState('');
  const [type, setType] = useState<FactionCategory>(defaultCategory);
  const [creed, setCreed] = useState('');
  const [threatLevel, setThreatLevel] = useState<ThreatLevel>('Moderate');
  const [influenceLevel, setInfluenceLevel] = useState('');
  const [reputation, setReputation] = useState('');
  const [territory, setTerritory] = useState('');
  const [headquarters, setHeadquarters] = useState('');
  const [leadersText, setLeadersText] = useState('');
  const [specialtiesText, setSpecialtiesText] = useState('');
  const [signatureGearText, setSignatureGearText] = useState('');
  const [alliesText, setAlliesText] = useState('');
  const [enemiesText, setEnemiesText] = useState('');
  const [affiliations, setAffiliations] = useState('');
  const [overview, setOverview] = useState('');
  const [history, setHistory] = useState('');
  const [tacticalProfile, setTacticalProfile] = useState('');
  const [edgerunnerAdvisory, setEdgerunnerAdvisory] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [accentColor, setAccentColor] = useState('var(--red-neon)');
  const [isActiveInCampaign, setIsActiveInCampaign] = useState(true);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);
    if (initialRecord) {
      setName(initialRecord.name || '');
      setAlias(initialRecord.alias || '');
      setType(initialRecord.type || 'faction');
      setCreed(initialRecord.creed || '');
      setThreatLevel(initialRecord.threatLevel || 'Moderate');
      setInfluenceLevel(initialRecord.influenceLevel || '');
      setReputation(initialRecord.reputation || '');
      setTerritory(initialRecord.territory || '');
      setHeadquarters(initialRecord.headquarters || '');
      setLeadersText(listToText(initialRecord.leaders));
      setSpecialtiesText(listToText(initialRecord.specialties));
      setSignatureGearText(listToText(initialRecord.signatureGear));
      setAlliesText(listToText(initialRecord.allies));
      setEnemiesText(listToText(initialRecord.enemies));
      setAffiliations(initialRecord.affiliations || '');
      setOverview(initialRecord.overview || '');
      setHistory(initialRecord.history || '');
      setTacticalProfile(initialRecord.tacticalProfile || '');
      setEdgerunnerAdvisory(initialRecord.edgerunnerAdvisory || '');
      setAdditionalInfo(initialRecord.additionalInfo || '');
      setImageUrl(initialRecord.imageUrl || '');
      setAccentColor(initialRecord.accentColor || 'var(--red-neon)');
      setIsActiveInCampaign(initialRecord.isActiveInCampaign ?? true);
    } else {
      setName('');
      setAlias('');
      setType(defaultCategory);
      setCreed('');
      setThreatLevel('Moderate');
      setInfluenceLevel('District-Level');
      setReputation('');
      setTerritory('');
      setHeadquarters('');
      setLeadersText('');
      setSpecialtiesText('');
      setSignatureGearText('');
      setAlliesText('');
      setEnemiesText('');
      setAffiliations('');
      setOverview('');
      setHistory('');
      setTacticalProfile('');
      setEdgerunnerAdvisory('');
      setAdditionalInfo('');
      setImageUrl('');
      setAccentColor(defaultCategory === 'organization' ? '#00f0ff' : 'var(--red-neon)');
      setIsActiveInCampaign(true);
    }
  }, [isOpen, initialRecord, defaultCategory]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError(null);
    setIsUploadingImage(true);
    const res = await uploadFactionImage(campaignId, file);
    setIsUploadingImage(false);
    if (res.error) {
      setLocalError(res.error);
      return;
    }
    if (res.url) {
      setImageUrl(res.url);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setLocalError('Faction / Organization Name is required.');
      return;
    }
    setLocalError(null);
    await onSave({
      name: name.trim(),
      alias: alias.trim(),
      type,
      creed: creed.trim(),
      threatLevel,
      influenceLevel: influenceLevel.trim(),
      reputation: reputation.trim(),
      territory: territory.trim(),
      headquarters: headquarters.trim(),
      leaders: textToList(leadersText),
      specialties: textToList(specialtiesText),
      signatureGear: textToList(signatureGearText),
      allies: textToList(alliesText),
      enemies: textToList(enemiesText),
      affiliations: affiliations.trim(),
      overview: overview.trim(),
      history: history.trim(),
      tacticalProfile: tacticalProfile.trim(),
      edgerunnerAdvisory: edgerunnerAdvisory.trim(),
      additionalInfo: additionalInfo.trim(),
      imageUrl: imageUrl.trim() || null,
      accentColor: accentColor.trim() || 'var(--red-neon)',
      isActiveInCampaign,
    });
  };

  const isCustomizingDefault =
    Boolean(initialRecord?.sourceDefaultId) &&
    (initialRecord?.entryKind === 'default' || initialRecord?.entryKind === 'default_linked');

  const inputStyle: React.CSSProperties = {
    background: 'rgba(6, 6, 12, 0.96)',
    border: '1px solid var(--red-tint-border)',
    color: '#ffffff',
    fontFamily: 'var(--font-mono)',
    fontSize: '12.5px',
    padding: '7px 10px',
    width: '100%',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontFamily: 'var(--font-mono)',
    fontSize: '10.5px',
    color: '#a8a8be',
    letterSpacing: '0.6px',
  };

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(4, 4, 8, 0.85)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="cyber-modal-dialog"
        style={{
          width: 'min(920px, 100%)',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0b0b12',
          border: '1.5px solid var(--red-neon)',
          boxShadow: '0 0 32px var(--red-tint-md)',
          padding: '20px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', letterSpacing: '1.2px' }}>
              {isCustomizingDefault
                ? 'CUSTOMIZE CAMPAIGN COPY (PRESERVES GLOBAL DEFAULT)'
                : initialRecord
                ? 'EDIT CAMPAIGN FACTION / ORGANIZATION'
                : 'CREATE CAMPAIGN FACTION / ORGANIZATION'}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: '#ffffff', margin: '3px 0 0 0' }}>
              {initialRecord ? initialRecord.name : 'NEW FACTION DOSSIER'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#d0d0e4',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              padding: '6px 12px',
              cursor: 'pointer',
            }}
          >
            ✕ CLOSE
          </button>
        </div>

        {(localError || errorMessage) && (
          <div
            style={{
              background: 'var(--red-tint-sm)',
              border: '1px solid var(--red-neon)',
              color: '#ff96ab',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              padding: '8px 12px',
            }}
          >
            {localError || errorMessage}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
            <label style={labelStyle}>
              NAME *
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} required />
            </label>
            <label style={labelStyle}>
              ALIAS / SUBTITLE
              <input type="text" value={alias} onChange={(e) => setAlias(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              CATEGORY
              <select value={type} onChange={(e) => setType(e.target.value as FactionCategory)} style={inputStyle}>
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
            <label style={labelStyle}>
              THREAT LEVEL
              <select value={threatLevel} onChange={(e) => setThreatLevel(e.target.value as ThreatLevel)} style={inputStyle}>
                {THREAT_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
            <label style={labelStyle}>
              CREED / MOTTO
              <input type="text" value={creed} onChange={(e) => setCreed(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              INFLUENCE LEVEL
              <input type="text" value={influenceLevel} onChange={(e) => setInfluenceLevel(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              REPUTATION
              <input type="text" value={reputation} onChange={(e) => setReputation(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              AFFILIATIONS
              <input type="text" value={affiliations} onChange={(e) => setAffiliations(e.target.value)} style={inputStyle} />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '10px' }}>
            <label style={labelStyle}>
              TERRITORY / OPERATING ZONES
              <input type="text" value={territory} onChange={(e) => setTerritory(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              HEADQUARTERS / BASE OF OPERATIONS
              <input type="text" value={headquarters} onChange={(e) => setHeadquarters(e.target.value)} style={inputStyle} />
            </label>
          </div>

          <label style={labelStyle}>
            DESCRIPTION / EXECUTIVE OVERVIEW
            <textarea rows={3} value={overview} onChange={(e) => setOverview(e.target.value)} style={inputStyle} />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '10px' }}>
            <label style={labelStyle}>
              LEADERSHIP (comma or newline separated)
              <textarea rows={2} value={leadersText} onChange={(e) => setLeadersText(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              OPERATIONAL SPECIALTIES
              <textarea rows={2} value={specialtiesText} onChange={(e) => setSpecialtiesText(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              SIGNATURE GEAR &amp; ASSETS
              <textarea rows={2} value={signatureGearText} onChange={(e) => setSignatureGearText(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              ALLIES / SYMPATHIZERS
              <textarea rows={2} value={alliesText} onChange={(e) => setAlliesText(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              ENEMIES / RIVALRIES
              <textarea rows={2} value={enemiesText} onChange={(e) => setEnemiesText(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              ADDITIONAL CAMPAIGN NOTES
              <textarea rows={2} value={additionalInfo} onChange={(e) => setAdditionalInfo(e.target.value)} style={inputStyle} />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '10px' }}>
            <label style={labelStyle}>
              HISTORY / LORE
              <textarea rows={3} value={history} onChange={(e) => setHistory(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              TACTICAL PROFILE
              <textarea rows={3} value={tacticalProfile} onChange={(e) => setTacticalProfile(e.target.value)} style={inputStyle} />
            </label>
          </div>

          <label style={labelStyle}>
            EDGERUNNER ADVISORY
            <textarea rows={2} value={edgerunnerAdvisory} onChange={(e) => setEdgerunnerAdvisory(e.target.value)} style={inputStyle} />
          </label>

          {/* Image Upload & Accent Color */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px', alignItems: 'end', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={labelStyle}>
                CUSTOM EMBLEM / IMAGE URL (optional)
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or upload an image file"
                  style={inputStyle}
                />
              </label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <label
                  style={{
                    background: 'rgba(0, 240, 255, 0.14)',
                    border: '1px solid #00f0ff',
                    color: '#00f0ff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '6px 10px',
                    cursor: isUploadingImage ? 'wait' : 'pointer',
                  }}
                >
                  {isUploadingImage ? 'UPLOADING...' : '↑ UPLOAD IMAGE FILE'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleFileChange(e)}
                    style={{ display: 'none' }}
                    disabled={isUploadingImage}
                  />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.2)',
                      color: '#b8b8cb',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      padding: '6px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    CLEAR IMAGE
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={labelStyle}>
                <span>ACCENT COLOR</span>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  {ACCENT_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAccentColor(hex)}
                      aria-label={`Accent ${hex}`}
                      style={{
                        width: '22px',
                        height: '22px',
                        background: hex,
                        border: accentColor === hex ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.3)',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    style={{ ...inputStyle, width: '96px' }}
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: '#00ff88',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={isActiveInCampaign}
                  onChange={(e) => setIsActiveInCampaign(e.target.checked)}
                />
                <span>Active in Campaign (visible to Players as active campaign faction)</span>
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#d0d0e4',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                padding: '9px 14px',
                cursor: 'pointer',
              }}
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingImage}
              style={{
                background: 'var(--red-neon)',
                border: '1px solid var(--accent-highlight)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                fontWeight: 800,
                padding: '9px 18px',
                cursor: isSaving ? 'wait' : 'pointer',
              }}
            >
              {isSaving
                ? 'SAVING...'
                : isCustomizingDefault
                ? 'SAVE CAMPAIGN CUSTOM COPY'
                : 'SAVE FACTION'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
