"use client";

import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { getStroke } from 'perfect-freehand';
import { useCanvas } from '@/hooks/useCanvas';
import { Stroke, Point } from '@/types/handwriting';

interface HandwritingCanvasProps {
  medicineName: string;
  onSave: (data: { medicine: string; strokes: Stroke[]; device: string }) => void;
  onSkip?: () => void;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  minStrokes?: number;
  className?: string;
  clearTrigger?: number;
}

/**
 * HandwritingCanvas - Performance Optimized for iPad/Stylus
 * 
 * FIXES APPLIED:
 * 1. SCOPE: Pointer listeners attached ONLY to canvas.
 * 2. COORDINATES: DPR scaling + getCoalescedEvents.
 * 3. PERFORMANCE: No State updates during Move/Down; synchronous context-only drawing.
 * 4. AUTOSAVE: Manual save workflow (no idle timer).
 * 5. IPAD: touch-action: none; manual listeners; setPointerCapture.
 * 6. QUALITY: Incremental live drawing + perfect-freehand post-smoothing.
 */
export default function WritingPad({ 
  medicineName, 
  onSave, 
  onSkip, 
  saveStatus: externalSaveStatus, 
  minStrokes = 1,
  className,
  clearTrigger 
}: HandwritingCanvasProps) {
  // --- Refs for Performance (Zero State Overhead during drawing) ---
  const { refs, getPoints, resize } = useCanvas();
  const isDrawingRef = useRef(false);
  const currentPathRef = useRef<Point[]>([]);
  const lastPointRef = useRef<Point | null>(null);
  const strokesRef = useRef<Stroke[]>([]); 
  const deviceRef = useRef<string>('mouse');
  const lastClearTriggerRef = useRef(clearTrigger);

  // --- Local State for UI feedback only (updated only on lift) ---
  const [activeDevice, setActiveDevice] = useState<string>('mouse');
  const [strokeCount, setStrokeCount] = useState(0);

  // --- Smoothing Helper ---
  const beautifyStroke = useCallback((points: Point[]) => {
    const isPen = deviceRef.current === 'pen';
    const mappedPts = points.map(pt => ({ x: pt.x, y: pt.y, pressure: pt.p }));
    
    const stroke = getStroke(mappedPts, {
      size: isPen ? 2.0 : 2.5,
      thinning: 0.6,
      smoothing: 0.5,
      streamline: 0.5,
      easing: (t) => t,
      start: { taper: 0, easing: (t) => t },
      end: { taper: 0, easing: (t) => t },
    });

    if (!stroke.length) return new Path2D();

    const dArray = stroke.reduce(
      (acc, [x0, y0], i, arr) => {
        const [x1, y1] = arr[(i + 1) % arr.length];
        acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
        return acc;
      },
      ["M", stroke[0][0], stroke[0][1], "Q"] as any[]
    );

    return new Path2D(dArray.join(" ") + " Z");
  }, []);

  // --- Session Save ---
  const triggerSave = useCallback(() => {
    if (strokesRef.current.length >= minStrokes && onSave) {
      onSave({
        medicine: medicineName,
        strokes: [...strokesRef.current],
        device: deviceRef.current
      });
      strokesRef.current = [];
      setStrokeCount(0);
    }
  }, [medicineName, onSave, minStrokes]);

  // --- EVENT HANDLERS ---

  const handlePointerDown = useCallback((e: PointerEvent) => {
    if (e.target !== refs.active.current) return;
    
    e.preventDefault();
    e.stopPropagation();

    const canvas = refs.active.current;
    if (canvas) canvas.setPointerCapture(e.pointerId);

    const { coalesced } = getPoints(e);
    if (!coalesced.length) return;

    isDrawingRef.current = true;
    deviceRef.current = coalesced[0].type;
    
    currentPathRef.current = [...coalesced];
    lastPointRef.current = coalesced[coalesced.length - 1];

    const ctx = refs.activeCtx.current;
    if (ctx) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      
      const path = beautifyStroke(currentPathRef.current);
      ctx.fillStyle = "#111827";
      ctx.fill(path);
    }
  }, [getPoints, refs.active, refs.activeCtx, beautifyStroke]);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDrawingRef.current) return;
    
    e.preventDefault();
    e.stopPropagation();

    const { coalesced } = getPoints(e);
    if (!coalesced.length) return;

    currentPathRef.current.push(...coalesced);
    lastPointRef.current = coalesced[coalesced.length - 1];

    const ctx = refs.activeCtx.current;
    const canvas = refs.active.current;
    if (ctx && canvas && currentPathRef.current.length > 0) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();

      const path = beautifyStroke([...currentPathRef.current]);
      ctx.fillStyle = "#111827";
      ctx.fill(path);
    }
  }, [getPoints, refs.active, refs.activeCtx, beautifyStroke]);

  const handlePointerUp = useCallback((e: PointerEvent) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    
    e.preventDefault();
    e.stopPropagation();
    
    const canvas = refs.active.current;
    if (canvas) canvas.releasePointerCapture(e.pointerId);

    // Sync UI feedback state ONLY on pointer up
    setActiveDevice(deviceRef.current);

    const ctxActive = refs.activeCtx.current;
    const ctxBase = refs.baseCtx.current;
    
    if (ctxActive && ctxBase && currentPathRef.current.length > 0) {
      if (canvas && ctxActive) {
        ctxActive.save();
        ctxActive.setTransform(1, 0, 0, 1, 0, 0);
        ctxActive.clearRect(0, 0, canvas.width, canvas.height);
        ctxActive.restore();
      }

      const path = beautifyStroke(currentPathRef.current);
      ctxBase.fillStyle = "#111827";
      ctxBase.fill(path);

      strokesRef.current.push({
        id: crypto.randomUUID(),
        points: [...currentPathRef.current]
      });
      setStrokeCount(strokesRef.current.length);
    }

    currentPathRef.current = [];
    lastPointRef.current = null;
  }, [beautifyStroke, refs.active, refs.activeCtx, refs.baseCtx]);

  // --- Lifecycle & listeners ---

  useEffect(() => {
    const canvas = refs.active.current;
    if (!canvas) return;

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [handlePointerDown, handlePointerMove, handlePointerUp, refs.active]);

  useEffect(() => {
    resize();
    const parent = refs.base.current?.parentElement;
    if (!parent) return;

    const observer = new ResizeObserver(() => resize());
    observer.observe(parent);
    return () => observer.disconnect();
  }, [resize, refs.base]);

  const prevMedRef = useRef(medicineName);
  useEffect(() => {
    if (medicineName !== prevMedRef.current) {
      const bCtx = refs.baseCtx.current;
      const aCtx = refs.activeCtx.current;
      const bCanvas = refs.base.current;
      const aCanvas = refs.active.current;
      
      if (bCtx && bCanvas) { bCtx.save(); bCtx.setTransform(1,0,0,1,0,0); bCtx.clearRect(0, 0, bCanvas.width, bCanvas.height); bCtx.restore(); }
      if (aCtx && aCanvas) { aCtx.save(); aCtx.setTransform(1,0,0,1,0,0); aCtx.clearRect(0, 0, aCanvas.width, aCanvas.height); aCtx.restore(); }
      
      strokesRef.current = [];
      setStrokeCount(0);
      prevMedRef.current = medicineName;
    }
  }, [medicineName, refs]);

  useEffect(() => {
    if (clearTrigger !== undefined && clearTrigger !== lastClearTriggerRef.current) {
      const bCtx = refs.baseCtx.current;
      const aCtx = refs.activeCtx.current;
      const bCanvas = refs.base.current;
      const aCanvas = refs.active.current;
      
      if (bCtx && bCanvas) { bCtx.save(); bCtx.setTransform(1,0,0,1,0,0); bCtx.clearRect(0, 0, bCanvas.width, bCanvas.height); bCtx.restore(); }
      if (aCtx && aCanvas) { aCtx.save(); aCtx.setTransform(1,0,0,1,0,0); aCtx.clearRect(0, 0, aCanvas.width, aCanvas.height); aCtx.restore(); }
      
      strokesRef.current = [];
      setStrokeCount(0);
      lastClearTriggerRef.current = clearTrigger;
    }
  }, [clearTrigger, refs]);

  return (
    <div className={`flex flex-col bg-white rounded-3xl border border-border overflow-hidden w-full flex-1 min-h-[300px] relative ${className || ''}`} style={{ pointerEvents: 'none' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-bottom border-border bg-surface z-10 min-h-[44px]" style={{ pointerEvents: 'auto' }}>
        <div className="flex items-center gap-3">
          <h3 className="text-xs font-medium text-text-muted">Write: <strong className="text-text-primary font-bold">{medicineName}</strong></h3>
          <div className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full ${activeDevice === 'pen' ? 'bg-primary/10 text-primary' : 'bg-surface text-text-muted border border-border'}`}>
             <span className="w-1 h-1 rounded-full bg-current" />
             {activeDevice === 'pen' ? 'Pen / Stylus' : activeDevice === 'touch' ? 'Touch' : 'Mouse'}
          </div>
        </div>
        <div className="flex items-center">
          {externalSaveStatus === 'saving' && <span className="text-[10px] font-bold text-primary animate-pulse">Saving…</span>}
          {externalSaveStatus === 'saved' && <span className="text-[10px] font-bold text-teal-600">Saved ✓</span>}
          {externalSaveStatus === 'error' && <span className="text-[10px] font-bold text-red-500">Error ⚠</span>}
        </div>
      </div>

      {/* Canvas Drawing Area */}
      <div className="flex-1 relative bg-surface cursor-crosshair overflow-hidden touch-none" style={{ pointerEvents: 'none' }}>
        <canvas ref={refs.base} className="absolute inset-0 z-[1] w-full h-full" style={{ pointerEvents: 'none' }} />
        <canvas
          ref={refs.active}
          className="absolute inset-0 z-[2] w-full h-full"
          style={{ touchAction: 'none', pointerEvents: 'auto' }}
        />
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:20px_20px] opacity-40 z-0"></div>

        {/* Floating Action Bar */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 p-1.5 bg-white/80 backdrop-blur-md rounded-2xl border border-border shadow-2xl z-30 pointer-events-auto">
          <button 
            className="h-10 px-4 rounded-xl text-xs font-bold text-red-500 hover:bg-red-50 transition-all active:scale-95"
            onClick={() => {
              const bCtx = refs.baseCtx.current;
              const aCtx = refs.activeCtx.current;
              const bCanvas = refs.base.current;
              const aCanvas = refs.active.current;
              if (bCtx && bCanvas) { bCtx.save(); bCtx.setTransform(1,0,0,1,0,0); bCtx.clearRect(0,0,bCanvas.width,bCanvas.height); bCtx.restore(); }
              if (aCtx && aCanvas) { aCtx.save(); aCtx.setTransform(1,0,0,1,0,0); aCtx.clearRect(0,0,aCanvas.width,aCanvas.height); aCtx.restore(); }
              strokesRef.current = [];
              setStrokeCount(0);
            }}
          >
            Clear
          </button>

          {onSkip && (
            <>
              <div className="w-[1px] h-6 bg-border mx-1" />
              <button className="h-10 px-4 rounded-xl text-xs font-bold text-text-secondary hover:bg-surface transition-all active:scale-95" onClick={onSkip}>
                Skip
              </button>
            </>
          )}

          <div className="w-[1px] h-6 bg-border mx-1" />
          
          <span className="px-3 text-[10px] font-black text-text-muted uppercase tracking-wider">{strokeCount} Strokes</span>

          <button 
            className="btn-primary h-10 px-6 text-xs shadow-lg shadow-primary/20 disabled:shadow-none"
            onClick={triggerSave}
            disabled={strokeCount < minStrokes || externalSaveStatus === 'saving'}
          >
            {externalSaveStatus === 'saving' ? 'Saving…' : 'Save Prescription'}
          </button>
        </div>
      </div>
    </div>
  );
}
