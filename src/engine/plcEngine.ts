import type {
  PLCHardwareState,
  PLCRung,
  PLCRungItem,
  PLCLadderElement,
  PLCTimerState,
  PLCCounterState,
  PLCSimulationStats,
} from '../types/plc';

// Create initial clean hardware state
export function createInitialHardwareState(): PLCHardwareState {
  const inputs: Record<string, boolean> = {};
  for (let i = 0; i < 8; i++) {
    inputs[`X${i}`] = false;
  }

  const outputs: Record<string, boolean> = {};
  for (let i = 0; i < 8; i++) {
    outputs[`Y${i}`] = false;
  }

  const memoryBits: Record<string, boolean> = {};
  for (let i = 0; i < 16; i++) {
    memoryBits[`M${i}`] = false;
  }

  const dataRegisters: Record<string, number> = {};
  for (let i = 0; i < 8; i++) {
    dataRegisters[`D${i}`] = 0;
  }

  const timers: Record<string, PLCTimerState> = {};
  for (let i = 0; i < 8; i++) {
    timers[`T${i}`] = {
      address: `T${i}`,
      type: 'TON',
      tag: `Timer_${i}`,
      PT: 3000,
      ET: 0,
      IN: false,
      Q: false,
      TT: false,
    };
  }

  const counters: Record<string, PLCCounterState> = {};
  for (let i = 0; i < 8; i++) {
    counters[`C${i}`] = {
      address: `C${i}`,
      type: 'CTU',
      tag: `Counter_${i}`,
      PV: 5,
      CV: 0,
      CU: false,
      CD: false,
      Q: false,
    };
  }

  return {
    inputs,
    outputs,
    memoryBits,
    dataRegisters,
    timers,
    counters,
    edgeStates: {},
    forceMap: {},
  };
}

// Read any tag value (Boolean or Number) from hardware state
export function readTagValue(state: PLCHardwareState, addressOrTag: string): boolean | number {
  const addr = addressOrTag.trim().toUpperCase();

  // Check Force Map first
  if (state.forceMap[addr] !== undefined) {
    return state.forceMap[addr];
  }

  // Inputs X0..X7
  if (addr.startsWith('X')) {
    return !!state.inputs[addr];
  }
  // Outputs Y0..Y7
  if (addr.startsWith('Y')) {
    return !!state.outputs[addr];
  }
  // Memory bits M0..M15
  if (addr.startsWith('M')) {
    return !!state.memoryBits[addr];
  }
  // Data Registers D0..D7
  if (addr.startsWith('D')) {
    return state.dataRegisters[addr] ?? 0;
  }
  // Timer flags e.g. T0.DN, T0.Q, T0.TT, T0.ET, T0.PT
  if (addr.startsWith('T')) {
    const parts = addr.split('.');
    const tKey = parts[0];
    const timer = state.timers[tKey];
    if (!timer) return false;
    const prop = parts[1] || 'DN';
    if (prop === 'DN' || prop === 'Q') return timer.Q;
    if (prop === 'TT') return timer.TT;
    if (prop === 'IN') return timer.IN;
    if (prop === 'ET') return timer.ET;
    if (prop === 'PT') return timer.PT;
    return timer.Q;
  }
  // Counter flags e.g. C0.DN, C0.Q, C0.CV, C0.PV
  if (addr.startsWith('C')) {
    const parts = addr.split('.');
    const cKey = parts[0];
    const counter = state.counters[cKey];
    if (!counter) return false;
    const prop = parts[1] || 'DN';
    if (prop === 'DN' || prop === 'Q') return counter.Q;
    if (prop === 'CV') return counter.CV;
    if (prop === 'PV') return counter.PV;
    return counter.Q;
  }

  // If it's a numeric constant
  const num = Number(addressOrTag);
  if (!isNaN(num)) return num;

  return false;
}

// Write to a tag (Boolean or Number)
export function writeTagValue(state: PLCHardwareState, address: string, value: boolean | number) {
  const addr = address.trim().toUpperCase();

  // If forced, do not overwrite unless requested
  if (state.forceMap[addr] !== undefined) {
    return;
  }

  if (addr.startsWith('Y')) {
    state.outputs[addr] = !!value;
  } else if (addr.startsWith('M')) {
    state.memoryBits[addr] = !!value;
  } else if (addr.startsWith('D')) {
    state.dataRegisters[addr] = Number(value) || 0;
  } else if (addr.startsWith('X')) {
    state.inputs[addr] = !!value;
  }
}

