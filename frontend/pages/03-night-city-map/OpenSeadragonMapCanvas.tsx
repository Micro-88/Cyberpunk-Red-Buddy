import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import OpenSeadragon from 'openseadragon';
import { getAssetUrl } from '../../utils/assets';
import {
  CampaignMapDrawingRecord,
  CampaignMapPoiRecord,
  CampaignMapRecord,
  MapDrawingData,
  MapDrawingStyle,
  MapDrawingTool,
  MapNormalizedPoint,
} from '../../types/map';
import { getPoiGlyph, POI_CATEGORY_META } from './mapConstants';

export interface OpenSeadragonMapCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  toggleFullscreen: () => void;
  flyToNormalized: (x: number, y: number, zoomFactor?: number) => void;
}

interface ImageOverlayRect {
  left: number;
  top: number;
  width: number;
  height: number;
  zoom: number;
}

interface PoiCluster {
  key: string;
  xPx: number;
  yPx: number;
  nx: number;
  ny: number;
  items: CampaignMapPoiRecord[];
}

interface OpenSeadragonMapCanvasProps {
  map: CampaignMapRecord;
  tileBaseUrl: string;
  pois: CampaignMapPoiRecord[];
  drawings: CampaignMapDrawingRecord[];
  selectedPoiId: string | null;
  selectedDrawingId: string | null;
  isGmEditMode: boolean;
  isPlacingPoi: boolean;
  activeTool: MapDrawingTool;
  activeStyle: MapDrawingStyle;
  onSelectPoi: (poi: CampaignMapPoiRecord) => void;
  onSelectDrawing: (drawing: CampaignMapDrawingRecord) => void;
  onPlacePoiAt: (x: number, y: number) => void;
  onCreateDrawing: (type: Exclude<MapDrawingTool, 'pan' | 'eraser'>, data: MapDrawingData) => void;
  onEraseDrawing: (drawing: CampaignMapDrawingRecord) => void;
  onCursorMove?: (coords: { x: number; y: number } | null) => void;
  onZoomChange?: (zoom: number) => void;
}

function clamp01(val: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(val) ? val : 0));
}

export const OpenSeadragonMapCanvas = forwardRef<
  OpenSeadragonMapCanvasHandle,
  OpenSeadragonMapCanvasProps
