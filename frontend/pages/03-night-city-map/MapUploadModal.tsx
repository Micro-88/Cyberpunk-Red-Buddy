import React, { useEffect, useState } from 'react';
import {
  MAX_CUSTOM_MAP_FILE_BYTES,
  validateMapImageFile,
} from '../../../backend/campaigns/campaignMapService';
import { CampaignMapRecord } from '../../types/map';

interface MapUploadModalProps {
  isOpen: boolean;
  replacingMap: CampaignMapRecord | null;
  uploadProgress: number | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (payload: {
    mapName: string;
    description: string;
    file: File;
    replaceMapId?: string;
  }) => Promise<void>;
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

export const MapUploadModal: React.FC<MapUploadModalProps> = ({
  isOpen,
  replacingMap,
  uploadProgress,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}) => {
  const [mapName, setMapName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileInfo, setFileInfo] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);
    setSelectedFile(null);
    setFileInfo(null);
    if (replacingMap) {
      setMapName(replacingMap.mapName);
      setDescription(replacingMap.description);
    } else {
      setMapName('');
      setDescription('');
    }
  }, [isOpen, replacingMap]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setLocalError(null);
    setFileInfo(null);
    setSelectedFile(null);
    if (!file) return;

    const check = await validateMapImageFile(file);
    if (!check.valid) {
      setLocalError(check.error || 'Invalid image file.');
      return;
    }

    setSelectedFile(file);
    setFileInfo(
      `${check.width} × ${check.height} px // ${(file.size / (1024 * 1024)).toFixed(2)} MB (${check.ext.toUpperCase()})`
    );
    if (!mapName.trim()) {
      setMapName(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapName.trim()) {
      setLocalError('Map name is required.');
      return;
    }
    if (!selectedFile) {
      setLocalError('Select a valid PNG, JPG/JPEG, or WebP map image.');
      return;
    }
    await onSubmit({
      mapName: mapName.trim(),
      description: description.trim(),
      file: selectedFile,
      replaceMapId: replacingMap?.id,
    });
  };

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3000,
        background: 'rgba(4, 4, 9, 0.88)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={isSubmitting ? undefined : onClose}
    >
      <form
        className="cyber-modal-dialog"
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '520px',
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
            {replacingMap ? `REPLACE MAP // ${replacingMap.mapName}` : 'UPLOAD CUSTOM CAMPAIGN MAP'}
          </h3>
          {!isSubmitting && (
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

        <p style={{ margin: 0, color: '#a8a8b6', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
          Supported: PNG, JPG/JPEG, WebP up to {Math.round(MAX_CUSTOM_MAP_FILE_BYTES / (1024 * 1024))} MB. Uploaded maps are automatically tiled into a Deep Zoom pyramid before becoming visible to players.
        </p>

        {(localError || errorMessage) && (
          <div role="alert" style={{ padding: '8px 10px', border: '1px solid var(--accent-highlight)', color: 'var(--accent-label)', fontSize: '12px' }}>
            {localError || errorMessage}
          </div>
        )}

        <div>
          <label style={{ display: 'block', color: 'var(--accent-label)', fontSize: '11px', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
            MAP NAME *
          </label>
          <input
            style={inputStyle}
            value={mapName}
            onChange={(e) => setMapName(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', color: 'var(--accent-label)', fontSize: '11px', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
            DESCRIPTION (OPTIONAL)
          </label>
          <textarea
            style={{ ...inputStyle, minHeight: '64px', resize: 'vertical' }}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isSubmitting}
            placeholder="District tactical map, corporate tower floorplan, warehouse compound..."
          />
        </div>

        <div>
          <label style={{ display: 'block', color: 'var(--accent-label)', fontSize: '11px', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
            MAP IMAGE FILE *
          </label>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileChange(e)}
            disabled={isSubmitting}
            style={{ color: '#e5e5ea', fontSize: '12px', fontFamily: 'var(--font-mono)' }}
          />
          {fileInfo && (
            <div style={{ marginTop: '6px', color: '#00ff88', fontSize: '11.5px', fontFamily: 'var(--font-mono)' }}>
              ✓ Validated: {fileInfo}
            </div>
          )}
        </div>

        {uploadProgress !== null && (
          <div style={{ display: 'grid', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#00f0ff', fontFamily: 'var(--font-mono)' }}>
              <span>UPLOADING ORIGINAL IMAGE...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div style={{ height: '8px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${uploadProgress}%`,
                  height: '100%',
                  background: '#00f0ff',
                  transition: 'width 0.15s ease',
                }}
              />
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          {!isSubmitting && (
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
          )}
          <button
            type="submit"
            disabled={isSubmitting || !selectedFile}
            style={{
              background: 'var(--red-neon)',
              border: '1px solid var(--accent-highlight)',
              color: 'var(--accent-contrast-text)',
              padding: '8px 18px',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              cursor: isSubmitting || !selectedFile ? 'not-allowed' : 'pointer',
            }}
          >
            {isSubmitting ? 'UPLOADING & QUEUEING...' : replacingMap ? 'REPLACE & TILE MAP' : 'UPLOAD & PROCESS MAP'}
          </button>
        </div>
      </form>
    </div>
  );
};