// Evaluate single Contact element
function evaluateContact(
  elem: PLCLadderElement, 
  state: PLCHardwareState, 
  powerIn: boolean
): boolean {
  if (!powerIn) {
    elem.isEnergized = false;
    return false;
  }

  const rawVal = readTagValue(state, elem.address || elem.tag);
  const boolVal = !!rawVal;

  let conductive = false;

  switch (elem.type) {
    case 'NO':
      // Normally Open conducts when input is True (1)
      conductive = boolVal;
      break;
    case 'NC':
      // Normally Closed conducts when input is False (0)
      conductive = !boolVal;
      break;
    case 'RISING_EDGE': {
      // Positive edge detection: true for 1 cycle on 0 -> 1 transition
      const prev = !!state.edgeStates[elem.id];
      conductive = boolVal && !prev;
      state.edgeStates[elem.id] = boolVal;
      break;
    }
    case 'FALLING_EDGE': {
      // Negative edge detection: true for 1 cycle on 1 -> 0 transition
      const prev = state.edgeStates[elem.id] !== undefined ? !!state.edgeStates[elem.id] : boolVal;
      conductive = !boolVal && prev;
      state.edgeStates[elem.id] = boolVal;
      break;
    }
    default:
      conductive = boolVal;
  }

  elem.isEnergized = conductive;
  return conductive;
}

// Evaluate Comparator element
function evaluateComparator(
  elem: PLCLadderElement, 
  state: PLCHardwareState, 
  powerIn: boolean
): boolean {
  if (!powerIn) {
    elem.isEnergized = false;
    return false;
  }

  const valA = Number(readTagValue(state, elem.sourceA || '0'));
  const valB = Number(readTagValue(state, elem.sourceB || '0'));

  let cond = false;
  switch (elem.type) {
    case 'EQU':
      cond = valA === valB;
      break;
    case 'NEQ':
      cond = valA !== valB;
      break;
    case 'GT':
      cond = valA > valB;
      break;
    case 'LT':
      cond = valA < valB;
      break;
    case 'GEQ':
      cond = valA >= valB;
      break;
    case 'LEQ':
      cond = valA <= valB;
      break;
    default:
      cond = true;
  }

  elem.isEnergized = cond;
  return cond;
}

// Evaluate an individual item (Contact, Comparator, or Parallel Branch)
function evaluateRungItem(
  item: PLCRungItem, 
  state: PLCHardwareState, 
  powerIn: boolean
): boolean {
  if ('isParallelBranch' in item && item.isParallelBranch) {
    // Parallel Branch: OR logic across all paths
    let anyPathConductive = false;

    item.paths.forEach((path) => {
      let pathPower = powerIn;
      path.elements.forEach((elem) => {
        if (elem.category === 'comparator') {
          pathPower = evaluateComparator(elem, state, pathPower);
        } else {
          pathPower = evaluateContact(elem, state, pathPower);
        }
      });
      if (pathPower) {
        anyPathConductive = true;
      }
    });

    item.isEnergized = powerIn && anyPathConductive;
    return item.isEnergized;
  } else {
    const elem = item as PLCLadderElement;
    if (elem.category === 'comparator') {
      return evaluateComparator(elem, state, powerIn);
    } else {
      return evaluateContact(elem, state, powerIn);
    }
  }
}

