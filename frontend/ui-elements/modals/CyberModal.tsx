import React, { useEffect } from 'react';
import { CyberIcon } from '../cyber-decorations/CyberIcon';
import { CyberButton } from '../buttons/CyberButton';

interface CyberModalProps {
  isOpen: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  onHover?: () => void;
  maxWidth?: string;
}

export const CyberModal: React.FC<CyberModalProps> = ({
  isOpen,
  title,
  children,
  onClose,
  onHover,
  maxWidth
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen && typeof document !== 'undefined') {
      document.body.classList.add('cyber-modal-open');
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('cyber-modal-open');
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="cyber-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'rgba(3, 3, 5, 0.85)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'fadeIn 0.2s ease-out'
      }}
    >
      <div
        className="cyber-modal-dialog"
        role="dialog"
        aria-modal="true"
        style={{
          width: maxWidth || 'min(94vw, 1350px)',
          maxWidth: '1350px',
          background: '#09090f',
          border: '2px solid var(--red-neon)',
          boxShadow: '0 0 45px var(--red-glow), inset 0 0 30px var(--red-tint-sm)',
          position: 'relative',
          clipPath: 'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))',
          padding: '26px 30px',
          animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            borderBottom: '1.5px solid var(--red-neon)',
            paddingBottom: '14px',
            marginBottom: '18px',
            flexShrink: 0,
          }}
        >
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(16px, 2.5vw, 22px)',
              fontWeight: 800,
              letterSpacing: '1.5px',
              color: 'var(--text-white)',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              margin: 0,
              minWidth: 0,
              flex: '1 1 auto',
            }}
          >
            <CyberIcon name="diamond" size={22} color="var(--red-neon)" />
            <span style={{ overflowWrap: 'anywhere' }}>{title}</span>
          </h3>
          <CyberButton className="cyber-modal-close-btn" onClick={onClose} onMouseEnter={onHover} variant="chamfer">
            [X] CLOSE
          </CyberButton>
        </div>

        <div
          className="cyber-modal-scroll-body"
          style={{
            fontSize: 'clamp(15px, 2vw, 17px)',
            lineHeight: 1.65,
            color: '#e4e4f6',
            maxHeight: '78vh',
            overflowY: 'auto',
            paddingRight: '6px'
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
