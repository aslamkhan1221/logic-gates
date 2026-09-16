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
  Check,
  Zap,
} from 'lucide-react';

import { formatPLCAddress, readTagValue } from '../../engine/plcEngine';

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
  theme?: 'light' | 'dark' | 'blueprint';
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
  theme = 'light',
}) => {
  const [editingTitleRungId, setEditingTitleRungId] = useState<string | null>(null);

  // Helper to map address to readable Allen-Bradley File:Word/Bit format (e.g. I:0/0, O:0/1, B:0/6, T:0/DN, C:0/DN)
  const formatTagAddress = (elem: PLCLadderElement) => {
    return formatPLCAddress(elem.address || elem.tag || 'I:0/0');
  };

  // Helper to check if tag is currently TRUE/1
  const getTagBooleanValue = (elem: PLCLadderElement): boolean => {
    return !!readTagValue(hardwareState, elem.address || elem.tag || '');
  };

  // Helper to render standard schematic ladder element
  const renderLadderElement = (elem: PLCLadderElement, rungId: string) => {
    const isEnergized = !!elem.isEnergized;
    const isInputContact = elem.category === 'contact' || ['NO', 'NC', 'RISING_EDGE', 'FALLING_EDGE'].includes(elem.type);
    const currentTagVal = getTagBooleanValue(elem);
    const displayAddress = formatTagAddress(elem);

    // 1. TIMER BLOCK (TON, TOF, TP, RTO)
    if (elem.category === 'timer' || ['TON', 'TOF', 'TP', 'RTO'].includes(elem.type)) {
      const tState = hardwareState.timers[(elem.address || 'T0').toUpperCase()];
      const pt = elem.presetTimeMs || tState?.PT || 8000;
      const et = tState?.ET || 0;
      const isDone = !!tState?.Q;
      const isTiming = !!tState?.TT;

      return (
        <div
          key={elem.id}
          onClick={(e) => {
            e.stopPropagation();
            onEditElement(elem);
          }}
          title="Click to configure Timer parameters"
          style={{
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            padding: '4px 0',
          }}
        >
          {/* Wire in */}
          <div style={{ width: '20px', height: '2px', background: isEnergized ? '#0284c7' : '#0f172a' }} />

          {/* Authentic RSLogix Block Box */}
          <div
            style={{
              width: '210px',
              background: '#ffffff',
              border: `2px solid ${isEnergized ? '#0284c7' : '#0f172a'}`,
              borderRadius: '2px',
              boxShadow: isEnergized ? '0 0 10px rgba(2, 132, 199, 0.4)' : '0 2px 6px rgba(0,0,0,0.08)',
              padding: '6px 10px',
              fontFamily: 'Consolas, monospace',
              fontSize: '0.75rem',
              color: '#0f172a',
              position: 'relative',
            }}
          >
            {/* Top Block Header */}
            <div style={{ textAlign: 'center', fontWeight: 900, fontSize: '0.82rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '3px', marginBottom: '5px' }}>
              {elem.type}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ color: '#0284c7', fontWeight: 800 }}>EN</span>
              <span style={{ fontWeight: 600 }}>{elem.tag || (elem.type === 'TON' ? 'Timer On-Delay' : 'Timer Off-Delay')}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ color: '#64748b' }}>Timer</span>
              <span style={{ fontWeight: 800, color: '#0284c7' }}>{elem.label || elem.address || 'T:0'}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ color: '#64748b' }}>Timer Base</span>
              <span style={{ fontWeight: 700 }}>{elem.timeBase || 0.1}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ color: '#64748b' }}>Preset</span>
              <span style={{ fontWeight: 800 }}>{Math.round(pt / 100)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #cbd5e1', paddingTop: '2px', marginTop: '3px' }}>
              <span style={{ color: '#64748b' }}>Accum</span>
              <span style={{ fontWeight: 900, color: isTiming ? '#ec4899' : isDone ? '#16a34a' : '#0f172a' }}>
                {Math.round(et / 100)}
              </span>
            </div>
          </div>

          {/* Wire out */}
          <div style={{ width: '20px', height: '2px', background: isDone || isTiming ? '#0284c7' : '#0f172a' }} />
        </div>
      );
    }

    // 2. COUNTER BLOCK (CTU, CTD)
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
          title="Click to configure Counter parameters"
          style={{
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            padding: '4px 0',
          }}
        >
          <div style={{ width: '20px', height: '2px', background: isEnergized ? '#0284c7' : '#0f172a' }} />

          <div
            style={{
              width: '180px',
              background: '#ffffff',
              border: `2px solid ${isEnergized ? '#a855f7' : '#0f172a'}`,
              borderRadius: '2px',
              boxShadow: isEnergized ? '0 0 10px rgba(168, 85, 247, 0.4)' : 'none',
              padding: '6px 10px',
              fontFamily: 'Consolas, monospace',
              fontSize: '0.75rem',
              color: '#0f172a',
            }}
          >
            <div style={{ textAlign: 'center', fontWeight: 900, fontSize: '0.82rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '3px', marginBottom: '5px' }}>
              {elem.type}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ color: '#a855f7', fontWeight: 800 }}>Counter</span>
              <span style={{ fontWeight: 800, color: '#0284c7' }}>{elem.label || elem.address || 'C:0'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ color: '#64748b' }}>Preset (PV)</span>
              <span style={{ fontWeight: 800 }}>{pv}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #cbd5e1', paddingTop: '2px' }}>
              <span style={{ color: '#64748b' }}>Accum (CV)</span>
              <span style={{ fontWeight: 900, color: isDone ? '#16a34a' : '#a855f7' }}>{cv}</span>
            </div>
          </div>

          <div style={{ width: '20px', height: '2px', background: isDone ? '#0284c7' : '#0f172a' }} />
        </div>
      );
    }

    // 3. STANDARD CONTACTS & COILS (Click to toggle input or configure)
    return (
      <div
        key={elem.id}
        onClick={(e) => {
          e.stopPropagation();
          if (isInputContact && (elem.address.startsWith('X') || elem.address.startsWith('I:') || displayAddress.startsWith('I:'))) {
            onToggleHardwareInput(elem.address || displayAddress);
          } else {
            onEditElement(elem);
          }
        }}
        title={isInputContact && (elem.address.startsWith('X') || displayAddress.startsWith('I:')) ? `👆 Click to Toggle ${displayAddress} (${currentTagVal ? 'HIGH / 1' : 'LOW / 0'})` : 'Click to configure'}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: 'pointer',
          padding: '2px 8px',
          userSelect: 'none',
          position: 'relative',
        }}
      >
        {/* Blue Address Annotation on Top (e.g. C:0.DN, B:0.6, I:0.1) */}
        <div style={{ marginBottom: '2px', textAlign: 'center' }}>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 800,
              fontFamily: 'Consolas, monospace',
              color: '#0284c7',
              letterSpacing: '0.5px',
            }}
          >
            {displayAddress}
          </span>
        </div>

        {/* Crisp Vector-like Schematic Graphic */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            position: 'relative',
            height: '32px',
          }}
        >
          {/* Leading Wire */}
          <div style={{ width: '14px', height: '2px', background: isEnergized ? '#0284c7' : '#0f172a' }} />

          {/* CONTACT NO: —| |— */}
          {elem.type === 'NO' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 2px' }}>
              <div style={{ width: '2px', height: '26px', background: isEnergized ? '#0284c7' : '#0f172a' }} />
              <div style={{ width: '2px', height: '26px', background: isEnergized ? '#0284c7' : '#0f172a' }} />
            </div>
          )}

          {/* CONTACT NC: —|/|— */}
          {elem.type === 'NC' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 2px', position: 'relative' }}>
              <div style={{ width: '2px', height: '26px', background: isEnergized ? '#0284c7' : '#0f172a' }} />
              {/* Diagonal Slash */}
              <div
                style={{
                  position: 'absolute',
                  left: '-2px',
                  top: '2px',
                  width: '16px',
                  height: '2px',
                  background: isEnergized ? '#0284c7' : '#0f172a',
                  transform: 'rotate(50deg)',
                  transformOrigin: 'center',
                }}
              />
              <div style={{ width: '2px', height: '26px', background: isEnergized ? '#0284c7' : '#0f172a' }} />
            </div>
          )}

          {/* PULSE P / N */}
          {elem.type === 'RISING_EDGE' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', padding: '0 2px' }}>
              <div style={{ width: '2px', height: '26px', background: '#0f172a' }} />
              <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#0284c7' }}>P</span>
              <div style={{ width: '2px', height: '26px', background: '#0f172a' }} />
            </div>
          )}
          {elem.type === 'FALLING_EDGE' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', padding: '0 2px' }}>
              <div style={{ width: '2px', height: '26px', background: '#0f172a' }} />
              <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#0284c7' }}>N</span>
              <div style={{ width: '2px', height: '26px', background: '#0f172a' }} />
            </div>
          )}

          {/* OUTPUT COILS: —( )— */}
          {elem.category === 'coil' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.25rem',
                fontWeight: 900,
                color: isEnergized ? '#0284c7' : '#0f172a',
                fontFamily: 'Consolas, monospace',
                letterSpacing: elem.type === 'COIL' ? '4px' : '1px',
                padding: '0 2px',
              }}
            >
              {elem.type === 'COIL' && '( )'}
              {elem.type === 'NEGATED_COIL' && '(/)'}
              {elem.type === 'SET_COIL' && '(S)'}
              {elem.type === 'RESET_COIL' && '(R)'}
              {elem.type === 'TOGGLE_COIL' && '(T)'}
              {elem.type === 'CTR_RESET' && '(RES)'}
            </div>
          )}

          {/* Trailing Wire */}
          <div style={{ width: '14px', height: '2px', background: isEnergized ? '#0284c7' : '#0f172a' }} />
        </div>
      </div>
    );
  };

  // Helper to render orthogonal Parallel Branches (RSLogix style)
  const renderParallelBranch = (branch: PLCParallelBranch, rungId: string) => {
    const isEnergized = !!branch.isEnergized;

    return (
      <div
        key={branch.id}
        style={{
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
          padding: '4px 0',
        }}
      >
        {/* Left Vertical Drop Rail */}
        <div
          style={{
            width: '12px',
            borderLeft: `2px solid ${isEnergized ? '#0284c7' : '#0f172a'}`,
            borderTop: `2px solid ${isEnergized ? '#0284c7' : '#0f172a'}`,
            borderBottom: `2px solid ${isEnergized ? '#0284c7' : '#0f172a'}`,
            alignSelf: 'stretch',
          }}
        />

        {/* Parallel Paths Stacked Vertically */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {branch.paths.map((path) => (
            <div
              key={path.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                position: 'relative',
              }}
            >
              {path.elements.map((elem) => renderLadderElement(elem, rungId))}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddElementToBranch(rungId, branch.id, path.id);
                }}
                title="Add element to this branch path"
                style={{
                  padding: '2px 4px',
                  background: 'transparent',
                  border: '1px dashed #cbd5e1',
                  borderRadius: '4px',
                  color: '#94a3b8',
                  fontSize: '0.65rem',
                  cursor: 'pointer',
                  marginLeft: '4px',
                }}
              >
                <Plus size={10} />
              </button>
            </div>
          ))}
        </div>

        {/* Right Vertical Join Rail */}
        <div
          style={{
            width: '12px',
            borderRight: `2px solid ${isEnergized ? '#0284c7' : '#0f172a'}`,
            borderTop: `2px solid ${isEnergized ? '#0284c7' : '#0f172a'}`,
            borderBottom: `2px solid ${isEnergized ? '#0284c7' : '#0f172a'}`,
            alignSelf: 'stretch',
          }}
        />
      </div>
    );
  };

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        background: theme === 'light' ? '#ffffff' : '#090d16',
        overflowY: 'auto',
        userSelect: 'none',
        position: 'relative',
      }}
    >
      {/* LADDER CANVAS DRAWING AREA */}
      <div style={{ flex: 1, padding: '24px 32px', position: 'relative' }}>
        {/* EMPTY STATE */}
        {rungs.length === 0 && (
          <div
            style={{
              padding: '40px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '300px',
            }}
          >
            <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0' }}>
              Ladder Logic Canvas is Empty
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', maxWidth: '460px', margin: '0 0 20px 0' }}>
              Click the button below to add your first rung, or choose a preloaded Allen-Bradley circuit from the palette!
            </p>
            <button
              onClick={onAddNewRung}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 24px',
                borderRadius: '8px',
                border: 'none',
                background: '#0284c7',
                color: '#fff',
                fontSize: '0.88rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(2, 132, 199, 0.3)',
              }}
            >
              <Plus size={16} />
              + Add First Rung
            </button>
          </div>
        )}

        {/* RUNGS LIST */}
        {rungs.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', position: 'relative' }}>
            {/* CONTINUOUS LEFT POWER RAIL */}
            <div
              style={{
                position: 'absolute',
                left: '26px',
                top: 0,
                bottom: 0,
                width: '3px',
                background: '#0f172a',
                zIndex: 1,
              }}
            />

            {rungs.map((rung, index) => {
              const isSelected = activeRungId === rung.id;
              const isPowerFlowing = !!rung.isPowerFlowing;

              return (
                <div
                  key={rung.id}
                  onClick={() => onSelectRung(rung.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    position: 'relative',
                    padding: '8px 0',
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(2, 132, 199, 0.03)' : 'transparent',
                    borderRadius: '8px',
                    transition: 'all 0.1s ease',
                  }}
                >
                  {/* RUNG NUMBER BADGE */}
                  <div
                    style={{
                      width: '26px',
                      paddingRight: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      fontFamily: 'Consolas, monospace',
                      fontSize: '0.85rem',
                      fontWeight: 900,
                      color: isPowerFlowing ? '#0284c7' : '#0f172a',
                      zIndex: 2,
                    }}
                  >
                    {index + 1}
                  </div>

                  {/* HORIZONTAL RUNG WIRE CONTAINER */}
                  <div
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      position: 'relative',
                      minHeight: '44px',
                      paddingLeft: '4px',
                    }}
                  >
                    {/* Left-Side Input Conditions */}
                    <div style={{ display: 'flex', alignItems: 'center', position: 'relative', zIndex: 2 }}>
                      {rung.items.length === 0 ? (
                        <div style={{ width: '40px', height: '2px', background: isPowerFlowing ? '#0284c7' : '#0f172a' }} />
                      ) : (
                        rung.items.map((item) => {
                          if ('isParallelBranch' in item && item.isParallelBranch) {
                            return renderParallelBranch(item, rung.id);
                          }
                          return renderLadderElement(item as PLCLadderElement, rung.id);
                        })
                      )}
                    </div>

                    {/* Connecting Conductor Wire */}
                    <div
                      style={{
                        flex: 1,
                        height: '2px',
                        background: isPowerFlowing ? '#0284c7' : '#0f172a',
                        minWidth: '20px',
                        boxShadow: isPowerFlowing ? '0 0 8px rgba(2, 132, 199, 0.5)' : 'none',
                      }}
                    />

                    {/* Right-Side Output Operations */}
                    <div style={{ display: 'flex', alignItems: 'center', position: 'relative', zIndex: 2 }}>
                      {rung.outputs.map((outElem) => renderLadderElement(outElem, rung.id))}
                    </div>
                  </div>

                  {/* Rung Hover Action Bar */}
                  {isSelected && (
                    <div
                      style={{
                        position: 'absolute',
                        right: '-8px',
                        top: '-14px',
                        display: 'flex',
                        gap: '4px',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '2px 4px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        zIndex: 10,
                      }}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAddElementToRung(rung.id, 'NO', 'contact');
                        }}
                        title="Add NO Contact [ ]"
                        style={rungActionButtonStyle}
                      >
                        +[ ]
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAddElementToRung(rung.id, 'NC', 'contact');
                        }}
                        title="Add NC Contact [/]"
                        style={rungActionButtonStyle}
                      >
                        +[/]
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddParallelBranchToRung(rung.id);
                        }}
                        title="Add Parallel Branch"
                        style={rungActionButtonStyle}
                      >
                        +Branch
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAddElementToRung(rung.id, 'COIL', 'coil');
                        }}
                        title="Add Output Coil ( )"
                        style={rungActionButtonStyle}
                      >
                        +( )
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateRung(rung.id);
                        }}
                        title="Duplicate Rung"
                        style={rungActionButtonStyle}
                      >
                        <Copy size={11} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRung(rung.id);
                        }}
                        title="Delete Rung"
                        style={{ ...rungActionButtonStyle, color: '#dc2626' }}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* ADD RUNG BUTTON */}
            <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
              <button
                onClick={onAddNewRung}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 16px',
                  background: '#f8fafc',
                  border: '1px dashed #94a3b8',
                  borderRadius: '6px',
                  color: '#0284c7',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Plus size={14} />
                + Add Rung #{rungs.length + 1}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const rungActionButtonStyle: React.CSSProperties = {
  padding: '2px 6px',
  background: '#f1f5f9',
  border: '1px solid #e2e8f0',
  borderRadius: '4px',
  color: '#0284c7',
  fontSize: '0.65rem',
  fontWeight: 800,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
