import React, { useEffect, useState } from 'react';
import {
  CampaignMapLayerRecord,
  CampaignMapPoiAdditionalData,
  CampaignMapPoiRecord,
  GigMissionStatus,
  MapPoiCategory,
} from '../../types/map';
import { HybridFactionRecord } from '../../types/factions';
import { SavePoiInput, uploadMapPoiImage } from '../../../backend/campaigns/campaignMapService';
import { GIG_STATUS_META, POI_CATEGORY_META, POI_ICON_OPTIONS } from './mapConstants';

interface MapPoiEditorModalProps {
  isOpen: boolean;
  campaignId: string;
  mapId: string;
  initialCoords: { x: number; y: number };
  editingPoi: CampaignMapPoiRecord | null;
  layers: CampaignMapLayerRecord[];
  factions: HybridFactionRecord[];
  isSubmitting: boolean;
  onClose: () => void;
  onSave: (input: SavePoiInput, editingPoiId?: string) => Promise<void>;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#050509',
  border: '1px solid var(--red-tint-border)',
  color: '#ffffff',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
  padding: '8px 10px',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontFamily: 'var(--font-mono)',
  fontSize: '11px',
  color: 'var(--accent-label)',
  marginBottom: '4px',
  textTransform: 'uppercase',
  letterSpacing: '0.8px',
};

function findDefaultLayerForCategory(
  layers: CampaignMapLayerRecord[],
  category: MapPoiCategory
): string | null {
  const match = layers.find((l) => l.layerType === category);
  return match?.id ?? layers[0]?.id ?? null;
}

