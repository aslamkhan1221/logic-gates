import React, { useState, useEffect } from 'react';
import type { CircuitNode, NodeType } from '../types/logic';
import {
  calculatePracticalMetrics,
  generatePracticalWaveformPoints,
  calculateMsbteObservationRow,
  calculateMsbtePractical2Row,
  calculateMsbtePractical3Row,
  calculateMsbtePractical4Row,
  generateSnubberWaveforms,
  AMPLIFIER_LAB_SPECS,
  type PracticalAmpParams,
  type PracticalAmpMetrics,
  type WaveformPoint,
  type MsbteObservationRow,
  type MsbtePractical2Row,
  type MsbtePractical3Row,
  type MsbtePractical4Row,
  type SnubberWaveformPoint,
} from '../engine/AmplifierEngine';
import {
  Activity,
  X,
  Play,
  Pause,
  BarChart2,
  FileText,
  Download,
  CheckCircle2,
  Cpu,
  HelpCircle,
  Zap,
  Sparkles,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Gauge,
  Sliders,
  RotateCcw,
} from 'lucide-react';

interface AmplifierLabModalProps {
  nodes: CircuitNode[];
  selectedNodeId: string | null;
  onClose: () => void;
}

export const AmplifierLabModal: React.FC<AmplifierLabModalProps> = ({ onClose }) => {
  // Subject & Practical Selection
  const [selectedSubject, setSelectedSubject] = useState<'analog' | 'power' | 'digital'>('power');
  const [selectedPracticalNo, setSelectedPracticalNo] = useState<1 | 2 | 3 | 4>(4);
  const [activeTab, setActiveTab] = useState<'circuit' | 'waveforms' | 'table' | 'manual' | 'questions'>('circuit');

  // Amplifier Lab Parameters
  const [selectedAmpType, setSelectedAmpType] = useState<NodeType>('AMP_CLASS_A');
  const [params, setParams] = useState<PracticalAmpParams>(AMPLIFIER_LAB_SPECS['AMP_CLASS_A'].defaultParams);

  // Practical 2 Interactive Workbench Options for Students
  const [p2Mode, setP2Mode] = useState<'classB' | 'classAB'>('classB'); // Class B (crossover notch) vs Class AB (diode compensated)
  const [p2Rin, setP2Rin] = useState<number>(680); // Measured input resistance Ri (ohms)
  const [p2Rout, setP2Rout] = useState<number>(100); // Measured output resistance Ro (ohms)
  const [p2VbeCutoff, setP2VbeCutoff] = useState<number>(0.7); // BJT Vbe knee voltage (V)
  const [p2DmmActive, setP2DmmActive] = useState<boolean>(false);
  const [p2QuizAnswers, setP2QuizAnswers] = useState<Record<number, boolean>>({});

  // Practical 3 Interactive Workbench Options (Class AB Diode Biased Power Amplifier)
  const [p3Rin, setP3Rin] = useState<number>(1000); // Measured input resistance Ri (ohms)
  const [p3Rout, setP3Rout] = useState<number>(100); // Measured output resistance Ro (ohms)
  const [p3DmmActive, setP3DmmActive] = useState<boolean>(false);
  const [p3QuizAnswers, setP3QuizAnswers] = useState<Record<number, boolean>>({});

  // Practical 4 Interactive Workbench Options (SCR RC Snubber Protection Practical)
  const [p4Vs, setP4Vs] = useState<number>(100); // Variable DC Power Supply Vs (V)
  const [p4RSnubber, setP4RSnubber] = useState<number>(22); // Snubber Resistor R (Ohms)
  const [p4CSnubber, setP4CSnubber] = useState<number>(0.47); // Snubber Capacitor C (uF)
  const [p4RLoad, setP4RLoad] = useState<number>(50); // Load Resistance RL (Ohms)
  const [p4SwitchClosed, setP4SwitchClosed] = useState<boolean>(true); // Switch S state
  const [p4ScrTriggered, setP4ScrTriggered] = useState<boolean>(true); // SCR Gate Trigger State
  const [p4ActiveProbe, setP4ActiveProbe] = useState<'all' | 'Vs' | 'Switch' | 'Resistor' | 'Capacitor' | 'SCR' | 'Load' | 'DischargeLoop'>('all');
  const [p4DmmActive, setP4DmmActive] = useState<boolean>(true);
  const [p4QuizAnswers, setP4QuizAnswers] = useState<Record<number, boolean>>({});

  // Full Screen State for Laboratory Viewing
  const [isFullScreen, setIsFullScreen] = useState<boolean>(true);

  // Practical 2 Slow Motion & Frequency Controls for Current Flow
  const [p2AnimSpeed, setP2AnimSpeed] = useState<number>(0.2); // 0.05=0.1Hz (Ultra Slow), 0.2=0.5Hz (Slow), 0.5=1Hz (Standard), 2.0=10Hz (Fast)
  const [p2IsPaused, setP2IsPaused] = useState<boolean>(false);
  const [hoveredCompId, setHoveredCompId] = useState<string | null>(null);

  // Live Sweep Animation & Current Flow Controls
  const [isLiveAnim, setIsLiveAnim] = useState<boolean>(true);
  const [animOffset, setAnimOffset] = useState<number>(0);

  // Interactive Current Flow Visualization Controls
  const [showCurrentFlow, setShowCurrentFlow] = useState<boolean>(true);

  // MSBTE Practical 1 Observation Table Rows
  const [observationRows, setObservationRows] = useState<MsbteObservationRow[]>([
    calculateMsbteObservationRow(1, 0.2, 12, 220, 4.0, 100),
    calculateMsbteObservationRow(2, 0.4, 12, 220, 4.0, 100),
    calculateMsbteObservationRow(3, 0.6, 12, 220, 4.0, 100),
    calculateMsbteObservationRow(4, 0.8, 12, 220, 4.0, 100),
    calculateMsbteObservationRow(5, 1.0, 12, 220, 4.0, 100),
  ]);

  // MSBTE Practical 2 Observation Table Rows (Table 2.1)
  const [p2ObsRows, setP2ObsRows] = useState<MsbtePractical2Row[]>([
    calculateMsbtePractical2Row(1, 1.0, 680, 100, 5.0, 2.0, 0.7, false),
    calculateMsbtePractical2Row(2, 2.0, 680, 100, 5.0, 2.0, 0.7, false),
    calculateMsbtePractical2Row(3, 3.0, 680, 100, 5.0, 2.0, 0.7, false),
    calculateMsbtePractical2Row(4, 4.0, 680, 100, 5.0, 2.0, 0.7, false),
  ]);

  // MSBTE Practical 3 Observation Table Rows (Table 3.1)
  const [p3ObsRows, setP3ObsRows] = useState<MsbtePractical3Row[]>([
    calculateMsbtePractical3Row(1, 2.0, 1000, 100, 12.0, 2.0),
    calculateMsbtePractical3Row(2, 4.0, 1000, 100, 12.0, 2.0),
    calculateMsbtePractical3Row(3, 6.0, 1000, 100, 12.0, 2.0),
    calculateMsbtePractical3Row(4, 8.0, 1000, 100, 12.0, 2.0),
    calculateMsbtePractical3Row(5, 10.0, 1000, 100, 12.0, 2.0),
  ]);

  // MSBTE Practical 4 Observation Table Rows (Table 4.1: Snubber Circuit)
  const [p4ObsRows, setP4ObsRows] = useState<MsbtePractical4Row[]>([
    calculateMsbtePractical4Row(1, 25, 22, 0.47, 50, true, true),
    calculateMsbtePractical4Row(2, 50, 22, 0.47, 50, true, true),
    calculateMsbtePractical4Row(3, 100, 22, 0.47, 50, true, true),
    calculateMsbtePractical4Row(4, 150, 22, 0.47, 50, true, true),
    calculateMsbtePractical4Row(5, 200, 22, 0.47, 50, true, true),
    calculateMsbtePractical4Row(6, 230, 22, 0.47, 50, true, true),
  ]);

  // Practical Switcher Handler
  const handleSwitchPractical = (num: 1 | 2 | 3 | 4) => {
    setSelectedPracticalNo(num);
    if (num === 4) {
      setSelectedSubject('power');
    } else if (num === 3) {
      setSelectedSubject('analog');
      setSelectedAmpType('AMP_CLASS_AB');
      setParams({
        type: 'AMP_CLASS_AB',
        vcc: 12.0,
        vBias: 0.7,
        rLoad: 100,
        vinPeak: 4.0,
        freqHz: 1000,
        gain: 2.0,
        beta: 100,
      });
    } else if (num === 2) {
      setSelectedSubject('analog');
      setSelectedAmpType('AMP_CLASS_B');
      setParams({
        type: 'AMP_CLASS_B',
        vcc: 5.0,
        vBias: 0.0,
        rLoad: 100,
        vinPeak: 2.0,
        freqHz: 1000,
        gain: 2.0,
        beta: 100,
      });
    } else {
      setSelectedSubject('analog');
      setSelectedAmpType('AMP_CLASS_A');
      setParams({ ...AMPLIFIER_LAB_SPECS['AMP_CLASS_A'].defaultParams });
    }
  };

  // Sync default params when switching class manually
  const handleSelectAmpClass = (type: NodeType) => {

    setSelectedAmpType(type);
    const spec = AMPLIFIER_LAB_SPECS[type];
    if (spec) {
      setParams({ ...spec.defaultParams });
    }
  };

  useEffect(() => {
    if (!isLiveAnim || (selectedPracticalNo === 2 && p2IsPaused)) return;
    const step = selectedPracticalNo === 2 ? Math.max(1, Math.round(15 * p2AnimSpeed)) : 15;
    const timer = setInterval(() => {
      setAnimOffset((prev) => (prev + step) % 1000);
    }, 40);
    return () => clearInterval(timer);
  }, [isLiveAnim, p2IsPaused, p2AnimSpeed, selectedPracticalNo]);

  // Recalculate observation tables whenever parameters change
  useEffect(() => {
    setObservationRows((prev) =>
      prev.map((row) =>
        calculateMsbteObservationRow(row.srNo, row.vIn, params.vcc, params.rLoad, params.gain, params.beta || 100)
      )
    );
  }, [params.vcc, params.rLoad, params.gain, params.beta]);

  useEffect(() => {
    setP2ObsRows((prev) =>
      prev.map((row) =>
        calculateMsbtePractical2Row(row.srNo, row.vIn, p2Rin, p2Rout, params.vcc, params.gain, p2VbeCutoff, p2Mode === 'classAB')
      )
    );
  }, [p2Rin, p2Rout, params.vcc, params.gain, p2VbeCutoff, p2Mode]);

  useEffect(() => {
    setP3ObsRows((prev) =>
      prev.map((row) =>
        calculateMsbtePractical3Row(row.srNo, row.vIn, p3Rin, p3Rout, params.vcc, params.gain)
      )
    );
  }, [p3Rin, p3Rout, params.vcc, params.gain]);

  useEffect(() => {
    setP4ObsRows((prev) =>
      prev.map((row) =>
        calculateMsbtePractical4Row(row.srNo, row.vs, p4RSnubber, p4CSnubber, p4RLoad, true, true)
      )
    );
  }, [p4RSnubber, p4CSnubber, p4RLoad]);

  const currentSpec = AMPLIFIER_LAB_SPECS[selectedAmpType] || AMPLIFIER_LAB_SPECS['AMP_CLASS_A'];
  const metrics: PracticalAmpMetrics = calculatePracticalMetrics(params);
  const wavePoints: WaveformPoint[] = generatePracticalWaveformPoints(
    {
      ...params,
      vBiasCutoff: p2VbeCutoff,
    },
    180,
    animOffset
  );

  // Dynamic Real-Time Circuit Branch Current Calculations for Practical 1
  const vBaseBias = params.vcc * (33 / (47 + 33));
  const vEmitter = Math.max(0, vBaseBias - 0.7);
  const iEmitterMa = Number((vEmitter / 0.56).toFixed(2));
  const betaVal = params.beta || 100;
  const iCollectorMa = Number((iEmitterMa * (betaVal / (betaVal + 1))).toFixed(2));
  const iBaseUa = Number(((iCollectorMa * 1000) / betaVal).toFixed(1));

  // Active current observation point for Practical 1
  const currentObsRow = calculateMsbteObservationRow(
    observationRows.length + 1,
    params.vinPeak,
    params.vcc,
    params.rLoad,
    params.gain,
    params.beta || 100
  );

  // Active observation row for Practical 2
  const currentP2ObsRow = calculateMsbtePractical2Row(
    p2ObsRows.length + 1,
    params.vinPeak,
    p2Rin,
    p2Rout,
    params.vcc,
    params.gain,
    p2VbeCutoff,
    p2Mode === 'classAB'
  );

  // Active observation row for Practical 3
  const currentP3ObsRow = calculateMsbtePractical3Row(
    p3ObsRows.length + 1,
    params.vinPeak,
    p3Rin,
    p3Rout,
    params.vcc,
    params.gain
  );

  // Active observation row for Practical 4 (Snubber Protection)
  const currentP4ObsRow = calculateMsbtePractical4Row(
    p4ObsRows.length + 1,
    p4Vs,
    p4RSnubber,
    p4CSnubber,
    p4RLoad,
    p4SwitchClosed,
    p4ScrTriggered
  );

  const p4WavePoints: SnubberWaveformPoint[] = generateSnubberWaveforms(
    p4Vs,
    p4RSnubber,
    p4CSnubber,
    p4RLoad,
    p4ScrTriggered && p4SwitchClosed,
    180,
    animOffset
  );

  // SVG Canvas dimensions
  const svgW = 560;
  const svgH = 220;
  const pad = 30;

  // Build SVG path strings with dynamic vertical amplitude scaling
  const buildTimeDomainPath = (key: 'vIn' | 'vOut') => {
    const periodMs = 1000 / params.freqHz;
    const maxVal = key === 'vIn' ? Math.max(1.5, params.vinPeak * 1.1) : Math.max(2.0, metrics.vOutPeak * 1.15);
    return wavePoints
      .map((p, idx) => {
        const val = p[key] ?? 0;
        const x = pad + ((p.time % (2 * periodMs)) / (2 * periodMs)) * (svgW - 2 * pad);
        const y = svgH / 2 - (val / maxVal) * (svgH / 2 - pad - 10);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  // Add observation row functions
  const handleAddObservation = () => {
    setObservationRows((prev) => [
      ...prev,
      calculateMsbteObservationRow(
        prev.length + 1,
        params.vinPeak,
        params.vcc,
        params.rLoad,
        params.gain,
        params.beta || 100
      ),
    ]);
  };

  const handleAddP2Observation = () => {
    setP2ObsRows((prev) => [
      ...prev,
      calculateMsbtePractical2Row(
        prev.length + 1,
        params.vinPeak,
        p2Rin,
        p2Rout,
        params.vcc,
        params.gain,
        p2VbeCutoff,
        p2Mode === 'classAB'
      ),
    ]);
  };

  const handleAddP3Observation = () => {
    setP3ObsRows((prev) => [
      ...prev,
      calculateMsbtePractical3Row(
        prev.length + 1,
        params.vinPeak,
        p3Rin,
        p3Rout,
        params.vcc,
        params.gain
      ),
    ]);
  };

  const handleAddP4Observation = () => {
    setP4ObsRows((prev) => [
      ...prev,
      calculateMsbtePractical4Row(
        prev.length + 1,
        p4Vs,
        p4RSnubber,
        p4CSnubber,
        p4RLoad,
        p4SwitchClosed,
        p4ScrTriggered
      ),
    ]);
  };

  // Export Practical Report (.txt)
  const handleExportLabReport = () => {
    if (selectedPracticalNo === 4) {
      const reportText = `========================================================================
MAHARASHTRA STATE BOARD OF TECHNICAL EDUCATION (MSBTE 'K' SCHEME)
PRACTICAL LABORATORY REPORT: ADVANCED POWER ELECTRONICS (ATE / 313328)
========================================================================
Date: ${new Date().toLocaleString()}
Experiment No. 4: Design and observe the performance of RC Snubber Circuit for SCR protection against high dv/dt and turn-on di/dt stresses

I. PRACTICAL SPECIFICATIONS & CIRCUIT PARAMETERS:
   - Practical Title: SCR RC Snubber Protection & Turn-On Discharge Loop Analysis
   - Variable DC Supply Voltage (Vs): ${p4Vs} V
   - Series Main Power Switch (S): ${p4SwitchClosed ? 'CLOSED (Conducting)' : 'OPEN (Isolated)'}
   - Snubber Resistor (R): ${p4RSnubber} Ω (Non-inductive power metal oxide)
   - Snubber Capacitor (C): ${p4CSnubber} µF (High pulse polypropylene metallized film)
   - Load Resistance (RL): ${p4RLoad} Ω
   - Thyristor (SCR): T1 (BT151 / TYN612 Standard Phase Control SCR)
   - SCR Conduction State: ${p4ScrTriggered ? 'TRIGGERED (Forward Conduction - 1.2V Forward Drop)' : 'BLOCKING (Forward Voltage Holdoff)'}

II. OBSERVATION TABLE NO. 4.1 RESULTS:
${p4ObsRows
  .map(
    (r) =>
      `   [Row ${r.srNo}] Supply Vs: ${r.vs}V | Snubber R: ${r.rSnubber}Ω | Snubber C: ${r.cSnubberUf}µF | Load RL: ${r.rLoad}Ω | Limited dv/dt: ${r.dvDtVoltsPerUs}V/µs | Peak Discharge Current: ${r.iDischargePeakA}A | SCR VAK: ${r.vAk}V | Load VL: ${r.vLoad}V | Load IL: ${r.iLoadA}A | Stored Energy: ${r.energyStoredMilliJoules}mJ`
  )
  .join('\n')}

III. RESULT & COMPONENT OUTPUT VALUES SUMMARY:
   - Variable Power Supply (Vs): ${p4Vs} V (Supply Current = ${currentP4ObsRow.iSupplyA} A, Pin = ${(p4Vs * currentP4ObsRow.iSupplyA).toFixed(2)} W)
   - Series Switch (S): Drop = ${p4SwitchClosed ? '0.00 V' : `${p4Vs} V`}, Current = ${currentP4ObsRow.iSupplyA} A
   - Snubber Resistor (R): Peak Discharge Current = ${currentP4ObsRow.iDischargePeakA} A, Peak VR = ${p4Vs} V
   - Snubber Capacitor (C): Voltage VC = ${currentP4ObsRow.vCapacitor} V, Stored Energy = ${currentP4ObsRow.energyStoredMilliJoules} mJ, Max dv/dt Limit = ${currentP4ObsRow.dvDtVoltsPerUs} V/µs
   - Thyristor (SCR): Voltage VAK = ${currentP4ObsRow.vAk} V, Anode Current IA = ${(currentP4ObsRow.iLoadA + (p4ScrTriggered ? currentP4ObsRow.iDischargePeakA : 0)).toFixed(2)} A
   - Load (RL): Voltage Vload = ${currentP4ObsRow.vLoad} V, Current Iload = ${currentP4ObsRow.iLoadA} A, Power Pload = ${currentP4ObsRow.powerLoadWatts} W
   - Discharge Loop Time Constant: τ = R × C = ${(p4RSnubber * p4CSnubber).toFixed(2)} µs

IV. PRACTICAL RELATED QUESTIONS & ANSWERS (MSBTE CURRICULUM):
   Q1: Why is an RC Snubber Circuit connected across an SCR?
   Ans: The RC snubber circuit provides critical dual protection:
        1. When supply voltage is suddenly applied (switch closes), the uncharged capacitor C acts as a momentary short, absorbing high-frequency voltage spikes and limiting the rate of rise of forward voltage (dv/dt) to prevent false dv/dt triggering.
        2. When the SCR is triggered ON, capacitor C discharges its stored energy through resistor R into the SCR. The series resistor R limits the peak discharge current (I_discharge = Vs / R) and dampens turn-on di/dt stress, preventing localized junction overheating.

   Q2: What causes false dv/dt turn-on in a Thyristor?
   Ans: An SCR possesses internal junction capacitance (Cj2) across its reverse-biased J2 junction. A rapid rate of rise of forward voltage (dv/dt) causes a capacitive charging current ic = Cj2 * (dv/dt) to flow through the gate region. If this current exceeds the gate trigger current Igt, the SCR turns ON without any external gate signal (false triggering). The snubber capacitor slows down dv/dt below the critical rating.

   Q3: What is the significance of the "Discharge Current" loop shown in the circuit?
   Ans: Before turn-on, capacitor C is charged to the supply voltage Vs. When the SCR turns ON, this stored charge discharges in a local closed loop consisting of C -> R -> SCR Anode -> SCR Cathode. Without resistor R, the discharge resistance would be near zero, generating an immense current surge (high di/dt) that would destroy the SCR junction. Resistor R safely limits this discharge current.

========================================================================
Generated by EJ-SSPI Virtual Electronics Laboratory Simulator (MSBTE K-Scheme)
========================================================================`;

      const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MSBTE_Practical_4_SCR_Snubber_Circuit_Report_${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    if (selectedPracticalNo === 3) {
      const reportText = `========================================================================
MAHARASHTRA STATE BOARD OF TECHNICAL EDUCATION (MSBTE 'K' SCHEME)
PRACTICAL LABORATORY REPORT: ANALOG ELECTRONICS (313324)
========================================================================
Date: ${new Date().toLocaleString()}
Experiment No. 3: Test the performance of Class AB power amplifier

I. PRACTICAL SPECIFICATIONS & CIRCUIT PARAMETERS:
   - Amplifier Class: Class AB Power Amplifier (Diode Compensated Push-Pull)
   - DC Supply Voltage (VCC): ${params.vcc} V
   - Transistor Pair: Q1 = N3904 (NPN BJT), Q2 = N3906 (PNP BJT)
   - Diode Biasing: D1 = 1N4148, D2 = 1N4148 (2 x 0.7V = 1.4V Diode Offset)
   - Resistors: R1 = 1 kΩ, R4 = 1 kΩ, Load RL = ${p3Rout} Ω
   - Coupling Capacitors: C4 = 10 µF, C5 = 10 µF, C3 = 10 µF
   - Measured Input Resistance (Ri): ${p3Rin} Ω (Measured using DMM)
   - Measured Output Resistance (Ro): ${p3Rout} Ω (Measured using DMM)
   - Input Signal Voltage (Vi): ${params.vinPeak} V Peak
   - Signal Frequency: ${params.freqHz} Hz

II. OBSERVATION TABLE NO. 3.1 RESULTS:
${p3ObsRows
  .map(
    (r) =>
      `   [Row ${r.srNo}] Vi: ${r.vIn}V | Vo: ${r.vOut}V | Pi = Vi²/Ri: ${r.pIn}W | Po = Vo²/Ro: ${r.pOut}W | % Efficiency: ${r.efficiency}% | Q1 Ic: ${r.icQ1Ma}mA | Q2 Ic: ${r.icQ2Ma}mA`
  )
  .join('\n')}

III. RESULT & PERFORMANCE SUMMARY (SECTION XIV):
   - Input Resistance (Ri): ${p3Rin} Ω
   - Output Resistance (Ro): ${p3Rout} Ω
   - % Efficiency at Vi = 10V: ${p3ObsRows.find((r) => r.vIn === 10.0)?.efficiency || 50.0}%
   - Crossover Distortion Status: ELIMINATED (Diode D1-D2 Pre-Bias 1.4V)

IV. PRACTICAL RELATED QUESTIONS & ANSWERS (SECTION XVII):
   Q1: What is meant by Cross Over Distortion?
   Ans: Crossover distortion is a non-linear distortion occurring at zero-crossing in Class B push-pull amplifiers because silicon transistors require Vbe ≈ 0.7V cut-in voltage. In Class AB amplifiers, series diodes D1 and D2 maintain a 1.4V offset bias across the bases, ensuring both transistors remain slightly ON at zero signal, completely eliminating crossover distortion.

   Q2: State the applications of class AB Push Pull Amplifier.
   Ans: High-fidelity (Hi-Fi) audio power amplifiers, public address (PA) systems, RF transmitter output stages, op-amp complementary output stages, and motor drivers.

   Q3: State the difference between a voltage and a Power amplifier.
   Ans: Voltage amplifiers magnify signal voltage with small input signals, high load impedance, and low efficiency (<10%). Power amplifiers deliver maximum AC output power to low-impedance loads (4-16Ω) with large signal drive, power transistors with heat sinks, and high efficiency (60-70%).

========================================================================
Generated by EJ-SSPI Virtual Electronics Laboratory Simulator
========================================================================`;

      const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MSBTE_Practical_3_Class_AB_Amplifier_Report_${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    if (selectedPracticalNo === 2) {

      const reportText = `========================================================================
MAHARASHTRA STATE BOARD OF TECHNICAL EDUCATION (MSBTE 'K' SCHEME)
PRACTICAL LABORATORY REPORT: ANALOG ELECTRONICS (313324)
========================================================================
Date: ${new Date().toLocaleString()}
Experiment No. 2: Test the performance of Class B Push Pull Amplifier

I. PRACTICAL SPECIFICATIONS & CIRCUIT PARAMETERS:
   - Amplifier Configuration: Class B Push Pull Power Amplifier
   - Operating Mode: ${p2Mode === 'classB' ? 'Pure Class B (Unbiased - Crossover Distortion Present)' : 'Class AB (Diode Bias Compensated - Zero Crossover)'}
   - DC Supply Voltage (VCC): ${params.vcc} V
   - Transistor Complementary Pair: Q1 = 2N3904 (NPN BJT), Q2 = 2N3906 (PNP BJT)
   - Transistor Current Gain (β / hFE): ${params.beta || 100}
   - VBE Cutoff Knee Voltage: ${p2VbeCutoff} V
   - Measured Input Resistance (Ri): ${p2Rin} Ω (Measured using DMM)
   - Measured Output Resistance (Ro): ${p2Rout} Ω (Measured using DMM)
   - Input Signal Voltage (Vi): ${params.vinPeak} V Peak
   - Signal Frequency: ${params.freqHz} Hz

II. OBSERVATION TABLE NO. 2.1 RESULTS:
${p2ObsRows
  .map(
    (r) =>
      `   [Row ${r.srNo}] Vi: ${r.vIn}V | Vo: ${r.vOut}V | Pi = Vi²/Ri: ${r.pIn}W | Po = Vo²/Ro: ${r.pOut}W | % Efficiency: ${r.efficiency}% | Q1 Ic: ${r.icQ1Ma}mA | Q2 Ic: ${r.icQ2Ma}mA`
  )
  .join('\n')}

III. PRACTICAL MEASUREMENTS SUMMARY:
   - Input Resistance (Ri): ${p2Rin} Ω
   - Output Resistance (Ro): ${p2Rout} Ω
   - Max Collector Efficiency (η): ${p2ObsRows.find((r) => r.vIn === 2.0)?.efficiency || 1149.66}% (at Vi = 2.0V)
   - Crossover Distortion Deadband Width: ${p2Mode === 'classB' ? `${(p2VbeCutoff * 2).toFixed(2)} V` : '0.00 V (Eliminated)'}
   - Theoretical Maximum Efficiency: 78.5%

IV. PRACTICAL RELATED QUESTIONS & ANSWERS (SECTION XVII):
   Q1: What is meant by Cross Over Distortion?
   Ans: Crossover distortion occurs in Class B amplifiers during zero crossing transitions when one transistor turns off and the other turns on. Because silicon BJTs require VBE ≈ 0.7V to conduct, there is a deadband region between -0.7V and +0.7V where neither transistor conducts, causing a flat horizontal notch in the output waveform.

   Q2: State the applications of Class B Push Pull Amplifier.
   Ans: Audio power output stages, public address (PA) amplifiers, RF power amplifiers, motor speed control drivers, and servo system output stages.

   Q3: State the difference between a voltage and a Power Amplifier.
   Ans: Voltage amplifiers raise small signal voltage levels with high input impedance and low current output. Power amplifiers deliver maximum AC power to low impedance loads (speakers 4-16Ω) with high current output and high efficiency.

   Q4: State the difference between an amplifier and oscillator.
   Ans: An amplifier requires an external input signal and amplifies its amplitude without changing frequency. An oscillator is a self-sustaining circuit that produces repetitive AC output waveforms from a DC supply using positive feedback without any external AC input.

========================================================================
Generated by EJ-SSPI Virtual Electronics Laboratory Simulator
========================================================================`;

      const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MSBTE_Practical_2_Class_B_Push_Pull_Report_${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    // Practical 1 export
    const reportText = `========================================================================
MAHARASHTRA STATE BOARD OF TECHNICAL EDUCATION (MSBTE 'K' SCHEME)
PRACTICAL LABORATORY REPORT: ANALOG ELECTRONICS (313324)
========================================================================
Date: ${new Date().toLocaleString()}
Experiment No. 1: Test the performance of single stage Class A power amplifier

I. PRACTICAL SPECIFICATIONS & CIRCUIT PARAMETERS:
   - Amplifier Class: ${currentSpec.name}
   - DC Supply Voltage (VCC): ${metrics.vcc} V
   - Load Resistance (RL): ${metrics.rLoad} Ω
   - Transistor Model: SL100 / BC547 (NPN BJT)
   - Transistor Current Gain (β / hFE): ${params.beta || 100}
   - Input Signal Voltage (Vi): ${params.vinPeak} V Peak (${metrics.vInRms} V RMS)
   - Input Frequency: ${params.freqHz} Hz

II. OBSERVATION TABLE NO. 1.1 RESULTS:
${observationRows
  .map(
    (r) =>
      `   [Row ${r.srNo}] Vi: ${r.vIn}V | Vo: ${r.vOut}V | Pac: ${r.pAc}W | Pdc: ${r.pDc}W | % Eff: ${r.efficiency}% | Ib: ${r.iBaseUa}µA | Ic: ${r.iCollectorMa}mA | Vce: ${r.vCe}V`
  )
  .join('\n')}

III. PRACTICAL MEASUREMENTS SUMMARY:
   - Peak Output Voltage (Vo): ${metrics.vOutPeak} V
   - RMS Output Voltage (Vo,rms): ${metrics.vOutRms} V
   - Voltage Gain (Av): ${metrics.voltageGain} (${metrics.voltageGainDb} dB)
   - AC Output Power (Pac): ${(metrics.pOutMw / 1000).toFixed(4)} W
   - DC Supply Power (Pdc): ${(metrics.pDcMw / 1000).toFixed(4)} W
   - Collector Efficiency (η): ${metrics.efficiency} %
   - Q-Point Operating State: VCEQ = ${metrics.vCeq} V, ICQ = ${metrics.iCqMa} mA

IV. PRACTICAL RELATED QUESTIONS & ANSWERS:
   Q1: List the low power transistor and high-power transistor using a datasheet.
   Ans: Low power transistors: BC547, BC548, 2N2222, BC557 (PD < 1W, IC < 500mA, TO-92 package).
        High power transistors: 2N3055, TIP31C, BD139, SL100, BD115 (PD > 10W, IC > 1.5A, TO-3/TO-220 metal packages).

   Q2: List the ratings of low power transistors and high power transistors using a datasheet.
   Ans: BC547: VCEO=45V, IC=100mA, PD=500mW, hFE=110-800, TO-92 plastic.
        2N3055: VCEO=60V, IC=15A, PD=115W, hFE=20-70, TO-3 metal can with heatsink.

   Q3: Differentiate Class A, B, AB, C power amplifier.
   Ans: Class A (360° conduction, 25-50% efficiency, zero crossover distortion).
        Class B (180° conduction, 78.5% max efficiency, shows crossover distortion).
        Class AB (200-220° conduction, 60-70% efficiency, diodes eliminate crossover).
        Class C (<120° conduction pulses, 80-90% efficiency, tuned RF transmitter applications).

========================================================================
Generated by EJ-SSPI Virtual Electronics Laboratory Simulator
========================================================================`;

    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MSBTE_Practical_1_Report_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(10px)',
        zIndex: 9990,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isFullScreen ? 0 : '16px',
      }}
      onClick={onClose}
    >
      <div
        className="glass-panel"
        style={
          isFullScreen
            ? {
                width: '100vw',
                height: '100vh',
                maxWidth: '100vw',
                maxHeight: '100vh',
                borderRadius: 0,
                padding: '16px 24px',
                display: 'flex',
                flexDirection: 'column',
                background: '#020617',
                border: 'none',
                boxShadow: 'none',
              }
            : {
                width: '100%',
                maxWidth: '1120px',
                maxHeight: '94vh',
                borderRadius: '16px',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 24px 48px rgba(0,0,0,0.7)',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-panel)',
              }
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '10px',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '10px', background: selectedPracticalNo === 2 ? 'rgba(244, 63, 94, 0.15)' : 'rgba(56, 189, 248, 0.15)', color: selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-cyan)' }}>
              <Activity size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  MSBTE Laboratory Practical Workbench ('K' Scheme)
                </h2>
                <span
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: 'rgba(245, 158, 11, 0.2)',
                    color: '#f59e0b',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                  }}
                >
                  CO & CO-PO Aligned
                </span>
                {isFullScreen && (
                  <span
                    style={{
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '12px',
                      background: 'rgba(16, 185, 129, 0.2)',
                      color: '#10b981',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                    }}
                  >
                    🖥️ FULL SCREEN WORKBENCH
                  </span>
                )}
              </div>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {selectedPracticalNo === 4
                  ? 'Advanced Power Electronics (313328) • Practical No. 4: SCR RC Snubber Circuit Protection (dv/dt & di/dt Suppression & Discharge Loop)'
                  : selectedPracticalNo === 3
                  ? 'Analog Electronics (313324) • Practical No. 3: Test the performance of Class AB power amplifier'
                  : selectedPracticalNo === 2
                  ? 'Analog Electronics (313324) • Practical No. 2: Test the performance of Class B Push Pull Amplifier'
                  : 'Analog Electronics (313324) • Practical No. 1: Test performance of single stage Class A power amplifier'}
              </span>
            </div>
          </div>

          {/* Header Action Buttons (Full Screen Toggle & Close) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: isFullScreen ? 'rgba(56, 189, 248, 0.15)' : 'var(--bg-card)',
                color: isFullScreen ? '#38bdf8' : 'var(--text-secondary)',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
              title={isFullScreen ? 'Exit Full Screen Window Mode' : 'Expand to Full Screen Mode'}
            >
              {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span>{isFullScreen ? 'Exit Full Screen' : 'Full Screen'}</span>
            </button>

            <button
              onClick={onClose}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px', borderRadius: '6px' }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* 📌 Practical Switcher Bar (Practical 1 vs Practical 2 vs Practical 3 vs Practical 4) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => handleSwitchPractical(1)}
            style={{
              flex: 1,
              padding: '7px 10px',
              borderRadius: '10px',
              border: selectedPracticalNo === 1 ? '2px solid #38bdf8' : '1px solid var(--border-color)',
              background: selectedPracticalNo === 1 ? 'rgba(56, 189, 248, 0.18)' : 'var(--bg-card)',
              color: selectedPracticalNo === 1 ? '#38bdf8' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.76rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
            }}
          >
            <span>📌 Practical 1: Class A</span>
          </button>

          <button
            onClick={() => handleSwitchPractical(2)}
            style={{
              flex: 1,
              padding: '7px 10px',
              borderRadius: '10px',
              border: selectedPracticalNo === 2 ? '2px solid #f43f5e' : '1px solid var(--border-color)',
              background: selectedPracticalNo === 2 ? 'rgba(244, 63, 94, 0.18)' : 'var(--bg-card)',
              color: selectedPracticalNo === 2 ? '#f43f5e' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.76rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
            }}
          >
            <span>📌 Practical 2: Class B</span>
          </button>

          <button
            onClick={() => handleSwitchPractical(3)}
            style={{
              flex: 1,
              padding: '7px 10px',
              borderRadius: '10px',
              border: selectedPracticalNo === 3 ? '2px solid #10b981' : '1px solid var(--border-color)',
              background: selectedPracticalNo === 3 ? 'rgba(16, 185, 129, 0.18)' : 'var(--bg-card)',
              color: selectedPracticalNo === 3 ? '#10b981' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.76rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
            }}
          >
            <span>📌 Practical 3: Class AB</span>
          </button>

          <button
            onClick={() => handleSwitchPractical(4)}
            style={{
              flex: 1.3,
              padding: '7px 12px',
              borderRadius: '10px',
              border: selectedPracticalNo === 4 ? '2px solid #8b5cf6' : '1px solid rgba(139,92,246,0.4)',
              background: selectedPracticalNo === 4
                ? 'linear-gradient(135deg, rgba(139,92,246,0.3) 0%, rgba(236,72,153,0.2) 100%)'
                : 'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(236,72,153,0.05) 100%)',
              color: selectedPracticalNo === 4 ? '#c084fc' : '#a78bfa',
              fontWeight: 800,
              fontSize: '0.76rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: selectedPracticalNo === 4 ? '0 0 16px rgba(139,92,246,0.35)' : 'none',
            }}
          >
            <span style={{ padding: '2px 6px', background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', color: '#fff', borderRadius: '4px', fontSize: '0.62rem', fontWeight: 900 }}>
              ATE / PE ⭐
            </span>
            <span>🛡️ Practical 4: SCR Snubber Circuit</span>
          </button>
        </div>

        {/* ⚡ Student Workbench Options Bar for Practical No. 4 (SCR Snubber Circuit) */}
        {selectedPracticalNo === 4 && (
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(139,92,246,0.14) 0%, rgba(236,72,153,0.08) 100%)',
              border: '1px solid rgba(139,92,246,0.35)',
              borderRadius: '10px',
              padding: '10px 14px',
              marginBottom: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Zap size={16} color="#fff" />
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>VARIABLE DC POWER SUPPLY & SNUBBER EXPERIMENTAL CONTROLS</span>
                    <span style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(16,185,129,0.2)', color: '#10b981', borderRadius: '4px', border: '1px solid rgba(16,185,129,0.4)' }}>
                      LIVE DYNAMICS
                    </span>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
                    Adjust variable supply Vs, switch S, SCR gating, snubber components (R, C), and load RL to observe all component output values.
                  </div>
                </div>
              </div>

              {/* Quick Component Telemetry Inspector Toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setP4DmmActive(!p4DmmActive)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: p4DmmActive ? '1px solid #f59e0b' : '1px solid var(--border-color)',
                    background: p4DmmActive ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-panel)',
                    color: p4DmmActive ? '#f59e0b' : 'var(--text-secondary)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Gauge size={13} />
                  <span>{p4DmmActive ? '📟 DMM Probes ACTIVE' : '📟 Show DMM Probes'}</span>
                </button>

                <button
                  onClick={() => {
                    setP4Vs(100);
                    setP4RSnubber(22);
                    setP4CSnubber(0.47);
                    setP4RLoad(50);
                    setP4SwitchClosed(true);
                    setP4ScrTriggered(true);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 8px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-panel)',
                    color: 'var(--text-muted)',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                  title="Reset to MSBTE Standard Lab Defaults"
                >
                  <RotateCcw size={12} />
                  <span>Reset Defaults</span>
                </button>
              </div>
            </div>

            {/* Variable Power Supply & Circuit Parameter Quick Tuning Bar */}
            <div style={{ marginTop: '10px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
              {/* 1. Variable DC Power Supply Vs */}
              <div style={{ background: '#090d16', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(139,92,246,0.3)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#c084fc' }}>⚡ Variable Supply (Vs):</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min={0}
                      max={300}
                      value={p4Vs}
                      onChange={(e) => setP4Vs(Math.max(0, Math.min(300, Number(e.target.value))))}
                      style={{ width: '55px', background: '#000', border: '1px solid #6366f1', color: '#c084fc', fontWeight: 900, fontSize: '0.8rem', borderRadius: '4px', textAlign: 'center', padding: '1px 3px' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: '#c084fc', fontWeight: 800 }}>V</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={300}
                  step={1}
                  value={p4Vs}
                  onChange={(e) => setP4Vs(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#8b5cf6', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', gap: '3px', marginTop: '2px' }}>
                  {[24, 50, 100, 200, 230].map(val => (
                    <button
                      key={val}
                      onClick={() => setP4Vs(val)}
                      style={{
                        flex: 1,
                        padding: '2px 0',
                        fontSize: '0.62rem',
                        fontWeight: p4Vs === val ? 800 : 500,
                        borderRadius: '4px',
                        border: p4Vs === val ? '1px solid #8b5cf6' : '1px solid rgba(255,255,255,0.08)',
                        background: p4Vs === val ? '#8b5cf6' : 'transparent',
                        color: p4Vs === val ? '#fff' : '#94a3b8',
                        cursor: 'pointer',
                      }}
                    >
                      {val}V
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Series Switch S & SCR Trigger Control */}
              <div style={{ background: '#090d16', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.3)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#38bdf8' }}>🔘 Switch S & SCR Gate Control:</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() => setP4SwitchClosed(!p4SwitchClosed)}
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: p4SwitchClosed ? '1px solid #10b981' : '1px solid #ef4444',
                      background: p4SwitchClosed ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
                      color: p4SwitchClosed ? '#10b981' : '#ef4444',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>{p4SwitchClosed ? '⚡ Switch S: CLOSED' : '⏸️ Switch S: OPEN'}</span>
                  </button>

                  <button
                    onClick={() => setP4ScrTriggered(!p4ScrTriggered)}
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: p4ScrTriggered ? '1px solid #f59e0b' : '1px solid #64748b',
                      background: p4ScrTriggered ? 'rgba(245,158,11,0.2)' : 'rgba(100,116,139,0.2)',
                      color: p4ScrTriggered ? '#f59e0b' : '#94a3b8',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>{p4ScrTriggered ? '🔥 SCR: ON (1.2V)' : '🔒 SCR: BLOCKING'}</span>
                  </button>
                </div>
                <div style={{ fontSize: '0.64rem', color: '#64748b', textAlign: 'center' }}>
                  {p4ScrTriggered ? 'SCR conducting • Snubber capacitor discharging in loop' : 'SCR blocking • Snubber capacitor holding charge Vs'}
                </div>
              </div>

              {/* 3. Snubber Resistor R */}
              <div style={{ background: '#090d16', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(245,158,11,0.3)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f59e0b' }}>🛡️ Snubber Resistor (R):</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={p4RSnubber}
                      onChange={(e) => setP4RSnubber(Math.max(5, Math.min(200, Number(e.target.value))))}
                      style={{ width: '48px', background: '#000', border: '1px solid #f59e0b', color: '#f59e0b', fontWeight: 900, fontSize: '0.8rem', borderRadius: '4px', textAlign: 'center', padding: '1px 3px' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: '#f59e0b', fontWeight: 800 }}>Ω</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={5}
                  max={200}
                  step={1}
                  value={p4RSnubber}
                  onChange={(e) => setP4RSnubber(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#f59e0b', cursor: 'pointer' }}
                />
                <div style={{ fontSize: '0.64rem', color: '#f59e0b' }}>
                  Peak Discharge: <strong>{(p4Vs / Math.max(1, p4RSnubber)).toFixed(2)} A</strong> (limits di/dt)
                </div>
              </div>

              {/* 4. Snubber Capacitor C */}
              <div style={{ background: '#090d16', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.3)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#38bdf8' }}>🔋 Snubber Capacitor (C):</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min={0.01}
                      max={5.0}
                      step={0.01}
                      value={p4CSnubber}
                      onChange={(e) => setP4CSnubber(Math.max(0.01, Math.min(5.0, Number(e.target.value))))}
                      style={{ width: '54px', background: '#000', border: '1px solid #38bdf8', color: '#38bdf8', fontWeight: 900, fontSize: '0.8rem', borderRadius: '4px', textAlign: 'center', padding: '1px 3px' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 800 }}>µF</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={5.0}
                  step={0.01}
                  value={p4CSnubber}
                  onChange={(e) => setP4CSnubber(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#38bdf8', cursor: 'pointer' }}
                />
                <div style={{ fontSize: '0.64rem', color: '#38bdf8' }}>
                  Max dv/dt: <strong>{currentP4ObsRow.dvDtVoltsPerUs} V/µs</strong> • E = <strong>{currentP4ObsRow.energyStoredMilliJoules} mJ</strong>
                </div>
              </div>

              {/* 5. Load Resistance RL */}
              <div style={{ background: '#090d16', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(16,185,129,0.3)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#10b981' }}>📦 Load Resistance (RL):</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min={10}
                      max={500}
                      value={p4RLoad}
                      onChange={(e) => setP4RLoad(Math.max(10, Math.min(500, Number(e.target.value))))}
                      style={{ width: '50px', background: '#000', border: '1px solid #10b981', color: '#10b981', fontWeight: 900, fontSize: '0.8rem', borderRadius: '4px', textAlign: 'center', padding: '1px 3px' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 800 }}>Ω</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={10}
                  max={500}
                  step={5}
                  value={p4RLoad}
                  onChange={(e) => setP4RLoad(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#10b981', cursor: 'pointer' }}
                />
                <div style={{ fontSize: '0.64rem', color: '#10b981' }}>
                  Load Current IL: <strong>{currentP4ObsRow.iLoadA} A</strong> • PL: <strong>{currentP4ObsRow.powerLoadWatts} W</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ⚡ Student Workbench Options Bar for Practical No. 2 */}
        {selectedPracticalNo === 2 && (
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(244,63,94,0.12) 0%, rgba(245,158,11,0.08) 100%)',
              border: '1px solid rgba(244,63,94,0.3)',
              borderRadius: '10px',
              padding: '9px 12px',
              marginBottom: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={15} color="#f43f5e" />
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#f43f5e' }}>
                  Practical 2 Options:
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {/* Class B vs Class AB Mode Toggle */}
                <div style={{ display: 'flex', background: 'var(--bg-panel)', padding: '2px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <button
                    onClick={() => setP2Mode('classB')}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '6px',
                      border: 'none',
                      background: p2Mode === 'classB' ? '#f43f5e' : 'transparent',
                      color: p2Mode === 'classB' ? '#fff' : 'var(--text-muted)',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ⚡ Pure Class B (Shows Crossover Notch)
                  </button>
                  <button
                    onClick={() => setP2Mode('classAB')}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '6px',
                      border: 'none',
                      background: p2Mode === 'classAB' ? '#10b981' : 'transparent',
                      color: p2Mode === 'classAB' ? '#fff' : 'var(--text-muted)',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    🛡️ Class AB (Diode Bias Compensated)
                  </button>
                </div>

                {/* Multimeter Probes Tool Button */}
                <button
                  onClick={() => setP2DmmActive(!p2DmmActive)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 9px',
                    borderRadius: '8px',
                    border: p2DmmActive ? '1px solid #f59e0b' : '1px solid var(--border-color)',
                    background: p2DmmActive ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-panel)',
                    color: p2DmmActive ? '#f59e0b' : 'var(--text-secondary)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <span>📟 DMM Probes {p2DmmActive ? 'ON ⚡' : '(Ri & Ro Meter)'}</span>
                </button>

                {/* Vbe Cutoff Knee Voltage Slider */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', background: 'var(--bg-panel)', padding: '3px 8px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>VBE Knee:</span>
                  <input
                    type="range"
                    min="0.4"
                    max="0.9"
                    step="0.05"
                    value={p2VbeCutoff}
                    onChange={(e) => setP2VbeCutoff(parseFloat(e.target.value))}
                    style={{ width: '55px', accentColor: '#f43f5e' }}
                  />
                  <span style={{ fontWeight: 800, color: '#f43f5e' }}>{p2VbeCutoff}V</span>
                </div>
              </div>
            </div>

            {/* DMM Multimeter Meter Panel */}
            {p2DmmActive && (
              <div style={{ marginTop: '8px', background: '#090d16', border: '1px dashed #f59e0b', borderRadius: '8px', padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.1rem' }}>📟</span>
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#f59e0b' }}>
                      Digital Multimeter (DMM) Impedance & Resistance Probe Tool
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      Connected across Class B Push-Pull input terminals (Ri) and output load terminals (Ro)
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ background: '#000', padding: '3px 8px', borderRadius: '6px', border: '1px solid #334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Ri (Input):</span>
                    <input
                      type="number"
                      value={p2Rin}
                      onChange={(e) => setP2Rin(Math.max(10, Number(e.target.value)))}
                      style={{ width: '50px', background: 'transparent', border: 'none', color: '#38bdf8', fontWeight: 800, fontSize: '0.8rem' }}
                    />
                    <span style={{ fontSize: '0.7rem', color: '#38bdf8' }}>Ω</span>
                  </div>

                  <div style={{ background: '#000', padding: '3px 8px', borderRadius: '6px', border: '1px solid #334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Ro (Output):</span>
                    <input
                      type="number"
                      value={p2Rout}
                      onChange={(e) => setP2Rout(Math.max(10, Number(e.target.value)))}
                      style={{ width: '50px', background: 'transparent', border: 'none', color: '#4ade80', fontWeight: 800, fontSize: '0.8rem' }}
                    />
                    <span style={{ fontSize: '0.7rem', color: '#4ade80' }}>Ω</span>
                  </div>

                  <button
                    onClick={() => {
                      setP2ObsRows((prev) =>
                        prev.map((r) => calculateMsbtePractical2Row(r.srNo, r.vIn, p2Rin, p2Rout, params.vcc, params.gain, p2VbeCutoff, p2Mode === 'classAB'))
                      );
                    }}
                    style={{ padding: '4px 10px', borderRadius: '6px', border: 'none', background: '#f59e0b', color: '#000', fontWeight: 800, fontSize: '0.7rem', cursor: 'pointer' }}
                  >
                    Update Table 2.1
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ⚡ Student Workbench Options Bar for Practical No. 3 */}
        {selectedPracticalNo === 3 && (
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(56,189,248,0.08) 100%)',
              border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: '10px',
              padding: '9px 12px',
              marginBottom: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={15} color="#10b981" />
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#10b981' }}>
                  Practical 3 Options (Class AB Diode Biased Power Amp):
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.2)', padding: '4px 10px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.4)' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#10b981' }}>
                    🛡️ Diode Bias: D1 + D2 = 1.4V Offset (Zero Crossover Distortion)
                  </span>
                </div>

                {/* Multimeter Probes Tool Button */}
                <button
                  onClick={() => setP3DmmActive(!p3DmmActive)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 9px',
                    borderRadius: '8px',
                    border: p3DmmActive ? '1px solid #f59e0b' : '1px solid var(--border-color)',
                    background: p3DmmActive ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-panel)',
                    color: p3DmmActive ? '#f59e0b' : 'var(--text-secondary)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <span>📟 DMM Probes {p3DmmActive ? 'ON ⚡' : '(Ri & Ro Meter)'}</span>
                </button>
              </div>
            </div>

            {/* DMM Multimeter Panel for Practical 3 */}
            {p3DmmActive && (
              <div style={{ marginTop: '8px', background: '#090d16', border: '1px dashed #f59e0b', borderRadius: '8px', padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.1rem' }}>📟</span>
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#f59e0b' }}>
                      Digital Multimeter (DMM) Practical 3 Resistance Meter
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      Connected across Class AB input terminals (Ri) and load output (Ro)
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ background: '#000', padding: '3px 8px', borderRadius: '6px', border: '1px solid #334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Ri (Input):</span>
                    <input
                      type="number"
                      value={p3Rin}
                      onChange={(e) => setP3Rin(Math.max(10, Number(e.target.value)))}
                      style={{ width: '55px', background: 'transparent', border: 'none', color: '#38bdf8', fontWeight: 800, fontSize: '0.8rem' }}
                    />
                    <span style={{ fontSize: '0.7rem', color: '#38bdf8' }}>Ω</span>
                  </div>

                  <div style={{ background: '#000', padding: '3px 8px', borderRadius: '6px', border: '1px solid #334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Ro (Output):</span>
                    <input
                      type="number"
                      value={p3Rout}
                      onChange={(e) => setP3Rout(Math.max(10, Number(e.target.value)))}
                      style={{ width: '55px', background: 'transparent', border: 'none', color: '#4ade80', fontWeight: 800, fontSize: '0.8rem' }}
                    />
                    <span style={{ fontSize: '0.7rem', color: '#4ade80' }}>Ω</span>
                  </div>

                  <button
                    onClick={() => {
                      setP3ObsRows((prev) =>
                        prev.map((r) => calculateMsbtePractical3Row(r.srNo, r.vIn, p3Rin, p3Rout, params.vcc, params.gain))
                      );
                    }}
                    style={{ padding: '4px 10px', borderRadius: '6px', border: 'none', background: '#10b981', color: '#fff', fontWeight: 800, fontSize: '0.7rem', cursor: 'pointer' }}
                  >
                    Update Table 3.1
                  </button>
                </div>
              </div>
            )}
          </div>
        )}


        {/* Subject Selector & Class Selector Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={() => setSelectedSubject('analog')}
              style={{
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: selectedSubject === 'analog' ? 700 : 500,
                border: '1px solid var(--border-color)',
                background: selectedSubject === 'analog' ? 'var(--accent-cyan)' : 'var(--bg-card)',
                color: selectedSubject === 'analog' ? '#0f172a' : 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              📘 Analog Electronics (313324)
            </button>
            <button
              onClick={() => setSelectedSubject('power')}
              style={{
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: selectedSubject === 'power' ? 700 : 500,
                border: '1px solid var(--border-color)',
                background: selectedSubject === 'power' ? 'var(--accent-amber)' : 'var(--bg-card)',
                color: selectedSubject === 'power' ? '#0f172a' : 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              ⚡ Power Electronics (313328)
            </button>
            <button
              onClick={() => setSelectedSubject('digital')}
              style={{
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: selectedSubject === 'digital' ? 700 : 500,
                border: '1px solid var(--border-color)',
                background: selectedSubject === 'digital' ? 'var(--accent-emerald)' : 'var(--bg-card)',
                color: selectedSubject === 'digital' ? '#0f172a' : 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              💻 Digital Electronics (313325)
            </button>
          </div>

          {/* Amplifier Class Selector */}
          <div style={{ display: 'flex', gap: '4px' }}>
            {Object.values(AMPLIFIER_LAB_SPECS).map((spec) => (
              <button
                key={spec.type}
                onClick={() => handleSelectAmpClass(spec.type)}
                style={{
                  padding: '3px 7px',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontWeight: selectedAmpType === spec.type ? 700 : 500,
                  border: `1px solid ${selectedAmpType === spec.type ? spec.color : 'var(--border-color)'}`,
                  background: selectedAmpType === spec.type ? `${spec.color}25` : 'transparent',
                  color: selectedAmpType === spec.type ? spec.color : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                Class {spec.classLetter}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', overflowX: 'auto' }}>
          <button
            onClick={() => setActiveTab('circuit')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'circuit' ? (selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-cyan)') : 'var(--bg-card)',
              color: activeTab === 'circuit' ? '#0f172a' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <Cpu size={14} /> Visual Circuit Diagram
          </button>

          <button
            onClick={() => setActiveTab('waveforms')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'waveforms' ? (selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-cyan)') : 'var(--bg-card)',
              color: activeTab === 'waveforms' ? '#0f172a' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <BarChart2 size={14} /> Waveforms & CRO Output
          </button>

          <button
            onClick={() => setActiveTab('table')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'table' ? (selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-cyan)') : 'var(--bg-card)',
              color: activeTab === 'table' ? '#0f172a' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <FileText size={14} /> {selectedPracticalNo === 2 ? 'Table 2.1' : 'Table 1.1'} Observation & Calculations
          </button>

          <button
            onClick={() => setActiveTab('manual')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'manual' ? (selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-cyan)') : 'var(--bg-card)',
              color: activeTab === 'manual' ? '#0f172a' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <CheckCircle2 size={14} /> Experiment Manual (MSBTE)
          </button>

          <button
            onClick={() => setActiveTab('questions')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'questions' ? (selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-cyan)') : 'var(--bg-card)',
              color: activeTab === 'questions' ? '#0f172a' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <HelpCircle size={14} /> Practical Related Q&A ({selectedPracticalNo === 2 ? 'XVII' : 'XVI'})
          </button>
        </div>

        {/* TAB 1: VISUAL CIRCUIT DIAGRAM */}
        {activeTab === 'circuit' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto' }}>
            {/* Header & Controls Bar */}
            <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Zap size={16} color={selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-amber)'} />
                  {selectedPracticalNo === 1
                    ? 'Fig 1.1: Single Stage Class A Power Amplifier Circuit Setup (Current Flow Animated)'
                    : 'Fig. 2.1: Class - B Push Pull Amplifier Circuit Setup (Interactive NPN & PNP Conduction)'}
                </span>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {selectedPracticalNo === 1
                    ? 'Interactive schematic with live DC bias & AC current flow paths (Ic, Ib, Ie, Ibias) and component tooltips.'
                    : 'Interactive complementary push-pull schematic: Q1 (2N3904 NPN) positive half conduction & Q2 (2N3906 PNP) negative half conduction.'}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => setShowCurrentFlow(!showCurrentFlow)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: `1px solid ${showCurrentFlow ? '#4ade80' : 'var(--border-color)'}`,
                    background: showCurrentFlow ? 'rgba(74, 222, 128, 0.15)' : 'var(--bg-panel)',
                    color: showCurrentFlow ? '#4ade80' : 'var(--text-muted)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Zap size={13} />
                  <span>Flow: {showCurrentFlow ? 'ON ⚡' : 'OFF'}</span>
                </button>

                <button
                  onClick={handleExportLabReport}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-panel)',
                    color: 'var(--text-primary)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Download size={13} /> Report (.txt)
                </button>
              </div>
            </div>

            {/* Practical 2 Slow Motion Frequency & Playback Control Bar */}
            {selectedPracticalNo === 2 && (
              <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  {/* Frequency / Slow Motion Preset Buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#f43f5e', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Sparkles size={13} /> Slow Motion / Speed:
                    </span>
                    {[
                      { label: '🐢 0.1 Hz (Ultra Slow)', speed: 0.05 },
                      { label: '🐢 0.5 Hz (Slow Mo)', speed: 0.2 },
                      { label: '⚡ 1 Hz (Demo)', speed: 0.5 },
                      { label: '🚀 10 Hz (Fast)', speed: 2.0 },
                      { label: '⚡ 1 kHz (Real)', speed: 6.0 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => {
                          setP2AnimSpeed(opt.speed);
                          setP2IsPaused(false);
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          border: `1px solid ${p2AnimSpeed === opt.speed && !p2IsPaused ? '#f43f5e' : 'var(--border-color)'}`,
                          background: p2AnimSpeed === opt.speed && !p2IsPaused ? 'rgba(244, 63, 94, 0.2)' : 'var(--bg-panel)',
                          color: p2AnimSpeed === opt.speed && !p2IsPaused ? '#f43f5e' : 'var(--text-secondary)',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Playback Controls & Frame Stepping */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      onClick={() => setP2IsPaused(!p2IsPaused)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: `1px solid ${p2IsPaused ? '#f59e0b' : '#4ade80'}`,
                        background: p2IsPaused ? 'rgba(245, 158, 11, 0.2)' : 'rgba(74, 222, 128, 0.2)',
                        color: p2IsPaused ? '#f59e0b' : '#4ade80',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {p2IsPaused ? <Play size={12} /> : <Pause size={12} />}
                      <span>{p2IsPaused ? 'RESUME PLAY' : 'PAUSE / FREEZE'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setP2IsPaused(true);
                        setAnimOffset((prev) => (prev - 42 + 1000) % 1000);
                      }}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-panel)',
                        color: 'var(--text-primary)',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                      title="Step back 15 degrees in waveform cycle"
                    >
                      ⏮️ -15° Step
                    </button>

                    <button
                      onClick={() => {
                        setP2IsPaused(true);
                        setAnimOffset((prev) => (prev + 42) % 1000);
                      }}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-panel)',
                        color: 'var(--text-primary)',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                      title="Step forward 15 degrees in waveform cycle"
                    >
                      ⏭️ +15° Step
                    </button>
                  </div>
                </div>

                {/* Waveform Cycle Interactive Scrubber Slider */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-panel)', padding: '6px 12px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent-cyan)', whiteSpace: 'nowrap' }}>
                    🔄 AC Cycle Phase Scrubber:
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="999"
                    value={animOffset % 1000}
                    onChange={(e) => {
                      setP2IsPaused(true);
                      setAnimOffset(parseInt(e.target.value, 10));
                    }}
                    style={{ flex: 1, accentColor: '#f43f5e', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#fff', width: '140px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    Phase: {Math.round(((animOffset % 1000) / 1000) * 360)}° ({(params.vinPeak * Math.sin(animOffset * 0.08)) > 0 ? '+' : ''}${(params.vinPeak * Math.sin(animOffset * 0.08)).toFixed(2)}V)
                  </span>
                </div>
              </div>
            )}

            {/* Interactive Circuit Schematic SVG */}
            <div style={{ background: '#020617', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)', position: 'relative', overflow: 'hidden', minHeight: '300px' }}>
              <svg width="100%" height="300" viewBox="0 0 720 300" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <filter id="glow-rose" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <filter id="glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <filter id="glow-green" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>

                <pattern id="circuit-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.5" opacity="0.6" />
                </pattern>
                <rect width="720" height="300" fill="url(#circuit-grid)" />

                {/* Power Rails */}
                <line x1="50" y1="30" x2="670" y2="30" stroke="var(--accent-rose)" strokeWidth="3" />
                <text x="675" y="34" fill="var(--accent-rose)" fontSize="11" fontWeight="700">+Vcc ({params.vcc}V)</text>

                <line x1="50" y1="270" x2="670" y2="270" stroke="#475569" strokeWidth="3" />
                <text x="675" y="274" fill="#94a3b8" fontSize="11" fontWeight="700">0V Ground</text>

                {/* ======================= PRACTICAL NO. 1 SCHEMATIC (CLASS A) ======================= */}
                {selectedPracticalNo === 1 && (
                  <g>
                    {/* Signal Generator */}
                    <circle cx="80" cy="150" r="18" fill="#0f172a" stroke="var(--accent-cyan)" strokeWidth="2.5" />
                    <path d="M 70 150 Q 75 140 80 150 T 90 150" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" />
                    <line x1="80" y1="168" x2="80" y2="270" stroke="var(--accent-cyan)" strokeWidth="1.5" />
                    <text x="35" y="154" fill="var(--accent-cyan)" fontSize="11" fontWeight="700">Signal Vi ({params.vinPeak}V)</text>

                    {/* C1 */}
                    <line x1="98" y1="150" x2="135" y2="150" stroke="var(--accent-cyan)" strokeWidth="2" />
                    <line x1="135" y1="132" x2="135" y2="168" stroke="var(--accent-cyan)" strokeWidth="3" />
                    <line x1="145" y1="132" x2="145" y2="168" stroke="var(--accent-cyan)" strokeWidth="3" />
                    <line x1="145" y1="150" x2="230" y2="150" stroke="var(--accent-cyan)" strokeWidth="2" />
                    <text x="130" y="122" fill="var(--accent-cyan)" fontSize="11" fontWeight="700">C1 (10µF)</text>

                    {/* R1 & R2 */}
                    <line x1="230" y1="30" x2="230" y2="65" stroke="var(--text-primary)" strokeWidth="2" />
                    <rect x="222" y="65" width="16" height="45" fill="#1e293b" stroke="var(--accent-amber)" strokeWidth="2.5" rx="3" />
                    <text x="244" y="92" fill="var(--accent-amber)" fontSize="11" fontWeight="700">R1 (47kΩ)</text>
                    <line x1="230" y1="110" x2="230" y2="150" stroke="var(--text-primary)" strokeWidth="2" />

                    <line x1="230" y1="150" x2="230" y2="190" stroke="var(--text-primary)" strokeWidth="2" />
                    <rect x="222" y="190" width="16" height="45" fill="#1e293b" stroke="var(--accent-amber)" strokeWidth="2.5" rx="3" />
                    <text x="244" y="217" fill="var(--accent-amber)" fontSize="11" fontWeight="700">R2 (33kΩ)</text>
                    <line x1="230" y1="235" x2="230" y2="270" stroke="var(--text-primary)" strokeWidth="2" />

                    <circle cx="230" cy="150" r="4.5" fill="var(--accent-cyan)" />
                    <line x1="230" y1="150" x2="320" y2="150" stroke="var(--accent-cyan)" strokeWidth="2.5" />

                    {/* Transistor SL100 */}
                    <circle cx="350" cy="150" r="32" fill="#0f172a" stroke="var(--accent-emerald)" strokeWidth="2.5" filter="url(#glow-green)" />
                    <line x1="320" y1="150" x2="338" y2="150" stroke="var(--accent-cyan)" strokeWidth="2.5" />
                    <line x1="338" y1="128" x2="338" y2="172" stroke="#fff" strokeWidth="3.5" />

                    <line x1="338" y1="136" x2="365" y2="115" stroke="var(--accent-rose)" strokeWidth="2.5" />
                    <line x1="365" y1="115" x2="365" y2="30" stroke="var(--accent-rose)" strokeWidth="2.5" />

                    <line x1="338" y1="164" x2="365" y2="185" stroke="var(--accent-emerald)" strokeWidth="2.5" />
                    <polygon points="358,175 367,187 352,185" fill="var(--accent-emerald)" />
                    <line x1="365" y1="185" x2="365" y2="270" stroke="var(--accent-emerald)" strokeWidth="2.5" />

                    <text x="330" y="102" fill="var(--accent-emerald)" fontSize="12" fontWeight="800">SL100 (NPN)</text>

                    {/* RL */}
                    <rect x="357" y="55" width="16" height="45" fill="#1e293b" stroke="var(--accent-rose)" strokeWidth="2.5" rx="3" />
                    <text x="380" y="82" fill="var(--accent-rose)" fontSize="11" fontWeight="700">RL ({params.rLoad}Ω)</text>

                    {/* RE */}
                    <rect x="357" y="195" width="16" height="45" fill="#1e293b" stroke="var(--accent-emerald)" strokeWidth="2.5" rx="3" />
                    <text x="380" y="222" fill="var(--accent-emerald)" fontSize="10" fontWeight="600">RE (560Ω)</text>

                    {/* Output C2 & CRO */}
                    <circle cx="365" cy="115" r="4" fill="var(--accent-rose)" />
                    <line x1="365" y1="115" x2="490" y2="115" stroke="var(--accent-rose)" strokeWidth="2" />
                    <line x1="490" y1="97" x2="490" y2="133" stroke="var(--accent-cyan)" strokeWidth="3" />
                    <line x1="500" y1="97" x2="500" y2="133" stroke="var(--accent-cyan)" strokeWidth="3" />
                    <line x1="500" y1="115" x2="580" y2="115" stroke="var(--accent-cyan)" strokeWidth="2" />
                    <rect x="580" y="93" width="75" height="44" fill="#1e293b" stroke="var(--accent-cyan)" strokeWidth="2" rx="4" />
                    <text x="590" y="118" fill="var(--accent-cyan)" fontSize="11" fontWeight="700">CRO Scope</text>
                    <text x="590" y="130" fill="var(--text-muted)" fontSize="8">Vo Peak: {metrics.vOutPeak}V</text>
                  </g>
                )}

                {/* ======================= PRACTICAL NO. 2 SCHEMATIC (FIG 2.1 CLASS B PUSH-PULL) ======================= */}
                {selectedPracticalNo === 2 && (() => {
                  const instantVin = params.vinPeak * Math.sin(animOffset * 0.08);
                  const isP2Positive = instantVin > p2VbeCutoff;
                  const isP2Negative = instantVin < -p2VbeCutoff;
                  const isP2Deadzone = p2Mode === 'classB' && !isP2Positive && !isP2Negative;

                  const isQ1Active = p2Mode === 'classAB' ? instantVin > -0.05 : isP2Positive;
                  const isQ2Active = p2Mode === 'classAB' ? instantVin < 0.05 : isP2Negative;

                  return (
                    <g>
                      {/* Real-time Waveform Cycle HUD Banner */}
                      <g transform="translate(160, 8)">
                        {isP2Deadzone ? (
                          <g>
                            <rect x="0" y="0" width="410" height="24" fill="rgba(245, 158, 11, 0.25)" stroke="#f59e0b" strokeWidth="1.5" rx="6" />
                            <text x="12" y="16" fill="#f59e0b" fontSize="10" fontWeight="900">
                              ⚠️ DEADZONE (|Vin|={Math.abs(instantVin).toFixed(2)}V &lt; {p2VbeCutoff}V) — Q1 OFF (IB1=0) | Q2 OFF (IB2=0)
                            </text>
                          </g>
                        ) : isQ1Active ? (
                          <g>
                            <rect x="0" y="0" width="410" height="24" fill="rgba(244, 63, 94, 0.25)" stroke="#f43f5e" strokeWidth="1.5" rx="6" />
                            <text x="12" y="16" fill="#f43f5e" fontSize="10" fontWeight="900">
                              ⚡ POSITIVE HALF (+Vin = +{instantVin.toFixed(2)}V) — Q1 NPN ON (180°) 🔥 | Q2 PNP OFF 💤
                            </text>
                          </g>
                        ) : (
                          <g>
                            <rect x="0" y="0" width="410" height="24" fill="rgba(74, 222, 128, 0.25)" stroke="#4ade80" strokeWidth="1.5" rx="6" />
                            <text x="12" y="16" fill="#4ade80" fontSize="10" fontWeight="900">
                              ⚡ NEGATIVE HALF (-Vin = {instantVin.toFixed(2)}V) — Q2 PNP ON (180°) 🔥 | Q1 NPN OFF 💤
                            </text>
                          </g>
                        )}
                      </g>

                      {/* AC Input Signal Generator V1 */}
                      <g onMouseEnter={() => setHoveredCompId('v1')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <circle cx="70" cy="150" r="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
                        <path d="M 60 150 Q 65 140 70 150 T 80 150" fill="none" stroke="#38bdf8" strokeWidth="2" />
                        <line x1="70" y1="168" x2="70" y2="270" stroke="#38bdf8" strokeWidth="1.5" />
                        <text x="25" y="154" fill="#38bdf8" fontSize="10" fontWeight="700">V1 (1kHz)</text>
                        <text x="25" y="132" fill="#38bdf8" fontSize="9">{instantVin.toFixed(2)}V Instant</text>
                      </g>

                      {/* Dual Input Coupling Capacitors C1 & C2 */}
                      <g opacity={isQ1Active ? 1 : 0.45} onMouseEnter={() => setHoveredCompId('c1')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <line x1="88" y1="150" x2="115" y2="150" stroke={isQ1Active ? '#f43f5e' : '#38bdf8'} strokeWidth={isQ1Active ? 2.5 : 1.5} />
                        <line x1="115" y1="150" x2="115" y2="90" stroke={isQ1Active ? '#f43f5e' : '#38bdf8'} strokeWidth={isQ1Active ? 2.5 : 1.5} />
                        <line x1="115" y1="90" x2="135" y2="90" stroke={isQ1Active ? '#f43f5e' : '#38bdf8'} strokeWidth={isQ1Active ? 2.5 : 1.5} />
                        <line x1="135" y1="78" x2="135" y2="102" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="78" x2="143" y2="102" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="90" x2="220" y2="90" stroke={isQ1Active ? '#f43f5e' : '#38bdf8'} strokeWidth={isQ1Active ? 2.5 : 1.5} />
                        <text x="130" y="70" fill={isQ1Active ? '#f43f5e' : '#38bdf8'} fontSize="10" fontWeight="700">C1 {isQ1Active ? '⚡ PASSING' : '💤 IDLE'}</text>
                      </g>

                      <g opacity={isQ2Active ? 1 : 0.45} onMouseEnter={() => setHoveredCompId('c2')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <line x1="115" y1="150" x2="115" y2="210" stroke={isQ2Active ? '#4ade80' : '#38bdf8'} strokeWidth={isQ2Active ? 2.5 : 1.5} />
                        <line x1="115" y1="210" x2="135" y2="210" stroke={isQ2Active ? '#4ade80' : '#38bdf8'} strokeWidth={isQ2Active ? 2.5 : 1.5} />
                        <line x1="135" y1="198" x2="135" y2="222" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="198" x2="143" y2="222" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="210" x2="220" y2="210" stroke={isQ2Active ? '#4ade80' : '#38bdf8'} strokeWidth={isQ2Active ? 2.5 : 1.5} />
                        <text x="130" y="236" fill={isQ2Active ? '#4ade80' : '#38bdf8'} fontSize="10" fontWeight="700">C2 {isQ2Active ? '⚡ PASSING' : '💤 IDLE'}</text>
                      </g>

                      {/* Resistor Divider Network */}
                      <line x1="220" y1="30" x2="220" y2="55" stroke="#f59e0b" strokeWidth="2" />
                      <rect x="213" y="55" width="14" height="30" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" rx="2" />
                      <text x="175" y="72" fill="#f59e0b" fontSize="9" fontWeight="700">R1 (100Ω)</text>

                      <line x1="220" y1="85" x2="220" y2="120" stroke="#f59e0b" strokeWidth="2" />

                      {p2Mode === 'classB' ? (
                        <g>
                          <rect x="213" y="120" width="14" height="25" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" rx="2" />
                          <text x="175" y="136" fill="#f59e0b" fontSize="8" fontWeight="600">R3 (680Ω)</text>
                          <line x1="220" y1="145" x2="220" y2="155" stroke="#f59e0b" strokeWidth="2" />
                          <rect x="213" y="155" width="14" height="25" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" rx="2" />
                          <text x="175" y="172" fill="#f59e0b" fontSize="8" fontWeight="600">R3 (680Ω)</text>
                        </g>
                      ) : (
                        <g>
                          <polygon points="214,122 226,122 220,134" fill="#10b981" stroke="#10b981" />
                          <line x1="214" y1="134" x2="226" y2="134" stroke="#10b981" strokeWidth="2" />
                          <text x="175" y="132" fill="#10b981" fontSize="9" fontWeight="700">D1 1N4148</text>

                          <polygon points="214,148 226,148 220,160" fill="#10b981" stroke="#10b981" />
                          <line x1="214" y1="160" x2="226" y2="160" stroke="#10b981" strokeWidth="2" />
                          <text x="175" y="158" fill="#10b981" fontSize="9" fontWeight="700">D2 1N4148</text>
                        </g>
                      )}

                      <line x1="220" y1="180" x2="220" y2="210" stroke="#f59e0b" strokeWidth="2" />
                      <rect x="213" y="210" width="14" height="30" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" rx="2" />
                      <text x="170" y="228" fill="#f59e0b" fontSize="9" fontWeight="700">R4 (4.7kΩ)</text>
                      <line x1="220" y1="240" x2="220" y2="270" stroke="#f59e0b" strokeWidth="2" />

                      <circle cx="220" cy="90" r="3.5" fill="#38bdf8" />
                      <line x1="220" y1="90" x2="310" y2="90" stroke={isQ1Active ? '#f43f5e' : '#38bdf8'} strokeWidth={isQ1Active ? 2.5 : 1.5} />

                      {/* Sub-branch Base Current Vector Arrow Ib1 */}
                      {isQ1Active && (
                        <g>
                          <polygon points="280,90 270,85 270,95" fill="#f43f5e" />
                          <text x="235" y="84" fill="#f43f5e" fontSize="8" fontWeight="900">➔ Ib1 (+0.2mA)</text>
                        </g>
                      )}

                      <circle cx="220" cy="210" r="3.5" fill="#38bdf8" />
                      <line x1="220" y1="210" x2="310" y2="210" stroke={isQ2Active ? '#4ade80' : '#38bdf8'} strokeWidth={isQ2Active ? 2.5 : 1.5} />

                      {/* Sub-branch Base Current Vector Arrow Ib2 */}
                      {isQ2Active && (
                        <g>
                          <polygon points="270,210 280,205 280,215" fill="#4ade80" />
                          <text x="235" y="224" fill="#4ade80" fontSize="8" fontWeight="900">➔ Ib2 (-0.2mA)</text>
                        </g>
                      )}

                      {/* Q1: NPN Transistor 2N3904 (DYNAMIC ACTIVE/INACTIVE VISUAL) */}
                      <g opacity={isQ1Active ? 1 : 0.4} onMouseEnter={() => setHoveredCompId('q1')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        {/* Q1 Status Badge */}
                        <rect x="275" y="16" width="110" height="16" fill={isQ1Active ? 'rgba(244,63,94,0.9)' : 'rgba(30,41,59,0.8)'} rx="3" />
                        <text x="282" y="28" fill={isQ1Active ? '#fff' : '#94a3b8'} fontSize="8" fontWeight="900">
                          {isQ1Active ? '🔥 ACTIVE (ON)' : '💤 CUTOFF (OFF)'}
                        </text>

                        <circle
                          cx="330"
                          cy="90"
                          r="24"
                          fill={isQ1Active ? '#450a0a' : '#0f172a'}
                          stroke={isQ1Active ? '#f43f5e' : '#475569'}
                          strokeWidth={isQ1Active ? 3 : 1.5}
                          filter={isQ1Active ? 'url(#glow-rose)' : undefined}
                        />
                        <line x1="310" y1="90" x2="322" y2="90" stroke={isQ1Active ? '#f43f5e' : '#38bdf8'} strokeWidth="2" />
                        <line x1="322" y1="75" x2="322" y2="105" stroke="#fff" strokeWidth="3" />
                        <line x1="322" y1="80" x2="345" y2="65" stroke="#f43f5e" strokeWidth="2.5" />
                        <line x1="345" y1="65" x2="345" y2="30" stroke="#f43f5e" strokeWidth="2.5" />
                        <line x1="322" y1="100" x2="345" y2="115" stroke="#f43f5e" strokeWidth="2.5" />
                        <polygon points="338,107 347,117 334,115" fill="#f43f5e" />
                        <line x1="345" y1="115" x2="345" y2="150" stroke="#f43f5e" strokeWidth="2.5" />
                        <text x="312" y="55" fill={isQ1Active ? '#f43f5e' : '#94a3b8'} fontSize="11" fontWeight="800">
                          Q1 2N3904 (NPN)
                        </text>
                      </g>

                      {/* Q2: PNP Transistor 2N3906 (DYNAMIC ACTIVE/INACTIVE VISUAL) */}
                      <g opacity={isQ2Active ? 1 : 0.4} onMouseEnter={() => setHoveredCompId('q2')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <circle
                          cx="330"
                          cy="210"
                          r="24"
                          fill={isQ2Active ? '#064e3b' : '#0f172a'}
                          stroke={isQ2Active ? '#4ade80' : '#475569'}
                          strokeWidth={isQ2Active ? 3 : 1.5}
                          filter={isQ2Active ? 'url(#glow-green)' : undefined}
                        />
                        <line x1="310" y1="210" x2="322" y2="210" stroke={isQ2Active ? '#4ade80' : '#38bdf8'} strokeWidth="2" />
                        <line x1="322" y1="195" x2="322" y2="225" stroke="#fff" strokeWidth="3" />
                        <line x1="322" y1="200" x2="345" y2="185" stroke="#4ade80" strokeWidth="2.5" />
                        <polygon points="328,198 322,200 330,190" fill="#4ade80" />
                        <line x1="345" y1="185" x2="345" y2="150" stroke="#4ade80" strokeWidth="2.5" />
                        <line x1="322" y1="220" x2="345" y2="235" stroke="#4ade80" strokeWidth="2.5" />
                        <line x1="345" y1="235" x2="345" y2="270" stroke="#4ade80" strokeWidth="2.5" />
                        <text x="312" y="244" fill={isQ2Active ? '#4ade80' : '#94a3b8'} fontSize="11" fontWeight="800">
                          Q2 2N3906 (PNP)
                        </text>

                        {/* Q2 Status Badge */}
                        <rect x="275" y="254" width="110" height="16" fill={isQ2Active ? 'rgba(74,222,128,0.9)' : 'rgba(30,41,59,0.8)'} rx="3" />
                        <text x="282" y="266" fill={isQ2Active ? '#000' : '#94a3b8'} fontSize="8" fontWeight="900">
                          {isQ2Active ? '🔥 ACTIVE (ON)' : '💤 CUTOFF (OFF)'}
                        </text>
                      </g>

                      {/* Output Junction & Coupling Cap C3 */}
                      <g onMouseEnter={() => setHoveredCompId('c3')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <circle cx="345" cy="150" r="4.5" fill="#e2e8f0" />
                        <line x1="345" y1="150" x2="440" y2="150" stroke={isP2Deadzone ? '#475569' : (isQ1Active ? '#f43f5e' : '#4ade80')} strokeWidth="2.5" />
                        <line x1="440" y1="134" x2="440" y2="166" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="448" y1="134" x2="448" y2="166" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="448" y1="150" x2="520" y2="150" stroke={isP2Deadzone ? '#475569' : (isQ1Active ? '#f43f5e' : '#4ade80')} strokeWidth="2.5" />
                        <text x="430" y="124" fill="#38bdf8" fontSize="10" fontWeight="700">C3 (100µF)</text>
                      </g>

                      {/* Load Resistor RLout */}
                      <g onMouseEnter={() => setHoveredCompId('rl')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <line x1="520" y1="150" x2="520" y2="180" stroke={isP2Deadzone ? '#475569' : '#f43f5e'} strokeWidth="2" />
                        <rect x="513" y="180" width="14" height="40" fill={isP2Deadzone ? '#0f172a' : '#1e293b'} stroke={isP2Deadzone ? '#475569' : '#f43f5e'} strokeWidth="2.5" rx="3" />
                        <line x1="520" y1="220" x2="520" y2="270" stroke={isP2Deadzone ? '#475569' : '#f43f5e'} strokeWidth="2" />
                        <text x="535" y="204" fill={isP2Deadzone ? '#64748b' : '#f43f5e'} fontSize="11" fontWeight="800">RL ({p2Rout}Ω)</text>
                        <text x="535" y="222" fill={isQ1Active ? '#f43f5e' : (isQ2Active ? '#4ade80' : '#64748b')} fontSize="8" fontWeight="900">
                          {isQ1Active ? '⬇️ IL (+18mA Drive)' : (isQ2Active ? '⬆️ IL (-18mA Sink)' : '⏹️ IL (0mA Cutoff)')}
                        </text>
                      </g>

                      {/* CRO Probe Output Node */}
                      <circle cx="520" cy="150" r="4.5" fill="#f59e0b" />
                      <line x1="520" y1="150" x2="590" y2="150" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 3" />
                      <rect x="590" y="130" width="65" height="40" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" rx="6" />
                      <text x="600" y="154" fill="#f59e0b" fontSize="11" fontWeight="800">CRO CH2</text>

                      {/* DMM Overlay */}
                      {p2DmmActive && (
                        <g>
                          <rect x="75" y="38" width="85" height="24" fill="rgba(245,158,11,0.95)" rx="4" />
                          <text x="82" y="54" fill="#000" fontSize="9" fontWeight="900">DMM Ri: {p2Rin} Ω</text>
                          <line x1="117" y1="62" x2="117" y2="90" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="2 2" />

                          <rect x="475" y="38" width="85" height="24" fill="rgba(74,222,128,0.95)" rx="4" />
                          <text x="482" y="54" fill="#000" fontSize="9" fontWeight="900">DMM Ro: {p2Rout} Ω</text>
                          <line x1="517" y1="62" x2="520" y2="150" stroke="#4ade80" strokeWidth="1.5" strokeDasharray="2 2" />
                        </g>
                      )}

                      {/* ANIMATED CYCLE DYNAMIC CURRENT FLOW PARTICLES */}
                      {showCurrentFlow && (
                        <g>
                          {/* Q1 Positive Cycle Current Dots */}
                          {isQ1Active && (
                            <g>
                              <line x1="345" y1="30" x2="345" y2="150" stroke="#f43f5e" strokeWidth="3" strokeDasharray="6 6" className="current-path-fast" filter="url(#glow-rose)" />
                              <line x1="345" y1="150" x2="520" y2="150" stroke="#f43f5e" strokeWidth="3" strokeDasharray="6 6" className="current-path-forward" filter="url(#glow-rose)" />
                              <line x1="520" y1="150" x2="520" y2="270" stroke="#f43f5e" strokeWidth="3" strokeDasharray="6 6" className="current-path-forward" filter="url(#glow-rose)" />
                              <circle cx="345" cy={30 + ((animOffset * 2.5) % 120)} r="4" fill="#ffe4e6" />
                              <circle cx={345 + ((animOffset * 2.5) % 175)} cy="150" r="4" fill="#ffe4e6" />
                              <polygon points="440,150 430,145 430,155" fill="#f43f5e" />
                            </g>
                          )}

                          {/* Q2 Negative Cycle Current Dots */}
                          {isQ2Active && (
                            <g>
                              <line x1="520" y1="270" x2="520" y2="150" stroke="#4ade80" strokeWidth="3" strokeDasharray="6 6" className="current-path-reverse" filter="url(#glow-green)" />
                              <line x1="520" y1="150" x2="345" y2="150" stroke="#4ade80" strokeWidth="3" strokeDasharray="6 6" className="current-path-reverse" filter="url(#glow-green)" />
                              <line x1="345" y1="150" x2="345" y2="270" stroke="#4ade80" strokeWidth="3" strokeDasharray="6 6" className="current-path-fast" filter="url(#glow-green)" />
                              <circle cx="520" cy={270 - ((animOffset * 2.5) % 120)} r="4" fill="#dcfce7" />
                              <circle cx={520 - ((animOffset * 2.5) % 175)} cy="150" r="4" fill="#dcfce7" />
                              <polygon points="410,150 420,145 420,155" fill="#4ade80" />
                            </g>
                          )}

                          {/* Crossover Deadzone Notification in Class B */}
                          {isP2Deadzone && (
                            <g>
                              <circle cx="345" cy="150" r="18" fill="none" stroke="#f59e0b" strokeWidth="2" opacity="0.8">
                                <animate attributeName="r" values="12;24;12" dur="1.2s" repeatCount="indefinite" />
                                <animate attributeName="opacity" values="0.9;0.2;0.9" dur="1.2s" repeatCount="indefinite" />
                              </circle>
                              <rect x="270" y="140" width="150" height="22" fill="rgba(245,158,11,0.95)" rx="4" />
                              <text x="276" y="155" fill="#000" fontSize="9" fontWeight="900">
                                ⚠️ DEADZONE: BOTH Q1 & Q2 OFF
                              </text>
                            </g>
                          )}
                        </g>
                      )}

                      {/* INTERACTIVE HOVER COMPONENT INSPECTOR OVERLAY */}
                      {hoveredCompId === 'q1' && (
                        <g transform="translate(370, 45)">
                          <rect x="0" y="0" width="220" height="78" fill="rgba(15, 23, 42, 0.95)" stroke="#f43f5e" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#f43f5e" fontSize="10" fontWeight="900">Q1: 2N3904 Complementary NPN BJT</text>
                          <text x="10" y="32" fill="#fff" fontSize="8" fontWeight="700">State: {isQ1Active ? '🔥 ACTIVE CONDUCTING (ON)' : '💤 CUTOFF (IB1 = 0)'}</text>
                          <text x="10" y="46" fill="var(--text-muted)" fontSize="8">Vbe: +0.70V | Ic: {isQ1Active ? `${(Math.max(0, instantVin - p2VbeCutoff) / p2Rout * 1000).toFixed(1)} mA` : '0.0 mA'}</text>
                          <text x="10" y="60" fill="#38bdf8" fontSize="8">Role: Pushes +Vcc power into load RL (Upper 180°)</text>
                        </g>
                      )}

                      {hoveredCompId === 'q2' && (
                        <g transform="translate(370, 165)">
                          <rect x="0" y="0" width="220" height="78" fill="rgba(15, 23, 42, 0.95)" stroke="#4ade80" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#4ade80" fontSize="10" fontWeight="900">Q2: 2N3906 Complementary PNP BJT</text>
                          <text x="10" y="32" fill="#fff" fontSize="8" fontWeight="700">State: {isQ2Active ? '🔥 ACTIVE CONDUCTING (ON)' : '💤 CUTOFF (IB2 = 0)'}</text>
                          <text x="10" y="46" fill="var(--text-muted)" fontSize="8">Vbe: -0.70V | Ic: {isQ2Active ? `${(Math.max(0, -instantVin - p2VbeCutoff) / p2Rout * 1000).toFixed(1)} mA` : '0.0 mA'}</text>
                          <text x="10" y="60" fill="#38bdf8" fontSize="8">Role: Sinks current from load RL to GND (Lower 180°)</text>
                        </g>
                      )}

                      {hoveredCompId === 'c1' && (
                        <g transform="translate(140, 45)">
                          <rect x="0" y="0" width="180" height="42" fill="rgba(15, 23, 42, 0.95)" stroke="#38bdf8" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#38bdf8" fontSize="10" fontWeight="900">C1: 1µF Input Coupling Cap</text>
                          <text x="10" y="30" fill="var(--text-muted)" fontSize="8">Passes positive AC cycle to Q1 base.</text>
                        </g>
                      )}

                      {hoveredCompId === 'c2' && (
                        <g transform="translate(140, 205)">
                          <rect x="0" y="0" width="180" height="42" fill="rgba(15, 23, 42, 0.95)" stroke="#38bdf8" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#38bdf8" fontSize="10" fontWeight="900">C2: 1µF Input Coupling Cap</text>
                          <text x="10" y="30" fill="var(--text-muted)" fontSize="8">Passes negative AC cycle to Q2 base.</text>
                        </g>
                      )}

                      {hoveredCompId === 'c3' && (
                        <g transform="translate(360, 100)">
                          <rect x="0" y="0" width="190" height="42" fill="rgba(15, 23, 42, 0.95)" stroke="#f59e0b" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#f59e0b" fontSize="10" fontWeight="900">C3: 100µF Output Coupling Cap</text>
                          <text x="10" y="30" fill="var(--text-muted)" fontSize="8">Blocks DC offset, passes AC to load RL.</text>
                        </g>
                      )}

                      {hoveredCompId === 'rl' && (
                        <g transform="translate(480, 210)">
                          <rect x="0" y="0" width="190" height="52" fill="rgba(15, 23, 42, 0.95)" stroke="#f43f5e" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#f43f5e" fontSize="10" fontWeight="900">RL: {p2Rout}Ω Load Resistor</text>
                          <text x="10" y="30" fill="#fff" fontSize="8">Po: {((Math.pow(params.vinPeak * Math.sin(animOffset * 0.08), 2) / 2) / p2Rout).toFixed(3)} W</text>
                          <text x="10" y="44" fill="var(--text-muted)" fontSize="8">Drives audio speaker / transducer output.</text>
                        </g>
                      )}
                    </g>
                  );
                })()}

                {/* ======================= PRACTICAL NO. 3 SCHEMATIC (FIG 3.2 CLASS AB DIODE BIASED) ======================= */}
                {selectedPracticalNo === 3 && (() => {
                  const instantVin = params.vinPeak * Math.sin(animOffset * 0.08);

                  return (
                    <g>
                      {/* Real-time Waveform Cycle HUD Banner */}
                      <g transform="translate(160, 8)">
                        <g>
                          <rect x="0" y="0" width="410" height="24" fill="rgba(16, 185, 129, 0.25)" stroke="#10b981" strokeWidth="1.5" rx="6" />
                          <text x="12" y="16" fill="#10b981" fontSize="10" fontWeight="900">
                            🛡️ CLASS AB DIODE BIAS — D1+D2 (1.4V) Trickle Bias Active | Zero Crossover Notch!
                          </text>
                        </g>
                      </g>

                      {/* AC Input Signal Generator V1 */}
                      <g onMouseEnter={() => setHoveredCompId('v1')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <circle cx="70" cy="150" r="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
                        <path d="M 60 150 Q 65 140 70 150 T 80 150" fill="none" stroke="#38bdf8" strokeWidth="2" />
                        <line x1="70" y1="168" x2="70" y2="270" stroke="#38bdf8" strokeWidth="1.5" />
                        <text x="25" y="154" fill="#38bdf8" fontSize="10" fontWeight="700">Vin (1kHz)</text>
                        <text x="25" y="132" fill="#38bdf8" fontSize="9">{instantVin.toFixed(2)}V Instant</text>
                      </g>

                      {/* Dual Input Coupling Capacitors C4 & C5 */}
                      <g onMouseEnter={() => setHoveredCompId('c4')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <line x1="88" y1="150" x2="115" y2="150" stroke="#38bdf8" strokeWidth="2" />
                        <line x1="115" y1="150" x2="115" y2="90" stroke="#38bdf8" strokeWidth="2" />
                        <line x1="115" y1="90" x2="135" y2="90" stroke="#38bdf8" strokeWidth="2" />
                        <line x1="135" y1="78" x2="135" y2="102" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="78" x2="143" y2="102" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="90" x2="220" y2="90" stroke="#38bdf8" strokeWidth="2" />
                        <text x="125" y="70" fill="#38bdf8" fontSize="10" fontWeight="700">C4 (10µF)</text>
                      </g>

                      <g onMouseEnter={() => setHoveredCompId('c5')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <line x1="115" y1="150" x2="115" y2="210" stroke="#38bdf8" strokeWidth="2" />
                        <line x1="115" y1="210" x2="135" y2="210" stroke="#38bdf8" strokeWidth="2" />
                        <line x1="135" y1="198" x2="135" y2="222" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="198" x2="143" y2="222" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="143" y1="210" x2="220" y2="210" stroke="#38bdf8" strokeWidth="2" />
                        <text x="125" y="236" fill="#38bdf8" fontSize="10" fontWeight="700">C5 (10µF)</text>
                      </g>

                      {/* Resistor R1 (1kΩ) from VCC to Node A */}
                      <line x1="220" y1="30" x2="220" y2="55" stroke="#f59e0b" strokeWidth="2" />
                      <rect x="213" y="55" width="14" height="30" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" rx="2" />
                      <text x="172" y="72" fill="#f59e0b" fontSize="9" fontWeight="700">R1 (1kΩ)</text>
                      <line x1="220" y1="85" x2="220" y2="115" stroke="#f59e0b" strokeWidth="2" />

                      {/* Biasing Diodes D1 & D2 in series */}
                      <g onMouseEnter={() => setHoveredCompId('d1d2')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <polygon points="214,115 226,115 220,127" fill="#10b981" stroke="#10b981" />
                        <line x1="214" y1="127" x2="226" y2="127" stroke="#10b981" strokeWidth="2" />
                        <text x="165" y="125" fill="#10b981" fontSize="9" fontWeight="700">D1 (1N4148)</text>

                        <line x1="220" y1="127" x2="220" y2="145" stroke="#10b981" strokeWidth="2" />

                        <polygon points="214,145 226,145 220,157" fill="#10b981" stroke="#10b981" />
                        <line x1="214" y1="157" x2="226" y2="160" stroke="#10b981" strokeWidth="2" />
                        <text x="165" y="155" fill="#10b981" fontSize="9" fontWeight="700">D2 (1N4148)</text>

                        {/* Diode 1.4V Offset Voltage Tag */}
                        <rect x="155" y="165" width="60" height="15" fill="rgba(16,185,129,0.9)" rx="3" />
                        <text x="158" y="176" fill="#fff" fontSize="8" fontWeight="900">ΔV = 1.40V</text>
                      </g>

                      <line x1="220" y1="157" x2="220" y2="210" stroke="#f59e0b" strokeWidth="2" />

                      {/* Resistor R4 (1kΩ) from Node B to Ground */}
                      <rect x="213" y="215" width="14" height="30" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" rx="2" />
                      <text x="172" y="233" fill="#f59e0b" fontSize="9" fontWeight="700">R4 (1kΩ)</text>
                      <line x1="220" y1="245" x2="220" y2="270" stroke="#f59e0b" strokeWidth="2" />

                      {/* Node A and Node B Connections to Q1 and Q2 Bases */}
                      <circle cx="220" cy="90" r="3.5" fill="#38bdf8" />
                      <line x1="220" y1="90" x2="310" y2="90" stroke="#10b981" strokeWidth="2" />

                      <circle cx="220" cy="210" r="3.5" fill="#38bdf8" />
                      <line x1="220" y1="210" x2="310" y2="210" stroke="#10b981" strokeWidth="2" />

                      {/* Q1: NPN Transistor N3904 */}
                      <g onMouseEnter={() => setHoveredCompId('q1')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <rect x="275" y="16" width="110" height="16" fill="rgba(16,185,129,0.9)" rx="3" />
                        <text x="282" y="28" fill="#fff" fontSize="8" fontWeight="900">
                          🔥 CLASS AB PRE-BIASED
                        </text>

                        <circle cx="330" cy="90" r="24" fill="#064e3b" stroke="#10b981" strokeWidth="2.5" />
                        <line x1="310" y1="90" x2="322" y2="90" stroke="#10b981" strokeWidth="2" />
                        <line x1="322" y1="75" x2="322" y2="105" stroke="#fff" strokeWidth="3" />
                        <line x1="322" y1="80" x2="345" y2="65" stroke="#10b981" strokeWidth="2.5" />
                        <line x1="345" y1="65" x2="345" y2="30" stroke="#10b981" strokeWidth="2.5" />
                        <line x1="322" y1="100" x2="345" y2="115" stroke="#10b981" strokeWidth="2.5" />
                        <polygon points="338,107 347,117 334,115" fill="#10b981" />
                        <line x1="345" y1="115" x2="345" y2="150" stroke="#10b981" strokeWidth="2.5" />
                        <text x="312" y="55" fill="#10b981" fontSize="11" fontWeight="800">
                          Q1 N3904 (NPN)
                        </text>
                      </g>

                      {/* Q2: PNP Transistor N3906 */}
                      <g onMouseEnter={() => setHoveredCompId('q2')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <circle cx="330" cy="210" r="24" fill="#064e3b" stroke="#10b981" strokeWidth="2.5" />
                        <line x1="310" y1="210" x2="322" y2="210" stroke="#10b981" strokeWidth="2" />
                        <line x1="322" y1="195" x2="322" y2="225" stroke="#fff" strokeWidth="3" />
                        <line x1="322" y1="200" x2="345" y2="185" stroke="#10b981" strokeWidth="2.5" />
                        <polygon points="328,198 322,200 330,190" fill="#10b981" />
                        <line x1="345" y1="185" x2="345" y2="150" stroke="#10b981" strokeWidth="2.5" />
                        <line x1="322" y1="220" x2="345" y2="235" stroke="#10b981" strokeWidth="2.5" />
                        <line x1="345" y1="235" x2="345" y2="270" stroke="#10b981" strokeWidth="2.5" />
                        <text x="312" y="244" fill="#10b981" fontSize="11" fontWeight="800">
                          Q2 N3906 (PNP)
                        </text>

                        <rect x="275" y="254" width="110" height="16" fill="rgba(16,185,129,0.9)" rx="3" />
                        <text x="282" y="266" fill="#fff" fontSize="8" fontWeight="900">
                          🔥 CLASS AB PRE-BIASED
                        </text>
                      </g>

                      {/* Output Junction & Coupling Cap C3 (10µF) */}
                      <g onMouseEnter={() => setHoveredCompId('c3')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <circle cx="345" cy="150" r="4.5" fill="#e2e8f0" />
                        <line x1="345" y1="150" x2="440" y2="150" stroke="#10b981" strokeWidth="2.5" />
                        <line x1="440" y1="134" x2="440" y2="166" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="448" y1="134" x2="448" y2="166" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="448" y1="150" x2="520" y2="150" stroke="#10b981" strokeWidth="2.5" />
                        <text x="430" y="124" fill="#38bdf8" fontSize="10" fontWeight="700">C3 (10µF)</text>
                      </g>

                      {/* Load Resistor RL (100Ω) */}
                      <g onMouseEnter={() => setHoveredCompId('rl')} onMouseLeave={() => setHoveredCompId(null)} style={{ cursor: 'pointer' }}>
                        <line x1="520" y1="150" x2="520" y2="180" stroke="#10b981" strokeWidth="2" />
                        <rect x="513" y="180" width="14" height="40" fill="#1e293b" stroke="#10b981" strokeWidth="2.5" rx="3" />
                        <line x1="520" y1="220" x2="520" y2="270" stroke="#10b981" strokeWidth="2" />
                        <text x="535" y="204" fill="#10b981" fontSize="11" fontWeight="800">RL ({p3Rout}Ω)</text>
                        <text x="535" y="222" fill="#10b981" fontSize="8" fontWeight="900">
                          Clean AC Output
                        </text>
                      </g>

                      {/* CRO Probe Output Node */}
                      <circle cx="520" cy="150" r="4.5" fill="#f59e0b" />
                      <line x1="520" y1="150" x2="590" y2="150" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 3" />
                      <rect x="590" y="130" width="65" height="40" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" rx="6" />
                      <text x="600" y="154" fill="#f59e0b" fontSize="11" fontWeight="800">CRO CH2</text>

                      {/* DMM Probes Overlay */}
                      {p3DmmActive && (
                        <g>
                          <rect x="75" y="38" width="85" height="24" fill="rgba(245,158,11,0.95)" rx="4" />
                          <text x="82" y="54" fill="#000" fontSize="9" fontWeight="900">DMM Ri: {p3Rin} Ω</text>
                          <line x1="117" y1="62" x2="117" y2="90" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="2 2" />

                          <rect x="475" y="38" width="85" height="24" fill="rgba(74,222,128,0.95)" rx="4" />
                          <text x="482" y="54" fill="#000" fontSize="9" fontWeight="900">DMM Ro: {p3Rout} Ω</text>
                          <line x1="517" y1="62" x2="520" y2="150" stroke="#4ade80" strokeWidth="1.5" strokeDasharray="2 2" />
                        </g>
                      )}

                      {/* Animated Current Flow Particles */}
                      {showCurrentFlow && (
                        <g>
                          <line x1="220" y1="30" x2="220" y2="270" stroke="#10b981" strokeWidth="2" strokeDasharray="4 4" className="current-path-forward" opacity="0.6" />
                          <circle cx="220" cy={30 + ((animOffset * 1.8) % 240)} r="3.5" fill="#a7f3d0" />

                          {/* AC Output Current Particles */}
                          <line x1="345" y1="150" x2="520" y2="150" stroke="#10b981" strokeWidth="3" strokeDasharray="6 6" className="current-path-forward" filter="url(#glow-green)" />
                          <circle cx={345 + ((animOffset * 2.5) % 175)} cy="150" r="4" fill="#dcfce7" />
                        </g>
                      )}

                      {/* Interactive Tooltips */}
                      {hoveredCompId === 'q1' && (
                        <g transform="translate(370, 45)">
                          <rect x="0" y="0" width="220" height="78" fill="rgba(15, 23, 42, 0.95)" stroke="#10b981" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#10b981" fontSize="10" fontWeight="900">Q1: N3904 NPN Power Transistor</text>
                          <text x="10" y="32" fill="#fff" fontSize="8" fontWeight="700">State: 🔥 Class AB Diode Biased (ON)</text>
                          <text x="10" y="46" fill="var(--text-muted)" fontSize="8">Vbe: +0.70V | Diode Pre-bias eliminates notch</text>
                          <text x="10" y="60" fill="#38bdf8" fontSize="8">Role: Amplifies upper half cycle cleanly</text>
                        </g>
                      )}

                      {hoveredCompId === 'q2' && (
                        <g transform="translate(370, 165)">
                          <rect x="0" y="0" width="220" height="78" fill="rgba(15, 23, 42, 0.95)" stroke="#10b981" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#10b981" fontSize="10" fontWeight="900">Q2: N3906 PNP Power Transistor</text>
                          <text x="10" y="32" fill="#fff" fontSize="8" fontWeight="700">State: 🔥 Class AB Diode Biased (ON)</text>
                          <text x="10" y="46" fill="var(--text-muted)" fontSize="8">Vbe: -0.70V | Diode Pre-bias eliminates notch</text>
                          <text x="10" y="60" fill="#38bdf8" fontSize="8">Role: Amplifies lower half cycle cleanly</text>
                        </g>
                      )}

                      {hoveredCompId === 'd1d2' && (
                        <g transform="translate(240, 110)">
                          <rect x="0" y="0" width="220" height="60" fill="rgba(15, 23, 42, 0.95)" stroke="#10b981" strokeWidth="2" rx="6" />
                          <text x="10" y="16" fill="#10b981" fontSize="10" fontWeight="900">D1 & D2: 1N4148 Diode Biasing Pair</text>
                          <text x="10" y="30" fill="#fff" fontSize="8">Forward Drop: 2 × 0.7V = 1.40V Offset</text>
                          <text x="10" y="44" fill="var(--text-muted)" fontSize="8">Role: Overcomes 2×Vbe threshold, preventing notch!</text>
                        </g>
                      )}
                    </g>
                  );
                })()}

                {/* ======================= PRACTICAL NO. 4 SCHEMATIC (SCR RC SNUBBER PROTECTION CIRCUIT) ======================= */}
                {selectedPracticalNo === 4 && (() => {
                  const isClosed = p4SwitchClosed;
                  const isScrOn = p4ScrTriggered && isClosed;
                  const activeColor = '#10b981';
                  const inactiveColor = '#475569';
                  const highVoltColor = '#ec4899';
                  const purpleColor = '#c084fc';
                  const cyanColor = '#38bdf8';

                  // Animated discharge loop dash offset
                  const loopDashOffset = isScrOn ? -(animOffset * 1.5) : 0;

                  return (
                    <g>
                      {/* Top Status & Mode Banner */}
                      <g transform="translate(130, 8)">
                        <rect x="0" y="0" width="460" height="26" fill="rgba(15, 23, 42, 0.92)" stroke={isScrOn ? '#10b981' : isClosed ? '#f59e0b' : '#ef4444'} strokeWidth="1.5" rx="6" />
                        <circle cx="16" cy="13" r="5" fill={isScrOn ? '#10b981' : isClosed ? '#f59e0b' : '#ef4444'} />
                        <text x="28" y="17" fill={isScrOn ? '#10b981' : isClosed ? '#f59e0b' : '#ef4444'} fontSize="9.5" fontWeight="900">
                          {isScrOn
                            ? `⚡ SCR ON (VAK=1.2V) • SNUBBER DISCHARGING (Ipk=${currentP4ObsRow.iDischargePeakA}A) • LOAD IL=${currentP4ObsRow.iLoadA}A`
                            : isClosed
                            ? `🔒 FORWARD BLOCKING • CAP CHARGED TO Vs=${p4Vs}V (dv/dt limited to ${currentP4ObsRow.dvDtVoltsPerUs}V/µs)`
                            : `⏸️ MAIN SWITCH S OPEN • CIRCUIT DE-ENERGIZED (0V)`}
                        </text>
                      </g>

                      {/* 1. VARIABLE DC POWER SUPPLY (Vs) */}
                      <g
                        onClick={() => setP4ActiveProbe(p4ActiveProbe === 'Vs' ? 'all' : 'Vs')}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Vertical voltage arrow line */}
                        <line x1="68" y1="225" x2="68" y2="85" stroke={cyanColor} strokeWidth="2" />
                        <polygon points="63,90 68,76 73,90" fill={cyanColor} />
                        <polygon points="63,220 68,234 73,220" fill={cyanColor} />
                        
                        {/* Terminal Nodes */}
                        <circle cx="95" cy="70" r="5.5" fill="#0f172a" stroke={cyanColor} strokeWidth="2.5" />
                        <text x="88" y="58" fill="#10b981" fontSize="14" fontWeight="900">+</text>
                        
                        <circle cx="95" cy="240" r="5.5" fill="#0f172a" stroke={cyanColor} strokeWidth="2.5" />
                        <text x="89" y="258" fill="#ef4444" fontSize="16" fontWeight="900">-</text>
                        
                        {/* Vs Label and Voltage Tag */}
                        <text x="36" y="152" fill={cyanColor} fontSize="16" fontWeight="900">Vs</text>
                        <rect x="24" y="162" width="62" height="20" fill="rgba(56,189,248,0.25)" stroke={cyanColor} strokeWidth="1.5" rx="4" />
                        <text x="28" y="176" fill="#fff" fontSize="10.5" fontWeight="900">{p4Vs} V</text>
                        <text x="18" y="196" fill="#94a3b8" fontSize="8" fontWeight="600">Variable DC</text>
                      </g>

                      {/* Main Power Rail from Vs+ to Switch S */}
                      <line x1="100" y1="70" x2="165" y2="70" stroke={isClosed ? activeColor : inactiveColor} strokeWidth="2.5" />

                      {/* 2. MAIN POWER SWITCH S */}
                      <g
                        onClick={() => {
                          setP4SwitchClosed(!p4SwitchClosed);
                          setP4ActiveProbe('Switch');
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <circle cx="165" cy="70" r="4.5" fill="#0f172a" stroke="#fff" strokeWidth="2" />
                        <circle cx="215" cy="70" r="4.5" fill="#0f172a" stroke="#fff" strokeWidth="2" />
                        
                        {/* Switch Blade Arm */}
                        {isClosed ? (
                          <line x1="165" y1="70" x2="215" y2="70" stroke="#10b981" strokeWidth="3.5" strokeLinecap="round" />
                        ) : (
                          <line x1="165" y1="70" x2="202" y2="45" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                        )}
                        
                        <text x="182" y="40" fill="#fff" fontSize="15" fontWeight="900">S</text>
                        <rect x="156" y="82" width="68" height="17" fill={isClosed ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'} stroke={isClosed ? '#10b981' : '#ef4444'} strokeWidth="1" rx="3" />
                        <text x="160" y="94" fill={isClosed ? '#10b981' : '#ef4444'} fontSize="8" fontWeight="900">
                          {isClosed ? 'CLOSED (ON)' : 'OPEN (OFF)'}
                        </text>
                      </g>

                      {/* Wire from Switch to Junction Node J1 */}
                      <line x1="215" y1="70" x2="280" y2="70" stroke={isClosed ? activeColor : inactiveColor} strokeWidth="2.5" />
                      <circle cx="280" cy="70" r="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />

                      {/* Snubber Branch: Up from J1 to top parallel rail */}
                      <line x1="280" y1="70" x2="280" y2="25" stroke={isClosed ? purpleColor : inactiveColor} strokeWidth="2.5" />
                      <line x1="280" y1="25" x2="315" y2="25" stroke={isClosed ? purpleColor : inactiveColor} strokeWidth="2.5" />

                      {/* 3. SNUBBER RESISTOR R */}
                      <g
                        onClick={() => setP4ActiveProbe(p4ActiveProbe === 'Resistor' ? 'all' : 'Resistor')}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Resistor Zigzag Symbol */}
                        <path
                          d="M 315 25 L 322 17 L 330 33 L 338 17 L 346 33 L 354 17 L 360 25"
                          fill="none"
                          stroke={purpleColor}
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                        />
                        <text x="332" y="10" fill="#c084fc" fontSize="15" fontWeight="900">R</text>
                        <text x="320" y="44" fill="#a855f7" fontSize="9" fontWeight="800">{p4RSnubber} Ω</text>
                      </g>

                      {/* Wire between Resistor R and Capacitor C */}
                      <line x1="360" y1="25" x2="415" y2="25" stroke={isClosed ? purpleColor : inactiveColor} strokeWidth="2.5" />

                      {/* 4. SNUBBER CAPACITOR C */}
                      <g
                        onClick={() => setP4ActiveProbe(p4ActiveProbe === 'Capacitor' ? 'all' : 'Capacitor')}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Capacitor Parallel Plates */}
                        <line x1="415" y1="13" x2="415" y2="37" stroke={purpleColor} strokeWidth="3" />
                        <line x1="423" y1="13" x2="423" y2="37" stroke={purpleColor} strokeWidth="3" />
                        <line x1="423" y1="25" x2="475" y2="25" stroke={isClosed ? purpleColor : inactiveColor} strokeWidth="2.5" />
                        
                        <text x="414" y="9" fill="#c084fc" fontSize="15" fontWeight="900">C</text>
                        <text x="408" y="46" fill="#a855f7" fontSize="9" fontWeight="800">{p4CSnubber} µF</text>
                      </g>

                      {/* Snubber Branch: Down to Junction Node J2 */}
                      <line x1="475" y1="25" x2="475" y2="70" stroke={isClosed ? purpleColor : inactiveColor} strokeWidth="2.5" />
                      <circle cx="475" cy="70" r="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />

                      {/* 5. THYRISTOR / SCR (CENTER RAIL) */}
                      <g
                        onClick={() => {
                          setP4ScrTriggered(!p4ScrTriggered);
                          setP4ActiveProbe('SCR');
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Main Line from J1 to SCR Anode */}
                        <line x1="280" y1="70" x2="345" y2="70" stroke={isScrOn ? activeColor : (isClosed ? highVoltColor : inactiveColor)} strokeWidth="2.5" />
                        
                        {/* SCR Triangle Body */}
                        <polygon
                          points="345,54 345,86 381,70"
                          fill={isScrOn ? '#064e3b' : '#0f172a'}
                          stroke={isScrOn ? '#10b981' : '#f59e0b'}
                          strokeWidth="2.5"
                          filter={isScrOn ? 'url(#glow-green)' : undefined}
                        />
                        {/* SCR Cathode Line Bar */}
                        <line x1="381" y1="54" x2="381" y2="86" stroke={isScrOn ? '#10b981' : '#f59e0b'} strokeWidth="3" />
                        
                        {/* SCR Gate Terminal Wire */}
                        <line x1="365" y1="77" x2="388" y2="105" stroke={isScrOn ? '#10b981' : '#f59e0b'} strokeWidth="2" />
                        <circle cx="390" cy="107" r="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
                        <text x="398" y="111" fill="#f59e0b" fontSize="10" fontWeight="800">Gate (G)</text>
                        
                        {/* Anode & Cathode Labels */}
                        <text x="325" y="64" fill="#94a3b8" fontSize="9" fontWeight="700">A</text>
                        <text x="388" y="64" fill="#94a3b8" fontSize="9" fontWeight="700">K</text>
                        
                        {/* SCR Status Badge */}
                        <rect x="335" y="118" width="90" height="18" fill={isScrOn ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.25)'} stroke={isScrOn ? '#10b981' : '#f59e0b'} strokeWidth="1" rx="4" />
                        <text x="340" y="130" fill={isScrOn ? '#10b981' : '#f59e0b'} fontSize="8" fontWeight="900">
                          {isScrOn ? 'SCR ON (1.2V)' : 'SCR BLOCKING'}
                        </text>
                      </g>

                      {/* Wire from SCR Cathode to J2 */}
                      <line x1="381" y1="70" x2="475" y2="70" stroke={isScrOn ? activeColor : inactiveColor} strokeWidth="2.5" />

                      {/* 6. DISCHARGE CURRENT LOOP (EXACT MATCH AS PER CIRCUIT IMAGE) */}
                      <g
                        onClick={() => setP4ActiveProbe('DischargeLoop')}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Curved Elliptical Loop Trajectory Arc */}
                        <path
                          d="M 450 44 C 450 58 310 58 295 44 C 285 32 385 32 444 43"
                          fill="none"
                          stroke={isScrOn ? '#ec4899' : '#a855f7'}
                          strokeWidth="2.5"
                          strokeDasharray={isScrOn ? '6 4' : '4 3'}
                          strokeDashoffset={loopDashOffset}
                        />
                        {/* Looping Arrow Head */}
                        <polygon
                          points="440,39 453,44 441,49"
                          fill={isScrOn ? '#ec4899' : '#a855f7'}
                        />
                        {/* Loop Text Annotations */}
                        <text x="500" y="44" fill="#f43f5e" fontSize="14" fontWeight="900" letterSpacing="0.3px">
                          Discharge
                        </text>
                        <text x="500" y="60" fill="#f43f5e" fontSize="14" fontWeight="900" letterSpacing="0.3px">
                          Current
                        </text>
                        <line x1="495" y1="50" x2="453" y2="45" stroke="#f43f5e" strokeWidth="1.5" />
                        
                        {isScrOn && (
                          <text x="500" y="74" fill="#fbbf24" fontSize="8" fontWeight="800">
                            Ipk = {(p4Vs / p4RSnubber).toFixed(1)}A (τ={(p4RSnubber * p4CSnubber).toFixed(1)}µs)
                          </text>
                        )}
                      </g>

                      {/* Wire from J2 to Load */}
                      <line x1="475" y1="70" x2="575" y2="70" stroke={isScrOn ? activeColor : inactiveColor} strokeWidth="2.5" />
                      <line x1="575" y1="70" x2="575" y2="105" stroke={isScrOn ? activeColor : inactiveColor} strokeWidth="2.5" />

                      {/* 7. LOAD COMPONENT */}
                      <g
                        onClick={() => setP4ActiveProbe(p4ActiveProbe === 'Load' ? 'all' : 'Load')}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Load Box outline */}
                        <rect
                          x="560"
                          y="105"
                          width="30"
                          height="85"
                          fill={isScrOn ? '#1e293b' : '#0f172a'}
                          stroke="#ec4899"
                          strokeWidth="2.5"
                          rx="2"
                        />
                        <text x="485" y="145" fill="#fff" fontSize="16" fontWeight="900">Load</text>
                        <text x="480" y="162" fill="#ec4899" fontSize="10" fontWeight="700">RL ({p4RLoad} Ω)</text>
                        
                        {isScrOn && (
                          <g>
                            <text x="480" y="176" fill="#10b981" fontSize="9" fontWeight="800">
                              VL = {currentP4ObsRow.vLoad} V
                            </text>
                            <text x="480" y="188" fill="#10b981" fontSize="9" fontWeight="800">
                              IL = {currentP4ObsRow.iLoadA} A
                            </text>
                          </g>
                        )}
                      </g>

                      {/* Load to Ground Return Rail */}
                      <line x1="575" y1="190" x2="575" y2="240" stroke={isScrOn ? activeColor : inactiveColor} strokeWidth="2.5" />
                      <line x1="575" y1="240" x2="95" y2="240" stroke={isScrOn ? activeColor : inactiveColor} strokeWidth="2.5" />

                      {/* Current Flow Direction Animated Particles */}
                      {showCurrentFlow && isScrOn && (
                        <g>
                          {/* Main Loop current particles */}
                          <circle cx={95 + ((animOffset * 1.6) % 180)} cy="70" r="3.5" fill="#a7f3d0" />
                          <circle cx={280 + ((animOffset * 1.6) % 195)} cy="70" r="3.5" fill="#a7f3d0" />
                          <circle cx="575" cy={105 + ((animOffset * 1.2) % 85)} r="3.5" fill="#a7f3d0" />
                          <circle cx={575 - ((animOffset * 2.0) % 480)} cy="240" r="3.5" fill="#a7f3d0" />
                          
                          {/* Snubber discharge loop particles */}
                          <circle cx={475 - ((animOffset * 1.5) % 160)} cy="25" r="3" fill="#fbcfe8" />
                        </g>
                      )}

                      {/* DMM Probes Active Markers */}
                      {p4DmmActive && (
                        <g>
                          <rect x="235" y="168" width="175" height="28" fill="rgba(15,23,42,0.95)" stroke="#f59e0b" strokeWidth="1.5" rx="5" />
                          <text x="242" y="181" fill="#f59e0b" fontSize="8.5" fontWeight="900">
                            📟 DMM VAK: {currentP4ObsRow.vAk} V ({isScrOn ? 'ON' : 'BLOCKING'})
                          </text>
                          <text x="242" y="192" fill="#38bdf8" fontSize="7.5">
                            Snubber Cap VC: {currentP4ObsRow.vCapacitor} V | Idisch: {currentP4ObsRow.iDischargePeakA} A
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })()}
                </svg>
              </div>

            {/* REAL-TIME COMPONENT ACTIVITY HUD CARD (PRACTICAL 4 FOCUS - ALL 6 COMPONENTS LIVE) */}
            {selectedPracticalNo === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Top Live Matrix Header with Key Protection Dynamics */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🔬 ALL COMPONENTS LIVE OUTPUT MEASUREMENT MATRIX (MSBTE ATE PRACTICAL 4)</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', fontSize: '0.68rem', background: 'rgba(15,23,42,0.8)', padding: '3px 8px', borderRadius: '6px', border: '1px solid rgba(192,132,252,0.3)' }}>
                    <span style={{ color: '#38bdf8' }}>⚡ Peak Supply: <strong>{currentP4ObsRow.vPeak} V</strong></span>
                    <span style={{ color: '#ec4899' }}>⏱️ Rise Time (tr): <strong>{currentP4ObsRow.riseTimeUs} µs</strong></span>
                    <span style={{ color: '#fbbf24' }}>📈 (dv/dt)max: <strong>{currentP4ObsRow.dvDtVoltsPerUs} V/µs</strong></span>
                    <span style={{ color: '#f43f5e' }}>💥 Ipk(dis): <strong>{currentP4ObsRow.iDischargePeakA} A</strong></span>
                  </div>
                </div>

                {/* 6 Comprehensive Component Live Output Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
                  {/* Card 1: Variable DC Power Supply Vs */}
                  <div
                    onClick={() => setP4ActiveProbe('Vs')}
                    style={{
                      padding: '8px 10px',
                      background: p4ActiveProbe === 'Vs' ? 'rgba(56,189,248,0.2)' : '#090d16',
                      border: p4ActiveProbe === 'Vs' ? '2px solid #38bdf8' : '1px solid rgba(56,189,248,0.3)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#38bdf8', fontSize: '0.72rem' }}>⚡ Supply (Vs)</span>
                      <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '3px', background: p4SwitchClosed ? '#10b981' : '#ef4444', color: '#fff', fontWeight: 900 }}>
                        {p4SwitchClosed ? 'ACTIVE' : 'OFF'}
                      </span>
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#fff', margin: '4px 0 2px 0' }}>
                      {p4Vs} V <span style={{ fontSize: '0.65rem', color: '#38bdf8', fontWeight: 700 }}>(Peak: {currentP4ObsRow.vPeak}V)</span>
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#94a3b8', lineHeight: 1.3 }}>
                      Isource: <strong style={{ color: '#38bdf8' }}>{currentP4ObsRow.iSupplyA} A</strong><br />
                      Pin: <strong style={{ color: '#38bdf8' }}>{(p4Vs * currentP4ObsRow.iSupplyA).toFixed(2)} W</strong>
                    </div>
                  </div>

                  {/* Card 2: Main Switch S */}
                  <div
                    onClick={() => setP4ActiveProbe('Switch')}
                    style={{
                      padding: '8px 10px',
                      background: p4ActiveProbe === 'Switch' ? 'rgba(16,185,129,0.2)' : '#090d16',
                      border: p4ActiveProbe === 'Switch' ? '2px solid #10b981' : '1px solid rgba(16,185,129,0.3)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#10b981', fontSize: '0.72rem' }}>🔘 Switch (S)</span>
                      <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '3px', background: p4SwitchClosed ? '#10b981' : '#ef4444', color: '#fff', fontWeight: 900 }}>
                        {p4SwitchClosed ? 'CLOSED' : 'OPEN'}
                      </span>
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: p4SwitchClosed ? '#10b981' : '#ef4444', margin: '4px 0 2px 0' }}>
                      {p4SwitchClosed ? '0.00 V Drop' : `${currentP4ObsRow.vPeak} V (Open)`}
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#94a3b8', lineHeight: 1.3 }}>
                      Iswitch: <strong style={{ color: '#10b981' }}>{currentP4ObsRow.iSupplyA} A</strong><br />
                      Status: <strong style={{ color: '#e2e8f0' }}>{p4SwitchClosed ? 'Conducting' : 'Isolated'}</strong>
                    </div>
                  </div>

                  {/* Card 3: Snubber Resistor R */}
                  <div
                    onClick={() => setP4ActiveProbe('Resistor')}
                    style={{
                      padding: '8px 10px',
                      background: p4ActiveProbe === 'Resistor' ? 'rgba(245,158,11,0.2)' : '#090d16',
                      border: p4ActiveProbe === 'Resistor' ? '2px solid #f59e0b' : '1px solid rgba(245,158,11,0.3)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#f59e0b', fontSize: '0.72rem' }}>🛡️ Snubber R</span>
                      <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '3px', background: '#f59e0b', color: '#000', fontWeight: 900 }}>
                        {p4RSnubber} Ω
                      </span>
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#f59e0b', margin: '4px 0 2px 0' }}>
                      Ipk = {currentP4ObsRow.iDischargePeakA} A
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#94a3b8', lineHeight: 1.3 }}>
                      VR Peak: <strong style={{ color: '#f59e0b' }}>{currentP4ObsRow.vPeak} V</strong><br />
                      di/dt limit: <strong style={{ color: '#f59e0b' }}>{currentP4ObsRow.diDtMaxAmpsPerUs} A/µs</strong>
                    </div>
                  </div>

                  {/* Card 4: Snubber Capacitor C */}
                  <div
                    onClick={() => setP4ActiveProbe('Capacitor')}
                    style={{
                      padding: '8px 10px',
                      background: p4ActiveProbe === 'Capacitor' ? 'rgba(192,132,252,0.2)' : '#090d16',
                      border: p4ActiveProbe === 'Capacitor' ? '2px solid #c084fc' : '1px solid rgba(192,132,252,0.3)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#c084fc', fontSize: '0.72rem' }}>🔋 Snubber C</span>
                      <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '3px', background: '#c084fc', color: '#000', fontWeight: 900 }}>
                        {p4CSnubber} µF
                      </span>
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#c084fc', margin: '4px 0 2px 0' }}>
                      tr = {currentP4ObsRow.riseTimeUs} µs
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#94a3b8', lineHeight: 1.3 }}>
                      VC Peak: <strong style={{ color: '#c084fc' }}>{currentP4ObsRow.vPeak} V</strong> | dv/dt: <strong style={{ color: '#c084fc' }}>{currentP4ObsRow.dvDtVoltsPerUs} V/µs</strong><br />
                      Energy: <strong style={{ color: '#c084fc' }}>{currentP4ObsRow.energyStoredMilliJoules} mJ</strong>
                    </div>
                  </div>

                  {/* Card 5: Thyristor / SCR */}
                  <div
                    onClick={() => setP4ActiveProbe('SCR')}
                    style={{
                      padding: '8px 10px',
                      background: p4ActiveProbe === 'SCR' ? 'rgba(236,72,153,0.2)' : '#090d16',
                      border: p4ActiveProbe === 'SCR' ? '2px solid #ec4899' : '1px solid rgba(236,72,153,0.3)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#ec4899', fontSize: '0.72rem' }}>⚡ SCR Thyristor</span>
                      <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '3px', background: p4ScrTriggered && p4SwitchClosed ? '#10b981' : '#f59e0b', color: '#000', fontWeight: 900 }}>
                        {p4ScrTriggered && p4SwitchClosed ? 'ON (1.2V)' : 'OFF (BLOCK)'}
                      </span>
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#ec4899', margin: '4px 0 2px 0' }}>
                      VAK = {currentP4ObsRow.vAk} V <span style={{ fontSize: '0.65rem', color: '#f59e0b', fontWeight: 700 }}>(Peak: {currentP4ObsRow.vPeak}V)</span>
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#94a3b8', lineHeight: 1.3 }}>
                      IA Total: <strong style={{ color: '#ec4899' }}>{(currentP4ObsRow.iLoadA + (p4ScrTriggered && p4SwitchClosed ? currentP4ObsRow.iDischargePeakA : 0)).toFixed(2)} A</strong><br />
                      Gate: <strong style={{ color: '#e2e8f0' }}>{p4ScrTriggered ? 'Triggered (Active)' : '0V Hold (Block)'}</strong>
                    </div>
                  </div>

                  {/* Card 6: Load RL */}
                  <div
                    onClick={() => setP4ActiveProbe('Load')}
                    style={{
                      padding: '8px 10px',
                      background: p4ActiveProbe === 'Load' ? 'rgba(16,185,129,0.2)' : '#090d16',
                      border: p4ActiveProbe === 'Load' ? '2px solid #10b981' : '1px solid rgba(16,185,129,0.3)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#10b981', fontSize: '0.72rem' }}>📦 Load (RL)</span>
                      <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '3px', background: '#10b981', color: '#000', fontWeight: 900 }}>
                        {p4RLoad} Ω
                      </span>
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#10b981', margin: '4px 0 2px 0' }}>
                      VL = {currentP4ObsRow.vLoad} V <span style={{ fontSize: '0.65rem', color: '#38bdf8', fontWeight: 700 }}>(Peak: {Math.max(0, currentP4ObsRow.vPeak - 1.2).toFixed(1)}V)</span>
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#94a3b8', lineHeight: 1.3 }}>
                      IL: <strong style={{ color: '#10b981' }}>{currentP4ObsRow.iLoadA} A</strong><br />
                      PLoad: <strong style={{ color: '#10b981' }}>{currentP4ObsRow.powerLoadWatts} W</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* REAL-TIME COMPONENT ACTIVITY HUD CARD (PRACTICAL 2 FOCUS) */}
            {selectedPracticalNo === 2 && (() => {
              const instantVin = params.vinPeak * Math.sin(animOffset * 0.08);
              const isP2Positive = instantVin > p2VbeCutoff;
              const isP2Negative = instantVin < -p2VbeCutoff;
              const isP2Deadzone = p2Mode === 'classB' && !isP2Positive && !isP2Negative;

              const isQ1Active = p2Mode === 'classAB' ? instantVin > -0.05 : isP2Positive;
              const isQ2Active = p2Mode === 'classAB' ? instantVin < 0.05 : isP2Negative;

              return (
                <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr', gap: '8px', fontSize: '0.72rem' }}>
                  {/* Q1 Activity Status */}
                  <div style={{ padding: '6px 8px', background: isQ1Active ? 'rgba(244, 63, 94, 0.15)' : 'rgba(30, 41, 59, 0.4)', border: `1px solid ${isQ1Active ? '#f43f5e' : 'var(--border-color)'}`, borderRadius: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: isQ1Active ? '#f43f5e' : 'var(--text-muted)' }}>Q1 (2N3904 NPN)</span>
                      <span style={{ fontSize: '0.66rem', padding: '1px 5px', borderRadius: '3px', background: isQ1Active ? '#f43f5e' : '#334155', color: '#fff', fontWeight: 900 }}>
                        {isQ1Active ? 'ACTIVE' : 'OFF'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.3 }}>
                      {isQ1Active ? `Conducting +Vcc power into load (Vbe = +${instantVin.toFixed(2)}V > 0.7V).` : 'Base reverse biased (Cutoff). Zero collector current.'}
                    </p>
                  </div>

                  {/* Q2 Activity Status */}
                  <div style={{ padding: '6px 8px', background: isQ2Active ? 'rgba(74, 222, 128, 0.15)' : 'rgba(30, 41, 59, 0.4)', border: `1px solid ${isQ2Active ? '#4ade80' : 'var(--border-color)'}`, borderRadius: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: isQ2Active ? '#4ade80' : 'var(--text-muted)' }}>Q2 (2N3906 PNP)</span>
                      <span style={{ fontSize: '0.66rem', padding: '1px 5px', borderRadius: '3px', background: isQ2Active ? '#4ade80' : '#334155', color: isQ2Active ? '#000' : '#fff', fontWeight: 900 }}>
                        {isQ2Active ? 'ACTIVE' : 'OFF'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.3 }}>
                      {isQ2Active ? `Sinking load current to Ground (Vbe = ${instantVin.toFixed(2)}V < -0.7V).` : 'Base reverse biased (Cutoff). Zero collector current.'}
                    </p>
                  </div>

                  {/* C1 & C2 Coupling Caps */}
                  <div style={{ padding: '6px 8px', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: '6px' }}>
                    <span style={{ fontWeight: 800, color: '#38bdf8', display: 'block' }}>C1 & C2 (1µF Caps)</span>
                    <p style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.3 }}>
                      {isQ1Active ? 'C1 passes +AC cycle to Q1 base.' : (isQ2Active ? 'C2 passes -AC cycle to Q2 base.' : 'Blocking DC while waiting for Vin threshold.')}
                    </p>
                  </div>

                  {/* C3 Output Cap */}
                  <div style={{ padding: '6px 8px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '6px' }}>
                    <span style={{ fontWeight: 800, color: '#f59e0b', display: 'block' }}>C3 (100µF Output)</span>
                    <p style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.3 }}>
                      {isQ1Active ? 'Charging from Q1 output.' : (isQ2Active ? 'Discharging through Q2.' : 'Holding DC charge.')}
                    </p>
                  </div>

                  {/* RL Output Load */}
                  <div style={{ padding: '6px 8px', background: isP2Deadzone ? 'rgba(245, 158, 11, 0.15)' : 'rgba(244, 63, 94, 0.15)', border: `1px solid ${isP2Deadzone ? '#f59e0b' : '#f43f5e'}`, borderRadius: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: isP2Deadzone ? '#f59e0b' : '#f43f5e' }}>RL ({p2Rout}Ω Load)</span>
                      <span style={{ fontSize: '0.66rem', padding: '1px 5px', borderRadius: '3px', background: isP2Deadzone ? '#f59e0b' : '#f43f5e', color: isP2Deadzone ? '#000' : '#fff', fontWeight: 900 }}>
                        {isP2Deadzone ? '0V NOTCH' : (isQ1Active ? '+Vo DRIVE' : '-Vo SINK')}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.3 }}>
                      {isP2Deadzone ? 'Zero output voltage (Crossover Notch).' : `Driving ${instantVin > 0 ? 'positive' : 'negative'} half cycle.`}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* Circuit Current Legend & Ammeter Summary HUD (Practical 1) */}
            {selectedPracticalNo === 1 && (
              <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '10px', fontSize: '0.74rem' }}>
                <div style={{ padding: '6px 10px', background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.3)', borderRadius: '6px' }}>
                  <span style={{ color: 'var(--accent-rose)', fontWeight: 700, display: 'block' }}>🔴 Collector Current Ic</span>
                  <strong style={{ fontSize: '0.95rem', color: '#fff' }}>{iCollectorMa} mA</strong>
                  <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', display: 'block' }}>Ic = β × Ib = {iCollectorMa}mA</span>
                </div>

                <div style={{ padding: '6px 10px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '6px' }}>
                  <span style={{ color: 'var(--accent-amber)', fontWeight: 700, display: 'block' }}>🟡 Base Bias Current Ib</span>
                  <strong style={{ fontSize: '0.95rem', color: '#fff' }}>{iBaseUa} µA</strong>
                  <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', display: 'block' }}>Ib = Ic / β</span>
                </div>

                <div style={{ padding: '6px 10px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '6px' }}>
                  <span style={{ color: 'var(--accent-emerald)', fontWeight: 700, display: 'block' }}>🟢 Emitter Current Ie</span>
                  <strong style={{ fontSize: '0.95rem', color: '#fff' }}>{iEmitterMa} mA</strong>
                  <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', display: 'block' }}>Ie = Ic + Ib = (Ve / RE)</span>
                </div>

                <div style={{ padding: '6px 10px', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: '6px' }}>
                  <span style={{ color: 'var(--accent-cyan)', fontWeight: 700, display: 'block' }}>⚡ Q-Point Bias (VCEQ)</span>
                  <strong style={{ fontSize: '0.95rem', color: '#fff' }}>{metrics.vCeq} V</strong>
                  <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', display: 'block' }}>Centered at VCC/2 ({((Number(metrics.vCeq) / params.vcc) * 100).toFixed(0)}%)</span>
                </div>
              </div>
            )}

            {/* Parameter Adjustment Sliders (Only for Class A Practical 1) */}
            {selectedPracticalNo === 1 && (
              <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                    VCC Supply: <strong style={{ color: 'var(--accent-cyan)' }}>{params.vcc} V</strong>
                  </label>
                  <input
                    type="range"
                    min={5}
                    max={24}
                    value={params.vcc}
                    onChange={(e) => setParams({ ...params, vcc: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                    Input Vi Peak: <strong style={{ color: 'var(--accent-cyan)' }}>{params.vinPeak} V</strong>
                  </label>
                  <input
                    type="range"
                    min={0.1}
                    max={2.0}
                    step={0.05}
                    value={params.vinPeak}
                    onChange={(e) => setParams({ ...params, vinPeak: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                    Load Resistance (RL): <strong style={{ color: 'var(--accent-cyan)' }}>{params.rLoad} Ω</strong>
                  </label>
                  <input
                    type="range"
                    min={50}
                    max={1000}
                    step={10}
                    value={params.rLoad}
                    onChange={(e) => setParams({ ...params, rLoad: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                    Gain β (hFE): <strong style={{ color: 'var(--accent-cyan)' }}>{params.beta || 100}</strong>
                  </label>
                  <input
                    type="range"
                    min={30}
                    max={300}
                    step={10}
                    value={params.beta || 100}
                    onChange={(e) => setParams({ ...params, beta: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WAVEFORMS & TRANSISTOR CHARACTERISTICS — Live from circuit parameters */}
        {activeTab === 'waveforms' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto' }}>

            {/* Live status badge */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '6px 12px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)', borderRadius: '8px', fontSize: '0.74rem', color: '#4ade80', fontWeight: 700 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80', display: 'inline-block', boxShadow: '0 0 6px #4ade80', animation: 'pulse 1.5s infinite' }} />
                {selectedPracticalNo === 4
                  ? `⚡ LIVE 4-CHANNEL DSO — SCR RC Snubber Transient Response & Protection Dynamics`
                  : `⚡ LIVE DSO — All waveform panels update instantly from circuit sliders (Vcc=${params.vcc}V, Vi=${params.vinPeak}V, RL=${params.rLoad}Ω, β=${params.beta||100})`}
              </div>
              {selectedPracticalNo === 4 && (
                <div style={{ display: 'flex', gap: '8px', fontSize: '0.7rem' }}>
                  <span style={{ color: '#38bdf8' }}>Vpeak: <strong>{currentP4ObsRow.vPeak} V</strong></span>
                  <span style={{ color: '#ec4899' }}>Rise Time tr: <strong>{currentP4ObsRow.riseTimeUs} µs</strong></span>
                  <span style={{ color: '#fbbf24' }}>dv/dt: <strong>{currentP4ObsRow.dvDtVoltsPerUs} V/µs</strong></span>
                  <span style={{ color: '#f43f5e' }}>Idisch(pk): <strong>{currentP4ObsRow.iDischargePeakA} A</strong></span>
                </div>
              )}
            </div>

            {selectedPracticalNo === 4 ? (
              /* PRACTICAL 4: 4-CHANNEL DSO OSCILLOSCOPE FOR SCR RC SNUBBER TRANSIENT PROTECTION */
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '12px' }}>
                {/* Left Panel: Digital Storage Oscilloscope (DSO-4000) Screen */}
                <div style={{ background: '#020617', borderRadius: '10px', padding: '12px', border: '1.5px solid #0284c7', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
                  {/* DSO Header & Status Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', paddingBottom: '6px', borderBottom: '1px solid #1e293b', fontSize: '0.76rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ background: '#0284c7', color: '#fff', fontSize: '0.65rem', fontWeight: 900, padding: '2px 6px', borderRadius: '4px', letterSpacing: '0.5px' }}>
                        DSO-4000
                      </span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                        🖥️ Quad Channel Scope — Snubber Switching Transient & Discharge Pulse
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(34,197,94,0.15)', color: '#4ade80', fontSize: '0.66rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', border: '1px solid rgba(34,197,94,0.3)' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80', animation: 'pulse 1s infinite' }} />
                        TRIGGERED
                      </span>
                      <button
                        onClick={() => setIsLiveAnim(!isLiveAnim)}
                        style={{ background: isLiveAnim ? 'rgba(34,197,94,0.15)' : 'var(--bg-card)', border: `1px solid ${isLiveAnim ? '#4ade80' : 'var(--border-color)'}`, color: isLiveAnim ? '#4ade80' : 'var(--text-primary)', borderRadius: '4px', padding: '2px 8px', fontSize: '0.68rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                      >
                        {isLiveAnim ? <Pause size={10} /> : <Play size={10} />}
                        <span>{isLiveAnim ? 'Pause' : 'Run'}</span>
                      </button>
                    </div>
                  </div>

                  {/* DSO CRT Grid Display Screen */}
                  <div style={{ position: 'relative', background: '#020914', borderRadius: '6px', border: '1px solid #1e293b', overflow: 'hidden' }}>
                    {/* DSO Top On-Screen Display (OSD) Header Info */}
                    <div style={{ position: 'absolute', top: 6, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', fontSize: '0.64rem', fontFamily: 'monospace', zIndex: 10, pointerEvents: 'none' }}>
                      <span style={{ color: '#38bdf8', fontWeight: 700, background: 'rgba(2,9,20,0.85)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(56,189,248,0.3)' }}>
                        CH1: Vs = {currentP4ObsRow.vPeak}V (Peak)
                      </span>
                      <span style={{ color: '#f59e0b', fontWeight: 700, background: 'rgba(2,9,20,0.85)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(245,158,11,0.3)' }}>
                        CH2: VAK = {currentP4ObsRow.vAk}V (tr = {currentP4ObsRow.riseTimeUs}µs)
                      </span>
                      <span style={{ color: '#ec4899', fontWeight: 700, background: 'rgba(2,9,20,0.85)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(236,72,153,0.3)' }}>
                        CH3: Idisch = {currentP4ObsRow.iDischargePeakA}A pk
                      </span>
                      <span style={{ color: '#10b981', fontWeight: 700, background: 'rgba(2,9,20,0.85)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(16,185,129,0.3)' }}>
                        CH4: VL = {currentP4ObsRow.vLoad}V
                      </span>
                    </div>

                    {(() => {
                      const dsoW = 540;
                      const dsoH = 220;
                      const pX = 35;
                      const pY = 25;
                      const maxV = Math.max(10, p4Vs * 1.15);
                      const maxI = Math.max(1, currentP4ObsRow.iDischargePeakA * 1.25);
                      const tMaxUs = 150;

                      const toX = (tUs: number) => pX + (tUs / tMaxUs) * (dsoW - 2 * pX);
                      const toYVolt = (v: number) => dsoH - pY - (v / maxV) * (dsoH - 2 * pY);
                      const toYCurr = (iA: number) => dsoH - pY - (iA / maxI) * (dsoH - 2 * pY);

                      // Build SVG paths for the 4 scope channels
                      const ch1VsPts: string[] = [];
                      const ch2VAkPts: string[] = [];
                      const ch3IdischPts: string[] = [];
                      const ch4VLoadPts: string[] = [];

                      p4WavePoints.forEach((pt, idx) => {
                        const x = toX(pt.timeUs);
                        ch1VsPts.push(`${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${toYVolt(pt.vs).toFixed(1)}`);
                        ch2VAkPts.push(`${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${toYVolt(pt.vAk).toFixed(1)}`);
                        ch3IdischPts.push(`${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${toYCurr(pt.iDischarge).toFixed(1)}`);
                        ch4VLoadPts.push(`${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${toYVolt(pt.vLoad).toFixed(1)}`);
                      });

                      // 10% and 90% Rise Time Thresholds for CH2 (VAK)
                      const v10 = 0.1 * p4Vs;
                      const v90 = 0.9 * p4Vs;
                      const t10 = -currentP4ObsRow.tauChargeUs * Math.log(1 - 0.1);
                      const t90 = -currentP4ObsRow.tauChargeUs * Math.log(1 - 0.9);

                      return (
                        <svg width="100%" height="200" viewBox={`0 0 ${dsoW} ${dsoH}`}>
                          <defs>
                            <pattern id="snubberDsoGrid" width="36" height="28" patternUnits="userSpaceOnUse">
                              <path d="M 36 0 L 0 0 0 28" fill="none" stroke="#0f2139" strokeWidth="0.8" />
                              <circle cx="18" cy="14" r="0.8" fill="#1e3a5f" />
                            </pattern>
                          </defs>

                          {/* CRT Screen Background & Grid */}
                          <rect x={pX} y={pY} width={dsoW - 2 * pX} height={dsoH - 2 * pY} fill="#020914" />
                          <rect x={pX} y={pY} width={dsoW - 2 * pX} height={dsoH - 2 * pY} fill="url(#snubberDsoGrid)" stroke="#1e3a5f" strokeWidth="1" />

                          {/* Zero Axis Line */}
                          <line x1={pX} y1={dsoH - pY} x2={dsoW - pX} y2={dsoH - pY} stroke="#334155" strokeWidth={1.5} />

                          {/* 10% and 90% Voltage Levels for Rise Time Measurement */}
                          <line x1={pX} y1={toYVolt(v10)} x2={dsoW - pX} y2={toYVolt(v10)} stroke="#ec4899" strokeWidth={0.8} strokeDasharray="3 3" opacity={0.6} />
                          <line x1={pX} y1={toYVolt(v90)} x2={dsoW - pX} y2={toYVolt(v90)} stroke="#ec4899" strokeWidth={0.8} strokeDasharray="3 3" opacity={0.6} />
                          <text x={pX + 4} y={toYVolt(v10) - 2} fill="#ec4899" fontSize="7" fontFamily="monospace">10% ({v10.toFixed(0)}V)</text>
                          <text x={pX + 4} y={toYVolt(v90) - 2} fill="#ec4899" fontSize="7" fontFamily="monospace">90% ({v90.toFixed(0)}V)</text>

                          {/* Rise Time tr Visual Cursors */}
                          {t90 <= tMaxUs && (
                            <g>
                              {/* Vertical cursor at 10% rise */}
                              <line x1={toX(t10)} y1={pY} x2={toX(t10)} y2={dsoH - pY} stroke="#ec4899" strokeWidth={1.2} strokeDasharray="4 2" />
                              {/* Vertical cursor at 90% rise */}
                              <line x1={toX(t90)} y1={pY} x2={toX(t90)} y2={dsoH - pY} stroke="#ec4899" strokeWidth={1.2} strokeDasharray="4 2" />
                              {/* Horizontal Dimension Arrow for Rise Time */}
                              <line x1={toX(t10)} y1={toYVolt(v90) + 14} x2={toX(t90)} y2={toYVolt(v90) + 14} stroke="#ec4899" strokeWidth={1.5} />
                              <rect x={toX((t10 + t90) / 2) - 34} y={toYVolt(v90) + 7} width="68" height="14" rx="3" fill="#020914" stroke="#ec4899" strokeWidth={1} />
                              <text x={toX((t10 + t90) / 2)} y={toYVolt(v90) + 17} textAnchor="middle" fill="#ec4899" fontSize="8" fontWeight="900" fontFamily="monospace">
                                tr={currentP4ObsRow.riseTimeUs}µs
                              </text>
                            </g>
                          )}

                          {/* CH1: Step Supply Vs (Cyan dashed) */}
                          <path d={ch1VsPts.join(' ')} fill="none" stroke="#38bdf8" strokeWidth={1.5} strokeDasharray="6 3" />

                          {/* CH2: SCR Anode-Cathode Voltage VAK (Amber solid) */}
                          <path d={ch2VAkPts.join(' ')} fill="none" stroke="#f59e0b" strokeWidth={2.8} filter="drop-shadow(0 0 3px rgba(245,158,11,0.6))" />

                          {/* CH3: Snubber Discharge Current i_discharge (Pink solid) */}
                          <path d={ch3IdischPts.join(' ')} fill="none" stroke="#ec4899" strokeWidth={2.5} filter="drop-shadow(0 0 3px rgba(236,72,153,0.6))" />

                          {/* CH4: Load Voltage VL (Emerald green) */}
                          <path d={ch4VLoadPts.join(' ')} fill="none" stroke="#10b981" strokeWidth={1.8} strokeDasharray="4 2" />

                          {/* Peak Voltage Marker Annotation */}
                          <circle cx={toX(45)} cy={toYVolt(p4Vs)} r="4" fill="#38bdf8" stroke="#fff" strokeWidth={1.5} />
                          <text x={toX(45) + 6} y={toYVolt(p4Vs) - 4} fill="#38bdf8" fontSize="8" fontWeight="800" fontFamily="monospace">
                            Vpeak = {currentP4ObsRow.vPeak}V
                          </text>

                          {/* Peak Discharge Current Pulse Marker */}
                          {p4ScrTriggered && (
                            <g>
                              <circle cx={toX(50.5)} cy={toYCurr(currentP4ObsRow.iDischargePeakA)} r="4" fill="#ec4899" stroke="#fff" strokeWidth={1.5} />
                              <text x={toX(50.5) + 6} y={toYCurr(currentP4ObsRow.iDischargePeakA) + 3} fill="#ec4899" fontSize="8" fontWeight="800" fontFamily="monospace">
                                Ipk = {currentP4ObsRow.iDischargePeakA}A
                              </text>
                            </g>
                          )}
                        </svg>
                      );
                    })()}

                    {/* DSO Bottom Measurements Bar */}
                    <div style={{ position: 'absolute', bottom: 4, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', fontSize: '0.64rem', fontFamily: 'monospace', color: '#94a3b8', background: 'rgba(2,9,20,0.85)', padding: '2px 6px', borderRadius: '3px', borderTop: '1px solid #1e293b' }}>
                      <span>⚡ Peak Voltage: <strong style={{ color: '#38bdf8' }}>{currentP4ObsRow.vPeak} V</strong></span>
                      <span>⏱️ Rise Time (10-90%): <strong style={{ color: '#ec4899' }}>{currentP4ObsRow.riseTimeUs} µs</strong></span>
                      <span>📈 dv/dt: <strong style={{ color: '#fbbf24' }}>{currentP4ObsRow.dvDtVoltsPerUs} V/µs</strong></span>
                      <span>💥 Peak Discharge Ipk: <strong style={{ color: '#f43f5e' }}>{currentP4ObsRow.iDischargePeakA} A</strong></span>
                    </div>
                  </div>
                </div>

                {/* Right Panel: Quantitative Snubber & SCR Transient Protection Analysis */}
                <div style={{ background: '#020617', borderRadius: '10px', padding: '12px', border: '1px solid rgba(192,132,252,0.4)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🔬 TRANSIENT SNUBBER &amp; SCR PROTECTION ANALYSIS</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    <div style={{ background: 'rgba(56,189,248,0.08)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(56,189,248,0.2)' }}>
                      <strong style={{ color: '#38bdf8' }}>1. Peak Voltage (Vpeak):</strong>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>Vs = {p4Vs} V</span>
                        <strong style={{ color: '#fff' }}>Vpeak = {currentP4ObsRow.vPeak} V</strong>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(236,72,153,0.08)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(236,72,153,0.2)' }}>
                      <strong style={{ color: '#ec4899' }}>2. Voltage Rise Time (tr, 10% to 90%):</strong>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>tr = 2.2 × (RL + R) × C</span>
                        <strong style={{ color: '#ec4899' }}>{currentP4ObsRow.riseTimeUs} µs</strong>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(245,158,11,0.08)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(245,158,11,0.2)' }}>
                      <strong style={{ color: '#f59e0b' }}>3. Max Rate of Voltage Rise (dv/dt)max:</strong>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>(dv/dt) = 0.632 × Vs / τcharge</span>
                        <strong style={{ color: '#f59e0b' }}>{currentP4ObsRow.dvDtVoltsPerUs} V/µs</strong>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(244,63,94,0.08)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(244,63,94,0.2)' }}>
                      <strong style={{ color: '#f43f5e' }}>4. Peak Snubber Discharge Current (Idisch,pk):</strong>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>Ipk = (Vs - VF) / R ≈ Vs / R</span>
                        <strong style={{ color: '#f43f5e' }}>{currentP4ObsRow.iDischargePeakA} A</strong>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(16,185,129,0.08)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(16,185,129,0.2)' }}>
                      <strong style={{ color: '#10b981' }}>5. Snubber Time Constants:</strong>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>τcharge = (RL+R)·C</span>
                        <strong style={{ color: '#10b981' }}>{currentP4ObsRow.tauChargeUs} µs</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>τdischarge = R·C</span>
                        <strong style={{ color: '#10b981' }}>{currentP4ObsRow.tauDischargeUs} µs</strong>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(192,132,252,0.08)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(192,132,252,0.2)' }}>
                      <strong style={{ color: '#c084fc' }}>6. Stored Energy &amp; di/dt Suppression:</strong>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>E = ½ C Vs²</span>
                        <strong style={{ color: '#c084fc' }}>{currentP4ObsRow.energyStoredMilliJoules} mJ</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                        <span>(di/dt)max = Ipk / τdis</span>
                        <strong style={{ color: '#c084fc' }}>{currentP4ObsRow.diDtMaxAmpsPerUs} A/µs</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* PRACTICAL 1, 2, 3: ANALOG POWER AMPLIFIER WAVEFORMS & DSO */
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {/* Panel 1: Digital Storage Oscilloscope (DSO) Screen Interface */}
                <div style={{ background: '#020617', borderRadius: '10px', padding: '12px', border: selectedPracticalNo === 2 && p2Mode === 'classB' ? '1.5px solid #f59e0b' : '1.5px solid #0284c7', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
                  {/* DSO Header & Status Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', paddingBottom: '6px', borderBottom: '1px solid #1e293b', fontSize: '0.76rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ background: '#0284c7', color: '#fff', fontSize: '0.65rem', fontWeight: 900, padding: '2px 6px', borderRadius: '4px', letterSpacing: '0.5px' }}>
                        DSO-2000
                      </span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                        🖥️ Dual Channel Scope — Sine Input vs Output Waveform
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(34,197,94,0.15)', color: '#4ade80', fontSize: '0.66rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', border: '1px solid rgba(34,197,94,0.3)' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80', animation: 'pulse 1s infinite' }} />
                        RUN / TRIG'D
                      </span>
                      <button
                        onClick={() => setIsLiveAnim(!isLiveAnim)}
                        style={{ background: isLiveAnim ? 'rgba(34,197,94,0.15)' : 'var(--bg-card)', border: `1px solid ${isLiveAnim ? '#4ade80' : 'var(--border-color)'}`, color: isLiveAnim ? '#4ade80' : 'var(--text-primary)', borderRadius: '4px', padding: '2px 8px', fontSize: '0.68rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                      >
                        {isLiveAnim ? <Pause size={10} /> : <Play size={10} />}
                        <span>{isLiveAnim ? 'Pause' : 'Run'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Practical 2 DSO Mode Switcher Toolbar */}
                  {selectedPracticalNo === 2 && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: p2Mode === 'classB' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(34, 197, 94, 0.15)', border: `1px solid ${p2Mode === 'classB' ? '#f59e0b' : '#22c55e'}`, borderRadius: '6px', padding: '4px 8px', marginBottom: '6px', fontSize: '0.72rem' }}>
                      <span style={{ color: p2Mode === 'classB' ? '#fbbf24' : '#4ade80', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {p2Mode === 'classB' ? '⚠️ CLASS B DSO: Crossover Notch Visible (|Vin| < 0.70V)' : '🛡️ CLASS AB DSO: Diode Bias Offset Active (Clean Sine Wave)'}
                      </span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          onClick={() => { setP2Mode('classB'); setParams(p => ({ ...p, vBias: 0.0 })); }}
                          style={{ padding: '2px 8px', borderRadius: '4px', border: `1px solid ${p2Mode === 'classB' ? '#fbbf24' : 'var(--border-color)'}`, background: p2Mode === 'classB' ? '#fbbf24' : 'var(--bg-card)', color: p2Mode === 'classB' ? '#000' : 'var(--text-secondary)', fontSize: '0.67rem', fontWeight: 800, cursor: 'pointer' }}
                        >
                          ⚡ Class B (Notched)
                        </button>
                        <button
                          onClick={() => { setP2Mode('classAB'); setParams(p => ({ ...p, vBias: p2VbeCutoff })); }}
                          style={{ padding: '2px 8px', borderRadius: '4px', border: `1px solid ${p2Mode === 'classAB' ? '#4ade80' : 'var(--border-color)'}`, background: p2Mode === 'classAB' ? '#4ade80' : 'var(--bg-card)', color: p2Mode === 'classAB' ? '#000' : 'var(--text-secondary)', fontSize: '0.67rem', fontWeight: 800, cursor: 'pointer' }}
                        >
                          🛡️ Class AB (Clean)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* DSO CRT Grid Display Screen */}
                  <div style={{ position: 'relative', background: '#020914', borderRadius: '6px', border: '1px solid #1e293b', overflow: 'hidden' }}>
                    {/* DSO Top On-Screen Display (OSD) Header Info */}
                    <div style={{ position: 'absolute', top: 6, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', fontFamily: 'monospace', zIndex: 10, pointerEvents: 'none' }}>
                      <span style={{ color: '#22d3ee', fontWeight: 700, background: 'rgba(2,9,20,0.85)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(34,211,238,0.3)' }}>
                        CH1: 1.00V/div (Sine In: {(params.vinPeak * 2).toFixed(2)}Vpp)
                      </span>
                      <span style={{ color: '#f43f5e', fontWeight: 700, background: 'rgba(2,9,20,0.85)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(244,63,94,0.3)' }}>
                        CH2: 2.00V/div (Output: {(metrics.vOutPeak * 2).toFixed(2)}Vpp)
                      </span>
                      <span style={{ color: '#94a3b8', background: 'rgba(2,9,20,0.85)', padding: '1px 5px', borderRadius: '3px' }}>
                        TB: 250µs/div
                      </span>
                    </div>

                    <svg width="100%" height="165" viewBox={`0 0 ${svgW} ${svgH}`}>
                      <defs>
                        {/* Subdivided DSO Screen Grid */}
                        <pattern id="dsoGrid" width="40" height="35" patternUnits="userSpaceOnUse">
                          <path d="M 40 0 L 0 0 0 35" fill="none" stroke="#0f2139" strokeWidth="0.8"/>
                          <circle cx="20" cy="17.5" r="0.8" fill="#1e3a5f" />
                        </pattern>
                      </defs>
                      <rect x={pad} y={pad} width={svgW - 2*pad} height={svgH - 2*pad} fill="#020914" />
                      <rect x={pad} y={pad} width={svgW - 2*pad} height={svgH - 2*pad} fill="url(#dsoGrid)" stroke="#1e3a5f" strokeWidth="1" />

                      {/* DSO Zero Axis Line */}
                      <line x1={pad} y1={svgH/2} x2={svgW-pad} y2={svgH/2} stroke="#334155" strokeWidth={1.5} strokeDasharray="6 3" />

                      {/* Deadband region highlight band for Class B crossover distortion */}
                      {selectedPracticalNo === 2 && p2Mode === 'classB' && (
                        <g>
                          {/* Upper cutoff threshold +Vbe (0.7V) */}
                          <line
                            x1={pad}
                            y1={svgH / 2 - (p2VbeCutoff / (params.vcc * 0.6)) * (svgH / 2 - pad)}
                            x2={svgW - pad}
                            y2={svgH / 2 - (p2VbeCutoff / (params.vcc * 0.6)) * (svgH / 2 - pad)}
                            stroke="#fbbf24"
                            strokeWidth={1.2}
                            strokeDasharray="4 2"
                          />
                          {/* Lower cutoff threshold -Vbe (-0.7V) */}
                          <line
                            x1={pad}
                            y1={svgH / 2 + (p2VbeCutoff / (params.vcc * 0.6)) * (svgH / 2 - pad)}
                            x2={svgW - pad}
                            y2={svgH / 2 + (p2VbeCutoff / (params.vcc * 0.6)) * (svgH / 2 - pad)}
                            stroke="#fbbf24"
                            strokeWidth={1.2}
                            strokeDasharray="4 2"
                          />
                          {/* Shaded deadband band */}
                          <rect
                            x={pad}
                            y={svgH / 2 - (p2VbeCutoff / (params.vcc * 0.6)) * (svgH / 2 - pad)}
                            width={svgW - 2 * pad}
                            height={(p2VbeCutoff / (params.vcc * 0.6)) * (svgH - 2 * pad) * 2}
                            fill="rgba(245, 158, 11, 0.22)"
                          />
                          {/* DSO On-Screen Measurement Cursor Banner */}
                          <rect x={svgW / 2 - 140} y={svgH / 2 - 11} width={280} height={22} rx={4} fill="#030914" stroke="#fbbf24" strokeWidth={1} />
                          <text x={svgW / 2} y={svgH / 2 + 4} textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontWeight="900" fontFamily="monospace">
                            ⚡ CURSOR A-B: ΔV = 1.40V | CH2 NOTCH (Q1 &amp; Q2 OFF)
                          </text>
                        </g>
                      )}

                      {/* CH1 Input Sine Wave — Glowing dashed Cyan */}
                      <path d={buildTimeDomainPath('vIn')} fill="none" stroke="#22d3ee" strokeWidth={2} strokeDasharray="7 4" filter="drop-shadow(0 0 3px #22d3ee)" />

                      {/* CH2 Output Waveform — Glowing solid Rose/Pink with crossover notch */}
                      <path d={buildTimeDomainPath('vOut')} fill="none" stroke="#f43f5e" strokeWidth={3} strokeLinecap="round" filter="drop-shadow(0 0 4px #f43f5e)" />
                    </svg>

                    {/* DSO Bottom On-Screen Display (OSD) Footer Measurements */}
                    <div style={{ position: 'absolute', bottom: 4, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', fontSize: '0.64rem', fontFamily: 'monospace', color: '#94a3b8', background: 'rgba(2,9,20,0.85)', padding: '2px 6px', borderRadius: '3px', borderTop: '1px solid #1e293b' }}>
                      <span>CH1: <strong style={{ color: '#22d3ee' }}>Sine Wave ({params.vinPeak.toFixed(2)}V pk)</strong></span>
                      <span>CH2: <strong style={{ color: '#f43f5e' }}>{selectedPracticalNo === 2 && p2Mode === 'classB' ? 'Notched Output' : 'Clean Output'} ({metrics.vOutPeak.toFixed(2)}V pk)</strong></span>
                      <span>Freq: <strong style={{ color: '#4ade80' }}>1.00 kHz</strong></span>
                      <span>THD: <strong style={{ color: selectedPracticalNo === 2 && p2Mode === 'classB' ? '#fbbf24' : '#4ade80' }}>{selectedPracticalNo === 2 && p2Mode === 'classB' ? '4.8%' : '0.2%'}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Panel 2: Vo vs Vi Voltage Transfer Characteristic or Ic vs Vce */}
                <div style={{ background: '#020617', borderRadius: '10px', padding: '12px', border: selectedPracticalNo === 2 ? '1px solid rgba(245,158,11,0.5)' : '1px solid rgba(74,222,128,0.3)' }}>
                  {selectedPracticalNo === 2 ? (
                    <>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: p2Mode === 'classB' ? '#fbbf24' : '#4ade80' }}>
                          ⚡ Transfer Characteristic: Output Vo (V) vs Sine Wave Input Vi (V)
                        </span>
                        <span style={{ fontSize: '0.68rem', padding: '2px 7px', background: p2Mode === 'classB' ? 'rgba(245,158,11,0.15)' : 'rgba(34,197,94,0.15)', border: `1px solid ${p2Mode === 'classB' ? '#f59e0b' : '#22c55e'}`, borderRadius: '4px', color: p2Mode === 'classB' ? '#fbbf24' : '#4ade80', fontWeight: 700 }}>
                          {p2Mode === 'classB' ? 'Class B Deadband (-0.7V to +0.7V)' : 'Class AB Linear Pre-Biased'}
                        </span>
                      </div>

                      {(() => {
                        const viMax = Math.max(2.5, params.vinPeak * 1.2);
                        const voMax = Math.max(5.0, metrics.vOutPeak * 1.2);
                        const W2 = 285, H2 = 145, px2 = 32, py2 = 14;
                        const toX2 = (vi: number) => px2 + ((vi + viMax) / (2 * viMax)) * (W2 - px2 - 10);
                        const toY2 = (vo: number) => H2 / 2 - (vo / voMax) * (H2 / 2 - py2);

                        // Build Class B transfer path with deadband flat segment at 0V
                        const ptsClassB: string[] = [];
                        const ptsClassAB: string[] = [];
                        const numPts = 100;
                        for (let i = 0; i <= numPts; i++) {
                          const vi = -viMax + (i / numPts) * (2 * viMax);
                          // Class B: deadband when |vi| < p2VbeCutoff
                          let voB = 0;
                          if (vi > p2VbeCutoff) voB = Math.min(params.vcc - 1, params.gain * (vi - p2VbeCutoff));
                          else if (vi < -p2VbeCutoff) voB = Math.max(-(params.vcc - 1), params.gain * (vi + p2VbeCutoff));

                          // Class AB: continuous linear response
                          const voAB = Math.min(params.vcc - 0.8, Math.max(-(params.vcc - 0.8), params.gain * vi));

                          ptsClassB.push(`${i === 0 ? 'M' : 'L'} ${toX2(vi).toFixed(1)} ${toY2(voB).toFixed(1)}`);
                          ptsClassAB.push(`${i === 0 ? 'M' : 'L'} ${toX2(vi).toFixed(1)} ${toY2(voAB).toFixed(1)}`);
                        }

                        // Current instantaneous operating point from animation
                        const curVi = wavePoints.length > 0 ? wavePoints[wavePoints.length - 1].vIn : 0;
                        const curVo = wavePoints.length > 0 ? wavePoints[wavePoints.length - 1].vOut : 0;

                        return (
                          <svg width="100%" height="150" viewBox={`0 0 ${W2} ${H2}`}>
                            {/* Grid */}
                            <line x1={px2} y1={H2/2} x2={W2-10} y2={H2/2} stroke="#334155" strokeWidth={1} />
                            <line x1={W2/2+10} y1={py2} x2={W2/2+10} y2={H2-py2} stroke="#334155" strokeWidth={1} />

                            {/* Deadband region shaded box on X-axis */}
                            {p2Mode === 'classB' && (
                              <g>
                                <rect
                                  x={toX2(-p2VbeCutoff)}
                                  y={py2}
                                  width={toX2(p2VbeCutoff) - toX2(-p2VbeCutoff)}
                                  height={H2 - 2 * py2}
                                  fill="rgba(245, 158, 11, 0.16)"
                                  stroke="rgba(245, 158, 11, 0.4)"
                                  strokeDasharray="3 2"
                                />
                                <text x={W2/2+10} y={py2+10} textAnchor="middle" fill="#fbbf24" fontSize="7.5" fontWeight="800">
                                  Deadband: -{p2VbeCutoff}V to +{p2VbeCutoff}V
                                </text>
                              </g>
                            )}

                            {/* Axes labels */}
                            <text x={W2-25} y={H2/2 - 4} fill="#94a3b8" fontSize="7.5" fontWeight="700">Vi (V)</text>
                            <text x={W2/2+14} y={py2 + 2} fill="#94a3b8" fontSize="7.5" fontWeight="700">+Vo</text>
                            <text x={W2/2+14} y={H2 - py2 - 2} fill="#94a3b8" fontSize="7.5" fontWeight="700">-Vo</text>

                            {/* Class AB Reference curve (Dashed green) */}
                            <path d={ptsClassAB.join(' ')} fill="none" stroke="#22c55e" strokeWidth={1.5} strokeDasharray="4 3" opacity={p2Mode === 'classAB' ? 1.0 : 0.4} />

                            {/* Class B Transfer curve (Solid Amber / Pink) */}
                            <path d={ptsClassB.join(' ')} fill="none" stroke={p2Mode === 'classB' ? '#f59e0b' : '#38bdf8'} strokeWidth={2.8} strokeLinecap="round" />

                            {/* Live operating point tracking dot */}
                            <circle cx={toX2(curVi)} cy={toY2(curVo)} r="7" fill="none" stroke="#f43f5e" strokeWidth={1.5}>
                              <animate attributeName="r" values="4;9;4" dur="1.5s" repeatCount="indefinite" />
                            </circle>
                            <circle cx={toX2(curVi)} cy={toY2(curVo)} r="4" fill="#f43f5e" />
                            <text x={Math.min(toX2(curVi) + 6, W2 - 75)} y={Math.max(toY2(curVo) - 6, py2 + 10)} fill="#f43f5e" fontSize="7.5" fontWeight="800">
                              ({curVi.toFixed(2)}V, {curVo.toFixed(2)}V)
                            </text>

                            {/* Legend */}
                            <line x1={px2+2} y1={H2-4} x2={px2+22} y2={H2-4} stroke="#f59e0b" strokeWidth={2} />
                            <text x={px2+25} y={H2-2} fill="#f59e0b" fontSize="7.5">Class B Notched</text>
                            <line x1={px2+105} y1={H2-4} x2={px2+125} y2={H2-4} stroke="#22c55e" strokeWidth={1.5} strokeDasharray="3 2" />
                            <text x={px2+128} y={H2-2} fill="#22c55e" fontSize="7.5">Class AB Linear</text>
                          </svg>
                        );
                      })()}
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>📈 Output Characteristics: Ic (mA) vs Vce (V)</span>
                        <span style={{ fontSize: '0.68rem', padding: '2px 7px', background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.4)', borderRadius: '4px', color: '#fbbf24' }}>
                          Ib family • DC Load Line • Live Q
                        </span>
                      </div>
                      {(() => {
                        const beta = params.beta || 100;
                        const vcc = params.vcc;
                        const rL = params.rLoad;
                        const icSat = (vcc / rL) * 1000; // mA — Ic when Vce=0
                        const vCeq = metrics.vCeq;
                        const iCq = metrics.iCqMa;
                        const ibQua = (iCq / beta) * 1000; // µA — base current at Q-point
                        // Ib steps: build 6 equally spaced curves around Q-point
                        const ibStep = Math.max(8, Math.round(ibQua / 3));
                        const ibLevels = [ibStep, ibStep*2, ibStep*3, ibStep*4, ibStep*5, ibStep*6];
                        const vceMax = vcc * 1.1;
                        const icMax = icSat * 1.3;
                        const W = 285, H = 145, px = 32, py = 12;
                        const toX = (v: number) => px + (v / vceMax) * (W - px - 8);
                        const toY = (i: number) => H - py - (i / icMax) * (H - py - 8);
                        const colors = ['#22d3ee','#34d399','#a78bfa','#fb923c','#f472b6','#38bdf8'];

                        return (
                          <svg width="100%" height="150" viewBox={`0 0 ${W} ${H}`}>
                            {/* Grid lines */}
                            {[0.25,0.5,0.75,1.0].map(frac => (
                              <g key={`g${frac}`}>
                                <line x1={px} y1={toY(icMax*frac)} x2={W-8} y2={toY(icMax*frac)} stroke="#1e293b" strokeWidth={0.7} strokeDasharray="3 3"/>
                                <text x={1} y={toY(icMax*frac)+3} fill="#475569" fontSize="7">{(icMax*frac).toFixed(0)}</text>
                                <line x1={toX(vceMax*frac)} y1={py} x2={toX(vceMax*frac)} y2={H-py} stroke="#1e293b" strokeWidth={0.7} strokeDasharray="3 3"/>
                                <text x={toX(vceMax*frac)-5} y={H-py+10} fill="#475569" fontSize="7">{(vceMax*frac).toFixed(1)}</text>
                              </g>
                            ))}
                            {/* Axes */}
                            <line x1={px} y1={py} x2={px} y2={H-py} stroke="#64748b" strokeWidth={1.5}/>
                            <line x1={px} y1={H-py} x2={W-8} y2={H-py} stroke="#64748b" strokeWidth={1.5}/>
                            <text x={1} y={py+5} fill="var(--accent-cyan)" fontSize="8" fontWeight="700">Ic</text>
                            <text x={1} y={py+13} fill="var(--accent-cyan)" fontSize="7">mA</text>
                            <text x={W-35} y={H-py+11} fill="var(--accent-cyan)" fontSize="8" fontWeight="700">Vce (V)</text>
                            {/* Ib curves */}
                            {ibLevels.map((ibUa, idx) => {
                              const icActive = (ibUa / 1000) * beta; // mA
                              const pts: string[] = [];
                              for (let i = 0; i <= 50; i++) {
                                const v = (i / 50) * vceMax;
                                const ic = icActive * (1 - Math.exp(-v / 0.25)) + icActive * 0.03 * (v / vceMax);
                                pts.push(`${i===0?'M':'L'} ${toX(v).toFixed(1)} ${toY(Math.min(ic, icMax*0.97)).toFixed(1)}`);
                              }
                              const icEnd = Math.min((ibUa/1000)*beta, icMax*0.93);
                              return (
                                <g key={ibUa}>
                                  <path d={pts.join(' ')} fill="none" stroke={colors[idx%colors.length]} strokeWidth={1.8} opacity={0.88}/>
                                  <text x={W-50} y={toY(icEnd)+3} fill={colors[idx%colors.length]} fontSize="7" fontWeight="700">Ib={ibUa}µA</text>
                                </g>
                              );
                            })}
                            {/* DC Load Line */}
                            <line x1={toX(0)} y1={toY(icSat)} x2={toX(vcc)} y2={toY(0)} stroke="#f43f5e" strokeWidth={2} strokeDasharray="5 3" opacity={0.9}/>
                            <text x={toX(vcc)-2} y={toY(0)-4} fill="#f43f5e" fontSize="7.5" fontWeight="700">{vcc}V</text>
                            <text x={toX(0)+2} y={toY(icSat)-3} fill="#f43f5e" fontSize="7.5" fontWeight="700">{icSat.toFixed(0)}mA</text>
                            {/* Q-point animated */}
                            <circle cx={toX(vCeq)} cy={toY(iCq)} r="9" fill="none" stroke="#fbbf24" strokeWidth={1.5} opacity={0.3}>
                              <animate attributeName="r" values="5;11;5" dur="2.5s" repeatCount="indefinite"/>
                              <animate attributeName="opacity" values="0.3;0.08;0.3" dur="2.5s" repeatCount="indefinite"/>
                            </circle>
                            <circle cx={toX(vCeq)} cy={toY(iCq)} r="4.5" fill="#fbbf24" stroke="#fff" strokeWidth={1.5}/>
                            <text x={toX(vCeq)+7} y={toY(iCq)-4} fill="#fbbf24" fontSize="8" fontWeight="800">Q ({vCeq.toFixed(1)}V, {iCq.toFixed(1)}mA)</text>
                            {/* Drop lines */}
                            <line x1={toX(vCeq)} y1={toY(iCq)} x2={toX(vCeq)} y2={H-py} stroke="#fbbf24" strokeWidth={0.8} strokeDasharray="3 2" opacity={0.5}/>
                            <line x1={px} y1={toY(iCq)} x2={toX(vCeq)} y2={toY(iCq)} stroke="#fbbf24" strokeWidth={0.8} strokeDasharray="3 2" opacity={0.5}/>
                          </svg>
                        );
                      })()}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Practical 2 Sinewave Input vs Output Concept Explanation Banner */}
            {selectedPracticalNo === 2 && (
              <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '10px', border: '1px solid rgba(245, 158, 11, 0.4)', fontSize: '0.78rem' }}>
                <h4 style={{ color: '#fbbf24', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>📘 Understanding Crossover Distortion: Sine Wave Input vs Output Signal</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', color: 'var(--text-secondary)' }}>
                  <div style={{ background: 'rgba(56, 189, 248, 0.08)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                    <span style={{ color: '#38bdf8', fontWeight: 700, display: 'block', marginBottom: '2px' }}>1. Sine Wave Input (Vi)</span>
                    <p>Pure AC sine wave generated by function generator. Crosses zero volts smoothly twice per cycle at 0° and 180°.</p>
                  </div>
                  <div style={{ background: 'rgba(245, 158, 11, 0.08)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                    <span style={{ color: '#fbbf24', fontWeight: 700, display: 'block', marginBottom: '2px' }}>2. Cutoff Deadband (|Vi| &lt; {p2VbeCutoff}V)</span>
                    <p>When -{p2VbeCutoff}V &le; Vi &le; +{p2VbeCutoff}V, neither NPN Q1 nor PNP Q2 can reach 0.7V VBE threshold. <strong>Both BJTs are OFF (Cutoff).</strong></p>
                  </div>
                  <div style={{ background: 'rgba(244, 63, 94, 0.08)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
                    <span style={{ color: '#f43f5e', fontWeight: 700, display: 'block', marginBottom: '2px' }}>3. Output Notch (Vo = 0V)</span>
                    <p>Output stays flat at 0V during transition, creating horizontal zero-crossing notches that generate high harmonic distortion (THD).</p>
                  </div>
                </div>
              </div>
            )}

            {/* Live Metrics Summary Bar */}
            <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
              {selectedPracticalNo === 4 ? (
                <>
                  <span>⚡ Peak Supply Vpeak: <strong style={{ color: '#38bdf8' }}>{currentP4ObsRow.vPeak} V</strong></span>
                  <span>⏱️ Rise Time tr: <strong style={{ color: '#ec4899' }}>{currentP4ObsRow.riseTimeUs} µs</strong></span>
                  <span>📈 (dv/dt)max: <strong style={{ color: '#fbbf24' }}>{currentP4ObsRow.dvDtVoltsPerUs} V/µs</strong></span>
                  <span>💥 Idisch(pk): <strong style={{ color: '#f43f5e' }}>{currentP4ObsRow.iDischargePeakA} A</strong></span>
                  <span>⏱️ τdis = R·C: <strong style={{ color: '#10b981' }}>{currentP4ObsRow.tauDischargeUs} µs</strong></span>
                  <span>🔋 Stored Energy: <strong style={{ color: '#c084fc' }}>{currentP4ObsRow.energyStoredMilliJoules} mJ</strong></span>
                </>
              ) : (
                <>
                  <span>⚡ VCEQ: <strong style={{ color: 'var(--accent-cyan)' }}>{metrics.vCeq}V</strong></span>
                  <span>⚡ ICQ: <strong style={{ color: 'var(--accent-amber)' }}>{metrics.iCqMa}mA</strong></span>
                  <span>⚡ IBQ: <strong style={{ color: '#fbbf24' }}>{((metrics.iCqMa/(params.beta||100))*1000).toFixed(1)}µA</strong></span>
                  <span>⚡ Gain Av: <strong style={{ color: 'var(--accent-cyan)' }}>{metrics.voltageGain}×</strong></span>
                  <span>⚡ η: <strong style={{ color: 'var(--accent-emerald)' }}>{metrics.efficiency}%</strong></span>
                  <span>⚡ THD: <strong style={{ color: 'var(--accent-rose)' }}>{metrics.thdPercent}%</strong></span>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MSBTE TABLE NO 1.1 / 2.1 / 3.1 OBSERVATIONS & CALCULATIONS */}
        {activeTab === 'table' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {selectedPracticalNo === 3
                    ? 'Table No. 3.1 Observation Table: Performance of Class AB Power Amplifier'
                    : selectedPracticalNo === 2
                    ? 'Table No. 2.1 Observation Table: Performance of Class B Push Pull Amplifier'
                    : 'Table No. 1.1: Performance Observations & Calculations'}
                </h3>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {selectedPracticalNo === 3
                    ? `MSBTE Formulas: Pi = Vi² / Ri (${p3Rin}Ω) • Po = Vo² / Ro (${p3Rout}Ω) • % Efficiency = (Po / Pi) · 100`
                    : selectedPracticalNo === 2
                    ? `MSBTE Formulas: Pi = Vi² / Ri (${p2Rin}Ω) • Po = Vo² / Ro (${p2Rout}Ω) • % Efficiency = (Po / Pi) · 100`
                    : 'Calculated formulas: Pac = Vo² / (2 · RL) • Pdc = Vcc · Icq • % Efficiency = (Pac / Pdc) · 100'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={selectedPracticalNo === 3 ? handleAddP3Observation : selectedPracticalNo === 2 ? handleAddP2Observation : handleAddObservation}
                  style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '0.75rem', cursor: 'pointer' }}
                >
                  + Add Live Observation Row
                </button>
                <button
                  onClick={handleExportLabReport}
                  style={{ padding: '5px 12px', borderRadius: '6px', border: '1px solid var(--accent-cyan)', background: 'rgba(56, 189, 248, 0.15)', color: 'var(--accent-cyan)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  <Download size={12} /> Export Table (.txt)
                </button>
              </div>
            </div>

            <div style={{ borderRadius: '10px', border: '1px solid var(--border-color)', overflow: 'hidden', background: 'var(--bg-panel)' }}>
              {selectedPracticalNo === 3 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', color: '#10b981', textAlign: 'center' }}>
                      <th style={{ padding: '8px' }}>Sr. No.</th>
                      <th style={{ padding: '8px' }}>Input Voltage [Vi] (V)</th>
                      <th style={{ padding: '8px' }}>Output Voltage [Vo] (V)</th>
                      <th style={{ padding: '8px' }}>Pi = Vi² / Ri (Watts)</th>
                      <th style={{ padding: '8px' }}>Po = Vo² / Ro (Watts)</th>
                      <th style={{ padding: '8px' }}>% Efficiency = (Po / Pi) · 100</th>
                      <th style={{ padding: '8px' }}>Q1 Ic Peak (mA)</th>
                      <th style={{ padding: '8px' }}>Q2 Ic Peak (mA)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p3ObsRows.map((row) => (
                      <tr key={row.srNo} style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'center' }}>
                        <td style={{ padding: '8px', fontWeight: 700 }}>{row.srNo}</td>
                        <td style={{ padding: '8px', color: '#38bdf8' }}>{row.vIn} V</td>
                        <td style={{ padding: '8px', color: '#38bdf8' }}>{row.vOut} V</td>
                        <td style={{ padding: '8px' }}>{row.pIn} W</td>
                        <td style={{ padding: '8px' }}>{row.pOut} W</td>
                        <td style={{ padding: '8px', color: '#10b981', fontWeight: 800 }}>{row.efficiency}%</td>
                        <td style={{ padding: '8px', color: '#10b981' }}>{row.icQ1Ma} mA</td>
                        <td style={{ padding: '8px', color: '#10b981' }}>{row.icQ2Ma} mA</td>
                      </tr>
                    ))}
                    <tr style={{ background: 'rgba(16, 185, 129, 0.1)', textAlign: 'center', fontWeight: 700 }}>
                      <td style={{ padding: '8px', color: '#10b981' }}>Live</td>
                      <td style={{ padding: '8px', color: '#38bdf8' }}>{currentP3ObsRow.vIn} V</td>
                      <td style={{ padding: '8px', color: '#38bdf8' }}>{currentP3ObsRow.vOut} V</td>
                      <td style={{ padding: '8px' }}>{currentP3ObsRow.pIn} W</td>
                      <td style={{ padding: '8px' }}>{currentP3ObsRow.pOut} W</td>
                      <td style={{ padding: '8px', color: '#10b981' }}>{currentP3ObsRow.efficiency}%</td>
                      <td style={{ padding: '8px' }}>{currentP3ObsRow.icQ1Ma} mA</td>
                      <td style={{ padding: '8px' }}>{currentP3ObsRow.icQ2Ma} mA</td>
                    </tr>
                  </tbody>
                </table>
              ) : selectedPracticalNo === 2 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', color: '#f43f5e', textAlign: 'center' }}>
                      <th style={{ padding: '8px' }}>Sr. No.</th>
                      <th style={{ padding: '8px' }}>Input Voltage [Vi] (V)</th>
                      <th style={{ padding: '8px' }}>Output Voltage [Vo] (V)</th>
                      <th style={{ padding: '8px' }}>Pi = Vi² / Ri (Watts)</th>
                      <th style={{ padding: '8px' }}>Po = Vo² / Ro (Watts)</th>
                      <th style={{ padding: '8px' }}>% Efficiency = (Po / Pi) · 100</th>
                      <th style={{ padding: '8px' }}>Q1 Ic Peak (mA)</th>
                      <th style={{ padding: '8px' }}>Q2 Ic Peak (mA)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p2ObsRows.map((row) => (
                      <tr key={row.srNo} style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'center' }}>
                        <td style={{ padding: '8px', fontWeight: 700 }}>{row.srNo}</td>
                        <td style={{ padding: '8px', color: '#38bdf8' }}>{row.vIn} V</td>
                        <td style={{ padding: '8px', color: '#38bdf8' }}>{row.vOut} V</td>
                        <td style={{ padding: '8px' }}>{row.pIn} W</td>
                        <td style={{ padding: '8px' }}>{row.pOut} W</td>
                        <td style={{ padding: '8px', color: '#4ade80', fontWeight: 800 }}>{row.efficiency}%</td>
                        <td style={{ padding: '8px', color: '#f43f5e' }}>{row.icQ1Ma} mA</td>
                        <td style={{ padding: '8px', color: '#4ade80' }}>{row.icQ2Ma} mA</td>
                      </tr>
                    ))}
                    <tr style={{ background: 'rgba(244, 63, 94, 0.1)', textAlign: 'center', fontWeight: 700 }}>
                      <td style={{ padding: '8px', color: '#f43f5e' }}>Live</td>
                      <td style={{ padding: '8px', color: '#38bdf8' }}>{currentP2ObsRow.vIn} V</td>
                      <td style={{ padding: '8px', color: '#38bdf8' }}>{currentP2ObsRow.vOut} V</td>
                      <td style={{ padding: '8px' }}>{currentP2ObsRow.pIn} W</td>
                      <td style={{ padding: '8px' }}>{currentP2ObsRow.pOut} W</td>
                      <td style={{ padding: '8px', color: '#4ade80' }}>{currentP2ObsRow.efficiency}%</td>
                      <td style={{ padding: '8px' }}>{currentP2ObsRow.icQ1Ma} mA</td>
                      <td style={{ padding: '8px' }}>{currentP2ObsRow.icQ2Ma} mA</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', color: 'var(--accent-cyan)', textAlign: 'center' }}>
                      <th style={{ padding: '8px' }}>Sr. No.</th>
                      <th style={{ padding: '8px' }}>Input Voltage [Vi] (V)</th>
                      <th style={{ padding: '8px' }}>Output Voltage [Vo] (V)</th>
                      <th style={{ padding: '8px' }}>Pac = Vo² / 2RL (Watts)</th>
                      <th style={{ padding: '8px' }}>Pdc = Vcc · Icq (Watts)</th>
                      <th style={{ padding: '8px' }}>% Efficiency = (Pac / Pdc) · 100</th>
                      <th style={{ padding: '8px' }}>Base Ib (µA)</th>
                      <th style={{ padding: '8px' }}>Collector Ic (mA)</th>
                      <th style={{ padding: '8px' }}>Vce (V)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {observationRows.map((row) => (
                      <tr key={row.srNo} style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'center' }}>
                        <td style={{ padding: '8px', fontWeight: 700 }}>{row.srNo}</td>
                        <td style={{ padding: '8px', color: 'var(--accent-cyan)' }}>{row.vIn} V</td>
                        <td style={{ padding: '8px', color: 'var(--accent-cyan)' }}>{row.vOut} V</td>
                        <td style={{ padding: '8px' }}>{row.pAc} W</td>
                        <td style={{ padding: '8px' }}>{row.pDc} W</td>
                        <td style={{ padding: '8px', color: 'var(--accent-emerald)', fontWeight: 800 }}>{row.efficiency}%</td>
                        <td style={{ padding: '8px', color: 'var(--accent-amber)' }}>{row.iBaseUa} µA</td>
                        <td style={{ padding: '8px', color: 'var(--accent-amber)' }}>{row.iCollectorMa} mA</td>
                        <td style={{ padding: '8px' }}>{row.vCe} V</td>
                      </tr>
                    ))}
                    {/* Current Active Live Row */}
                    <tr style={{ background: 'rgba(56, 189, 248, 0.1)', textAlign: 'center', fontWeight: 700 }}>
                      <td style={{ padding: '8px', color: 'var(--accent-cyan)' }}>Live</td>
                      <td style={{ padding: '8px', color: 'var(--accent-cyan)' }}>{currentObsRow.vIn} V</td>
                      <td style={{ padding: '8px', color: 'var(--accent-cyan)' }}>{currentObsRow.vOut} V</td>
                      <td style={{ padding: '8px' }}>{currentObsRow.pAc} W</td>
                      <td style={{ padding: '8px' }}>{currentObsRow.pDc} W</td>
                      <td style={{ padding: '8px', color: 'var(--accent-emerald)' }}>{currentObsRow.efficiency}%</td>
                      <td style={{ padding: '8px' }}>{currentObsRow.iBaseUa} µA</td>
                      <td style={{ padding: '8px' }}>{currentObsRow.iCollectorMa} mA</td>
                      <td style={{ padding: '8px' }}>{currentObsRow.vCe} V</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>

            {selectedPracticalNo === 3 && (
              <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.78rem' }}>
                <h4 style={{ color: '#10b981', marginBottom: '6px', fontWeight: 700 }}>XIII. Observations, Formulas & Calculations (MSBTE Practical No. 3 Manual Image 4)</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', color: 'var(--text-secondary)' }}>
                  <div>
                    <p><strong>Ri = {p3Rin} Ω</strong> (Input resistance measured at input of Class-AB amplifier using DMM)</p>
                    <p><strong>Ro = {p3Rout} Ω</strong> (Output resistance measured at output of Class-AB amplifier using DMM)</p>
                  </div>
                  <div>
                    <p><strong>i. Pi = Vi² / Ri =</strong> ({(10.0 * 10.0 / p3Rin).toFixed(4)} W when Vi=10V)</p>
                    <p><strong>ii. Po = Vo² / Ro =</strong> ({(5.3 * 5.3 / p3Rout).toFixed(4)} W when Vo=5.3V)</p>
                    <p><strong>iii. % Efficiency = Po / Pi * 100 =</strong> <span style={{ color: '#10b981', fontWeight: 800 }}>{p3ObsRows.find((r) => r.vIn === 10.0)?.efficiency || 50.0}%</span></p>
                  </div>
                </div>
                <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                  <span><strong>XIV. Result(s):</strong> % Efficiency = <span style={{ color: '#10b981', fontWeight: 800 }}>{p3ObsRows.find((r) => r.vIn === 10.0)?.efficiency || 50.0}%</span> (When Vi = 10 Volt)</span>
                  <span><strong>XV. Interpretation:</strong> Class AB Push-Pull provides high efficiency with zero crossover distortion due to diode pre-biasing (D1-D2).</span>
                </div>
              </div>
            )}

            {selectedPracticalNo === 2 && (
              <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.78rem' }}>
                <h4 style={{ color: '#f59e0b', marginBottom: '6px', fontWeight: 700 }}>XIII. Observations, Formulas & Calculations (MSBTE Manual Image 2)</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', color: 'var(--text-secondary)' }}>
                  <div>
                    <p><strong>Ri = {p2Rin} Ω</strong> (Input resistance measured at input of Class-B amplifier using DMM)</p>
                    <p><strong>Ro = {p2Rout} Ω</strong> (Output resistance measured at output of Class-B amplifier using DMM)</p>
                  </div>
                  <div>
                    <p><strong>i. Pi = Vi² / Ri =</strong> ({(2.0 * 2.0 / p2Rin).toFixed(4)} W when Vi=2V)</p>
                    <p><strong>ii. Po = Vo² / Ro =</strong> ({(2.6 * 2.6 / p2Rout).toFixed(4)} W when Vo=2.6V)</p>
                    <p><strong>iii. % Efficiency = Po / Pi * 100 =</strong> <span style={{ color: '#4ade80', fontWeight: 800 }}>{p2ObsRows.find((r) => r.vIn === 2.0)?.efficiency || 1149.66}%</span></p>
                  </div>
                </div>
                <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                  <span><strong>XIV. Results:</strong> % Efficiency = {p2ObsRows.find((r) => r.vIn === 2.0)?.efficiency || 1149.66}% (When Vi = 2 Volt)</span>
                  <span><strong>XV. Interpretation:</strong> Class B Push-Pull provides high power output & efficiency up to 78.5%.</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MSBTE EXPERIMENT MANUAL */}
        {activeTab === 'manual' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {selectedPracticalNo === 3 ? (
              <>
                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 700, color: '#10b981', marginBottom: '4px' }}>
                    Practical No. 3: Test the performance of Class AB power amplifier.
                  </h3>
                  <p><strong>Course:</strong> Analog Electronics (313324) • MSBTE ('K' Scheme)</p>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>I. Practical Significance</h4>
                  <p>Class AB amplifiers combine Class A and Class B to achieve an amplifier with more efficiency than Class A but with lower distortion than Class B. This is achieved by biasing both transistors so they conduct when the signal is close to zero (the point where Class B amplifiers introduce non-linearities).</p>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>II. Industry / Employer Expected Outcome(s)</h4>
                  <ul style={{ paddingLeft: '18px', margin: '4px 0 0 0' }}>
                    <li>Maintain analog electronic circuits.</li>
                    <li>Select and test relevant electronics components.</li>
                    <li>Mount the electronic component on breadboard as per circuit diagram.</li>
                  </ul>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>III & IV. Learning Outcomes</h4>
                  <p><strong>Course Level Learning Outcome:</strong> Use transistor as a Power Amplifier.</p>
                  <p style={{ marginTop: '4px' }}><strong>Laboratory Learning Outcome:</strong> Test the performance of Class AB power amplifier.</p>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>VI. Relevant Theoretical Background</h4>
                  <p>In a Class AB power amplifier, the operating point is so adjusted that the collector current flows for more than half cycle but less than the full cycle of the input signal. For Class AB operation of the amplifier, the biasing circuit is so adjusted that the operating point lies near the cut-off voltage. The input circuit is forward biased during a small portion of negative half-cycle & for the positive half cycle of the signal. Hence during a small portion of the negative half cycle, the input circuit is reverse biased and hence no collector current flows during this period.</p>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>VIII. Resources Required (MSBTE Manual Image 3)</h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', marginTop: '6px' }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', color: '#10b981' }}>
                        <th style={{ padding: '6px' }}>Sr. No.</th>
                        <th style={{ padding: '6px' }}>Name of Resource</th>
                        <th style={{ padding: '6px' }}>Suggested Broad Specification</th>
                        <th style={{ padding: '6px' }}>Quantity</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td style={{ padding: '6px' }}>1.</td><td style={{ padding: '6px' }}>Cathode Ray Oscilloscope (Analog type)</td><td style={{ padding: '6px' }}>20/30/100 MHz Frequency</td><td style={{ padding: '6px' }}>1 No.</td></tr>
                      <tr><td style={{ padding: '6px' }}>2.</td><td style={{ padding: '6px' }}>Regulated DC Power Supply</td><td style={{ padding: '6px' }}>0-30V, 2Amp SC protection Vcc=12 volt</td><td style={{ padding: '6px' }}>1 No.</td></tr>
                      <tr><td style={{ padding: '6px' }}>3.</td><td style={{ padding: '6px' }}>Function Generator</td><td style={{ padding: '6px' }}>0-2 MHz with Sine, square and triangular output</td><td style={{ padding: '6px' }}>1 No.</td></tr>
                      <tr><td style={{ padding: '6px' }}>4.</td><td style={{ padding: '6px' }}>Transistor</td><td style={{ padding: '6px' }}>N3904 (NPN), N3906 (PNP)</td><td style={{ padding: '6px' }}>1 No. each</td></tr>
                      <tr><td style={{ padding: '6px' }}>5.</td><td style={{ padding: '6px' }}>Resistors</td><td style={{ padding: '6px' }}>R1=1kΩ, R4=1kΩ, RL=100Ω</td><td style={{ padding: '6px' }}>1 No. each</td></tr>
                      <tr><td style={{ padding: '6px' }}>6.</td><td style={{ padding: '6px' }}>Capacitors</td><td style={{ padding: '6px' }}>C4=C5=10µF, C3=10µF</td><td style={{ padding: '6px' }}>1 No. each</td></tr>
                      <tr><td style={{ padding: '6px' }}>7.</td><td style={{ padding: '6px' }}>Diode</td><td style={{ padding: '6px' }}>D1=1N4148, D2=1N4148</td><td style={{ padding: '6px' }}>1 No. each</td></tr>
                      <tr><td style={{ padding: '6px' }}>8.</td><td style={{ padding: '6px' }}>Breadboard & Wires</td><td style={{ padding: '6px' }}>5.5 CM X 17CM & Teflon Wires</td><td style={{ padding: '6px' }}>1 Set</td></tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>IX. Precautions & X. Procedure</h4>
                  <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px', margin: 0 }}>
                    <li>Build circuit on breadboard as per diagram (Fig 3.2).</li>
                    <li>Set frequency and amplitude of sine wave input signal on function generator with the help of CRO.</li>
                    <li>Connect Function generator at input terminal of circuit.</li>
                    <li>Connect DC supply to the amplifier circuit.</li>
                    <li>Switch ON the DC Power Supply, function generator and CRO.</li>
                    <li>Vary the amplitude of sine waveform from function generator at different value and measure the output voltage on CRO.</li>
                    <li>Calculate the Pac, Pdc and % Efficiency using the given formula.</li>
                  </ol>
                </div>
              </>
            ) : (
              <>
                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '4px' }}>
                    Practical No.1: Test the performance of single stage Class A power amplifier
                  </h3>
                  <p><strong>Course:</strong> Analog Electronics (313324) • MSBTE ('K' Scheme)</p>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>I. Practical Significance</h4>
                  <p>Class A power amplifier is used in PA systems. It is the simplest of all power amplifier configurations with high fidelity and zero crossover distortion.</p>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>VII. Resources Required</h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', marginTop: '6px' }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', color: 'var(--accent-cyan)' }}>
                        <th style={{ padding: '6px' }}>Name of Resource</th>
                        <th style={{ padding: '6px' }}>Suggested Broad Specification</th>
                        <th style={{ padding: '6px' }}>Quantity</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ padding: '6px' }}>Cathode Ray Oscilloscope (CRO)</td>
                        <td style={{ padding: '6px' }}>20/30/100 MHz Frequency</td>
                        <td style={{ padding: '6px' }}>1 No.</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '6px' }}>Regulated DC Power Supply</td>
                        <td style={{ padding: '6px' }}>0-30V, 2Amp SC protection Vcc=12V</td>
                        <td style={{ padding: '6px' }}>1 No.</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '6px' }}>Function Generator</td>
                        <td style={{ padding: '6px' }}>0-2 MHz Sine/Square/Triangle output</td>
                        <td style={{ padding: '6px' }}>1 No.</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '6px' }}>Transistor</td>
                        <td style={{ padding: '6px' }}>SL100 / BC547 / BD115</td>
                        <td style={{ padding: '6px' }}>1 No.</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '6px' }}>Resistors & Capacitors</td>
                        <td style={{ padding: '6px' }}>R1=47kΩ, R2=33kΩ, RE=560Ω, RL=220Ω, C1=10µF, CE=47µF</td>
                        <td style={{ padding: '6px' }}>1 Set</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>IX. Procedure</h4>
                  <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <li>Build circuit on breadboard as per diagram (Fig 1.1).</li>
                    <li>Set frequency and amplitude of sine wave input signal on function generator with CRO.</li>
                    <li>Connect function generator at input terminal and DC supply to amplifier circuit.</li>
                    <li>Switch ON DC power supply, function generator, and CRO.</li>
                    <li>Vary amplitude of sine wave from function generator and measure output voltage on CRO.</li>
                    <li>Calculate Pac, Pdc, and % efficiency using given formulas.</li>
                  </ol>
                </div>
              </>
            )}
          </div>
        )}


        {/* TAB 5: MSBTE PRACTICAL RELATED QUESTIONS & ANSWERS */}
        {activeTab === 'questions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto', fontSize: '0.8rem' }}>
            <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: selectedPracticalNo === 3 ? '#10b981' : selectedPracticalNo === 2 ? '#f43f5e' : 'var(--accent-cyan)', marginBottom: '4px' }}>
                {selectedPracticalNo === 3
                  ? 'XVII. Practical Related Questions & Solutions (MSBTE Manual Page 18 Image 5)'
                  : selectedPracticalNo === 2
                  ? 'XVII. Practical Related Questions & Solutions (MSBTE Manual Image 1)'
                  : 'XVI. Practical Related Questions & Official MSBTE Solutions'}
              </h3>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Official MSBTE ('K' Scheme) practical questions and model solutions for student laboratory viva and exams.
              </p>
            </div>

            {selectedPracticalNo === 3 ? (
              <>
                {/* Practical 3 Q1 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: '#10b981', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>1. What is meant by Cross Over Distortion?</span>
                    <button
                      onClick={() => setP3QuizAnswers((prev) => ({ ...prev, 1: !prev[1] }))}
                      style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid #10b981', background: 'transparent', color: '#10b981', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      {p3QuizAnswers[1] ? 'Hide Solution' : 'Show Answer'}
                    </button>
                  </div>
                  {(p3QuizAnswers[1] ?? true) && (
                    <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      <p><strong>Answer (MSBTE Model Solution):</strong></p>
                      <p>
                        Crossover distortion is a non-linear waveform distortion occurring in Class B push-pull power amplifiers at the zero-voltage crossing transition when switching conduction from NPN (Q1) to PNP (Q2) transistors.
                      </p>
                      <p style={{ marginTop: '4px' }}>
                        Because silicon transistors require a base-emitter cut-in threshold voltage of <strong>VBE ≈ 0.6V to 0.7V</strong> to start conducting, a deadband region between -0.7V and +0.7V exists where <strong>neither transistor conducts (both in Cutoff)</strong>, causing a flat horizontal notch in the output waveform.
                      </p>
                      <p style={{ marginTop: '4px', color: '#10b981' }}>
                        <strong>In Class AB Amplifiers:</strong> Two diodes (D1, D2 1N4148) are connected in series between transistor bases. The forward voltage drop across D1+D2 provides a constant <strong>1.4V DC offset bias</strong> (2 × VBE), pre-biasing Q1 and Q2 slightly into conduction even at zero input signal. This completely eliminates crossover distortion!
                      </p>
                    </div>
                  )}
                </div>

                {/* Practical 3 Q2 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: '#10b981', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>2. State the applications of class AB Push Pull Amplifier.</span>
                    <button
                      onClick={() => setP3QuizAnswers((prev) => ({ ...prev, 2: !prev[2] }))}
                      style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid #10b981', background: 'transparent', color: '#10b981', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      {p3QuizAnswers[2] ? 'Hide Solution' : 'Show Answer'}
                    </button>
                  </div>
                  {(p3QuizAnswers[2] ?? true) && (
                    <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      <p><strong>Answer: Key Engineering Applications of Class AB Amplifiers:</strong></p>
                      <ul style={{ paddingLeft: '18px', marginTop: '4px' }}>
                        <li><strong>High-Fidelity (Hi-Fi) Audio Power Amplifiers:</strong> Used in home theater receivers, stereo systems, and musical instrument amplifiers to deliver high output power with high fidelity and zero crossover notch distortion.</li>
                        <li><strong>Public Address (PA) & Loudspeaker Driver Stages:</strong> Used as the final power amplification stage to drive 4Ω, 8Ω, or 16Ω audio speakers efficiently.</li>
                        <li><strong>Linear RF Transmitter Power Stages:</strong> Amplifies radio frequency (RF) signals in wireless communication base stations without introducing intermodulation distortion.</li>
                        <li><strong>Operational Amplifier Output Stages:</strong> Integrated inside IC op-amps (e.g., LM741, LM358, NE5532) as complementary Class AB push-pull output buffers to drive external loads.</li>
                        <li><strong>DC Motor & Servo System Drives:</strong> Provides bidirectional current drive for precise position control in robotics and industrial automation.</li>
                      </ul>
                    </div>
                  )}
                </div>

                {/* Practical 3 Q3 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: '#10b981', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>3. State the difference between a voltage and a Power amplifier.</span>
                    <button
                      onClick={() => setP3QuizAnswers((prev) => ({ ...prev, 3: !prev[3] }))}
                      style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid #10b981', background: 'transparent', color: '#10b981', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      {p3QuizAnswers[3] ? 'Hide Solution' : 'Show Answer'}
                    </button>
                  </div>
                  {(p3QuizAnswers[3] ?? true) && (
                    <div style={{ color: 'var(--text-secondary)' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', marginTop: '4px' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-panel)', color: '#10b981', textAlign: 'left' }}>
                            <th style={{ padding: '6px' }}>Parameter</th>
                            <th style={{ padding: '6px' }}>Voltage Amplifier</th>
                            <th style={{ padding: '6px' }}>Power Amplifier</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Primary Objective</td>
                            <td style={{ padding: '6px' }}>Raise signal voltage amplitude (Av)</td>
                            <td style={{ padding: '6px' }}>Deliver maximum AC power to load (Po)</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Input Signal Level</td>
                            <td style={{ padding: '6px' }}>Small signals (mV range)</td>
                            <td style={{ padding: '6px' }}>Large signals (Volts range)</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Load Resistance (RL)</td>
                            <td style={{ padding: '6px' }}>High load resistance (10kΩ - 100kΩ)</td>
                            <td style={{ padding: '6px' }}>Low load resistance (4Ω - 100Ω)</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Transistor & Package</td>
                            <td style={{ padding: '6px' }}>Small signal BJT (BC547), TO-92 plastic</td>
                            <td style={{ padding: '6px' }}>Power BJT (SL100, 2N3055), heatsink required</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Collector Efficiency (η)</td>
                            <td style={{ padding: '6px' }}>Low priority (&lt; 10%)</td>
                            <td style={{ padding: '6px' }}>High priority (50% to 78.5% in Class AB/B)</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            ) : selectedPracticalNo === 2 ? (

              <>
                {/* Practical 2 Q1 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: '#f43f5e', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Q1. What is meant by Cross Over Distortion?</span>
                    <button
                      onClick={() => setP2QuizAnswers((prev) => ({ ...prev, 1: !prev[1] }))}
                      style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid #f43f5e', background: 'transparent', color: '#f43f5e', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      {p2QuizAnswers[1] ? 'Hide Solution' : 'Show Answer'}
                    </button>
                  </div>
                  {(p2QuizAnswers[1] ?? true) && (
                    <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      <p><strong>Answer:</strong></p>
                      <p>
                        Crossover distortion is a type of non-linear waveform distortion that occurs in Class B push-pull amplifiers during the zero-crossing transition when one transistor turns OFF and the other turns ON.
                      </p>
                      <p style={{ marginTop: '4px' }}>
                        Because silicon BJTs (NPN 2N3904 and PNP 2N3906) require a minimum base-emitter cutoff threshold voltage of <strong>VBE ≈ 0.6V to 0.7V</strong> to conduct, there exists a deadband region between -0.7V and +0.7V where <strong>neither transistor conducts (both in Cutoff, IB = 0)</strong>. This causes a flat horizontal notch near the zero voltage crossing on the output waveform.
                      </p>
                    </div>
                  )}
                </div>

                {/* Practical 2 Q2 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: '#f43f5e', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Q2. State the applications of Class B Push Pull Amplifier.</span>
                    <button
                      onClick={() => setP2QuizAnswers((prev) => ({ ...prev, 2: !prev[2] }))}
                      style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid #f43f5e', background: 'transparent', color: '#f43f5e', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      {p2QuizAnswers[2] ? 'Hide Solution' : 'Show Answer'}
                    </button>
                  </div>
                  {(p2QuizAnswers[2] ?? true) && (
                    <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      <p><strong>Answer: Key Engineering Applications:</strong></p>
                      <ul style={{ paddingLeft: '18px', marginTop: '4px' }}>
                        <li><strong>Audio Power Output Stages:</strong> Used in public address (PA) systems, speakers, and audio amplifiers for driving 4Ω to 16Ω loads.</li>
                        <li><strong>RF Power Amplifiers:</strong> Used in radio transmitters and communication systems.</li>
                        <li><strong>Motor Speed Drivers & Servo Amplifiers:</strong> Used to drive current in either direction through DC motors.</li>
                        <li><strong>Portable Battery Operated Devices:</strong> Selected due to high collector efficiency (up to 78.5%) and zero idle DC power consumption.</li>
                      </ul>
                    </div>
                  )}
                </div>

                {/* Practical 2 Q3 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: '#f43f5e', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Q3. State the difference between a Voltage Amplifier and a Power Amplifier.</span>
                    <button
                      onClick={() => setP2QuizAnswers((prev) => ({ ...prev, 3: !prev[3] }))}
                      style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid #f43f5e', background: 'transparent', color: '#f43f5e', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      {p2QuizAnswers[3] ? 'Hide Solution' : 'Show Answer'}
                    </button>
                  </div>
                  {(p2QuizAnswers[3] ?? true) && (
                    <div style={{ color: 'var(--text-secondary)' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', marginTop: '4px' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-panel)', color: '#f43f5e', textAlign: 'left' }}>
                            <th style={{ padding: '6px' }}>Parameter</th>
                            <th style={{ padding: '6px' }}>Voltage Amplifier</th>
                            <th style={{ padding: '6px' }}>Power Amplifier</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Primary Objective</td>
                            <td style={{ padding: '6px' }}>Raise signal voltage amplitude (Av)</td>
                            <td style={{ padding: '6px' }}>Deliver maximum AC power to load (Po)</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Input Signal Amplitude</td>
                            <td style={{ padding: '6px' }}>Small signals (mV range)</td>
                            <td style={{ padding: '6px' }}>Large signals (Volts range)</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Load Impedance (RL)</td>
                            <td style={{ padding: '6px' }}>High load resistance (10kΩ - 100kΩ)</td>
                            <td style={{ padding: '6px' }}>Low load resistance (4Ω - 100Ω)</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Collector Efficiency (η)</td>
                            <td style={{ padding: '6px' }}>Low priority (&lt; 10%)</td>
                            <td style={{ padding: '6px' }}>High priority (up to 78.5% in Class B)</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Practical 2 Q4 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: '#f43f5e', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Q4. State the difference between an Amplifier and an Oscillator.</span>
                    <button
                      onClick={() => setP2QuizAnswers((prev) => ({ ...prev, 4: !prev[4] }))}
                      style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid #f43f5e', background: 'transparent', color: '#f43f5e', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      {p2QuizAnswers[4] ? 'Hide Solution' : 'Show Answer'}
                    </button>
                  </div>
                  {(p2QuizAnswers[4] ?? true) && (
                    <div style={{ color: 'var(--text-secondary)' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', marginTop: '4px' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-panel)', color: '#f43f5e', textAlign: 'left' }}>
                            <th style={{ padding: '6px' }}>Parameter</th>
                            <th style={{ padding: '6px' }}>Amplifier</th>
                            <th style={{ padding: '6px' }}>Oscillator</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Input Signal Required</td>
                            <td style={{ padding: '6px' }}>Requires external AC input signal</td>
                            <td style={{ padding: '6px' }}>No external AC input signal needed</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Feedback Mechanism</td>
                            <td style={{ padding: '6px' }}>Negative feedback (for stability)</td>
                            <td style={{ padding: '6px' }}>Positive feedback (Barkhausen criterion)</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Energy Conversion</td>
                            <td style={{ padding: '6px' }}>Converts DC energy to AC signal controlled by input</td>
                            <td style={{ padding: '6px' }}>Converts DC power into self-sustaining AC waveform</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Question 1 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '6px' }}>
                    Q1. List the low power transistor and high-power transistor using a datasheet.
                  </div>
                  <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    <p><strong>Answer:</strong></p>
                    <ul style={{ paddingLeft: '18px', marginTop: '4px' }}>
                      <li>
                        <strong style={{ color: 'var(--accent-amber)' }}>Low Power Transistors (Small Signal):</strong> BC547, BC548, 2N2222, BC557, C9014. These are low-current transistors used in audio preamplifiers, sensor signal conditioning, and switching circuits. (Max power dissipation PD &lt; 1W, collector current IC &lt; 500mA, TO-92 plastic package).
                      </li>
                      <li style={{ marginTop: '4px' }}>
                        <strong style={{ color: 'var(--accent-rose)' }}>High Power Transistors:</strong> 2N3055, TIP31C, BD139, SL100, BD115, TIP122. These handle large currents and voltages in power output stages and motor drives. (Max power dissipation PD &gt; 10W up to 115W, collector current IC &gt; 1.5A up to 15A, TO-3 metal can or TO-220 packages requiring heatsinks).
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Question 2 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '6px' }}>
                    Q2. List the ratings of low power transistors and high power transistors using a datasheet.
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    <p style={{ marginBottom: '6px' }}><strong>Answer: Technical Datasheet Parameter Comparison Table</strong></p>
                    <div style={{ borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-panel)', color: 'var(--accent-cyan)', textAlign: 'left' }}>
                            <th style={{ padding: '6px' }}>Datasheet Rating / Parameter</th>
                            <th style={{ padding: '6px' }}>BC547 (Low Power)</th>
                            <th style={{ padding: '6px' }}>2N3055 (High Power)</th>
                            <th style={{ padding: '6px' }}>SL100 (Medium/High Power)</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Collector-Emitter Voltage (VCEO)</td>
                            <td style={{ padding: '6px' }}>45 V</td>
                            <td style={{ padding: '6px' }}>60 V</td>
                            <td style={{ padding: '6px' }}>50 V</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Max Collector Current (IC max)</td>
                            <td style={{ padding: '6px' }}>100 mA</td>
                            <td style={{ padding: '6px' }}>15 A</td>
                            <td style={{ padding: '6px' }}>800 mA</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Max Power Dissipation (PD max)</td>
                            <td style={{ padding: '6px' }}>500 mW (0.5W)</td>
                            <td style={{ padding: '6px' }}>115 W (with sink)</td>
                            <td style={{ padding: '6px' }}>800 mW (3W with sink)</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>DC Current Gain (hFE / β)</td>
                            <td style={{ padding: '6px' }}>110 to 800</td>
                            <td style={{ padding: '6px' }}>20 to 70</td>
                            <td style={{ padding: '6px' }}>50 to 300</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Package / Case Construction</td>
                            <td style={{ padding: '6px' }}>TO-92 (Plastic)</td>
                            <td style={{ padding: '6px' }}>TO-3 (Metal Can)</td>
                            <td style={{ padding: '6px' }}>TO-39 (Metal Can)</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Question 3 */}
                <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '6px' }}>
                    Q3. Differentiate Class A, B, AB, C power amplifier.
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    <p style={{ marginBottom: '6px' }}><strong>Answer: Power Amplifier Classification Comparison Matrix</strong></p>
                    <div style={{ borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-panel)', color: 'var(--accent-cyan)', textAlign: 'left' }}>
                            <th style={{ padding: '6px' }}>Parameter</th>
                            <th style={{ padding: '6px' }}>Class A</th>
                            <th style={{ padding: '6px' }}>Class B</th>
                            <th style={{ padding: '6px' }}>Class AB</th>
                            <th style={{ padding: '6px' }}>Class C</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Operating Q-Point</td>
                            <td style={{ padding: '6px' }}>Center of Load line</td>
                            <td style={{ padding: '6px' }}>At Cutoff (IB=0)</td>
                            <td style={{ padding: '6px' }}>Slightly above Cutoff</td>
                            <td style={{ padding: '6px' }}>Deep inside Cutoff</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Conduction Angle (θ)</td>
                            <td style={{ padding: '6px' }}>360° (Full cycle)</td>
                            <td style={{ padding: '6px' }}>180° (Half cycle)</td>
                            <td style={{ padding: '6px' }}>200° to 220°</td>
                            <td style={{ padding: '6px' }}>&lt; 120° (Short pulses)</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Theoretical Max Efficiency</td>
                            <td style={{ padding: '6px' }}>25% (Direct) / 50%</td>
                            <td style={{ padding: '6px' }}>78.5%</td>
                            <td style={{ padding: '6px' }}>60% to 70%</td>
                            <td style={{ padding: '6px' }}>80% to 90%</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Distortion Level</td>
                            <td style={{ padding: '6px' }}>Minimum (High fidelity)</td>
                            <td style={{ padding: '6px' }}>Crossover distortion</td>
                            <td style={{ padding: '6px' }}>Zero crossover distortion</td>
                            <td style={{ padding: '6px' }}>High harmonic distortion</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '6px', fontWeight: 600 }}>Primary Application</td>
                            <td style={{ padding: '6px' }}>Audio Preamplifiers</td>
                            <td style={{ padding: '6px' }}>Push-Pull Output Stages</td>
                            <td style={{ padding: '6px' }}>Hi-Fi Audio Amplifiers</td>
                            <td style={{ padding: '6px' }}>RF Transmitters / Tuned</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
