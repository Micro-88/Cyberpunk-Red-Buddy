import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './NightCityInteractiveMap.css';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { fetchCampaignFactionsHybrid } from '../../../backend/campaigns/factionsService';
import {
  completeCampaignMapGig,
  createCampaignMapDrawing,
  createCampaignMapPoi,
  createCustomMapLayer,
  deleteCampaignMapDrawing,
  deleteCampaignMapPoi,
  deleteCustomCampaignMap,
  ensureAndFetchCampaignMaps,
  fetchCampaignMapStatus,
  fetchMapWorkspaceData,
  getMapTileBaseUrl,
  joinCampaignMapGig,
  leaveCampaignMapGig,
  SavePoiInput,
  triggerMapProcessingJob,
  updateCampaignMapDrawing,
  updateCampaignMapPoi,
  updateCustomCampaignMapMetadata,
  updateMapLayerSettings,
  uploadAndProcessCustomMap,
} from '../../../backend/campaigns/campaignMapService';
import {
  CampaignMapDrawingRecord,
  CampaignMapGigParticipantRecord,
  CampaignMapLayerRecord,
  CampaignMapPoiRecord,
  CampaignMapRecord,
  MapDrawingData,
  MapDrawingStyle,
  MapDrawingTool,
  MapPoiCategory,
} from '../../types/map';
import { HybridFactionRecord } from '../../types/factions';
import {
  DRAWING_COLOR_PALETTE,
  DRAWING_TOOLS,
  GIG_STATUS_META,
  NIGHT_CITY_2045_DISTRICTS,
  NIGHT_CITY_2077_DISTRICTS,
  POI_CATEGORY_META,
} from './mapConstants';
import {
  OpenSeadragonMapCanvas,
  OpenSeadragonMapCanvasHandle,
} from './OpenSeadragonMapCanvas';
import { MapPoiEditorModal } from './MapPoiEditorModal';
import { MapUploadModal } from './MapUploadModal';
import { MapGigCompletionModal } from './MapGigCompletionModal';

interface NightCityInteractiveMapProps {
  onHover?: () => void;
  onClickSFX?: () => void;
}