// Execute output element (Coils, Timers, Counters, Math, etc.)
function executeOutput(
  elem: PLCLadderElement, 
  state: PLCHardwareState, 
  powerIn: boolean, 
  deltaTimeMs: number
) {
  elem.isEnergized = powerIn;

  // COILS
  switch (elem.type) {
    case 'COIL': {
      writeTagValue(state, elem.address || elem.tag, powerIn);
      break;
    }
    case 'NEGATED_COIL': {
      writeTagValue(state, elem.address || elem.tag, !powerIn);
      break;
    }
    case 'SET_COIL': {
      if (powerIn) {
        writeTagValue(state, elem.address || elem.tag, true);
      }
      break;
    }
    case 'RESET_COIL': {
      if (powerIn) {
        writeTagValue(state, elem.address || elem.tag, false);
      }
      break;
    }
    case 'TOGGLE_COIL': {
      const prev = !!state.edgeStates[elem.id];
      if (powerIn && !prev) {
        const cur = !!readTagValue(state, elem.address || elem.tag);
        writeTagValue(state, elem.address || elem.tag, !cur);
      }
      state.edgeStates[elem.id] = powerIn;
      break;
    }
  }

  // TIMERS (TON, TOF, TP, RTO)
  if (elem.category === 'timer' || ['TON', 'TOF', 'TP', 'RTO'].includes(elem.type)) {
    const tAddr = (elem.address || 'T0').toUpperCase();
    if (!state.timers[tAddr]) {
      state.timers[tAddr] = {
        address: tAddr,
        type: elem.type as any,
        tag: elem.tag || tAddr,
        PT: elem.presetTimeMs || 3000,
        ET: 0,
        IN: false,
        Q: false,
        TT: false,
      };
    }
    const timer = state.timers[tAddr];
    timer.PT = elem.presetTimeMs ?? timer.PT ?? 3000;
    timer.tag = elem.tag || timer.tag;
    timer.IN = powerIn;

    if (elem.type === 'TON') {
      if (powerIn) {
        if (timer.ET < timer.PT) {
          timer.ET = Math.min(timer.PT, timer.ET + deltaTimeMs);
          timer.TT = true;
          timer.Q = false;
        } else {
          timer.ET = timer.PT;
          timer.TT = false;
          timer.Q = true;
        }
      } else {
        timer.ET = 0;
        timer.TT = false;
        timer.Q = false;
      }
    } else if (elem.type === 'TOF') {
      if (powerIn) {
        timer.ET = 0;
        timer.TT = false;
        timer.Q = true;
      } else {
        if (timer.Q) {
          if (timer.ET < timer.PT) {
            timer.ET = Math.min(timer.PT, timer.ET + deltaTimeMs);
            timer.TT = true;
            timer.Q = true;
          } else {
            timer.TT = false;
            timer.Q = false;
          }
        }
      }
    } else if (elem.type === 'TP') {
      const prevIn = !!state.edgeStates[`${elem.id}_IN`];
      if (powerIn && !prevIn && !timer.TT) {
        timer.TT = true;
        timer.ET = 0;
        timer.Q = true;
      }
      state.edgeStates[`${elem.id}_IN`] = powerIn;

      if (timer.TT) {
        timer.ET += deltaTimeMs;
        if (timer.ET >= timer.PT) {
          timer.ET = timer.PT;
          timer.TT = false;
          timer.Q = false;
        } else {
          timer.Q = true;
        }
      }
    } else if (elem.type === 'RTO') {
      if (powerIn) {
        if (timer.ET < timer.PT) {
          timer.ET = Math.min(timer.PT, timer.ET + deltaTimeMs);
          timer.TT = true;
          timer.Q = false;
        } else {
          timer.ET = timer.PT;
          timer.TT = false;
          timer.Q = true;
        }
      } else {
        timer.TT = false;
      }
    }
  }

  // COUNTERS (CTU, CTD, CTUD, CTR_RESET)
  if (elem.category === 'counter' || ['CTU', 'CTD', 'CTUD', 'CTR_RESET'].includes(elem.type)) {
    const cAddr = (elem.address || 'C0').toUpperCase();
    if (!state.counters[cAddr]) {
      state.counters[cAddr] = {
        address: cAddr,
        type: elem.type as any,
        tag: elem.tag || cAddr,
        PV: elem.presetCount || 5,
        CV: 0,
        CU: false,
        CD: false,
        Q: false,
      };
    }
    const counter = state.counters[cAddr];
    counter.PV = elem.presetCount ?? counter.PV ?? 5;
    counter.tag = elem.tag || counter.tag;

    if (elem.type === 'CTR_RESET') {
      if (powerIn) {
        counter.CV = 0;
        counter.Q = false;
      }
    } else if (elem.type === 'CTU') {
      const prevCU = !!state.edgeStates[`${elem.id}_CU`];
      if (powerIn && !prevCU) {
        counter.CV += 1;
      }
      state.edgeStates[`${elem.id}_CU`] = powerIn;
      counter.Q = counter.CV >= counter.PV;
    } else if (elem.type === 'CTD') {
      const prevCD = !!state.edgeStates[`${elem.id}_CD`];
      if (powerIn && !prevCD) {
        counter.CV = Math.max(0, counter.CV - 1);
      }
      state.edgeStates[`${elem.id}_CD`] = powerIn;
      counter.Q = counter.CV <= 0;
    }
  }

  // MATH & DATA INSTRUCTIONS (ADD, SUB, MUL, DIV, MOV, INC, DEC)
  if (elem.category === 'math' && powerIn) {
    const valA = Number(readTagValue(state, elem.sourceA || '0'));
    const valB = Number(readTagValue(state, elem.sourceB || '0'));
    const dest = (elem.destination || 'D0').toUpperCase();

    switch (elem.type) {
      case 'ADD':
        writeTagValue(state, dest, Math.round(valA + valB));
        break;
      case 'SUB':
        writeTagValue(state, dest, Math.round(valA - valB));
        break;
      case 'MUL':
        writeTagValue(state, dest, Math.round(valA * valB));
        break;
      case 'DIV':
        if (valB !== 0) {
          writeTagValue(state, dest, Math.floor(valA / valB));
        }
        break;
      case 'MOV':
        writeTagValue(state, dest, valA);
        break;
      case 'INC': {
        const cur = Number(readTagValue(state, dest)) || 0;
        const prev = !!state.edgeStates[elem.id];
        if (!prev) writeTagValue(state, dest, cur + 1);
        state.edgeStates[elem.id] = true;
        break;
      }
      case 'DEC': {
        const cur = Number(readTagValue(state, dest)) || 0;
        const prev = !!state.edgeStates[elem.id];
        if (!prev) writeTagValue(state, dest, cur - 1);
        state.edgeStates[elem.id] = true;
        break;
      }
    }
  } else if (elem.category === 'math' && !powerIn) {
    if (elem.type === 'INC' || elem.type === 'DEC') {
      state.edgeStates[elem.id] = false;
    }
  }
}

