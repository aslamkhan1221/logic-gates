import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import type {
  PLCRung,
  PLCLadderElement,
  PLCHardwareState,
  PLCRunMode,
  PLCSimulationStats,
  PLCScenarioId,
  PLCParallelBranch,
  PLCElementType,
} from '../../types/plc';
import {
  createInitialHardwareState,
  executePLCScanCycle,
  generateInstructionListCode,
  generateStructuredTextCode,
} from '../../engine/plcEngine';
import { PLC_PRESETS } from './PLCPresets';
import { PLC_MISSIONS } from '../../data/plcMissions';
import { PLCComponentPalette } from './PLCComponentPalette';
import { PLCLadderCanvas } from './PLCLadderCanvas';
import { PLCIOPanel } from './PLCIOPanel';
import { PLCPlantDigitalTwin } from './PLCPlantDigitalTwin';
import { PLCTimingAnalyzer } from './PLCTimingAnalyzer';
import { PLCEditElementModal } from './PLCEditElementModal';
import { PLCBeginnerGuide } from './PLCBeginnerGuide';
import {
  Play,
  Square,
  StepForward,
  RotateCcw,
  BookOpen,
  Download,
  Upload,
  FileCode,
  Activity,
  Layers,
  Sparkles,
  Sliders,
  Volume2,
  VolumeX,
  Columns,
  Trophy,
  CheckCircle,
  Trash2,
} from 'lucide-react';

