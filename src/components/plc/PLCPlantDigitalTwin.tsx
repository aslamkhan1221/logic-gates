import React, { useState, useEffect } from 'react';
import type { PLCHardwareState, PLCScenarioId } from '../../types/plc';
import {
  RotateCw,
  Play,
  Square,
  AlertTriangle,
  Activity,
  Gauge,
  Droplets,
  Package,
} from 'lucide-react';

interface Props {
  hardwareState: PLCHardwareState;
  activeScenario: PLCScenarioId;
  onSelectScenario: (scenario: PLCScenarioId) => void;
  onSetInputState: (address: string, value: boolean) => void;
  onTriggerPulseInput: (address: string) => void;
}

export const PLCPlantDigitalTwin: React.FC<Props> = ({
  hardwareState,
  activeScenario,
  onSelectScenario,
  onSetInputState,
  onTriggerPulseInput,
}) => {
  // Motor state animation
  const [motorRpm, setMotorRpm] = useState(0);
  const isMotorEnergized = !!hardwareState.outputs['Y0'];

  // Conveyor animation state
  const [boxPosition, setBoxPosition] = useState(10);
  const isConveyorRunning = !!hardwareState.outputs['Y0'];

  // Tank water level state
  const [waterLevel, setWaterLevel] = useState(30); // 0% to 100%
  const isPumpRunning = !!hardwareState.outputs['Y0'];
  const isDrainActive = !!hardwareState.outputs['Y1'];

  // Pneumatic Cylinder state
  const [cylinderPosition, setCylinderPosition] = useState(0); // 0 (retracted) to 100 (extended)
  const isExtendSolenoid = !!hardwareState.outputs['Y0'];
  const isRetractSolenoid = !!hardwareState.outputs['Y1'];

  // 1. Motor RPM smooth interpolation
  useEffect(() => {
    const timer = setInterval(() => {
      setMotorRpm((prev) => {
        if (isMotorEnergized) {
          return Math.min(1450, prev + 60);
        } else {
          return Math.max(0, prev - 80);
        }
      });
    }, 50);
    return () => clearInterval(timer);
  }, [isMotorEnergized]);

  // 2. Conveyor belt box progression & optical sensor trigger
  useEffect(() => {
    if (!isConveyorRunning) return;
    const timer = setInterval(() => {
      setBoxPosition((prev) => {
        const next = prev >= 90 ? 10 : prev + 2;
        // Trigger photoelectric sensor X0 when box is between 45% and 55%
        if (next >= 45 && next <= 55) {
          onSetInputState('X0', true);
        } else {
          onSetInputState('X0', false);
        }
        return next;
      });
    }, 60);
    return () => clearInterval(timer);
  }, [isConveyorRunning, onSetInputState]);

  // 3. Water tank level simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setWaterLevel((prev) => {
        let next = prev;
        if (isPumpRunning) next += 1.5;
        if (isDrainActive || (!isPumpRunning && prev > 10)) next -= 0.4;
        next = Math.max(0, Math.min(100, next));

        // Auto trigger float switches:
        // X0 (Low Level): ON when water is low (< 25%)
        // X1 (High Level): ON when water is high (> 85%)
        onSetInputState('X0', next < 25);
        onSetInputState('X1', next > 85);

        return next;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [isPumpRunning, isDrainActive, onSetInputState]);

  // 4. Pneumatic cylinder motion
  useEffect(() => {
    const timer = setInterval(() => {
      setCylinderPosition((prev) => {
        let next = prev;
        if (isExtendSolenoid) next = Math.min(100, prev + 10);
        else if (isRetractSolenoid) next = Math.max(0, prev - 10);

        // Reed switch sensors:
        // X0 (Retracted Sensor): ON when position <= 5%
        // X1 (Extended Sensor): ON when position >= 95%
        onSetInputState('X0', next <= 5);
        onSetInputState('X1', next >= 95);

        return next;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [isExtendSolenoid, isRetractSolenoid, onSetInputState]);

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
      {/* Top Scenario Selector Bar */}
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
            Digital Twin Plant Simulator
          </span>
        </div>

        {/* Scenario Pills */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'dol_motor', label: '3-Phase Induction Motor' },
            { id: 'conveyor_sorting', label: 'Conveyor & Sorting' },
            { id: 'tank_level', label: 'Dual Water Reservoir' },
            { id: 'traffic_light', label: '4-Way Traffic Light' },
            { id: 'pneumatic_cylinder', label: 'Pneumatic Actuator' },
          ].map((sc) => {
            const isActive = activeScenario === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => onSelectScenario(sc.id as PLCScenarioId)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: isActive ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                  background: isActive ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'rgba(255,255,255,0.04)',
                  color: isActive ? '#fff' : '#94a3b8',
                  fontSize: '0.72rem',
                  fontWeight: isActive ? 800 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {sc.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Machine Visualization Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(ellipse at center, #111827 0%, #030712 100%)',
      }}>
        {/* ========================================================================= */}
        {/* SCENARIO 1: 3-PHASE INDUCTION MOTOR (DOL STARTER) */}
        {/* ========================================================================= */}
        {activeScenario === 'dol_motor' && (
          <div style={{
            width: '100%',
            maxWidth: '750px',
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#f8fafc', margin: 0 }}>
                  3-Phase AC Induction Motor (400V / 5.5kW)
                </h3>
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                  Controlled via Main Contactor KM1 (Output Y0). Test Start (X0), Stop (X1), and Overload (X3).
                </p>
              </div>
              <div style={{
                padding: '4px 10px',
                borderRadius: '8px',
                background: isMotorEnergized ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.1)',
                border: `1px solid ${isMotorEnergized ? '#22c55e' : '#ef4444'}`,
                color: isMotorEnergized ? '#4ade80' : '#f87171',
                fontSize: '0.78rem',
                fontWeight: 800,
              }}>
                {isMotorEnergized ? '⚡ MOTOR RUNNING' : '🛑 STOPPED'}
              </div>
            </div>

            {/* Motor Graphic & Tachometer */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px', alignItems: 'center' }}>
              {/* Rotating Motor Illustration */}
              <div style={{
                height: '220px',
                background: '#090d16',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}>
                {/* Motor Body Casing */}
                <div style={{
                  width: '140px',
                  height: '140px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, #334155 0%, #0f172a 100%)',
                  border: `4px solid ${isMotorEnergized ? '#38bdf8' : '#475569'}`,
                  boxShadow: isMotorEnergized ? '0 0 25px rgba(56, 189, 248, 0.4)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}>
                  {/* Rotating Fan Blades */}
                  <div style={{
                    transform: `rotate(${Date.now() / (1500 / Math.max(1, motorRpm))}deg)`,
                    animation: isMotorEnergized ? 'spin 0.2s linear infinite' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <RotateCw size={70} color={isMotorEnergized ? '#38bdf8' : '#64748b'} />
                  </div>
                  {/* Rotor Center Shaft */}
                  <div style={{
                    position: 'absolute',
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: '#e2e8f0',
                    border: '2px solid #0f172a',
                  }} />
                </div>
              </div>

              {/* Tachometer Gauges & Status LEDs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ background: 'rgba(30, 41, 59, 0.5)', padding: '12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Gauge size={14} color="#38bdf8" /> Rotor Speed
                    </span>
                    <span style={{ fontSize: '0.95rem', fontWeight: 900, color: '#38bdf8', fontFamily: 'Consolas, monospace' }}>
                      {motorRpm} RPM
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${(motorRpm / 1450) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #38bdf8, #22c55e)', transition: 'width 0.1s linear' }} />
                  </div>
                </div>

                {/* Pilot Lamp Indicators */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: isMotorEnergized ? 'rgba(34, 197, 94, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                    border: `1px solid ${isMotorEnergized ? '#22c55e' : 'rgba(255,255,255,0.1)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: isMotorEnergized ? '#22c55e' : '#334155', boxShadow: isMotorEnergized ? '0 0 10px #22c55e' : 'none' }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f8fafc' }}>Run Lamp (Y1)</span>
                  </div>

                  <div style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: hardwareState.inputs['X3'] ? 'rgba(239, 68, 68, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                    border: `1px solid ${hardwareState.inputs['X3'] ? '#ef4444' : 'rgba(255,255,255,0.1)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: hardwareState.inputs['X3'] ? '#ef4444' : '#334155', boxShadow: hardwareState.inputs['X3'] ? '0 0 10px #ef4444' : 'none' }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f8fafc' }}>O/L Trip (X3)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Interactive Plant Buttons */}
            <div style={{
              display: 'flex',
              gap: '12px',
              padding: '14px',
              background: 'rgba(30, 41, 59, 0.3)',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.06)',
            }}>
              <button
                onMouseDown={() => onSetInputState('X0', true)}
                onMouseUp={() => onSetInputState('X0', false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Play size={15} />
                Press Start (X0)
              </button>

              <button
                onMouseDown={() => onSetInputState('X1', true)}
                onMouseUp={() => onSetInputState('X1', false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Square size={15} />
                Press Stop (X1)
              </button>

              <button
                onClick={() => onSetInputState('X3', !hardwareState.inputs['X3'])}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  background: hardwareState.inputs['X3'] ? '#f59e0b' : 'rgba(245, 158, 11, 0.1)',
                  color: hardwareState.inputs['X3'] ? '#000' : '#f59e0b',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <AlertTriangle size={15} />
                {hardwareState.inputs['X3'] ? 'Reset Trip' : 'Simulate O/L Trip (X3)'}
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCENARIO 2: AUTOMATED CONVEYOR & BOX SORTING */}
        {/* ========================================================================= */}
        {activeScenario === 'conveyor_sorting' && (
          <div style={{
            width: '100%',
            maxWidth: '750px',
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(168, 85, 247, 0.25)',
            borderRadius: '16px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#f8fafc', margin: 0 }}>
                Automated Conveyor with Optical Box Sensor (CTU Counter)
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                Conveyor Motor (Y0) carries boxes past Photoelectric Sensor (X0) to Counter C0. Diverter (Y1) kicks when full.
              </p>
            </div>

            {/* Conveyor Belt Graphics */}
            <div style={{
              height: '160px',
              background: '#090d16',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.1)',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              overflow: 'hidden',
              padding: '0 20px',
            }}>
              {/* Conveyor Belt Track */}
              <div style={{
                position: 'absolute',
                left: '20px',
                right: '20px',
                height: '24px',
                background: '#334155',
                borderRadius: '6px',
                border: '2px solid #475569',
              }} />

              {/* Optical Proximity Sensor Beam at 50% */}
              <div style={{
                position: 'absolute',
                left: '50%',
                top: '20px',
                bottom: '20px',
                width: '2px',
                background: hardwareState.inputs['X0'] ? '#22c55e' : 'rgba(239, 68, 68, 0.4)',
                boxShadow: hardwareState.inputs['X0'] ? '0 0 10px #22c55e' : 'none',
              }}>
                <span style={{ position: 'absolute', top: '0', left: '-20px', fontSize: '0.6rem', color: '#38bdf8', fontWeight: 800 }}>
                  Sensor X0
                </span>
              </div>

              {/* Moving Package Box */}
              <div style={{
                position: 'absolute',
                left: `${boxPosition}%`,
                width: '40px',
                height: '40px',
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                borderRadius: '6px',
                border: '2px solid #f59e0b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'left 0.05s linear',
                boxShadow: '0 4px 10px rgba(0,0,0,0.5)',
              }}>
                <Package size={22} color="#fff" />
              </div>
            </div>

            {/* Conveyor Action Bar */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => onSetInputState('X1', !hardwareState.inputs['X1'])}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: hardwareState.inputs['X1'] ? '#10b981' : '#334155',
                  color: '#fff',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Conveyor Run Switch (X1): {hardwareState.inputs['X1'] ? 'ON' : 'OFF'}
              </button>

              <button
                onClick={() => onTriggerPulseInput('X0')}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #38bdf8',
                  background: 'rgba(56, 189, 248, 0.1)',
                  color: '#38bdf8',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                + Trigger Sensor Pulse (X0)
              </button>

              <button
                onClick={() => onTriggerPulseInput('X2')}
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#f8fafc',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Reset Batch PB (X2)
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCENARIO 3: DUAL WATER TANK LEVEL CONTROL */}
        {/* ========================================================================= */}
        {activeScenario === 'tank_level' && (
          <div style={{
            width: '100%',
            maxWidth: '750px',
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '16px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#f8fafc', margin: 0 }}>
                Automated Water Reservoir Level Control
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                Inlet Pump (Y0) fills tank when Low float (X0) drops. Cut off when High float (X1) is reached.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'center' }}>
              {/* Animated Water Tank Graphic */}
              <div style={{
                height: '240px',
                background: '#090d16',
                borderRadius: '12px',
                border: '2px solid rgba(56, 189, 248, 0.4)',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                overflow: 'hidden',
                padding: '4px',
              }}>
                {/* Water Liquid Filling Graphic */}
                <div style={{
                  width: '100%',
                  height: `${waterLevel}%`,
                  background: 'linear-gradient(180deg, rgba(56, 189, 248, 0.8), rgba(2, 132, 199, 0.95))',
                  borderRadius: '0 0 8px 8px',
                  transition: 'height 0.1s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: '0.85rem',
                }}>
                  {Math.round(waterLevel)}%
                </div>

                {/* High Level Sensor Line (85%) */}
                <div style={{ position: 'absolute', top: '15%', left: 0, right: 0, borderTop: '1px dashed #ef4444' }}>
                  <span style={{ position: 'absolute', right: '8px', top: '-14px', fontSize: '0.6rem', color: '#f87171', fontWeight: 700 }}>
                    High Float X1 (85%)
                  </span>
                </div>

                {/* Low Level Sensor Line (25%) */}
                <div style={{ position: 'absolute', top: '75%', left: 0, right: 0, borderTop: '1px dashed #38bdf8' }}>
                  <span style={{ position: 'absolute', right: '8px', top: '-14px', fontSize: '0.6rem', color: '#38bdf8', fontWeight: 700 }}>
                    Low Float X0 (25%)
                  </span>
                </div>
              </div>

              {/* Pump & Valve Status */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{
                  padding: '12px',
                  borderRadius: '10px',
                  background: isPumpRunning ? 'rgba(56, 189, 248, 0.2)' : 'rgba(30, 41, 59, 0.5)',
                  border: `1px solid ${isPumpRunning ? '#38bdf8' : 'rgba(255,255,255,0.06)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Droplets size={18} color={isPumpRunning ? '#38bdf8' : '#64748b'} />
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f8fafc' }}>Inlet Pump (Y0)</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: isPumpRunning ? '#38bdf8' : '#64748b' }}>
                    {isPumpRunning ? 'PUMPING IN' : 'IDLE'}
                  </span>
                </div>

                {/* Manual Drain Valve Simulation Toggle */}
                <button
                  onClick={() => onSetInputState('X2', !hardwareState.inputs['X2'])}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: hardwareState.inputs['X2'] ? '#0284c7' : 'rgba(255,255,255,0.04)',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Auto Mode Selector (X2): {hardwareState.inputs['X2'] ? 'AUTO' : 'MANUAL'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCENARIO 4: 4-WAY TRAFFIC LIGHT */}
        {/* ========================================================================= */}
        {activeScenario === 'traffic_light' && (
          <div style={{
            width: '100%',
            maxWidth: '750px',
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(234, 179, 8, 0.25)',
            borderRadius: '16px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#f8fafc', margin: 0 }}>
                4-Way Intersection Traffic Light Controller
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                North-South Signals (Red Y0, Yellow Y1, Green Y2) vs East-West Signals (Red Y3, Yellow Y4, Green Y5).
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              {/* North-South Traffic Light Post */}
              <div style={{
                background: '#090d16',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#f8fafc' }}>
                  North-South (N/S) Signal
                </span>
                <div style={{
                  width: '50px',
                  background: '#1e293b',
                  borderRadius: '25px',
                  padding: '10px 0',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                  border: '2px solid #334155',
                }}>
                  {/* RED Y0 */}
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y0'] ? '#ef4444' : '#450a0a', boxShadow: hardwareState.outputs['Y0'] ? '0 0 16px #ef4444' : 'none' }} />
                  {/* YELLOW Y1 */}
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y1'] ? '#eab308' : '#422006', boxShadow: hardwareState.outputs['Y1'] ? '0 0 16px #eab308' : 'none' }} />
                  {/* GREEN Y2 */}
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y2'] ? '#22c55e' : '#052e16', boxShadow: hardwareState.outputs['Y2'] ? '0 0 16px #22c55e' : 'none' }} />
                </div>
              </div>

              {/* East-West Traffic Light Post */}
              <div style={{
                background: '#090d16',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#f8fafc' }}>
                  East-West (E/W) Signal
                </span>
                <div style={{
                  width: '50px',
                  background: '#1e293b',
                  borderRadius: '25px',
                  padding: '10px 0',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                  border: '2px solid #334155',
                }}>
                  {/* RED Y3 */}
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y3'] ? '#ef4444' : '#450a0a', boxShadow: hardwareState.outputs['Y3'] ? '0 0 16px #ef4444' : 'none' }} />
                  {/* YELLOW Y4 */}
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y4'] ? '#eab308' : '#422006', boxShadow: hardwareState.outputs['Y4'] ? '0 0 16px #eab308' : 'none' }} />
                  {/* GREEN Y5 */}
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y5'] ? '#22c55e' : '#052e16', boxShadow: hardwareState.outputs['Y5'] ? '0 0 16px #22c55e' : 'none' }} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCENARIO 5: PNEUMATIC CYLINDER */}
        {/* ========================================================================= */}
        {activeScenario === 'pneumatic_cylinder' && (
          <div style={{
            width: '100%',
            maxWidth: '750px',
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '16px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#f8fafc', margin: 0 }}>
                Double-Acting Pneumatic Cylinder Actuator
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                Extend Solenoid (Y0) & Retract Solenoid (Y1) with Magnetic Reed Switches (X0 Retracted, X1 Extended).
              </p>
            </div>

            <div style={{
              height: '140px',
              background: '#090d16',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.1)',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              padding: '0 40px',
            }}>
              {/* Cylinder Barrel */}
              <div style={{
                width: '240px',
                height: '60px',
                background: '#1e293b',
                borderRadius: '8px',
                border: '2px solid #475569',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}>
                {/* Magnetic Reed Switch Retracted (X0) */}
                <div style={{ position: 'absolute', left: '10px', top: '-14px', width: '12px', height: '12px', borderRadius: '50%', background: hardwareState.inputs['X0'] ? '#22c55e' : '#475569', boxShadow: hardwareState.inputs['X0'] ? '0 0 8px #22c55e' : 'none' }}>
                  <span style={{ position: 'absolute', top: '-14px', left: '-6px', fontSize: '0.55rem', color: '#38bdf8', fontWeight: 800 }}>X0</span>
                </div>

                {/* Magnetic Reed Switch Extended (X1) */}
                <div style={{ position: 'absolute', right: '10px', top: '-14px', width: '12px', height: '12px', borderRadius: '50%', background: hardwareState.inputs['X1'] ? '#22c55e' : '#475569', boxShadow: hardwareState.inputs['X1'] ? '0 0 8px #22c55e' : 'none' }}>
                  <span style={{ position: 'absolute', top: '-14px', left: '-6px', fontSize: '0.55rem', color: '#38bdf8', fontWeight: 800 }}>X1</span>
                </div>

                {/* Piston Rod Extending Out */}
                <div style={{
                  position: 'absolute',
                  left: `${(cylinderPosition / 100) * 160 + 20}px`,
                  width: '200px',
                  height: '16px',
                  background: 'linear-gradient(180deg, #e2e8f0, #94a3b8)',
                  borderRadius: '4px',
                  border: '1px solid #64748b',
                  transition: 'left 0.05s linear',
                }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
