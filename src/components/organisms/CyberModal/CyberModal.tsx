import React, { useEffect } from 'react';
import { CyberIcon } from '../../atoms/CyberIcon/CyberIcon';
import { CyberButton } from '../../atoms/CyberButton/CyberButton';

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
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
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
        style={{
          width: maxWidth || '68vw',
          maxWidth: '1280px',
          minWidth: 'min(94vw, 680px)',
          background: '#09090f',
          border: '2px solid var(--red-neon)',
          boxShadow: '0 0 45px rgba(255, 0, 60, 0.55), inset 0 0 30px rgba(255, 0, 60, 0.12)',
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
            borderBottom: '1.5px solid var(--red-neon)',
            paddingBottom: '14px',
            marginBottom: '18px'
          }}
        >
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '20px',
              fontWeight: 800,
              letterSpacing: '2px',
              color: 'var(--text-white)',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            <CyberIcon name="diamond" size={22} color="var(--red-neon)" />
            <span>{title}</span>
          </h3>
          <CyberButton onClick={onClose} onMouseEnter={onHover} variant="chamfer">
            [X] CLOSE
          </CyberButton>
        </div>

        <div
          style={{
            fontSize: '15px',
            lineHeight: 1.65,
            color: '#d4d4e6',
            maxHeight: '78vh',
            overflowY: 'auto',
            paddingRight: '12px'
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