export const PLCSimulator: React.FC = () => {
  // State 1: Ladder Logic Rungs
  // State 1: Ladder Logic Rungs (Default to EMPTY screen)
  const [rungs, setRungs] = useState<PLCRung[]>(() => {
    const saved = localStorage.getItem('plc_ladder_rungs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* fallback */ }
    }
    return []; // Default empty
  });

  // State 2: PLC Hardware & Memory State
  const [hardwareState, setHardwareState] = useState<PLCHardwareState>(() => createInitialHardwareState());

  // State 3: Execution Controls
  const [runMode, setRunMode] = useState<PLCRunMode>('RUN');
  const [scanSpeedMs, setScanSpeedMs] = useState<number>(50);
  const [activeRungId, setActiveRungId] = useState<string | null>(null);
  const [stats, setStats] = useState<PLCSimulationStats>({
    scanTimeMs: 1.2,
    scanCycles: 0,
    activeRungsCount: 0,
    energizedCoilsCount: 0,
    cpuLoadPercent: 4,
  });

  // State 4: Active Views & Layouts
  // Default to 'split' mode so user simultaneously sees Machine Twin + Ladder Logic!
  const [activeView, setActiveView] = useState<'split' | 'canvas' | 'twin' | 'missions' | 'io' | 'waveform' | 'code' | 'guide'>('split');
  const [activeScenario, setActiveScenario] = useState<PLCScenarioId>('dol_motor');
  const [editingElement, setEditingElement] = useState<PLCLadderElement | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(true);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('empty');

  // State 5: Interactive Missions & Challenges
  const [activeMissionId, setActiveMissionId] = useState<string>(PLC_MISSIONS[0].id);
  const [missionStatusMessage, setMissionStatusMessage] = useState<string>('');
  const [missionCompleted, setMissionCompleted] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Audio Click Synthesizer for Industrial Contactor / Relay Clicks
  const playRelayClick = useCallback((pitch = 600) => {
    if (!isAudioEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.04);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch (e) {
      // AudioContext unavailable
    }
  }, [isAudioEnabled]);

  // Save rungs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('plc_ladder_rungs', JSON.stringify(rungs));
    } catch (e) {
      // ignore
    }
  }, [rungs]);

  // Master Continuous Scan Cycle Loop (RUN mode)
  useEffect(() => {
    if (runMode !== 'RUN') return;

    const interval = setInterval(() => {
      setHardwareState((currentHw) => {
        const { hardwareState: updatedHw, stats: scanStats } = executePLCScanCycle(
          rungs,
          currentHw,
          scanSpeedMs
        );
        setStats((prev) => ({
          ...scanStats,
          scanCycles: prev.scanCycles + 1,
        }));
        return { ...updatedHw };
      });
    }, scanSpeedMs);

    return () => clearInterval(interval);
  }, [runMode, scanSpeedMs, rungs]);

  // Single Step Scan Cycle
  const handleSingleStep = () => {
    playRelayClick(800);
    setHardwareState((currentHw) => {
      const { hardwareState: updatedHw, stats: scanStats } = executePLCScanCycle(
        rungs,
        currentHw,
        scanSpeedMs
      );
      setStats((prev) => ({
        ...scanStats,
        scanCycles: prev.scanCycles + 1,
      }));
      return { ...updatedHw };
    });
  };

  // Reset Simulator
  const handleReset = () => {
    playRelayClick(400);
    setHardwareState(createInitialHardwareState());
    setStats((prev) => ({ ...prev, scanCycles: 0 }));
  };

  // Delete / Clear Screen to Fresh Empty State
  const handleClearAll = () => {
    playRelayClick(350);
    setRungs([]);
    setActiveRungId(null);
    setSelectedPresetId('empty');
    handleReset();
    try {
      localStorage.removeItem('plc_ladder_rungs');
    } catch (e) {
      // ignore
    }
  };

  // Preset Loader
  const handleLoadPreset = (presetId: string) => {
    if (presetId === 'empty') {
      handleClearAll();
      return;
    }
    const p = PLC_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setSelectedPresetId(presetId);
    setRungs(JSON.parse(JSON.stringify(p.rungs)));
    setActiveRungId(p.rungs[0]?.id || null);
    handleReset();

    // Map appropriate scenario twin
    if (presetId === 'dol_motor_starter' || presetId === 'fwd_rev_motor' || presetId === 'star_delta_starter') {
      setActiveScenario('dol_motor');
    } else if (presetId === 'conveyor_counter_batch') {
      setActiveScenario('conveyor_sorting');
    } else if (presetId === 'tank_level_control') {
      setActiveScenario('tank_level');
    } else if (presetId === 'flashing_oscillator') {
      setActiveScenario('traffic_light');
    }
  };

  // Mission Loader
  const handleLoadMission = (missionId: string) => {
    const mission = PLC_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    setActiveMissionId(missionId);
    setRungs(JSON.parse(JSON.stringify(mission.initialRungs)));
    setActiveScenario(mission.scenarioId);
    setActiveRungId(mission.initialRungs[0]?.id || null);
    setMissionCompleted(false);
    setMissionStatusMessage('');
    handleReset();
  };

  // Validate Active Mission
  const handleValidateMission = () => {
    const mission = PLC_MISSIONS.find((m) => m.id === activeMissionId);
    if (!mission) return;

    const result = mission.validate(rungs, hardwareState);
    setMissionStatusMessage(result.message);

    if (result.passed) {
      setMissionCompleted(true);
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  };

  // Hardware I/O Handlers
  const handleToggleInput = (address: string) => {
    playRelayClick(750);
    setHardwareState((prev) => ({
      ...prev,
      inputs: {
        ...prev.inputs,
        [address]: !prev.inputs[address],
      },
    }));
  };

  const handlePressMomentaryInput = (address: string, isPressed: boolean) => {
    if (isPressed) playRelayClick(900);
    setHardwareState((prev) => ({
      ...prev,
      inputs: {
        ...prev.inputs,
        [address]: isPressed,
      },
    }));
  };

  const handleForceTag = (address: string, value: boolean | number | undefined) => {
    setHardwareState((prev) => {
      const updatedForces = { ...prev.forceMap };
      if (value === undefined) {
        delete updatedForces[address];
      } else {
        updatedForces[address] = value;
      }
      return { ...prev, forceMap: updatedForces };
    });
  };

  const handleUpdateDataRegister = (address: string, value: number) => {
    setHardwareState((prev) => ({
      ...prev,
      dataRegisters: {
        ...prev.dataRegisters,
        [address]: value,
      },
    }));
  };

  // Quick Add Component to Rung
  const handleQuickAddElementToRung = (rungId: string, type: PLCElementType, category: string) => {
    playRelayClick(700);
    const targetRung = rungs.find((r) => r.id === rungId);
    if (!targetRung) return;

    const newElem: PLCLadderElement = {
      id: `elem_${Date.now()}`,
      type,
      category: category as any,
      tag: category === 'coil' ? `Motor_${rungs.length}` : `Switch_${rungs.length}`,
      address: category === 'coil' ? `Y${Math.min(7, targetRung.outputs.length)}` : `X${Math.min(7, targetRung.items.length)}`,
      label: category === 'coil' ? 'Contactor KM' : 'PB Switch',
      isEnergized: false,
    };

    if (category === 'coil' || type === 'CTR_RESET') {
      handleUpdateRung({ ...targetRung, outputs: [...targetRung.outputs, newElem] });
    } else {
      handleUpdateRung({ ...targetRung, items: [...targetRung.items, newElem] });
    }
  };

  // Rung Manipulation Handlers
  const handleAddNewRung = () => {
    playRelayClick(650);
    const newRung: PLCRung = {
      id: `rung_${Date.now()}`,
      rungNumber: rungs.length,
      title: `Rung ${rungs.length} Logic`,
      comment: '',
      isEnabled: true,
      items: [
        {
          id: `elem_${Date.now()}_no`,
          type: 'NO',
          category: 'contact',
          tag: `Start_PB_${rungs.length}`,
          address: `X${Math.min(7, rungs.length)}`,
          label: `Start (NO)`,
        },
      ],
      outputs: [
        {
          id: `elem_${Date.now()}_coil`,
          type: 'COIL',
          category: 'coil',
          tag: `Motor_${rungs.length}`,
          address: `Y${Math.min(7, rungs.length)}`,
          label: `Motor KM${rungs.length + 1}`,
        },
      ],
    };
    setRungs([...rungs, newRung]);
    setActiveRungId(newRung.id);
  };

  const handleUpdateRung = (updated: PLCRung) => {
    setRungs(rungs.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleDeleteRung = (id: string) => {
    if (rungs.length <= 1) return;
    setRungs(rungs.filter((r) => r.id !== id));
  };

  const handleDuplicateRung = (id: string) => {
    const target = rungs.find((r) => r.id === id);
    if (!target) return;
    const cloned: PLCRung = JSON.parse(JSON.stringify(target));
    cloned.id = `rung_${Date.now()}`;
    cloned.title = `${cloned.title} (Copy)`;
    const idx = rungs.findIndex((r) => r.id === id);
    const updated = [...rungs];
    updated.splice(idx + 1, 0, cloned);
    setRungs(updated);
    setActiveRungId(cloned.id);
  };

  const handleMoveRung = (id: string, direction: 'up' | 'down') => {
    const idx = rungs.findIndex((r) => r.id === id);
    if (idx < 0) return;
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === rungs.length - 1) return;

    const newIdx = direction === 'up' ? idx - 1 : idx + 1;
    const updated = [...rungs];
    const [moved] = updated.splice(idx, 1);
    updated.splice(newIdx, 0, moved);
    setRungs(updated);
  };

  // Insert Element from Palette
  const handleInsertElement = (newElem: PLCLadderElement) => {
    playRelayClick(700);
    const targetRung = rungs.find((r) => r.id === activeRungId) || rungs[0];
    if (!targetRung) return;

    if (newElem.category === 'coil' || newElem.type === 'CTR_RESET') {
      const updated: PLCRung = {
        ...targetRung,
        outputs: [...targetRung.outputs, newElem],
      };
      handleUpdateRung(updated);
    } else {
      const updated: PLCRung = {
        ...targetRung,
        items: [...targetRung.items, newElem],
      };
      handleUpdateRung(updated);
    }
  };

  // Add Parallel Branch to Rung
  const handleAddParallelBranchToRung = (rungId: string) => {
    playRelayClick(720);
    const target = rungs.find((r) => r.id === rungId);
    if (!target) return;

    const newBranch: PLCParallelBranch = {
      id: `branch_${Date.now()}`,
      isParallelBranch: true,
      paths: [
        {
          id: `path_1_${Date.now()}`,
          elements: [
            {
              id: `elem_${Date.now()}_b1`,
              type: 'NO',
              category: 'contact',
              tag: 'Start_PB',
              address: 'X0',
              label: 'Start Button',
            },
          ],
        },
        {
          id: `path_2_${Date.now()}`,
          elements: [
            {
              id: `elem_${Date.now()}_b2`,
              type: 'NO',
              category: 'contact',
              tag: 'Motor_Aux',
              address: 'Y0',
              label: 'Aux Seal-In Contact',
            },
          ],
        },
      ],
    };

    const updated: PLCRung = {
      ...target,
      items: [...target.items, newBranch],
    };
    handleUpdateRung(updated);
  };

  // Add element to specific branch path
  const handleAddElementToBranch = (rungId: string, branchId: string, pathId: string) => {
    playRelayClick(700);
    const target = rungs.find((r) => r.id === rungId);
    if (!target) return;

    const newItems = target.items.map((item) => {
      if ('isParallelBranch' in item && item.id === branchId) {
        return {
          ...item,
          paths: item.paths.map((p) => {
            if (p.id === pathId) {
              return {
                ...p,
                elements: [
                  ...p.elements,
                  {
                    id: `elem_${Date.now()}_bp`,
                    type: 'NO',
                    category: 'contact',
                    tag: 'Aux_Contact',
                    address: 'X1',
                  } as PLCLadderElement,
                ],
              };
            }
            return p;
          }),
        };
      }
      return item;
    });

    handleUpdateRung({ ...target, items: newItems });
  };

  // Element Save & Delete
  const handleSaveElement = (updated: PLCLadderElement) => {
    playRelayClick(850);
    setRungs(
      rungs.map((rung) => {
        const newItems = rung.items.map((item) => {
          if ('isParallelBranch' in item && item.isParallelBranch) {
            return {
              ...item,
              paths: item.paths.map((p) => ({
                ...p,
                elements: p.elements.map((e) => (e.id === updated.id ? updated : e)),
              })),
            };
          } else {
            return (item as PLCLadderElement).id === updated.id ? updated : item;
          }
        });

        const newOutputs = rung.outputs.map((out) => (out.id === updated.id ? updated : out));
        return { ...rung, items: newItems, outputs: newOutputs };
      })
    );
  };

  const handleDeleteElement = (elemId: string) => {
    setRungs(
      rungs.map((rung) => {
        const newItems = rung.items
          .filter((item) => {
            if ('isParallelBranch' in item) return true;
            return (item as PLCLadderElement).id !== elemId;
          })
          .map((item) => {
            if ('isParallelBranch' in item) {
              return {
                ...item,
                paths: item.paths.map((p) => ({
                  ...p,
                  elements: p.elements.filter((e) => e.id !== elemId),
                })),
              };
            }
            return item;
          });

        const newOutputs = rung.outputs.filter((out) => out.id !== elemId);
        return { ...rung, items: newItems, outputs: newOutputs };
      })
    );
  };

  // Export JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(rungs, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute('href', dataStr);
    dlAnchorElem.setAttribute('download', `plc_ladder_diagram_${Date.now()}.json`);
    dlAnchorElem.click();
  };

  // Import JSON
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], 'UTF-8');
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (Array.isArray(parsed)) {
            setRungs(parsed);
            setActiveRungId(parsed[0]?.id || null);
          }
        } catch (err) {
          alert('Invalid PLC JSON file format.');
        }
      };
    }
  };

  const activeMission = PLC_MISSIONS.find((m) => m.id === activeMissionId) || PLC_MISSIONS[0];

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: '#090d16',
      overflow: 'hidden',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      {/* Hidden File Input for JSON import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportJSON}
        accept=".json"
        style={{ display: 'none' }}
      />

      {/* TOP MASTER TOOLBAR */}
      <header style={{
        height: '56px',
        background: 'rgba(15, 23, 42, 0.98)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        flexShrink: 0,
        zIndex: 50,
      }}>
        {/* Left Brand & Engine Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(56, 189, 248, 0.4)',
            }}>
              <Layers size={18} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 900, color: '#f8fafc', lineHeight: 1.1 }}>
                PLC Simulator Pro
              </div>
              <div style={{ fontSize: '0.62rem', color: '#38bdf8', fontWeight: 700 }}>
                IEC 61131-3 Visual Studio
              </div>
            </div>
          </div>

          {/* Vertical Divider */}
          <div style={{ width: '1px', height: '28px', background: 'rgba(255,255,255,0.1)' }} />

          {/* Master PLC RUN / STOP / STEP Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={() => {
                setRunMode('RUN');
                playRelayClick(800);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                background: runMode === 'RUN' ? 'linear-gradient(135deg, #10b981, #059669)' : 'rgba(255,255,255,0.06)',
                color: runMode === 'RUN' ? '#fff' : '#94a3b8',
                fontSize: '0.78rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: runMode === 'RUN' ? '0 4px 12px rgba(16, 185, 129, 0.4)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <Play size={14} />
              RUN
            </button>

            <button
              onClick={() => {
                setRunMode('STOP');
                playRelayClick(500);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                background: runMode === 'STOP' ? 'linear-gradient(135deg, #ef4444, #b91c1c)' : 'rgba(255,255,255,0.06)',
                color: runMode === 'STOP' ? '#fff' : '#94a3b8',
                fontSize: '0.78rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <Square size={14} />
              STOP
            </button>

            <button
              onClick={handleSingleStep}
              title="Single-step one scan cycle"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(255,255,255,0.04)',
                color: '#f8fafc',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <StepForward size={14} color="#38bdf8" />
              Step
            </button>

            <button
              onClick={handleReset}
              title="Reset PLC I/O & Memory"
              style={{
                padding: '6px 8px',
                borderRadius: '8px',
                border: 'none',
                background: 'rgba(255,255,255,0.04)',
                color: '#94a3b8',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={14} />
            </button>

            {/* Scan Speed Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', color: '#94a3b8', marginLeft: '6px' }}>
              <span>Speed:</span>
              <select
                value={scanSpeedMs}
                onChange={(e) => setScanSpeedMs(Number(e.target.value))}
                style={{
                  background: '#0f172a',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: '#38bdf8',
                  padding: '3px 6px',
                  borderRadius: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value={10}>10ms (Fast)</option>
                <option value={50}>50ms (Normal)</option>
                <option value={100}>100ms (Slow)</option>
                <option value={250}>250ms (Debug)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Center Preset Selector & Clear Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Delete Screen Button */}
          <button
            onClick={handleClearAll}
            title="Delete all rungs and clear simulation screen"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              background: 'rgba(239, 68, 68, 0.15)',
              color: '#f87171',
              fontSize: '0.75rem',
              fontWeight: 800,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Trash2 size={13} />
            Delete / Clear Screen
          </button>

          <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>Preset:</span>
          <select
            value={selectedPresetId}
            onChange={(e) => handleLoadPreset(e.target.value)}
            style={{
              background: 'rgba(30, 41, 59, 0.8)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#f8fafc',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              outline: 'none',
              maxWidth: '240px',
            }}
          >
            <option value="empty">— 🗑️ Clean Empty Screen —</option>
            {PLC_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Right View Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            display: 'flex',
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            padding: '2px',
          }}>
            {[
              { id: 'split', label: 'Split Screen (Live)', icon: <Columns size={13} /> },
              { id: 'canvas', label: 'Ladder LAD', icon: <Layers size={13} /> },
              { id: 'twin', label: 'Plant Twin', icon: <Sparkles size={13} /> },
              { id: 'missions', label: 'Challenges', icon: <Trophy size={13} /> },
              { id: 'io', label: 'I/O Matrix', icon: <Sliders size={13} /> },
              { id: 'waveform', label: 'Waveforms', icon: <Activity size={13} /> },
              { id: 'code', label: 'IL / ST Code', icon: <FileCode size={13} /> },
              { id: 'guide', label: 'Beginner Guide', icon: <BookOpen size={13} /> },
            ].map((tab) => {
              const isActive = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveView(tab.id as any)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 9px',
                    borderRadius: '6px',
                    border: 'none',
                    background: isActive ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'transparent',
                    color: isActive ? '#fff' : '#94a3b8',
                    fontSize: '0.72rem',
                    fontWeight: isActive ? 800 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Audio toggle */}
          <button
            onClick={() => setIsAudioEnabled(!isAudioEnabled)}
            title={isAudioEnabled ? 'Mute Relay Sounds' : 'Enable Relay Sounds'}
            style={{
              padding: '6px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.04)',
              color: isAudioEnabled ? '#38bdf8' : '#64748b',
              cursor: 'pointer',
            }}
          >
            {isAudioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          {/* Export JSON */}
          <button
            onClick={handleExportJSON}
            title="Export JSON"
            style={{
              padding: '6px 8px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.04)',
              color: '#94a3b8',
              cursor: 'pointer',
            }}
          >
            <Download size={15} />
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            title="Import JSON"
            style={{
              padding: '6px 8px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.04)',
              color: '#94a3b8',
              cursor: 'pointer',
            }}
          >
            <Upload size={15} />
          </button>
        </div>
      </header>

      {/* SUB-HEADER: REALTIME SCAN DIAGNOSTICS & SPEED */}
      <div style={{
        height: '28px',
        background: 'rgba(10, 15, 30, 0.95)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        fontSize: '0.68rem',
        color: '#94a3b8',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: runMode === 'RUN' ? '#22c55e' : '#ef4444',
              boxShadow: runMode === 'RUN' ? '0 0 6px #22c55e' : 'none',
            }} />
            Mode: <strong style={{ color: '#fff' }}>{runMode}</strong>
          </span>
          <span>Scan Time: <strong style={{ color: '#38bdf8' }}>{stats.scanTimeMs} ms</strong></span>
          <span>Active Rungs: <strong style={{ color: '#4ade80' }}>{stats.activeRungsCount} / {rungs.length}</strong></span>
          <span>Energized Coils: <strong style={{ color: '#fde047' }}>{stats.energizedCoilsCount}</strong></span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span>CPU Load: <strong style={{ color: '#38bdf8' }}>{stats.cpuLoadPercent}%</strong></span>
          <span>Standard: <strong style={{ color: '#f8fafc' }}>IEC 61131-3</strong></span>
        </div>
      </div>

      {/* MAIN WORKSPACE BODY */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* LEFT PALETTE: Available in Split or Canvas view */}
        {(activeView === 'split' || activeView === 'canvas') && (
          <PLCComponentPalette
            onInsertElement={handleInsertElement}
            onAddParallelBranch={() => activeRungId && handleAddParallelBranchToRung(activeRungId)}
          />
        )}

        {/* SPLIT SCREEN VIEW: Simultaneous Machine Twin + Ladder Canvas */}
        {activeView === 'split' && (
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            {/* Left/Top: Ladder Diagram Canvas */}
            <div style={{ flex: 1.2, height: '100%', borderRight: '1px solid rgba(255,255,255,0.1)', display: 'flex' }}>
              <PLCLadderCanvas
                rungs={rungs}
                hardwareState={hardwareState}
                activeRungId={activeRungId}
                onSelectRung={setActiveRungId}
                onUpdateRung={handleUpdateRung}
                onDeleteRung={handleDeleteRung}
                onDuplicateRung={handleDuplicateRung}
                onMoveRung={handleMoveRung}
                onAddNewRung={handleAddNewRung}
                onClearAll={handleClearAll}
                onEditElement={setEditingElement}
                onAddParallelBranchToRung={handleAddParallelBranchToRung}
                onAddElementToBranch={handleAddElementToBranch}
                onToggleHardwareInput={handleToggleInput}
                onQuickAddElementToRung={handleQuickAddElementToRung}
              />
            </div>

            {/* Right/Bottom: Live Interactive Machine Twin */}
            <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <PLCPlantDigitalTwin
                hardwareState={hardwareState}
                activeScenario={activeScenario}
                onSelectScenario={setActiveScenario}
                onSetInputState={(addr, val) => {
                  setHardwareState((prev) => ({
                    ...prev,
                    inputs: { ...prev.inputs, [addr]: val },
                  }));
                }}
                onTriggerPulseInput={(addr) => {
                  handlePressMomentaryInput(addr, true);
                  setTimeout(() => handlePressMomentaryInput(addr, false), 150);
                }}
              />
            </div>
          </div>
        )}

        {/* FULL LADDER CANVAS VIEW */}
        {activeView === 'canvas' && (
          <PLCLadderCanvas
            rungs={rungs}
            hardwareState={hardwareState}
            activeRungId={activeRungId}
            onSelectRung={setActiveRungId}
            onUpdateRung={handleUpdateRung}
            onDeleteRung={handleDeleteRung}
            onDuplicateRung={handleDuplicateRung}
            onMoveRung={handleMoveRung}
            onAddNewRung={handleAddNewRung}
            onClearAll={handleClearAll}
            onEditElement={setEditingElement}
            onAddParallelBranchToRung={handleAddParallelBranchToRung}
            onAddElementToBranch={handleAddElementToBranch}
            onToggleHardwareInput={handleToggleInput}
            onQuickAddElementToRung={handleQuickAddElementToRung}
          />
        )}

        {/* FULL DIGITAL TWIN VIEW */}
        {activeView === 'twin' && (
          <PLCPlantDigitalTwin
            hardwareState={hardwareState}
            activeScenario={activeScenario}
            onSelectScenario={setActiveScenario}
            onSetInputState={(addr, val) => {
              setHardwareState((prev) => ({
                ...prev,
                inputs: { ...prev.inputs, [addr]: val },
              }));
            }}
            onTriggerPulseInput={(addr) => {
              handlePressMomentaryInput(addr, true);
              setTimeout(() => handlePressMomentaryInput(addr, false), 150);
            }}
          />
        )}

        {/* INTERACTIVE MISSIONS & CHALLENGES VIEW */}
        {activeView === 'missions' && (
          <div style={{ flex: 1, display: 'flex', background: '#090d16', overflow: 'hidden' }}>
            {/* Missions List Sidebar */}
            <div style={{
              width: '300px',
              borderRight: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(15, 23, 42, 0.95)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Trophy size={18} color="#f59e0b" />
                <span style={{ fontSize: '0.9rem', fontWeight: 900, color: '#f8fafc' }}>
                  Interactive Missions
                </span>
              </div>

              {PLC_MISSIONS.map((m) => {
                const isActive = activeMissionId === m.id;
                return (
                  <div
                    key={m.id}
                    onClick={() => handleLoadMission(m.id)}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      background: isActive ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.3), rgba(56, 189, 248, 0.1))' : 'rgba(30, 41, 59, 0.5)',
                      border: `1px solid ${isActive ? '#38bdf8' : 'rgba(255,255,255,0.06)'}`,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#38bdf8' }}>{m.category}</span>
                      <span style={{ fontSize: '0.65rem', color: '#94a3b8' }}>{m.difficulty}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#fff' }}>
                      {m.title}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mission Active Workspace & Verification Panel */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '20px', overflowY: 'auto' }}>
              <div style={{
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '14px',
                padding: '20px',
                marginBottom: '16px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#38bdf8', margin: 0 }}>
                    {activeMission.title}
                  </h3>
                  <button
                    onClick={handleValidateMission}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 18px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                    }}
                  >
                    <CheckCircle size={16} />
                    Verify Circuit
                  </button>
                </div>

                <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 14px 0' }}>
                  {activeMission.description}
                </p>

                {/* Objectives */}
                <div style={{ background: 'rgba(30, 41, 59, 0.5)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f8fafc', display: 'block', marginBottom: '6px' }}>
                    Mission Objectives:
                  </span>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.6 }}>
                    {activeMission.objectives.map((obj, i) => (
                      <li key={i}>{obj}</li>
                    ))}
                  </ul>
                </div>

                {/* Verification Status Banner */}
                {missionStatusMessage && (
                  <div style={{
                    marginTop: '14px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: missionCompleted ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${missionCompleted ? '#22c55e' : '#ef4444'}`,
                    color: missionCompleted ? '#4ade80' : '#fca5a5',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                  }}>
                    {missionStatusMessage}
                  </div>
                )}
              </div>

              {/* Mission Split Workspace */}
              <div style={{ flex: 1, display: 'flex', gap: '16px', minHeight: '400px' }}>
                <div style={{ flex: 1.2, height: '100%', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', overflow: 'hidden' }}>
                  <PLCLadderCanvas
                    rungs={rungs}
                    hardwareState={hardwareState}
                    activeRungId={activeRungId}
                    onSelectRung={setActiveRungId}
                    onUpdateRung={handleUpdateRung}
                    onDeleteRung={handleDeleteRung}
                    onDuplicateRung={handleDuplicateRung}
                    onMoveRung={handleMoveRung}
                    onAddNewRung={handleAddNewRung}
                    onClearAll={handleClearAll}
                    onEditElement={setEditingElement}
                    onAddParallelBranchToRung={handleAddParallelBranchToRung}
                    onAddElementToBranch={handleAddElementToBranch}
                    onToggleHardwareInput={handleToggleInput}
                    onQuickAddElementToRung={handleQuickAddElementToRung}
                  />
                </div>

                <div style={{ flex: 1, height: '100%', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', overflow: 'hidden' }}>
                  <PLCPlantDigitalTwin
                    hardwareState={hardwareState}
                    activeScenario={activeScenario}
                    onSelectScenario={setActiveScenario}
                    onSetInputState={(addr, val) => {
                      setHardwareState((prev) => ({
                        ...prev,
                        inputs: { ...prev.inputs, [addr]: val },
                      }));
                    }}
                    onTriggerPulseInput={(addr) => {
                      handlePressMomentaryInput(addr, true);
                      setTimeout(() => handlePressMomentaryInput(addr, false), 150);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* I/O MATRIX VIEW */}
        {activeView === 'io' && (
          <div style={{ flex: 1, display: 'flex', background: '#090d16' }}>
            <PLCIOPanel
              hardwareState={hardwareState}
              onToggleInput={handleToggleInput}
              onPressMomentaryInput={handlePressMomentaryInput}
              onForceTag={handleForceTag}
              onUpdateDataRegister={handleUpdateDataRegister}
              onResetAllIO={handleReset}
            />
          </div>
        )}

        {/* WAVEFORM LOGIC ANALYZER */}
        {activeView === 'waveform' && (
          <PLCTimingAnalyzer hardwareState={hardwareState} isRunning={runMode === 'RUN'} />
        )}

        {/* CODE GENERATOR (IL / ST) */}
        {activeView === 'code' && (
          <div style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
            padding: '20px',
            background: '#090d16',
            overflowY: 'auto',
          }}>
            <div style={{ background: 'rgba(15, 23, 42, 0.95)', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '12px 16px', background: 'rgba(30, 41, 59, 0.6)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#38bdf8' }}>Instruction List (IL / STL)</span>
              </div>
              <pre style={{ flex: 1, padding: '16px', margin: 0, fontFamily: 'Consolas, monospace', fontSize: '0.8rem', color: '#f1f5f9', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                {generateInstructionListCode(rungs)}
              </pre>
            </div>

            <div style={{ background: 'rgba(15, 23, 42, 0.95)', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '12px 16px', background: 'rgba(30, 41, 59, 0.6)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#4ade80' }}>Structured Text (ST)</span>
              </div>
              <pre style={{ flex: 1, padding: '16px', margin: 0, fontFamily: 'Consolas, monospace', fontSize: '0.8rem', color: '#f1f5f9', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                {generateStructuredTextCode(rungs)}
              </pre>
            </div>
          </div>
        )}

        {/* VISUAL BEGINNER GUIDE */}
        {activeView === 'guide' && <PLCBeginnerGuide />}
      </div>

      {/* ELEMENT CONFIGURATION MODAL */}
      <PLCEditElementModal
        element={editingElement}
        onSave={handleSaveElement}
        onDelete={handleDeleteElement}
        onClose={() => setEditingElement(null)}
      />
    </div>
  );
};
