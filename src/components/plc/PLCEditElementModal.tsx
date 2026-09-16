import React, { useState } from 'react';
import type { PLCLadderElement, PLCElementType } from '../../types/plc';
import { X, Trash2, Check, Sliders, Zap, Tag, Clock, Hash, Scale, Calculator } from 'lucide-react';

import { formatPLCAddress } from '../../engine/plcEngine';

interface Props {
  element: PLCLadderElement | null;
  onSave: (updated: PLCLadderElement) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const PLCEditElementModal: React.FC<Props> = ({
  element,
  onSave,
  onDelete,
  onClose,
}) => {
  if (!element) return null;

  const [tag, setTag] = useState(element.tag || '');
  const [address, setAddress] = useState(formatPLCAddress(element.address || ''));
  const [label, setLabel] = useState(element.label || '');
  const [type, setType] = useState<PLCElementType>(element.type);
  const [presetTimeMs, setPresetTimeMs] = useState<number>(element.presetTimeMs || 3000);
  const [presetCount, setPresetCount] = useState<number>(element.presetCount || 5);
  const [sourceA, setSourceA] = useState(element.sourceA || 'D0');
  const [sourceB, setSourceB] = useState(element.sourceB || '0');
  const [destination, setDestination] = useState(element.destination || 'D0');

  const handleSave = () => {
    const formattedAddr = formatPLCAddress(address.trim() || element.address);
    onSave({
      ...element,
      type,
      tag: tag.trim() || formattedAddr,
      address: formattedAddr,
      label: label.trim(),
      presetTimeMs: element.category === 'timer' ? Number(presetTimeMs) : undefined,
      presetCount: element.category === 'counter' ? Number(presetCount) : undefined,
      sourceA: element.category === 'comparator' || element.category === 'math' ? sourceA : undefined,
      sourceB: element.category === 'comparator' || element.category === 'math' ? sourceB : undefined,
      destination: element.category === 'math' ? destination : undefined,
    });
    onClose();
  };

  // Pre-configured File:Word/Bit address recommendations (Allen-Bradley Standard)
  const inputAddresses = ['I:0/0', 'I:0/1', 'I:0/2', 'I:0/3', 'I:0/4', 'I:0/5', 'I:0/6', 'I:0/7'];
  const outputAddresses = ['O:0/0', 'O:0/1', 'O:0/2', 'O:0/3', 'O:0/4', 'O:0/5', 'O:0/6', 'O:0/7'];
  const memoryAddresses = ['B:0/0', 'B:0/1', 'B:0/2', 'B:0/3', 'B:0/4', 'B:0/5', 'B:0/6', 'B:0/7'];
  const timerAddresses = ['T:0/DN', 'T:1/DN', 'T:2/DN', 'T:3/DN', 'T:0/TT', 'T:1/TT', 'T:0/EN'];
  const counterAddresses = ['C:0/DN', 'C:1/DN', 'C:2/DN', 'C:3/DN', 'C:0/CU'];

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      <div style={{
        width: '460px',
        maxHeight: '90vh',
        background: '#0f172a',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        borderRadius: '16px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 30px rgba(56, 189, 248, 0.15)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(30, 41, 59, 0.5)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Sliders size={18} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc' }}>
                Configure Element: {element.label || element.type}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                Category: <span style={{ color: '#38bdf8', fontWeight: 700 }}>{element.category.toUpperCase()}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
          {/* Quick Contact Type Switcher */}
          {element.category === 'contact' && (
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', marginBottom: '6px', display: 'block' }}>
                Contact Type
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '6px' }}>
                {[
                  { id: 'NO', label: 'NO —[ ]—' },
                  { id: 'NC', label: 'NC —[/]—' },
                  { id: 'RISING_EDGE', label: 'Edge —[P]—' },
                  { id: 'FALLING_EDGE', label: 'Edge —[N]—' },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setType(c.id as PLCElementType)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: type === c.id ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                      background: type === c.id ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                      color: type === c.id ? '#38bdf8' : '#94a3b8',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Coil Type Switcher */}
          {element.category === 'coil' && (
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', marginBottom: '6px', display: 'block' }}>
                Coil Action Type
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                {[
                  { id: 'COIL', label: 'Out —( )—' },
                  { id: 'NEGATED_COIL', label: 'Inv —(/)—' },
                  { id: 'SET_COIL', label: 'Set —(S)—' },
                  { id: 'RESET_COIL', label: 'Reset —(R)—' },
                  { id: 'TOGGLE_COIL', label: 'Toggle —(T)—' },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setType(c.id as PLCElementType)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: type === c.id ? '1px solid #eab308' : '1px solid rgba(255,255,255,0.1)',
                      background: type === c.id ? 'rgba(234, 179, 8, 0.15)' : 'rgba(255,255,255,0.03)',
                      color: type === c.id ? '#eab308' : '#94a3b8',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Address / Variable Binding */}
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Zap size={14} color="#38bdf8" />
              PLC Address / Memory Tag
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value.toUpperCase())}
              placeholder="e.g. X0, Y0, M0, T0.DN, C0.DN, D0"
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#38bdf8',
                fontFamily: 'Consolas, monospace',
                fontSize: '0.9rem',
                fontWeight: 800,
                outline: 'none',
              }}
            />
            {/* Address Quick Chips */}
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '6px' }}>
              {(element.category === 'contact' ? [...inputAddresses, ...outputAddresses, ...memoryAddresses, ...timerAddresses, ...counterAddresses] : element.category === 'coil' ? [...outputAddresses, ...memoryAddresses] : []).slice(0, 10).map((chip) => (
                <button
                  key={chip}
                  onClick={() => setAddress(chip)}
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: address === chip ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                    color: address === chip ? '#38bdf8' : '#94a3b8',
                    fontSize: '0.68rem',
                    cursor: 'pointer',
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Tag Name & Label */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Tag size={14} color="#a855f7" />
                Tag Variable Name
              </label>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="e.g. Start_Button"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#f8fafc',
                  fontSize: '0.8rem',
                  outline: 'none',
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', marginBottom: '6px', display: 'block' }}>
                Descriptive Label
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Green PB (NO)"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#f8fafc',
                  fontSize: '0.8rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Timer Settings (TON / TOF / TP / RTO) */}
          {element.category === 'timer' && (
            <div style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'rgba(236, 72, 153, 0.08)',
              border: '1px solid rgba(236, 72, 153, 0.25)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                <Clock size={16} color="#ec4899" />
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f472b6' }}>
                  Timer Preset Time (PT)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="number"
                  min="100"
                  step="500"
                  value={presetTimeMs}
                  onChange={(e) => setPresetTimeMs(Math.max(100, Number(e.target.value)))}
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: '6px',
                    background: '#0f172a',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#f8fafc',
                    fontWeight: 700,
                  }}
                />
                <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>
                  ms ({(presetTimeMs / 1000).toFixed(1)}s)
                </span>
              </div>
              <div style={{ display: 'flex', gap: '4px', marginTop: '8px' }}>
                {[1000, 2000, 3000, 5000, 10000].map((t) => (
                  <button
                    key={t}
                    onClick={() => setPresetTimeMs(t)}
                    style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: presetTimeMs === t ? '#ec4899' : 'rgba(255,255,255,0.06)',
                      border: 'none',
                      color: '#fff',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t / 1000}s
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Counter Settings (CTU / CTD) */}
          {element.category === 'counter' && (
            <div style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'rgba(168, 85, 247, 0.08)',
              border: '1px solid rgba(168, 85, 247, 0.25)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                <Hash size={16} color="#c084fc" />
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#c084fc' }}>
                  Counter Preset Target Value (PV)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="number"
                  min="1"
                  value={presetCount}
                  onChange={(e) => setPresetCount(Math.max(1, Number(e.target.value)))}
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: '6px',
                    background: '#0f172a',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#f8fafc',
                    fontWeight: 700,
                  }}
                />
                <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>
                  Pulses
                </span>
              </div>
              <div style={{ display: 'flex', gap: '4px', marginTop: '8px' }}>
                {[3, 5, 10, 20, 50].map((c) => (
                  <button
                    key={c}
                    onClick={() => setPresetCount(c)}
                    style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: presetCount === c ? '#a855f7' : 'rgba(255,255,255,0.06)',
                      border: 'none',
                      color: '#fff',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {c} items
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Comparators & Math Parameters */}
          {(element.category === 'comparator' || element.category === 'math') && (
            <div style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {element.category === 'comparator' ? <Scale size={16} color="#10b981" /> : <Calculator size={16} color="#f97316" />}
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#34d399' }}>
                  Operands & Registers
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Source A</label>
                  <input
                    type="text"
                    value={sourceA}
                    onChange={(e) => setSourceA(e.target.value.toUpperCase())}
                    style={{ width: '100%', padding: '6px', borderRadius: '6px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Source B</label>
                  <input
                    type="text"
                    value={sourceB}
                    onChange={(e) => setSourceB(e.target.value.toUpperCase())}
                    style={{ width: '100%', padding: '6px', borderRadius: '6px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }}
                  />
                </div>
              </div>
              {element.category === 'math' && (
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Destination Register (Dest)</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value.toUpperCase())}
                    style={{ width: '100%', padding: '6px', borderRadius: '6px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{
          padding: '14px 20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(30, 41, 59, 0.5)',
        }}>
          <button
            onClick={() => {
              onDelete(element.id);
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              background: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Trash2 size={15} />
            Delete Element
          </button>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={onClose}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'transparent',
                color: '#94a3b8',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                color: '#fff',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.4)',
              }}
            >
              <Check size={16} />
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
