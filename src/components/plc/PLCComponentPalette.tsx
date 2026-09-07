import React, { useState } from 'react';
import type {
  PLCElementType,
  PLCElementCategory,
  PLCLadderElement,
} from '../../types/plc';
import {
  ToggleLeft,
  Clock,
  Hash,
  Scale,
  Calculator,
  GitBranch,
  Search,
  Zap,
  Info,
  Layers,
  ArrowRight,
} from 'lucide-react';

interface PaletteItemDefinition {
  type: PLCElementType;
  category: PLCElementCategory;
  name: string;
  symbol: string;
  defaultTag: string;
  defaultAddress: string;
  description: string;
  iecStandard: string;
  badge?: string;
  presetTimeMs?: number;
  presetCount?: number;
  sourceA?: string;
  sourceB?: string;
  destination?: string;
}

const PALETTE_DEFINITIONS: PaletteItemDefinition[] = [
  // --- CONTACTS ---
  {
    type: 'NO',
    category: 'contact',
    name: 'NO Contact',
    symbol: '—[ ]—',
    defaultTag: 'Start_PB',
    defaultAddress: 'X0',
    description: 'Normally Open (Examine if Closed). Conducts power when tag is HIGH / 1.',
    iecStandard: 'IEC 61131-3 Contact',
  },
  {
    type: 'NC',
    category: 'contact',
    name: 'NC Contact',
    symbol: '—[/]—',
    defaultTag: 'Stop_PB',
    defaultAddress: 'X1',
    description: 'Normally Closed (Examine if Open). Conducts power when tag is LOW / 0.',
    iecStandard: 'IEC 61131-3 Inverted Contact',
  },
  {
    type: 'RISING_EDGE',
    category: 'contact',
    name: 'Positive Edge (P)',
    symbol: '—[P]—',
    defaultTag: 'Pulse_Trigger',
    defaultAddress: 'X0',
    description: 'R_TRIG One-shot pulse: Conducts power for exactly 1 scan cycle on 0 → 1 transition.',
    iecStandard: 'IEC 61131-3 Rising Edge',
    badge: 'PULSE',
  },
  {
    type: 'FALLING_EDGE',
    category: 'contact',
    name: 'Negative Edge (N)',
    symbol: '—[N]—',
    defaultTag: 'Release_Trigger',
    defaultAddress: 'X0',
    description: 'F_TRIG One-shot pulse: Conducts power for exactly 1 scan cycle on 1 → 0 transition.',
    iecStandard: 'IEC 61131-3 Falling Edge',
    badge: 'PULSE',
  },

  // --- COILS & OUTPUTS ---
  {
    type: 'COIL',
    category: 'coil',
    name: 'Output Coil',
    symbol: '—( )—',
    defaultTag: 'Motor_Run',
    defaultAddress: 'Y0',
    description: 'Standard energize coil. Turns tag ON when rung is True, OFF when False.',
    iecStandard: 'IEC 61131-3 Direct Output',
  },
  {
    type: 'NEGATED_COIL',
    category: 'coil',
    name: 'Inverted Coil',
    symbol: '—(/)—',
    defaultTag: 'Idle_Lamp',
    defaultAddress: 'Y1',
    description: 'Inverted coil. Turns tag ON when rung is False, OFF when True.',
    iecStandard: 'IEC 61131-3 Inverted Coil',
  },
  {
    type: 'SET_COIL',
    category: 'coil',
    name: 'Set / Latch Coil',
    symbol: '—(S)—',
    defaultTag: 'Alarm_Latch',
    defaultAddress: 'M0',
    description: 'Latches tag to TRUE when rung is energized. Stays TRUE even after rung power is lost.',
    iecStandard: 'IEC 61131-3 Set (Latch)',
    badge: 'LATCH',
  },
  {
    type: 'RESET_COIL',
    category: 'coil',
    name: 'Reset / Unlatch Coil',
    symbol: '—(R)—',
    defaultTag: 'Alarm_Latch',
    defaultAddress: 'M0',
    description: 'Unlatches / clears tag to FALSE when rung is energized.',
    iecStandard: 'IEC 61131-3 Reset (Unlatch)',
    badge: 'RESET',
  },
  {
    type: 'TOGGLE_COIL',
    category: 'coil',
    name: 'Toggle Coil',
    symbol: '—(T)—',
    defaultTag: 'Mode_Toggle',
    defaultAddress: 'M1',
    description: 'Toggles output bit state (0↔1) on every rising edge transition of rung power.',
    iecStandard: 'Flip-Flop Toggle',
  },

  // --- TIMERS ---
  {
    type: 'TON',
    category: 'timer',
    name: 'TON (On-Delay)',
    symbol: '[ TON ]',
    defaultTag: 'Delay_Timer',
    defaultAddress: 'T0',
    presetTimeMs: 3000,
    description: 'Timer On-Delay: Accumulates elapsed time while energized. Output Q/DN turns ON after PT ms.',
    iecStandard: 'IEC 61131-3 TON Function Block',
    badge: 'TIMER',
  },
  {
    type: 'TOF',
    category: 'timer',
    name: 'TOF (Off-Delay)',
    symbol: '[ TOF ]',
    defaultTag: 'Off_Delay_Timer',
    defaultAddress: 'T1',
    presetTimeMs: 3000,
    description: 'Timer Off-Delay: Output stays ON while energized and continues for PT ms after rung goes false.',
    iecStandard: 'IEC 61131-3 TOF Function Block',
    badge: 'TIMER',
  },
  {
    type: 'TP',
    category: 'timer',
    name: 'TP (Pulse Timer)',
    symbol: '[ TP ]',
    defaultTag: 'Pulse_Timer',
    defaultAddress: 'T2',
    presetTimeMs: 2000,
    description: 'Pulse Timer: Generates an output pulse of exact duration PT when triggered.',
    iecStandard: 'IEC 61131-3 TP Block',
    badge: 'TIMER',
  },
  {
    type: 'RTO',
    category: 'timer',
    name: 'RTO (Retentive Timer)',
    symbol: '[ RTO ]',
    defaultTag: 'Retentive_Timer',
    defaultAddress: 'T3',
    presetTimeMs: 5000,
    description: 'Retentive Timer On-Delay: Retains accumulated time if rung goes false. Resets only via RES.',
    iecStandard: 'Allen-Bradley / IEC Retentive',
    badge: 'TIMER',
  },

  // --- COUNTERS ---
  {
    type: 'CTU',
    category: 'counter',
    name: 'CTU (Count Up)',
    symbol: '[ CTU ]',
    defaultTag: 'Parts_Counter',
    defaultAddress: 'C0',
    presetCount: 5,
    description: 'Up-Counter: Increments CV on each 0→1 pulse. Output Q/DN turns ON when CV >= PV.',
    iecStandard: 'IEC 61131-3 CTU Block',
    badge: 'COUNTER',
  },
  {
    type: 'CTD',
    category: 'counter',
    name: 'CTD (Count Down)',
    symbol: '[ CTD ]',
    defaultTag: 'Batch_Remaining',
    defaultAddress: 'C1',
    presetCount: 10,
    description: 'Down-Counter: Decrements count from PV down to 0. Output Q turns ON when CV <= 0.',
    iecStandard: 'IEC 61131-3 CTD Block',
    badge: 'COUNTER',
  },
  {
    type: 'CTR_RESET',
    category: 'counter',
    name: 'Counter Reset Coil',
    symbol: '—(RES)—',
    defaultTag: 'Reset_Counter',
    defaultAddress: 'C0',
    description: 'Resets the targeted counter accumulator CV to 0 and clears Done bit.',
    iecStandard: 'Counter Reset',
  },

  // --- COMPARATORS ---
  {
    type: 'EQU',
    category: 'comparator',
    name: 'EQU (Equal ==)',
    symbol: '[ == ]',
    defaultTag: 'Is_Equal',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '50',
    description: 'Compares Source A == Source B. Passes power if values are equal.',
    iecStandard: 'IEC 61131-3 EQU',
    badge: 'COMP',
  },
  {
    type: 'NEQ',
    category: 'comparator',
    name: 'NEQ (Not Equal !=)',
    symbol: '[ != ]',
    defaultTag: 'Not_Equal',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '0',
    description: 'Compares Source A != Source B. Passes power if values are not equal.',
    iecStandard: 'IEC 61131-3 NEQ',
    badge: 'COMP',
  },
  {
    type: 'GT',
    category: 'comparator',
    name: 'GT (Greater Than >)',
    symbol: '[ > ]',
    defaultTag: 'High_Threshold',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '75',
    description: 'Compares Source A > Source B. Passes power if A exceeds B.',
    iecStandard: 'IEC 61131-3 GT',
    badge: 'COMP',
  },
  {
    type: 'LT',
    category: 'comparator',
    name: 'LT (Less Than <)',
    symbol: '[ < ]',
    defaultTag: 'Low_Threshold',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '40',
    description: 'Compares Source A < Source B. Passes power if A is below B.',
    iecStandard: 'IEC 61131-3 LT',
    badge: 'COMP',
  },
  {
    type: 'GEQ',
    category: 'comparator',
    name: 'GEQ (Greater or Equal >=)',
    symbol: '[ >= ]',
    defaultTag: 'Ge_Check',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '100',
    description: 'Compares Source A >= Source B. Passes power if A is greater than or equal to B.',
    iecStandard: 'IEC 61131-3 GE',
    badge: 'COMP',
  },
  {
    type: 'LEQ',
    category: 'comparator',
    name: 'LEQ (Less or Equal <=)',
    symbol: '[ <= ]',
    defaultTag: 'Le_Check',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '20',
    description: 'Compares Source A <= Source B. Passes power if A is less than or equal to B.',
    iecStandard: 'IEC 61131-3 LE',
    badge: 'COMP',
  },

  // --- MATH & DATA ---
  {
    type: 'ADD',
    category: 'math',
    name: 'ADD (Addition)',
    symbol: '[ ADD ]',
    defaultTag: 'Add_Calc',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '10',
    destination: 'D1',
    description: 'Computes Dest := SourceA + SourceB when rung is energized.',
    iecStandard: 'IEC 61131-3 ADD',
    badge: 'MATH',
  },
  {
    type: 'SUB',
    category: 'math',
    name: 'SUB (Subtraction)',
    symbol: '[ SUB ]',
    defaultTag: 'Sub_Calc',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '5',
    destination: 'D1',
    description: 'Computes Dest := SourceA - SourceB when rung is energized.',
    iecStandard: 'IEC 61131-3 SUB',
    badge: 'MATH',
  },
  {
    type: 'MUL',
    category: 'math',
    name: 'MUL (Multiplication)',
    symbol: '[ MUL ]',
    defaultTag: 'Mul_Calc',
    defaultAddress: 'D0',
    sourceA: 'D0',
    sourceB: '2',
    destination: 'D1',
    description: 'Computes Dest := SourceA * SourceB when rung is energized.',
    iecStandard: 'IEC 61131-3 MUL',
    badge: 'MATH',
  },
  {
    type: 'MOV',
    category: 'math',
    name: 'MOV (Move Register)',
    symbol: '[ MOV ]',
    defaultTag: 'Data_Transfer',
    defaultAddress: 'D0',
    sourceA: '100',
    destination: 'D0',
    description: 'Moves/Copies Source value into Destination register Dest when energized.',
    iecStandard: 'Data Transfer Block',
    badge: 'DATA',
  },
  {
    type: 'INC',
    category: 'math',
    name: 'INC (Increment ++)',
    symbol: '[ INC ]',
    defaultTag: 'Step_Counter',
    defaultAddress: 'D0',
    destination: 'D0',
    description: 'Increments Destination register (++Dest) on rising edge.',
    iecStandard: 'Increment Block',
    badge: 'MATH',
  },
  {
    type: 'DEC',
    category: 'math',
    name: 'DEC (Decrement --)',
    symbol: '[ DEC ]',
    defaultTag: 'Step_Counter',
    defaultAddress: 'D0',
    destination: 'D0',
    description: 'Decrements Destination register (--Dest) on rising edge.',
    iecStandard: 'Decrement Block',
    badge: 'MATH',
  },
];

