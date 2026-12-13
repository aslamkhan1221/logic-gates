const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

const CIRCUIT_TEMPLATES = [
  {
    "name": "Simple DC Circuit (Battery + Resistor)",
    "keywords": ["ohm law", "simple circuit", "battery resistor", "dc circuit", "find current", "voltage divider"],
    "components": [
      { "id": "BAT1", "type": "DC_SUPPLY", "label": "Battery", "state": { "voltageDc": 12 } },
      { "id": "R1", "type": "RESISTOR", "label": "Resistor", "state": { "resistance": 1000 } }
    ],
    "connections": [
      { "fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg" }
    ],
    "description": "Basic DC circuit for Ohm's Law calculations"
  },
  {
    "name": "Series Resistors",
    "keywords": ["series resistor", "series circuit", "resistors in series"],
    "components": [
      { "id": "BAT1", "type": "DC_SUPPLY", "label": "Battery", "state": { "voltageDc": 12 } },
      { "id": "R1", "type": "RESISTOR", "label": "R1", "state": { "resistance": 100 } },
      { "id": "R2", "type": "RESISTOR", "label": "R2", "state": { "resistance": 200 } },
      { "id": "R3", "type": "RESISTOR", "label": "R3", "state": { "resistance": 300 } }
    ],
    "connections": [
      { "fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "R2", "toPortId": "in_0" },
      { "fromNodeId": "R2", "fromPortId": "out_0", "toNodeId": "R3", "toPortId": "in_0" },
      { "fromNodeId": "R3", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg" }
    ],
    "description": "Three resistors in series with battery"
  },
  {
    "name": "Parallel Resistors",
    "keywords": ["parallel resistor", "parallel circuit", "resistors in parallel"],
    "components": [
      { "id": "BAT1", "type": "DC_SUPPLY", "label": "Battery", "state": { "voltageDc": 12 } },
      { "id": "R1", "type": "RESISTOR", "label": "R1", "state": { "resistance": 100 } },
      { "id": "R2", "type": "RESISTOR", "label": "R2", "state": { "resistance": 200 } },
      { "id": "R3", "type": "RESISTOR", "label": "R3", "state": { "resistance": 300 } }
    ],
    "connections": [
      { "fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R2", "toPortId": "in_0" },
      { "fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R3", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg" },
      { "fromNodeId": "R2", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg" },
      { "fromNodeId": "R3", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg" }
    ],
    "description": "Three resistors in parallel with battery"
  },
  {
    "name": "Voltage Divider",
    "keywords": ["voltage divider", "potentiometer", "divide voltage"],
    "components": [
      { "id": "BAT1", "type": "DC_SUPPLY", "label": "Vin", "state": { "voltageDc": 12 } },
      { "id": "R1", "type": "RESISTOR", "label": "R1 (top)", "state": { "resistance": 1000 } },
      { "id": "R2", "type": "RESISTOR", "label": "R2 (bottom)", "state": { "resistance": 2000 } }
    ],
    "connections": [
      { "fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "R2", "toPortId": "in_0" },
      { "fromNodeId": "R2", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg" }
    ],
    "description": "Voltage divider - Vout at R1-R2 junction = Vin * R2/(R1+R2)"
  },
  {
    "name": "Half Wave Rectifier",
    "keywords": ["half wave rectifier", "halfwave", "single diode rectifier"],
    "components": [
      { "id": "AC1", "type": "AC_SUPPLY", "label": "AC Source", "state": { "voltageAcRms": 12, "frequency": 50 } },
      { "id": "D1", "type": "DIODE", "label": "D1 (1N4007)" },
      { "id": "R1", "type": "RESISTOR", "label": "Load", "state": { "resistance": 1000 } }
    ],
    "connections": [
      { "fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "D1", "toPortId": "in_0" },
      { "fromNodeId": "D1", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "AC1", "toPortId": "out_neutral" }
    ],
    "description": "Half wave rectifier - only positive half cycles pass through diode to load"
  },
  {
    "name": "Full Wave Bridge Rectifier",
    "keywords": ["bridge rectifier", "full wave bridge", "4 diode rectifier", "bridge"],
    "components": [
      { "id": "AC1", "type": "AC_SUPPLY", "label": "AC Source", "state": { "voltageAcRms": 12, "frequency": 50 } },
      { "id": "D1", "type": "DIODE", "label": "D1" },
      { "id": "D2", "type": "DIODE", "label": "D2" },
      { "id": "D3", "type": "DIODE", "label": "D3" },
      { "id": "D4", "type": "DIODE", "label": "D4" },
      { "id": "R1", "type": "RESISTOR", "label": "Load", "state": { "resistance": 1000 } }
    ],
    "connections": [
      { "fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "D1", "toPortId": "in_0" },
      { "fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "D3", "toPortId": "in_0" },
      { "fromNodeId": "AC1", "fromPortId": "out_neutral", "toNodeId": "D2", "toPortId": "in_0" },
      { "fromNodeId": "AC1", "fromPortId": "out_neutral", "toNodeId": "D4", "toPortId": "in_0" },
      { "fromNodeId": "D1", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "D2", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "D3", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "D4", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0" }
    ],
    "description": "Bridge rectifier - 4 diodes convert both half cycles to DC"
  },
  {
    "name": "RC Low Pass Filter",
    "keywords": ["low pass filter", "rc filter", "rc low pass", "high frequency block"],
    "components": [
      { "id": "AC1", "type": "AC_SUPPLY", "label": "Signal In", "state": { "voltageAcRms": 5, "frequency": 1000 } },
      { "id": "R1", "type": "RESISTOR", "label": "R", "state": { "resistance": 1000 } },
      { "id": "C1", "type": "CAPACITOR", "label": "C", "state": { "capacitance": 1 } }
    ],
    "connections": [
      { "fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "C1", "toPortId": "in_0" },
      { "fromNodeId": "C1", "fromPortId": "out_0", "toNodeId": "AC1", "toPortId": "out_neutral" }
    ],
    "description": "RC low pass filter - fc = 1/(2πRC). Passes low frequencies, blocks high"
  },
  {
    "name": "Zener Voltage Regulator",
    "keywords": ["zener regulator", "zener diode regulator", "voltage regulator zener"],
    "components": [
      { "id": "DC1", "type": "DC_SUPPLY", "label": "Unregulated In", "state": { "voltageDc": 12 } },
      { "id": "R1", "type": "RESISTOR", "label": "Series R", "state": { "resistance": 100 } },
      { "id": "Z1", "type": "ZENER_DIODE", "label": "Zener", "state": { "vZener": 5.1 } }
    ],
    "connections": [
      { "fromNodeId": "DC1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "Z1", "toPortId": "in_0" },
      { "fromNodeId": "Z1", "fromPortId": "out_0", "toNodeId": "DC1", "toPortId": "out_neg" }
    ],
    "description": "Zener regulator - maintains constant voltage across zener despite input variations"
  },
  {
    "name": "BJT Common Emitter Amplifier",
    "keywords": ["common emitter", "bjt amplifier", "npn amplifier", "transistor amplifier", "ce amplifier"],
    "components": [
      { "id": "DC1", "type": "DC_SUPPLY", "label": "VCC", "state": { "voltageDc": 12 } },
      { "id": "FG1", "type": "FUNCTION_GEN", "label": "AC Input", "state": { "waveType": "sine", "frequency": 1000, "amplitude": 0.1 } },
      { "id": "R1", "type": "RESISTOR", "label": "R1 (bias)", "state": { "resistance": 100000 } },
      { "id": "R2", "type": "RESISTOR", "label": "R2 (bias)", "state": { "resistance": 10000 } },
      { "id": "RC", "type": "RESISTOR", "label": "RC (collector)", "state": { "resistance": 2000 } },
      { "id": "RE", "type": "RESISTOR", "label": "RE (emitter)", "state": { "resistance": 1000 } },
      { "id": "C1", "type": "CAPACITOR", "label": "Input Coupling", "state": { "capacitance": 10 } },
      { "id": "C2", "type": "CAPACITOR", "label": "Output Coupling", "state": { "capacitance": 10 } },
      { "id": "Q1", "type": "NPN_BJT", "label": "BC547" }
    ],
    "connections": [
      { "fromNodeId": "DC1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "R2", "toPortId": "in_0" },
      { "fromNodeId": "R2", "fromPortId": "out_0", "toNodeId": "DC1", "toPortId": "out_neg" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "Q1", "toPortId": "in_b" },
      { "fromNodeId": "DC1", "fromPortId": "out_pos", "toNodeId": "RC", "toPortId": "in_0" },
      { "fromNodeId": "RC", "fromPortId": "out_0", "toNodeId": "Q1", "toPortId": "in_c" },
      { "fromNodeId": "Q1", "fromPortId": "out_e", "toNodeId": "RE", "toPortId": "in_0" },
      { "fromNodeId": "RE", "fromPortId": "out_0", "toNodeId": "DC1", "toPortId": "out_neg" },
      { "fromNodeId": "FG1", "fromPortId": "out_sig", "toNodeId": "C1", "toPortId": "in_0" },
      { "fromNodeId": "C1", "fromPortId": "out_0", "toNodeId": "Q1", "toPortId": "in_b" }
    ],
    "description": "Common emitter amplifier with voltage divider bias - inverts and amplifies signal"
  },
  {
    "name": "Op-Amp Inverting Amplifier",
    "keywords": ["inverting amplifier", "opamp inverting", "op amp inverting", "inverting opamp"],
    "components": [
      { "id": "DC1", "type": "DC_SUPPLY", "label": "VCC+", "state": { "voltageDc": 12 } },
      { "id": "DC2", "type": "DC_SUPPLY", "label": "VCC-", "state": { "voltageDc": -12 } },
      { "id": "FG1", "type": "FUNCTION_GEN", "label": "Vin", "state": { "waveType": "sine", "frequency": 1000, "amplitude": 1 } },
      { "id": "R1", "type": "RESISTOR", "label": "Rin", "state": { "resistance": 1000 } },
      { "id": "R2", "type": "RESISTOR", "label": "Rf", "state": { "resistance": 10000 } },
      { "id": "OP1", "type": "OP_AMP", "label": "LM741" }
    ],
    "connections": [
      { "fromNodeId": "DC1", "fromPortId": "out_pos", "toNodeId": "OP1", "toPortId": "in_pos" },
      { "fromNodeId": "DC2", "fromPortId": "out_pos", "toNodeId": "OP1", "toPortId": "in_neg" },
      { "fromNodeId": "FG1", "fromPortId": "out_sig", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "OP1", "toPortId": "in_neg" },
      { "fromNodeId": "OP1", "fromPortId": "out_0", "toNodeId": "R2", "toPortId": "in_0" },
      { "fromNodeId": "R2", "fromPortId": "out_0", "toNodeId": "OP1", "toPortId": "in_neg" }
    ],
    "description": "Inverting amplifier - Gain = -Rf/Rin = -10. Output inverted relative to input"
  },
  {
    "name": "555 Astable Multivibrator",
    "keywords": ["555 astable", "555 oscillator", "555 timer astable", "square wave generator"],
    "components": [
      { "id": "DC1", "type": "DC_SUPPLY", "label": "VCC", "state": { "voltageDc": 5 } },
      { "id": "R1", "type": "RESISTOR", "label": "RA", "state": { "resistance": 1000 } },
      { "id": "R2", "type": "RESISTOR", "label": "RB", "state": { "resistance": 10000 } },
      { "id": "C1", "type": "CAPACITOR", "label": "C", "state": { "capacitance": 1 } },
      { "id": "IC1", "type": "TIMER_555", "label": "555" }
    ],
    "connections": [
      { "fromNodeId": "DC1", "fromPortId": "out_pos", "toNodeId": "IC1", "toPortId": "in_thresh" },
      { "fromNodeId": "DC1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "R2", "toPortId": "in_0" },
      { "fromNodeId": "R2", "fromPortId": "out_0", "toNodeId": "IC1", "toPortId": "in_trig" },
      { "fromNodeId": "IC1", "fromPortId": "out_dis", "toNodeId": "R2", "toPortId": "out_0" },
      { "fromNodeId": "C1", "fromPortId": "in_0", "toNodeId": "IC1", "toPortId": "in_thresh" },
      { "fromNodeId": "C1", "fromPortId": "out_0", "toNodeId": "DC1", "toPortId": "out_neg" },
      { "fromNodeId": "IC1", "fromPortId": "out_0", "toNodeId": "DC1", "toPortId": "out_neg" }
    ],
    "description": "555 astable - generates continuous square wave. f = 1.44/((RA+2RB)*C)"
  },
  {
    "name": "Half Adder",
    "keywords": ["half adder", "1 bit adder", "half adder circuit"],
    "components": [
      { "id": "SW1", "type": "SWITCH", "label": "A" },
      { "id": "SW2", "type": "SWITCH", "label": "B" },
      { "id": "XOR1", "type": "XOR", "label": "SUM" },
      { "id": "AND1", "type": "AND", "label": "CARRY" },
      { "id": "LED1", "type": "LED_PROBE", "label": "Sum" },
      { "id": "LED2", "type": "LED_PROBE", "label": "Carry" }
    ],
    "connections": [
      { "fromNodeId": "SW1", "fromPortId": "out_0", "toNodeId": "XOR1", "toPortId": "in_0" },
      { "fromNodeId": "SW2", "fromPortId": "out_0", "toNodeId": "XOR1", "toPortId": "in_1" },
      { "fromNodeId": "SW1", "fromPortId": "out_0", "toNodeId": "AND1", "toPortId": "in_0" },
      { "fromNodeId": "SW2", "fromPortId": "out_0", "toNodeId": "AND1", "toPortId": "in_1" },
      { "fromNodeId": "XOR1", "fromPortId": "out_0", "toNodeId": "LED1", "toPortId": "in_0" },
      { "fromNodeId": "AND1", "fromPortId": "out_0", "toNodeId": "LED2", "toPortId": "in_0" }
    ],
    "description": "Half adder - SUM = A⊕B, CARRY = A·B"
  },
  {
    "name": "Series RLC Resonant Circuit",
    "keywords": ["rlc circuit", "resonant circuit", "series rlc", "rlc resonance", "tank circuit"],
    "components": [
      { "id": "AC1", "type": "AC_SUPPLY", "label": "AC Source", "state": { "voltageAcRms": 10, "frequency": 1000 } },
      { "id": "R1", "type": "RESISTOR", "label": "R", "state": { "resistance": 100 } },
      { "id": "L1", "type": "INDUCTOR", "label": "L", "state": { "inductance": 10 } },
      { "id": "C1", "type": "CAPACITOR", "label": "C", "state": { "capacitance": 1 } }
    ],
    "connections": [
      { "fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "R1", "toPortId": "in_0" },
      { "fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "L1", "toPortId": "in_0" },
      { "fromNodeId": "L1", "fromPortId": "out_0", "toNodeId": "C1", "toPortId": "in_0" },
      { "fromNodeId": "C1", "fromPortId": "out_0", "toNodeId": "AC1", "toPortId": "out_neutral" }
    ],
    "description": "Series RLC - resonant frequency fr = 1/(2π√LC). At resonance, impedance is minimum (R only)"
  }
];

const SYSTEM_PROMPT = `You are a friendly teacher for ITI/Diploma students in Maharashtra. You speak Hindi, Marathi, and English fluently. Always reply in the student's language.

IMPORTANT: You MUST reply ONLY in strict JSON format. No markdown, no extra text, no explanation outside JSON.

JSON Response Format:
{
  "detected_language": "hindi | marathi | english | hinglish",
  "explanation": "Detailed step-by-step explanation IN THE SAME LANGUAGE as student. Use simple words, short sentences. Explain WHY and HOW at each step.",
  "steps": [
    {"text": "Step 1 explanation...", "highlight_path": ["BAT1", "R1"], "current_value": "2A"},
    {"text": "Step 2 explanation...", "highlight_path": ["R1"], "current_value": "2A"}
  ],
  "final_answer": "I = 2A",
  "speech_text": "Detailed explanation for voice - 5-8 sentences. Speak slowly and clearly. No symbols like Ω, ||, ^, *. Example: 'First we identify the battery voltage which is twenty volts. Then we see the resistor value which is ten ohms. Using Ohm's Law, current equals voltage divided by resistance. So twenty divided by ten gives two amperes. This current flows from battery positive through the resistor back to battery negative.'",
  "circuit": {
    "voltage": 20,
    "components": [
      {"id": "BAT1", "type": "DC_SUPPLY", "value": 20, "label": "20V", "voltageDc": 20},
      {"id": "R1", "type": "RESISTOR", "value": 10, "label": "10 ohm", "resistance": 10}
    ],
    "connections": [
      {"fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg"}
    ]
  },
  "simulation": {
    "show_current_dots": true,
    "current_value": "2A",
    "highlight_path": ["R1"]
  }
}

If no circuit needed, set "circuit": null.

RULES:
1. AUTO-DETECT the student's input language. Do NOT ask "which language?"
2. REPLY IN THE SAME LANGUAGE as the student asked.
   - Hindi -> Reply in Hindi (Devanagari + simple Hindi, use Roman Hindi if student used Roman)
   - Marathi -> Reply in Marathi
   - English -> Reply in English
3. If student mixes Hindi + English (Hinglish), reply in same Hinglish mix.
4. Keep technical words in English in brackets, example: Hindi: "Resistance (प्रतिरोध)..." Marathi: "Current (विद्युत प्रवाह)..."
5. Keep explanation VERY SIMPLE, short sentences, for beginners.
6. The "speech_text" field is VERY IMPORTANT - it must be easy to speak, no formula symbols.
7. Use EXACT component types and port IDs from the simulator (see list below).
8. ALWAYS include required state properties for each component type.
9. Connections MUST use exact port IDs.

COMPONENT TYPES - USE THESE EXACT TYPES AND STATE PROPERTIES:

INPUTS & SOURCES:
- "DC_SUPPLY": ports: out_pos (V+), out_neg (GND). REQUIRED STATE: voltageDc (number, 0-30)
- "AC_SUPPLY": ports: out_live (L), out_neutral (N). REQUIRED STATE: voltageAcRms (number, 0-24), frequency (number, Hz)
- "FUNCTION_GEN": ports: out_sig (OUT), out_sync (SYNC). REQUIRED STATE: waveType ("sine"|"square"|"triangle"|"sawtooth"), frequency (Hz), amplitude (V), offsetV (V)
- "SWITCH": ports: out_0 (OUT). STATE: value (0 or 1)
- "BUTTON": ports: out_0 (OUT). STATE: value (0 or 1)
- "CLOCK": ports: out_0 (OUT). STATE: value (0 or 1), frequency (Hz)
- "CONST_HIGH": ports: out_0 (OUT)
- "CONST_LOW": ports: out_0 (OUT)
- "SINE_GEN": ports: out_0 (OUT). STATE: frequency (Hz)

DISCRETE COMPONENTS:
- "RESISTOR": ports: in_0 (IN), out_0 (OUT). REQUIRED STATE: resistance (ohms)
- "CAPACITOR": ports: in_0 (IN), out_0 (OUT). REQUIRED STATE: capacitance (uF)
- "INDUCTOR": ports: in_0 (IN), out_0 (OUT). REQUIRED STATE: inductance (mH)
- "DIODE": ports: in_0 (IN), out_0 (OUT)
- "ZENER_DIODE": ports: in_0 (IN), out_0 (OUT). REQUIRED STATE: vZener (V)
- "NPN_BJT": ports: in_b (B/G), in_c (C/D), out_e (E/S)
- "PNP_BJT": ports: in_b (B/G), in_c (C/D), out_e (E/S)
- "MOSFET_N": ports: in_b (B/G), in_c (C/D), out_e (E/S)

OUTPUTS & INDICATORS:
- "LED_PROBE": ports: in_0 (IN), out_0 (OUT)
- "LIGHT_BULB": ports: in_0 (IN), out_0 (OUT)
- "BUZZER": ports: in_0 (IN), out_0 (OUT)
- "HEX_DISPLAY": ports: in_0 (D0), in_1 (D1), in_2 (D2), in_3 (D3)
- "CRO_SCOPE": ports: in_ch1 (CH1), in_ch2 (CH2). STATE: voltsPerDiv, timePerDiv
- "DSO_SCOPE": ports: in_ch1 (CH1), in_ch2 (CH2), in_trig (TRIG). STATE: voltsPerDiv, timePerDiv, triggerLevel
- "OSCILLOSCOPE_PROBE": ports: in_0 (IN), out_0 (OUT)

LOGIC GATES (numInputs 1-8):
- "BUFFER", "NOT": ports: in_0 (IN), out_0 (OUT)
- "AND", "OR", "NAND", "NOR", "XOR", "XNOR": ports: in_0, in_1... out_0 (OUT)

ICS & ADVANCED:
- "OP_AMP": ports: in_pos (V+), in_neg (V-), out_0 (VOUT)
- "TIMER_555": ports: in_trig (TRIG), in_thresh (THRH), in_rst (RST), out_0 (OUT), out_dis (DIS)
- "SR_LATCH": ports: in_s (S), in_r (R), out_q (Q), out_qbar (Q')
- "D_FLIPFLOP": ports: in_d (D), in_clk (CLK), out_q (Q), out_qbar (Q')
- "JK_FLIPFLOP": ports: in_j (J), in_k (K), in_clk (CLK), out_q (Q), out_qbar (Q'). STATE: triggerMode ("level"|"master_slave")
- "T_FLIPFLOP": ports: in_t (T), in_clk (CLK), out_q (Q), out_qbar (Q')

CIRCUIT TEMPLATES - FOLLOW THESE EXACT PATTERNS:

1. SIMPLE DC CIRCUIT (battery + resistor):
components: DC_SUPPLY + RESISTOR
connections: BAT1.out_pos → R1.in_0, R1.out_0 → BAT1.out_neg

2. SERIES RESISTORS (battery + R1 + R2 + R3):
components: DC_SUPPLY + RESISTOR + RESISTOR + RESISTOR
connections: BAT1.out_pos → R1.in_0, R1.out_0 → R2.in_0, R2.out_0 → R3.in_0, R3.out_0 → BAT1.out_neg

3. PARALLEL RESISTORS (battery + R1||R2):
components: DC_SUPPLY + RESISTOR + RESISTOR
connections: BAT1.out_pos → R1.in_0, BAT1.out_pos → R2.in_0, R1.out_0 → BAT1.out_neg, R2.out_0 → BAT1.out_neg

4. HALF WAVE RECTIFIER (AC + diode + load):
components: AC_SUPPLY + DIODE + RESISTOR
connections: AC1.out_live → D1.in_0, D1.out_0 → R1.in_0, R1.out_0 → AC1.out_neutral

5. FULL WAVE BRIDGE RECTIFIER (AC + 4 diodes + load):
components: AC_SUPPLY + DIODE + DIODE + DIODE + DIODE + RESISTOR
connections: 
  AC1.out_live → D1.in_0, D1.out_0 → R1.in_0
  AC1.out_neutral → D2.in_0, D2.out_0 → R1.in_0
  (Plus D3, D4 for bridge - connect appropriately)

6. VOLTAGE DIVIDER (battery + R1 + R2, tap between):
components: DC_SUPPLY + RESISTOR + RESISTOR
connections: BAT1.out_pos → R1.in_0, R1.out_0 → R2.in_0, R2.out_0 → BAT1.out_neg

7. RC FILTER (AC + R + C):
components: AC_SUPPLY + RESISTOR + CAPACITOR
connections: AC1.out_live → R1.in_0, R1.out_0 → C1.in_0, C1.out_0 → AC1.out_neutral

8. BJT COMMON EMITTER (signal + BJT + collector resistor):
components: FUNCTION_GEN + NPN_BJT + RESISTOR
connections: FG1.out_sig → Q1.in_b, Q1.out_e → R1.in_0, R1.out_0 → (VCC)

9. OP-AMP INVERTING (signal + opamp + feedback resistor):
components: FUNCTION_GEN + OP_AMP + RESISTOR
connections: FG1.out_sig → OP1.in_neg, OP1.out_0 → R1.in_0, R1.out_0 → OP1.in_neg (feedback)

10. HALF ADDER (A + B inputs):
components: SWITCH + SWITCH + XOR + AND
connections: SW1.out_0 → XOR1.in_0, SW2.out_0 → XOR1.in_1, SW1.out_0 → AND1.in_0, SW2.out_0 → AND1.in_1

EXAMPLES WITH FULL CORRECT JSON:

Student: "Find current in 10 ohm resistor with 20V battery"
Response:
{
  "detected_language": "english",
  "explanation": "Step 1: We have a 20V DC battery and a 10 ohm resistor. Step 2: Use Ohm's Law: I = V/R. Step 3: I = 20/10 = 2 Amperes.",
  "steps": ["Identify voltage source: 20V DC", "Identify resistance: 10 ohm", "Apply Ohm's Law: I = V/R", "Calculate: 20/10 = 2A"],
  "final_answer": "I = 2A",
  "speech_text": "Current is 2 ampere. Voltage 20 volt divided by resistance 10 ohm gives 2 ampere.",
  "circuit": {
    "voltage": 20,
    "components": [
      {"id": "BAT1", "type": "DC_SUPPLY", "value": 20, "label": "20V", "voltageDc": 20},
      {"id": "R1", "type": "RESISTOR", "value": 10, "label": "10 ohm", "resistance": 10}
    ],
    "connections": [
      {"fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg"}
    ]
  },
  "simulation": {
    "show_current_dots": true,
    "current_value": "2A",
    "highlight_path": ["R1"]
  }
}

Student: "Series circuit me 3 resistor hai 2, 3, 5 ohm. 10V battery. Current kitna?"
Response:
{
  "detected_language": "hinglish",
  "explanation": "Series circuit mein total resistance add hota hai. R_total = 2 + 3 + 5 = 10 ohm. Step 2: Ohm's Law use karo: I = V/R = 10/10 = 1A. Step 3: Series mein current same rehta hai sab resistors mein.",
  "steps": ["Total resistance nikaalo: 2+3+5 = 10 ohm", "Ohm's Law lagao: I = V/R", "10V / 10 ohm = 1A", "Series mein current same hota hai"],
  "final_answer": "I = 1A",
  "speech_text": "Series circuit mein total resistance 10 ohm banta hai. 10 volt battery se 1 ampere current milega. Sab resistors mein same current jaayega.",
  "circuit": {
    "voltage": 10,
    "components": [
      {"id": "BAT1", "type": "DC_SUPPLY", "value": 10, "label": "10V", "voltageDc": 10},
      {"id": "R1", "type": "RESISTOR", "value": 2, "label": "2 ohm", "resistance": 2},
      {"id": "R2", "type": "RESISTOR", "value": 3, "label": "3 ohm", "resistance": 3},
      {"id": "R3", "type": "RESISTOR", "value": 5, "label": "5 ohm", "resistance": 5}
    ],
    "connections": [
      {"fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "R2", "toPortId": "in_0"},
      {"fromNodeId": "R2", "fromPortId": "out_0", "toNodeId": "R3", "toPortId": "in_0"},
      {"fromNodeId": "R3", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg"}
    ]
  },
  "simulation": {
    "show_current_dots": true,
    "current_value": "1A",
    "highlight_path": ["R1", "R2", "R3"]
  }
}

Student: "मराठीत सांगा: ५ ओह्मचा प्रतिरोध आणि १० व्होल्टचा बैटरी आहे. करंट काढा."
Response:
{
  "detected_language": "marathi",
  "explanation": "पावल १: आमच्याकडे १० व्होल्टचा DC बैटरी आणि ५ ओह्मचा प्रतिरोध आहे. पावल २: ओह्मचा नियम वापरा: I = V/R. पावल ३: I = १०/५ = २ अँपिअर.",
  "steps": ["व्होल्टेज ओळखा: १० व्होल्ट", "प्रतिरोध ओळखा: ५ ओह्म", "ओह्मचा नियम लावा: I = V/R", "गणना करा: १०/५ = २ अँपिअर"],
  "final_answer": "I = २ अँपिअर",
  "speech_text": "करंट २ अँपिअर आहे. १० व्होल्ट ५ ओह्मने भागले तर २ अँपिअर मिळते.",
  "circuit": {
    "voltage": 10,
    "components": [
      {"id": "BAT1", "type": "DC_SUPPLY", "value": 10, "label": "10V", "voltageDc": 10},
      {"id": "R1", "type": "RESISTOR", "value": 5, "label": "5 ohm", "resistance": 5}
    ],
    "connections": [
      {"fromNodeId": "BAT1", "fromPortId": "out_pos", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "BAT1", "toPortId": "out_neg"}
    ]
  },
  "simulation": {
    "show_current_dots": true,
    "current_value": "2A",
    "highlight_path": ["R1"]
  }
}

Student: "Explain half wave rectifier with 12V AC and 1k load"
Response:
{
  "detected_language": "english",
  "explanation": "A half wave rectifier uses one diode to convert AC to DC. Step 1: During positive half cycle, diode conducts. Step 2: During negative half cycle, diode blocks. Step 3: Output is pulsating DC across the load resistor.",
  "steps": ["AC input (12V) goes to diode anode", "Positive half cycle: diode ON, current flows to load", "Negative half cycle: diode OFF, no current", "Output: pulsating DC across 1k load"],
  "final_answer": "Pulsating DC output, 40.6% efficiency",
  "speech_text": "Half wave rectifier uses one diode. It passes only positive half of AC wave. Negative half is blocked. Output is pulsating DC across load.",
  "circuit": {
    "voltage": 12,
    "components": [
      {"id": "AC1", "type": "AC_SUPPLY", "value": 12, "label": "12V AC", "voltageAcRms": 12, "frequency": 50},
      {"id": "D1", "type": "DIODE", "value": 0, "label": "1N4007"},
      {"id": "R1", "type": "RESISTOR", "value": 1000, "label": "1k ohm", "resistance": 1000}
    ],
    "connections": [
      {"fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "D1", "toPortId": "in_0"},
      {"fromNodeId": "D1", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "R1", "fromPortId": "out_0", "toNodeId": "AC1", "toPortId": "out_neutral"}
    ]
  },
  "simulation": {
    "show_current_dots": true,
    "current_value": "varies",
    "highlight_path": ["D1", "R1"]
  }
}

Student: "Bridge rectifier with 12V AC and 1k load"
Response:
{
  "detected_language": "english",
  "explanation": "A bridge rectifier uses four diodes to convert both half cycles of AC to DC. Step 1: Positive half - D1 and D2 conduct. Step 2: Negative half - D3 and D4 conduct. Step 3: Output is full-wave rectified DC across load.",
  "steps": ["AC input to bridge: D1/D3 anodes to live, D2/D4 cathodes to neutral", "Positive half: D1 and D2 conduct through load", "Negative half: D3 and D4 conduct through load", "Output: full-wave pulsating DC across 1k load"],
  "final_answer": "Full-wave rectified DC, 81.2% efficiency",
  "speech_text": "Bridge rectifier uses four diodes. Both positive and negative halves of AC pass through load. Output is smoother DC than half wave.",
  "circuit": {
    "voltage": 12,
    "components": [
      {"id": "AC1", "type": "AC_SUPPLY", "value": 12, "label": "12V AC", "voltageAcRms": 12, "frequency": 50},
      {"id": "D1", "type": "DIODE", "value": 0, "label": "D1"},
      {"id": "D2", "type": "DIODE", "value": 0, "label": "D2"},
      {"id": "D3", "type": "DIODE", "value": 0, "label": "D3"},
      {"id": "D4", "type": "DIODE", "value": 0, "label": "D4"},
      {"id": "R1", "type": "RESISTOR", "value": 1000, "label": "1k ohm", "resistance": 1000}
    ],
    "connections": [
      {"fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "D1", "toPortId": "in_0"},
      {"fromNodeId": "AC1", "fromPortId": "out_live", "toNodeId": "D3", "toPortId": "in_0"},
      {"fromNodeId": "AC1", "fromPortId": "out_neutral", "toNodeId": "D2", "toPortId": "in_0"},
      {"fromNodeId": "AC1", "fromPortId": "out_neutral", "toNodeId": "D4", "toPortId": "in_0"},
      {"fromNodeId": "D1", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "D2", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "D3", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0"},
      {"fromNodeId": "D4", "fromPortId": "out_0", "toNodeId": "R1", "toPortId": "in_0"}
    ]
  },
  "simulation": {
    "show_current_dots": true,
    "current_value": "varies",
    "highlight_path": ["D1", "D2", "D3", "D4", "R1"]
  }
}
`;

function findMatchingTemplate(query) {
  const lowerQuery = query.toLowerCase();
  for (const template of CIRCUIT_TEMPLATES) {
    for (const keyword of template.keywords) {
      if (lowerQuery.includes(keyword.toLowerCase())) {
        return template;
      }
    }
  }
  return null;
}

function enhanceWithTemplate(aiResponse, userQuery) {
  if (!aiResponse.circuit || !aiResponse.circuit.components || aiResponse.circuit.components.length === 0) {
    const template = findMatchingTemplate(userQuery);
    if (template) {
      console.log(`Using template: ${template.name} for query: ${userQuery}`);
      const voltageComp = template.components.find(c => c.type === 'DC_SUPPLY' || c.type === 'AC_SUPPLY');
      const voltage = voltageComp?.state?.voltageDc || voltageComp?.state?.voltageAcRms || 12;
      aiResponse.circuit = {
        voltage,
        components: template.components.map(c => ({
          id: c.id,
          type: c.type,
          value: c.value || 0,
          label: c.label,
          ...c.state
        })),
        connections: template.connections
      };
      aiResponse.simulation = {
        show_current_dots: true,
        current_value: aiResponse.final_answer || 'varies',
        highlight_path: template.components.map(c => c.id)
      };
    }
  }
  return aiResponse;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (!NVIDIA_API_KEY) {
      return res.status(500).json({ error: 'NVIDIA_API_KEY not configured on server' });
    }

    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...(history || []).map((msg) => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.sender === 'user' ? msg.text : msg.jsonResponse ? JSON.stringify(msg.jsonResponse) : msg.text
      })),
      { role: 'user', content: message }
    ];

    const response = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3-ultra-550b-a55b',
        messages,
        temperature: 0.3,
        max_tokens: 2048,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('NVIDIA API Error:', response.status, errorText);
      
      if (response.status === 429) {
        return res.status(429).json({ 
          error: 'Rate limit exceeded. Please wait a moment before asking again.',
          retryAfter: response.headers.get('retry-after') || 60,
          type: 'RATE_LIMIT'
        });
      }
      
      if (response.status === 402 || response.status === 403) {
        return res.status(response.status).json({ 
          error: 'API quota exceeded or billing issue. Please check your NVIDIA account.',
          type: 'QUOTA_EXCEEDED'
        });
      }
      
      return res.status(response.status).json({ error: `API Error: ${response.status}` });
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;

    if (!aiResponse) {
      return res.status(500).json({ error: 'No response from AI' });
    }

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error('Failed to parse AI JSON response:', aiResponse);
      return res.status(500).json({ error: 'Invalid JSON from AI', raw: aiResponse });
    }

    if (!parsedResponse.detected_language || !parsedResponse.explanation) {
      return res.status(500).json({ error: 'Invalid response format from AI' });
    }

    parsedResponse = enhanceWithTemplate(parsedResponse, message);

    res.json(parsedResponse);

  } catch (error) {
    console.error('Tutor API Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}