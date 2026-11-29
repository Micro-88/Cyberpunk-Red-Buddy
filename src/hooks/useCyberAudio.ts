import { useState, useCallback, useRef } from 'react';

export function useCyberAudio() {
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
  }, []);

  const playTone = useCallback((freq: number, type: OscillatorType, duration: number, delay: number = 0) => {
    if (!sfxEnabled) return;
    try {
      initAudio();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration);
    } catch {
      // Audio playback non-critical
    }
  }, [sfxEnabled, initAudio]);

  const playClickSfx = useCallback(() => {
    playTone(850, 'sine', 0.08);
    playTone(1350, 'triangle', 0.05, 0.04);
  }, [playTone]);

  const playHoverSfx = useCallback(() => {
    playTone(600, 'sine', 0.02);
  }, [playTone]);

  const playModalSfx = useCallback(() => {
    playTone(420, 'sawtooth', 0.12);
    playTone(720, 'sine', 0.15, 0.08);
    playTone(1100, 'sine', 0.18, 0.14);
  }, [playTone]);

  const toggleAudio = useCallback(() => {
    setSfxEnabled(prev => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          playTone(850, 'sine', 0.08);
        }, 10);
      }
      return next;
    });
  }, [playTone]);

  return {
    sfxEnabled,
    toggleAudio,
    playClickSfx,
    playHoverSfx,
    playModalSfx
  };
}
