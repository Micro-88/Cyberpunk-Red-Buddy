import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import {
  createCustomCampaignFaction,
  deleteCampaignFactionRecord,
  fetchCampaignFactionsHybrid,
  restoreDefaultFactionCopyRpc,
  saveCustomizedDefaultFaction,
  setDefaultFactionCampaignActive,
  updateCampaignFactionRecord,
} from '../../../backend/campaigns/factionsService';
import {
  FactionCategory,
  FactionEditorInput,
  HybridFactionRecord,
  ThreatLevel,
} from '../../types/factions';
import { FactionLogo } from './FactionLogo';
import { FactionEditorModal } from './FactionEditorModal';

interface FactionsPageProps {
  onNavigate: (routeId: string) => void;
}

type CategoryTab = 'all' | 'megacorp' | 'gang' | 'organization' | 'faction';
type ThreatFilter = 'ALL' | ThreatLevel;
type GmSourceFilter = 'all' | 'default' | 'customized' | 'custom' | 'active';

const THREAT_COLORS: Record<ThreatLevel, string> = {
  Low: '#00ff88',
  Moderate: '#00f0ff',
  High: '#ffb700',
  'Very High': '#ff6600',
  Extreme: 'var(--red-neon)',
};

const CATEGORY_LABELS: Record<FactionCategory, string> = {
  megacorp: 'MEGACORP',
  gang: 'GANG',
  organization: 'ORGANIZATION',
  faction: 'FACTION',
};