export const NightCityInteractiveMap: React.FC<NightCityInteractiveMapProps> = ({
  onHover,
  onClickSFX,
}) => {
  const { user } = useAuth();
  const { activeCampaign, activeRole, activeEdition, activeCharacter, refreshActiveCharacter } = useCampaign();
  const isGm = activeRole === 'gm';

  const canvasRef = useRef<OpenSeadragonMapCanvasHandle>(null);

  // Maps & processing status
  const [maps, setMaps] = useState<CampaignMapRecord[]>([]);
  const [selectedMapId, setSelectedMapId] = useState<string>('');
  const [isLoadingMaps, setIsLoadingMaps] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Workspace data for active map
  const [layers, setLayers] = useState<CampaignMapLayerRecord[]>([]);
  const [pois, setPois] = useState<CampaignMapPoiRecord[]>([]);
  const [drawings, setDrawings] = useState<CampaignMapDrawingRecord[]>([]);
  const [gigParticipants, setGigParticipants] = useState<CampaignMapGigParticipantRecord[]>([]);
  const [factions, setFactions] = useState<HybridFactionRecord[]>([]);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [isGigBusy, setIsGigBusy] = useState(false);
  const [completingGigPoi, setCompletingGigPoi] = useState<CampaignMapPoiRecord | null>(null);

  // Viewer HUD / UI filtering state
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MapPoiCategory | 'all'>('all');
  const [hiddenLayerIds, setHiddenLayerIds] = useState<Record<string, boolean>>({});
  const [showLayersPanel, setShowLayersPanel] = useState(false);
  const [showDistrictJump, setShowDistrictJump] = useState(true);
  const [newLayerName, setNewLayerName] = useState('');
  const [newLayerPlayerVisible, setNewLayerPlayerVisible] = useState(true);

  // Selected entities
  const [selectedPoiId, setSelectedPoiId] = useState<string | null>(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);

  // GM Mode: Drawing & POI Placement
  const [isGmEditMode, setIsGmEditMode] = useState(false);
  const [isPlacingPoi, setIsPlacingPoi] = useState(false);
  const [activeTool, setActiveTool] = useState<MapDrawingTool>('pan');
  const [activeStyle, setActiveStyle] = useState<MapDrawingStyle>({
    color: '#ff003c',
    strokeWidth: 4,
    fillColor: '#ff003c',
    fillOpacity: 0.16,
    fontSize: 18,
    dashed: false,
  });
  const [drawingTargetLayerId, setDrawingTargetLayerId] = useState<string>('');
  const [drawingVisibleToPlayers, setDrawingVisibleToPlayers] = useState(true);

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [replacingMap, setReplacingMap] = useState<CampaignMapRecord | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploadingMap, setIsUploadingMap] = useState(false);
  const [uploadModalError, setUploadModalError] = useState<string | null>(null);

  const [isPoiModalOpen, setIsPoiModalOpen] = useState(false);
  const [poiInitialCoords, setPoiInitialCoords] = useState({ x: 0.5, y: 0.5 });
  const [editingPoi, setEditingPoi] = useState<CampaignMapPoiRecord | null>(null);
  const [isSavingPoi, setIsSavingPoi] = useState(false);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === selectedMapId) ?? maps[0] ?? null,
    [maps, selectedMapId]
  );

  // Reset GM edit controls cleanly if switching to a player role or campaign
  useEffect(() => {
    if (!isGm) {
      setIsGmEditMode(false);
      setIsPlacingPoi(false);
      setActiveTool('pan');
    }
  }, [isGm, activeCampaign?.id]);

  // 1. Load campaign maps + factions
  const loadCampaignMaps = useCallback(async () => {
    if (!activeCampaign?.id) {
      setMaps([]);
      setIsLoadingMaps(false);
      return;
    }
    setIsLoadingMaps(true);
    setError(null);
    const [mapsRes, factionsRes] = await Promise.all([
      ensureAndFetchCampaignMaps(activeCampaign.id),
      fetchCampaignFactionsHybrid(activeCampaign.id),
    ]);
    if (mapsRes.error) {
      setError(mapsRes.error);
      setMaps([]);
    } else {
      const editionFiltered = mapsRes.maps.filter(
        (m) => m.mapType !== 'default' || m.isActiveDefault
      );
      const sortedMaps = [...(editionFiltered.length > 0 ? editionFiltered : mapsRes.maps)].sort((a, b) => {
        if (a.isActiveDefault !== b.isActiveDefault) return a.isActiveDefault ? -1 : 1;
        if (a.mapType !== b.mapType) return a.mapType === 'default' ? -1 : 1;
        return a.mapName.localeCompare(b.mapName);
      });
      setMaps(sortedMaps);
      setSelectedMapId((prev: string) => {
        const current = sortedMaps.find((m) => m.id === prev);
        if (current && current.mapType === 'custom') return current.id;
        return sortedMaps.find((m) => m.isActiveDefault)?.id ?? sortedMaps[0]?.id ?? '';
      });
    }
    if (!factionsRes.error) {
      setFactions(factionsRes.factions);
    }
    setIsLoadingMaps(false);
  }, [activeCampaign?.id, activeEdition]);

  useEffect(() => {
    void loadCampaignMaps();
  }, [loadCampaignMaps]);

  // 2. Poll processing status every 3s whenever active map is PROCESSING or PENDING (custom)
  useEffect(() => {
    if (!activeCampaign?.id || !activeMap) return;
    if (activeMap.processingStatus !== 'PROCESSING') return;

    const timer = window.setInterval(() => {
      void fetchCampaignMapStatus(activeCampaign.id, activeMap.id).then((res) => {
        if (!res.map) return;
        setMaps((prev) => prev.map((m) => (m.id === res.map!.id ? res.map! : m)));
      });
    }, 3000);

    return () => window.clearInterval(timer);
  }, [activeCampaign?.id, activeMap?.id, activeMap?.processingStatus]);

  // 3. Load layers, POIs, & drawings for selected READY map (batched, campaign-scoped)
  const loadWorkspace = useCallback(async () => {
    if (!activeCampaign?.id || !activeMap || activeMap.processingStatus !== 'READY') {
      setLayers([]);
      setPois([]);
      setDrawings([]);
      setGigParticipants([]);
      return;
    }
    setIsLoadingWorkspace(true);
    const res = await fetchMapWorkspaceData(activeCampaign.id, activeMap.id);
    if (res.error) {
      setError(res.error);
    } else {
      setLayers(res.layers);
      setPois(res.pois);
      setDrawings(res.drawings);
      setGigParticipants(res.participants);
      const defaultDrawLayer =
        res.layers.find((l) => l.layerType === 'drawings') ?? res.layers[0];
      setDrawingTargetLayerId((curr) =>
        curr && res.layers.some((l) => l.id === curr) ? curr : defaultDrawLayer?.id ?? ''
      );
    }
    setIsLoadingWorkspace(false);
  }, [activeCampaign?.id, activeMap?.id, activeMap?.processingStatus]);

  useEffect(() => {
    setSelectedPoiId(null);
    setSelectedDrawingId(null);
    void loadWorkspace();
  }, [loadWorkspace]);

  // Layer lookup helper
  const layerMap = useMemo(() => {
    const map = new Map<string, CampaignMapLayerRecord>();
    for (const l of layers) map.set(l.id, l);
    return map;
  }, [layers]);

  // Compute filtered POIs respecting layer state, search query, category filter, and player permissions
  const visiblePois = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pois.filter((poi) => {
      if (!isGm && !poi.isVisibleToPlayers) return false;
      if (categoryFilter !== 'all' && poi.category !== categoryFilter) return false;

      if (poi.layerId) {
        const layer = layerMap.get(poi.layerId);
        if (layer) {
          if (!layer.isEnabled) return false;
          if (!isGm && !layer.isVisibleToPlayers) return false;
          if (hiddenLayerIds[layer.id]) return false;
        }
      }

      if (q) {
        const extraText = [
          poi.name,
          poi.description,
          poi.additionalData?.district,
          poi.additionalData?.missionTitle,
          poi.additionalData?.fixerName,
          poi.additionalData?.factionName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!extraText.includes(q)) return false;
      }

      return true;
    });
  }, [pois, isGm, categoryFilter, layerMap, hiddenLayerIds, searchQuery]);

  // Compute filtered drawings respecting layer visibility
  const visibleDrawings = useMemo(() => {
    return drawings.filter((d) => {
      if (!isGm && !d.isVisibleToPlayers) return false;
      if (d.layerId) {
        const layer = layerMap.get(d.layerId);
        if (layer) {
          if (!layer.isEnabled) return false;
          if (!isGm && !layer.isVisibleToPlayers) return false;
          if (hiddenLayerIds[layer.id]) return false;
        }
      }
      return true;
    });
  }, [drawings, isGm, layerMap, hiddenLayerIds]);

  const selectedPoi = useMemo(
    () => pois.find((p) => p.id === selectedPoiId) ?? null,
    [pois, selectedPoiId]
  );

  const selectedDrawing = useMemo(
    () => drawings.find((d) => d.id === selectedDrawingId) ?? null,
    [drawings, selectedDrawingId]
  );

  const tileBaseUrl = useMemo(() => {
    if (!activeMap?.tileStoragePath) return '';
    return getMapTileBaseUrl(activeMap.tileStoragePath);
  }, [activeMap?.tileStoragePath]);

  // Map Management Handlers (GM Only)
  const handleUploadSubmit = async (payload: {
    mapName: string;
    description: string;
    file: File;
    replaceMapId?: string;
  }) => {
    if (!activeCampaign?.id || !user?.id || !isGm) return;
    setIsUploadingMap(true);
    setUploadProgress(0);
    setUploadModalError(null);
    setError(null);
    setFeedback(null);

    const res = await uploadAndProcessCustomMap({
      campaignId: activeCampaign.id,
      userId: user.id,
      mapName: payload.mapName,
      description: payload.description,
      file: payload.file,
      replaceMapId: payload.replaceMapId,
      onUploadProgress: (pct) => setUploadProgress(pct),
    });

    setIsUploadingMap(false);
    setUploadProgress(null);

    if (res.error || !res.map) {
      setUploadModalError(res.error || 'Upload failed.');
      return;
    }

    setIsUploadModalOpen(false);
    setReplacingMap(null);
    await loadCampaignMaps();
    setSelectedMapId(res.map.id);
    if (res.dispatchWarning) {
      setError(`Map uploaded, but worker dispatch returned a warning: ${res.dispatchWarning}`);
    } else {
      setFeedback(
        `Uploaded "${res.map.mapName}". Deep Zoom tile generation started — the map will unlock automatically once verified READY.`
      );
    }
  };

  const handleRetryProcessing = async () => {
    if (!activeCampaign?.id || !activeMap || !isGm) return;
    setError(null);
    setFeedback(null);
    const res = await triggerMapProcessingJob(activeCampaign.id, activeMap.id);
    if (!res.success) {
      setError(res.error || 'Failed retrying tile processing.');
      await loadCampaignMaps();
      return;
    }
    setFeedback('Re-queued map processing job.');
    await loadCampaignMaps();
  };

  const handleRenameCurrentMap = async () => {
    if (!activeCampaign?.id || !activeMap || !isGm || activeMap.mapType !== 'custom') return;
    const nextName = window.prompt('Custom Map Name:', activeMap.mapName);
    if (!nextName || !nextName.trim()) return;
    const nextDesc = window.prompt('Map Description (optional):', activeMap.description) ?? activeMap.description;
    const res = await updateCustomCampaignMapMetadata(activeCampaign.id, activeMap.id, {
      mapName: nextName.trim(),
      description: nextDesc.trim(),
    });
    if (res.error || !res.map) {
      setError(res.error || 'Unable to update map info.');
      return;
    }
    setMaps((prev) => prev.map((m) => (m.id === res.map!.id ? res.map! : m)));
    setFeedback(`Updated map "${res.map.mapName}".`);
  };

  const handleDeleteCurrentMap = async () => {
    if (!activeCampaign?.id || !activeMap || !isGm || activeMap.mapType !== 'custom') return;
    const ok = window.confirm(
      `Delete custom map "${activeMap.mapName}" along with all its POIs, drawings, layers, and tiles? The shared Night City 2045 map will not be affected.`
    );
    if (!ok) return;
    const res = await deleteCustomCampaignMap(activeCampaign.id, activeMap);
    if (!res.success) {
      setError(res.error || 'Unable to delete map.');
      return;
    }
    setFeedback(`Deleted custom map "${activeMap.mapName}".`);
    await loadCampaignMaps();
  };

  // POI Handlers (GM Only)
  const handlePlacePoiAt = useCallback((x: number, y: number) => {
    setIsPlacingPoi(false);
    setEditingPoi(null);
    setPoiInitialCoords({ x, y });
    setIsPoiModalOpen(true);
  }, []);

  const handleSavePoi = async (input: SavePoiInput, editingPoiId?: string) => {
    if (!activeCampaign?.id || !user?.id || !isGm) return;
    setIsSavingPoi(true);
    setError(null);
    if (editingPoiId) {
      const res = await updateCampaignMapPoi(activeCampaign.id, editingPoiId, input);
      setIsSavingPoi(false);
      if (res.error || !res.poi) {
        setError(res.error || 'Failed updating POI.');
        return;
      }
      setPois((prev) => prev.map((p) => (p.id === res.poi!.id ? res.poi! : p)));
      setSelectedPoiId(res.poi.id);
      setFeedback(`Updated POI "${res.poi.name}".`);
    } else {
      const res = await createCampaignMapPoi(activeCampaign.id, user.id, input);
      setIsSavingPoi(false);
      if (res.error || !res.poi) {
        setError(res.error || 'Failed creating POI.');
        return;
      }
      setPois((prev) => [...prev, res.poi!]);
      setSelectedPoiId(res.poi.id);
      setFeedback(`Placed POI "${res.poi.name}".`);
    }
    setIsPoiModalOpen(false);
    setEditingPoi(null);
  };

  const handleTogglePoiVisibility = async (poi: CampaignMapPoiRecord) => {
    if (!activeCampaign?.id || !isGm) return;
    const nextVisible = !poi.isVisibleToPlayers;
    const nextAdditional = { ...poi.additionalData };
    if (poi.category === 'gig' && nextVisible && nextAdditional.missionStatus === 'hidden') {
      nextAdditional.missionStatus = 'available';
    }
    const res = await updateCampaignMapPoi(activeCampaign.id, poi.id, {
      isVisibleToPlayers: nextVisible,
      additionalData: nextAdditional,
    });
    if (res.error || !res.poi) {
      setError(res.error || 'Failed toggling POI visibility.');
      return;
    }
    setPois((prev) => prev.map((p) => (p.id === res.poi!.id ? res.poi! : p)));
    setFeedback(
      `${res.poi.name} is now ${res.poi.isVisibleToPlayers ? 'visible to players' : 'hidden (GM only)'}.`
    );
  };

  const handleDeletePoi = async (poi: CampaignMapPoiRecord) => {
    if (!activeCampaign?.id || !isGm) return;
    if (!window.confirm(`Delete POI "${poi.name}"?`)) return;
    const res = await deleteCampaignMapPoi(activeCampaign.id, poi.id);
    if (!res.success) {
      setError(res.error || 'Unable to delete POI.');
      return;
    }
    setPois((prev) => prev.filter((p) => p.id !== poi.id));
    if (selectedPoiId === poi.id) setSelectedPoiId(null);
    setFeedback(`Deleted POI "${poi.name}".`);
  };

  // Drawing Handlers (GM Only)
  const handleCreateDrawing = useCallback(
    async (type: Exclude<MapDrawingTool, 'pan' | 'eraser'>, data: MapDrawingData) => {
      if (!activeCampaign?.id || !user?.id || !activeMap || !isGm) return;
      const targetLayer =
        layers.find((l) => l.id === drawingTargetLayerId) ??
        layers.find((l) => l.layerType === (type === 'text' ? 'annotations' : 'drawings')) ??
        null;

      const res = await createCampaignMapDrawing(activeCampaign.id, user.id, {
        mapId: activeMap.id,
        layerId: targetLayer?.id ?? null,
        drawingType: type,
        drawingData: data,
        styleData: activeStyle,
        layerName: targetLayer?.layerName ?? 'Drawings',
        description: '',
        isVisibleToPlayers: drawingVisibleToPlayers,
      });

      if (res.error || !res.drawing) {
        setError(res.error || 'Failed saving drawing.');
        return;
      }

      setDrawings((prev) => [...prev, res.drawing!]);
      setSelectedDrawingId(res.drawing.id);
      setSelectedPoiId(null);
    },
    [
      activeCampaign?.id,
      activeMap,
      activeStyle,
      drawingTargetLayerId,
      drawingVisibleToPlayers,
      isGm,
      layers,
      user?.id,
    ]
  );

  const handleEraseDrawing = useCallback(
    async (drawing: CampaignMapDrawingRecord) => {
      if (!activeCampaign?.id || !isGm) return;
      const res = await deleteCampaignMapDrawing(activeCampaign.id, drawing.id);
      if (!res.success) {
        setError(res.error || 'Unable to delete drawing.');
        return;
      }
      setDrawings((prev) => prev.filter((d) => d.id !== drawing.id));
      if (selectedDrawingId === drawing.id) setSelectedDrawingId(null);
    },
    [activeCampaign?.id, isGm, selectedDrawingId]
  );

  const handleUpdateDrawing = async (
    drawing: CampaignMapDrawingRecord,
    updates: {
      styleData?: MapDrawingStyle;
      description?: string;
      layerId?: string | null;
      layerName?: string;
      isVisibleToPlayers?: boolean;
    }
  ) => {
    if (!activeCampaign?.id || !isGm) return;
    const res = await updateCampaignMapDrawing(activeCampaign.id, drawing.id, updates);
    if (res.error || !res.drawing) {
      setError(res.error || 'Unable to update drawing.');
      return;
    }
    setDrawings((prev) => prev.map((d) => (d.id === res.drawing!.id ? res.drawing! : d)));
  };

  // Layer Controls
  const handleToggleLayerPlayerVisibility = async (layer: CampaignMapLayerRecord) => {
    if (!activeCampaign?.id || !isGm) return;
    const res = await updateMapLayerSettings(activeCampaign.id, layer.id, {
      isVisibleToPlayers: !layer.isVisibleToPlayers,
    });
    if (res.error || !res.layer) {
      setError(res.error || 'Unable to update layer visibility.');
      return;
    }
    setLayers((prev) => prev.map((l) => (l.id === res.layer!.id ? res.layer! : l)));
  };

  const handleCreateCustomLayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampaign?.id || !activeMap || !isGm || !newLayerName.trim()) return;
    const res = await createCustomMapLayer(
      activeCampaign.id,
      activeMap.id,
      newLayerName.trim(),
      newLayerPlayerVisible
    );
    if (res.error || !res.layer) {
      setError(res.error || 'Failed creating layer.');
      return;
    }
    setLayers((prev) => [...prev, res.layer!]);
    setNewLayerName('');
  };

  if (!activeCampaign) {
    return (
      <div style={{ padding: '24px', color: '#ffd166', fontFamily: 'var(--font-mono)' }}>
        Select a campaign to open the Tactical Campaign Map.
      </div>
    );
  }

  const linkedFaction =
    selectedPoi?.linkedFactionId
      ? factions.find((f) => f.id === selectedPoi.linkedFactionId) ?? null
      : null;

  return (
    <div className="nc-map-shell">
      {error && (
        <div role="alert" style={{ padding: '10px 14px', background: 'rgba(255,0,60,0.12)', borderBottom: '1px solid #ff335e', color: '#ff8ea2', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" style={{ padding: '10px 14px', background: 'rgba(0,255,136,0.1)', borderBottom: '1px solid #00ff88', color: '#8effc4', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
          {feedback}
        </div>
      )}

      {/* Top Toolbar: Map Selector, Search, Filters, Layers & GM Map Controls */}
      <div className="nc-map-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--red-bright)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
            MAP:
            <select
              className="nc-select"
              value={activeMap?.id ?? ''}
              onChange={(e) => {
                onClickSFX?.();
                setSelectedMapId(e.target.value);
              }}
              aria-label="Select campaign map"
            >
              {maps.length === 0 && <option value="">Loading maps...</option>}
              {maps.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.mapType === 'default' ? '★ ' : ''}
                  {m.mapName}
                  {m.processingStatus !== 'READY' ? ` [${m.processingStatus}]` : ''}
                </option>
              ))}
            </select>
          </label>

          {activeMap?.defaultMapId && (
            <button
              type="button"
              className={`nc-btn ${showDistrictJump ? 'nc-btn--active' : ''}`}
              onClick={() => {
                onClickSFX?.();
                setShowDistrictJump((v) => !v);
              }}
              onMouseEnter={onHover}
            >
              DISTRICTS
            </button>
          )}

          <button
            type="button"
            className={`nc-btn nc-btn--cyan ${showLayersPanel ? 'nc-btn--active' : ''}`}
            onClick={() => {
              onClickSFX?.();
              setShowLayersPanel((v) => !v);
            }}
            onMouseEnter={onHover}
          >
            LAYERS ({layers.length})
          </button>

          {isGm && (
            <>
              <button
                type="button"
                className="nc-btn"
                onClick={() => {
                  onClickSFX?.();
                  setReplacingMap(null);
                  setUploadModalError(null);
                  setIsUploadModalOpen(true);
                }}
              >
                + UPLOAD MAP
              </button>
              {activeMap?.mapType === 'custom' && (
                <>
                  <button
                    type="button"
                    className="nc-btn"
                    disabled={activeMap.processingStatus === 'PROCESSING'}
                    onClick={() => {
                      setReplacingMap(activeMap);
                      setUploadModalError(null);
                      setIsUploadModalOpen(true);
                    }}
                  >
                    REPLACE
                  </button>
                  <button
                    type="button"
                    className="nc-btn"
                    onClick={() => void handleRenameCurrentMap()}
                  >
                    EDIT INFO
                  </button>
                  <button
                    type="button"
                    className="nc-btn"
                    onClick={() => void handleDeleteCurrentMap()}
                  >
                    DELETE MAP
                  </button>
                </>
              )}
              {activeMap?.processingStatus === 'READY' && (
                <button
                  type="button"
                  className={`nc-btn ${isGmEditMode ? 'nc-btn--active' : ''}`}
                  onClick={() => {
                    onClickSFX?.();
                    setIsGmEditMode((v) => !v);
                    setIsPlacingPoi(false);
                    setActiveTool('pan');
                  }}
                >
                  {isGmEditMode ? '✓ EXIT GM EDIT MODE' : '✎ GM EDIT MODE'}
                </button>
              )}
            </>
          )}
        </div>

        {/* POI Search & Category Filter */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <input
            className="nc-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search POIs..."
            aria-label="Search points of interest"
            style={{ minWidth: '150px' }}
          />
          <select
            className="nc-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as MapPoiCategory | 'all')}
            aria-label="Filter POIs by category"
          >
            <option value="all">ALL POIS ({pois.length})</option>
            <option value="rp_location">RP LOCATIONS</option>
            <option value="gig">GIGS</option>
            <option value="faction_location">FACTION LOCATIONS</option>
            {isGm && <option value="secret_location">SECRET LOCATIONS (GM)</option>}
          </select>
          {searchQuery.trim() && visiblePois.length > 0 && (
            <button
              type="button"
              className="nc-btn nc-btn--cyan"
              onClick={() => {
                const target = visiblePois[0];
                setSelectedPoiId(target.id);
                canvasRef.current?.flyToNormalized(target.xCoordinate, target.yCoordinate, 2.8);
              }}
            >
              JUMP TO FIRST ({visiblePois.length})
            </button>
          )}
        </div>
      </div>

      {/* GM-Only Drawing & POI Toolbar */}
      {isGm && isGmEditMode && activeMap?.processingStatus === 'READY' && (
        <div className="nc-map-gm-drawbar">
          <button
            type="button"
            className={`nc-btn nc-btn--cyan ${isPlacingPoi ? 'nc-btn--active' : ''}`}
            onClick={() => {
              setIsPlacingPoi((v) => !v);
              setActiveTool('pan');
            }}
          >
            {isPlacingPoi ? 'CLICK MAP TO DROP POI...' : '+ PLACE POI'}
          </button>

          <span style={{ color: 'rgba(255,255,255,0.3)' }}>|</span>

          {DRAWING_TOOLS.map((tool) => (
            <button
              key={tool.id}
              type="button"
              title={tool.hint}
              className={`nc-btn ${!isPlacingPoi && activeTool === tool.id ? 'nc-btn--active' : ''}`}
              onClick={() => {
                setIsPlacingPoi(false);
                setActiveTool(tool.id);
              }}
            >
              {tool.label}
            </button>
          ))}

          <span style={{ color: 'rgba(255,255,255,0.3)' }}>|</span>

          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }} title="Drawing color">
            {DRAWING_COLOR_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Color ${hex}`}
                onClick={() =>
                  setActiveStyle((s) => ({ ...s, color: hex, fillColor: hex }))
                }
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  background: hex,
                  border: activeStyle.color === hex ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.35)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>

          <select
            className="nc-select"
            value={activeStyle.strokeWidth}
            onChange={(e) =>
              setActiveStyle((s) => ({ ...s, strokeWidth: Number(e.target.value) }))
            }
            aria-label="Line thickness"
          >
            <option value={2}>Thin (2px)</option>
            <option value={4}>Medium (4px)</option>
            <option value={7}>Thick (7px)</option>
            <option value={10}>Heavy (10px)</option>
          </select>

          <select
            className="nc-select"
            value={drawingTargetLayerId}
            onChange={(e) => setDrawingTargetLayerId(e.target.value)}
            aria-label="Target drawing layer"
          >
            {layers.map((l) => (
              <option key={l.id} value={l.id}>
                Layer: {l.layerName}
              </option>
            ))}
          </select>

          <label style={{ display: 'flex', gap: '5px', alignItems: 'center', color: '#e5e5ea', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
            <input
              type="checkbox"
              checked={drawingVisibleToPlayers}
              onChange={(e) => setDrawingVisibleToPlayers(e.target.checked)}
            />
            Player Visible
          </label>
        </div>
      )}

      {/* Collapsible Layers Panel */}
      {showLayersPanel && activeMap?.processingStatus === 'READY' && (
        <div
          style={{
            padding: '12px 14px',
            background: 'rgba(10, 10, 18, 0.98)',
            borderBottom: '1px solid rgba(0, 240, 255, 0.35)',
            display: 'grid',
            gap: '10px',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            {layers.map((layer) => {
              const isHiddenLocally = Boolean(hiddenLayerIds[layer.id]);
              return (
                <div
                  key={layer.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 8px',
                    background: 'rgba(255,255,255,0.04)',
                    border: `1px solid ${isHiddenLocally ? 'rgba(255,255,255,0.15)' : 'rgba(0, 240, 255, 0.4)'}`,
                    fontSize: '11.5px',
                  }}
                >
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', color: isHiddenLocally ? '#888' : '#fff' }}>
                    <input
                      type="checkbox"
                      checked={!isHiddenLocally}
                      onChange={() =>
                        setHiddenLayerIds((prev) => ({
                          ...prev,
                          [layer.id]: !prev[layer.id],
                        }))
                      }
                    />
                    {layer.layerName}
                  </label>
                  {isGm && (
                    <button
                      type="button"
                      className="nc-btn"
                      style={{ padding: '2px 6px', fontSize: '10px' }}
                      onClick={() => void handleToggleLayerPlayerVisibility(layer)}
                      title="Toggle whether players can see this layer"
                    >
                      {layer.isVisibleToPlayers ? 'PLAYERS: ON' : 'GM ONLY'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {isGm && (
            <form onSubmit={(e) => void handleCreateCustomLayer(e)} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                className="nc-input"
                value={newLayerName}
                onChange={(e) => setNewLayerName(e.target.value)}
                placeholder="New custom layer name..."
              />
              <label style={{ display: 'flex', gap: '5px', alignItems: 'center', color: '#ccc', fontSize: '11px' }}>
                <input
                  type="checkbox"
                  checked={newLayerPlayerVisible}
                  onChange={(e) => setNewLayerPlayerVisible(e.target.checked)}
                />
                Visible to Players
              </label>
              <button type="submit" className="nc-btn nc-btn--cyan" disabled={!newLayerName.trim()}>
                + ADD LAYER
              </button>
            </form>
          )}
        </div>
      )}

      {/* Main Viewport Stage OR Processing / Ready Gate */}
      <div className="nc-map-stage">
        {isLoadingMaps ? (
          <div style={{ flex: 1, padding: '48px', textAlign: 'center', color: '#00f0ff', fontFamily: 'var(--font-mono)' }}>
            INITIALIZING CAMPAIGN CARTOGRAPHY...
          </div>
        ) : !activeMap ? (
          <div style={{ flex: 1, padding: '48px', textAlign: 'center', color: '#ffd166', fontFamily: 'var(--font-mono)' }}>
            No READY maps are available in this campaign yet.
          </div>
        ) : activeMap.processingStatus !== 'READY' ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '32px',
              background: '#05050a',
            }}
          >
            <div
              style={{
                maxWidth: '540px',
                width: '100%',
                border: `1.5px solid ${activeMap.processingStatus === 'FAILED' ? '#ff335e' : '#00f0ff'}`,
                background: 'rgba(10, 10, 18, 0.96)',
                padding: '24px',
                display: 'grid',
                gap: '12px',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <div style={{ fontSize: '11px', color: activeMap.processingStatus === 'FAILED' ? '#ff6685' : '#00f0ff' }}>
                MAP PROCESSING STATUS // {activeMap.processingStatus}
              </div>
              <h3 style={{ margin: 0, color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '20px' }}>
                {activeMap.mapName}
              </h3>

              {activeMap.processingStatus === 'FAILED' ? (
                <>
                  <div style={{ color: '#ff8ea2', fontSize: '12.5px', lineHeight: 1.5 }}>
                    {activeMap.processingError || 'Map tile generation failed.'}
                  </div>
                  {isGm && activeMap.mapType === 'custom' && (
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button type="button" className="nc-btn nc-btn--active" onClick={() => void handleRetryProcessing()}>
                        RETRY PROCESSING
                      </button>
                      <button
                        type="button"
                        className="nc-btn"
                        onClick={() => {
                          setReplacingMap(activeMap);
                          setIsUploadModalOpen(true);
                        }}
                      >
                        UPLOAD DIFFERENT IMAGE
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p style={{ margin: 0, color: '#c4c4d0', fontSize: '12.5px', lineHeight: 1.5 }}>
                    {activeMap.mapType === 'default'
                      ? 'Night City 2045 Atlas tiles have not been published yet. Run `backend/database/campaign_maps_migration.sql` and execute `pnpm run seed:night-city-map` once to publish the shared tile pyramid.'
                      : 'The image pyramid is currently being cut into Deep Zoom WebP tiles and verified. Opening and editing remain locked until processing finishes.'}
                  </p>
                  <div style={{ height: '10px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.max(6, activeMap.processingProgress)}%`,
                        height: '100%',
                        background: '#00f0ff',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#00f0ff' }}>
                    <span>PROGRESS: {activeMap.processingProgress}%</span>
                    {isGm && activeMap.mapType === 'custom' && activeMap.processingStatus === 'PENDING' && (
                      <button type="button" className="nc-btn nc-btn--cyan" onClick={() => void handleRetryProcessing()}>
                        START WORKER
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
              <OpenSeadragonMapCanvas
                ref={canvasRef}
                map={activeMap}
                tileBaseUrl={tileBaseUrl}
                pois={visiblePois}
                drawings={visibleDrawings}
                selectedPoiId={selectedPoiId}
                selectedDrawingId={selectedDrawingId}
                isGmEditMode={isGm && isGmEditMode}
                isPlacingPoi={isGm && isPlacingPoi}
                activeTool={activeTool}
                activeStyle={activeStyle}
                onSelectPoi={(poi) => {
                  setSelectedPoiId(poi.id);
                  setSelectedDrawingId(null);
                }}
                onSelectDrawing={(d) => {
                  setSelectedDrawingId(d.id);
                  setSelectedPoiId(null);
                }}
                onPlacePoiAt={handlePlacePoiAt}
                onCreateDrawing={(type, data) => void handleCreateDrawing(type, data)}
                onEraseDrawing={(d) => void handleEraseDrawing(d)}
                onCursorMove={setCursorCoords}
                onZoomChange={setCurrentZoom}
              />

              {/* District Fast Jump for Night City 2045 Atlas */}
              {activeMap.defaultMapId && showDistrictJump && (
                <div className="nc-map-jump">
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: 'var(--red-neon)', fontWeight: 800, letterSpacing: '1px' }}>
                    {activeEdition === 'cyberpunk_edgerunners_2070s' ? 'SECTOR JUMP // 2077' : 'SECTOR JUMP // 2045'}
                  </span>
                  {(activeEdition === 'cyberpunk_edgerunners_2070s' ? NIGHT_CITY_2077_DISTRICTS : NIGHT_CITY_2045_DISTRICTS).map((zone) => (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        onClickSFX?.();
                        canvasRef.current?.flyToNormalized(zone.x, zone.y, zone.zoomLevel);
                      }}
                      onMouseEnter={onHover}
                      style={{
                        background: 'rgba(255, 0, 60, 0.08)',
                        border: '1px solid rgba(255, 0, 60, 0.28)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10.5px',
                        textAlign: 'left',
                        padding: '4px 7px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '6px',
                      }}
                    >
                      <span>{zone.name}</span>
                      <span style={{ color: zone.threat === 'EXTREME' ? '#ff335e' : '#00f0ff', fontWeight: 700 }}>
                        {zone.threat}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Bottom Telemetry HUD */}
              <div className="nc-map-hud">
                <span>
                  X: <strong style={{ color: '#ffffff' }}>{cursorCoords ? cursorCoords.x.toFixed(4) : '0.0000'}</strong>
                </span>
                <span>
                  Y: <strong style={{ color: '#ffffff' }}>{cursorCoords ? cursorCoords.y.toFixed(4) : '0.0000'}</strong>
                </span>
                <span>
                  ZOOM: <strong style={{ color: 'var(--red-neon)' }}>{currentZoom.toFixed(2)}x</strong>
                </span>
                <span>
                  RES: <strong style={{ color: '#00f0ff' }}>{activeMap.imageWidth}×{activeMap.imageHeight}</strong>
                </span>
                <span>
                  POIS: <strong style={{ color: '#ffffff' }}>{visiblePois.length}</strong>
                </span>
                {isLoadingWorkspace && <span style={{ color: '#00f0ff' }}>SYNCING...</span>}
              </div>
            </div>

            {/* Selected POI Information Panel */}
            {selectedPoi && (
              <aside className="nc-map-drawer" aria-label="POI Details">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <span
                      style={{
                        display: 'inline-block',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10px',
                        padding: '2px 6px',
                        color: POI_CATEGORY_META[selectedPoi.category].color,
                        background: POI_CATEGORY_META[selectedPoi.category].badgeBg,
                        border: `1px solid ${POI_CATEGORY_META[selectedPoi.category].color}`,
                        marginBottom: '4px',
                      }}
                    >
                      {POI_CATEGORY_META[selectedPoi.category].label.toUpperCase()}
                      {!selectedPoi.isVisibleToPlayers ? ' // HIDDEN' : ''}
                    </span>
                    <h3 style={{ margin: 0, color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '18px' }}>
                      {selectedPoi.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    className="nc-btn"
                    onClick={() => setSelectedPoiId(null)}
                    style={{ padding: '3px 8px' }}
                  >
                    ✕
                  </button>
                </div>

                {selectedPoi.imageUrl && (
                  <img
                    src={selectedPoi.imageUrl}
                    alt={selectedPoi.name}
                    style={{ width: '100%', maxHeight: '190px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.2)' }}
                  />
                )}

                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#c8c8d4', display: 'grid', gap: '4px' }}>
                  {selectedPoi.additionalData.district && (
                    <div>
                      <strong>District:</strong> {selectedPoi.additionalData.district}
                    </div>
                  )}
                  {selectedPoi.additionalData.subCategory && (
                    <div>
                      <strong>Type:</strong> {selectedPoi.additionalData.subCategory}
                    </div>
                  )}
                  {selectedPoi.additionalData.threatLevel && (
                    <div>
                      <strong>Threat:</strong> {selectedPoi.additionalData.threatLevel}
                    </div>
                  )}
                </div>

                {selectedPoi.description && (
                  <p style={{ margin: 0, fontSize: '13px', color: '#e5e5ea', lineHeight: 1.5 }}>
                    {selectedPoi.description}
                  </p>
                )}

                {/* Gig Details & Crew Sign-up */}
                {selectedPoi.category === 'gig' && (() => {
                  const poiParticipants = gigParticipants.filter((p) => p.poiId === selectedPoi.id);
                  const maxPlayers = selectedPoi.additionalData.maxPlayers ?? null;
                  const missionStatus = selectedPoi.additionalData.missionStatus || 'available';
                  const isEnded = missionStatus === 'completed' || missionStatus === 'failed';
                  const myParticipation = poiParticipants.find((p) => p.userId === user?.id) ?? null;
                  const isFull =
                    maxPlayers !== null && maxPlayers > 0 && poiParticipants.length >= maxPlayers;

                  return (
                    <div style={{ border: '1px solid rgba(255,183,0,0.4)', padding: '10px', fontFamily: 'var(--font-mono)', fontSize: '12px', display: 'grid', gap: '8px', background: 'rgba(255,183,0,0.05)' }}>
                      <div style={{ color: '#ffb700', fontWeight: 700 }}>
                        MISSION // {selectedPoi.additionalData.missionTitle || selectedPoi.name}
                      </div>
                      {selectedPoi.additionalData.missionStatus && (
                        <div>
                          Status:{' '}
                          <strong style={{ color: GIG_STATUS_META[selectedPoi.additionalData.missionStatus]?.color || '#fff' }}>
                            {GIG_STATUS_META[selectedPoi.additionalData.missionStatus]?.label || selectedPoi.additionalData.missionStatus}
                          </strong>
                        </div>
                      )}
                      {selectedPoi.additionalData.fixerName && (
                        <div>Fixer: {selectedPoi.additionalData.fixerName}</div>
                      )}
                      {selectedPoi.additionalData.difficulty && (
                        <div>Difficulty: {selectedPoi.additionalData.difficulty}</div>
                      )}
                      {selectedPoi.additionalData.rewardEb !== undefined && selectedPoi.additionalData.rewardEb !== null && (
                        <div>Reward: {Number(selectedPoi.additionalData.rewardEb).toLocaleString()} eb</div>
                      )}
                      {selectedPoi.additionalData.associatedNpcs && (
                        <div>NPCs: {selectedPoi.additionalData.associatedNpcs}</div>
                      )}

                      <div style={{ borderTop: '1px solid rgba(255, 183, 0, 0.25)', paddingTop: '8px', display: 'grid', gap: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#00f0ff' }}>
                          <span>CREW ROSTER</span>
                          <strong>
                            {poiParticipants.length}
                            {maxPlayers ? ` / ${maxPlayers}` : ' JOINED'}
                          </strong>
                        </div>

                        {poiParticipants.length === 0 ? (
                          <div style={{ fontSize: '11px', color: '#8f8fa0' }}>
                            No edgerunners have joined this Gig yet.
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                            {poiParticipants.map((p) => {
                              const initialLetter = (p.handle || p.characterName || '?')
                                .trim()
                                .charAt(0)
                                .toUpperCase();
                              return (
                                <div
                                  key={p.id}
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px',
                                    width: '68px',
                                    position: 'relative',
                                  }}
                                  title={`${p.playerName} // ${p.characterName}${
                                    missionStatus === 'completed'
                                      ? ` (+${p.payoutAwardedEb} eb, +${p.ipAwarded} IP)`
                                      : ''
                                  }`}
                                >
                                  {isGm && !isEnded && (
                                    <button
                                      type="button"
                                      disabled={isGigBusy}
                                      onClick={() => {
                                        if (!activeCampaign?.id) return;
                                        void (async () => {
                                          setIsGigBusy(true);
                                          const r = await leaveCampaignMapGig(
                                            activeCampaign.id,
                                            selectedPoi.id,
                                            p.characterId
                                          );
                                          setIsGigBusy(false);
                                          if (!r.success) setError(r.error || 'Could not remove participant.');
                                          else await loadWorkspace();
                                        })();
                                      }}
                                      title={`Remove ${p.handle || p.characterName}`}
                                      style={{
                                        position: 'absolute',
                                        top: '-4px',
                                        right: '4px',
                                        width: '16px',
                                        height: '16px',
                                        borderRadius: '50%',
                                        background: '#16070d',
                                        border: '1px solid #ff335e',
                                        color: '#ff8ea2',
                                        fontSize: '10px',
                                        lineHeight: '14px',
                                        padding: 0,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ×
                                    </button>
                                  )}
                                  {p.portraitUrl ? (
                                    <img
                                      src={p.portraitUrl}
                                      alt={p.handle || p.characterName}
                                      style={{
                                        width: '48px',
                                        height: '48px',
                                        objectFit: 'cover',
                                        borderRadius: '6px',
                                        border: '1.5px solid #00f0ff',
                                      }}
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        width: '48px',
                                        height: '48px',
                                        borderRadius: '6px',
                                        border: '1.5px solid #00f0ff',
                                        background: 'rgba(0, 240, 255, 0.14)',
                                        color: '#00f0ff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 800,
                                        fontSize: '18px',
                                      }}
                                    >
                                      {initialLetter}
                                    </div>
                                  )}
                                  <span
                                    style={{
                                      fontSize: '10.5px',
                                      color: '#ffffff',
                                      textAlign: 'center',
                                      width: '100%',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {p.handle || p.characterName}
                                  </span>
                                  {missionStatus === 'completed' && (
                                    <span style={{ fontSize: '9px', color: '#00ff88', textAlign: 'center' }}>
                                      +{p.payoutAwardedEb}eb / +{p.ipAwarded}IP
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {!isEnded && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '4px' }}>
                            {myParticipation ? (
                              <button
                                type="button"
                                className="nc-btn"
                                disabled={isGigBusy}
                                onClick={() => {
                                  if (!activeCampaign?.id) return;
                                  void (async () => {
                                    setIsGigBusy(true);
                                    setError(null);
                                    const res = await leaveCampaignMapGig(activeCampaign.id, selectedPoi.id);
                                    setIsGigBusy(false);
                                    if (!res.success) setError(res.error || 'Unable to leave mission.');
                                    else {
                                      setFeedback(`Left "${selectedPoi.name}".`);
                                      await loadWorkspace();
                                    }
                                  })();
                                }}
                              >
                                {isGigBusy ? 'UPDATING...' : 'LEAVE MISSION'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="nc-btn nc-btn--cyan"
                                disabled={isGigBusy || isFull || !activeCharacter}
                                title={
                                  !activeCharacter
                                    ? 'Select an active character first'
                                    : isFull
                                      ? 'This Gig has reached its max player limit'
                                      : `Join mission as ${activeCharacter.characterName}`
                                }
                                onClick={() => {
                                  if (!activeCampaign?.id) return;
                                  void (async () => {
                                    setIsGigBusy(true);
                                    setError(null);
                                    const res = await joinCampaignMapGig(activeCampaign.id, selectedPoi.id);
                                    setIsGigBusy(false);
                                    if (!res.success) setError(res.error || 'Unable to join mission.');
                                    else {
                                      setFeedback(
                                        `Joined "${selectedPoi.name}" as ${res.characterName || activeCharacter?.characterName || 'Active Character'}.`
                                      );
                                      await loadWorkspace();
                                    }
                                  })();
                                }}
                              >
                                {isGigBusy
                                  ? 'JOINING...'
                                  : isFull
                                    ? 'MISSION FULL'
                                    : !activeCharacter
                                      ? 'SELECT ACTIVE CHARACTER TO JOIN'
                                      : 'JOIN MISSION'}
                              </button>
                            )}

                            {isGm && (
                              <button
                                type="button"
                                className="nc-btn"
                                disabled={isGigBusy}
                                style={{
                                  background: 'rgba(0, 255, 136, 0.16)',
                                  borderColor: '#00ff88',
                                  color: '#00ff88',
                                }}
                                onClick={() => setCompletingGigPoi(selectedPoi)}
                              >
                                ✓ COMPLETE
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Faction Location Details */}
                {selectedPoi.category === 'faction_location' && (
                  <div style={{ border: '1px solid rgba(255,0,60,0.4)', padding: '10px', fontFamily: 'var(--font-mono)', fontSize: '12px', display: 'grid', gap: '5px', background: 'rgba(255,0,60,0.05)' }}>
                    <div style={{ color: '#ff6685', fontWeight: 700 }}>
                      FACTION // {linkedFaction?.name || selectedPoi.additionalData.factionName || 'Unassigned'}
                    </div>
                    {linkedFaction?.overview && (
                      <div style={{ color: '#d5d5df', fontSize: '11.5px', lineHeight: 1.4 }}>
                        {linkedFaction.overview.slice(0, 200)}
                        {linkedFaction.overview.length > 200 ? '...' : ''}
                      </div>
                    )}
                    {selectedPoi.additionalData.locationDetails && (
                      <div>Intel: {selectedPoi.additionalData.locationDetails}</div>
                    )}
                  </div>
                )}

                {/* Secret Location Details */}
                {selectedPoi.category === 'secret_location' && selectedPoi.additionalData.locationDetails && (
                  <div style={{ border: '1px solid rgba(199,125,255,0.4)', padding: '10px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#e3baff' }}>
                    {selectedPoi.additionalData.locationDetails}
                  </div>
                )}

                {/* GM-Only Controls & Secret Notes */}
                {isGm && (
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: '10px', display: 'grid', gap: '8px', fontFamily: 'var(--font-mono)' }}>
                    {selectedPoi.gmNotes && (
                      <div style={{ background: 'rgba(199,125,255,0.1)', border: '1px solid rgba(199,125,255,0.45)', padding: '8px', fontSize: '11.5px', color: '#e9c8ff' }}>
                        <strong>GM NOTES:</strong> {selectedPoi.gmNotes}
                      </div>
                    )}
                    <div style={{ fontSize: '10.5px', color: '#8f8fa0' }}>
                      Normalized Coords: ({selectedPoi.xCoordinate.toFixed(4)}, {selectedPoi.yCoordinate.toFixed(4)})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <button
                        type="button"
                        className="nc-btn nc-btn--cyan"
                        onClick={() => void handleTogglePoiVisibility(selectedPoi)}
                      >
                        {selectedPoi.isVisibleToPlayers ? 'HIDE FROM PLAYERS' : 'REVEAL TO PLAYERS'}
                      </button>
                      <button
                        type="button"
                        className="nc-btn"
                        onClick={() => {
                          setEditingPoi(selectedPoi);
                          setIsPoiModalOpen(true);
                        }}
                      >
                        EDIT POI
                      </button>
                      <button
                        type="button"
                        className="nc-btn"
                        onClick={() => void handleDeletePoi(selectedPoi)}
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                )}
              </aside>
            )}

            {/* Selected Drawing Inspector (GM Only) */}
            {isGm && !selectedPoi && selectedDrawing && (
              <aside className="nc-map-drawer" aria-label="Drawing Inspector">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, color: '#00f0ff', fontFamily: 'var(--font-display)', fontSize: '16px' }}>
                    DRAWING // {selectedDrawing.drawingType.toUpperCase()}
                  </h3>
                  <button type="button" className="nc-btn" onClick={() => setSelectedDrawingId(null)}>
                    ✕
                  </button>
                </div>

                <label style={{ display: 'grid', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ff6685' }}>
                  DESCRIPTION
                  <textarea
                    className="nc-input"
                    style={{ minHeight: '64px' }}
                    defaultValue={selectedDrawing.description}
                    onBlur={(e) => {
                      if (e.target.value !== selectedDrawing.description) {
                        void handleUpdateDrawing(selectedDrawing, { description: e.target.value });
                      }
                    }}
                  />
                </label>

                <label style={{ display: 'grid', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ff6685' }}>
                  LAYER
                  <select
                    className="nc-select"
                    value={selectedDrawing.layerId || ''}
                    onChange={(e) => {
                      const nextLayer = layers.find((l) => l.id === e.target.value);
                      void handleUpdateDrawing(selectedDrawing, {
                        layerId: nextLayer?.id ?? null,
                        layerName: nextLayer?.layerName ?? 'Drawings',
                      });
                    }}
                  >
                    {layers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.layerName}
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {DRAWING_COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        void handleUpdateDrawing(selectedDrawing, {
                          styleData: { ...selectedDrawing.styleData, color: hex, fillColor: hex },
                        })
                      }
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: hex,
                        border: selectedDrawing.styleData.color === hex ? '2px solid #ffffff' : '1px solid #555',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>

                <label style={{ display: 'flex', gap: '8px', alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#e5e5ea' }}>
                  <input
                    type="checkbox"
                    checked={selectedDrawing.isVisibleToPlayers}
                    onChange={(e) =>
                      void handleUpdateDrawing(selectedDrawing, {
                        isVisibleToPlayers: e.target.checked,
                      })
                    }
                  />
                  Visible to Players
                </label>

                <button
                  type="button"
                  className="nc-btn"
                  onClick={() => void handleEraseDrawing(selectedDrawing)}
                >
                  DELETE DRAWING
                </button>
              </aside>
            )}
          </>
        )}
      </div>

      {/* GM Modals */}
      {isGm && activeCampaign && (
        <MapUploadModal
          isOpen={isUploadModalOpen}
          replacingMap={replacingMap}
          uploadProgress={uploadProgress}
          isSubmitting={isUploadingMap}
          errorMessage={uploadModalError}
          onClose={() => {
            setIsUploadModalOpen(false);
            setReplacingMap(null);
          }}
          onSubmit={handleUploadSubmit}
        />
      )}

      {isGm && activeCampaign && activeMap && (
        <MapPoiEditorModal
          isOpen={isPoiModalOpen}
          campaignId={activeCampaign.id}
          mapId={activeMap.id}
          initialCoords={poiInitialCoords}
          editingPoi={editingPoi}
          layers={layers}
          factions={factions}
          isSubmitting={isSavingPoi}
          onClose={() => {
            setIsPoiModalOpen(false);
            setEditingPoi(null);
          }}
          onSave={handleSavePoi}
        />
      )}

      {isGm && activeCampaign && completingGigPoi && (
        <MapGigCompletionModal
          isOpen={Boolean(completingGigPoi)}
          poi={completingGigPoi}
          participants={gigParticipants.filter((p) => p.poiId === completingGigPoi.id)}
          isSubmitting={isGigBusy}
          onClose={() => setCompletingGigPoi(null)}
          onConfirmComplete={async (ipAwards) => {
            if (!activeCampaign?.id || !completingGigPoi) return;
            setIsGigBusy(true);
            setError(null);
            const res = await completeCampaignMapGig(
              activeCampaign.id,
              completingGigPoi.id,
              ipAwards
            );
            setIsGigBusy(false);
            if (!res.success) {
              setError(res.error || 'Failed completing Gig.');
              return;
            }
            const ebText = res.rewardEb ? ` (${res.rewardEb.toLocaleString()} eb per participant)` : '';
            setFeedback(
              `Completed Gig "${completingGigPoi.name}"${ebText} across ${res.participantCount ?? 0} participant(s).`
            );
            setCompletingGigPoi(null);
            await Promise.all([loadWorkspace(), refreshActiveCharacter()]);
          }}
        />
      )}
    </div>
  );
};
