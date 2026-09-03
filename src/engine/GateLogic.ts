import type { CircuitNode, NodeType, Port, ComponentMeta, SignalState } from '../types/logic';

export const COMPONENT_METADATA: ComponentMeta[] = [
  // Inputs
  {
    type: 'SWITCH',
    label: 'Toggle Switch',
    category: 'inputs',
    description: 'Interactive switch to toggle signal HIGH (1) or LOW (0).',
    defaultWidth: 70,
    defaultHeight: 70,
    defaultInputs: 0,
    iconName: 'ToggleRight',
  },
  {
    type: 'BUTTON',
    label: 'Push Button',
    category: 'inputs',
    description: 'Momentary button (HIGH while pressed, LOW when released).',
    defaultWidth: 70,
    defaultHeight: 70,
    defaultInputs: 0,
    iconName: 'CircleDot',
  },
  {
    type: 'CONST_HIGH',
    label: 'Constant High (1)',
    category: 'inputs',
    description: 'Always outputs HIGH (1) signal.',
    defaultWidth: 60,
    defaultHeight: 60,
    defaultInputs: 0,
    iconName: 'ArrowUpCircle',
  },
  {
    type: 'CONST_LOW',
    label: 'Constant Low (0)',
    category: 'inputs',
    description: 'Always outputs LOW (0) signal.',
    defaultWidth: 60,
    defaultHeight: 60,
    defaultInputs: 0,
    iconName: 'ArrowDownCircle',
  },
  {
    type: 'CLOCK',
    label: 'Clock Generator',
    category: 'inputs',
    description: 'Oscillates square wave signal automatically at configurable frequency.',
    defaultWidth: 70,
    defaultHeight: 70,
    defaultInputs: 0,
    iconName: 'Activity',
  },
  {
    type: 'SINE_GEN',
    label: 'AC Sine Wave Generator',
    category: 'inputs',
    description: 'Generates analog sine wave signal for amplifier testing.',
    defaultWidth: 80,
    defaultHeight: 70,
    defaultInputs: 0,
    iconName: 'Activity',
  },
  {
    type: 'LDR_SENSOR',
    label: 'LDR Light Sensor',
    category: 'inputs',
    description: 'Light-Dependent Resistor sensor producing light-proportional signal.',
    defaultWidth: 75,
    defaultHeight: 75,
    defaultInputs: 0,
    iconName: 'Sun',
  },
  {
    type: 'DC_SUPPLY',
    label: 'Variable DC Power Supply',
    category: 'inputs',
    description: 'Regulated DC Power Supply with variable 0V - 30V voltage output.',
    defaultWidth: 100,
    defaultHeight: 80,
    defaultInputs: 0,
    iconName: 'Zap',
  },
  {
    type: 'AC_SUPPLY',
    label: 'Variable AC Power Supply',
    category: 'inputs',
    description: 'Variable AC Voltage Source (0V - 24V RMS, 1Hz - 1kHz frequency).',
    defaultWidth: 100,
    defaultHeight: 80,
    defaultInputs: 0,
    iconName: 'Activity',
  },
  {
    type: 'FUNCTION_GEN',
    label: 'Function Generator',
    category: 'inputs',
    description: 'Multi-waveform laboratory signal generator (Sine, Square, Triangle, Sawtooth).',
    defaultWidth: 120,
    defaultHeight: 90,
    defaultInputs: 0,
    iconName: 'Sliders',
  },

  // Discrete Electronics & Passives
  {
    type: 'RESISTOR',
    label: 'Resistor (R)',
    category: 'discrete',
    description: 'Passive resistor limiting current and dropping voltage (100Ω - 1MΩ).',
    defaultWidth: 80,
    defaultHeight: 50,
    defaultInputs: 1,
    iconName: 'Zap',
  },
  {
    type: 'CAPACITOR',
    label: 'Capacitor (C)',
    category: 'discrete',
    description: 'Energy storage & RC filter capacitor (1µF - 1000µF).',
    defaultWidth: 80,
    defaultHeight: 50,
    defaultInputs: 1,
    iconName: 'Battery',
  },
  {
    type: 'INDUCTOR',
    label: 'Inductor (L)',
    category: 'discrete',
    description: 'Electromagnetic energy coil opposing current changes (1mH - 1H).',
    defaultWidth: 80,
    defaultHeight: 50,
    defaultInputs: 1,
    iconName: 'Repeat',
  },
  {
    type: 'DIODE',
    label: 'PN Junction Diode',
    category: 'discrete',
    description: 'Standard 1N4148 diode allowing one-way current flow (0.7V drop).',
    defaultWidth: 80,
    defaultHeight: 50,
    defaultInputs: 1,
    iconName: 'ArrowRight',
  },
  {
    type: 'ZENER_DIODE',
    label: 'Zener Diode (Vz)',
    category: 'discrete',
    description: 'Voltage regulator diode maintaining breakdown voltage Vz (5.1V).',
    defaultWidth: 80,
    defaultHeight: 50,
    defaultInputs: 1,
    iconName: 'Shield',
  },
  {
    type: 'NPN_BJT',
    label: 'NPN Transistor',
    category: 'discrete',
    description: 'Bipolar junction transistor switch/amplifier (Base, Collector, Emitter).',
    defaultWidth: 90,
    defaultHeight: 80,
    defaultInputs: 2,
    iconName: 'Cpu',
  },
  {
    type: 'PNP_BJT',
    label: 'PNP Transistor',
    category: 'discrete',
    description: 'Complementary PNP bipolar transistor switch/amplifier.',
    defaultWidth: 90,
    defaultHeight: 80,
    defaultInputs: 2,
    iconName: 'Cpu',
  },
  {
    type: 'MOSFET_N',
    label: 'N-Channel MOSFET',
    category: 'discrete',
    description: 'High-speed field effect transistor switch (Gate, Drain, Source).',
    defaultWidth: 90,
    defaultHeight: 80,
    defaultInputs: 2,
    iconName: 'Cpu',
  },

  // Power Amplifiers
  {
    type: 'AMP_CLASS_A',
    label: 'Class A Amplifier',
    category: 'amplifiers',
    description: 'Conduction Angle: 360°. Full continuous 360° sine wave amplification with zero crossover distortion.',
    defaultWidth: 120,
    defaultHeight: 90,
    defaultInputs: 1,
    iconName: 'Radio',
  },
  {
    type: 'AMP_CLASS_B',
    label: 'Class B Amplifier',
    category: 'amplifiers',
    description: 'Conduction Angle: 180°. Push-pull pair amplifying half cycles (180°) with crossover distortion near 0V.',
    defaultWidth: 120,
    defaultHeight: 90,
    defaultInputs: 1,
    iconName: 'Radio',
  },
  {
    type: 'AMP_CLASS_AB',
    label: 'Class AB Amplifier',
    category: 'amplifiers',
    description: 'Conduction Angle: 200°-220°. Biased push-pull pair providing high efficiency without crossover distortion.',
    defaultWidth: 120,
    defaultHeight: 90,
    defaultInputs: 1,
    iconName: 'Radio',
  },
  {
    type: 'AMP_CLASS_C',
    label: 'Class C Amplifier',
    category: 'amplifiers',
    description: 'Conduction Angle: < 120°. Short conduction pulses for RF power applications with tuned LC tank filter.',
    defaultWidth: 120,
    defaultHeight: 90,
    defaultInputs: 1,
    iconName: 'Radio',
  },
  {
    type: 'AMP_CLASS_D',
    label: 'Class D Switching Amp',
    category: 'amplifiers',
    description: 'Conduction Angle: 360° PWM. Ultra-high efficiency switching amplifier using Pulse Width Modulation.',
    defaultWidth: 130,
    defaultHeight: 90,
    defaultInputs: 1,
    iconName: 'Radio',
  },

  // Gates
  {
    type: 'BUFFER',
    label: 'Buffer Gate',
    category: 'gates',
    description: 'Passes input signal through unchanged.',
    defaultWidth: 80,
    defaultHeight: 60,
    defaultInputs: 1,
    iconName: 'FastForward',
  },
  {
    type: 'NOT',
    label: 'NOT Gate (Inverter)',
    category: 'gates',
    description: 'Inverts signal: HIGH becomes LOW, LOW becomes HIGH.',
    defaultWidth: 80,
    defaultHeight: 60,
    defaultInputs: 1,
    iconName: 'RotateCcw',
  },
  {
    type: 'AND',
    label: 'AND Gate',
    category: 'gates',
    description: 'Outputs HIGH if ALL inputs are HIGH.',
    defaultWidth: 90,
    defaultHeight: 70,
    defaultInputs: 2,
    iconName: 'Layers',
  },
  {
    type: 'OR',
    label: 'OR Gate',
    category: 'gates',
    description: 'Outputs HIGH if AT LEAST ONE input is HIGH.',
    defaultWidth: 90,
    defaultHeight: 70,
    defaultInputs: 2,
    iconName: 'GitMerge',
  },
  {
    type: 'NAND',
    label: 'NAND Gate',
    category: 'gates',
    description: 'Outputs LOW only if ALL inputs are HIGH.',
    defaultWidth: 95,
    defaultHeight: 70,
    defaultInputs: 2,
    iconName: 'Minimize2',
  },
  {
    type: 'NOR',
    label: 'NOR Gate',
    category: 'gates',
    description: 'Outputs HIGH only if ALL inputs are LOW.',
    defaultWidth: 95,
    defaultHeight: 70,
    defaultInputs: 2,
    iconName: 'Disc',
  },
  {
    type: 'XOR',
    label: 'XOR Gate',
    category: 'gates',
    description: 'Outputs HIGH if inputs are DIFFERENT (odd number of HIGHs).',
    defaultWidth: 90,
    defaultHeight: 70,
    defaultInputs: 2,
    iconName: 'Zap',
  },
  {
    type: 'XNOR',
    label: 'XNOR Gate',
    category: 'gates',
    description: 'Outputs HIGH if inputs are EQUAL (even number of HIGHs).',
    defaultWidth: 95,
    defaultHeight: 70,
    defaultInputs: 2,
    iconName: 'Shield',
  },

  // Outputs & Instruments
  {
    type: 'LIGHT_BULB',
    label: 'Light Bulb',
    category: 'outputs',
    description: 'Glows brightly when receiving a HIGH signal.',
    defaultWidth: 70,
    defaultHeight: 70,
    defaultInputs: 1,
    iconName: 'Lightbulb',
  },
  {
    type: 'LED_PROBE',
    label: 'LED / Signal Probe',
    category: 'outputs',
    description: 'Displays 0 or 1 with glowing indicator.',
    defaultWidth: 60,
    defaultHeight: 60,
    defaultInputs: 1,
    iconName: 'Radio',
  },
  {
    type: 'HEX_DISPLAY',
    label: '7-Segment Hex Display',
    category: 'outputs',
    description: '4-bit binary input decoded into 0-9, A-F digit display.',
    defaultWidth: 100,
    defaultHeight: 120,
    defaultInputs: 4,
    iconName: 'Tv',
  },
  {
    type: 'BUZZER',
    label: 'Audio Buzzer',
    category: 'outputs',
    description: 'Emits audio tone when signal is HIGH.',
    defaultWidth: 70,
    defaultHeight: 70,
    defaultInputs: 1,
    iconName: 'Volume2',
  },
  {
    type: 'OSCILLOSCOPE_PROBE',
    label: 'Oscilloscope Probe',
    category: 'outputs',
    description: 'Attaches to any wire/node to stream real-time voltage waveform to HUD.',
    defaultWidth: 80,
    defaultHeight: 70,
    defaultInputs: 1,
    iconName: 'Activity',
  },

  // ICs & Analog
  {
    type: 'SR_LATCH',
    label: 'SR Latch',
    category: 'ics',
    description: 'Set-Reset Memory Latch with S and R control lines.',
    defaultWidth: 110,
    defaultHeight: 90,
    defaultInputs: 2,
    iconName: 'Box',
  },
  {
    type: 'D_FLIPFLOP',
    label: 'D Flip-Flop',
    category: 'ics',
    description: 'Data Flip-Flop. Captures D state on CLK rising edge.',
    defaultWidth: 110,
    defaultHeight: 90,
    defaultInputs: 2,
    iconName: 'Cpu',
  },
  {
    type: 'JK_FLIPFLOP',
    label: 'JK Flip-Flop (Race Sim)',
    category: 'ics',
    description: 'Universal Flip-Flop with Set, Reset, Toggle, and Level-Triggered Race-Around simulation.',
    defaultWidth: 120,
    defaultHeight: 100,
    defaultInputs: 3,
    iconName: 'Cpu',
  },
  {
    type: 'T_FLIPFLOP',
    label: 'T Flip-Flop (Race Sim)',
    category: 'ics',
    description: 'Toggle Flip-Flop. Toggles output on CLK rising edge or races when level-triggered.',
    defaultWidth: 110,
    defaultHeight: 90,
    defaultInputs: 2,
    iconName: 'Cpu',
  },
  {
    type: 'OP_AMP',
    label: '741 / LM358 Op-Amp',
    category: 'ics',
    description: 'Operational Amplifier with differential inputs (V+, V-) and saturated output rail.',
    defaultWidth: 110,
    defaultHeight: 90,
    defaultInputs: 2,
    iconName: 'Sliders',
  },
  {
    type: 'TIMER_555',
    label: '555 Timer IC',
    category: 'ics',
    description: 'Classic IC 555 for Astable pulse oscillator and Monostable timing.',
    defaultWidth: 110,
    defaultHeight: 110,
    defaultInputs: 3,
    iconName: 'Cpu',
  },
  {
    type: 'TRI_STATE_BUFFER',
    label: 'Tri-State Buffer',
    category: 'ics',
    description: 'High-impedance buffer with active-high Enable (EN) control.',
    defaultWidth: 90,
    defaultHeight: 70,
    defaultInputs: 2,
    iconName: 'FastForward',
  },
  {
    type: 'COUNTER_4BIT',
    label: '4-Bit Counter IC (74163)',
    category: 'ics',
    description: '4-bit synchronous binary counter IC with CLK, Reset, and Q0-Q3 outputs.',
    defaultWidth: 120,
    defaultHeight: 110,
    defaultInputs: 2,
    iconName: 'Grid',
  },
  {
    type: 'DECODER_24',
    label: '2-to-4 Line Decoder (74139)',
    category: 'ics',
    description: '2-bit binary input decoder activating 1 of 4 outputs.',
    defaultWidth: 110,
    defaultHeight: 110,
    defaultInputs: 3,
    iconName: 'Split',
  },
  {
    type: 'VOLTAGE_REGULATOR',
    label: '7805 Voltage Regulator',
    category: 'ics',
    description: 'DC Linear Voltage Regulator maintaining steady 5V output.',
    defaultWidth: 90,
    defaultHeight: 70,
    defaultInputs: 1,
    iconName: 'Zap',
  },
  // Comparators
  {
    type: 'COMPARATOR_1BIT',
    label: '1-Bit Comparator',
    category: 'ics',
    description: 'Compares two 1-bit inputs A and B to output A>B (GT), A=B (EQ), and A<B (LT).',
    defaultWidth: 110,
    defaultHeight: 90,
    defaultInputs: 2,
    iconName: 'Shield',
  },
  {
    type: 'COMPARATOR_2BIT',
    label: '2-Bit Comparator',
    category: 'ics',
    description: '2-Bit Magnitude Comparator (A1,A0 vs B1,B0) producing A>B, A=B, and A<B outputs.',
    defaultWidth: 120,
    defaultHeight: 110,
    defaultInputs: 4,
    iconName: 'Shield',
  },
  {
    type: 'COMPARATOR_4BIT',
    label: '4-Bit Comparator (7485)',
    category: 'ics',
    description: '4-Bit Magnitude Comparator IC (7485) with cascading expansion inputs.',
    defaultWidth: 140,
    defaultHeight: 140,
    defaultInputs: 11,
    iconName: 'Shield',
  },

  // Multiplexers (MUX)
  {
    type: 'MUX_21',
    label: '2-to-1 Multiplexer',
    category: 'ics',
    description: 'Selects between 2 input data lines based on 1 Select line.',
    defaultWidth: 100,
    defaultHeight: 100,
    defaultInputs: 4,
    iconName: 'Sliders',
  },
  {
    type: 'MUX_41',
    label: '4-to-1 Multiplexer (74153)',
    category: 'ics',
    description: 'Selects 1 of 4 inputs (I0-I3) using 2 select lines (S0, S1) with complementary outputs.',
    defaultWidth: 120,
    defaultHeight: 120,
    defaultInputs: 7,
    iconName: 'Sliders',
  },
  {
    type: 'MUX_81',
    label: '8-to-1 Multiplexer (74151)',
    category: 'ics',
    description: '8-line to 1-line Data Selector/Multiplexer IC (74151) with true and inverted outputs.',
    defaultWidth: 130,
    defaultHeight: 150,
    defaultInputs: 12,
    iconName: 'Sliders',
  },
  {
    type: 'MUX_161',
    label: '16-to-1 Multiplexer (74150)',
    category: 'ics',
    description: '16-to-1 Data Selector/Multiplexer IC with 4 select lines (S0-S3) and active-low strobe.',
    defaultWidth: 150,
    defaultHeight: 220,
    defaultInputs: 21,
    iconName: 'Sliders',
  },

  // De-Multiplexers (DEMUX)
  {
    type: 'DEMUX_12',
    label: '1-to-2 Demultiplexer',
    category: 'ics',
    description: 'Routes 1 input data line to 1 of 2 output lines based on Select line.',
    defaultWidth: 100,
    defaultHeight: 100,
    defaultInputs: 3,
    iconName: 'Split',
  },
  {
    type: 'DEMUX_14',
    label: '1-to-4 Demultiplexer',
    category: 'ics',
    description: 'Routes 1 input data line to 1 of 4 outputs using 2 select lines (S0, S1).',
    defaultWidth: 120,
    defaultHeight: 120,
    defaultInputs: 4,
    iconName: 'Split',
  },
  {
    type: 'DEMUX_18',
    label: '1-to-8 Demultiplexer (74138)',
    category: 'ics',
    description: '1-to-8 Line Demultiplexer/Decoder IC with 3 select lines (S0-S2).',
    defaultWidth: 130,
    defaultHeight: 150,
    defaultInputs: 5,
    iconName: 'Split',
  },
  {
    type: 'DEMUX_116',
    label: '1-to-16 Demultiplexer (74154)',
    category: 'ics',
    description: '1-to-16 Line Demultiplexer/Decoder IC with 4 binary address lines (S0-S3).',
    defaultWidth: 150,
    defaultHeight: 220,
    defaultInputs: 6,
    iconName: 'Split',
  },

  // Shift Registers & Counters
  {
    type: 'SHIFT_REG_SISO',
    label: 'SISO Shift Register (4-Bit)',
    category: 'ics',
    description: 'Serial-In Serial-Out 4-bit synchronous shift register with stage visualizer.',
    defaultWidth: 130,
    defaultHeight: 90,
    defaultInputs: 3,
    iconName: 'Repeat',
  },
  {
    type: 'SHIFT_REG_SIPO',
    label: 'SIPO Shift Register (74164)',
    category: 'ics',
    description: 'Serial-In Parallel-Out 4-bit Shift Register (74164) with individual Q0-Q3 outputs.',
    defaultWidth: 130,
    defaultHeight: 110,
    defaultInputs: 4,
    iconName: 'Split',
  },
  {
    type: 'SHIFT_REG_PISO',
    label: 'PISO Shift Register (74165)',
    category: 'ics',
    description: 'Parallel-In Serial-Out 4-bit Shift Register with synchronous load and serial streaming.',
    defaultWidth: 140,
    defaultHeight: 120,
    defaultInputs: 8,
    iconName: 'GitMerge',
  },
  {
    type: 'SHIFT_REG_PIPO',
    label: 'PIPO Shift Register (74174)',
    category: 'ics',
    description: 'Parallel-In Parallel-Out 4-bit synchronous register with clock gate and reset.',
    defaultWidth: 130,
    defaultHeight: 110,
    defaultInputs: 7,
    iconName: 'Grid',
  },
  {
    type: 'UNIVERSAL_SHIFT_REG',
    label: 'Universal Shift Register (74194)',
    category: 'ics',
    description: '4-Bit Bidirectional Universal Shift Register (Hold, Shift-Right, Shift-Left, Parallel-Load).',
    defaultWidth: 160,
    defaultHeight: 130,
    defaultInputs: 10,
    iconName: 'Sliders',
  },
  {
    type: 'RING_COUNTER',
    label: '4-Bit Ring Counter',
    category: 'ics',
    description: '4-Bit circulating 1-hot shift register ring counter (1000 -> 0100 -> 0010 -> 0001).',
    defaultWidth: 130,
    defaultHeight: 110,
    defaultInputs: 3,
    iconName: 'Disc',
  },
  {
    type: 'JOHNSON_COUNTER',
    label: '4-Bit Johnson Counter',
    category: 'ics',
    description: '4-Bit Twisted Ring / Mobius Counter generating 8 unique states with inverted feedback.',
    defaultWidth: 130,
    defaultHeight: 110,
    defaultInputs: 2,
    iconName: 'Repeat',
  },
  {
    type: 'HALF_ADDER',
    label: 'Half Adder',
    category: 'ics',
    description: 'Adds 2 single-bit inputs A & B (SUM and CARRY out).',
    defaultWidth: 110,
    defaultHeight: 90,
    defaultInputs: 2,
    iconName: 'PlusSquare',
  },
  {
    type: 'FULL_ADDER',
    label: 'Full Adder',
    category: 'ics',
    description: 'Adds A, B, and Carry In to produce SUM and Carry Out.',
    defaultWidth: 120,
    defaultHeight: 110,
    defaultInputs: 3,
    iconName: 'Grid',
  },

  // Instruments
  {
    type: 'CRO_SCOPE',
    label: 'CRO Oscilloscope',
    category: 'outputs',
    description: 'Cathode Ray Oscilloscope — analog real-time waveform display with V/div and T/div controls.',
    defaultWidth: 140,
    defaultHeight: 110,
    defaultInputs: 2,
    iconName: 'Monitor',
  },
  {
    type: 'DSO_SCOPE',
    label: 'DSO — Digital Storage Oscilloscope',
    category: 'outputs',
    description: 'Digital Storage Oscilloscope with FFT analysis, trigger control, and multi-channel waveform capture.',
    defaultWidth: 160,
    defaultHeight: 120,
    defaultInputs: 2,
    iconName: 'Monitor',
  },

  // Annotation
  {
    type: 'TEXT_NOTE',
    label: 'Text Annotation',
    category: 'annotations',
    description: 'Sticky text note for labeling circuit diagrams.',
    defaultWidth: 160,
    defaultHeight: 80,
    defaultInputs: 0,
    iconName: 'FileText',
  },
];