// Master Scan Cycle Function (Executes one full PLC scan cycle)
export function executePLCScanCycle(
  rungs: PLCRung[], 
  hardwareState: PLCHardwareState, 
  deltaTimeMs: number = 50
): { hardwareState: PLCHardwareState; stats: PLCSimulationStats } {
  const startTime = performance.now();
  let activeRungs = 0;
  let energizedCoils = 0;

  // Scan every rung from top to bottom (Rung 0 to Rung N)
  rungs.forEach((rung) => {
    if (!rung.isEnabled) {
      rung.isPowerFlowing = false;
      rung.items.forEach((item) => {
        if ('isParallelBranch' in item && item.isParallelBranch) {
          item.isEnergized = false;
          item.paths.forEach((p) => p.elements.forEach((e) => (e.isEnergized = false)));
        } else {
          (item as PLCLadderElement).isEnergized = false;
        }
      });
      rung.outputs.forEach((out) => {
        out.isEnergized = false;
        if (out.type === 'COIL') {
          writeTagValue(hardwareState, out.address || out.tag, false);
        }
      });
      return;
    }

    let rungPower = true;

    rung.items.forEach((item) => {
      rungPower = evaluateRungItem(item, hardwareState, rungPower);
    });

    rung.isPowerFlowing = rungPower;
    if (rungPower) activeRungs++;

    rung.outputs.forEach((output) => {
      executeOutput(output, hardwareState, rungPower, deltaTimeMs);
      if (output.isEnergized) energizedCoils++;
    });
  });

  const endTime = performance.now();
  const scanTimeMs = Math.max(1, Math.round((endTime - startTime) * 100) / 100);

  const stats: PLCSimulationStats = {
    scanTimeMs,
    scanCycles: 1,
    activeRungsCount: activeRungs,
    energizedCoilsCount: energizedCoils,
    cpuLoadPercent: Math.min(100, Math.round((scanTimeMs / deltaTimeMs) * 100)),
  };

  return { hardwareState, stats };
}

