import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import type {
  PLCRung,
  PLCLadderElement,
  PLCHardwareState,
  PLCRunMode,
  PLCSimulationStats,
  PLCScenarioId,
  PLCElementType,
} from '../../types/plc';
import {
  createInitialHardwareState,
  executePLCScanCycle,
  generateInstructionListCode,
  generateStructuredTextCode,
  formatPLCAddress,
  readTagValue,
  writeTagValue,
} from '../../engine/plcEngine';
import { PLC_PRESETS } from './PLCPresets';
import { PLC_MISSIONS } from '../../data/plcMissions';
import { PLCComponentPalette } from './PLCComponentPalette';
import { PLCLadderCanvas } from './PLCLadderCanvas';
import { PLCPlantDigitalTwin } from './PLCPlantDigitalTwin';
import { PLCEditElementModal } from './PLCEditElementModal';
import { PLCBeginnerGuide } from './PLCBeginnerGuide';
import { PLCDataTableModal } from './PLCDataTableModal';
import {
  Wrench,
  MoreVertical,
  Tag,
  Cpu,
  Lock,
  Code2,
  BookOpen,
  Download,
  Upload,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Trophy,
  CheckCircle,
  FileCode,
  Sun,
  Moon,
} from 'lucide-react';

export const PLCSimulator: React.FC = () => {
  // State 1: Ladder Logic Rungs (Default to image demo preset if no saved state, or saved state)
  const [rungs, setRungs] = useState<PLCRung[]>(() => {
    const saved = localStorage.getItem('plc_ladder_rungs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) { /* fallback */ }
    }
    // Default to the Allen-Bradley sequence shown in the screenshot for instant awesome experience!
    return PLC_PRESETS[0].rungs;
  });

  // State 2: PLC Hardware & Memory State
  const [hardwareState, setHardwareState] = useState<PLCHardwareState>(() => createInitialHardwareState());

  // State 3: Execution Controls
  const [runMode, setRunMode] = useState<PLCRunMode>('RUN');
  const [scanSpeedMs, setScanSpeedMs] = useState<number>(50);
  const [activeRungId, setActiveRungId] = useState<string | null>(() => rungs[0]?.id || null);
  const [stats, setStats] = useState<PLCSimulationStats>({
    scanTimeMs: 1.2,
    scanCycles: 0,
    activeRungsCount: 0,
    energizedCoilsCount: 0,
    cpuLoadPercent: 4,
  });

  // State 4: Active Views & Routines
  const [activeRoutine, setActiveRoutine] = useState<'MR' | 'R1' | 'R2' | 'R3' | 'R4'>('MR');
  const [activeDataFileModal, setActiveDataFileModal] = useState<'I' | 'O' | 'B' | 'T' | 'C' | null>(null);
  const [isDigitalTwinOpen, setIsDigitalTwinOpen] = useState<boolean>(false);
  const [showComments, setShowComments] = useState<boolean>(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState<boolean>(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [activeScenario, setActiveScenario] = useState<PLCScenarioId>('adaptive_ladder');
  const [editingElement, setEditingElement] = useState<PLCLadderElement | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(true);
  const [canvasTheme, setCanvasTheme] = useState<'light' | 'dark' | 'blueprint'>('light');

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
    handleReset();
    try {
      localStorage.removeItem('plc_ladder_rungs');
    } catch (e) {
      // ignore
    }
  };

  // Preset Loader
  const handleLoadPreset = (presetId: string) => {
    const p = PLC_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setRungs(JSON.parse(JSON.stringify(p.rungs)));
    setActiveRungId(p.rungs[0]?.id || null);
    handleReset();
    setShowOptionsMenu(false);
  };

  // Hardware I/O Handlers
  const handleToggleInput = (address: string) => {
    playRelayClick(750);
    const formatted = formatPLCAddress(address);
    setHardwareState((prev) => {
      const cur = !!readTagValue(prev, formatted);
      const updated = {
        ...prev,
        inputs: { ...prev.inputs },
        outputs: { ...prev.outputs },
        memoryBits: { ...prev.memoryBits },
      };
      writeTagValue(updated, formatted, !cur);
      return updated;
    });
  };

  const handleForceTag = (address: string, value: boolean | number | undefined) => {
    setHardwareState((prev) => {
      const updatedForces = { ...prev.forceMap };
      const formatted = formatPLCAddress(address);
      if (value === undefined) {
        delete updatedForces[formatted];
        delete updatedForces[address];
      } else {
        updatedForces[formatted] = value;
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

    const inBit = Math.min(15, targetRung.items.length);
    const outBit = Math.min(15, targetRung.outputs.length);
    const defaultAddr = category === 'coil' ? `O:0/${outBit}` : `I:0/${inBit}`;

    const newElem: PLCLadderElement = {
      id: `elem_${Date.now()}`,
      type,
      category: category as any,
      tag: defaultAddr,
      address: defaultAddr,
      label: defaultAddr,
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
    const rungIdx = rungs.length;
    const inAddr = `I:0/${rungIdx % 16}`;
    const outAddr = `O:0/${rungIdx % 16}`;

    const newRung: PLCRung = {
      id: `rung_${Date.now()}`,
      rungNumber: rungs.length + 1,
      title: `Rung ${rungs.length + 1} Logic`,
      comment: '',
      isEnabled: true,
      items: [
        {
          id: `elem_${Date.now()}_no`,
          type: 'NO',
          category: 'contact',
          tag: inAddr,
          address: inAddr,
          label: inAddr,
        },
      ],
      outputs: [
        {
          id: `elem_${Date.now()}_coil`,
          type: 'COIL',
          category: 'coil',
          tag: outAddr,
          address: outAddr,
          label: outAddr,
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
    if (!targetRung) {
      handleAddNewRung();
      return;
    }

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

    const newBranch = {
      id: `branch_${Date.now()}`,
      isParallelBranch: true as const,
      paths: [
        {
          id: `path_1_${Date.now()}`,
          elements: [
            {
              id: `elem_p1_${Date.now()}`,
              type: 'NO' as const,
              category: 'contact' as const,
              tag: 'C:0.DN',
              address: 'C0',
              label: 'C:0.DN',
            },
          ],
        },
        {
          id: `path_2_${Date.now()}`,
          elements: [
            {
              id: `elem_p2_${Date.now()}`,
              type: 'NO' as const,
              category: 'contact' as const,
              tag: 'B:0.6',
              address: 'M6',
              label: 'B:0.6',
            },
          ],
        },
      ],
    };

    handleUpdateRung({
      ...target,
      items: [...target.items, newBranch] as any,
    });
  };

  // Add Element to Branch Path
  const handleAddElementToBranch = (rungId: string, branchId: string, pathId: string) => {
    const targetRung = rungs.find((r) => r.id === rungId);
    if (!targetRung) return;

    const updatedItems = targetRung.items.map((item) => {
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
                    id: `elem_${Date.now()}`,
                    type: 'NO' as const,
                    category: 'contact' as const,
                    tag: `T:2.DN`,
                    address: 'T2',
                    label: `T:2.DN`,
                  },
                ],
              };
            }
            return p;
          }),
        };
      }
      return item;
    });

    handleUpdateRung({ ...targetRung, items: updatedItems });
  };

  // Save Element from Modal
  const handleSaveElement = (updatedElem: PLCLadderElement) => {
    const updateInItems = (items: any[]): any[] =>
      items.map((item) => {
        if ('isParallelBranch' in item) {
          return {
            ...item,
            paths: item.paths.map((p: any) => ({
              ...p,
              elements: updateInItems(p.elements),
            })),
          };
        }
        return item.id === updatedElem.id ? updatedElem : item;
      });

    setRungs(
      rungs.map((rung) => ({
        ...rung,
        items: updateInItems(rung.items),
        outputs: rung.outputs.map((out) => (out.id === updatedElem.id ? updatedElem : out)),
      }))
    );
    setEditingElement(null);
  };

  // Delete Element from Modal
  const handleDeleteElement = (elemId: string) => {
    const removeFromItems = (items: any[]): any[] =>
      items
        .filter((item) => item.id !== elemId)
        .map((item) => {
          if ('isParallelBranch' in item) {
            return {
              ...item,
              paths: item.paths.map((p: any) => ({
                ...p,
                elements: removeFromItems(p.elements),
              })),
            };
          }
          return item;
        });

    setRungs(
      rungs.map((rung) => ({
        ...rung,
        items: removeFromItems(rung.items),
        outputs: rung.outputs.filter((out) => out.id !== elemId),
      }))
    );
    setEditingElement(null);
  };

  // Export .plcs file
  const handleExportPLCS = () => {
    const dataStr = JSON.stringify({ rungs, version: '2.0', title: 'Untitled.plcs' }, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Untitled.plcs';
    link.click();
    URL.revokeObjectURL(url);
    setShowOptionsMenu(false);
  };

  // Import .plcs file
  const handleImportPLCS = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed.rungs && Array.isArray(parsed.rungs)) {
          setRungs(parsed.rungs);
          handleReset();
        }
      } catch (err) {
        alert('Invalid .plcs file');
      }
    };
    reader.readAsText(file);
    setShowOptionsMenu(false);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        background: '#e2e8f0',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* 1. TOP AUTHENTIC NAVIGATION BAR (Matching reference image) */}
      <div
        style={{
          height: '52px',
          background: '#dce3ec',
          borderBottom: '1.5px solid #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 10px',
          gap: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
          zIndex: 20,
        }}
      >
        {/* Left Tools Group */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          {/* Comment button /* */}
          <button
            onClick={() => setShowComments(!showComments)}
            title="Toggle Rung Comments / Notes"
            style={{
              ...topIconButtonStyle,
              background: showComments ? '#bae6fd' : '#ffffff',
              color: '#0284c7',
              fontWeight: 900,
              fontSize: '0.82rem',
              fontFamily: 'Consolas, monospace',
            }}
          >
            {`/*`}
          </button>

          {/* I/O Table / Digital Twin toggle */}
          <button
            onClick={() => setIsDigitalTwinOpen(!isDigitalTwinOpen)}
            title="Toggle Live Plant Digital Twin / I/O Panel"
            style={{
              ...topIconButtonStyle,
              background: isDigitalTwinOpen ? '#0284c7' : '#ffffff',
              color: isDigitalTwinOpen ? '#ffffff' : '#0284c7',
              fontWeight: 900,
              fontSize: '0.75rem',
            }}
          >
            I/O
          </button>

          {/* Tag/Symbol Editor */}
          <button
            onClick={() => setActiveDataFileModal('B')}
            title="Tag & Symbol Database Table"
            style={{
              ...topIconButtonStyle,
              background: '#ffffff',
            }}
          >
            <Tag size={16} color="#f59e0b" />
          </button>

          {/* PLC Microchip Hardware Status */}
          <button
            onClick={() => setActiveDataFileModal('I')}
            title="PLC CPU Hardware Status & Diagnostics"
            style={{
              ...topIconButtonStyle,
              background: '#ffffff',
            }}
          >
            <Cpu size={16} color="#0284c7" />
          </button>
        </div>

        {/* Center-Left Routines Bar (MR, R1, R2, R3, R4) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {/* MR (Main Routine) */}
          <button
            onClick={() => setActiveRoutine('MR')}
            title="MR: Main Program Routine"
            style={{
              padding: '3px 10px',
              borderRadius: '12px',
              border: activeRoutine === 'MR' ? '1.5px solid #dc2626' : '1px solid #cbd5e1',
              background: activeRoutine === 'MR' ? '#b91c1c' : '#ffffff',
              color: activeRoutine === 'MR' ? '#ffffff' : '#334155',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 1.1,
              minWidth: '42px',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 900 }}>MR</span>
            <span style={{ fontSize: '0.55rem', opacity: 0.85 }}>main</span>
          </button>

          {/* R1 Routine */}
          <button
            onClick={() => setActiveRoutine('R1')}
            title="R1: Routine 1 (Subroutine)"
            style={{
              padding: '3px 10px',
              borderRadius: '12px',
              border: activeRoutine === 'R1' ? '1.5px solid #475569' : '1px solid #cbd5e1',
              background: activeRoutine === 'R1' ? '#64748b' : '#ffffff',
              color: activeRoutine === 'R1' ? '#ffffff' : '#334155',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 1.1,
              minWidth: '42px',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 900 }}>R1</span>
            <span style={{ fontSize: '0.55rem', opacity: 0.85 }}>routine</span>
          </button>

          {/* R2 Routine */}
          <button
            onClick={() => setActiveRoutine('R2')}
            title="R2: Routine 2 (Subroutine)"
            style={{
              padding: '3px 10px',
              borderRadius: '12px',
              border: activeRoutine === 'R2' ? '1.5px solid #475569' : '1px solid #cbd5e1',
              background: activeRoutine === 'R2' ? '#64748b' : '#ffffff',
              color: activeRoutine === 'R2' ? '#ffffff' : '#334155',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 1.1,
              minWidth: '42px',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 900 }}>R2</span>
            <span style={{ fontSize: '0.55rem', opacity: 0.85 }}>routine</span>
          </button>

          {/* R3 Locked */}
          <div
            title="R3: Subroutine (Locked)"
            style={{
              padding: '3px 8px',
              borderRadius: '12px',
              background: '#94a3b8',
              color: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 1.1,
              opacity: 0.7,
              cursor: 'not-allowed',
              position: 'relative',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 900 }}>R3</span>
            <Lock size={10} style={{ position: 'absolute', bottom: '2px', right: '3px', color: '#38bdf8' }} />
          </div>

          {/* R4 Locked */}
          <div
            title="R4: Subroutine (Locked)"
            style={{
              padding: '3px 8px',
              borderRadius: '12px',
              background: '#94a3b8',
              color: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 1.1,
              opacity: 0.7,
              cursor: 'not-allowed',
              position: 'relative',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 900 }}>R4</span>
            <Lock size={10} style={{ position: 'absolute', bottom: '2px', right: '3px', color: '#38bdf8' }} />
          </div>
        </div>

        {/* Center-Right Green Data File Pills (I, O, B, T, C) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {[
            { id: 'I', label: 'I', sub: 'file', tip: 'Input Data File Table (I:0/0..15)' },
            { id: 'O', label: 'O', sub: 'file', tip: 'Output Data File Table (O:0/0..15)' },
            { id: 'B', label: 'B', sub: 'file', tip: 'Bit / Internal Relay File Table (B:0/0..15)' },
            { id: 'T', label: 'T', sub: 'file', tip: 'Timer Data File Table (T:0..7)' },
            { id: 'C', label: 'C', sub: 'file', tip: 'Counter Data File Table (C:0..7)' },
          ].map((df) => (
            <button
              key={df.id}
              onClick={() => setActiveDataFileModal(df.id as any)}
              title={df.tip}
              style={{
                padding: '3px 8px',
                borderRadius: '10px',
                background: '#bbf7d0',
                border: '1.5px solid #86efac',
                color: '#14532d',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                lineHeight: 1.1,
                minWidth: '32px',
                transition: 'all 0.1s ease',
              }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 900 }}>{df.label}</span>
              <span style={{ fontSize: '0.52rem', fontWeight: 700 }}>{df.sub}</span>
            </button>
          ))}
        </div>

        {/* Right Settings & 3-Dots Menu */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', position: 'relative' }}>
          {/* Settings Wrench */}
          <button
            onClick={() => setShowSettingsMenu(!showSettingsMenu)}
            title="PLC Configuration & Settings"
            style={topIconButtonStyle}
          >
            <Wrench size={16} color="#475569" />
          </button>

          {/* Three Dots Menu */}
          <button
            onClick={() => setShowOptionsMenu(!showOptionsMenu)}
            title="Project File & Export Menu"
            style={topIconButtonStyle}
          >
            <MoreVertical size={16} color="#0284c7" />
          </button>

          {/* Options Dropdown Menu */}
          {showOptionsMenu && (
            <div
              style={{
                position: 'absolute',
                top: '42px',
                right: 0,
                width: '230px',
                background: '#ffffff',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                padding: '6px',
                zIndex: 100,
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              <button
                onClick={handleExportPLCS}
                style={dropdownMenuItemStyle}
              >
                <Download size={14} color="#0284c7" />
                Save Ladder (.plcs)
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                style={dropdownMenuItemStyle}
              >
                <Upload size={14} color="#0284c7" />
                Open File (.plcs)
              </button>

              <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />

              <button
                onClick={() => {
                  handleLoadPreset('allen_bradley_sequence');
                  setShowOptionsMenu(false);
                }}
                style={dropdownMenuItemStyle}
              >
                <Sparkles size={14} color="#f59e0b" />
                Load Image Demo Circuit
              </button>

              <button
                onClick={() => {
                  setShowGuideModal(true);
                  setShowOptionsMenu(false);
                }}
                style={dropdownMenuItemStyle}
              >
                <BookOpen size={14} color="#10b981" />
                Beginner's Ladder Guide
              </button>

              <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />

              <button
                onClick={() => {
                  handleClearAll();
                  setShowOptionsMenu(false);
                }}
                style={{ ...dropdownMenuItemStyle, color: '#dc2626' }}
              >
                <RotateCcw size={14} />
                Clear Ladder to Blank
              </button>
            </div>
          )}

          {/* Settings Menu Dropdown */}
          {showSettingsMenu && (
            <div
              style={{
                position: 'absolute',
                top: '42px',
                right: '34px',
                width: '220px',
                background: '#ffffff',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                padding: '12px',
                zIndex: 100,
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>
                Simulation Scan Speed
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="range"
                  min={10}
                  max={200}
                  step={10}
                  value={scanSpeedMs}
                  onChange={(e) => setScanSpeedMs(Number(e.target.value))}
                  style={{ flex: 1 }}
                />
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0284c7' }}>
                  {scanSpeedMs}ms
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#334155', fontWeight: 600 }}>Relay Audio Clicks</span>
                <button
                  onClick={() => setIsAudioEnabled(!isAudioEnabled)}
                  style={{
                    background: isAudioEnabled ? '#dbeafe' : '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    cursor: 'pointer',
                  }}
                >
                  {isAudioEnabled ? <Volume2 size={14} color="#0284c7" /> : <VolumeX size={14} color="#94a3b8" />}
                </button>
              </div>

              <button
                onClick={() => setShowSettingsMenu(false)}
                style={{
                  padding: '6px',
                  background: '#0284c7',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#fff',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  marginTop: '4px',
                }}
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hidden File Input for .plcs files */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportPLCS}
        accept=".plcs,.json"
        style={{ display: 'none' }}
      />

      {/* 2. MAIN WORKSPACE: LADDER CANVAS + (OPTIONAL DIGITAL TWIN) + RIGHT PALETTE */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* LADDER CANVAS (RSLogix White Blueprint) */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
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
            theme={canvasTheme}
          />

          {/* Plant Digital Twin Split Panel (If I/O toggle active) */}
          {isDigitalTwinOpen && (
            <div
              style={{
                width: '420px',
                borderLeft: '1.5px solid #cbd5e1',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <PLCPlantDigitalTwin
                hardwareState={hardwareState}
                rungs={rungs}
                activeScenario={activeScenario}
                onSelectScenario={setActiveScenario}
                onSetInputState={(addr, val) => {
                  setHardwareState((prev) => ({
                    ...prev,
                    inputs: { ...prev.inputs, [addr]: val },
                  }));
                }}
                onTriggerPulseInput={(addr) => {
                  handleToggleInput(addr);
                  setTimeout(() => handleToggleInput(addr), 150);
                }}
              />
            </div>
          )}
        </div>

        {/* RIGHT ACTION & TOOL PALETTE (Matching reference image) */}
        <PLCComponentPalette
          onInsertElement={handleInsertElement}
          onAddParallelBranch={() => activeRungId && handleAddParallelBranchToRung(activeRungId)}
          runMode={runMode}
          onToggleRunMode={() => setRunMode(runMode === 'RUN' ? 'PAUSE' : 'RUN')}
          onSingleStep={handleSingleStep}
          onReset={handleReset}
          onSelectPreset={handleLoadPreset}
        />
      </div>

      {/* 3. BOTTOM STATUS BAR (Untitled.plcs) */}
      <div
        style={{
          height: '24px',
          background: '#cbd5e1',
          borderTop: '1px solid #94a3b8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          fontSize: '0.7rem',
          fontWeight: 700,
          color: '#334155',
          fontFamily: 'Consolas, monospace',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span>Untitled.plcs</span>
          <span>•</span>
          <span>Status: <strong style={{ color: runMode === 'RUN' ? '#16a34a' : '#dc2626' }}>{runMode}</strong></span>
          <span>•</span>
          <span>Scan: <strong>{stats.scanTimeMs} ms</strong></span>
          <span>•</span>
          <span>Cycles: <strong>{stats.scanCycles}</strong></span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span>Rungs: <strong>{rungs.length}</strong></span>
          <span>•</span>
          <span>Standard: <strong>IEC 61131-3 / RSLogix</strong></span>
        </div>
      </div>

      {/* MODALS */}
      {/* 1. Element Configuration Modal */}
      <PLCEditElementModal
        element={editingElement}
        onSave={handleSaveElement}
        onDelete={handleDeleteElement}
        onClose={() => setEditingElement(null)}
      />

      {/* 2. Data File Table Inspector (I, O, B, T, C) */}
      <PLCDataTableModal
        fileType={activeDataFileModal}
        hardwareState={hardwareState}
        onClose={() => setActiveDataFileModal(null)}
        onToggleInput={handleToggleInput}
        onForceTag={handleForceTag}
        onUpdateDataRegister={handleUpdateDataRegister}
      />

      {/* 3. Beginner's Guide Modal */}
      {showGuideModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(5px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
          onClick={() => setShowGuideModal(false)}
        >
          <div
            style={{
              width: '800px',
              maxWidth: '95vw',
              maxHeight: '90vh',
              background: '#0f172a',
              borderRadius: '16px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '12px 20px', background: '#0284c7', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 900, color: '#fff', fontSize: '0.95rem' }}>PLC Ladder Logic Quick Guide</span>
              <button
                onClick={() => setShowGuideModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', cursor: 'pointer', fontWeight: 900 }}
              >
                ✕
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
              <PLCBeginnerGuide />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const topIconButtonStyle: React.CSSProperties = {
  width: '32px',
  height: '32px',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  background: '#ffffff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  transition: 'all 0.1s ease',
};

const dropdownMenuItemStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  background: 'transparent',
  border: 'none',
  borderRadius: '6px',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  fontSize: '0.78rem',
  fontWeight: 700,
  color: '#334155',
  cursor: 'pointer',
  textAlign: 'left',
};
