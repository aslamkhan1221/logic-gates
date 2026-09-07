import React, { useState, useEffect } from 'react';
import type { PLCHardwareState } from '../../types/plc';
import { Activity, Play, Pause, RotateCcw } from 'lucide-react';

interface Props {
  hardwareState: PLCHardwareState;
  isRunning: boolean;
}

interface SamplePoint {
  time: number;
  X0: boolean;
  X1: boolean;
  X2: boolean;
  Y0: boolean;
  Y1: boolean;
  Y2: boolean;
  M0: boolean;
  T0_DN: boolean;
}

export const PLCTimingAnalyzer: React.FC<Props> = ({ hardwareState, isRunning }) => {
  const [history, setHistory] = useState<SamplePoint[]>([]);
  const [isCapturing, setIsCapturing] = useState<boolean>(true);

  // Sample hardware states continuously
  useEffect(() => {
    if (!isRunning || !isCapturing) return;

    const interval = setInterval(() => {
      setHistory((prev) => {
        const point: SamplePoint = {
          time: Date.now(),
          X0: !!hardwareState.inputs['X0'],
          X1: !!hardwareState.inputs['X1'],
          X2: !!hardwareState.inputs['X2'],
          Y0: !!hardwareState.outputs['Y0'],
          Y1: !!hardwareState.outputs['Y1'],
          Y2: !!hardwareState.outputs['Y2'],
          M0: !!hardwareState.memoryBits['M0'],
          T0_DN: !!hardwareState.timers['T0']?.Q,
        };
        const updated = [...prev, point];
        return updated.slice(-60); // Keep last 60 samples
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isRunning, isCapturing, hardwareState]);

  const trackedChannels = [
    { key: 'X0', label: 'X0 (Input 0)', color: '#38bdf8' },
    { key: 'X1', label: 'X1 (Input 1)', color: '#38bdf8' },
    { key: 'X2', label: 'X2 (Input 2)', color: '#38bdf8' },
    { key: 'Y0', label: 'Y0 (Output 0)', color: '#eab308' },
    { key: 'Y1', label: 'Y1 (Output 1)', color: '#eab308' },
    { key: 'Y2', label: 'Y2 (Output 2)', color: '#eab308' },
    { key: 'T0_DN', label: 'T0.DN (Timer Done)', color: '#ec4899' },
  ];

  return (
    <div style={{
      flex: 1,
      height: '100%',
      background: '#090d16',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      userSelect: 'none',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      {/* Header Bar */}
      <div style={{
        padding: '10px 16px',
        background: 'rgba(15, 23, 42, 0.95)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={16} color="#38bdf8" />
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f8fafc' }}>
            Multi-Channel Digital Logic Analyzer
          </span>
          <span style={{
            fontSize: '0.62rem',
            padding: '2px 6px',
            borderRadius: '4px',
            background: isCapturing ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            border: `1px solid ${isCapturing ? '#22c55e' : '#ef4444'}`,
            color: isCapturing ? '#4ade80' : '#f87171',
            fontWeight: 800,
          }}>
            {isCapturing ? 'REC ●' : 'PAUSED'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setIsCapturing(!isCapturing)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(255,255,255,0.05)',
              color: '#f8fafc',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {isCapturing ? <Pause size={12} /> : <Play size={12} />}
            {isCapturing ? 'Pause Trace' : 'Resume Trace'}
          </button>

          <button
            onClick={() => setHistory([])}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px',
              borderRadius: '6px',
              border: 'none',
              background: 'rgba(255,255,255,0.05)',
              color: '#94a3b8',
              fontSize: '0.72rem',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={12} />
            Clear
          </button>
        </div>
      </div>

      {/* Waveforms Canvas Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}>
        {trackedChannels.map((ch) => (
          <div
            key={ch.key}
            style={{
              background: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '8px',
              padding: '8px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            {/* Channel Label */}
            <div style={{ width: '130px', flexShrink: 0 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: ch.color, fontFamily: 'Consolas, monospace' }}>
                {ch.key}
              </div>
              <div style={{ fontSize: '0.62rem', color: '#94a3b8' }}>{ch.label}</div>
            </div>

            {/* SVG Digital Waveform Strip */}
            <div style={{ flex: 1, height: '36px', background: '#090d16', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
              <svg width="100%" height="100%" preserveAspectRatio="none" viewBox={`0 0 ${Math.max(10, history.length)} 36`}>
                {/* Horizontal baseline grids */}
                <line x1="0" y1="30" x2={history.length} y2="30" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                <line x1="0" y1="8" x2={history.length} y2="8" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

                {/* Digital Square Wave Path */}
                {history.length > 1 && (
                  <path
                    d={history
                      .map((pt, i) => {
                        const val = !!(pt as any)[ch.key];
                        const y = val ? 8 : 30;
                        if (i === 0) return `M 0 ${y}`;
                        const prevVal = !!(history[i - 1] as any)[ch.key];
                        const prevY = prevVal ? 8 : 30;
                        if (prevY !== y) {
                          return `H ${i} V ${y}`;
                        }
                        return `H ${i}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke={ch.color}
                    strokeWidth="2.5"
                  />
                )}
              </svg>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
