// PLC & Ladder Logic Simulator Type Definitions (IEC 61131-3 Standard)

export type PLCContactType = 
  | 'NO'            // Normally Open Contact —[ ]—
  | 'NC'            // Normally Closed Contact —[/]—
  | 'RISING_EDGE'   // Positive Edge Transition —[P]—
  | 'FALLING_EDGE'; // Negative Edge Transition —[N]—

export type PLCCoilType = 
  | 'COIL'          // Normal Output Coil —( )—
  | 'NEGATED_COIL'  // Inverted Output Coil —(/)—
  | 'SET_COIL'      // Set / Latch Coil —(S)—
  | 'RESET_COIL'    // Reset / Unlatch Coil —(R)—
  | 'TOGGLE_COIL';  // Toggle Coil —(T)—

export type PLCTimerType = 
  | 'TON'           // On-Delay Timer
  | 'TOF'           // Off-Delay Timer
  | 'TP'            // Pulse Timer
  | 'RTO';          // Retentive On-Delay Timer

export type PLCCounterType = 
  | 'CTU'           // Count Up Counter
  | 'CTD'           // Count Down Counter
  | 'CTUD'          // Count Up/Down Counter
  | 'CTR_RESET';    // Counter Reset Instruction

export type PLCComparatorType = 
  | 'EQU'           // Equal (A == B)
  | 'NEQ'           // Not Equal (A != B)
  | 'GT'            // Greater Than (A > B)
  | 'LT'            // Less Than (A < B)
  | 'GEQ'           // Greater Than or Equal (A >= B)
  | 'LEQ';          // Less Than or Equal (A <= B)

export type PLCMathType = 
  | 'ADD'           // Addition (A + B -> Dest)
  | 'SUB'           // Subtraction (A - B -> Dest)
  | 'MUL'           // Multiplication (A * B -> Dest)
  | 'DIV'           // Division (A / B -> Dest)
  | 'MOV'           // Move / Transfer (Src -> Dest)
  | 'INC'           // Increment (++Dest)
  | 'DEC';          // Decrement (--Dest)

export type PLCLogicBlockType = 
  | 'SR_LATCH'      // Set-dominant Bistable
  | 'RS_LATCH';     // Reset-dominant Bistable

export type PLCElementType = 
  | PLCContactType 
  | PLCCoilType 
  | PLCTimerType 
  | PLCCounterType 
  | PLCComparatorType 
  | PLCMathType 
  | PLCLogicBlockType;

export type PLCElementCategory = 
  | 'contact' 
  | 'coil' 
  | 'timer' 
  | 'counter' 
  | 'comparator' 
  | 'math' 
  | 'logic';

export interface PLCLadderElement {
  id: string;
  type: PLCElementType;
  category: PLCElementCategory;
  tag: string;             // Variable name e.g. "Start_PB", "Motor_1", "T0.DN"
  address: string;         // PLC Address e.g. "X0", "Y0", "M0", "T0", "C0", "D0"
  label?: string;          // User-friendly descriptive label
  
  // Timer & Counter parameters
  presetTimeMs?: number;   // Preset Time in ms for timers (PT)
  presetCount?: number;    // Preset Count for counters (PV)
  timeBase?: number;       // Time base multiplier (10ms, 100ms, 1000ms)

  // Comparator & Math parameters
  sourceA?: string;        // Variable or constant operand A e.g. "D0" or "50"
  sourceB?: string;        // Variable or constant operand B e.g. "100"
  destination?: string;    // Destination register e.g. "D1"

  // Live Runtime States (Evaluated per scan)
  isEnergized?: boolean;   // True if power is flowing through this element
  prevInputState?: boolean;// For edge detection
}

// Sub-branch representing a parallel branch path containing series elements
export interface PLCBranchPath {
  id: string;
  elements: PLCLadderElement[];
}

// Parallel Branch block containing 2 or more parallel paths (OR logic)
export interface PLCParallelBranch {
  id: string;
  isParallelBranch: true;
  paths: PLCBranchPath[];
  isEnergized?: boolean;
}

export type PLCRungItem = PLCLadderElement | PLCParallelBranch;

export interface PLCRung {
  id: string;
  rungNumber: number;
  title?: string;
  comment?: string;
  isEnabled: boolean;
  // Input conditions (contacts, branches, comparators)
  items: PLCRungItem[];
  // Output operations (coils, timers, counters, math)
  outputs: PLCLadderElement[];
  // Live simulation status
  isPowerFlowing?: boolean;
  hasExecutionError?: boolean;
  errorMessage?: string;
}

// Hardware I/O and Memory Tag
export interface PLCTag {
  address: string;         // "X0".."X7" (Inputs), "Y0".."Y7" (Outputs), "M0".."M15" (Memory), "D0".."D7" (Data)
  name: string;            // "Start_PB", "Conveyor_Motor"
  type: 'BOOL' | 'INT' | 'TIMER' | 'COUNTER';
  description: string;
  ioType: 'DI' | 'DO' | 'MEM_BIT' | 'DATA_REG' | 'TIMER' | 'COUNTER';
  value: boolean | number;
  isForced?: boolean;
  forcedValue?: boolean | number;
  mode?: 'MOMENTARY_NO' | 'MOMENTARY_NC' | 'TOGGLE' | 'PULSE'; // For Inputs
}

// Timer Runtime State
export interface PLCTimerState {
  address: string;         // "T0".."T7"
  type: PLCTimerType;
  tag: string;
  PT: number;              // Preset Time (ms)
  ET: number;              // Elapsed Time (ms)
  IN: boolean;             // Input condition
  Q: boolean;              // Done / Output bit (DN)
  TT: boolean;             // Timer Timing bit
  lastTimestamp?: number;
}

// Counter Runtime State
export interface PLCCounterState {
  address: string;         // "C0".."C7"
  type: PLCCounterType;
  tag: string;
  PV: number;              // Preset Value
  CV: number;              // Current Value
  CU: boolean;             // Count Up input
  CD: boolean;             // Count Down input
  Q: boolean;              // Done bit
  prevCU?: boolean;
  prevCD?: boolean;
}

// Entire PLC Simulator State
export interface PLCHardwareState {
  inputs: Record<string, boolean>;     // X0..X7
  outputs: Record<string, boolean>;    // Y0..Y7
  memoryBits: Record<string, boolean>; // M0..M15
  dataRegisters: Record<string, number>; // D0..D7
  timers: Record<string, PLCTimerState>;
  counters: Record<string, PLCCounterState>;
  edgeStates: Record<string, boolean>; // Previous cycle states for edge detection
  forceMap: Record<string, boolean | number>; // Forced values
}

export type PLCRunMode = 'RUN' | 'STOP' | 'PAUSE' | 'STEP';

export interface PLCSimulationStats {
  scanTimeMs: number;
  scanCycles: number;
  activeRungsCount: number;
  energizedCoilsCount: number;
  cpuLoadPercent: number;
}

// Plant Simulation Scenario Types
export type PLCScenarioId = 
  | 'adaptive_ladder'
  | 'dol_motor'
  | 'conveyor_sorting'
  | 'tank_level'
  | 'traffic_light'
  | 'pneumatic_cylinder'
  | 'batch_mixer'
  | 'free_canvas';

export interface PLCPlantScenario {
  id: PLCScenarioId;
  name: string;
  category: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tagsMapping: {
    inputs: { address: string; name: string; role: string; type: 'MOMENTARY_NO' | 'MOMENTARY_NC' | 'TOGGLE' }[];
    outputs: { address: string; name: string; role: string }[];
  };
  sampleLadder: PLCRung[];
}