// Helper to create ports for nodes
export function createDefaultPortsForNode(type: NodeType, numInputsOverride?: number): { inputs: Port[]; outputs: Port[] } {
  const meta = COMPONENT_METADATA.find((m) => m.type === type);
  const numInputs = numInputsOverride ?? meta?.defaultInputs ?? 0;

  const inputs: Port[] = [];
  const outputs: Port[] = [];

  switch (type) {
    case 'SWITCH':
    case 'BUTTON':
    case 'CONST_HIGH':
    case 'CONST_LOW':
    case 'CLOCK':
    case 'SINE_GEN':
    case 'LDR_SENSOR':
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'DC_SUPPLY':
      outputs.push({ id: 'out_pos', name: 'V+', type: 'output', value: 1, relativeX: 100, relativeY: 35 });
      outputs.push({ id: 'out_neg', name: 'GND', type: 'output', value: 0, relativeX: 100, relativeY: 65 });
      break;

    case 'AC_SUPPLY':
      outputs.push({ id: 'out_live', name: 'L', type: 'output', value: 1, relativeX: 100, relativeY: 35 });
      outputs.push({ id: 'out_neutral', name: 'N', type: 'output', value: 0, relativeX: 100, relativeY: 65 });
      break;

    case 'FUNCTION_GEN':
      outputs.push({ id: 'out_sig', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_sync', name: 'SYNC', type: 'output', value: 0, relativeX: 100, relativeY: 65 });
      break;

    case 'CRO_SCOPE':
      inputs.push({ id: 'in_ch1', name: 'CH1', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_ch2', name: 'CH2', type: 'input', value: 0, relativeX: 0, relativeY: 65 });
      break;

    case 'DSO_SCOPE':
      inputs.push({ id: 'in_ch1', name: 'CH1', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_ch2', name: 'CH2', type: 'input', value: 0, relativeX: 0, relativeY: 55 });
      inputs.push({ id: 'in_trig', name: 'TRIG', type: 'input', value: 0, relativeX: 0, relativeY: 80 });
      break;

    case 'RESISTOR':
    case 'CAPACITOR':
    case 'INDUCTOR':
    case 'DIODE':
    case 'ZENER_DIODE':
    case 'VOLTAGE_REGULATOR':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'NPN_BJT':
    case 'PNP_BJT':
    case 'MOSFET_N':
      inputs.push({ id: 'in_b', name: 'B/G', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_c', name: 'C/D', type: 'input', value: 0, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_e', name: 'E/S', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'AMP_CLASS_A':
    case 'AMP_CLASS_B':
    case 'AMP_CLASS_AB':
    case 'AMP_CLASS_C':
    case 'AMP_CLASS_D':
      inputs.push({ id: 'in_sig', name: 'VIN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      outputs.push({ id: 'out_sig', name: 'VOUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'OP_AMP':
      inputs.push({ id: 'in_pos', name: 'V+', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_neg', name: 'V-', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      outputs.push({ id: 'out_0', name: 'VOUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'TIMER_555':
      inputs.push({ id: 'in_trig', name: 'TRIG', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_thresh', name: 'THRH', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      outputs.push({ id: 'out_dis', name: 'DIS', type: 'output', value: 0, relativeX: 50, relativeY: 100 });
      break;

    case 'TRI_STATE_BUFFER':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 100 });
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'COUNTER_4BIT':
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      outputs.push({ id: 'out_q0', name: 'Q0', type: 'output', value: 0, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_q1', name: 'Q1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_q2', name: 'Q2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_q3', name: 'Q3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'DECODER_24':
      inputs.push({ id: 'in_a0', name: 'A0', type: 'input', value: 0, relativeX: 0, relativeY: 25 });
      inputs.push({ id: 'in_a1', name: 'A1', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 0, relativeY: 75 });
      outputs.push({ id: 'out_y0', name: 'Y0', type: 'output', value: 1, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_y1', name: 'Y1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_y2', name: 'Y2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_y3', name: 'Y3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'BUFFER':
    case 'NOT':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'AND':
    case 'OR':
    case 'NAND':
    case 'NOR':
    case 'XOR':
    case 'XNOR':
      for (let i = 0; i < numInputs; i++) {
        const step = 100 / (numInputs + 1);
        inputs.push({
          id: `in_${i}`,
          name: `In ${i + 1}`,
          type: 'input',
          value: 0,
          relativeX: 0,
          relativeY: Math.round(step * (i + 1)),
        });
      }
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'LIGHT_BULB':
    case 'LED_PROBE':
    case 'BUZZER':
    case 'OSCILLOSCOPE_PROBE':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'HEX_DISPLAY':
      for (let i = 0; i < 4; i++) {
        const step = 100 / 5;
        inputs.push({
          id: `in_${i}`,
          name: `D${i}`,
          type: 'input',
          value: 0,
          relativeX: 0,
          relativeY: Math.round(step * (i + 1)),
        });
      }
      break;

    case 'SR_LATCH':
      inputs.push({ id: 'in_s', name: 'S', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_r', name: 'R', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      outputs.push({ id: 'out_q', name: 'Q', type: 'output', value: 0, relativeX: 100, relativeY: 30 });
      outputs.push({ id: 'out_qbar', name: 'Q\'', type: 'output', value: 1, relativeX: 100, relativeY: 70 });
      break;

    case 'D_FLIPFLOP':
      inputs.push({ id: 'in_d', name: 'D', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      outputs.push({ id: 'out_q', name: 'Q', type: 'output', value: 0, relativeX: 100, relativeY: 30 });
      outputs.push({ id: 'out_qbar', name: 'Q\'', type: 'output', value: 1, relativeX: 100, relativeY: 70 });
      break;

    case 'JK_FLIPFLOP':
      inputs.push({ id: 'in_j', name: 'J', type: 'input', value: 0, relativeX: 0, relativeY: 25 });
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_k', name: 'K', type: 'input', value: 0, relativeX: 0, relativeY: 75 });
      outputs.push({ id: 'out_q', name: 'Q', type: 'output', value: 0, relativeX: 100, relativeY: 30 });
      outputs.push({ id: 'out_qbar', name: 'Q\'', type: 'output', value: 1, relativeX: 100, relativeY: 70 });
      break;

    case 'T_FLIPFLOP':
      inputs.push({ id: 'in_t', name: 'T', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      outputs.push({ id: 'out_q', name: 'Q', type: 'output', value: 0, relativeX: 100, relativeY: 30 });
      outputs.push({ id: 'out_qbar', name: 'Q\'', type: 'output', value: 1, relativeX: 100, relativeY: 70 });
      break;

    // Comparators
    case 'COMPARATOR_1BIT':
      inputs.push({ id: 'in_a', name: 'A', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_b', name: 'B', type: 'input', value: 0, relativeX: 0, relativeY: 65 });
      outputs.push({ id: 'out_gt', name: 'A>B', type: 'output', value: 0, relativeX: 100, relativeY: 25 });
      outputs.push({ id: 'out_eq', name: 'A=B', type: 'output', value: 1, relativeX: 100, relativeY: 50 });
      outputs.push({ id: 'out_lt', name: 'A<B', type: 'output', value: 0, relativeX: 100, relativeY: 75 });
      break;

    case 'COMPARATOR_2BIT':
      inputs.push({ id: 'in_a1', name: 'A1', type: 'input', value: 0, relativeX: 0, relativeY: 20 });
      inputs.push({ id: 'in_a0', name: 'A0', type: 'input', value: 0, relativeX: 0, relativeY: 40 });
      inputs.push({ id: 'in_b1', name: 'B1', type: 'input', value: 0, relativeX: 0, relativeY: 60 });
      inputs.push({ id: 'in_b0', name: 'B0', type: 'input', value: 0, relativeX: 0, relativeY: 80 });
      outputs.push({ id: 'out_gt', name: 'A>B', type: 'output', value: 0, relativeX: 100, relativeY: 25 });
      outputs.push({ id: 'out_eq', name: 'A=B', type: 'output', value: 1, relativeX: 100, relativeY: 50 });
      outputs.push({ id: 'out_lt', name: 'A<B', type: 'output', value: 0, relativeX: 100, relativeY: 75 });
      break;

    case 'COMPARATOR_4BIT':
      inputs.push({ id: 'in_a3', name: 'A3', type: 'input', value: 0, relativeX: 0, relativeY: 15 });
      inputs.push({ id: 'in_a2', name: 'A2', type: 'input', value: 0, relativeX: 0, relativeY: 25 });
      inputs.push({ id: 'in_a1', name: 'A1', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_a0', name: 'A0', type: 'input', value: 0, relativeX: 0, relativeY: 45 });
      inputs.push({ id: 'in_b3', name: 'B3', type: 'input', value: 0, relativeX: 0, relativeY: 58 });
      inputs.push({ id: 'in_b2', name: 'B2', type: 'input', value: 0, relativeX: 0, relativeY: 68 });
      inputs.push({ id: 'in_b1', name: 'B1', type: 'input', value: 0, relativeX: 0, relativeY: 78 });
      inputs.push({ id: 'in_b0', name: 'B0', type: 'input', value: 0, relativeX: 0, relativeY: 88 });
      inputs.push({ id: 'in_gt_in', name: 'I(>)', type: 'input', value: 0, relativeX: 30, relativeY: 100 });
      inputs.push({ id: 'in_eq_in', name: 'I(=)', type: 'input', value: 1, relativeX: 50, relativeY: 100 });
      inputs.push({ id: 'in_lt_in', name: 'I(<)', type: 'input', value: 0, relativeX: 70, relativeY: 100 });
      outputs.push({ id: 'out_gt', name: 'A>B', type: 'output', value: 0, relativeX: 100, relativeY: 25 });
      outputs.push({ id: 'out_eq', name: 'A=B', type: 'output', value: 1, relativeX: 100, relativeY: 50 });
      outputs.push({ id: 'out_lt', name: 'A<B', type: 'output', value: 0, relativeX: 100, relativeY: 75 });
      break;

    // Multiplexers (MUX)
    case 'MUX_21':
      inputs.push({ id: 'in_0', name: 'I0', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_1', name: 'I1', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      inputs.push({ id: 'in_sel', name: 'SEL', type: 'input', value: 0, relativeX: 50, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_0', name: 'OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'MUX_41':
      inputs.push({ id: 'in_0', name: 'I0', type: 'input', value: 0, relativeX: 0, relativeY: 20 });
      inputs.push({ id: 'in_1', name: 'I1', type: 'input', value: 0, relativeX: 0, relativeY: 40 });
      inputs.push({ id: 'in_2', name: 'I2', type: 'input', value: 0, relativeX: 0, relativeY: 60 });
      inputs.push({ id: 'in_3', name: 'I3', type: 'input', value: 0, relativeX: 0, relativeY: 80 });
      inputs.push({ id: 'in_s0', name: 'S0', type: 'input', value: 0, relativeX: 35, relativeY: 100 });
      inputs.push({ id: 'in_s1', name: 'S1', type: 'input', value: 0, relativeX: 65, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_0', name: 'Y', type: 'output', value: 0, relativeX: 100, relativeY: 35 });
      outputs.push({ id: 'out_bar', name: 'W', type: 'output', value: 1, relativeX: 100, relativeY: 65 });
      break;

    case 'MUX_81':
      for (let i = 0; i < 8; i++) {
        inputs.push({ id: `in_${i}`, name: `I${i}`, type: 'input', value: 0, relativeX: 0, relativeY: Math.round(100 * (i + 1) / 9) });
      }
      inputs.push({ id: 'in_s0', name: 'S0', type: 'input', value: 0, relativeX: 30, relativeY: 100 });
      inputs.push({ id: 'in_s1', name: 'S1', type: 'input', value: 0, relativeX: 50, relativeY: 100 });
      inputs.push({ id: 'in_s2', name: 'S2', type: 'input', value: 0, relativeX: 70, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_0', name: 'Y', type: 'output', value: 0, relativeX: 100, relativeY: 35 });
      outputs.push({ id: 'out_bar', name: 'W', type: 'output', value: 1, relativeX: 100, relativeY: 65 });
      break;

    case 'MUX_161':
      for (let i = 0; i < 16; i++) {
        inputs.push({ id: `in_${i}`, name: `I${i}`, type: 'input', value: 0, relativeX: 0, relativeY: Math.round(100 * (i + 1) / 17) });
      }
      inputs.push({ id: 'in_s0', name: 'S0', type: 'input', value: 0, relativeX: 20, relativeY: 100 });
      inputs.push({ id: 'in_s1', name: 'S1', type: 'input', value: 0, relativeX: 40, relativeY: 100 });
      inputs.push({ id: 'in_s2', name: 'S2', type: 'input', value: 0, relativeX: 60, relativeY: 100 });
      inputs.push({ id: 'in_s3', name: 'S3', type: 'input', value: 0, relativeX: 80, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_0', name: 'Y', type: 'output', value: 0, relativeX: 100, relativeY: 35 });
      outputs.push({ id: 'out_bar', name: 'W', type: 'output', value: 1, relativeX: 100, relativeY: 65 });
      break;

    // De-Multiplexers (DEMUX)
    case 'DEMUX_12':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_sel', name: 'SEL', type: 'input', value: 0, relativeX: 50, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_0', name: 'O0', type: 'output', value: 0, relativeX: 100, relativeY: 30 });
      outputs.push({ id: 'out_1', name: 'O1', type: 'output', value: 0, relativeX: 100, relativeY: 70 });
      break;

    case 'DEMUX_14':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_s0', name: 'S0', type: 'input', value: 0, relativeX: 35, relativeY: 100 });
      inputs.push({ id: 'in_s1', name: 'S1', type: 'input', value: 0, relativeX: 65, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_0', name: 'O0', type: 'output', value: 0, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_1', name: 'O1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_2', name: 'O2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_3', name: 'O3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'DEMUX_18':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_s0', name: 'S0', type: 'input', value: 0, relativeX: 30, relativeY: 100 });
      inputs.push({ id: 'in_s1', name: 'S1', type: 'input', value: 0, relativeX: 50, relativeY: 100 });
      inputs.push({ id: 'in_s2', name: 'S2', type: 'input', value: 0, relativeX: 70, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      for (let i = 0; i < 8; i++) {
        outputs.push({ id: `out_${i}`, name: `O${i}`, type: 'output', value: 0, relativeX: 100, relativeY: Math.round(100 * (i + 1) / 9) });
      }
      break;

    case 'DEMUX_116':
      inputs.push({ id: 'in_0', name: 'IN', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_s0', name: 'S0', type: 'input', value: 0, relativeX: 20, relativeY: 100 });
      inputs.push({ id: 'in_s1', name: 'S1', type: 'input', value: 0, relativeX: 40, relativeY: 100 });
      inputs.push({ id: 'in_s2', name: 'S2', type: 'input', value: 0, relativeX: 60, relativeY: 100 });
      inputs.push({ id: 'in_s3', name: 'S3', type: 'input', value: 0, relativeX: 80, relativeY: 100 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 50, relativeY: 0 });
      for (let i = 0; i < 16; i++) {
        outputs.push({ id: `out_${i}`, name: `O${i}`, type: 'output', value: 0, relativeX: 100, relativeY: Math.round(100 * (i + 1) / 17) });
      }
      break;

    // Shift Registers & Counters
    case 'SHIFT_REG_SISO':
      inputs.push({ id: 'in_ser', name: 'SER_IN', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_ser', name: 'SER_OUT', type: 'output', value: 0, relativeX: 100, relativeY: 50 });
      break;

    case 'SHIFT_REG_SIPO':
      inputs.push({ id: 'in_ser', name: 'SER_IN', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 35, relativeY: 0 });
      inputs.push({ id: 'in_en', name: 'EN', type: 'input', value: 1, relativeX: 65, relativeY: 0 });
      outputs.push({ id: 'out_q0', name: 'Q0', type: 'output', value: 0, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_q1', name: 'Q1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_q2', name: 'Q2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_q3', name: 'Q3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'SHIFT_REG_PISO':
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 25 });
      inputs.push({ id: 'in_mode', name: 'SH/LD\'', type: 'input', value: 1, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_ser', name: 'SER_IN', type: 'input', value: 0, relativeX: 0, relativeY: 75 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 50, relativeY: 0 });
      inputs.push({ id: 'in_d0', name: 'D0', type: 'input', value: 0, relativeX: 20, relativeY: 100 });
      inputs.push({ id: 'in_d1', name: 'D1', type: 'input', value: 0, relativeX: 40, relativeY: 100 });
      inputs.push({ id: 'in_d2', name: 'D2', type: 'input', value: 0, relativeX: 60, relativeY: 100 });
      inputs.push({ id: 'in_d3', name: 'D3', type: 'input', value: 0, relativeX: 80, relativeY: 100 });
      outputs.push({ id: 'out_ser', name: 'SER_OUT', type: 'output', value: 0, relativeX: 100, relativeY: 35 });
      outputs.push({ id: 'out_ser_bar', name: 'QH\'', type: 'output', value: 1, relativeX: 100, relativeY: 65 });
      break;

    case 'SHIFT_REG_PIPO':
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_load', name: 'LOAD', type: 'input', value: 1, relativeX: 0, relativeY: 65 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 50, relativeY: 0 });
      inputs.push({ id: 'in_d0', name: 'D0', type: 'input', value: 0, relativeX: 20, relativeY: 100 });
      inputs.push({ id: 'in_d1', name: 'D1', type: 'input', value: 0, relativeX: 40, relativeY: 100 });
      inputs.push({ id: 'in_d2', name: 'D2', type: 'input', value: 0, relativeX: 60, relativeY: 100 });
      inputs.push({ id: 'in_d3', name: 'D3', type: 'input', value: 0, relativeX: 80, relativeY: 100 });
      outputs.push({ id: 'out_q0', name: 'Q0', type: 'output', value: 0, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_q1', name: 'Q1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_q2', name: 'Q2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_q3', name: 'Q3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'UNIVERSAL_SHIFT_REG':
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 25 });
      inputs.push({ id: 'in_s0', name: 'S0', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_s1', name: 'S1', type: 'input', value: 0, relativeX: 0, relativeY: 75 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 25, relativeY: 0 });
      inputs.push({ id: 'in_dsr', name: 'DSR', type: 'input', value: 0, relativeX: 50, relativeY: 0 });
      inputs.push({ id: 'in_dsl', name: 'DSL', type: 'input', value: 0, relativeX: 75, relativeY: 0 });
      inputs.push({ id: 'in_d0', name: 'D0', type: 'input', value: 0, relativeX: 20, relativeY: 100 });
      inputs.push({ id: 'in_d1', name: 'D1', type: 'input', value: 0, relativeX: 40, relativeY: 100 });
      inputs.push({ id: 'in_d2', name: 'D2', type: 'input', value: 0, relativeX: 60, relativeY: 100 });
      inputs.push({ id: 'in_d3', name: 'D3', type: 'input', value: 0, relativeX: 80, relativeY: 100 });
      outputs.push({ id: 'out_q0', name: 'Q0', type: 'output', value: 0, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_q1', name: 'Q1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_q2', name: 'Q2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_q3', name: 'Q3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'RING_COUNTER':
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      inputs.push({ id: 'in_pr', name: 'PR', type: 'input', value: 0, relativeX: 50, relativeY: 0 });
      outputs.push({ id: 'out_q0', name: 'Q0', type: 'output', value: 1, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_q1', name: 'Q1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_q2', name: 'Q2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_q3', name: 'Q3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'JOHNSON_COUNTER':
      inputs.push({ id: 'in_clk', name: 'CLK', type: 'input', value: 0, relativeX: 0, relativeY: 35 });
      inputs.push({ id: 'in_rst', name: 'RST', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      outputs.push({ id: 'out_q0', name: 'Q0', type: 'output', value: 0, relativeX: 100, relativeY: 20 });
      outputs.push({ id: 'out_q1', name: 'Q1', type: 'output', value: 0, relativeX: 100, relativeY: 40 });
      outputs.push({ id: 'out_q2', name: 'Q2', type: 'output', value: 0, relativeX: 100, relativeY: 60 });
      outputs.push({ id: 'out_q3', name: 'Q3', type: 'output', value: 0, relativeX: 100, relativeY: 80 });
      break;

    case 'HALF_ADDER':
      inputs.push({ id: 'in_a', name: 'A', type: 'input', value: 0, relativeX: 0, relativeY: 30 });
      inputs.push({ id: 'in_b', name: 'B', type: 'input', value: 0, relativeX: 0, relativeY: 70 });
      outputs.push({ id: 'out_sum', name: 'SUM', type: 'output', value: 0, relativeX: 100, relativeY: 30 });
      outputs.push({ id: 'out_carry', name: 'COUT', type: 'output', value: 0, relativeX: 100, relativeY: 70 });
      break;

    case 'FULL_ADDER':
      inputs.push({ id: 'in_a', name: 'A', type: 'input', value: 0, relativeX: 0, relativeY: 25 });
      inputs.push({ id: 'in_b', name: 'B', type: 'input', value: 0, relativeX: 0, relativeY: 50 });
      inputs.push({ id: 'in_cin', name: 'CIN', type: 'input', value: 0, relativeX: 0, relativeY: 75 });
      outputs.push({ id: 'out_sum', name: 'SUM', type: 'output', value: 0, relativeX: 100, relativeY: 30 });
      outputs.push({ id: 'out_carry', name: 'COUT', type: 'output', value: 0, relativeX: 100, relativeY: 70 });
      break;

    case 'TEXT_NOTE':
      break;
  }

  return { inputs, outputs };
}

export function evaluateNodeLogic(node: CircuitNode): {
  outputs: Record<string, SignalState>;
  newInternalState?: Record<string, any>;
  nodeStateValue?: SignalState;
} {
  const getIn = (id: string): SignalState => {
    const p = node.inputs.find((i) => i.id === id);
    return p ? p.value : 0;
  };

  const inputsList = node.inputs.map((i) => (i.value === 1 ? 1 : 0));
  const outputs: Record<string, SignalState> = {};
  const currentInternal = node.state.internalState || {};
  let nextInternal = { ...currentInternal };
  let nodeStateVal = node.state.value;

  switch (node.type) {
    case 'SWITCH':
    case 'BUTTON':
    case 'CLOCK':
    case 'SINE_GEN':
    case 'LDR_SENSOR':
      outputs['out_0'] = node.state.value === 1 ? 1 : 0;
      break;

    case 'DC_SUPPLY': {
      // Variable DC supply: outputs HIGH when voltage > 0
      const vdc = node.state.voltageDc ?? 5;
      const isOn = vdc > 0;
      outputs['out_pos'] = isOn ? 1 : 0;
      outputs['out_neg'] = 0; // GND always 0
      nodeStateVal = isOn ? 1 : 0;
      break;
    }

    case 'AC_SUPPLY': {
      // Variable AC supply: live wire toggles with state, neutral is always LOW
      const vrms = node.state.voltageAcRms ?? 12;
      const isOn = vrms > 0;
      outputs['out_live'] = isOn ? node.state.value ?? 1 : 0;
      outputs['out_neutral'] = 0;
      nodeStateVal = isOn ? 1 : 0;
      break;
    }

    case 'FUNCTION_GEN': {
      // Function generator outputs based on its internal clock state (managed in App like CLOCK)
      const fgOn = (node.state.amplitude ?? 5) > 0;
      outputs['out_sig'] = fgOn ? node.state.value ?? 0 : 0;
      outputs['out_sync'] = fgOn ? (node.state.value === 1 ? 0 : 1) : 0; // inverted sync
      nodeStateVal = outputs['out_sig'];
      break;
    }

    case 'CRO_SCOPE': {
      // CRO is a measurement instrument — records ch1 and ch2, no output
      const ch1 = getIn('in_ch1') === 1 ? 1 : 0;
      const ch2 = getIn('in_ch2') === 1 ? 1 : 0;
      nextInternal.ch1 = ch1;
      nextInternal.ch2 = ch2;
      nodeStateVal = ch1; // reflect ch1 as primary
      break;
    }

    case 'DSO_SCOPE': {
      // DSO is a measurement instrument with trigger — records channels, no output
      const ch1 = getIn('in_ch1') === 1 ? 1 : 0;
      const ch2 = getIn('in_ch2') === 1 ? 1 : 0;
      const trig = getIn('in_trig') === 1 ? 1 : 0;
      const trigLevel = node.state.triggerLevel ?? 0.5;
      const triggered = trig === 1 || ch1 >= (trigLevel > 0 ? 1 : 0);
      nextInternal.ch1 = ch1;
      nextInternal.ch2 = ch2;
      nextInternal.triggered = triggered;
      nodeStateVal = ch1;
      break;
    }

    case 'RESISTOR':
    case 'CAPACITOR':
    case 'INDUCTOR':
    case 'VOLTAGE_REGULATOR':
      outputs['out_0'] = getIn('in_0') === 1 ? 1 : 0;
      break;

    case 'DIODE': {
      const vin = getIn('in_0') === 1 ? 1 : 0;
      outputs['out_0'] = vin; // Forward biased conducts signal
      break;
    }

    case 'ZENER_DIODE': {
      const vin = getIn('in_0') === 1 ? 1 : 0;
      outputs['out_0'] = vin;
      break;
    }

    case 'NPN_BJT':
    case 'MOSFET_N': {
      const baseVal = getIn('in_b') === 1 ? 1 : 0;
      const colVal = getIn('in_c') === 1 ? 1 : 0;
      // Conducts when Base/Gate is HIGH
      outputs['out_e'] = baseVal === 1 ? colVal : 0;
      break;
    }

    case 'PNP_BJT': {
      const baseVal = getIn('in_b') === 1 ? 1 : 0;
      const colVal = getIn('in_c') === 1 ? 1 : 0;
      // Conducts when Base is LOW
      outputs['out_e'] = baseVal === 0 ? colVal : 0;
      break;
    }

    case 'AMP_CLASS_A':
    case 'AMP_CLASS_B':
    case 'AMP_CLASS_AB':
    case 'AMP_CLASS_C':
    case 'AMP_CLASS_D':
      outputs['out_sig'] = getIn('in_sig') === 1 ? 1 : 0;
      break;

    case 'OP_AMP': {
      const vpos = getIn('in_pos') === 1 ? 1 : 0;
      const vneg = getIn('in_neg') === 1 ? 1 : 0;
      // Differential output comparator: V+ > V- => 1 else 0
      outputs['out_0'] = vpos > vneg ? 1 : vpos < vneg ? 0 : vpos;
      break;
    }

    case 'TIMER_555': {
      const trig = getIn('in_trig') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      let outState = currentInternal.outState ?? 0;

      if (rst === 0) {
        outState = 0;
      } else if (trig === 0) {
        outState = 1; // Trigger pulsed LOW turns 555 output HIGH
      }
      nextInternal.outState = outState;
      outputs['out_0'] = outState;
      outputs['out_dis'] = outState === 1 ? 0 : 1;
      break;
    }

    case 'TRI_STATE_BUFFER': {
      const inVal = getIn('in_0');
      const enVal = getIn('in_en') === 1 ? 1 : 0;
      outputs['out_0'] = enVal === 1 ? inVal : null; // High-Z when disabled
      break;
    }

    case 'COUNTER_4BIT': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let count = currentInternal.count ?? 0;

      if (rst === 1) {
        count = 0;
      } else if (prevClk === 0 && clk === 1) {
        count = (count + 1) % 16;
      }

      nextInternal.prevClk = clk;
      nextInternal.count = count;
      outputs['out_q0'] = (count & 1) ? 1 : 0;
      outputs['out_q1'] = (count & 2) ? 1 : 0;
      outputs['out_q2'] = (count & 4) ? 1 : 0;
      outputs['out_q3'] = (count & 8) ? 1 : 0;
      break;
    }

    case 'DECODER_24': {
      const a0 = getIn('in_a0') === 1 ? 1 : 0;
      const a1 = getIn('in_a1') === 1 ? 1 : 0;
      const en = getIn('in_en') === 1 ? 1 : 0;
      const sel = a0 + a1 * 2;

      outputs['out_y0'] = en && sel === 0 ? 1 : 0;
      outputs['out_y1'] = en && sel === 1 ? 1 : 0;
      outputs['out_y2'] = en && sel === 2 ? 1 : 0;
      outputs['out_y3'] = en && sel === 3 ? 1 : 0;
      break;
    }

    case 'CONST_HIGH':
      outputs['out_0'] = 1;
      break;

    case 'CONST_LOW':
      outputs['out_0'] = 0;
      break;

    case 'BUFFER':
      outputs['out_0'] = getIn('in_0') === 1 ? 1 : 0;
      break;

    case 'NOT':
      outputs['out_0'] = getIn('in_0') === 1 ? 0 : 1;
      break;

    case 'AND': {
      const allHigh = inputsList.length > 0 && inputsList.every((v) => v === 1);
      outputs['out_0'] = allHigh ? 1 : 0;
      break;
    }

    case 'OR': {
      const anyHigh = inputsList.some((v) => v === 1);
      outputs['out_0'] = anyHigh ? 1 : 0;
      break;
    }

    case 'NAND': {
      const allHigh = inputsList.length > 0 && inputsList.every((v) => v === 1);
      outputs['out_0'] = allHigh ? 0 : 1;
      break;
    }

    case 'NOR': {
      const anyHigh = inputsList.some((v) => v === 1);
      outputs['out_0'] = anyHigh ? 0 : 1;
      break;
    }

    case 'XOR': {
      const countHigh = inputsList.filter((v) => v === 1).length;
      outputs['out_0'] = countHigh % 2 === 1 ? 1 : 0;
      break;
    }

    case 'XNOR': {
      const countHigh = inputsList.filter((v) => v === 1).length;
      outputs['out_0'] = countHigh % 2 === 0 ? 1 : 0;
      break;
    }

    case 'LIGHT_BULB':
    case 'LED_PROBE':
    case 'BUZZER':
    case 'OSCILLOSCOPE_PROBE':
      nodeStateVal = getIn('in_0') === 1 ? 1 : 0;
      outputs['out_0'] = nodeStateVal;
      break;

    case 'HEX_DISPLAY': {
      const d0 = getIn('in_0') === 1 ? 1 : 0;
      const d1 = getIn('in_1') === 1 ? 1 : 0;
      const d2 = getIn('in_2') === 1 ? 1 : 0;
      const d3 = getIn('in_3') === 1 ? 1 : 0;
      const hexVal = d0 + d1 * 2 + d2 * 4 + d3 * 8;
      nextInternal.hexVal = hexVal;
      break;
    }

    case 'SR_LATCH': {
      const s = getIn('in_s') === 1 ? 1 : 0;
      const r = getIn('in_r') === 1 ? 1 : 0;
      let q = currentInternal.Q ?? 0;

      if (s === 1 && r === 0) {
        q = 1;
      } else if (s === 0 && r === 1) {
        q = 0;
      } else if (s === 1 && r === 1) {
        // Race condition / Undefined state in SR Latch!
        q = currentInternal.Q === 1 ? 0 : 1;
        nextInternal.isRacing = true;
      } else {
        nextInternal.isRacing = false;
      }

      nextInternal.Q = q;
      outputs['out_q'] = q;
      outputs['out_qbar'] = q === 1 ? 0 : 1;
      break;
    }

    case 'D_FLIPFLOP': {
      const d = getIn('in_d') === 1 ? 1 : 0;
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let q = currentInternal.Q ?? 0;

      if (prevClk === 0 && clk === 1) {
        q = d;
      }

      nextInternal.prevClk = clk;
      nextInternal.Q = q;
      outputs['out_q'] = q;
      outputs['out_qbar'] = q === 1 ? 0 : 1;
      break;
    }

    case 'JK_FLIPFLOP': {
      const j = getIn('in_j') === 1 ? 1 : 0;
      const k = getIn('in_k') === 1 ? 1 : 0;
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let q = currentInternal.Q ?? 0;
      const triggerMode = node.state.triggerMode ?? 'level';

      if (triggerMode === 'level') {
        // Level-Triggered: When CLK=1 and J=1 & K=1, pulse duration tp > propagation delay causes RACE-AROUND CONDITION (oscillates continuously!)
        if (clk === 1 && j === 1 && k === 1) {
          q = q === 1 ? 0 : 1; // Toggles rapidly on every step pass!
          nextInternal.isRacing = true;
        } else {
          nextInternal.isRacing = false;
          if (prevClk === 0 && clk === 1) {
            if (j === 1 && k === 0) q = 1;
            else if (j === 0 && k === 1) q = 0;
          }
        }
      } else {
        // Master-Slave / Edge-Triggered (Race-Free)
        nextInternal.isRacing = false;
        if (prevClk === 0 && clk === 1) {
          if (j === 1 && k === 0) q = 1;
          else if (j === 0 && k === 1) q = 0;
          else if (j === 1 && k === 1) q = q === 1 ? 0 : 1;
        }
      }

      nextInternal.prevClk = clk;
      nextInternal.Q = q;
      outputs['out_q'] = q;
      outputs['out_qbar'] = q === 1 ? 0 : 1;
      break;
    }

    case 'T_FLIPFLOP': {
      const t = getIn('in_t') === 1 ? 1 : 0;
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let q = currentInternal.Q ?? 0;
      const triggerMode = node.state.triggerMode ?? 'level';

      if (triggerMode === 'level') {
        if (clk === 1 && t === 1) {
          q = q === 1 ? 0 : 1; // Race-around condition in level-triggered T flip flop!
          nextInternal.isRacing = true;
        } else {
          nextInternal.isRacing = false;
          if (prevClk === 0 && clk === 1 && t === 1) {
            q = q === 1 ? 0 : 1;
          }
        }
      } else {
        nextInternal.isRacing = false;
        if (prevClk === 0 && clk === 1 && t === 1) {
          q = q === 1 ? 0 : 1;
        }
      }

      nextInternal.prevClk = clk;
      nextInternal.Q = q;
      outputs['out_q'] = q;
      outputs['out_qbar'] = q === 1 ? 0 : 1;
      break;
    }

    // Comparators
    case 'COMPARATOR_1BIT': {
      const a = getIn('in_a') === 1 ? 1 : 0;
      const b = getIn('in_b') === 1 ? 1 : 0;
      outputs['out_gt'] = a > b ? 1 : 0;
      outputs['out_eq'] = a === b ? 1 : 0;
      outputs['out_lt'] = a < b ? 1 : 0;
      break;
    }

    case 'COMPARATOR_2BIT': {
      const a1 = getIn('in_a1') === 1 ? 1 : 0;
      const a0 = getIn('in_a0') === 1 ? 1 : 0;
      const b1 = getIn('in_b1') === 1 ? 1 : 0;
      const b0 = getIn('in_b0') === 1 ? 1 : 0;
      const valA = a1 * 2 + a0;
      const valB = b1 * 2 + b0;
      outputs['out_gt'] = valA > valB ? 1 : 0;
      outputs['out_eq'] = valA === valB ? 1 : 0;
      outputs['out_lt'] = valA < valB ? 1 : 0;
      break;
    }

    case 'COMPARATOR_4BIT': {
      const a3 = getIn('in_a3') === 1 ? 1 : 0;
      const a2 = getIn('in_a2') === 1 ? 1 : 0;
      const a1 = getIn('in_a1') === 1 ? 1 : 0;
      const a0 = getIn('in_a0') === 1 ? 1 : 0;
      const b3 = getIn('in_b3') === 1 ? 1 : 0;
      const b2 = getIn('in_b2') === 1 ? 1 : 0;
      const b1 = getIn('in_b1') === 1 ? 1 : 0;
      const b0 = getIn('in_b0') === 1 ? 1 : 0;
      const valA = a3 * 8 + a2 * 4 + a1 * 2 + a0;
      const valB = b3 * 8 + b2 * 4 + b1 * 2 + b0;

      if (valA > valB) {
        outputs['out_gt'] = 1;
        outputs['out_eq'] = 0;
        outputs['out_lt'] = 0;
      } else if (valA < valB) {
        outputs['out_gt'] = 0;
        outputs['out_eq'] = 0;
        outputs['out_lt'] = 1;
      } else {
        // Words are equal, consult cascade expansion inputs
        const gtIn = getIn('in_gt_in') === 1 ? 1 : 0;
        const eqIn = getIn('in_eq_in') === 1 ? 1 : 0;
        const ltIn = getIn('in_lt_in') === 1 ? 1 : 0;
        outputs['out_gt'] = gtIn;
        outputs['out_eq'] = eqIn;
        outputs['out_lt'] = ltIn;
      }
      break;
    }

    // Multiplexers (MUX)
    case 'MUX_21': {
      const i0 = getIn('in_0') === 1 ? 1 : 0;
      const i1 = getIn('in_1') === 1 ? 1 : 0;
      const sel = getIn('in_sel') === 1 ? 1 : 0;
      const hasEn = node.inputs.some((p) => p.id === 'in_en');
      const en = hasEn ? (getIn('in_en') === 1 ? 1 : 0) : 1;
      outputs['out_0'] = en ? (sel === 1 ? i1 : i0) : 0;
      break;
    }

    case 'MUX_41': {
      const en = getIn('in_en') === 1 ? 1 : 0;
      const s0 = getIn('in_s0') === 1 ? 1 : 0;
      const s1 = getIn('in_s1') === 1 ? 1 : 0;
      const sel = s1 * 2 + s0;
      const val = getIn(`in_${sel}`) === 1 ? 1 : 0;
      nextInternal.sel = sel;
      outputs['out_0'] = en ? val : 0;
      outputs['out_bar'] = en ? (val === 1 ? 0 : 1) : 1;
      break;
    }

    case 'MUX_81': {
      const en = getIn('in_en') === 1 ? 1 : 0;
      const s0 = getIn('in_s0') === 1 ? 1 : 0;
      const s1 = getIn('in_s1') === 1 ? 1 : 0;
      const s2 = getIn('in_s2') === 1 ? 1 : 0;
      const sel = s2 * 4 + s1 * 2 + s0;
      const val = getIn(`in_${sel}`) === 1 ? 1 : 0;
      nextInternal.sel = sel;
      outputs['out_0'] = en ? val : 0;
      outputs['out_bar'] = en ? (val === 1 ? 0 : 1) : 1;
      break;
    }

    case 'MUX_161': {
      const en = getIn('in_en') === 1 ? 1 : 0;
      const s0 = getIn('in_s0') === 1 ? 1 : 0;
      const s1 = getIn('in_s1') === 1 ? 1 : 0;
      const s2 = getIn('in_s2') === 1 ? 1 : 0;
      const s3 = getIn('in_s3') === 1 ? 1 : 0;
      const sel = s3 * 8 + s2 * 4 + s1 * 2 + s0;
      const val = getIn(`in_${sel}`) === 1 ? 1 : 0;
      nextInternal.sel = sel;
      outputs['out_0'] = en ? val : 0;
      outputs['out_bar'] = en ? (val === 1 ? 0 : 1) : 1;
      break;
    }

    // De-Multiplexers (DEMUX)
    case 'DEMUX_12': {
      const inVal = getIn('in_0') === 1 ? 1 : 0;
      const sel = getIn('in_sel') === 1 ? 1 : 0;
      const hasEn = node.inputs.some((p) => p.id === 'in_en');
      const en = hasEn ? (getIn('in_en') === 1 ? 1 : 0) : 1;
      nextInternal.sel = sel;
      outputs['out_0'] = en && sel === 0 ? inVal : 0;
      outputs['out_1'] = en && sel === 1 ? inVal : 0;
      break;
    }

    case 'DEMUX_14': {
      const inVal = getIn('in_0') === 1 ? 1 : 0;
      const s0 = getIn('in_s0') === 1 ? 1 : 0;
      const s1 = getIn('in_s1') === 1 ? 1 : 0;
      const en = getIn('in_en') === 1 ? 1 : 0;
      const sel = s1 * 2 + s0;
      nextInternal.sel = sel;
      for (let i = 0; i < 4; i++) {
        outputs[`out_${i}`] = en && sel === i ? inVal : 0;
      }
      break;
    }

    case 'DEMUX_18': {
      const inVal = getIn('in_0') === 1 ? 1 : 0;
      const s0 = getIn('in_s0') === 1 ? 1 : 0;
      const s1 = getIn('in_s1') === 1 ? 1 : 0;
      const s2 = getIn('in_s2') === 1 ? 1 : 0;
      const en = getIn('in_en') === 1 ? 1 : 0;
      const sel = s2 * 4 + s1 * 2 + s0;
      nextInternal.sel = sel;
      for (let i = 0; i < 8; i++) {
        outputs[`out_${i}`] = en && sel === i ? inVal : 0;
      }
      break;
    }

    case 'DEMUX_116': {
      const inVal = getIn('in_0') === 1 ? 1 : 0;
      const s0 = getIn('in_s0') === 1 ? 1 : 0;
      const s1 = getIn('in_s1') === 1 ? 1 : 0;
      const s2 = getIn('in_s2') === 1 ? 1 : 0;
      const s3 = getIn('in_s3') === 1 ? 1 : 0;
      const en = getIn('in_en') === 1 ? 1 : 0;
      const sel = s3 * 8 + s2 * 4 + s1 * 2 + s0;
      nextInternal.sel = sel;
      for (let i = 0; i < 16; i++) {
        outputs[`out_${i}`] = en && sel === i ? inVal : 0;
      }
      break;
    }

    // Shift Registers & Counters
    case 'SHIFT_REG_SISO': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const serIn = getIn('in_ser') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let bits: number[] = currentInternal.bits ? [...currentInternal.bits] : [0, 0, 0, 0];

      if (rst === 1) {
        bits = [0, 0, 0, 0];
      } else if (prevClk === 0 && clk === 1) {
        bits = [serIn, bits[0], bits[1], bits[2]];
      }

      nextInternal.prevClk = clk;
      nextInternal.bits = bits;
      outputs['out_ser'] = (bits[3] as SignalState);
      break;
    }

    case 'SHIFT_REG_SIPO': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const en = getIn('in_en') === 1 ? 1 : 0;
      const serIn = getIn('in_ser') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let bits: number[] = currentInternal.bits ? [...currentInternal.bits] : [0, 0, 0, 0];

      if (rst === 1) {
        bits = [0, 0, 0, 0];
      } else if (en === 1 && prevClk === 0 && clk === 1) {
        bits = [serIn, bits[0], bits[1], bits[2]];
      }

      nextInternal.prevClk = clk;
      nextInternal.bits = bits;
      outputs['out_q0'] = (bits[0] as SignalState);
      outputs['out_q1'] = (bits[1] as SignalState);
      outputs['out_q2'] = (bits[2] as SignalState);
      outputs['out_q3'] = (bits[3] as SignalState);
      break;
    }

    case 'SHIFT_REG_PISO': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const mode = getIn('in_mode') === 1 ? 1 : 0; // 1 = Shift, 0 = Load
      const serIn = getIn('in_ser') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let bits: number[] = currentInternal.bits ? [...currentInternal.bits] : [0, 0, 0, 0];

      if (rst === 1) {
        bits = [0, 0, 0, 0];
      } else if (mode === 0) {
        bits = [
          getIn('in_d0') === 1 ? 1 : 0,
          getIn('in_d1') === 1 ? 1 : 0,
          getIn('in_d2') === 1 ? 1 : 0,
          getIn('in_d3') === 1 ? 1 : 0,
        ];
      } else if (prevClk === 0 && clk === 1) {
        bits = [serIn, bits[0], bits[1], bits[2]];
      }

      nextInternal.prevClk = clk;
      nextInternal.bits = bits;
      const serOut = bits[3] as SignalState;
      outputs['out_ser'] = serOut;
      outputs['out_ser_bar'] = serOut === 1 ? 0 : 1;
      break;
    }

    case 'SHIFT_REG_PIPO': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const load = getIn('in_load') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let bits: number[] = currentInternal.bits ? [...currentInternal.bits] : [0, 0, 0, 0];

      if (rst === 1) {
        bits = [0, 0, 0, 0];
      } else if (load === 1 && prevClk === 0 && clk === 1) {
        bits = [
          getIn('in_d0') === 1 ? 1 : 0,
          getIn('in_d1') === 1 ? 1 : 0,
          getIn('in_d2') === 1 ? 1 : 0,
          getIn('in_d3') === 1 ? 1 : 0,
        ];
      }

      nextInternal.prevClk = clk;
      nextInternal.bits = bits;
      outputs['out_q0'] = (bits[0] as SignalState);
      outputs['out_q1'] = (bits[1] as SignalState);
      outputs['out_q2'] = (bits[2] as SignalState);
      outputs['out_q3'] = (bits[3] as SignalState);
      break;
    }

    case 'UNIVERSAL_SHIFT_REG': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const s0 = getIn('in_s0') === 1 ? 1 : 0;
      const s1 = getIn('in_s1') === 1 ? 1 : 0;
      const dsr = getIn('in_dsr') === 1 ? 1 : 0;
      const dsl = getIn('in_dsl') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      const mode = s1 * 2 + s0;
      let bits: number[] = currentInternal.bits ? [...currentInternal.bits] : [0, 0, 0, 0];

      if (rst === 1) {
        bits = [0, 0, 0, 0];
      } else if (prevClk === 0 && clk === 1) {
        if (mode === 0) {
          // Hold / No Change
        } else if (mode === 1) {
          // Shift Right (DSR -> Q0 -> Q1 -> Q2 -> Q3)
          bits = [dsr, bits[0], bits[1], bits[2]];
        } else if (mode === 2) {
          // Shift Left (Q0 <- Q1 <- Q2 <- Q3 <- DSL)
          bits = [bits[1], bits[2], bits[3], dsl];
        } else if (mode === 3) {
          // Parallel Load
          bits = [
            getIn('in_d0') === 1 ? 1 : 0,
            getIn('in_d1') === 1 ? 1 : 0,
            getIn('in_d2') === 1 ? 1 : 0,
            getIn('in_d3') === 1 ? 1 : 0,
          ];
        }
      }

      nextInternal.prevClk = clk;
      nextInternal.bits = bits;
      nextInternal.mode = mode;
      outputs['out_q0'] = (bits[0] as SignalState);
      outputs['out_q1'] = (bits[1] as SignalState);
      outputs['out_q2'] = (bits[2] as SignalState);
      outputs['out_q3'] = (bits[3] as SignalState);
      break;
    }

    case 'RING_COUNTER': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const pr = getIn('in_pr') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let bits: number[] = currentInternal.bits ? [...currentInternal.bits] : [1, 0, 0, 0];

      if (rst === 1) {
        bits = [0, 0, 0, 0];
      } else if (pr === 1) {
        bits = [1, 0, 0, 0];
      } else if (prevClk === 0 && clk === 1) {
        const isAllZero = bits.every((b) => b === 0);
        const lastBit = isAllZero ? 1 : bits[3];
        bits = [lastBit, bits[0], bits[1], bits[2]];
      }

      nextInternal.prevClk = clk;
      nextInternal.bits = bits;
      outputs['out_q0'] = (bits[0] as SignalState);
      outputs['out_q1'] = (bits[1] as SignalState);
      outputs['out_q2'] = (bits[2] as SignalState);
      outputs['out_q3'] = (bits[3] as SignalState);
      break;
    }

    case 'JOHNSON_COUNTER': {
      const clk = getIn('in_clk') === 1 ? 1 : 0;
      const rst = getIn('in_rst') === 1 ? 1 : 0;
      const prevClk = currentInternal.prevClk ?? 0;
      let bits: number[] = currentInternal.bits ? [...currentInternal.bits] : [0, 0, 0, 0];

      if (rst === 1) {
        bits = [0, 0, 0, 0];
      } else if (prevClk === 0 && clk === 1) {
        const feedback = bits[3] === 1 ? 0 : 1; // Inverted feedback from Q3'
        bits = [feedback, bits[0], bits[1], bits[2]];
      }

      nextInternal.prevClk = clk;
      nextInternal.bits = bits;
      outputs['out_q0'] = (bits[0] as SignalState);
      outputs['out_q1'] = (bits[1] as SignalState);
      outputs['out_q2'] = (bits[2] as SignalState);
      outputs['out_q3'] = (bits[3] as SignalState);
      break;
    }

    case 'HALF_ADDER': {
      const a = getIn('in_a') === 1 ? 1 : 0;
      const b = getIn('in_b') === 1 ? 1 : 0;
      outputs['out_sum'] = a !== b ? 1 : 0;
      outputs['out_carry'] = a === 1 && b === 1 ? 1 : 0;
      break;
    }

    case 'FULL_ADDER': {
      const a = getIn('in_a') === 1 ? 1 : 0;
      const b = getIn('in_b') === 1 ? 1 : 0;
      const cin = getIn('in_cin') === 1 ? 1 : 0;
      const sum = (a ^ b ^ cin) === 1 ? 1 : 0;
      const cout = (a & b) || (cin & (a ^ b)) ? 1 : 0;
      outputs['out_sum'] = sum;
      outputs['out_carry'] = cout;
      break;
    }

    case 'TEXT_NOTE':
      break;

    default:
      break;
  }

  return { outputs, newInternalState: nextInternal, nodeStateValue: nodeStateVal };
}

