export type SignalState = 0 | 1 | null;

export type NodeType =
  // Inputs & Power Supplies
  | 'SWITCH'
  | 'BUTTON'
  | 'CONST_HIGH'
  | 'CONST_LOW'
  | 'CLOCK'
  | 'SINE_GEN'
  | 'LDR_SENSOR'
  | 'DC_SUPPLY'
  | 'AC_SUPPLY'
  | 'FUNCTION_GEN'
  | 'PWM_GEN'
  | 'PULSE_GEN'
  | 'CURRENT_SOURCE'
  | 'POTENTIOMETER'
  | 'THERMISTOR_NTC'
  | 'PHOTODIODE'
  | 'PHOTOTRANSISTOR'
  | 'HALL_SENSOR'
  | 'PIEZO_SENSOR'
  // Logic Gates
  | 'BUFFER'
  | 'NOT'
  | 'AND'
  | 'OR'
  | 'NAND'
  | 'NOR'
  | 'XOR'
  | 'XNOR'
  // Discrete Electronics & Passives
  | 'RESISTOR'
  | 'CAPACITOR'
  | 'INDUCTOR'
  | 'DIODE'
  | 'ZENER_DIODE'
  | 'NPN_BJT'
  | 'PNP_BJT'
  | 'MOSFET_N'
  | 'MOSFET_P'
  | 'JFET_N'
  | 'JFET_P'
  | 'IGBT'
  | 'SCR'
  | 'TRIAC'
  | 'DIAC'
  | 'VARISTOR'
  | 'FUSE'
  | 'RELAY'
  | 'SOLID_STATE_RELAY'
  | 'TRANSFORMER'
  | 'POTENTIOMETER'
  | 'THERMISTOR'
  | 'CRYSTAL_OSCILLATOR'
  // Integrated Circuits & Digital Blocks
  | 'SR_LATCH'
  | 'D_FLIPFLOP'
  | 'JK_FLIPFLOP'
  | 'T_FLIPFLOP'
  // Comparators
  | 'COMPARATOR_1BIT'
  | 'COMPARATOR_2BIT'
  | 'COMPARATOR_4BIT'
  // Multiplexers
  | 'MUX_21'
  | 'MUX_41'
  | 'MUX_81'
  | 'MUX_161'
  // De-multiplexers
  | 'DEMUX_12'
  | 'DEMUX_14'
  | 'DEMUX_18'
  | 'DEMUX_116'
  // Shift Registers & Specialized Counters
  | 'SHIFT_REG_SISO'
  | 'SHIFT_REG_SIPO'
  | 'SHIFT_REG_PISO'
  | 'SHIFT_REG_PIPO'
  | 'UNIVERSAL_SHIFT_REG'
  | 'RING_COUNTER'
  | 'JOHNSON_COUNTER'
  // Arithmetic & Other ICs
  | 'HALF_ADDER'
  | 'FULL_ADDER'
  | 'OP_AMP'
  | 'TIMER_555'
  | 'TRI_STATE_BUFFER'
  | 'COUNTER_4BIT'
  | 'DECODER_24'
  | 'VOLTAGE_REGULATOR'
  // Power Amplifiers
  | 'AMP_CLASS_A'
  | 'AMP_CLASS_B'
  | 'AMP_CLASS_AB'
  | 'AMP_CLASS_C'
  | 'AMP_CLASS_D'
  // Power Electronics
  | 'H_BRIDGE'
  | 'MOTOR_DRIVER_L298N'
  | 'MOTOR_DRIVER_A4988'
  | 'BUCK_CONVERTER'
  | 'BOOST_CONVERTER'
  | 'BUCK_BOOST_CONVERTER'
  | 'INVERTER'
  | 'BMS'
  // Analog ICs
  | 'LM317'
  | 'LM337'
  | 'LM358'
  | 'LM324'
  | 'LM339'
  | 'LM393'
  | 'TL072'
  | 'TL431'
  | 'SG3525'
  | 'UC3842'
  | 'MAX232'
  | 'MCP3008'
  | 'MCP4921'
  | 'ADC0804'
  | 'DAC0808'
  // Communication
  | 'UART'
  | 'SPI'
  | 'I2C'
  | 'ESP8266'
  | 'ESP32'
  | 'HC05'
  | 'RF433_TX'
  | 'RF433_RX'
  // Sensors
  | 'LM35'
  | 'DS18B20'
  | 'DHT11'
  | 'DHT22'
  | 'BMP280'
  | 'MPU6050'
  | 'HC_SR04'
  | 'PIR_SENSOR'
  | 'MQ2'
  | 'BH1750'
  | 'TCS3200'
  | 'RC522'
  // Outputs & Instruments
  | 'LIGHT_BULB'
  | 'LED_PROBE'
  | 'RGB_LED'
  | 'LED_MATRIX_8X8'
  | 'SEVEN_SEGMENT_CA'
  | 'SEVEN_SEGMENT_CC'
  | 'LCD_16X2'
  | 'LCD_20X4'
  | 'OLED_128X64'
  | 'HEX_DISPLAY'
  | 'BUZZER'
  | 'PIEZO_BUZZER'
  | 'SPEAKER'
  | 'SERVO'
  | 'STEPPER_MOTOR'
  | 'DC_MOTOR'
  | 'RELAY_OUTPUT'
  | 'SOLENOID'
  | 'OSCILLOSCOPE_PROBE'
  | 'CRO_SCOPE'
  | 'DSO_SCOPE'
  // Protection
  | 'TVS_DIODE'
  | 'POLYFUSE'
  | 'CROWBAR'
  // Annotation
  | 'TEXT_NOTE';

