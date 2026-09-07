import React, { useState } from 'react';
import type {
  PLCRung,
  PLCLadderElement,
  PLCParallelBranch,
  PLCHardwareState,
  PLCElementType,
} from '../../types/plc';
import {
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Edit2,
  Sliders,
} from 'lucide-react';

interface Props {
  rungs: PLCRung[];
  hardwareState: PLCHardwareState;
  activeRungId: string | null;
  onSelectRung: (id: string) => void;
  onUpdateRung: (rung: PLCRung) => void;
  onDeleteRung: (id: string) => void;
  onDuplicateRung: (id: string) => void;
  onMoveRung: (id: string, direction: 'up' | 'down') => void;
  onAddNewRung: () => void;
  onClearAll: () => void;
  onEditElement: (elem: PLCLadderElement) => void;
  onAddParallelBranchToRung: (rungId: string) => void;
  onAddElementToBranch: (rungId: string, branchId: string, pathId: string) => void;
  onToggleHardwareInput: (address: string) => void;
  onQuickAddElementToRung: (rungId: string, type: PLCElementType, category: string) => void;
}

export const PLCLadderCanvas: React.FC<Props> = ({
  rungs,
  hardwareState,
  activeRungId,
  onSelectRung,
  onUpdateRung,
  onDeleteRung,
  onDuplicateRung,
  onMoveRung,
  onAddNewRung,
  onClearAll,
  onEditElement,
  onAddParallelBranchToRung,
  onAddElementToBranch,
  onToggleHardwareInput,
  onQuickAddElementToRung,
}) => {
  const [editingTitleRungId, setEditingTitleRungId] = useState<string | null>(null);

  // Helper to generate Plain English Rung Explanation
  const getRungExplanation = (rung: PLCRung): { status: 'flowing' | 'blocked'; text: string } => {
    if (!rung.isEnabled) {
      return { status: 'blocked', text: '⏸️ Rung is disabled. Click the power switch on the right to enable.' };
    }

    if (rung.isPowerFlowing) {
      const activeOutputs = rung.outputs.map((o) => `${o.label || o.tag} (${o.address})`).join(', ');
      return {
        status: 'flowing',
        text: `⚡ POWER FLOWING: All series contacts are conductive! Actuator(s) [${activeOutputs || 'Coil'}] are ENERGIZED!`,
      };
    }

    // Find the first blocked element
    for (const item of rung.items) {
      if ('isParallelBranch' in item && item.isParallelBranch) {
        if (!item.isEnergized) {
          return {
            status: 'blocked',
            text: '🔴 Power blocked at Parallel Branch: None of the parallel paths are conductive. Click a switch to close it.',
          };
        }
      } else {
        const elem = item as PLCLadderElement;
        if (!elem.isEnergized) {
          if (elem.type === 'NO') {
            return {
              status: 'blocked',
              text: `🔴 Power blocked at [${elem.label || elem.tag} (${elem.address})]: NO Contact is OPEN because ${elem.address} is 0. 👆 Click on it to close!`,
            };
          } else if (elem.type === 'NC') {
            return {
              status: 'blocked',
              text: `🔴 Power blocked at [${elem.label || elem.tag} (${elem.address})]: NC Contact is TRIPPED because ${elem.address} is 1. 👆 Click to release!`,
            };
          }
        }
      }
    }

    return {
      status: 'blocked',
      text: '🔴 Circuit is open. Toggle input contacts or check interlocking conditions.',
    };
  };

  // Helper to render individual Contact / Comparator element
  const renderLadderElement = (elem: PLCLadderElement, _rungId?: string) => {
    const isEnergized = !!elem.isEnergized;
    const isInputContact = elem.category === 'contact';
    const currentTagVal = hardwareState.inputs[elem.address] !== undefined 
      ? hardwareState.inputs[elem.address] 
      : hardwareState.outputs[elem.address] !== undefined 
      ? hardwareState.outputs[elem.address] 
      : false;

    // Element category styling
    let symbolBg = isEnergized ? 'rgba(34, 197, 94, 0.25)' : 'rgba(15, 23, 42, 0.85)';
    let symbolBorder = isEnergized ? '#22c55e' : 'rgba(255, 255, 255, 0.18)';
    let symbolColor = isEnergized ? '#4ade80' : '#cbd5e1';

    if (elem.category === 'coil') {
      symbolBg = isEnergized ? 'rgba(234, 179, 8, 0.3)' : 'rgba(15, 23, 42, 0.85)';
      symbolBorder = isEnergized ? '#eab308' : 'rgba(255, 255, 255, 0.18)';
      symbolColor = isEnergized ? '#fde047' : '#cbd5e1';
    }

    // Function Block for Timers
    if (elem.category === 'timer' || ['TON', 'TOF', 'TP', 'RTO'].includes(elem.type)) {
      const tState = hardwareState.timers[(elem.address || 'T0').toUpperCase()];
      const pt = elem.presetTimeMs || tState?.PT || 3000;
      const et = tState?.ET || 0;
      const progress = Math.min(100, Math.round((et / pt) * 100));
      const isDone = !!tState?.Q;

      return (
        <div
          key={elem.id}
          onClick={(e) => {
            e.stopPropagation();
            onEditElement(elem);
          }}
          title="Click to configure timer preset time"
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            cursor: 'pointer',
            padding: '4px 6px',
          }}
        >
          <div style={{
            width: '130px',
            background: isEnergized ? 'rgba(236, 72, 153, 0.2)' : 'rgba(15, 23, 42, 0.95)',
            border: `1.5px solid ${isDone ? '#ec4899' : isEnergized ? '#f472b6' : 'rgba(236, 72, 153, 0.4)'}`,
            borderRadius: '10px',
            padding: '8px 10px',
            boxShadow: isEnergized ? '0 0 16px rgba(236, 72, 153, 0.35)' : 'none',
            transition: 'all 0.15s ease',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 900, color: '#ec4899' }}>{elem.type}</span>
              <span style={{ fontSize: '0.68rem', fontFamily: 'Consolas, monospace', color: '#f8fafc', fontWeight: 800 }}>{elem.address}</span>
            </div>
            <div style={{ fontSize: '0.65rem', color: '#cbd5e1', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {elem.tag}
            </div>

            {/* Progress Bar */}
            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', margin: '5px 0', overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: isDone ? '#22c55e' : '#ec4899', transition: 'width 0.05s linear' }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: '#94a3b8' }}>
              <span>ET: {(et / 1000).toFixed(1)}s</span>
              <span>PT: {(pt / 1000).toFixed(1)}s</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', marginTop: '4px' }}>
              <span style={{ fontSize: '0.6rem', color: isDone ? '#4ade80' : '#94a3b8', fontWeight: 800 }}>
                {isDone ? 'DONE (1)' : 'TIMING...'}
              </span>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: isDone ? '#22c55e' : '#475569',
                boxShadow: isDone ? '0 0 8px #22c55e' : 'none',
              }} />
            </div>
          </div>
        </div>
      );
    }

    // Function Block for Counters
    if (elem.category === 'counter' || ['CTU', 'CTD', 'CTUD'].includes(elem.type)) {
      const cState = hardwareState.counters[(elem.address || 'C0').toUpperCase()];
      const pv = elem.presetCount || cState?.PV || 5;
      const cv = cState?.CV || 0;
      const isDone = !!cState?.Q;

      return (
        <div
          key={elem.id}
          onClick={(e) => {
            e.stopPropagation();
            onEditElement(elem);
          }}
          title="Click to configure counter preset target"
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            cursor: 'pointer',
            padding: '4px 6px',
          }}
        >
          <div style={{
            width: '125px',
            background: isEnergized ? 'rgba(168, 85, 247, 0.2)' : 'rgba(15, 23, 42, 0.95)',
            border: `1.5px solid ${isDone ? '#a855f7' : isEnergized ? '#c084fc' : 'rgba(168, 85, 247, 0.4)'}`,
            borderRadius: '10px',
            padding: '8px 10px',
            boxShadow: isEnergized ? '0 0 16px rgba(168, 85, 247, 0.35)' : 'none',
            transition: 'all 0.15s ease',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 900, color: '#a855f7' }}>{elem.type}</span>
              <span style={{ fontSize: '0.68rem', fontFamily: 'Consolas, monospace', color: '#f8fafc', fontWeight: 800 }}>{elem.address}</span>
            </div>
            <div style={{ fontSize: '0.65rem', color: '#cbd5e1', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {elem.tag}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '0.68rem' }}>
              <span style={{ color: '#c084fc', fontWeight: 900 }}>CV: {cv}</span>
              <span style={{ color: '#94a3b8' }}>PV: {pv}</span>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: isDone ? '#22c55e' : '#475569',
                boxShadow: isDone ? '0 0 8px #22c55e' : 'none',
              }} />
            </div>
          </div>
        </div>
      );
    }

    // Direct Interactive Relay Contact / Coil with CLICK-TO-TOGGLE
    return (
      <div
        key={elem.id}
        onClick={(e) => {
          e.stopPropagation();
          if (isInputContact && elem.address.startsWith('X')) {
            // Direct 1-click interactive switch toggle!
            onToggleHardwareInput(elem.address);
          } else {
            // Open settings
            onEditElement(elem);
          }
        }}
        title={isInputContact && elem.address.startsWith('X') ? `👆 Click to Toggle ${elem.address} (${currentTagVal ? 'ON' : 'OFF'})` : 'Click to configure'}
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: 'pointer',
          padding: '2px 4px',
          userSelect: 'none',
          transition: 'transform 0.1s ease',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.06)')}
        onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
      >
        {/* Top Tag & Address Annotation */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: '4px',
          gap: '1px',
        }}>
          <span style={{
            fontSize: '0.68rem',
            fontFamily: 'Consolas, monospace',
            fontWeight: 900,
            color: isEnergized ? '#38bdf8' : '#cbd5e1',
            background: 'rgba(15, 23, 42, 0.95)',
            padding: '1px 6px',
            borderRadius: '4px',
            border: `1px solid ${isEnergized ? '#38bdf8' : 'rgba(255,255,255,0.1)'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}>
            {elem.address || 'X0'}
            <span style={{
              fontSize: '0.55rem',
              color: currentTagVal ? '#22c55e' : '#94a3b8',
              fontWeight: 900,
            }}>
              [{currentTagVal ? '1' : '0'}]
            </span>
          </span>
          <span style={{
            fontSize: '0.65rem',
            color: '#e2e8f0',
            fontWeight: 700,
            maxWidth: '90px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {elem.tag || elem.label}
          </span>
        </div>

        {/* Industrial Schematic Symbol Display */}
        <div style={{
          width: '64px',
          height: '36px',
          background: symbolBg,
          border: `2px solid ${symbolBorder}`,
          borderRadius: elem.category === 'coil' ? '18px' : '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Consolas, monospace',
          fontSize: '0.9rem',
          fontWeight: 900,
          color: symbolColor,
          boxShadow: isEnergized ? `0 0 16px ${symbolBorder}` : 'none',
          transition: 'all 0.15s ease',
          letterSpacing: '1px',
          position: 'relative',
        }}>
          {elem.type === 'NO' && '—[ ]—'}
          {elem.type === 'NC' && '—[/]—'}
          {elem.type === 'RISING_EDGE' && '—[P]—'}
          {elem.type === 'FALLING_EDGE' && '—[N]—'}
          {elem.type === 'COIL' && '—( )—'}
          {elem.type === 'NEGATED_COIL' && '—(/)—'}
          {elem.type === 'SET_COIL' && '—(S)—'}
          {elem.type === 'RESET_COIL' && '—(R)—'}
          {elem.type === 'TOGGLE_COIL' && '—(T)—'}
          {elem.type === 'CTR_RESET' && '—(RES)—'}

          {/* Quick Settings Gear on Hover */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEditElement(elem);
            }}
            title="Configure Properties"
            style={{
              position: 'absolute',
              top: '-8px',
              right: '-8px',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              background: '#0284c7',
              border: '1px solid #fff',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '0.6rem',
            }}
          >
            <Sliders size={10} />
          </button>
        </div>

        {/* Click Hint for Input Contacts */}
        {isInputContact && elem.address.startsWith('X') && (
          <span style={{
            fontSize: '0.55rem',
            color: '#38bdf8',
            fontWeight: 800,
            marginTop: '3px',
            background: 'rgba(56, 189, 248, 0.15)',
            padding: '1px 4px',
            borderRadius: '3px',
          }}>
            👆 TOGGLE
          </span>
        )}
      </div>
    );
  };

  // Helper to render Parallel Branch
  const renderParallelBranch = (branch: PLCParallelBranch, rungId: string) => {
    const isEnergized = !!branch.isEnergized;

    return (
      <div
        key={branch.id}
        style={{
          display: 'flex',
          alignItems: 'center',
          margin: '0 4px',
          position: 'relative',
        }}
      >
        {/* Left Branch Split Bus */}
        <div style={{
          width: '14px',
          borderLeft: `3px solid ${isEnergized ? '#38bdf8' : '#475569'}`,
          borderTop: `3px solid ${isEnergized ? '#38bdf8' : '#475569'}`,
          borderBottom: `3px solid ${isEnergized ? '#38bdf8' : '#475569'}`,
          borderRadius: '6px 0 0 6px',
          alignSelf: 'stretch',
          marginRight: '-1px',
          boxShadow: isEnergized ? '-2px 0 8px rgba(56, 189, 248, 0.5)' : 'none',
        }} />

        {/* Branch Parallel Paths */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '8px 0',
        }}>
          {branch.paths.map((path, pIdx) => (
            <div
              key={path.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: 'rgba(30, 41, 59, 0.5)',
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px dashed rgba(255,255,255,0.15)',
                position: 'relative',
              }}
            >
              <span style={{ fontSize: '0.6rem', color: '#38bdf8', fontWeight: 900 }}>Path {pIdx + 1}</span>
              {path.elements.map((elem) => renderLadderElement(elem, rungId))}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddElementToBranch(rungId, branch.id, path.id);
                }}
                title="Add series contact to this path"
                style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  background: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: '#38bdf8',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                +
              </button>
            </div>
          ))}
        </div>

        {/* Right Branch Merge Bus */}
        <div style={{
          width: '14px',
          borderRight: `3px solid ${isEnergized ? '#38bdf8' : '#475569'}`,
          borderTop: `3px solid ${isEnergized ? '#38bdf8' : '#475569'}`,
          borderBottom: `3px solid ${isEnergized ? '#38bdf8' : '#475569'}`,
          borderRadius: '0 6px 6px 0',
          alignSelf: 'stretch',
          marginLeft: '-1px',
          boxShadow: isEnergized ? '2px 0 8px rgba(56, 189, 248, 0.5)' : 'none',
        }} />
      </div>
    );
  };

  return (
    <div style={{
      flex: 1,
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: '#090d16',
      overflow: 'hidden',
      userSelect: 'none',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      {/* Top Canvas Bar */}
      <div style={{
        padding: '10px 16px',
        background: 'rgba(15, 23, 42, 0.95)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 900, color: '#f8fafc' }}>
            Interactive Ladder Diagram (LAD)
          </span>
          <span style={{
            fontSize: '0.68rem',
            padding: '2px 8px',
            borderRadius: '6px',
            background: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            color: '#38bdf8',
            fontWeight: 800,
          }}>
            💡 Tip: Click any contact directly to toggle electricity!
          </span>
        </div>

        {/* Header Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Delete / Clear All Screen Button */}
          <button
            onClick={onClearAll}
            title="Clear all rungs and reset simulation screen"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              background: 'rgba(239, 68, 68, 0.12)',
              color: '#f87171',
              fontSize: '0.75rem',
              fontWeight: 800,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Trash2 size={14} />
            Delete / Clear Screen
          </button>

          {/* Quick Add Rung */}
          <button
            onClick={onAddNewRung}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '8px',
              border: 'none',
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              color: '#fff',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.4)',
            }}
          >
            <Plus size={15} />
            + Add New Rung
          </button>
        </div>
      </div>

      {/* Rungs List with Live Explanation Banners */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        background: 'radial-gradient(ellipse at top, #0f172a 0%, #090d16 100%)',
      }}>
        {rungs.length === 0 && (
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '60px 20px',
            color: '#94a3b8',
            textAlign: 'center',
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '20px',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
              color: '#38bdf8',
            }}>
              <Plus size={32} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#f8fafc', margin: '0 0 6px 0' }}>
              Ladder Logic Diagram is Empty
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', maxWidth: '400px', lineHeight: 1.5, margin: '0 0 20px 0' }}>
              Click <strong>+ Add New Rung</strong> to start building your own ladder circuit from scratch, or choose an industrial preset from the top dropdown.
            </p>
            <button
              onClick={onAddNewRung}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 24px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                color: '#fff',
                fontSize: '0.88rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(2, 132, 199, 0.4)',
              }}
            >
              <Plus size={18} />
              + Add First Rung
            </button>
          </div>
        )}

        {rungs.map((rung, index) => {
          const isSelected = activeRungId === rung.id;
          const isPowerFlowing = !!rung.isPowerFlowing;
          const explanation = getRungExplanation(rung);

          return (
            <div
              key={rung.id}
              onClick={() => onSelectRung(rung.id)}
              style={{
                borderRadius: '14px',
                background: isSelected ? 'rgba(30, 41, 59, 0.85)' : 'rgba(15, 23, 42, 0.7)',
                border: isSelected ? '1.5px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: isSelected ? '0 8px 24px rgba(56, 189, 248, 0.2)' : '0 4px 12px rgba(0,0,0,0.4)',
                transition: 'all 0.2s ease',
                overflow: 'hidden',
              }}
            >
              {/* Rung Header Bar */}
              <div style={{
                padding: '8px 14px',
                background: 'rgba(15, 23, 42, 0.9)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{
                    fontSize: '0.74rem',
                    fontWeight: 900,
                    fontFamily: 'Consolas, monospace',
                    color: isPowerFlowing ? '#38bdf8' : '#94a3b8',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: isPowerFlowing ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${isPowerFlowing ? 'rgba(56,189,248,0.4)' : 'transparent'}`,
                  }}>
                    RUNG #{index}
                  </span>

                  {editingTitleRungId === rung.id ? (
                    <input
                      type="text"
                      value={rung.title || ''}
                      autoFocus
                      onBlur={() => setEditingTitleRungId(null)}
                      onChange={(e) => onUpdateRung({ ...rung, title: e.target.value })}
                      style={{
                        background: '#090d16',
                        border: '1px solid #38bdf8',
                        color: '#f8fafc',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                      }}
                    />
                  ) : (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTitleRungId(rung.id);
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                    >
                      <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f1f5f9' }}>
                        {rung.title || `Rung ${index} Logic`}
                      </span>
                      <Edit2 size={12} color="#64748b" />
                    </div>
                  )}
                </div>

                {/* Quick Add Buttons on Rung */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAddElementToRung(rung.id, 'NO', 'contact');
                    }}
                    title="Quick Add NO Contact"
                    style={{ padding: '3px 7px', borderRadius: '4px', background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)', color: '#38bdf8', fontSize: '0.65rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    + NO [ ]
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAddElementToRung(rung.id, 'NC', 'contact');
                    }}
                    title="Quick Add NC Contact"
                    style={{ padding: '3px 7px', borderRadius: '4px', background: 'rgba(244,114,182,0.1)', border: '1px solid rgba(244,114,182,0.3)', color: '#f472b6', fontSize: '0.65rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    + NC [/]
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAddElementToRung(rung.id, 'COIL', 'coil');
                    }}
                    title="Quick Add Output Coil"
                    style={{ padding: '3px 7px', borderRadius: '4px', background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.3)', color: '#fde047', fontSize: '0.65rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    + Coil ( )
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddParallelBranchToRung(rung.id);
                    }}
                    title="Add Parallel OR Branch"
                    style={{ padding: '3px 7px', borderRadius: '4px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399', fontSize: '0.65rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    + Branch
                  </button>

                  <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.1)', margin: '0 4px' }} />

                  {/* Enable Switch */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateRung({ ...rung, isEnabled: !rung.isEnabled });
                    }}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '4px',
                      border: 'none',
                      background: rung.isEnabled ? '#10b981' : '#ef4444',
                      color: '#fff',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {rung.isEnabled ? 'ACTIVE' : 'OFF'}
                  </button>

                  {/* Move Up/Down/Delete */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveRung(rung.id, 'up');
                    }}
                    disabled={index === 0}
                    style={{ padding: '3px', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    <ChevronUp size={13} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveRung(rung.id, 'down');
                    }}
                    disabled={index === rungs.length - 1}
                    style={{ padding: '3px', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    <ChevronDown size={13} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateRung(rung.id);
                    }}
                    title="Duplicate Rung"
                    style={{ padding: '3px', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRung(rung.id);
                    }}
                    style={{ padding: '3px', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Rung Schematic Wire Layout with Left & Right Power Rails */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                padding: '24px 16px',
                position: 'relative',
                minHeight: '110px',
              }}>
                {/* LEFT POWER RAIL (+24VDC / LIVE) */}
                <div style={{
                  width: '10px',
                  alignSelf: 'stretch',
                  background: 'linear-gradient(180deg, #38bdf8, #0284c7)',
                  borderRadius: '4px',
                  boxShadow: '0 0 14px rgba(56, 189, 248, 0.9)',
                  position: 'relative',
                  flexShrink: 0,
                }}>
                  <span style={{
                    position: 'absolute',
                    top: '-16px',
                    left: '-4px',
                    fontSize: '0.58rem',
                    fontWeight: 900,
                    color: '#38bdf8',
                  }}>
                    +24V
                  </span>
                </div>

                {/* Main Horizontal Conductor Wire Line */}
                <div style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  position: 'relative',
                  padding: '0 12px',
                }}>
                  {/* Glowing Wire Background Bar with Animated Electrons */}
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    height: '3px',
                    background: isPowerFlowing ? '#38bdf8' : '#334155',
                    boxShadow: isPowerFlowing ? '0 0 10px #38bdf8, 0 0 20px rgba(56, 189, 248, 0.5)' : 'none',
                    zIndex: 1,
                  }} />

                  {/* Left-Side Input Conditions */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    position: 'relative',
                    zIndex: 2,
                    background: '#090d16',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}>
                    {rung.items.length === 0 ? (
                      <span style={{ fontSize: '0.72rem', color: '#64748b', fontStyle: 'italic', padding: '0 8px' }}>
                        [Direct Connection / Continuous Power]
                      </span>
                    ) : (
                      rung.items.map((item) => {
                        if ('isParallelBranch' in item && item.isParallelBranch) {
                          return renderParallelBranch(item, rung.id);
                        } else {
                          return renderLadderElement(item as PLCLadderElement, rung.id);
                        }
                      })
                    )}
                  </div>

                  {/* Right-Side Output Operations */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    position: 'relative',
                    zIndex: 2,
                    background: '#090d16',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}>
                    {rung.outputs.map((outElem) => renderLadderElement(outElem, rung.id))}
                  </div>
                </div>

                {/* RIGHT POWER RAIL (0V / NEUTRAL) */}
                <div style={{
                  width: '10px',
                  alignSelf: 'stretch',
                  background: 'linear-gradient(180deg, #94a3b8, #64748b)',
                  borderRadius: '4px',
                  boxShadow: '0 0 10px rgba(148, 163, 184, 0.5)',
                  position: 'relative',
                  flexShrink: 0,
                }}>
                  <span style={{
                    position: 'absolute',
                    top: '-16px',
                    right: '-2px',
                    fontSize: '0.58rem',
                    fontWeight: 900,
                    color: '#94a3b8',
                  }}>
                    0V
                  </span>
                </div>
              </div>

              {/* DYNAMIC PLAIN-ENGLISH RUNG EXPLANATION BAR */}
              <div style={{
                padding: '8px 14px',
                background: isPowerFlowing ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.08)',
                borderTop: `1px solid ${isPowerFlowing ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.2)'}`,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.74rem',
                fontWeight: 700,
                color: isPowerFlowing ? '#4ade80' : '#fca5a5',
              }}>
                {explanation.text}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