export const MapPoiEditorModal: React.FC<MapPoiEditorModalProps> = ({
  isOpen,
  campaignId,
  mapId,
  initialCoords,
  editingPoi,
  layers,
  factions,
  isSubmitting,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MapPoiCategory>('rp_location');
  const [icon, setIcon] = useState('bar');
  const [layerId, setLayerId] = useState<string>('');
  const [description, setDescription] = useState('');
  const [xCoord, setXCoord] = useState(0.5);
  const [yCoord, setYCoord] = useState(0.5);
  const [isVisibleToPlayers, setIsVisibleToPlayers] = useState(true);
  const [gmNotes, setGmNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isUploadingImg, setIsUploadingImg] = useState(false);

  // Category-specific details
  const [district, setDistrict] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [threatLevel, setThreatLevel] = useState('');
  const [missionTitle, setMissionTitle] = useState('');
  const [fixerName, setFixerName] = useState('');
  const [rewardEb, setRewardEb] = useState('');
  const [rewardRevealed, setRewardRevealed] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState('');
  const [difficulty, setDifficulty] = useState('Standard');
  const [missionStatus, setMissionStatus] = useState<GigMissionStatus>('available');
  const [associatedNpcs, setAssociatedNpcs] = useState('');
  const [linkedFactionId, setLinkedFactionId] = useState('');
  const [factionName, setFactionName] = useState('');
  const [locationDetails, setLocationDetails] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingPoi) {
      setName(editingPoi.name);
      setCategory(editingPoi.category);
      setIcon(editingPoi.icon);
      setLayerId(
        editingPoi.layerId || findDefaultLayerForCategory(layers, editingPoi.category) || ''
      );
      setDescription(editingPoi.description);
      setXCoord(editingPoi.xCoordinate);
      setYCoord(editingPoi.yCoordinate);
      setIsVisibleToPlayers(editingPoi.isVisibleToPlayers);
      setGmNotes(editingPoi.gmNotes || '');
      setImageUrl(editingPoi.imageUrl || '');
      const extra = editingPoi.additionalData || {};
      setDistrict(extra.district || '');
      setSubCategory(extra.subCategory || '');
      setThreatLevel(extra.threatLevel || '');
      setMissionTitle(extra.missionTitle || '');
      setFixerName(extra.fixerName || '');
      setRewardEb(extra.rewardEb !== undefined && extra.rewardEb !== null ? String(extra.rewardEb) : '');
      setRewardRevealed(extra.rewardRevealed !== false);
      setMaxPlayers(
        extra.maxPlayers !== undefined && extra.maxPlayers !== null ? String(extra.maxPlayers) : ''
      );
      setDifficulty(extra.difficulty || 'Standard');
      setMissionStatus(extra.missionStatus || 'available');
      setAssociatedNpcs(extra.associatedNpcs || '');
      setLinkedFactionId(editingPoi.linkedFactionId || '');
      setFactionName(extra.factionName || '');
      setLocationDetails(extra.locationDetails || '');
    } else {
      setName('');
      setCategory('rp_location');
      setIcon(POI_CATEGORY_META.rp_location.defaultIcon);
      setLayerId(findDefaultLayerForCategory(layers, 'rp_location') || '');
      setDescription('');
      setXCoord(Number(initialCoords.x.toFixed(4)));
      setYCoord(Number(initialCoords.y.toFixed(4)));
      setIsVisibleToPlayers(true);
      setGmNotes('');
      setImageUrl('');
      setDistrict('');
      setSubCategory('');
      setThreatLevel('');
      setMissionTitle('');
      setFixerName('');
      setRewardEb('');
      setRewardRevealed(true);
      setMaxPlayers('');
      setDifficulty('Standard');
      setMissionStatus('available');
      setAssociatedNpcs('');
      setLinkedFactionId('');
      setFactionName('');
      setLocationDetails('');
    }
  }, [isOpen, editingPoi, initialCoords.x, initialCoords.y, layers]);

  if (!isOpen) return null;

  const handleCategoryChange = (nextCategory: MapPoiCategory) => {
    setCategory(nextCategory);
    if (!editingPoi) {
      setIcon(POI_CATEGORY_META[nextCategory].defaultIcon);
      setIsVisibleToPlayers(nextCategory !== 'secret_location');
    }
    const matchedLayer = findDefaultLayerForCategory(layers, nextCategory);
    if (matchedLayer) setLayerId(matchedLayer);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingImg(true);
    setFormError(null);
    const res = await uploadMapPoiImage(campaignId, file);
    setIsUploadingImg(false);
    if (res.error || !res.publicUrl) {
      setFormError(res.error || 'Unable to upload POI image.');
      return;
    }
    setImageUrl(res.publicUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('POI name is required.');
      return;
    }

    const parsedReward = rewardEb.trim() ? Number(rewardEb) : null;
    if (parsedReward !== null && (!Number.isFinite(parsedReward) || parsedReward < 0)) {
      setFormError('Gig reward must be a non-negative number.');
      return;
    }

    const parsedMaxPlayers = maxPlayers.trim() ? Number(maxPlayers) : null;
    if (
      parsedMaxPlayers !== null &&
      (!Number.isFinite(parsedMaxPlayers) || !Number.isInteger(parsedMaxPlayers) || parsedMaxPlayers < 1)
    ) {
      setFormError('Max players must be a positive whole number (1 or higher), or left blank.');
      return;
    }

    const selectedFaction = factions.find((f) => f.id === linkedFactionId);
    const additionalData: CampaignMapPoiAdditionalData = {
      district: district.trim() || undefined,
      subCategory: subCategory.trim() || undefined,
      threatLevel: threatLevel.trim() || undefined,
    };

    if (category === 'gig') {
      additionalData.missionTitle = missionTitle.trim() || name.trim();
      additionalData.fixerName = fixerName.trim() || undefined;
      additionalData.rewardEb = parsedReward;
      additionalData.rewardRevealed = rewardRevealed;
      additionalData.maxPlayers = parsedMaxPlayers;
      additionalData.difficulty = difficulty.trim() || 'Standard';
      additionalData.missionStatus = missionStatus;
      additionalData.associatedNpcs = associatedNpcs.trim() || undefined;
    } else if (category === 'faction_location') {
      additionalData.factionName = selectedFaction?.name || factionName.trim() || undefined;
      additionalData.locationDetails = locationDetails.trim() || undefined;
    } else if (category === 'secret_location') {
      additionalData.locationDetails = locationDetails.trim() || undefined;
    }

    await onSave(
      {
        mapId,
        layerId: layerId || null,
        name: name.trim(),
        description: description.trim(),
        category,
        icon,
        xCoordinate: Math.min(1, Math.max(0, Number(xCoord) || 0)),
        yCoordinate: Math.min(1, Math.max(0, Number(yCoord) || 0)),
        isVisibleToPlayers:
          category === 'gig' && missionStatus === 'hidden' ? false : isVisibleToPlayers,
        gmNotes: gmNotes.trim(),
        linkedFactionId: category === 'faction_location' ? linkedFactionId || null : null,
        imageUrl: imageUrl.trim() || null,
        additionalData,
      },
      editingPoi?.id
    );
  };

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3000,
        background: 'rgba(4, 4, 9, 0.86)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <form
        className="cyber-modal-dialog"
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0a0a10',
          border: '1.5px solid var(--red-neon)',
          padding: '20px',
          display: 'grid',
          gap: '12px',
          boxShadow: '0 0 28px var(--red-tint-border)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '18px' }}>
            {editingPoi ? `EDIT POI // ${editingPoi.name}` : 'CREATE POINT OF INTEREST'}
          </h3>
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
        </div>

        {formError && (
          <div role="alert" style={{ padding: '8px 10px', border: '1px solid var(--accent-highlight)', color: '#ff8297', fontSize: '12px' }}>
            {formError}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
          <div>
            <label style={labelStyle}>POI Name *</label>
            <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label style={labelStyle}>Category</label>
            <select
              style={inputStyle}
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as MapPoiCategory)}
            >
              <option value="rp_location">RP Location (Bar, Clinic, Safehouse...)</option>
              <option value="gig">Gig / Mission</option>
              <option value="faction_location">Faction Location</option>
              <option value="secret_location">Secret Location (GM Only Until Revealed)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
          <div>
            <label style={labelStyle}>Icon</label>
            <select style={inputStyle} value={icon} onChange={(e) => setIcon(e.target.value)}>
              {POI_ICON_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.glyph} {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Map Layer</label>
            <select style={inputStyle} value={layerId} onChange={(e) => setLayerId(e.target.value)}>
              <option value="">Default Category Layer</option>
              {layers.map((layer) => (
                <option key={layer.id} value={layer.id}>
                  {layer.layerName} {!layer.isVisibleToPlayers ? '(GM Only)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>X Coord (0–1)</label>
            <input
              style={inputStyle}
              type="number"
              step="0.0001"
              min={0}
              max={1}
              value={xCoord}
              onChange={(e) => setXCoord(Number(e.target.value))}
            />
          </div>
          <div>
            <label style={labelStyle}>Y Coord (0–1)</label>
            <input
              style={inputStyle}
              type="number"
              step="0.0001"
              min={0}
              max={1}
              value={yCoord}
              onChange={(e) => setYCoord(Number(e.target.value))}
            />
          </div>
        </div>

        <div>
          <label style={labelStyle}>Player-Facing Description</label>
          <textarea
            style={{ ...inputStyle, minHeight: '68px', resize: 'vertical' }}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Details visible to players when revealed..."
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          <div>
            <label style={labelStyle}>District / Zone</label>
            <input style={inputStyle} value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Watson // Kabuki" />
          </div>
          <div>
            <label style={labelStyle}>Sub-Category / Tag</label>
            <input style={inputStyle} value={subCategory} onChange={(e) => setSubCategory(e.target.value)} placeholder="e.g. Nightclub, HQ, Drop Point" />
          </div>
          <div>
            <label style={labelStyle}>Threat Level</label>
            <input style={inputStyle} value={threatLevel} onChange={(e) => setThreatLevel(e.target.value)} placeholder="Low / Moderate / High / Extreme" />
          </div>
        </div>

        {category === 'gig' && (
          <div style={{ border: '1px solid rgba(255, 183, 0, 0.4)', padding: '10px', display: 'grid', gap: '10px', background: 'rgba(255, 183, 0, 0.04)' }}>
            <strong style={{ color: '#ffb700', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
              GIG / CONTRACT INTEL
            </strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
              <div>
                <label style={labelStyle}>Mission Title</label>
                <input style={inputStyle} value={missionTitle} onChange={(e) => setMissionTitle(e.target.value)} placeholder="Defaults to POI Name" />
              </div>
              <div>
                <label style={labelStyle}>Associated Fixer</label>
                <input style={inputStyle} value={fixerName} onChange={(e) => setFixerName(e.target.value)} placeholder="e.g. Dakota Smith" />
              </div>
              <div>
                <label style={labelStyle}>Mission Status</label>
                <select
                  style={inputStyle}
                  value={missionStatus}
                  onChange={(e) => {
                    const nextStatus = e.target.value as GigMissionStatus;
                    setMissionStatus(nextStatus);
                    if (nextStatus === 'hidden') setIsVisibleToPlayers(false);
                  }}
                >
                  {(Object.keys(GIG_STATUS_META) as GigMissionStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {GIG_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', alignItems: 'end' }}>
              <div>
                <label style={labelStyle}>Reward (EB)</label>
                <input style={inputStyle} type="number" min={0} value={rewardEb} onChange={(e) => setRewardEb(e.target.value)} placeholder="e.g. 2000" />
              </div>
              <div>
                <label style={labelStyle}>Max Players</label>
                <input
                  style={inputStyle}
                  type="number"
                  min={1}
                  max={99}
                  step={1}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>
              <div>
                <label style={labelStyle}>Difficulty</label>
                <input style={inputStyle} value={difficulty} onChange={(e) => setDifficulty(e.target.value)} placeholder="Easy / Standard / Tough / Suicide" />
              </div>
              <label style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#ffd166', fontSize: '12px', paddingBottom: '6px' }}>
                <input type="checkbox" checked={rewardRevealed} onChange={(e) => setRewardRevealed(e.target.checked)} />
                Reveal EB Reward to Players
              </label>
            </div>
            <div>
              <label style={labelStyle}>Associated NPCs</label>
              <input style={inputStyle} value={associatedNpcs} onChange={(e) => setAssociatedNpcs(e.target.value)} placeholder="Comma-separated NPC names or contacts" />
            </div>
          </div>
        )}

        {category === 'faction_location' && (
          <div style={{ border: '1px solid var(--red-tint-border)', padding: '10px', display: 'grid', gap: '10px', background: 'var(--red-tint-xs)' }}>
            <strong style={{ color: 'var(--accent-label)', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
              FACTION TERRITORY / HQ LINKAGE
            </strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
              <div>
                <label style={labelStyle}>Link Campaign Faction / Org</label>
                <select
                  style={inputStyle}
                  value={linkedFactionId}
                  onChange={(e) => {
                    setLinkedFactionId(e.target.value);
                    const matched = factions.find((f) => f.id === e.target.value);
                    if (matched) setFactionName(matched.name);
                  }}
                >
                  <option value="">-- Optional Faction Link --</option>
                  {factions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.type.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Display Faction Name</label>
                <input style={inputStyle} value={factionName} onChange={(e) => setFactionName(e.target.value)} placeholder="e.g. Maelstrom" />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Location Tactical Info</label>
              <input style={inputStyle} value={locationDetails} onChange={(e) => setLocationDetails(e.target.value)} placeholder="Security, patrols, public access notes..." />
            </div>
          </div>
        )}

        {category === 'secret_location' && (
          <div>
            <label style={labelStyle}>Secret Location Details (Shown only once revealed)</label>
            <input style={inputStyle} value={locationDetails} onChange={(e) => setLocationDetails(e.target.value)} placeholder="Entrance codes, hidden bunker details..." />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', alignItems: 'end' }}>
          <div>
            <label style={labelStyle}>POI Image URL (Optional)</label>
            <input style={inputStyle} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://... or upload below" />
          </div>
          <div>
            <label style={labelStyle}>Upload POI Image</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => void handleImageUpload(e)} disabled={isUploadingImg} style={{ color: '#ccc', fontSize: '11.5px' }} />
          </div>
        </div>

        <div>
          <label style={labelStyle}>GM-Only Notes (Never sent to players)</label>
          <textarea
            style={{ ...inputStyle, minHeight: '64px', borderColor: 'rgba(199, 125, 255, 0.55)' }}
            value={gmNotes}
            onChange={(e) => setGmNotes(e.target.value)}
            placeholder="Secret traps, encounter DVs, true villain motives..."
          />
        </div>

        <label style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#e5e5ea', fontSize: '12.5px', fontFamily: 'var(--font-mono)' }}>
          <input
            type="checkbox"
            checked={isVisibleToPlayers && !(category === 'gig' && missionStatus === 'hidden')}
            disabled={category === 'gig' && missionStatus === 'hidden'}
            onChange={(e) => setIsVisibleToPlayers(e.target.checked)}
          />
          Visible to Players (Uncheck to keep hidden on GM layer until revealed)
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#ffffff',
              padding: '8px 16px',
              fontFamily: 'var(--font-mono)',
              cursor: 'pointer',
            }}
          >
            CANCEL
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isUploadingImg}
            style={{
              background: 'var(--red-neon)',
              border: '1px solid var(--accent-highlight)',
              color: '#ffffff',
              padding: '8px 18px',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              cursor: isSubmitting ? 'wait' : 'pointer',
            }}
          >
            {isSubmitting ? 'SAVING...' : editingPoi ? 'SAVE POI CHANGES' : 'CREATE POI'}
          </button>
        </div>
      </form>
    </div>
  );
};