interface Props {
  onInsertElement: (elem: PLCLadderElement) => void;
  onAddParallelBranch: () => void;
}

export const PLCComponentPalette: React.FC<Props> = ({
  onInsertElement,
  onAddParallelBranch,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredItem, setHoveredItem] = useState<PaletteItemDefinition | null>(null);

  const categories = [
    { id: 'all', label: 'All Items', icon: <Layers size={14} /> },
    { id: 'contact', label: 'Contacts', icon: <ToggleLeft size={14} /> },
    { id: 'coil', label: 'Coils & Out', icon: <Zap size={14} /> },
    { id: 'timer', label: 'Timers', icon: <Clock size={14} /> },
    { id: 'counter', label: 'Counters', icon: <Hash size={14} /> },
    { id: 'comparator', label: 'Comparators', icon: <Scale size={14} /> },
    { id: 'math', label: 'Math / Move', icon: <Calculator size={14} /> },
  ];

  const filteredItems = PALETTE_DEFINITIONS.filter((item) => {
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleItemClick = (def: PaletteItemDefinition) => {
    const newElem: PLCLadderElement = {
      id: `elem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      type: def.type,
      category: def.category,
      tag: def.defaultTag,
      address: def.defaultAddress,
      label: def.name,
      presetTimeMs: def.presetTimeMs,
      presetCount: def.presetCount,
      sourceA: def.sourceA,
      sourceB: def.sourceB,
      destination: def.destination,
      isEnergized: false,
    };
    onInsertElement(newElem);
  };

  return (
    <div style={{
      width: '320px',
      height: '100%',
      background: 'rgba(15, 23, 42, 0.98)',
      borderRight: '1px solid rgba(255, 255, 255, 0.1)',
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
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '24px', height: '24px', borderRadius: '6px',
              background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Zap size={14} color="#fff" />
            </div>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
              IEC Component Palette
            </span>
          </div>
          <span style={{
            fontSize: '0.62rem',
            padding: '2px 6px',
            background: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '4px',
            color: '#38bdf8',
            fontWeight: 700,
          }}>
            IEC 61131-3
          </span>
        </div>

        {/* Search Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 10px',
          background: 'rgba(15, 23, 42, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '8px',
        }}>
          <Search size={14} color="#64748b" />
          <input
            type="text"
            placeholder="Search contacts, timers, coils..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f1f5f9',
              fontSize: '0.78rem',
              width: '100%',
            }}
          />
        </div>
      </div>

      {/* Category Pills */}
      <div style={{
        display: 'flex',
        gap: '4px',
        padding: '8px 12px',
        overflowX: 'auto',
        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
        background: 'rgba(15, 23, 42, 0.6)',
      }}>
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 8px',
                borderRadius: '6px',
                border: 'none',
                background: isActive ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'rgba(255,255,255,0.05)',
                color: isActive ? '#fff' : '#94a3b8',
                fontSize: '0.72rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              {cat.icon}
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Special Action: Parallel Branch Creator */}
      <div style={{ padding: '8px 12px' }}>
        <button
          onClick={onAddParallelBranch}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px dashed rgba(56, 189, 248, 0.4)',
            background: 'rgba(56, 189, 248, 0.08)',
            color: '#38bdf8',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(56, 189, 248, 0.08)')}
        >
          <GitBranch size={15} />
          + Add Parallel (OR) Branch
        </button>
      </div>

      {/* Elements List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '6px 12px 12px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}>
        {filteredItems.map((item) => {
          let categoryColor = '#38bdf8';
          if (item.category === 'coil') categoryColor = '#eab308';
          if (item.category === 'timer') categoryColor = '#ec4899';
          if (item.category === 'counter') categoryColor = '#a855f7';
          if (item.category === 'comparator') categoryColor = '#10b981';
          if (item.category === 'math') categoryColor = '#f97316';

          return (
            <div
              key={item.type}
              onClick={() => handleItemClick(item)}
              onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
                setHoveredItem(item);
                e.currentTarget.style.background = 'rgba(51, 65, 85, 0.7)';
                e.currentTarget.style.borderColor = categoryColor;
                e.currentTarget.style.transform = 'translateX(2px)';
              }}
              onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
                setHoveredItem(null);
                e.currentTarget.style.background = 'rgba(30, 41, 59, 0.45)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.transform = 'none';
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderRadius: '8px',
                background: 'rgba(30, 41, 59, 0.45)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {/* Schematic Symbol Preview */}
                <div style={{
                  width: '60px',
                  height: '28px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: `1px solid ${categoryColor}40`,
                  borderRadius: '5px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: categoryColor,
                  letterSpacing: '0.5px',
                }}>
                  {item.symbol}
                </div>

                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f1f5f9' }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: '0.64rem', color: '#64748b' }}>
                    {item.iecStandard}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {item.badge && (
                  <span style={{
                    fontSize: '0.58rem',
                    fontWeight: 800,
                    padding: '2px 5px',
                    borderRadius: '4px',
                    background: `${categoryColor}20`,
                    color: categoryColor,
                    border: `1px solid ${categoryColor}40`,
                  }}>
                    {item.badge}
                  </span>
                )}
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94a3b8',
                }}>
                  <ArrowRight size={11} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info & Tooltip Footer Drawer */}
      <div style={{
        padding: '12px 14px',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        background: 'rgba(15, 23, 42, 0.95)',
        minHeight: '80px',
      }}>
        {hoveredItem ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <Info size={13} color="#38bdf8" />
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#f1f5f9' }}>
                {hoveredItem.name} ({hoveredItem.symbol})
              </span>
            </div>
            <div style={{ fontSize: '0.68rem', color: '#94a3b8', lineHeight: 1.35 }}>
              {hoveredItem.description}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '0.72rem' }}>
            <Info size={15} />
            <span>Click any element to add it to the selected rung, or drag to reorder.</span>
          </div>
        )}
      </div>
    </div>
  );
};
