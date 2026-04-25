import { useCallback, useRef, useState } from 'react';
import { Point } from '../types/handwriting';

/**
 * useCanvas - High-performance hook for canvas management
 * Features: DPR scaling, coalesced events for pen/stylus, and context caching.
 */
export function useCanvas() {
  const baseRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef<HTMLCanvasElement>(null);
  const baseCtx = useRef<CanvasRenderingContext2D>(null);
  const activeCtx = useRef<CanvasRenderingContext2D>(null);

  const resize = useCallback(() => {
    const dpr = window.devicePixelRatio || 1;
    const parent = baseRef.current?.parentElement;
    if (!parent || !baseRef.current || !activeRef.current) return;

    const { width, height } = parent.getBoundingClientRect();
    
    // Set display size
    baseRef.current.style.width = `${width}px`;
    baseRef.current.style.height = `${height}px`;
    activeRef.current.style.width = `${width}px`;
    activeRef.current.style.height = `${height}px`;

    // Set drawing surface size (scaled by DPR)
    baseRef.current.width = width * dpr;
    baseRef.current.height = height * dpr;
    activeRef.current.width = width * dpr;
    activeRef.current.height = height * dpr;

    // Initialize contexts
    const bCtx = baseRef.current.getContext('2d', { alpha: true });
    const aCtx = activeRef.current.getContext('2d', { alpha: true });

    if (bCtx && aCtx) {
      bCtx.scale(dpr, dpr);
      aCtx.scale(dpr, dpr);
      bCtx.lineCap = 'round';
      bCtx.lineJoin = 'round';
      aCtx.lineCap = 'round';
      aCtx.lineJoin = 'round';
      
      // @ts-ignore
      baseCtx.current = bCtx;
      // @ts-ignore
      activeCtx.current = aCtx;
    }
  }, []);

  const getPoints = useCallback((e: PointerEvent): { coalesced: Point[]; predicted: Point[] } => {
    if (!activeRef.current) return { coalesced: [], predicted: [] };
    
    const rect = activeRef.current.getBoundingClientRect();
    const type = e.pointerType as 'pen' | 'touch' | 'mouse';
    
    // Get coalesced events (higher frequency points on supported hardware like iPad)
    // @ts-ignore
    const events = e.getCoalescedEvents?.() || [e];
    
    const coalesced = events.map((ev: PointerEvent) => ({
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
      p: ev.pressure !== undefined && ev.pressure !== 0 ? ev.pressure : 0.5,
      type,
      time: Date.now()
    }));

    return { coalesced, predicted: [] };
  }, []);

  return {
    refs: {
      base: baseRef,
      active: activeRef,
      baseCtx,
      activeCtx
    },
    getPoints,
    resize
  };
}