export const FactionsPage: React.FC<FactionsPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    activeRole,
    displayName,
    pendingFactionCreateCategory,
    setPendingFactionCreateCategory,
  } = useCampaign();
  const { playClickSfx, playHoverSfx } = useCyberAudio();

  const isGm = activeRole === 'gm';

  const [factions, setFactions] = useState<HybridFactionRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [migrationPending, setMigrationPending] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<CategoryTab>('all');
  const [gmSourceFilter, setGmSourceFilter] = useState<GmSourceFilter>('all');
  const [threatFilter, setThreatFilter] = useState<ThreatFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>('');

  // Editor & Confirmation modal state (GM only)
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editingRecord, setEditingRecord] = useState<HybridFactionRecord | null>(null);
  const [editorDefaultCategory, setEditorDefaultCategory] = useState<FactionCategory>('faction');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    mode: 'delete' | 'restore';
    record: HybridFactionRecord;
  } | null>(null);

  const loadFactions = useCallback(async () => {
    if (!activeCampaign?.id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    const res = await fetchCampaignFactionsHybrid(activeCampaign.id);
    setFactions(res.factions);
    setMigrationPending(Boolean(res.migrationPending));
    if (res.error) {
      setErrorMsg(res.error);
    }
    setIsLoading(false);
  }, [activeCampaign?.id]);

  useEffect(() => {
    void loadFactions();
  }, [loadFactions]);

  // Auto-open creation modal when routed from GM Dashboard (+ Add Faction / + Add Organization)
  useEffect(() => {
    if (isGm && pendingFactionCreateCategory) {
      setEditingRecord(null);
      setEditorDefaultCategory(pendingFactionCreateCategory);
      setEditorError(null);
      setEditorOpen(true);
      setPendingFactionCreateCategory(null);
    }
  }, [isGm, pendingFactionCreateCategory, setPendingFactionCreateCategory]);

  const visibleFactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return factions.filter((f) => {
      // Players only view entries active in this campaign
      if (!isGm && !f.isActiveInCampaign) return false;

      if (activeTab !== 'all' && f.type !== activeTab) return false;
      if (threatFilter !== 'ALL' && f.threatLevel !== threatFilter) return false;

      if (isGm) {
        if (
          gmSourceFilter === 'default' &&
          f.entryKind !== 'default' &&
          f.entryKind !== 'default_linked'
        ) {
          return false;
        }
        if (gmSourceFilter === 'customized' && f.entryKind !== 'customized') {
          return false;
        }
        if (gmSourceFilter === 'custom' && f.entryKind !== 'custom') {
          return false;
        }
        if (gmSourceFilter === 'active' && !f.isActiveInCampaign) {
          return false;
        }
      }

      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.alias.toLowerCase().includes(q) ||
        f.territory.toLowerCase().includes(q) ||
        f.overview.toLowerCase().includes(q) ||
        f.leaders.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [factions, isGm, activeTab, threatFilter, gmSourceFilter, searchQuery]);

  const selectedFaction = useMemo(() => {
    if (visibleFactions.length === 0) return null;
    const match = visibleFactions.find((f) => f.id === selectedId);
    return match || visibleFactions[0];
  }, [visibleFactions, selectedId]);

  useEffect(() => {
    if (selectedFaction && selectedFaction.id !== selectedId) {
      setSelectedId(selectedFaction.id);
    }
  }, [selectedFaction, selectedId]);

  const openCreateModal = (cat: FactionCategory) => {
    if (!isGm) return;
    playClickSfx();
    setEditingRecord(null);
    setEditorDefaultCategory(cat);
    setEditorError(null);
    setEditorOpen(true);
  };

  const openEditModal = (record: HybridFactionRecord) => {
    if (!isGm) return;
    playClickSfx();
    setEditingRecord(record);
    setEditorDefaultCategory(record.type);
    setEditorError(null);
    setEditorOpen(true);
  };

  const handleSaveFaction = async (input: FactionEditorInput) => {
    if (!activeCampaign?.id || !user?.id || !isGm) return;
    setIsSaving(true);
    setEditorError(null);

    if (!editingRecord) {
      const res = await createCustomCampaignFaction(activeCampaign.id, user.id, input);
      setIsSaving(false);
      if (res.error) {
        setEditorError(res.error);
        return;
      }
      setEditorOpen(false);
      setNoticeMsg(`Created "${input.name}" in campaign factions.`);
      await loadFactions();
      if (res.faction?.id) setSelectedId(res.faction.id);
      return;
    }

    if (editingRecord.campaignFactionId) {
      const res = await updateCampaignFactionRecord(
        activeCampaign.id,
        editingRecord.campaignFactionId,
        input,
        editingRecord.entryKind
      );
      setIsSaving(false);
      if (res.error) {
        setEditorError(res.error);
        return;
      }
      setEditorOpen(false);
      setNoticeMsg(`Saved changes to "${input.name}".`);
      await loadFactions();
      return;
    }

    if (editingRecord.sourceDefaultId) {
      const res = await saveCustomizedDefaultFaction(
        activeCampaign.id,
        user.id,
        editingRecord.sourceDefaultId,
        input
      );
      setIsSaving(false);
      if (res.error) {
        setEditorError(res.error);
        return;
      }
      setEditorOpen(false);
      setNoticeMsg(`Created customized campaign copy of "${input.name}". Global default preserved.`);
      await loadFactions();
      return;
    }

    setIsSaving(false);
  };

  const handleToggleCampaignActive = async (record: HybridFactionRecord, nextActive: boolean) => {
    if (!activeCampaign?.id || !user?.id || !isGm) return;
    playClickSfx();
    setErrorMsg(null);
    setNoticeMsg(null);
    const res = await setDefaultFactionCampaignActive(
      activeCampaign.id,
      user.id,
      record,
      nextActive
    );
    if (!res.success) {
      setErrorMsg(res.error || 'Could not update campaign availability.');
      return;
    }
    setNoticeMsg(
      nextActive
        ? `"${record.name}" is now active in this campaign.`
        : `"${record.name}" hidden from active campaign factions.`
    );
    await loadFactions();
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction || !activeCampaign?.id || !isGm) return;
    playClickSfx();
    const { mode, record } = confirmAction;
    setConfirmAction(null);
    if (!record.campaignFactionId) return;

    if (mode === 'restore') {
      const res = await restoreDefaultFactionCopyRpc(activeCampaign.id, record.campaignFactionId);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      setNoticeMsg(`Restored "${record.name}" back to official Night City default.`);
      await loadFactions();
    } else if (mode === 'delete') {
      const res = await deleteCampaignFactionRecord(activeCampaign.id, record.campaignFactionId);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to delete faction.');
        return;
      }
      setNoticeMsg(`Deleted custom entry "${record.name}".`);
      await loadFactions();
    }
  };

  const renderEmblem = (f: HybridFactionRecord, size: number) => {
    if (f.imageUrl) {
      return (
        <img
          src={f.imageUrl}
          alt={f.name}
          style={{
            width: size,
            height: size,
            objectFit: 'cover',
            border: `1px solid ${f.accentColor || 'var(--red-neon)'}`,
            background: '#050508',
          }}
        />
      );
    }
    return <FactionLogo id={f.sourceDefaultId || f.id} size={size} color={f.accentColor} />;
  };

  const sourceBadge = (f: HybridFactionRecord) => {
    if (f.entryKind === 'custom') {
      return { label: 'CUSTOM', color: '#00ff88', bg: 'rgba(0, 255, 136, 0.14)' };
    }
    if (f.entryKind === 'customized') {
      return { label: 'CUSTOMIZED', color: '#b478ff', bg: 'rgba(180, 120, 255, 0.16)' };
    }
    return { label: 'DEFAULT', color: '#00f0ff', bg: 'rgba(0, 240, 255, 0.12)' };
  };

  return (
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
          padding: '16px 22px 22px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <PageTopHeader
          title="FACTIONS & ORGANIZATIONS"
          subtitle={`NIGHT CITY INTELLIGENCE DOSSIER // ${activeCampaign?.name.toUpperCase() || 'CAMPAIGN'}`}
          characterName={displayName.toUpperCase()}
          readOnlyName
          progress={100}
          onHover={playHoverSfx}
        />

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="factions"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            {/* Migration Pending / Feedback Banners */}
            {isGm && migrationPending && (
              <div
                style={{
                  background: 'rgba(255, 183, 0, 0.12)',
                  border: '1px solid #ffb700',
                  color: '#ffd27d',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  padding: '9px 12px',
                }}
              >
                ⚠ Hybrid Factions SQL migration has not been applied on Supabase yet — showing read-only catalog defaults. Run{' '}
                <strong>supabase/migrations/20261222000000_baseline.sql</strong> to enable campaign edits and custom organizations.
              </div>
            )}

            {noticeMsg && (
              <div
                style={{
                  background: 'rgba(0, 255, 136, 0.12)',
                  border: '1px solid #00ff88',
                  color: '#00ff88',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '8px 12px',
                }}
              >
                ✓ {noticeMsg}
              </div>
            )}

            {errorMsg && (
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
                {errorMsg}
              </div>
            )}

            {/* Top Controls Bar */}
            <div
              style={{
                background: 'rgba(10, 10, 18, 0.94)',
                border: '1px solid var(--red-tint-border)',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                {/* Category Tabs */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'all', label: 'ALL' },
                      { id: 'megacorp', label: 'MEGACORPS' },
                      { id: 'gang', label: 'GANGS' },
                      { id: 'organization', label: 'ORGANIZATIONS' },
                      { id: 'faction', label: 'FACTIONS' },
                    ] as { id: CategoryTab; label: string }[]
                  ).map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setActiveTab(tab.id);
                        }}
                        style={{
                          background: active ? 'var(--red-neon)' : 'rgba(12, 12, 20, 0.9)',
                          border: `1px solid ${active ? 'var(--accent-highlight)' : 'rgba(255,255,255,0.16)'}`,
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '6px 11px',
                          cursor: 'pointer',
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* GM-Only Create Actions */}
                {isGm && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={migrationPending}
                      onClick={() => openCreateModal('faction')}
                      style={{
                        background: 'var(--red-neon)',
                        border: '1px solid var(--accent-highlight)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '6px 12px',
                        cursor: migrationPending ? 'not-allowed' : 'pointer',
                        opacity: migrationPending ? 0.5 : 1,
                      }}
                    >
                      + ADD FACTION
                    </button>
                    <button
                      type="button"
                      disabled={migrationPending}
                      onClick={() => openCreateModal('organization')}
                      style={{
                        background: 'rgba(0, 240, 255, 0.14)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '6px 12px',
                        cursor: migrationPending ? 'not-allowed' : 'pointer',
                        opacity: migrationPending ? 0.5 : 1,
                      }}
                    >
                      + ADD ORGANIZATION
                    </button>
                  </div>
                )}
              </div>

              {/* Search, Threat Filter & GM Hybrid Filters */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search factions, aliases, leaders, territory..."
                  style={{
                    flex: '1 1 220px',
                    background: 'rgba(5, 5, 10, 0.95)',
                    border: '1px solid var(--red-tint-border)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    padding: '7px 10px',
                  }}
                />

                <select
                  value={threatFilter}
                  onChange={(e) => setThreatFilter(e.target.value as ThreatFilter)}
                  style={{
                    background: 'rgba(5, 5, 10, 0.95)',
                    border: '1px solid rgba(255, 183, 0, 0.4)',
                    color: '#ffd27d',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    padding: '7px 10px',
                  }}
                >
                  <option value="ALL">THREAT: ALL</option>
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Very High">Very High</option>
                  <option value="Extreme">Extreme</option>
                </select>

                {isGm && (
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'default', label: 'Default' },
                        { id: 'customized', label: 'Customized' },
                        { id: 'custom', label: 'Custom Created' },
                        { id: 'active', label: 'Active in Campaign' },
                      ] as { id: GmSourceFilter; label: string }[]
                    ).map((gf) => {
                      const active = gmSourceFilter === gf.id;
                      return (
                        <button
                          key={gf.id}
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            setGmSourceFilter(gf.id);
                          }}
                          style={{
                            background: active ? 'rgba(0, 240, 255, 0.2)' : 'rgba(6, 6, 12, 0.9)',
                            border: `1px solid ${active ? '#00f0ff' : 'rgba(255,255,255,0.14)'}`,
                            color: active ? '#00f0ff' : '#a8a8be',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '10.5px',
                            fontWeight: active ? 800 : 600,
                            padding: '5px 8px',
                            cursor: 'pointer',
                          }}
                        >
                          {gf.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Split View: Card Directory + Full Dossier */}
            {isLoading ? (
              <div style={{ fontFamily: 'var(--font-mono)', color: '#00f0ff', padding: '24px' }}>
                ⚡ SYNCING NIGHT CITY FACTION INTELLIGENCE...
              </div>
            ) : visibleFactions.length === 0 ? (
              <div
                style={{
                  background: 'rgba(10, 10, 18, 0.94)',
                  border: '1px solid var(--red-tint-strong)',
                  padding: '24px',
                  fontFamily: 'var(--font-mono)',
                  color: '#a8a8be',
                }}
              >
                No factions or organizations match your current filters.
              </div>
            ) : (
              <div className="cyber-faction-split">
                {/* Left Faction Cards List */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    maxHeight: '72vh',
                    overflowY: 'auto',
                    paddingRight: '4px',
                  }}
                >
                  {visibleFactions.map((f) => {
                    const isSelected = selectedFaction?.id === f.id;
                    const badge = sourceBadge(f);
                    return (
                      <div
                        key={f.id}
                        onClick={() => {
                          playClickSfx();
                          setSelectedId(f.id);
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          background: isSelected ? 'var(--red-tint-sm)' : 'rgba(10, 10, 18, 0.94)',
                          border: `1px solid ${isSelected ? f.accentColor || 'var(--red-neon)' : 'rgba(255, 255, 255, 0.12)'}`,
                          borderLeft: `4px solid ${f.accentColor || 'var(--red-neon)'}`,
                          padding: '10px 12px',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          opacity: f.isActiveInCampaign ? 1 : 0.65,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ flexShrink: 0 }}>{renderEmblem(f, 38)}</div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontFamily: 'var(--font-display)',
                                fontSize: '14px',
                                fontWeight: 800,
                                color: '#ffffff',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {f.name}
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#9c9cb4' }}>
                              {CATEGORY_LABELS[f.type]} • Threat:{' '}
                              <span style={{ color: THREAT_COLORS[f.threatLevel] }}>{f.threatLevel}</span>
                            </div>
                          </div>
                        </div>

                        {isGm && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <span
                                style={{
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '9px',
                                  fontWeight: 800,
                                  color: badge.color,
                                  background: badge.bg,
                                  padding: '2px 5px',
                                }}
                              >
                                {badge.label}
                              </span>
                              <span
                                style={{
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '9px',
                                  fontWeight: 800,
                                  color: f.isActiveInCampaign ? '#00ff88' : 'var(--accent-label)',
                                }}
                              >
                                {f.isActiveInCampaign ? '● ACTIVE' : '○ INACTIVE'}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={migrationPending}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(f);
                              }}
                              style={{
                                background: 'rgba(255,255,255,0.06)',
                                border: '1px solid rgba(255,255,255,0.2)',
                                color: '#e0e0f0',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '9.5px',
                                padding: '2px 6px',
                                cursor: migrationPending ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {f.entryKind === 'default' || f.entryKind === 'default_linked' ? 'CUSTOMIZE' : 'EDIT'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Right Selected Dossier View */}
                {selectedFaction && (
                  <div
                    style={{
                      background: 'rgba(10, 10, 18, 0.96)',
                      border: `1.5px solid ${selectedFaction.accentColor || 'var(--red-border)'}`,
                      padding: '18px 20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      minWidth: 0,
                    }}
                  >
                    {/* Dossier Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        {renderEmblem(selectedFaction, 64)}
                        <div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: selectedFaction.accentColor || '#00f0ff', letterSpacing: '1.2px' }}>
                            {CATEGORY_LABELS[selectedFaction.type]} // {selectedFaction.alias || 'NIGHT CITY'}
                          </div>
                          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '23px', color: '#ffffff', margin: '3px 0' }}>
                            {selectedFaction.name}
                          </h2>
                          {selectedFaction.creed && (
                            <div style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#ffd27d', fontStyle: 'italic' }}>
                              &ldquo;{selectedFaction.creed}&rdquo;
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 800,
                            color: THREAT_COLORS[selectedFaction.threatLevel],
                            border: `1px solid ${THREAT_COLORS[selectedFaction.threatLevel]}`,
                            padding: '4px 10px',
                          }}
                        >
                          THREAT: {selectedFaction.threatLevel.toUpperCase()}
                        </span>

                        {isGm && (
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              disabled={migrationPending}
                              onClick={() => openEditModal(selectedFaction)}
                              style={{
                                background: 'rgba(0, 240, 255, 0.14)',
                                border: '1px solid #00f0ff',
                                color: '#00f0ff',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '10.5px',
                                fontWeight: 800,
                                padding: '5px 10px',
                                cursor: migrationPending ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {selectedFaction.entryKind === 'default' || selectedFaction.entryKind === 'default_linked'
                                ? '✎ CUSTOMIZE CAMPAIGN COPY'
                                : '✎ EDIT ENTRY'}
                            </button>

                            <button
                              type="button"
                              disabled={migrationPending}
                              onClick={() =>
                                void handleToggleCampaignActive(
                                  selectedFaction,
                                  !selectedFaction.isActiveInCampaign
                                )
                              }
                              style={{
                                background: selectedFaction.isActiveInCampaign
                                  ? 'rgba(255, 183, 0, 0.14)'
                                  : 'rgba(0, 255, 136, 0.14)',
                                border: `1px solid ${selectedFaction.isActiveInCampaign ? '#ffb700' : '#00ff88'}`,
                                color: selectedFaction.isActiveInCampaign ? '#ffd27d' : '#00ff88',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '10.5px',
                                fontWeight: 800,
                                padding: '5px 10px',
                                cursor: migrationPending ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {selectedFaction.isActiveInCampaign ? 'HIDE FROM CAMPAIGN' : '+ ADD TO CAMPAIGN'}
                            </button>

                            {selectedFaction.entryKind === 'customized' && selectedFaction.campaignFactionId && (
                              <button
                                type="button"
                                disabled={migrationPending}
                                onClick={() => setConfirmAction({ mode: 'restore', record: selectedFaction })}
                                style={{
                                  background: 'rgba(180, 120, 255, 0.14)',
                                  border: '1px solid #b478ff',
                                  color: '#e0c6ff',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '10.5px',
                                  fontWeight: 800,
                                  padding: '5px 10px',
                                  cursor: 'pointer',
                                }}
                              >
                                ↻ RESTORE DEFAULT
                              </button>
                            )}

                            {selectedFaction.entryKind === 'custom' && selectedFaction.campaignFactionId && (
                              <button
                                type="button"
                                disabled={migrationPending}
                                onClick={() => setConfirmAction({ mode: 'delete', record: selectedFaction })}
                                style={{
                                  background: 'var(--red-tint-md)',
                                  border: '1px solid var(--red-neon)',
                                  color: 'var(--accent-label)',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '10.5px',
                                  fontWeight: 800,
                                  padding: '5px 10px',
                                  cursor: 'pointer',
                                }}
                              >
                                ✕ DELETE
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                      <div style={{ background: 'rgba(5,5,10,0.9)', padding: '8px 10px', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ color: '#8e8ea8', fontSize: '10px' }}>INFLUENCE</div>
                        <div style={{ color: '#ffffff', marginTop: '2px' }}>{selectedFaction.influenceLevel || '—'}</div>
                      </div>
                      <div style={{ background: 'rgba(5,5,10,0.9)', padding: '8px 10px', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ color: '#8e8ea8', fontSize: '10px' }}>TERRITORY</div>
                        <div style={{ color: '#ffffff', marginTop: '2px' }}>{selectedFaction.territory || '—'}</div>
                      </div>
                      <div style={{ background: 'rgba(5,5,10,0.9)', padding: '8px 10px', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ color: '#8e8ea8', fontSize: '10px' }}>HEADQUARTERS</div>
                        <div style={{ color: '#ffffff', marginTop: '2px' }}>{selectedFaction.headquarters || '—'}</div>
                      </div>
                      {(selectedFaction.reputation || selectedFaction.affiliations) && (
                        <div style={{ background: 'rgba(5,5,10,0.9)', padding: '8px 10px', border: '1px solid rgba(255,255,255,0.08)' }}>
                          <div style={{ color: '#8e8ea8', fontSize: '10px' }}>REPUTATION / AFFILIATIONS</div>
                          <div style={{ color: '#ffffff', marginTop: '2px' }}>
                            {[selectedFaction.reputation, selectedFaction.affiliations].filter(Boolean).join(' • ') || '—'}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Overview & Narrative */}
                    {selectedFaction.overview && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', marginBottom: '4px' }}>
                          EXECUTIVE OVERVIEW
                        </div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: '#e2e2f2', margin: 0, lineHeight: 1.5 }}>
                          {selectedFaction.overview}
                        </p>
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                      {selectedFaction.leaders.length > 0 && (
                        <div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#ffb700', marginBottom: '4px' }}>LEADERSHIP</div>
                          <ul style={{ margin: 0, paddingLeft: '18px', fontFamily: 'var(--font-body)', fontSize: '14px', color: '#d0d0e4' }}>
                            {selectedFaction.leaders.map((l, i) => <li key={i}>{l}</li>)}
                          </ul>
                        </div>
                      )}
                      {selectedFaction.specialties.length > 0 && (
                        <div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00ff88', marginBottom: '4px' }}>SPECIALTIES</div>
                          <ul style={{ margin: 0, paddingLeft: '18px', fontFamily: 'var(--font-body)', fontSize: '14px', color: '#d0d0e4' }}>
                            {selectedFaction.specialties.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      )}
                      {selectedFaction.signatureGear.length > 0 && (
                        <div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--accent-label)', marginBottom: '4px' }}>SIGNATURE GEAR</div>
                          <ul style={{ margin: 0, paddingLeft: '18px', fontFamily: 'var(--font-body)', fontSize: '14px', color: '#d0d0e4' }}>
                            {selectedFaction.signatureGear.map((g, i) => <li key={i}>{g}</li>)}
                          </ul>
                        </div>
                      )}
                      {(selectedFaction.allies.length > 0 || selectedFaction.enemies.length > 0) && (
                        <div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#b478ff', marginBottom: '4px' }}>RELATIONS</div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#d0d0e4', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {selectedFaction.allies.length > 0 && (
                              <div><strong style={{ color: '#00ff88' }}>Allies:</strong> {selectedFaction.allies.join(', ')}</div>
                            )}
                            {selectedFaction.enemies.length > 0 && (
                              <div><strong style={{ color: 'var(--accent-label)' }}>Rivals:</strong> {selectedFaction.enemies.join(', ')}</div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {selectedFaction.history && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#a8a8be', marginBottom: '4px' }}>LORE &amp; HISTORY</div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#c8c8dc', margin: 0, lineHeight: 1.5 }}>
                          {selectedFaction.history}
                        </p>
                      </div>
                    )}

                    {selectedFaction.tacticalProfile && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--accent-label)', marginBottom: '4px' }}>TACTICAL PROFILE</div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d8d8ea', margin: 0, lineHeight: 1.5 }}>
                          {selectedFaction.tacticalProfile}
                        </p>
                      </div>
                    )}

                    {selectedFaction.edgerunnerAdvisory && (
                      <div style={{ background: 'rgba(255, 183, 0, 0.09)', borderLeft: '3px solid #ffb700', padding: '10px 12px' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#ffb700', marginBottom: '3px' }}>
                          EDGERUNNER ADVISORY
                        </div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#ffe5b0', margin: 0, lineHeight: 1.45 }}>
                          {selectedFaction.edgerunnerAdvisory}
                        </p>
                      </div>
                    )}

                    {selectedFaction.additionalInfo && (
                      <div style={{ background: 'rgba(0, 240, 255, 0.08)', borderLeft: '3px solid #00f0ff', padding: '10px 12px' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', marginBottom: '3px' }}>
                          ADDITIONAL CAMPAIGN INTEL
                        </div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#d8f6ff', margin: 0, lineHeight: 1.45 }}>
                          {selectedFaction.additionalInfo}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* GM Faction Editor Modal */}
      {isGm && activeCampaign && (
        <FactionEditorModal
          isOpen={editorOpen}
          campaignId={activeCampaign.id}
          initialRecord={editingRecord}
          defaultCategory={editorDefaultCategory}
          isSaving={isSaving}
          errorMessage={editorError}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveFaction}
        />
      )}

      {/* Confirmation Dialog for Restore / Delete */}
      {confirmAction && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(4, 4, 8, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            className="cyber-modal-dialog"
            style={{
              width: 'min(460px, 100%)',
              background: '#0b0b12',
              border: '1.5px solid var(--red-neon)',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: '#ffffff', margin: 0 }}>
              {confirmAction.mode === 'delete'
                ? `Delete "${confirmAction.record.name}"?`
                : `Restore "${confirmAction.record.name}" to Default?`}
            </h3>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#c8c8dc', margin: 0 }}>
              {confirmAction.mode === 'delete'
                ? 'This permanently removes this custom campaign faction or organization.'
                : 'This discards campaign-specific edits and restores the official Night City default record.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#d0d0e4',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  padding: '7px 14px',
                  cursor: 'pointer',
                }}
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedAction()}
                style={{
                  background: 'var(--red-neon)',
                  border: '1px solid var(--accent-highlight)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '7px 14px',
                  cursor: 'pointer',
                }}
              >
                {confirmAction.mode === 'delete' ? 'CONFIRM DELETE' : 'CONFIRM RESTORE'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
