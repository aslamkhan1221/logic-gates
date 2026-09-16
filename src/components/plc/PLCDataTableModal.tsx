import React, { useState } from 'react';
import type { PLCHardwareState } from '../../types/plc';
import { X, Check, ToggleLeft, ToggleRight, Database } from 'lucide-react';

interface Props {
  fileType: 'I' | 'O' | 'B' | 'T' | 'C' | null;
  hardwareState: PLCHardwareState;
  onClose: () => void;
  onToggleInput: (address: string) => void;
  onForceTag: (address: string, value: boolean | number | undefined) => void;
  onUpdateDataRegister: (address: string, value: number) => void;
  onUpdateTimerPreset?: (address: string, presetMs: number) => void;
  onUpdateCounterPreset?: (address: string, preset: number) => void;
}

export const PLCDataTableModal: React.FC<Props> = ({
  fileType,
  hardwareState,
  onClose,
  onToggleInput,
  onForceTag,
  onUpdateDataRegister,
  onUpdateTimerPreset,
  onUpdateCounterPreset,
}) => {
  const [activeTab, setActiveTab] = useState<'I' | 'O' | 'B' | 'T' | 'C'>(fileType || 'I');

  if (!fileType) return null;

  const currentTab = activeTab || fileType;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '680px',
          maxWidth: '95vw',
          background: '#0f172a',
          border: '1.5px solid #38bdf8',
          borderRadius: '16px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.8), 0 0 20px rgba(56, 189, 248, 0.25)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '85vh',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 20px',
            background: 'linear-gradient(90deg, #0284c7 0%, #0f172a 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Database size={20} color="#38bdf8" />
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 900, color: '#f8fafc', letterSpacing: '0.5px' }}>
                PLC Data File Table Inspector
              </div>
              <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                Allen-Bradley / IEC Memory & I/O Bit Monitor
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '8px',
              padding: '6px',
              color: '#f8fafc',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            padding: '12px 20px',
            background: 'rgba(15, 23, 42, 0.95)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {[
            { id: 'I', label: 'I File (Inputs)', color: '#86efac' },
            { id: 'O', label: 'O File (Outputs)', color: '#86efac' },
            { id: 'B', label: 'B File (Binary Bits)', color: '#86efac' },
            { id: 'T', label: 'T File (Timers)', color: '#86efac' },
            { id: 'C', label: 'C File (Counters)', color: '#86efac' },
          ].map((tab) => {
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  background: isActive ? '#22c55e' : 'rgba(30, 41, 59, 0.7)',
                  border: `1.5px solid ${isActive ? '#4ade80' : 'rgba(255,255,255,0.1)'}`,
                  color: isActive ? '#022c22' : '#cbd5e1',
                  fontWeight: 900,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Table Content */}
        <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
          {/* INPUTS TABLE */}
          {currentTab === 'I' && (
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '12px' }}>
                Digital Input Image Table (Click toggle switch to simulate field sensors/pushbuttons):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '10px' }}>
                {Array.from({ length: 8 }).map((_, i) => {
                  const addr = `X${i}`;
                  const altAddr = `I:0/${i}`;
                  const val = !!hardwareState.inputs[addr];
                  const isForced = hardwareState.forceMap[addr] !== undefined;

                  return (
                    <div
                      key={addr}
                      style={{
                        padding: '10px',
                        background: val ? 'rgba(34, 197, 94, 0.15)' : 'rgba(30, 41, 59, 0.5)',
                        border: `1px solid ${val ? '#22c55e' : 'rgba(255,255,255,0.1)'}`,
                        borderRadius: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#38bdf8', fontFamily: 'Consolas, monospace' }}>
                          {altAddr} ({addr})
                        </span>
                        <div
                          style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: val ? '#22c55e' : '#475569',
                            boxShadow: val ? '0 0 8px #22c55e' : 'none',
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 900, color: val ? '#4ade80' : '#94a3b8' }}>
                          Bit: {val ? '1' : '0'}
                        </span>
                        <button
                          onClick={() => onToggleInput(addr)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            border: 'none',
                            background: val ? '#22c55e' : '#334155',
                            color: '#fff',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {val ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* OUTPUTS TABLE */}
          {currentTab === 'O' && (
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '12px' }}>
                Digital Output Image Table (Energized by coils during PLC scan cycle):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '10px' }}>
                {Array.from({ length: 8 }).map((_, i) => {
                  const addr = `Y${i}`;
                  const altAddr = `O:0/${i}`;
                  const val = !!hardwareState.outputs[addr];

                  return (
                    <div
                      key={addr}
                      style={{
                        padding: '10px',
                        background: val ? 'rgba(234, 179, 8, 0.15)' : 'rgba(30, 41, 59, 0.5)',
                        border: `1px solid ${val ? '#eab308' : 'rgba(255,255,255,0.1)'}`,
                        borderRadius: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#fde047', fontFamily: 'Consolas, monospace' }}>
                          {altAddr} ({addr})
                        </span>
                        <div
                          style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: val ? '#eab308' : '#475569',
                            boxShadow: val ? '0 0 8px #eab308' : 'none',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 900, color: val ? '#fde047' : '#94a3b8' }}>
                        State: {val ? '1 (ENERGIZED)' : '0 (DE-ENERGIZED)'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BINARY / INTERNAL RELAY BITS */}
          {currentTab === 'B' && (
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '12px' }}>
                Internal Binary Bits (B3:0 / M0..M15):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '10px' }}>
                {Array.from({ length: 16 }).map((_, i) => {
                  const addr = `M${i}`;
                  const altAddr = `B:0/${i}`;
                  const val = !!hardwareState.memoryBits[addr];

                  return (
                    <div
                      key={addr}
                      style={{
                        padding: '10px',
                        background: val ? 'rgba(56, 189, 248, 0.15)' : 'rgba(30, 41, 59, 0.5)',
                        border: `1px solid ${val ? '#38bdf8' : 'rgba(255,255,255,0.1)'}`,
                        borderRadius: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#38bdf8', fontFamily: 'Consolas, monospace' }}>
                          {altAddr} ({addr})
                        </span>
                        <div
                          style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: val ? '#38bdf8' : '#475569',
                            boxShadow: val ? '0 0 8px #38bdf8' : 'none',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 900, color: val ? '#38bdf8' : '#94a3b8' }}>
                        Bit: {val ? '1' : '0'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TIMERS TABLE */}
          {currentTab === 'T' && (
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '12px' }}>
                Timer Data File (T:0..T:7 / T4:0..T4:7) with Live Accumulators:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {Array.from({ length: 8 }).map((_, i) => {
                  const addr = `T${i}`;
                  const altAddr = `T:${i}`;
                  const tState = hardwareState.timers[addr] || {
                    address: addr,
                    type: 'TON',
                    tag: `Timer_${i}`,
                    PT: 3000,
                    ET: 0,
                    IN: false,
                    Q: false,
                    TT: false,
                  };
                  const progress = Math.min(100, Math.round((tState.ET / (tState.PT || 3000)) * 100));

                  return (
                    <div
                      key={addr}
                      style={{
                        padding: '12px 16px',
                        background: 'rgba(30, 41, 59, 0.5)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ width: '120px' }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 900, color: '#ec4899', fontFamily: 'Consolas, monospace' }}>
                          {altAddr}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>{tState.type || 'TON'}</div>
                      </div>

                      <div style={{ flex: 1, margin: '0 20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#cbd5e1', marginBottom: '4px' }}>
                          <span>ACC: {Math.round(tState.ET / 100)} ({(tState.ET / 1000).toFixed(1)}s)</span>
                          <span>PRE: {Math.round((tState.PT || 3000) / 100)} ({((tState.PT || 3000) / 1000).toFixed(1)}s)</span>
                        </div>
                        <div style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ width: `${progress}%`, height: '100%', background: tState.Q ? '#22c55e' : '#ec4899' }} />
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '3px 6px', borderRadius: '4px', background: tState.IN ? '#0284c7' : '#334155', color: '#fff', fontFamily: 'Consolas, monospace' }}>
                          {altAddr}/EN: {tState.IN ? '1' : '0'}
                        </span>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '3px 6px', borderRadius: '4px', background: tState.TT ? '#eab308' : '#334155', color: '#fff', fontFamily: 'Consolas, monospace' }}>
                          {altAddr}/TT: {tState.TT ? '1' : '0'}
                        </span>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '3px 6px', borderRadius: '4px', background: tState.Q ? '#22c55e' : '#334155', color: '#fff', fontFamily: 'Consolas, monospace' }}>
                          {altAddr}/DN: {tState.Q ? '1' : '0'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* COUNTERS TABLE */}
          {currentTab === 'C' && (
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '12px' }}>
                Counter Data File (C:0..C:7 / C5:0..C5:7):
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {Array.from({ length: 8 }).map((_, i) => {
                  const addr = `C${i}`;
                  const altAddr = `C:${i}`;
                  const cState = hardwareState.counters[addr] || {
                    address: addr,
                    type: 'CTU',
                    tag: `Counter_${i}`,
                    PV: 5,
                    CV: 0,
                    CU: false,
                    CD: false,
                    Q: false,
                  };

                  return (
                    <div
                      key={addr}
                      style={{
                        padding: '12px 16px',
                        background: 'rgba(30, 41, 59, 0.5)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ width: '120px' }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 900, color: '#a855f7', fontFamily: 'Consolas, monospace' }}>
                          {altAddr}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>{cState.type || 'CTU'}</div>
                      </div>

                      <div style={{ flex: 1, margin: '0 20px', display: 'flex', gap: '20px' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#c084fc' }}>
                          ACC (CV): {cState.CV}
                        </span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#94a3b8' }}>
                          PRE (PV): {cState.PV}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '3px 6px', borderRadius: '4px', background: cState.CU ? '#0284c7' : '#334155', color: '#fff', fontFamily: 'Consolas, monospace' }}>
                          {altAddr}/CU: {cState.CU ? '1' : '0'}
                        </span>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '3px 6px', borderRadius: '4px', background: cState.Q ? '#22c55e' : '#334155', color: '#fff', fontFamily: 'Consolas, monospace' }}>
                          {altAddr}/DN: {cState.Q ? '1' : '0'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 20px',
            background: 'rgba(15, 23, 42, 0.95)',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              background: '#0284c7',
              border: 'none',
              color: '#fff',
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Close Data File Table
          </button>
        </div>
      </div>
    </div>
  );
};