// Convert Ladder Logic to IEC 61131-3 Instruction List (IL / STL)
export function generateInstructionListCode(rungs: PLCRung[]): string {
  const lines: string[] = [];
  lines.push('(* ========================================== *)');
  lines.push('(*  IEC 61131-3 INSTRUCTION LIST (IL / STL)   *)');
  lines.push('(*  Generated by Visual PLC Ladder Studio     *)');
  lines.push('(* ========================================== *)');
  lines.push('');

  rungs.forEach((rung, idx) => {
    lines.push(`// NETWORK ${idx}: ${rung.title || `Rung ${idx}`}`);
    if (rung.comment) {
      lines.push(`// Note: ${rung.comment}`);
    }

    if (!rung.isEnabled) {
      lines.push('// [DISABLED NETWORK]');
      lines.push('');
      return;
    }

    let isFirst = true;

    rung.items.forEach((item) => {
      if ('isParallelBranch' in item && item.isParallelBranch) {
        lines.push('  // Parallel Branch (OR Block)');
        lines.push('  (');
        item.paths.forEach((path, pIdx) => {
          if (pIdx > 0) lines.push('  OR (');
          path.elements.forEach((elem, eIdx) => {
            const op = eIdx === 0 && pIdx === 0 ? 'LD' : 'AND';
            const inv = elem.type === 'NC' ? 'N' : '';
            lines.push(`    ${op}${inv} ${elem.address || elem.tag}`);
          });
          if (pIdx > 0) lines.push('  )');
        });
        lines.push('  )');
      } else {
        const elem = item as PLCLadderElement;
        const prefix = isFirst ? 'LD' : 'AND';
        isFirst = false;

        if (elem.type === 'NO') {
          lines.push(`  ${prefix}   ${elem.address || elem.tag}`);
        } else if (elem.type === 'NC') {
          lines.push(`  ${prefix}N  ${elem.address || elem.tag}`);
        } else if (elem.type === 'RISING_EDGE') {
          lines.push(`  ${prefix}   ${elem.address || elem.tag}`);
          lines.push('  R_TRIG');
        } else if (elem.type === 'FALLING_EDGE') {
          lines.push(`  ${prefix}   ${elem.address || elem.tag}`);
          lines.push('  F_TRIG');
        } else if (elem.category === 'comparator') {
          lines.push(`  ${prefix}   ${elem.sourceA} ${elem.type} ${elem.sourceB}`);
        }
      }
    });

    rung.outputs.forEach((out) => {
      if (out.type === 'COIL') {
        lines.push(`  ST   ${out.address || out.tag}`);
      } else if (out.type === 'NEGATED_COIL') {
        lines.push(`  STN  ${out.address || out.tag}`);
      } else if (out.type === 'SET_COIL') {
        lines.push(`  S    ${out.address || out.tag}`);
      } else if (out.type === 'RESET_COIL') {
        lines.push(`  R    ${out.address || out.tag}`);
      } else if (out.category === 'timer') {
        lines.push(`  CAL  ${out.address || out.tag} (${out.type}, PT := T#${(out.presetTimeMs || 3000) / 1000}s)`);
      } else if (out.category === 'counter') {
        lines.push(`  CAL  ${out.address || out.tag} (${out.type}, PV := ${out.presetCount || 5})`);
      } else if (out.category === 'math') {
        lines.push(`  CAL  ${out.type} (${out.sourceA}, ${out.sourceB} => ${out.destination})`);
      }
    });

    lines.push('');
  });

  return lines.join('\n');
}

// Convert Ladder Logic to Structured Text (ST)
export function generateStructuredTextCode(rungs: PLCRung[]): string {
  const lines: string[] = [];
  lines.push('// ==========================================');
  lines.push('//  STRUCTURED TEXT (ST) - IEC 61131-3       ');
  lines.push('// ==========================================');
  lines.push('');
  lines.push('PROGRAM MainPLCProgram');
  lines.push('VAR');
  lines.push('  // Variable Declarations');
  lines.push('END_VAR');
  lines.push('');

  rungs.forEach((rung, idx) => {
    lines.push(`// --- Rung ${idx}: ${rung.title || 'Logic'} ---`);
    if (!rung.isEnabled) {
      lines.push('// [Rung Inactive]');
      return;
    }

    const conditions: string[] = [];

    rung.items.forEach((item) => {
      if ('isParallelBranch' in item && item.isParallelBranch) {
        const pathExprs = item.paths.map((p) => {
          return p.elements
            .map((e) => (e.type === 'NC' ? `NOT ${e.address || e.tag}` : `${e.address || e.tag}`))
            .join(' AND ');
        });
        conditions.push(`(${pathExprs.join(' OR ')})`);
      } else {
        const elem = item as PLCLadderElement;
        if (elem.type === 'NC') {
          conditions.push(`NOT ${elem.address || elem.tag}`);
        } else if (elem.category === 'comparator') {
          const opMap: Record<string, string> = { EQU: '=', NEQ: '<>', GT: '>', LT: '<', GEQ: '>=', LEQ: '<=' };
          conditions.push(`(${elem.sourceA} ${opMap[elem.type] || '='} ${elem.sourceB})`);
        } else {
          conditions.push(`${elem.address || elem.tag}`);
        }
      }
    });

    const condStr = conditions.length > 0 ? conditions.join(' AND ') : 'TRUE';

    rung.outputs.forEach((out) => {
      if (out.type === 'COIL') {
        lines.push(`${out.address || out.tag} := ${condStr};`);
      } else if (out.type === 'SET_COIL') {
        lines.push(`IF ${condStr} THEN ${out.address || out.tag} := TRUE; END_IF;`);
      } else if (out.type === 'RESET_COIL') {
        lines.push(`IF ${condStr} THEN ${out.address || out.tag} := FALSE; END_IF;`);
      } else if (out.category === 'timer') {
        lines.push(`${out.address || out.tag}(IN := ${condStr}, PT := T#${(out.presetTimeMs || 3000) / 1000}s);`);
      } else if (out.category === 'counter') {
        lines.push(`${out.address || out.tag}(CU := ${condStr}, PV := ${out.presetCount || 5});`);
      }
    });

    lines.push('');
  });

  lines.push('END_PROGRAM');
  return lines.join('\n');
}
