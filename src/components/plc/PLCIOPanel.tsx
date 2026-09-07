import React from 'react';
import type { PLCHardwareState } from '../../types/plc';
import {
  ToggleLeft,
  Zap,
  Lock,
  Unlock,
  RotateCcw,
  Sliders,
  Cpu,
  Activity,
} from 'lucide-react';

interface Props {
  hardwareState: PLCHardwareState;
  onToggleInput: (address: string) => void;
  onPressMomentaryInput: (address: string, isPressed: boolean) => void;
  onForceTag: (address: string, value: boolean | number | undefined) => void;
  onUpdateDataRegister: (address: string, value: number) => void;
  onResetAllIO: () => void;
}

export const PLCIOPanel: React.FC<Props> = ({
  hardwareState,
  onToggleInput,
  onPressMomentaryInput,
  onForceTag,
  onUpdateDataRegister,
  onResetAllIO,
}) => {
  const inputsList = Array.from({ length: 8 }, (_, i) => `X${i}`);
  const outputsList = Array.from({ length: 8 }, (_, i) => `Y${i}`);
  const memoryBitsList = Array.from({ length: 16 }, (_, i) => `M${i}`);
  const dataRegistersList = Array.from({ length: 8 }, (_, i) => `D${i}`);

  return (
    <div style={{
      width: '360px',
      height: '100%',
      background: 'rgba(15, 23, 42, 0.98)',
      borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      userSelect: 'none',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        background: 'rgba(30, 41, 59, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '24px', height: '24px', borderRadius: '6px',
            background: 'linear-gradient(135deg, #10b981, #059669)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Cpu size={14} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
              PLC Hardware Rack & I/O
            </div>
            <div style={{ fontSize: '0.62rem', color: '#10b981', fontWeight: 700 }}>
              Live 24VDC Terminal Block
            </div>
          </div>
        </div>

        <button
          onClick={onResetAllIO}
          title="Reset All I/O to Default"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 8px',
            borderRadius: '6px',
            border: '1px solid rgba(255,255,255,0.1)',
            background: 'rgba(255,255,255,0.05)',
            color: '#94a3b8',
            fontSize: '0.68rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>

      {/* Main Scrollable I/O Sections */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}>
        {/* SECTION 1: DIGITAL INPUTS (X0 - X7) */}
        <div style={{
          background: 'rgba(30, 41, 59, 0.4)',
          borderRadius: '10px',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          padding: '10px 12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ToggleLeft size={14} />
              Digital Inputs (DI: X0 – X7)
            </span>
            <span style={{ fontSize: '0.62rem', color: '#64748b' }}>Push & Toggle</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {inputsList.map((addr) => {
              const val = !!hardwareState.inputs[addr];
              const isForced = hardwareState.forceMap[addr] !== undefined;

              return (
                <div
                  key={addr}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    background: val ? 'rgba(56, 189, 248, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                    border: `1px solid ${val ? '#38bdf8' : 'rgba(255,255,255,0.05)'}`,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {/* LED Indicator */}
                    <div style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: val ? '#38bdf8' : '#334155',
                      boxShadow: val ? '0 0 8px #38bdf8' : 'none',
                    }} />
                    <span style={{ fontSize: '0.78rem', fontFamily: 'Consolas, monospace', fontWeight: 800, color: val ? '#38bdf8' : '#cbd5e1' }}>
                      {addr}
                    </span>
                  </div>

                  {/* Interactive Controls */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {/* Momentary Pushbutton */}
                    <button
                      onMouseDown={() => onPressMomentaryInput(addr, true)}
                      onMouseUp={() => onPressMomentaryInput(addr, false)}
                      onMouseLeave={() => onPressMomentaryInput(addr, false)}
                      onTouchStart={() => onPressMomentaryInput(addr, true)}
                      onTouchEnd={() => onPressMomentaryInput(addr, false)}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.08)',
                        color: '#f8fafc',
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Hold PB
                    </button>

                    {/* Toggle Switch */}
                    <button
                      onClick={() => onToggleInput(addr)}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        border: 'none',
                        background: val ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'rgba(255,255,255,0.06)',
                        color: val ? '#fff' : '#94a3b8',
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {val ? 'HIGH (1)' : 'LOW (0)'}
                    </button>

                    {/* Force Override */}
                    <button
                      onClick={() => onForceTag(addr, isForced ? undefined : !val)}
                      title={isForced ? 'Remove Force Override' : 'Force Value'}
                      style={{
                        padding: '3px 4px',
                        borderRadius: '4px',
                        border: 'none',
                        background: isForced ? 'rgba(245, 158, 11, 0.2)' : 'transparent',
                        color: isForced ? '#f59e0b' : '#64748b',
                        cursor: 'pointer',
                      }}
                    >
                      {isForced ? <Lock size={12} /> : <Unlock size={12} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: DIGITAL OUTPUTS (Y0 - Y7) */}
        <div style={{
          background: 'rgba(30, 41, 59, 0.4)',
          borderRadius: '10px',
          border: '1px solid rgba(234, 179, 8, 0.2)',
          padding: '10px 12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#eab308', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Zap size={14} />
              Digital Outputs (DO: Y0 – Y7)
            </span>
            <span style={{ fontSize: '0.62rem', color: '#64748b' }}>Relays & Coils</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {outputsList.map((addr) => {
              const val = !!hardwareState.outputs[addr];
              const isForced = hardwareState.forceMap[addr] !== undefined;

              return (
                <div
                  key={addr}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    background: val ? 'rgba(234, 179, 8, 0.18)' : 'rgba(15, 23, 42, 0.6)',
                    border: `1px solid ${val ? '#eab308' : 'rgba(255,255,255,0.05)'}`,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {/* Status Lamp LED */}
                    <div style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: val ? '#eab308' : '#334155',
                      boxShadow: val ? '0 0 10px #eab308' : 'none',
                    }} />
                    <span style={{ fontSize: '0.78rem', fontFamily: 'Consolas, monospace', fontWeight: 800, color: val ? '#fde047' : '#cbd5e1' }}>
                      {addr}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      color: val ? '#fde047' : '#64748b',
                    }}>
                      {val ? 'ENERGIZED' : 'OFF'}
                    </span>

                    {/* Force Output */}
                    <button
                      onClick={() => onForceTag(addr, isForced ? undefined : !val)}
                      title={isForced ? 'Remove Force Override' : 'Force Output'}
                      style={{
                        padding: '3px 4px',
                        borderRadius: '4px',
                        border: 'none',
                        background: isForced ? 'rgba(245, 158, 11, 0.2)' : 'transparent',
                        color: isForced ? '#f59e0b' : '#64748b',
                        cursor: 'pointer',
                      }}
                    >
                      {isForced ? <Lock size={12} /> : <Unlock size={12} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 3: INTERNAL MEMORY BITS (M0 - M15) */}
        <div style={{
          background: 'rgba(30, 41, 59, 0.4)',
          borderRadius: '10px',
          border: '1px solid rgba(168, 85, 247, 0.2)',
          padding: '10px 12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Activity size={14} />
              Internal Memory Bits (M0 – M15)
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
            {memoryBitsList.map((addr) => {
              const val = !!hardwareState.memoryBits[addr];
              return (
                <button
                  key={addr}
                  onClick={() => onForceTag(addr, !val)}
                  style={{
                    padding: '6px 4px',
                    borderRadius: '6px',
                    border: `1px solid ${val ? '#a855f7' : 'rgba(255,255,255,0.08)'}`,
                    background: val ? 'rgba(168, 85, 247, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                    color: val ? '#c084fc' : '#94a3b8',
                    fontFamily: 'Consolas, monospace',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                  }}
                >
                  <span>{addr}</span>
                  <span style={{ fontSize: '0.62rem', fontWeight: 900 }}>{val ? '1' : '0'}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SECTION 4: DATA REGISTERS (D0 - D7) */}
        <div style={{
          background: 'rgba(30, 41, 59, 0.4)',
          borderRadius: '10px',
          border: '1px solid rgba(16, 185, 129, 0.2)',
          padding: '10px 12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sliders size={14} />
              Data Registers (D0 – D7)
            </span>
            <span style={{ fontSize: '0.62rem', color: '#64748b' }}>Analog & Math</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            {dataRegistersList.map((addr) => {
              const val = hardwareState.dataRegisters[addr] ?? 0;
              return (
                <div
                  key={addr}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <span style={{ fontSize: '0.74rem', fontFamily: 'Consolas, monospace', fontWeight: 800, color: '#34d399' }}>
                    {addr}
                  </span>
                  <input
                    type="number"
                    value={val}
                    onChange={(e) => onUpdateDataRegister(addr, Number(e.target.value) || 0)}
                    style={{
                      width: '60px',
                      background: '#090d16',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '4px',
                      padding: '2px 4px',
                      color: '#f8fafc',
                      fontSize: '0.75rem',
                      textAlign: 'right',
                      fontWeight: 700,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