>(
  (
    {
      map,
      tileBaseUrl,
      pois,
      drawings,
      selectedPoiId,
      selectedDrawingId,
      isGmEditMode,
      isPlacingPoi,
      activeTool,
      activeStyle,
      onSelectPoi,
      onSelectDrawing,
      onPlacePoiAt,
      onCreateDrawing,
      onEraseDrawing,
      onCursorMove,
      onZoomChange,
    },
    ref
  ) => {
    const outerWrapperRef = useRef<HTMLDivElement>(null);
    const osdContainerRef = useRef<HTMLDivElement>(null);
    const viewerRef = useRef<OpenSeadragon.Viewer | null>(null);

    const [overlayRect, setOverlayRect] = useState<ImageOverlayRect>({
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      zoom: 1,
    });
    const [tileLoadError, setTileLoadError] = useState<string | null>(null);

    // Interactive drawing scratch state
    const [polyPoints, setPolyPoints] = useState<MapNormalizedPoint[]>([]);
    const [hoverPoint, setHoverPoint] = useState<MapNormalizedPoint | null>(null);
    const [dragStart, setDragStart] = useState<MapNormalizedPoint | null>(null);
    const [dragCurrent, setDragCurrent] = useState<MapNormalizedPoint | null>(null);
    const [pendingTextAnchor, setPendingTextAnchor] = useState<MapNormalizedPoint | null>(null);
    const [pendingTextValue, setPendingTextValue] = useState('');

    // Clear active draft when switching map, tool, or leaving edit mode
    useEffect(() => {
      setPolyPoints([]);
      setDragStart(null);
      setDragCurrent(null);
      setPendingTextAnchor(null);
      setPendingTextValue('');
    }, [map.id, activeTool, isGmEditMode, isPlacingPoi]);

    const syncOverlayFromViewer = useCallback(() => {
      const viewer = viewerRef.current;
      if (!viewer || !viewer.viewport || map.imageWidth <= 0 || map.imageHeight <= 0) return;
      const aspectRatio = map.imageHeight / map.imageWidth;
      const topLeft = viewer.viewport.viewportToViewerElementCoordinates(
        new OpenSeadragon.Point(0, 0)
      );
      const bottomRight = viewer.viewport.viewportToViewerElementCoordinates(
        new OpenSeadragon.Point(1, aspectRatio)
      );
      const zoom = viewer.viewport.getZoom(true);
      setOverlayRect({
        left: topLeft.x,
        top: topLeft.y,
        width: Math.max(0, bottomRight.x - topLeft.x),
        height: Math.max(0, bottomRight.y - topLeft.y),
        zoom,
      });
      onZoomChange?.(Number(zoom.toFixed(2)));
    }, [map.imageHeight, map.imageWidth, onZoomChange]);

    // Initialize OpenSeadragon Deep Zoom Viewer
    useEffect(() => {
      const el = osdContainerRef.current;
      if (!el || !tileBaseUrl || map.imageWidth <= 0 || map.imageHeight <= 0) return;

      const isLocalImageSource = tileBaseUrl.startsWith('local:');
      const resolvedLocalUrl = isLocalImageSource
        ? getAssetUrl(tileBaseUrl.slice('local:'.length))
        : '';

      setTileLoadError(null);
      const viewer = OpenSeadragon({
        element: el,
        prefixUrl: '',
        showNavigationControl: false,
        showFullPageControl: false,
        showHomeControl: false,
        showZoomControl: false,
        constrainDuringPan: true,
        visibilityRatio: 0.45,
        minZoomImageRatio: 0.75,
        maxZoomPixelRatio: isLocalImageSource ? 4.0 : 2.5,
        animationTime: 0.5,
        springStiffness: 9.0,
        gestureSettingsMouse: {
          scrollToZoom: true,
          clickToZoom: false,
          dblClickToZoom: false,
          dragToPan: true,
        },
        gestureSettingsTouch: {
          pinchToZoom: true,
          flickEnabled: true,
          dragToPan: true,
        },
        tileSources: (isLocalImageSource
          ? {
              type: 'image',
              url: resolvedLocalUrl,
              buildPyramid: false,
            }
          : {
              Image: {
                xmlns: 'http://schemas.microsoft.com/deepzoom/2008',
                Url: `${tileBaseUrl.replace(/\/+$/, '')}/`,
                Format: map.tileFormat || 'webp',
                Overlap: 0,
                TileSize: map.tileSize || 512,
                Size: {
                  Width: String(map.imageWidth),
                  Height: String(map.imageHeight),
                },
              },
            }) as unknown as OpenSeadragon.Options['tileSources'],
      });

      viewerRef.current = viewer;

      const handleUpdate = () => syncOverlayFromViewer();
      viewer.addHandler('open', handleUpdate);
      viewer.addHandler('animation', handleUpdate);
      viewer.addHandler('animation-finish', handleUpdate);
      viewer.addHandler('resize', handleUpdate);
      viewer.addHandler('update-viewport', handleUpdate);
      viewer.addHandler('tile-load-failed', () => {
        setTileLoadError(
          'One or more map tiles failed to load. Check Supabase Storage `map-tiles` availability.'
        );
      });

      return () => {
        viewer.destroy();
        viewerRef.current = null;
      };
    }, [
      map.id,
      map.imageWidth,
      map.imageHeight,
      map.tileSize,
      map.tileFormat,
      tileBaseUrl,
      syncOverlayFromViewer,
    ]);

    const isInteractiveOverlayActive =
      isPlacingPoi || (isGmEditMode && activeTool !== 'pan' && activeTool !== 'eraser');

    // Disable OpenSeadragon pan/drag temporarily while GM draws shapes or places a POI
    useEffect(() => {
      const viewer = viewerRef.current;
      if (!viewer) return;
      viewer.setMouseNavEnabled(!isInteractiveOverlayActive);
    }, [isInteractiveOverlayActive]);

    useImperativeHandle(
      ref,
      () => ({
        zoomIn: () => {
          const viewer = viewerRef.current;
          if (!viewer) return;
          viewer.viewport.zoomBy(1.45);
          viewer.viewport.applyConstraints();
        },
        zoomOut: () => {
          const viewer = viewerRef.current;
          if (!viewer) return;
          viewer.viewport.zoomBy(1 / 1.45);
          viewer.viewport.applyConstraints();
        },
        resetView: () => {
          const viewer = viewerRef.current;
          if (!viewer) return;
          viewer.viewport.goHome(false);
        },
        toggleFullscreen: () => {
          const wrapper = outerWrapperRef.current;
          if (!wrapper) return;
          if (document.fullscreenElement) {
            void document.exitFullscreen();
          } else {
            void wrapper.requestFullscreen();
          }
        },
        flyToNormalized: (x: number, y: number, zoomFactor = 2.4) => {
          const viewer = viewerRef.current;
          if (!viewer || map.imageWidth <= 0 || map.imageHeight <= 0) return;
          const aspect = map.imageHeight / map.imageWidth;
          viewer.viewport.panTo(new OpenSeadragon.Point(clamp01(x), clamp01(y) * aspect), false);
          viewer.viewport.zoomTo(zoomFactor, undefined, false);
        },
      }),
      [map.imageHeight, map.imageWidth]
    );

    const clientToNormalized = useCallback(
      (clientX: number, clientY: number): MapNormalizedPoint | null => {
        const wrapper = osdContainerRef.current;
        if (!wrapper || overlayRect.width <= 0 || overlayRect.height <= 0) return null;
        const bounds = wrapper.getBoundingClientRect();
        const relX = (clientX - bounds.left - overlayRect.left) / overlayRect.width;
        const relY = (clientY - bounds.top - overlayRect.top) / overlayRect.height;
        return { x: clamp01(relX), y: clamp01(relY) };
      },
      [overlayRect]
    );

    const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      const pt = clientToNormalized(e.clientX, e.clientY);
      if (!pt) return;

      if (isPlacingPoi) {
        onPlacePoiAt(pt.x, pt.y);
        return;
      }

      if (!isGmEditMode) return;

      if (activeTool === 'point') {
        onCreateDrawing('point', { x: pt.x, y: pt.y, radius: 10 });
      } else if (activeTool === 'text') {
        setPendingTextAnchor(pt);
        setPendingTextValue('');
      } else if (activeTool === 'circle' || activeTool === 'rectangle') {
        setDragStart(pt);
        setDragCurrent(pt);
      } else if (activeTool === 'line' || activeTool === 'polygon') {
        setPolyPoints((prev) => [...prev, pt]);
      }
    };

    const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const pt = clientToNormalized(e.clientX, e.clientY);
      onCursorMove?.(pt);
      setHoverPoint(pt);
      if (pt && dragStart && (activeTool === 'circle' || activeTool === 'rectangle')) {
        setDragCurrent(pt);
      }
    };

    const handleOverlayPointerUp = () => {
      if (!dragStart || !dragCurrent) return;
      if (activeTool === 'rectangle') {
        const x = Math.min(dragStart.x, dragCurrent.x);
        const y = Math.min(dragStart.y, dragCurrent.y);
        const width = Math.abs(dragCurrent.x - dragStart.x);
        const height = Math.abs(dragCurrent.y - dragStart.y);
        if (width >= 0.004 && height >= 0.004) {
          onCreateDrawing('rectangle', { x, y, width, height });
        }
      } else if (activeTool === 'circle') {
        const aspect = map.imageHeight / Math.max(1, map.imageWidth);
        const dx = dragCurrent.x - dragStart.x;
        const dy = (dragCurrent.y - dragStart.y) * aspect;
        const r = Math.hypot(dx, dy);
        if (r >= 0.004) {
          onCreateDrawing('circle', { x: dragStart.x, y: dragStart.y, radius: r });
        }
      }
      setDragStart(null);
      setDragCurrent(null);
    };

    const finishPolyShape = useCallback(() => {
      if (activeTool === 'line' && polyPoints.length >= 2) {
        onCreateDrawing('line', { points: polyPoints });
      } else if (activeTool === 'polygon' && polyPoints.length >= 3) {
        onCreateDrawing('polygon', { points: polyPoints });
      }
      setPolyPoints([]);
    }, [activeTool, onCreateDrawing, polyPoints]);

    const handleOverlayDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (activeTool === 'line' || activeTool === 'polygon') {
        e.preventDefault();
        e.stopPropagation();
        finishPolyShape();
      }
    };

    // Simple proximity clustering for POIs so crowded districts stay responsive & legible
    const poiClusters = useMemo<PoiCluster[]>(() => {
      if (overlayRect.width <= 0 || overlayRect.height <= 0 || pois.length === 0) return [];
      const thresholdPx = overlayRect.zoom >= 2.6 ? 0 : 34;
      const clusters: PoiCluster[] = [];

      for (const poi of pois) {
        const xPx = overlayRect.left + poi.xCoordinate * overlayRect.width;
        const yPx = overlayRect.top + poi.yCoordinate * overlayRect.height;

        if (thresholdPx === 0 || poi.id === selectedPoiId) {
          clusters.push({
            key: poi.id,
            xPx,
            yPx,
            nx: poi.xCoordinate,
            ny: poi.yCoordinate,
            items: [poi],
          });
          continue;
        }

        const existing = clusters.find(
          (c) =>
            !c.items.some((it) => it.id === selectedPoiId) &&
            Math.hypot(c.xPx - xPx, c.yPx - yPx) <= thresholdPx
        );
        if (existing) {
          existing.items.push(poi);
          const n = existing.items.length;
          existing.nx = (existing.nx * (n - 1) + poi.xCoordinate) / n;
          existing.ny = (existing.ny * (n - 1) + poi.yCoordinate) / n;
          existing.xPx = overlayRect.left + existing.nx * overlayRect.width;
          existing.yPx = overlayRect.top + existing.ny * overlayRect.height;
        } else {
          clusters.push({
            key: poi.id,
            xPx,
            yPx,
            nx: poi.xCoordinate,
            ny: poi.yCoordinate,
            items: [poi],
          });
        }
      }

      return clusters;
    }, [overlayRect, pois, selectedPoiId]);

    const imgW = Math.max(1, map.imageWidth);
    const imgH = Math.max(1, map.imageHeight);
    // Keep stroke thickness visually balanced in SVG image space
    const strokeScale = Math.max(1, imgW / 1800);

    return (
      <div
        ref={outerWrapperRef}
        className="nc-map-viewport"
        style={{
          cursor: isPlacingPoi
            ? 'crosshair'
            : isGmEditMode && activeTool !== 'pan'
              ? activeTool === 'eraser'
                ? 'not-allowed'
                : 'crosshair'
              : 'grab',
        }}
        onPointerMove={handleOverlayPointerMove}
        onPointerLeave={() => onCursorMove?.(null)}
      >
        <div
          ref={osdContainerRef}
          style={{ width: '100%', height: '100%', background: '#040407' }}
        />

        {/* SVG Drawing Layer calibrated 1:1 to Map Original Pixel Dimensions */}
        {overlayRect.width > 0 && overlayRect.height > 0 && (
          <svg
            viewBox={`0 0 ${imgW} ${imgH}`}
            style={{
              position: 'absolute',
              left: `${overlayRect.left}px`,
              top: `${overlayRect.top}px`,
              width: `${overlayRect.width}px`,
              height: `${overlayRect.height}px`,
              pointerEvents: isGmEditMode && (activeTool === 'eraser' || activeTool === 'pan') ? 'auto' : 'none',
              zIndex: 4,
              overflow: 'visible',
            }}
          >
            {drawings.map((d) => {
              const color = d.styleData.color || 'var(--red-neon)';
              const strokeW = (d.styleData.strokeWidth || 3) * strokeScale;
              const isSelected = d.id === selectedDrawingId;
              const commonStroke = isSelected ? '#ffffff' : color;
              const dashArray = d.styleData.dashed ? `${strokeW * 3} ${strokeW * 2}` : undefined;
              const canInteract = isGmEditMode && (activeTool === 'eraser' || activeTool === 'pan');

              const handleShapeClick = (evt: React.MouseEvent) => {
                if (!canInteract) return;
                evt.stopPropagation();
                if (activeTool === 'eraser') {
                  onEraseDrawing(d);
                } else {
                  onSelectDrawing(d);
                }
              };

              if (d.drawingType === 'point') {
                const cx = (d.drawingData.x ?? 0.5) * imgW;
                const cy = (d.drawingData.y ?? 0.5) * imgH;
                const r = ((d.drawingData.radius ?? 8) * strokeScale) * 1.4;
                return (
                  <g
                    key={d.id}
                    onClick={handleShapeClick}
                    style={{ cursor: canInteract ? 'pointer' : 'default', pointerEvents: canInteract ? 'all' : 'none' }}
                  >
                    <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity={0.8} stroke={commonStroke} strokeWidth={strokeW * 0.8} />
                  </g>
                );
              }

              if (d.drawingType === 'line' && Array.isArray(d.drawingData.points)) {
                const pts = d.drawingData.points.map((p) => `${p.x * imgW},${p.y * imgH}`).join(' ');
                return (
                  <polyline
                    key={d.id}
                    points={pts}
                    fill="none"
                    stroke={commonStroke}
                    strokeWidth={strokeW}
                    strokeDasharray={dashArray}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    onClick={handleShapeClick}
                    style={{ cursor: canInteract ? 'pointer' : 'default', pointerEvents: canInteract ? 'stroke' : 'none' }}
                  />
                );
              }

              if (d.drawingType === 'polygon' && Array.isArray(d.drawingData.points)) {
                const pts = d.drawingData.points.map((p) => `${p.x * imgW},${p.y * imgH}`).join(' ');
                return (
                  <polygon
                    key={d.id}
                    points={pts}
                    fill={d.styleData.fillColor || color}
                    fillOpacity={d.styleData.fillOpacity ?? 0.16}
                    stroke={commonStroke}
                    strokeWidth={strokeW}
                    strokeDasharray={dashArray}
                    strokeLinejoin="round"
                    onClick={handleShapeClick}
                    style={{ cursor: canInteract ? 'pointer' : 'default', pointerEvents: canInteract ? 'all' : 'none' }}
                  />
                );
              }

              if (d.drawingType === 'circle') {
                const cx = (d.drawingData.x ?? 0.5) * imgW;
                const cy = (d.drawingData.y ?? 0.5) * imgH;
                const r = (d.drawingData.radius ?? 0.03) * imgW;
                return (
                  <circle
                    key={d.id}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={d.styleData.fillColor || color}
                    fillOpacity={d.styleData.fillOpacity ?? 0.14}
                    stroke={commonStroke}
                    strokeWidth={strokeW}
                    strokeDasharray={dashArray}
                    onClick={handleShapeClick}
                    style={{ cursor: canInteract ? 'pointer' : 'default', pointerEvents: canInteract ? 'all' : 'none' }}
                  />
                );
              }

              if (d.drawingType === 'rectangle') {
                const rx = (d.drawingData.x ?? 0) * imgW;
                const ry = (d.drawingData.y ?? 0) * imgH;
                const rw = (d.drawingData.width ?? 0.05) * imgW;
                const rh = (d.drawingData.height ?? 0.05) * imgH;
                return (
                  <rect
                    key={d.id}
                    x={rx}
                    y={ry}
                    width={rw}
                    height={rh}
                    fill={d.styleData.fillColor || color}
                    fillOpacity={d.styleData.fillOpacity ?? 0.14}
                    stroke={commonStroke}
                    strokeWidth={strokeW}
                    strokeDasharray={dashArray}
                    onClick={handleShapeClick}
                    style={{ cursor: canInteract ? 'pointer' : 'default', pointerEvents: canInteract ? 'all' : 'none' }}
                  />
                );
              }

              if (d.drawingType === 'text') {
                const tx = (d.drawingData.x ?? 0.5) * imgW;
                const ty = (d.drawingData.y ?? 0.5) * imgH;
                const fontSize = (d.styleData.fontSize || 18) * strokeScale * 1.6;
                return (
                  <text
                    key={d.id}
                    x={tx}
                    y={ty}
                    fill={commonStroke}
                    stroke="#000000"
                    strokeWidth={fontSize * 0.14}
                    paintOrder="stroke"
                    fontSize={fontSize}
                    fontFamily="Orbitron, Share Tech Mono, monospace"
                    fontWeight="700"
                    onClick={handleShapeClick}
                    style={{ cursor: canInteract ? 'pointer' : 'default', pointerEvents: canInteract ? 'all' : 'none' }}
                  >
                    {d.drawingData.text || 'ANNOTATION'}
                  </text>
                );
              }

              return null;
            })}

            {/* Live Drawing Preview */}
            {dragStart && dragCurrent && activeTool === 'rectangle' && (
              <rect
                x={Math.min(dragStart.x, dragCurrent.x) * imgW}
                y={Math.min(dragStart.y, dragCurrent.y) * imgH}
                width={Math.abs(dragCurrent.x - dragStart.x) * imgW}
                height={Math.abs(dragCurrent.y - dragStart.y) * imgH}
                fill={activeStyle.color}
                fillOpacity={0.18}
                stroke={activeStyle.color}
                strokeWidth={(activeStyle.strokeWidth || 3) * strokeScale}
                strokeDasharray={`${6 * strokeScale} ${4 * strokeScale}`}
              />
            )}

            {dragStart && dragCurrent && activeTool === 'circle' && (() => {
              const aspect = imgH / imgW;
              const rNorm = Math.hypot(dragCurrent.x - dragStart.x, (dragCurrent.y - dragStart.y) * aspect);
              return (
                <circle
                  cx={dragStart.x * imgW}
                  cy={dragStart.y * imgH}
                  r={rNorm * imgW}
                  fill={activeStyle.color}
                  fillOpacity={0.18}
                  stroke={activeStyle.color}
                  strokeWidth={(activeStyle.strokeWidth || 3) * strokeScale}
                  strokeDasharray={`${6 * strokeScale} ${4 * strokeScale}`}
                />
              );
            })()}

            {(activeTool === 'line' || activeTool === 'polygon') && polyPoints.length > 0 && (
              <>
                <polyline
                  points={[...polyPoints, ...(hoverPoint ? [hoverPoint] : [])]
                    .map((p) => `${p.x * imgW},${p.y * imgH}`)
                    .join(' ')}
                  fill={activeTool === 'polygon' ? activeStyle.color : 'none'}
                  fillOpacity={activeTool === 'polygon' ? 0.16 : 0}
                  stroke={activeStyle.color}
                  strokeWidth={(activeStyle.strokeWidth || 3) * strokeScale}
                  strokeDasharray={`${6 * strokeScale} ${4 * strokeScale}`}
                />
                {polyPoints.map((pt, idx) => (
                  <circle
                    key={`vertex-${idx}`}
                    cx={pt.x * imgW}
                    cy={pt.y * imgH}
                    r={5 * strokeScale}
                    fill="#ffffff"
                    stroke={activeStyle.color}
                    strokeWidth={2 * strokeScale}
                  />
                ))}
              </>
            )}
          </svg>
        )}

        {/* Active Capture Layer when GM is Placing a POI or Drawing */}
        {isInteractiveOverlayActive && (
          <div
            onPointerDown={handleOverlayPointerDown}
            onPointerUp={handleOverlayPointerUp}
            onDoubleClick={handleOverlayDoubleClick}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 6,
              background: isPlacingPoi ? 'rgba(0, 240, 255, 0.04)' : 'transparent',
            }}
          />
        )}

        {/* Finish / Cancel Polyline Bar */}
        {isGmEditMode && (activeTool === 'line' || activeTool === 'polygon') && polyPoints.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: '14px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 20,
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
              background: 'rgba(8, 8, 14, 0.96)',
              border: '1px solid #00f0ff',
              padding: '6px 12px',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
            }}
          >
            <span style={{ color: '#00f0ff' }}>
              {activeTool.toUpperCase()} ({polyPoints.length} pts)
            </span>
            <button
              type="button"
              onClick={finishPolyShape}
              disabled={activeTool === 'line' ? polyPoints.length < 2 : polyPoints.length < 3}
              style={{
                background: '#00f0ff',
                color: '#040407',
                border: 'none',
                padding: '4px 10px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              FINISH
            </button>
            <button
              type="button"
              onClick={() => setPolyPoints([])}
              style={{
                background: 'transparent',
                color: '#ff8297',
                border: '1px solid var(--accent-highlight)',
                padding: '4px 10px',
                cursor: 'pointer',
              }}
            >
              CANCEL
            </button>
          </div>
        )}

        {/* Inline Text Annotation Prompt */}
        {pendingTextAnchor && (
          <div
            style={{
              position: 'absolute',
              top: '14px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 25,
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
              background: 'rgba(8, 8, 14, 0.98)',
              border: '1px solid var(--red-neon)',
              padding: '8px 12px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            <input
              type="text"
              autoFocus
              value={pendingTextValue}
              onChange={(e) => setPendingTextValue(e.target.value)}
              placeholder="Annotation label..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && pendingTextValue.trim()) {
                  onCreateDrawing('text', {
                    x: pendingTextAnchor.x,
                    y: pendingTextAnchor.y,
                    text: pendingTextValue.trim(),
                  });
                  setPendingTextAnchor(null);
                  setPendingTextValue('');
                } else if (e.key === 'Escape') {
                  setPendingTextAnchor(null);
                }
              }}
              style={{
                background: '#050509',
                border: '1px solid var(--red-tint-border-strong)',
                color: '#ffffff',
                padding: '5px 8px',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
              }}
            />
            <button
              type="button"
              disabled={!pendingTextValue.trim()}
              onClick={() => {
                if (!pendingTextValue.trim()) return;
                onCreateDrawing('text', {
                  x: pendingTextAnchor.x,
                  y: pendingTextAnchor.y,
                  text: pendingTextValue.trim(),
                });
                setPendingTextAnchor(null);
                setPendingTextValue('');
              }}
              style={{
                background: 'var(--red-neon)',
                color: '#ffffff',
                border: 'none',
                padding: '5px 10px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              PLACE
            </button>
            <button
              type="button"
              onClick={() => setPendingTextAnchor(null)}
              style={{
                background: 'transparent',
                color: '#ccc',
                border: '1px solid rgba(255,255,255,0.25)',
                padding: '5px 8px',
                cursor: 'pointer',
              }}
            >
              CANCEL
            </button>
          </div>
        )}

        {/* POI Markers & Clusters */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 8,
            overflow: 'hidden',
          }}
        >
          {poiClusters.map((cluster) => {
            if (cluster.items.length > 1) {
              return (
                <button
                  key={cluster.key}
                  type="button"
                  title={`${cluster.items.length} POIs nearby — click to zoom`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const viewer = viewerRef.current;
                    if (!viewer) return;
                    const aspect = map.imageHeight / Math.max(1, map.imageWidth);
                    viewer.viewport.panTo(
                      new OpenSeadragon.Point(cluster.nx, cluster.ny * aspect),
                      false
                    );
                    viewer.viewport.zoomTo(Math.max(overlayRect.zoom * 1.9, 3.0), undefined, false);
                  }}
                  style={{
                    position: 'absolute',
                    left: `${cluster.xPx}px`,
                    top: `${cluster.yPx}px`,
                    transform: 'translate(-50%, -50%)',
                    pointerEvents: 'auto',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'rgba(10, 12, 20, 0.94)',
                    border: '2px solid #00f0ff',
                    color: '#00f0ff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 0 12px rgba(0, 240, 255, 0.55)',
                  }}
                >
                  {cluster.items.length}
                </button>
              );
            }

            const poi = cluster.items[0];
            const meta = POI_CATEGORY_META[poi.category];
            const isSelected = poi.id === selectedPoiId;
            return (
              <button
                key={poi.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPoi(poi);
                }}
                title={`${poi.name} (${meta.label})`}
                style={{
                  position: 'absolute',
                  left: `${cluster.xPx}px`,
                  top: `${cluster.yPx}px`,
                  transform: `translate(-50%, -50%) scale(${isSelected ? 1.18 : 1})`,
                  pointerEvents: 'auto',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                }}
              >
                <span
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: 'rgba(8, 8, 14, 0.92)',
                    border: `2px solid ${isSelected ? '#ffffff' : meta.color}`,
                    boxShadow: `0 0 ${isSelected ? '16px' : '10px'} ${meta.color}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px',
                    opacity: poi.isVisibleToPlayers ? 1 : 0.72,
                  }}
                >
                  {getPoiGlyph(poi.icon)}
                </span>
                <span
                  style={{
                    background: 'rgba(5, 5, 10, 0.88)',
                    border: `1px solid ${meta.color}`,
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10px',
                    padding: '1px 6px',
                    whiteSpace: 'nowrap',
                    maxWidth: '140px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {!poi.isVisibleToPlayers ? '🔒 ' : ''}
                  {poi.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Zoom / View Controls Overlay (Top Right) */}
        <div
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            zIndex: 15,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          {[
            {
              label: '+',
              title: 'Zoom in',
              action: () => {
                viewerRef.current?.viewport.zoomBy(1.45);
                viewerRef.current?.viewport.applyConstraints();
              },
            },
            {
              label: '−',
              title: 'Zoom out',
              action: () => {
                viewerRef.current?.viewport.zoomBy(1 / 1.45);
                viewerRef.current?.viewport.applyConstraints();
              },
            },
            {
              label: '⌂',
              title: 'Reset to original map view',
              action: () => viewerRef.current?.viewport.goHome(false),
            },
            {
              label: '⛶',
              title: 'Toggle fullscreen',
              action: () => {
                const wrapper = outerWrapperRef.current;
                if (!wrapper) return;
                if (document.fullscreenElement) {
                  void document.exitFullscreen();
                } else {
                  void wrapper.requestFullscreen();
                }
              },
            },
          ].map((btn) => (
            <button
              key={btn.title}
              type="button"
              className="nc-map-zoom-btn"
              title={btn.title}
              aria-label={btn.title}
              onClick={btn.action}
              style={{
                width: '40px',
                height: '40px',
                background: 'rgba(8, 8, 14, 0.94)',
                border: '1px solid var(--red-border)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '18px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 0 10px var(--red-tint-md)',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {tileLoadError && (
          <div
            role="status"
            style={{
              position: 'absolute',
              top: '14px',
              left: '14px',
              zIndex: 18,
              background: 'rgba(20, 6, 10, 0.95)',
              border: '1px solid var(--accent-highlight)',
              color: '#ff90a4',
              padding: '8px 12px',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              maxWidth: '360px',
            }}
          >
            {tileLoadError}
          </div>
        )}
      </div>
    );
  }
);
OpenSeadragonMapCanvas.displayName = 'OpenSeadragonMapCanvas';
