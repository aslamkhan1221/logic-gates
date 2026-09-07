import React, { useState } from 'react';
import {
  Lightbulb,
  Zap,
  Clock,
  Hash,
  ArrowRight,
  Sparkles,
  GitBranch,
} from 'lucide-react';

export const PLCBeginnerGuide: React.FC = () => {
  // Mini interactive circuit demo state
  const [demoNoSwitch, setDemoNoSwitch] = useState<boolean>(false);
  const [demoNcSwitch, setDemoNcSwitch] = useState<boolean>(false); // false = closed, true = open

  return (
    <div style={{
      flex: 1,
      height: '100%',
      background: '#090d16',
      overflowY: 'auto',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'Inter, system-ui, sans-serif',
      maxWidth: '1000px',
      margin: '0 auto',
    }}>
      {/* Hero Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.25) 0%, rgba(56, 189, 248, 0.1) 100%)',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 900,
              padding: '3px 8px',
              borderRadius: '6px',
              background: '#38bdf8',
              color: '#000',
            }}>
              PLC FOR BEGINNERS
            </span>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Master Ladder Logic in 3 Minutes
            </span>
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#fff', margin: '0 0 6px 0' }}>
            How Does a PLC & Ladder Logic Work?
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#cbd5e1', margin: 0, maxWidth: '650px', lineHeight: 1.5 }}>
            Think of Ladder Logic as an **electrical wiring diagram**. The left vertical bar is the **Power Rail (+24V)**, and the right vertical bar is **Ground (0V)**. Electricity flows through switches (contacts) to power machines (coils)!
          </p>
        </div>
        <div style={{
          width: '70px',
          height: '70px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(56, 189, 248, 0.4)',
        }}>
          <Zap size={36} color="#fff" />
        </div>
      </div>

      {/* INTERACTIVE MINI DEMO: NO vs NC SWITCH */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.9)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '14px',
        padding: '20px',
        marginBottom: '24px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
          <Sparkles size={18} color="#f59e0b" />
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
            Interactive Demo: Click the switches below to see electricity flow!
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          {/* Demo 1: Normally Open (NO) */}
          <div style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: `1px solid ${demoNoSwitch ? '#22c55e' : 'rgba(255,255,255,0.1)'}`,
            borderRadius: '10px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#38bdf8' }}>
                1. Normally Open Contact —[ ]—
              </span>
              <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Open by default</span>
            </div>

            <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: 0 }}>
              Passes power ONLY when pressed / turned ON ($1$).
            </p>

            {/* Circuit Wire Line */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#090d16',
              padding: '12px 16px',
              borderRadius: '8px',
              position: 'relative',
            }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#38bdf8' }}>+24V</span>

              {/* Interactive Switch Button */}
              <button
                onClick={() => setDemoNoSwitch(!demoNoSwitch)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: `2px solid ${demoNoSwitch ? '#22c55e' : '#475569'}`,
                  background: demoNoSwitch ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255,255,255,0.05)',
                  color: demoNoSwitch ? '#4ade80' : '#cbd5e1',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '0.85rem',
                  fontWeight: 900,
                  cursor: 'pointer',
                  boxShadow: demoNoSwitch ? '0 0 12px rgba(34, 197, 94, 0.4)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {demoNoSwitch ? '—[ CLOSED ]—' : '—[  OPEN  ]—'}
              </button>

              <ArrowRight size={16} color={demoNoSwitch ? '#22c55e' : '#475569'} />

              {/* Light Bulb */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: demoNoSwitch ? 'rgba(234, 179, 8, 0.3)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${demoNoSwitch ? '#eab308' : 'rgba(255,255,255,0.1)'}`,
              }}>
                <Lightbulb size={20} color={demoNoSwitch ? '#fde047' : '#64748b'} />
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: demoNoSwitch ? '#fde047' : '#64748b' }}>
                  {demoNoSwitch ? 'LAMP ON' : 'LAMP OFF'}
                </span>
              </div>
            </div>
          </div>

          {/* Demo 2: Normally Closed (NC) */}
          <div style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: `1px solid ${!demoNcSwitch ? '#22c55e' : 'rgba(255,255,255,0.1)'}`,
            borderRadius: '10px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f472b6' }}>
                2. Normally Closed Contact —[/]—
              </span>
              <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Closed by default</span>
            </div>

            <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: 0 }}>
              Passes power by default ($0$). Breaks circuit when pressed (e.g. E-Stop).
            </p>

            {/* Circuit Wire Line */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#090d16',
              padding: '12px 16px',
              borderRadius: '8px',
              position: 'relative',
            }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#38bdf8' }}>+24V</span>

              {/* Interactive Switch Button */}
              <button
                onClick={() => setDemoNcSwitch(!demoNcSwitch)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: `2px solid ${!demoNcSwitch ? '#22c55e' : '#ef4444'}`,
                  background: !demoNcSwitch ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                  color: !demoNcSwitch ? '#4ade80' : '#f87171',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '0.85rem',
                  fontWeight: 900,
                  cursor: 'pointer',
                  boxShadow: !demoNcSwitch ? '0 0 12px rgba(34, 197, 94, 0.4)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {!demoNcSwitch ? '—[/ CLOSED /]—' : '—[/ TRIPPED /]—'}
              </button>

              <ArrowRight size={16} color={!demoNcSwitch ? '#22c55e' : '#475569'} />

              {/* Light Bulb */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: !demoNcSwitch ? 'rgba(234, 179, 8, 0.3)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${!demoNcSwitch ? '#eab308' : 'rgba(255,255,255,0.1)'}`,
              }}>
                <Lightbulb size={20} color={!demoNcSwitch ? '#fde047' : '#64748b'} />
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: !demoNcSwitch ? '#fde047' : '#64748b' }}>
                  {!demoNcSwitch ? 'LAMP ON' : 'LAMP OFF'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* THE 5 CORE COMPONENTS EXPLAINED */}
      <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#f8fafc', marginBottom: '14px' }}>
        The 5 Fundamental PLC Building Blocks
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        {/* Card 1: NO Contact */}
        <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontFamily: 'Consolas, monospace', background: 'rgba(56,189,248,0.2)', padding: '2px 6px', borderRadius: '4px', color: '#38bdf8', fontWeight: 900 }}>—[ ]—</span>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>Normally Open (NO)</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.4, margin: 0 }}>
            Like a standard doorbell or start push button. When pressed (Value = 1), contacts close and electricity passes through.
          </p>
        </div>

        {/* Card 2: NC Contact */}
        <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(244, 114, 182, 0.2)', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontFamily: 'Consolas, monospace', background: 'rgba(244,114,182,0.2)', padding: '2px 6px', borderRadius: '4px', color: '#f472b6', fontWeight: 900 }}>—[/]—</span>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>Normally Closed (NC)</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.4, margin: 0 }}>
            Like a red Emergency Stop button. It allows electricity through by default and opens only when activated/pressed (Value = 1).
          </p>
        </div>

        {/* Card 3: Output Coil */}
        <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(234, 179, 8, 0.2)', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontFamily: 'Consolas, monospace', background: 'rgba(234,179,8,0.2)', padding: '2px 6px', borderRadius: '4px', color: '#fde047', fontWeight: 900 }}>—( )—</span>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>Output Coil</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.4, margin: 0 }}>
            Drives physical actuators like Motor Contactors (KM1), Solenoid Valves, Heaters, and Indicator Lamps.
          </p>
        </div>

        {/* Card 4: Timers */}
        <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(236, 72, 153, 0.2)', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Clock size={16} color="#ec4899" />
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>Timers (TON / TOF)</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.4, margin: 0 }}>
            Delays actions. <strong>TON (On-Delay)</strong> waits for Preset Time ($PT$) before turning its Done bit ($Q / DN$) ON.
          </p>
        </div>

        {/* Card 5: Counters */}
        <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(168, 85, 247, 0.2)', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Hash size={16} color="#c084fc" />
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>Counters (CTU / CTD)</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.4, margin: 0 }}>
            Counts parts, boxes, or pulses from photoelectric eyes. When current value ($CV$) hits preset ($PV$), Done ($Q$) turns ON.
          </p>
        </div>

        {/* Card 6: Parallel Branches */}
        <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <GitBranch size={16} color="#34d399" />
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>Parallel Branch (OR Logic)</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.4, margin: 0 }}>
            Allows electricity to bypass through alternative paths (essential for Motor Start Seal-In holding circuits!).
          </p>
        </div>
      </div>
    </div>
  );
};
