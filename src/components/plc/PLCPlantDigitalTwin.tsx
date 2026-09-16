import React, { useState, useEffect, useMemo } from 'react';
import type { PLCHardwareState, PLCScenarioId, PLCRung, PLCLadderElement } from '../../types/plc';
import {
  RotateCw,
  RotateCcw,
  Play,
  Square,
  AlertTriangle,
  Activity,
  Gauge,
  Package,
  Zap,
  Flame,
  Clock,
  Hash,
  Cpu,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';

interface Props {
  hardwareState: PLCHardwareState;
  rungs?: PLCRung[];
  activeScenario: PLCScenarioId;
  onSelectScenario: (scenario: PLCScenarioId) => void;
  onSetInputState: (address: string, value: boolean) => void;
  onTriggerPulseInput?: (address: string) => void;
}

export const PLCPlantDigitalTwin: React.FC<Props> = ({
  hardwareState,
  rungs = [],
  activeScenario,
  onSelectScenario,
  onSetInputState,
}) => {
  // Motor state animation
  const [motorRpm, setMotorRpm] = useState(0);
  const isMotorFwd = !!hardwareState.outputs['Y0'];
  const isMotorRev = !!hardwareState.outputs['Y1'];
  const isMotorEnergized = isMotorFwd || isMotorRev;

  // Conveyor animation state
  const [boxPosition, setBoxPosition] = useState(10);
  const isConveyorRunning = !!hardwareState.outputs['Y0'];
  const isDiverterKicking = !!hardwareState.outputs['Y1'];

  // Tank water level state
  const [waterLevel, setWaterLevel] = useState(30); // 0% to 100%
  const isPumpRunning = !!hardwareState.outputs['Y0'];
  const isDrainActive = !!hardwareState.outputs['Y1'];

  // Pneumatic Cylinder state
  const [cylinderPosition, setCylinderPosition] = useState(0); // 0 (retracted) to 100 (extended)
  const isExtendSolenoid = !!hardwareState.outputs['Y0'];
  const isRetractSolenoid = !!hardwareState.outputs['Y1'];

  // 1. Motor RPM smooth interpolation (with forward & reverse support)
  useEffect(() => {
    const timer = setInterval(() => {
      setMotorRpm((prev) => {
        if (isMotorFwd) {
          return Math.min(1450, prev >= 0 ? prev + 60 : prev + 120);
        } else if (isMotorRev) {
          return Math.max(-1450, prev <= 0 ? prev - 60 : prev - 120);
        } else {
          if (prev > 0) return Math.max(0, prev - 80);
          if (prev < 0) return Math.min(0, prev + 80);
          return 0;
        }
      });
    }, 50);
    return () => clearInterval(timer);
  }, [isMotorFwd, isMotorRev]);

  // 2. Conveyor belt box progression & optical sensor trigger
  useEffect(() => {
    if (!isConveyorRunning) return;
    const timer = setInterval(() => {
      setBoxPosition((prev) => {
        let next = prev >= 90 ? 10 : prev + 2;
        // If diverter is active around 50%, kick box off
        if (isDiverterKicking && prev >= 45 && prev <= 55) {
          next = 10;
        }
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
  }, [isConveyorRunning, isDiverterKicking, onSetInputState]);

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

  // =========================================================================
  // PARSE LADDER DIAGRAM FOR THE ADAPTIVE DIGITAL TWIN
  // =========================================================================
  const ladderUnits = useMemo(() => {
    if (!rungs || rungs.length === 0) return [];

    return rungs.map((rung, index) => {
      // Collect input elements used on this rung
      const inputElements: PLCLadderElement[] = [];
      const extractInputs = (items: typeof rung.items) => {
        for (const item of items) {
          if ('isParallelBranch' in item) {
            for (const path of item.paths) {
              extractInputs(path.elements as any);
            }
          } else {
            inputElements.push(item as PLCLadderElement);
          }
        }
      };
      extractInputs(rung.items);

      // Collect primary output element
      const outputElem = rung.outputs[0] || null;
      const address = outputElem?.address || `Y${index}`;
      const tag = outputElem?.tag || `Rung_${index + 1}_Output`;
      const label = outputElem?.label || `Output Device ${index + 1}`;
      const type = outputElem?.type || 'COIL';
      const isEnergized = !!outputElem?.isEnergized || (type === 'COIL' && !!hardwareState.outputs[address]);

      // Classify process device archetype based on tag/label/type
      let deviceType: 'motor' | 'valve' | 'cylinder' | 'heater' | 'light' | 'fan' | 'timer' | 'counter' | 'contactor' = 'contactor';
      const text = `${tag} ${label} ${type}`.toLowerCase();

      if (type === 'TON' || type === 'TOF' || type === 'TP' || type === 'RTO') {
        deviceType = 'timer';
      } else if (type === 'CTU' || type === 'CTD' || type === 'CTUD') {
        deviceType = 'counter';
      } else if (text.includes('motor') || text.includes('pump') || text.includes('conveyor') || text.includes('drive')) {
        deviceType = 'motor';
      } else if (text.includes('valve') || text.includes('drain') || text.includes('fill') || text.includes('flow') || text.includes('pipe')) {
        deviceType = 'valve';
      } else if (text.includes('cylinder') || text.includes('piston') || text.includes('extend') || text.includes('retract') || text.includes('solenoid')) {
        deviceType = 'cylinder';
      } else if (text.includes('heater') || text.includes('temp') || text.includes('heat') || text.includes('oven')) {
        deviceType = 'heater';
      } else if (text.includes('fan') || text.includes('blower') || text.includes('cool')) {
        deviceType = 'fan';
      } else if (text.includes('light') || text.includes('lamp') || text.includes('signal') || text.includes('led') || text.includes('beacon') || text.includes('alarm') || text.includes('siren')) {
        deviceType = 'light';
      }

      return {
        rungIndex: index,
        rungId: rung.id,
        rungTitle: rung.title,
        outputElem,
        address,
        tag,
        label,
        type,
        deviceType,
        isEnergized,
        inputs: inputElements,
      };
    });
  }, [rungs, hardwareState]);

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
        flexWrap: 'wrap',
        gap: '8px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={16} color="#38bdf8" />
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f8fafc' }}>
            Digital Twin Plant Simulator
          </span>
          <span style={{
            fontSize: '0.62rem',
            padding: '2px 6px',
            borderRadius: '4px',
            background: 'rgba(56, 189, 248, 0.15)',
            color: '#38bdf8',
            fontWeight: 800,
            border: '1px solid rgba(56, 189, 248, 0.3)',
          }}>
            LIVE LADDER SYNC
          </span>
        </div>

        {/* Scenario Pills */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'adaptive_ladder', label: '⚡ Adaptive Ladder Process', highlight: true },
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
                  border: isActive
                    ? '1px solid #38bdf8'
                    : sc.highlight
                      ? '1px solid rgba(56, 189, 248, 0.3)'
                      : '1px solid rgba(255,255,255,0.08)',
                  background: isActive
                    ? 'linear-gradient(135deg, #0284c7, #0369a1)'
                    : sc.highlight
                      ? 'rgba(56, 189, 248, 0.08)'
                      : 'rgba(255,255,255,0.04)',
                  color: isActive ? '#fff' : sc.highlight ? '#38bdf8' : '#94a3b8',
                  fontSize: '0.72rem',
                  fontWeight: isActive || sc.highlight ? 800 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  boxShadow: isActive ? '0 0 10px rgba(56, 189, 248, 0.3)' : 'none',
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
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: 'radial-gradient(ellipse at center, #111827 0%, #030712 100%)',
      }}>

        {/* ========================================================================= */}
        {/* SCENARIO 0: ADAPTIVE LADDER PROCESS TWIN (DYNAMIC PROCESS ACCORDING TO LADDER) */}
        {/* ========================================================================= */}
        {activeScenario === 'adaptive_ladder' && (
          <div style={{
            width: '100%',
            maxWidth: '900px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}>
            {/* Header Description */}
            <div style={{
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '14px',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Zap size={18} color="#38bdf8" />
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 900, color: '#f8fafc', margin: 0 }}>
                    Adaptive Process Plant: Live Ladder Diagram Visualization
                  </h3>
                </div>
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                  Every rung and output in your Ladder Diagram dynamically generates its corresponding physical machinery and sensors here.
                </p>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: 'rgba(30, 41, 59, 0.6)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Total Process Units:</span>
                <strong style={{ fontSize: '0.85rem', color: '#38bdf8' }}>{ladderUnits.length}</strong>
              </div>
            </div>

            {/* Empty Ladder State CTA */}
            {ladderUnits.length === 0 ? (
              <div style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px dashed rgba(255, 255, 255, 0.15)',
                borderRadius: '16px',
                padding: '48px 24px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '14px',
              }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: 'rgba(56, 189, 248, 0.1)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Cpu size={28} color="#38bdf8" />
                </div>
                <div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
                    Plant Twin on Standby: Ladder Diagram is Empty
                  </h4>
                  <p style={{ fontSize: '0.8rem', color: '#94a3b8', maxWidth: '480px', margin: '8px auto 0 auto', lineHeight: 1.5 }}>
                    Add rungs with output coils (Y0..Y7), timers (T0..T7), or counters (C0..C7) in the Ladder Canvas on the left to spawn live animated machinery!
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <button
                    onClick={() => onSelectScenario('dol_motor')}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                      background: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    View 3-Phase Motor Twin
                  </button>
                  <button
                    onClick={() => onSelectScenario('conveyor_sorting')}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(168, 85, 247, 0.4)',
                      background: 'rgba(168, 85, 247, 0.15)',
                      color: '#c084fc',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    View Conveyor Twin
                  </button>
                </div>
              </div>
            ) : (
              /* Grid of Dynamically Generated Machinery Units According to Ladder Diagram */
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '16px' }}>
                {ladderUnits.map((unit) => {
                  const timerState = hardwareState.timers[unit.address];
                  const counterState = hardwareState.counters[unit.address];
                  const timerProgress = timerState ? Math.min(100, (timerState.ET / Math.max(1, timerState.PT)) * 100) : 0;
                  const counterProgress = counterState ? Math.min(100, (counterState.CV / Math.max(1, counterState.PV)) * 100) : 0;

                  return (
                    <div
                      key={unit.rungId}
                      style={{
                        background: 'rgba(15, 23, 42, 0.9)',
                        border: `1px solid ${unit.isEnergized ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)'}`,
                        borderRadius: '14px',
                        padding: '16px',
                        boxShadow: unit.isEnergized ? '0 8px 25px rgba(56, 189, 248, 0.2)' : '0 4px 15px rgba(0,0,0,0.4)',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '14px',
                      }}
                    >
                      {/* Unit Header */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 900,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: '#0284c7',
                            color: '#fff',
                          }}>
                            Rung #{unit.rungIndex}
                          </span>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f8fafc' }}>
                              {unit.label || unit.tag}
                            </div>
                            <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
                              Address: <strong style={{ color: '#38bdf8' }}>{unit.address}</strong> | Type: {unit.type}
                            </div>
                          </div>
                        </div>

                        <div style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: unit.isEnergized ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.1)',
                          border: `1px solid ${unit.isEnergized ? '#22c55e' : '#ef4444'}`,
                          color: unit.isEnergized ? '#4ade80' : '#f87171',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}>
                          {unit.isEnergized ? '⚡ ACTIVE' : '🛑 OFF'}
                        </div>
                      </div>

                      {/* Dynamic Machine Physical Graphic */}
                      <div style={{
                        height: '130px',
                        background: '#090d16',
                        borderRadius: '10px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        overflow: 'hidden',
                        padding: '12px',
                      }}>
                        {/* 1. MOTOR / DRIVE */}
                        {unit.deviceType === 'motor' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <div style={{
                              width: '80px',
                              height: '80px',
                              borderRadius: '50%',
                              background: 'radial-gradient(circle, #334155 0%, #0f172a 100%)',
                              border: `3px solid ${unit.isEnergized ? '#38bdf8' : '#475569'}`,
                              boxShadow: unit.isEnergized ? '0 0 20px rgba(56, 189, 248, 0.4)' : 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              position: 'relative',
                            }}>
                              <div style={{
                                animation: unit.isEnergized ? 'spin 0.3s linear infinite' : 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}>
                                <RotateCw size={44} color={unit.isEnergized ? '#38bdf8' : '#64748b'} />
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Rotor Velocity:</div>
                              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: unit.isEnergized ? '#38bdf8' : '#64748b', fontFamily: 'monospace' }}>
                                {unit.isEnergized ? '1450 RPM' : '0 RPM'}
                              </div>
                              <div style={{ fontSize: '0.65rem', color: unit.isEnergized ? '#4ade80' : '#94a3b8', marginTop: '2px' }}>
                                {unit.isEnergized ? '⚡ Current Draw: 8.4A' : 'Standby / De-energized'}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 2. SOLENOID VALVE / FLUID PIPE */}
                        {unit.deviceType === 'valve' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', width: '100%', justifyContent: 'center' }}>
                            <div style={{
                              position: 'relative',
                              width: '180px',
                              height: '30px',
                              background: '#1e293b',
                              borderRadius: '6px',
                              border: '2px solid #475569',
                              display: 'flex',
                              alignItems: 'center',
                              overflow: 'hidden',
                            }}>
                              {unit.isEnergized && (
                                <div style={{
                                  width: '100%',
                                  height: '100%',
                                  background: 'linear-gradient(90deg, #0284c7, #38bdf8, #0284c7)',
                                  backgroundSize: '200% 100%',
                                  animation: 'flowingWater 1s linear infinite',
                                }} />
                              )}
                              <div style={{
                                position: 'absolute',
                                left: '50%',
                                transform: 'translateX(-50%)',
                                width: '20px',
                                height: '40px',
                                background: unit.isEnergized ? '#22c55e' : '#ef4444',
                                borderRadius: '4px',
                                border: '2px solid #fff',
                                boxShadow: unit.isEnergized ? '0 0 10px #22c55e' : 'none',
                              }} />
                            </div>
                            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: unit.isEnergized ? '#38bdf8' : '#94a3b8' }}>
                              {unit.isEnergized ? '🌊 Valve Open (Flowing)' : '🔒 Valve Closed (Sealed)'}
                            </div>
                          </div>
                        )}

                        {/* 3. PNEUMATIC CYLINDER */}
                        {unit.deviceType === 'cylinder' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%', justifyContent: 'center' }}>
                            <div style={{
                              width: '180px',
                              height: '40px',
                              background: '#1e293b',
                              borderRadius: '6px',
                              border: '2px solid #475569',
                              position: 'relative',
                              display: 'flex',
                              alignItems: 'center',
                            }}>
                              <div style={{
                                position: 'absolute',
                                left: unit.isEnergized ? '90px' : '10px',
                                width: '120px',
                                height: '14px',
                                background: 'linear-gradient(180deg, #e2e8f0, #94a3b8)',
                                borderRadius: '3px',
                                border: '1px solid #64748b',
                                transition: 'left 0.25s ease-in-out',
                              }} />
                            </div>
                            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: unit.isEnergized ? '#38bdf8' : '#94a3b8' }}>
                              {unit.isEnergized ? '➡️ Stroke: Extended (100%)' : '⬅️ Stroke: Retracted (0%)'}
                            </div>
                          </div>
                        )}

                        {/* 4. HEATER / FURNACE */}
                        {unit.deviceType === 'heater' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <div style={{
                              width: '60px',
                              height: '60px',
                              borderRadius: '12px',
                              background: unit.isEnergized ? 'radial-gradient(circle, #f97316 0%, #7c2d12 100%)' : '#1e293b',
                              border: `2px solid ${unit.isEnergized ? '#ea580c' : '#475569'}`,
                              boxShadow: unit.isEnergized ? '0 0 25px rgba(249, 115, 22, 0.6)' : 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}>
                              <Flame size={32} color={unit.isEnergized ? '#fff' : '#64748b'} />
                            </div>
                            <div>
                              <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Core Temperature:</div>
                              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: unit.isEnergized ? '#f97316' : '#64748b', fontFamily: 'monospace' }}>
                                {unit.isEnergized ? '240°C (Active)' : '25°C (Ambient)'}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 5. SIGNAL LIGHT / BEACON */}
                        {unit.deviceType === 'light' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <div style={{
                              width: '50px',
                              height: '50px',
                              borderRadius: '50%',
                              background: unit.isEnergized ? '#22c55e' : '#1e293b',
                              border: `3px solid ${unit.isEnergized ? '#4ade80' : '#475569'}`,
                              boxShadow: unit.isEnergized ? '0 0 30px #22c55e' : 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}>
                              <Sparkles size={24} color={unit.isEnergized ? '#fff' : '#64748b'} />
                            </div>
                            <div>
                              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: unit.isEnergized ? '#4ade80' : '#94a3b8' }}>
                                {unit.isEnergized ? '💡 High-Intensity Beacon Active' : 'Off / Standby'}
                              </div>
                              <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>24VDC Pilot Indicator</div>
                            </div>
                          </div>
                        )}

                        {/* 6. TIMER (TON / TOF / TP / RTO) */}
                        {unit.deviceType === 'timer' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', width: '100%', padding: '0 10px' }}>
                            <div style={{
                              width: '50px',
                              height: '50px',
                              borderRadius: '50%',
                              background: '#1e293b',
                              border: `2px solid ${timerState?.Q ? '#22c55e' : '#38bdf8'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}>
                              <Clock size={24} color={timerState?.Q ? '#22c55e' : '#38bdf8'} />
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '4px' }}>
                                <span>Elapsed: <strong style={{ color: '#38bdf8' }}>{timerState?.ET || 0} ms</strong></span>
                                <span>Preset: <strong style={{ color: '#f8fafc' }}>{timerState?.PT || 3000} ms</strong></span>
                              </div>
                              <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ width: `${timerProgress}%`, height: '100%', background: timerState?.Q ? '#22c55e' : '#38bdf8', transition: 'width 0.05s linear' }} />
                              </div>
                              <div style={{ fontSize: '0.65rem', color: timerState?.Q ? '#4ade80' : '#94a3b8', marginTop: '4px', fontWeight: 700 }}>
                                {timerState?.Q ? '✅ Timer Done Bit (Q = TRUE)' : '⏱️ Counting / Timing in Progress...'}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 7. COUNTER (CTU / CTD) */}
                        {unit.deviceType === 'counter' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', width: '100%', padding: '0 10px' }}>
                            <div style={{
                              width: '50px',
                              height: '50px',
                              borderRadius: '12px',
                              background: '#1e293b',
                              border: `2px solid ${counterState?.Q ? '#22c55e' : '#a855f7'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}>
                              <Hash size={24} color={counterState?.Q ? '#22c55e' : '#a855f7'} />
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '4px' }}>
                                <span>Tally Count (CV): <strong style={{ color: '#c084fc' }}>{counterState?.CV || 0}</strong></span>
                                <span>Batch Target (PV): <strong style={{ color: '#f8fafc' }}>{counterState?.PV || 5}</strong></span>
                              </div>
                              <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ width: `${counterProgress}%`, height: '100%', background: counterState?.Q ? '#22c55e' : '#a855f7', transition: 'width 0.1s ease' }} />
                              </div>
                              <div style={{ fontSize: '0.65rem', color: counterState?.Q ? '#4ade80' : '#94a3b8', marginTop: '4px', fontWeight: 700 }}>
                                {counterState?.Q ? '🎉 Batch Target Reached (Q = TRUE)' : '📦 Counting Parts...'}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 8. STANDARD CONTACTOR / RELAY */}
                        {unit.deviceType === 'contactor' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <div style={{
                              width: '60px',
                              height: '60px',
                              borderRadius: '8px',
                              background: '#1e293b',
                              border: `2px solid ${unit.isEnergized ? '#38bdf8' : '#475569'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: unit.isEnergized ? '0 0 20px rgba(56, 189, 248, 0.4)' : 'none',
                            }}>
                              <Zap size={30} color={unit.isEnergized ? '#38bdf8' : '#64748b'} />
                            </div>
                            <div>
                              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: unit.isEnergized ? '#38bdf8' : '#94a3b8' }}>
                                {unit.isEnergized ? '⚡ Contactor Closed (Power Flowing)' : '🔒 Contactor Open (Isolated)'}
                              </div>
                              <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>Load: 400VAC / 3-Phase</div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Interactive Trigger Buttons Connected to this Rung's Inputs */}
                      {unit.inputs.length > 0 && (
                        <div style={{
                          background: 'rgba(30, 41, 59, 0.4)',
                          borderRadius: '8px',
                          padding: '10px',
                          border: '1px solid rgba(255,255,255,0.06)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}>
                          <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>
                            Direct Test Controls for Rung #{unit.rungIndex}:
                          </span>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {unit.inputs.map((inp) => {
                              const isInputActive = !!hardwareState.inputs[inp.address];
                              return (
                                <button
                                  key={inp.id}
                                  onClick={() => onSetInputState(inp.address, !isInputActive)}
                                  style={{
                                    padding: '5px 10px',
                                    borderRadius: '6px',
                                    border: `1px solid ${isInputActive ? '#22c55e' : 'rgba(255,255,255,0.15)'}`,
                                    background: isInputActive ? 'rgba(34, 197, 94, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                                    color: isInputActive ? '#4ade80' : '#f8fafc',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                  }}
                                >
                                  {isInputActive ? <ToggleRight size={14} color="#4ade80" /> : <ToggleLeft size={14} color="#94a3b8" />}
                                  <span>{inp.label || inp.tag} ({inp.address})</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCENARIO 1: 3-PHASE INDUCTION MOTOR (DOL / FWD-REV / STAR-DELTA) */}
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
                  Controlled via Main Contactor KM1 (Output Y0) & Reverse KM2 (Y1). Test Start (X0), Stop (X1), and Overload (X3).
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
                {isMotorFwd ? '⚡ MOTOR RUNNING (FWD)' : isMotorRev ? '⚡ MOTOR RUNNING (REV)' : '🛑 STOPPED'}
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
                  <div style={{
                    animation: isMotorFwd ? 'spin 0.2s linear infinite' : isMotorRev ? 'spinRev 0.2s linear infinite' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {isMotorRev ? (
                      <RotateCcw size={70} color={isMotorEnergized ? '#38bdf8' : '#64748b'} />
                    ) : (
                      <RotateCw size={70} color={isMotorEnergized ? '#38bdf8' : '#64748b'} />
                    )}
                  </div>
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
                    <div style={{ width: `${(Math.abs(motorRpm) / 1450) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #38bdf8, #22c55e)', transition: 'width 0.1s linear' }} />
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
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f8fafc' }}>Run Coil (Y0)</span>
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
              <div style={{
                position: 'absolute',
                left: '20px',
                right: '20px',
                height: '24px',
                background: '#334155',
                borderRadius: '6px',
                border: '2px solid #475569',
              }} />

              {/* Moving Box */}
              <div style={{
                position: 'absolute',
                left: `${boxPosition}%`,
                width: '40px',
                height: '40px',
                background: '#f59e0b',
                borderRadius: '6px',
                border: '2px solid #d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 10px rgba(0,0,0,0.5)',
                transition: 'left 0.06s linear',
              }}>
                <Package size={22} color="#fff" />
              </div>

              {/* Photoelectric Optical Sensor X0 */}
              <div style={{
                position: 'absolute',
                left: '50%',
                top: '20px',
                transform: 'translateX(-50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
              }}>
                <div style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: hardwareState.inputs['X0'] ? '#22c55e' : '#ef4444',
                  boxShadow: hardwareState.inputs['X0'] ? '0 0 12px #22c55e' : 'none',
                }} />
                <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#38bdf8' }}>Sensor X0</span>
              </div>
            </div>

            {/* Conveyor Controls */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onMouseDown={() => onSetInputState('X0', true)}
                onMouseUp={() => onSetInputState('X0', false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Pulse Optical Sensor (X0)
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCENARIO 3: WATER TANK LEVEL */}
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
                Dual Water Reservoir with Automated Level Control
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                Fill Pump (Y0), Drain Valve (Y1), Low Float Switch (X0), and High Float Switch (X1).
              </p>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{
                width: '180px',
                height: '200px',
                background: '#090d16',
                borderRadius: '12px',
                border: '2px solid #475569',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'flex-end',
              }}>
                <div style={{
                  width: '100%',
                  height: `${waterLevel}%`,
                  background: 'linear-gradient(180deg, #38bdf8, #0284c7)',
                  transition: 'height 0.1s linear',
                }} />
                <div style={{
                  position: 'absolute',
                  top: '10px',
                  left: '10px',
                  fontSize: '0.85rem',
                  fontWeight: 900,
                  color: '#fff',
                }}>
                  {Math.round(waterLevel)}%
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCENARIO 4: TRAFFIC LIGHT CONTROLLER */}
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
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y0'] ? '#ef4444' : '#450a0a', boxShadow: hardwareState.outputs['Y0'] ? '0 0 16px #ef4444' : 'none' }} />
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y1'] ? '#eab308' : '#422006', boxShadow: hardwareState.outputs['Y1'] ? '0 0 16px #eab308' : 'none' }} />
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y2'] ? '#22c55e' : '#052e16', boxShadow: hardwareState.outputs['Y2'] ? '0 0 16px #22c55e' : 'none' }} />
                </div>
              </div>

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
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y3'] ? '#ef4444' : '#450a0a', boxShadow: hardwareState.outputs['Y3'] ? '0 0 16px #ef4444' : 'none' }} />
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: hardwareState.outputs['Y4'] ? '#eab308' : '#422006', boxShadow: hardwareState.outputs['Y4'] ? '0 0 16px #eab308' : 'none' }} />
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
                <div style={{ position: 'absolute', left: '10px', top: '-14px', width: '12px', height: '12px', borderRadius: '50%', background: hardwareState.inputs['X0'] ? '#22c55e' : '#475569', boxShadow: hardwareState.inputs['X0'] ? '0 0 8px #22c55e' : 'none' }}>
                  <span style={{ position: 'absolute', top: '-14px', left: '-6px', fontSize: '0.55rem', color: '#38bdf8', fontWeight: 800 }}>X0</span>
                </div>

                <div style={{ position: 'absolute', right: '10px', top: '-14px', width: '12px', height: '12px', borderRadius: '50%', background: hardwareState.inputs['X1'] ? '#22c55e' : '#475569', boxShadow: hardwareState.inputs['X1'] ? '0 0 8px #22c55e' : 'none' }}>
                  <span style={{ position: 'absolute', top: '-14px', left: '-6px', fontSize: '0.55rem', color: '#38bdf8', fontWeight: 800 }}>X1</span>
                </div>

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
