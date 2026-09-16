import React, { useState } from 'react';
import type {
  PLCElementType,
  PLCElementCategory,
  PLCLadderElement,
  PLCRunMode,
} from '../../types/plc';
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Scale,
  Clock,
  Binary,
  Calculator,
  Repeat,
  Star,
  Plus,
  Lock,
  Zap,
} from 'lucide-react';

interface Props {
  onInsertElement: (element: PLCLadderElement) => void;
  onAddParallelBranch: () => void;
  runMode?: PLCRunMode;
  onToggleRunMode?: () => void;
  onSingleStep?: () => void;
  onReset?: () => void;
  onSelectPreset?: (presetId: string) => void;
}

type PaletteTab = 'ladder' | 'compare' | 'timers' | 'logic' | 'math' | 'move' | 'presets';

export const PLCComponentPalette: React.FC<Props> = ({
  onInsertElement,
  onAddParallelBranch,
  runMode = 'RUN',
  onToggleRunMode,
  onSingleStep,
  onReset,
  onSelectPreset,
}) => {
  const [activeTab, setActiveTab] = useState<PaletteTab>('ladder');

  const createItem = (
    type: PLCElementType,
    category: PLCElementCategory,
    tag: string,
    address: string,
    label: string,
    extra?: Partial<PLCLadderElement>
  ): PLCLadderElement => ({
    id: `elem_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    type,
    category,
    tag,
    address,
    label,
    isEnergized: false,
    ...extra,
  });

  return (
    <div
      style={{
        width: '210px',
        background: '#f8fafc',
        borderLeft: '1.5px solid #cbd5e1',
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        boxShadow: '-4px 0 16px rgba(0,0,0,0.06)',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* 1. BIG PROMINENT PLAY / PAUSE BUTTON */}
      <div style={{ padding: '10px 10px 8px 10px', background: '#f1f5f9', borderBottom: '1.5px solid #e2e8f0' }}>
        <button
          onClick={onToggleRunMode}
          title={runMode === 'RUN' ? 'Pause Simulation (Halt Scan)' : 'Run Continuous Simulation'}
          style={{
            width: '100%',
            height: '46px',
            background: runMode === 'RUN'
              ? 'linear-gradient(135deg, #a7f3d0 0%, #6ee7b7 100%)'
              : 'linear-gradient(135deg, #bae6fd 0%, #7dd3fc 100%)',
            border: `2px solid ${runMode === 'RUN' ? '#10b981' : '#0284c7'}`,
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            color: '#0f172a',
            fontSize: '1.05rem',
            fontWeight: 900,
            letterSpacing: '1px',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(2, 132, 199, 0.2)',
            transition: 'all 0.15s ease',
          }}
        >
          {runMode === 'RUN' ? (
            <>
              <Pause size={20} fill="#0f172a" />
              RUNNING
            </>
          ) : (
            <>
              <Play size={20} fill="#0284c7" color="#0284c7" />
              PLAY
            </>
          )}
        </button>

        {/* Step & Reset Row */}
        <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
          <button
            onClick={onSingleStep}
            title="Single Scan Step (1 Cycle)"
            style={{
              flex: 1,
              padding: '4px 6px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontSize: '0.68rem',
              fontWeight: 800,
              color: '#334155',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <StepForward size={12} color="#0284c7" />
            STEP
          </button>

          <button
            onClick={onReset}
            title="Reset All Registers to Initial State"
            style={{
              flex: 1,
              padding: '4px 6px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontSize: '0.68rem',
              fontWeight: 800,
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={12} />
            RESET
          </button>
        </div>
      </div>

      {/* 2. BODY: SUB-PALETTE ON LEFT + VERTICAL CATEGORY ICONS ON RIGHT */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* SUB-PALETTE ITEM LIST */}
        <div
          style={{
            flex: 1,
            padding: '8px 6px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            background: '#f8fafc',
          }}
        >
          {/* TAB 1: LADDER BASIC SYMBOLS */}
          {activeTab === 'ladder' && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', padding: '2px 4px' }}>
                Contacts & Coils
              </div>

              {/* NO Contact */}
              <button
                onClick={() => onInsertElement(createItem('NO', 'contact', 'I:0/0', 'I:0/0', 'NO Contact'))}
                title="Normally Open Contact —[ ]—"
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                  —[ ]—
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#334155' }}>NO Contact</span>
              </button>

              {/* NC Contact */}
              <button
                onClick={() => onInsertElement(createItem('NC', 'contact', 'I:0/1', 'I:0/1', 'NC Contact'))}
                title="Normally Closed Contact —[/]—"
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                  —[/]—
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#334155' }}>NC Contact</span>
              </button>

              {/* Parallel Branch */}
              <button
                onClick={onAddParallelBranch}
                title="Add Parallel OR Branch"
                style={{
                  ...itemButtonStyle,
                  background: '#f0fdf4',
                  borderColor: '#86efac',
                }}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#16a34a', fontFamily: 'Consolas, monospace' }}>
                  —[—]—
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#15803d' }}>+ Branch (OR)</span>
              </button>

              {/* Output Coil */}
              <button
                onClick={() => onInsertElement(createItem('COIL', 'coil', 'O:0/0', 'O:0/0', 'Output Coil'))}
                title="Output Energize Coil —( )—"
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                  —( )—
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#334155' }}>Output Coil</span>
              </button>

              {/* Inverted Coil */}
              <button
                onClick={() => onInsertElement(createItem('NEGATED_COIL', 'coil', 'O:0/1', 'O:0/1', 'Inverted Coil'))}
                title="Negated Coil —(/)—"
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                  —(/)—
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#334155' }}>Inverted Coil</span>
              </button>

              {/* Set/Latch Coil */}
              <button
                onClick={() => onInsertElement(createItem('SET_COIL', 'coil', 'B:0/0', 'B:0/0', 'Set / Latch'))}
                title="Latch / Set Coil —(S)—"
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                  —(S)—
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#334155' }}>Latch Coil</span>
              </button>

              {/* Reset/Unlatch Coil */}
              <button
                onClick={() => onInsertElement(createItem('RESET_COIL', 'coil', 'B:0/0', 'B:0/0', 'Reset / Unlatch'))}
                title="Unlatch / Reset Coil —(R)—"
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                  —(R)—
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#334155' }}>Unlatch Coil</span>
              </button>
            </>
          )}

          {/* TAB 2: COMPARE INSTRUCTIONS */}
          {activeTab === 'compare' && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', padding: '2px 4px' }}>
                Compare Blocks
              </div>
              {[
                { type: 'EQU', name: 'EQU', desc: 'Equal (A == B)' },
                { type: 'NEQ', name: 'NEQ', desc: 'Not Equal (A != B)' },
                { type: 'GT', name: 'GRT', desc: 'Greater Than (A > B)' },
                { type: 'LT', name: 'LES', desc: 'Less Than (A < B)' },
                { type: 'GEQ', name: 'GEQ', desc: 'Greater or Equal' },
                { type: 'LEQ', name: 'LEQ', desc: 'Less or Equal' },
              ].map((item) => (
                <button
                  key={item.type}
                  onClick={() => onInsertElement(createItem(item.type as any, 'comparator', item.name, 'D0', item.desc, { sourceA: 'D0', sourceB: '10' }))}
                  style={itemButtonStyle}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                    {item.name}
                  </span>
                  <span style={{ fontSize: '0.62rem', color: '#64748b' }}>{item.desc}</span>
                </button>
              ))}
            </>
          )}

          {/* TAB 3: TIMERS & COUNTERS */}
          {activeTab === 'timers' && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', padding: '2px 4px' }}>
                Timers & Counters
              </div>
              <button
                onClick={() => onInsertElement(createItem('TON', 'timer', 'Timer On-Delay', 'T0', 'TON', { presetTimeMs: 3000, timeBase: 0.1 }))}
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#ec4899', fontFamily: 'Consolas, monospace' }}>
                  TON
                </span>
                <span style={{ fontSize: '0.65rem', color: '#334155' }}>On-Delay Timer</span>
              </button>

              <button
                onClick={() => onInsertElement(createItem('TOF', 'timer', 'Timer Off-Delay', 'T1', 'TOF', { presetTimeMs: 3000, timeBase: 0.1 }))}
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#ec4899', fontFamily: 'Consolas, monospace' }}>
                  TOF
                </span>
                <span style={{ fontSize: '0.65rem', color: '#334155' }}>Off-Delay Timer</span>
              </button>

              <button
                onClick={() => onInsertElement(createItem('CTU', 'counter', 'Count Up', 'C0', 'CTU', { presetCount: 5 }))}
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#a855f7', fontFamily: 'Consolas, monospace' }}>
                  CTU
                </span>
                <span style={{ fontSize: '0.65rem', color: '#334155' }}>Count Up Counter</span>
              </button>

              <button
                onClick={() => onInsertElement(createItem('CTD', 'counter', 'Count Down', 'C1', 'CTD', { presetCount: 5 }))}
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#a855f7', fontFamily: 'Consolas, monospace' }}>
                  CTD
                </span>
                <span style={{ fontSize: '0.65rem', color: '#334155' }}>Count Down</span>
              </button>

              <button
                onClick={() => onInsertElement(createItem('CTR_RESET', 'coil', 'Counter Reset', 'C0', 'RES'))}
                style={itemButtonStyle}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#a855f7', fontFamily: 'Consolas, monospace' }}>
                  RES
                </span>
                <span style={{ fontSize: '0.65rem', color: '#334155' }}>Reset Counter</span>
              </button>
            </>
          )}

          {/* TAB 4: LOGIC GATES */}
          {activeTab === 'logic' && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', padding: '2px 4px' }}>
                Bit Logic
              </div>
              {[
                { type: 'RISING_EDGE', name: 'OSR', desc: 'One-Shot Rising [P]' },
                { type: 'FALLING_EDGE', name: 'OSF', desc: 'One-Shot Falling [N]' },
                { type: 'TOGGLE_COIL', name: 'TOG', desc: 'Toggle Flip-Flop' },
              ].map((item) => (
                <button
                  key={item.name}
                  onClick={() => onInsertElement(createItem(item.type as any, 'contact', item.name, 'X0', item.desc))}
                  style={itemButtonStyle}
                >
                  <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                    {item.name}
                  </span>
                  <span style={{ fontSize: '0.62rem', color: '#64748b' }}>{item.desc}</span>
                </button>
              ))}
            </>
          )}

          {/* TAB 5: MATH */}
          {activeTab === 'math' && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', padding: '2px 4px' }}>
                Math Functions
              </div>
              {[
                { type: 'ADD', name: 'ADD', desc: 'Add (A + B)' },
                { type: 'SUB', name: 'SUB', desc: 'Subtract (A - B)' },
                { type: 'MUL', name: 'MUL', desc: 'Multiply (A * B)' },
                { type: 'DIV', name: 'DIV', desc: 'Divide (A / B)' },
                { type: 'INC', name: 'INC', desc: 'Increment (++Dest)' },
                { type: 'DEC', name: 'DEC', desc: 'Decrement (--Dest)' },
              ].map((item) => (
                <button
                  key={item.type}
                  onClick={() => onInsertElement(createItem(item.type as any, 'math', item.name, 'D0', item.desc, { sourceA: 'D0', sourceB: '1', destination: 'D0' }))}
                  style={itemButtonStyle}
                >
                  <span style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0284c7', fontFamily: 'Consolas, monospace' }}>
                    {item.name}
                  </span>
                  <span style={{ fontSize: '0.62rem', color: '#64748b' }}>{item.desc}</span>
                </button>
              ))}
            </>
          )}

          {/* TAB 6: MOVE & SEQUENCER (As seen in image: CLR, COP, FLL, MOV, MVM, SCL, SCP, SQC) */}
          {activeTab === 'move' && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', padding: '2px 4px' }}>
                Move & Sequencers
              </div>
              {[
                { name: 'CLR', label: 'clear', isLocked: true },
                { name: 'COP', label: 'copy', isLocked: true },
                { name: 'FLL', label: 'fill', isLocked: true },
                { name: 'MOV', label: 'move', isLocked: false },
                { name: 'MVM', label: 'masked move', isLocked: true },
                { name: 'SCL', label: 'scale data', isLocked: true },
                { name: 'SCP', label: 'scale with param', isLocked: true },
                { name: 'SQC', label: 'sequencer cmp', isLocked: true },
              ].map((item) => (
                <button
                  key={item.name}
                  onClick={() => {
                    onInsertElement(createItem('MOV', 'math', item.name, 'D0', item.label, { sourceA: '0', destination: 'D0' }));
                  }}
                  style={{
                    ...itemButtonStyle,
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 900, color: '#0f172a', fontFamily: 'Consolas, monospace' }}>
                      {item.name}
                    </span>
                    <span style={{ fontSize: '0.58rem', color: '#64748b' }}>{item.label}</span>
                  </div>
                  {item.isLocked && <Lock size={12} color="#0284c7" />}
                </button>
              ))}
            </>
          )}

          {/* TAB 7: PRESETS / STAR */}
          {activeTab === 'presets' && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', padding: '2px 4px' }}>
                Sample Circuits
              </div>
              {[
                { id: 'allen_bradley_sequence', name: 'RSLogix Sequencer (Demo)', badge: 'Image Demo' },
                { id: 'dol_motor_starter', name: 'DOL Motor Starter', badge: 'Standard' },
                { id: 'conveyor_counter_batch', name: 'Conveyor Sorter Batch', badge: 'Counter' },
                { id: 'tank_level_control', name: 'Tank Level Pump', badge: 'Process' },
                { id: 'traffic_light_sequencer', name: 'Traffic Lights', badge: 'Timers' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => onSelectPreset && onSelectPreset(preset.id)}
                  style={{
                    ...itemButtonStyle,
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '2px',
                  }}
                >
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0284c7' }}>
                    {preset.name}
                  </span>
                  <span style={{ fontSize: '0.58rem', color: '#64748b' }}>{preset.badge}</span>
                </button>
              ))}
            </>
          )}
        </div>

        {/* 3. VERTICAL CATEGORY SELECTOR ICON STRIP (Right edge matching the image) */}
        <div
          style={{
            width: '46px',
            background: '#ffffff',
            borderLeft: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '6px 0',
            gap: '4px',
          }}
        >
          {/* Ladder Symbols */}
          <button
            onClick={() => setActiveTab('ladder')}
            title="Contacts & Coils"
            style={getTabButtonStyle(activeTab === 'ladder')}
          >
            <span style={{ fontSize: '0.62rem', fontWeight: 900, fontFamily: 'Consolas, monospace', lineHeight: 1 }}>
              [ ]<br />( )
            </span>
          </button>

          {/* Compare */}
          <button
            onClick={() => setActiveTab('compare')}
            title="Compare Instructions"
            style={getTabButtonStyle(activeTab === 'compare')}
          >
            <Scale size={18} color="#0284c7" />
          </button>

          {/* Timers */}
          <button
            onClick={() => setActiveTab('timers')}
            title="Timers & Counters"
            style={getTabButtonStyle(activeTab === 'timers')}
          >
            <Clock size={18} color="#ec4899" />
          </button>

          {/* Logic Gates */}
          <button
            onClick={() => setActiveTab('logic')}
            title="Bit Logic Instructions"
            style={getTabButtonStyle(activeTab === 'logic')}
          >
            <Binary size={18} color="#0284c7" />
          </button>

          {/* Math */}
          <button
            onClick={() => setActiveTab('math')}
            title="Math Functions (+ - * /)"
            style={getTabButtonStyle(activeTab === 'math')}
          >
            <Calculator size={18} color="#0284c7" />
          </button>

          {/* Move / Sequencer */}
          <button
            onClick={() => setActiveTab('move')}
            title="Move & Sequencer Instructions"
            style={getTabButtonStyle(activeTab === 'move')}
          >
            <Repeat size={18} color="#0284c7" />
          </button>

          <div style={{ flex: 1 }} />

          {/* Star Presets / Challenges */}
          <button
            onClick={() => setActiveTab('presets')}
            title="Preloaded Industrial Circuits & Challenges"
            style={{
              ...getTabButtonStyle(activeTab === 'presets'),
              background: activeTab === 'presets' ? '#fef3c7' : '#ffffff',
              borderColor: '#f59e0b',
            }}
          >
            <Star size={20} color="#f59e0b" fill="#f59e0b" />
          </button>
        </div>
      </div>
    </div>
  );
};

const itemButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '6px 10px',
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  cursor: 'pointer',
  transition: 'all 0.1s ease',
  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
};

const getTabButtonStyle = (isActive: boolean): React.CSSProperties => ({
  width: '36px',
  height: '36px',
  borderRadius: '8px',
  border: isActive ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
  background: isActive ? '#e0f2fe' : '#ffffff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'all 0.15s ease',
  boxShadow: isActive ? '0 2px 6px rgba(2, 132, 199, 0.2)' : 'none',
});