export type Category = 'inputs' | 'gates' | 'discrete' | 'ics' | 'amplifiers' | 'outputs' | 'annotations' | 'power_electronics' | 'analog_ics' | 'communication' | 'sensors' | 'protection';

export interface Port {
  id: string;
  name: string;
  type: 'input' | 'output';
  value: SignalState;
  relativeX: number;
  relativeY: number;
}

export interface NodeState {
  value?: SignalState;
  internalState?: Record<string, any>;
  frequency?: number; // Hz for Clock / Sine Gen / Oscillators
  amplitude?: number; // V
  gain?: number; // Amplifier gain multiplier
  customColor?: string;
  numInputs?: number;
  text?: string;
  // Power Supply & Function Generator Specs
  voltageDc?: number; // 0 - 30V Variable DC
  voltageAcRms?: number; // 0 - 24V RMS Variable AC
  waveType?: 'sine' | 'square' | 'triangle' | 'sawtooth';
  offsetV?: number; // DC Offset Voltage
  // CRO & DSO Instrument Controls
  voltsPerDiv?: number;
  timePerDiv?: number;
  fftEnabled?: boolean;
  triggerLevel?: number;
  // Race condition & Flip-Flop configurations
  triggerMode?: 'level' | 'master_slave';
  isRacing?: boolean;
  propagationDelayNs?: number;
  // Electronic specs
  resistance?: number; // Ohms
  capacitance?: number; // uF
  inductance?: number; // mH
  vZener?: number; // V
  opAmpGain?: number;
  dutyCycle?: number; // %
  voltageV?: number; // V
  currentMa?: number; // mA
  powerMw?: number; // mW
  // New component specs
  currentA?: number; // A for current source
  pwmFrequency?: number; // Hz for PWM
  pwmDutyCycle?: number; // 0-100%
  pulseWidth?: number; // ms for pulse generator
  pulsePeriod?: number; // ms
  // Motor specs
  motorSpeed?: number; // RPM
  motorDirection?: 'cw' | 'ccw';
  stepAngle?: number; // degrees for stepper
  microstepping?: number;
  // Servo specs
  servoAngle?: number; // 0-180
  servoMinPulse?: number; // us
  servoMaxPulse?: number; // us
  // Sensor specs
  temperatureC?: number;
  humidityPercent?: number;
  pressurePa?: number;
  distanceCm?: number;
  lightLux?: number;
  gasPPM?: number;
  // Communication
  baudRate?: number;
  dataBits?: number;
  stopBits?: number;
  parity?: 'none' | 'even' | 'odd';
  // Power electronics
  inputVoltage?: number;
  outputVoltage?: number;
  maxCurrent?: number;
  efficiency?: number;
  switchingFreq?: number;
  // Protection
  clampVoltage?: number;
  tripCurrent?: number;
  holdCurrent?: number;
}

export interface CircuitNode {
  id: string;
  type: NodeType;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  inputs: Port[];
  outputs: Port[];
  state: NodeState;
}

export interface Wire {
  id: string;
  fromNodeId: string;
  fromPortId: string;
  toNodeId: string;
  toPortId: string;
  signal: SignalState;
}

export interface CircuitData {
  version: number;
  nodes: CircuitNode[];
  wires: Wire[];
}

export interface ComponentMeta {
  type: NodeType;
  label: string;
  category: Category;
  description: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultInputs: number;
  iconName: string;
}

