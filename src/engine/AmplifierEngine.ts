import type { NodeType } from '../types/logic';

export interface PracticalAmpParams {
  type: NodeType;
  vcc: number; // VCC Supply Voltage (V), e.g. 12V
  vBias: number; // Transistor Bias Voltage (V), e.g. 0.7V
  vBiasCutoff?: number; // Transistor Vbe Cutoff Threshold (V), default 0.7V for Class B crossover deadband
  rLoad: number; // Load Resistance (Ohms), e.g. 8, 16, 100, 1000
  vinPeak: number; // Input Signal Amplitude Peak (V)
  freqHz: number; // Frequency (Hz)
  gain: number; // Desired Voltage Gain (Av)
  beta: number; // Transistor Beta / hFE (e.g., 100)
}

export interface PracticalAmpMetrics {
  vcc: number;
  rLoad: number;
  vInPeak: number;
  vOutPeak: number;
  vInRms: number;
  vOutRms: number;
  voltageGain: number; // Av
  voltageGainDb: number; // Av (dB)
  powerGainDb: number; // Ap (dB)
  pInMw: number; // Input AC Power (mW)
  pOutMw: number; // Output AC Power (mW)
  pDcMw: number; // DC Power Consumption (mW)
  pDissipationMw: number; // Transistor Heat Dissipation (mW)
  efficiency: number; // Efficiency % (eta)
  thdPercent: number; // Total Harmonic Distortion %
  vCeq: number; // DC Operating Voltage VCEQ (V)
  iCqMa: number; // DC Operating Current ICQ (mA)
  iSatMa: number; // Saturation Current IC(sat) (mA)
  conductionAngleDeg: number; // Conduction Angle (Degrees)
  harmonics: { order: number; freq: number; magnitude: number }[]; // FFT Harmonics
}

export interface WaveformPoint {
  time: number; // ms
  vIn: number; // Input Voltage (V)
  vOut: number; // Output Voltage (V)
  pwmVal?: number; // Class D PWM (V)
  iCollector?: number; // Collector Current (mA)
}

export const AMPLIFIER_LAB_SPECS: Record<string, {
  type: NodeType;
  name: string;
  classLetter: string;
  typicalEfficiency: string;
  conductionAngle: string;
  description: string;
  color: string;
  defaultParams: PracticalAmpParams;
}> = {
  AMP_CLASS_A: {
    type: 'AMP_CLASS_A',
    name: 'Class A Power Amplifier',
    classLetter: 'A',
    typicalEfficiency: '25% (Capacitive) - 50% (Transformer)',
    conductionAngle: '360° (Full Cycle)',
    description: 'Q-point biased at mid-loadline (VCC/2). Transistor conducts continuously for 360°. Maximum signal linearity with zero crossover distortion.',
    color: '#38bdf8', // Cyan
    defaultParams: {
      type: 'AMP_CLASS_A',
      vcc: 12,
      vBias: 0.7,
      rLoad: 16,
      vinPeak: 1.0,
      freqHz: 1000,
      gain: 4.0,
      beta: 100,
    },
  },
  AMP_CLASS_B: {
    type: 'AMP_CLASS_B',
    name: 'Class B Push-Pull Amplifier',
    classLetter: 'B',
    typicalEfficiency: '78.5% (Theoretical Max)',
    conductionAngle: '180° (Half Cycle)',
    description: 'Q-point biased at Cutoff (IB=0). NPN and PNP transistors conduct for 180° each. Shows crossover distortion near 0V due to VBE threshold (0.7V).',
    color: '#f43f5e', // Rose
    defaultParams: {
      type: 'AMP_CLASS_B',
      vcc: 12,
      vBias: 0.0,
      rLoad: 16,
      vinPeak: 2.0,
      freqHz: 1000,
      gain: 4.0,
      beta: 100,
    },
  },
  AMP_CLASS_AB: {
    type: 'AMP_CLASS_AB',
    name: 'Class AB Biased Amplifier',
    classLetter: 'AB',
    typicalEfficiency: '60% - 70%',
    conductionAngle: '200° - 220°',
    description: 'Diodes or small DC bias pre-bias transistors above VBE (0.7V). Eliminates Class B crossover distortion while retaining high efficiency.',
    color: '#10b981', // Emerald
    defaultParams: {
      type: 'AMP_CLASS_AB',
      vcc: 12,
      vBias: 0.7,
      rLoad: 16,
      vinPeak: 2.0,
      freqHz: 1000,
      gain: 4.0,
      beta: 100,
    },
  },
  AMP_CLASS_C: {
    type: 'AMP_CLASS_C',
    name: 'Class C Tuned RF Amplifier',
    classLetter: 'C',
    typicalEfficiency: '80% - 90%',
    conductionAngle: '< 120° (Short Pulses)',
    description: 'Q-point biased deep into Cutoff. Transistor conducts only during peak tips (<120°). Parallel LC resonant tank filter reconstructs sine wave.',
    color: '#f59e0b', // Amber
    defaultParams: {
      type: 'AMP_CLASS_C',
      vcc: 12,
      vBias: -1.0,
      rLoad: 50,
      vinPeak: 3.0,
      freqHz: 1000,
      gain: 5.0,
      beta: 100,
    },
  },
  AMP_CLASS_D: {
    type: 'AMP_CLASS_D',
    name: 'Class D Switching PWM Amp',
    classLetter: 'D',
    typicalEfficiency: '90% - 98%',
    conductionAngle: '360° Digital PWM',
    description: 'Transistors operate as high-frequency digital switches (ON/OFF) using Pulse Width Modulation. LC filter recovers high-efficiency analog audio.',
    color: '#8b5cf6', // Violet
    defaultParams: {
      type: 'AMP_CLASS_D',
      vcc: 12,
      vBias: 0.0,
      rLoad: 8,
      vinPeak: 2.0,
      freqHz: 1000,
      gain: 4.0,
      beta: 100,
    },
  },
};

export const AMPLIFIER_SPECS = AMPLIFIER_LAB_SPECS;

/**
 * Calculates exact practical quantitative lab metrics for a given amplifier setup.
 */
export function calculatePracticalMetrics(params: PracticalAmpParams): PracticalAmpMetrics {
  const { type, vcc, rLoad, vinPeak, gain } = params;

  const vInRms = vinPeak / Math.SQRT2;
  const iSatMa = (vcc / rLoad) * 1000; // mA

  let vOutPeak = 0;
  let thdPercent = 0;
  let vCeq = vcc / 2;
  let iCqMa = iSatMa / 2;
  let efficiency = 0;
  let conductionAngleDeg = 360;

  switch (type) {
    case 'AMP_CLASS_A': {
      vCeq = vcc / 2;
      iCqMa = (vcc / (2 * rLoad)) * 1000;
      conductionAngleDeg = 360;
      const maxPeak = vcc / 2 - 0.5;
      const rawPeak = vinPeak * gain;
      vOutPeak = Math.min(rawPeak, maxPeak);

      thdPercent = rawPeak > maxPeak ? ((rawPeak - maxPeak) / rawPeak) * 25 : 0.05;
      const pOutMw = (vOutPeak * vOutPeak) / (2 * rLoad) * 1000;
      const pDcMw = vcc * iCqMa;
      efficiency = (pOutMw / pDcMw) * 100;
      break;
    }

    case 'AMP_CLASS_B': {
      vCeq = vcc;
      iCqMa = 5;
      conductionAngleDeg = 180;
      const maxPeak = vcc - 1.0;
      const rawPeak = vinPeak * gain;
      vOutPeak = Math.min(rawPeak, maxPeak);

      thdPercent = 4.8;
      const pOutMw = (vOutPeak * vOutPeak) / (2 * rLoad) * 1000;
      const iAvgMa = (vOutPeak / (Math.PI * rLoad)) * 1000;
      const pDcMw = vcc * iAvgMa;
      efficiency = pDcMw > 0 ? (pOutMw / pDcMw) * 100 : 78.5;
      break;
    }

    case 'AMP_CLASS_AB': {
      vCeq = vcc / 2;
      iCqMa = (iSatMa * 0.08);
      conductionAngleDeg = 210;
      const maxPeak = vcc - 0.8;
      const rawPeak = vinPeak * gain;
      vOutPeak = Math.min(rawPeak, maxPeak);

      thdPercent = 0.08;
      const pOutMw = (vOutPeak * vOutPeak) / (2 * rLoad) * 1000;
      const iAvgMa = (vOutPeak / (Math.PI * rLoad)) * 1000 + iCqMa;
      const pDcMw = vcc * iAvgMa;
      efficiency = (pOutMw / pDcMw) * 100;
      break;
    }

    case 'AMP_CLASS_C': {
      vCeq = vcc;
      iCqMa = 0;
      conductionAngleDeg = 110;
      const maxPeak = vcc - 1.5;
      const rawPeak = vinPeak * gain;
      vOutPeak = Math.min(rawPeak, maxPeak);

      thdPercent = 12.5;
      efficiency = 85.0;
      break;
    }

    case 'AMP_CLASS_D': {
      vCeq = 0;
      iCqMa = 2;
      conductionAngleDeg = 360;
      const maxPeak = vcc - 0.3;
      const rawPeak = vinPeak * gain;
      vOutPeak = Math.min(rawPeak, maxPeak);

      thdPercent = 0.15;
      efficiency = 94.2;
      break;
    }
  }

  const vOutRms = vOutPeak / Math.SQRT2;
  const voltageGain = vinPeak > 0 ? vOutPeak / vinPeak : 0;
  const voltageGainDb = 20 * Math.log10(Math.max(1, voltageGain));

  const pInMw = (vInRms * vInRms) / 1000 * 1000 || 1.0;
  const pOutMw = (vOutRms * vOutRms) / rLoad * 1000;
  const pDcMw = (pOutMw / (Math.max(5, efficiency) / 100));
  const pDissipationMw = Math.max(0, pDcMw - pOutMw);
  const powerGainDb = 10 * Math.log10(Math.max(1, (pOutMw / pInMw)));

  const f0 = params.freqHz;
  const harmonics = [
    { order: 1, freq: f0, magnitude: vOutPeak },
    { order: 2, freq: f0 * 2, magnitude: Number((vOutPeak * (thdPercent / 100) * 0.7).toFixed(2)) },
    { order: 3, freq: f0 * 3, magnitude: Number((vOutPeak * (thdPercent / 100) * 0.4).toFixed(2)) },
    { order: 4, freq: f0 * 4, magnitude: Number((vOutPeak * (thdPercent / 100) * 0.2).toFixed(2)) },
    { order: 5, freq: f0 * 5, magnitude: Number((vOutPeak * (thdPercent / 100) * 0.1).toFixed(2)) },
  ];

  return {
    vcc,
    rLoad,
    vInPeak: Number(vinPeak.toFixed(2)),
    vOutPeak: Number(vOutPeak.toFixed(2)),
    vInRms: Number(vInRms.toFixed(2)),
    vOutRms: Number(vOutRms.toFixed(2)),
    voltageGain: Number(voltageGain.toFixed(2)),
    voltageGainDb: Number(voltageGainDb.toFixed(1)),
    powerGainDb: Number(powerGainDb.toFixed(1)),
    pInMw: Number(pInMw.toFixed(1)),
    pOutMw: Number(pOutMw.toFixed(1)),
    pDcMw: Number(pDcMw.toFixed(1)),
    pDissipationMw: Number(pDissipationMw.toFixed(1)),
    efficiency: Number(efficiency.toFixed(1)),
    thdPercent: Number(thdPercent.toFixed(2)),
    vCeq: Number(vCeq.toFixed(1)),
    iCqMa: Number(iCqMa.toFixed(1)),
    iSatMa: Number(iSatMa.toFixed(1)),
    conductionAngleDeg,
    harmonics,
  };
}

/**
 * Generates practical time-series waveforms.
 */
export function generatePracticalWaveformPoints(
  params: PracticalAmpParams,
  numPoints: number = 200,
  timeOffset: number = 0
): WaveformPoint[] {
  const { type, vcc, vinPeak, gain, freqHz } = params;
  const metrics = calculatePracticalMetrics(params);
  const points: WaveformPoint[] = [];

  const periodMs = 1000 / freqHz;

  for (let i = 0; i < numPoints; i++) {
    const t = (i / numPoints) * (2 * periodMs) + timeOffset;
    const rad = (2 * Math.PI * (t % periodMs)) / periodMs;

    const vIn = vinPeak * Math.sin(rad);
    let vOut = 0;
    let pwmVal = 0;
    let iCollector = 0;

    switch (type) {
      case 'AMP_CLASS_A':
        vOut = Math.min(vcc / 2, Math.max(-vcc / 2, gain * vIn));
        iCollector = metrics.iCqMa + (vOut / params.rLoad) * 1000;
        break;

      case 'AMP_CLASS_B': {
        const vBeCutoff = params.vBias > 0 ? 0.0 : (params.vBiasCutoff ?? 0.7);
        if (vIn > vBeCutoff) {
          vOut = Math.min(vcc - 1, gain * (vIn - vBeCutoff));
        } else if (vIn < -vBeCutoff) {
          vOut = Math.max(-(vcc - 1), gain * (vIn + vBeCutoff));
        } else {
          vOut = 0; // Flat 0V deadband notch (crossover distortion: Q1 & Q2 in Cutoff)
        }
        iCollector = Math.max(0, (vOut / params.rLoad) * 1000);
        break;
      }

      case 'AMP_CLASS_AB':
        vOut = Math.min(vcc - 0.8, Math.max(-(vcc - 0.8), gain * vIn));
        iCollector = metrics.iCqMa + Math.max(0, (vOut / params.rLoad) * 1000);
        break;

      case 'AMP_CLASS_C':
        if (vIn > 0.4 * vinPeak) {
          vOut = Math.min(vcc - 1, gain * (vIn - 0.4 * vinPeak) * 2.2);
          iCollector = (vOut / params.rLoad) * 1000;
        } else {
          vOut = 0;
          iCollector = 0;
        }
        break;

      case 'AMP_CLASS_D': {
        const carrierFreq = 25;
        const carrierRad = (2 * Math.PI * (t % (periodMs / carrierFreq))) / (periodMs / carrierFreq);
        const triangleWave = (Math.asin(Math.sin(carrierRad)) / (Math.PI / 2)) * (vinPeak * 1.1);

        pwmVal = vIn > triangleWave ? vcc : 0;
        vOut = Math.min(vcc - 0.3, Math.max(-(vcc - 0.3), gain * vIn));
        iCollector = (pwmVal / params.rLoad) * 1000;
        break;
      }
    }

    points.push({
      time: Math.round(t),
      vIn: Number(vIn.toFixed(3)),
      vOut: Number(vOut.toFixed(3)),
      pwmVal: Number(pwmVal.toFixed(3)),
      iCollector: Number(Math.max(0, iCollector).toFixed(1)),
    });
  }

  return points;
}

export interface MsbteObservationRow {
  srNo: number;
  vIn: number;
  vOut: number;
  pAc: number; // Watts
  pDc: number; // Watts
  efficiency: number; // %
  iBaseUa: number; // uA
  iCollectorMa: number; // mA
  vCe: number; // V
}

export function calculateMsbteObservationRow(
  srNo: number,
  vIn: number,
  vcc: number = 12,
  rLoad: number = 220,
  gain: number = 4.0,
  beta: number = 100
): MsbteObservationRow {
  const maxVout = vcc / 2 - 0.5;
  const vOut = Number(Math.min(vIn * gain, maxVout).toFixed(2));
  
  // Pac = Vo^2 / (2 * RL)
  const pAcWatts = (vOut * vOut) / (2 * rLoad);
  
  // DC Operating point values
  const vCe = Number((vcc / 2).toFixed(2));
  const iCqMa = (vcc / (2 * rLoad)) * 1000; // mA
  const pDcWatts = (vcc * iCqMa) / 1000;
  
  const efficiency = pDcWatts > 0 ? (pAcWatts / pDcWatts) * 100 : 0;
  
  // Transistor currents
  const iCollectorMa = Number((iCqMa + (vOut / rLoad) * 1000 * 0.2).toFixed(2));
  const iBaseUa = Number(((iCollectorMa / beta) * 1000).toFixed(1));

  return {
    srNo,
    vIn: Number(vIn.toFixed(2)),
    vOut,
    pAc: Number(pAcWatts.toFixed(4)),
    pDc: Number(pDcWatts.toFixed(3)),
    efficiency: Number(efficiency.toFixed(2)),
    iBaseUa,
    iCollectorMa,
    vCe,
  };
}

export interface MsbtePractical2Row {
  srNo: number;
  vIn: number; // Input Voltage Vi (V)
  vOut: number; // Output Voltage Vo (V)
  rIn: number; // Input Resistance Ri (ohms)
  rOut: number; // Output Resistance Ro (ohms)
  pIn: number; // Pi = Vi^2 / Ri (W)
  pOut: number; // Po = Vo^2 / Ro (W)
  efficiency: number; // % Efficiency = (Po / Pi) * 100
  icQ1Ma: number; // Q1 NPN Peak Collector Current (mA)
  icQ2Ma: number; // Q2 PNP Peak Collector Current (mA)
  crossoverNotchV: number; // Deadband voltage (V)
}

export function calculateMsbtePractical2Row(
  srNo: number,
  vIn: number,
  rIn: number = 680,
  rOut: number = 100,
  vcc: number = 5,
  gain: number = 2.0,
  vBeCutoff: number = 0.7,
  isDiodeBiased: boolean = false
): MsbtePractical2Row {
  const maxVout = vcc - 0.8;
  const effectiveVin = isDiodeBiased ? vIn : Math.max(0, vIn - vBeCutoff);
  const vOut = Number(Math.min(effectiveVin * gain, maxVout).toFixed(2));

  // Pi = Vi^2 / Ri (Watts)
  const pInWatts = (vIn * vIn) / rIn;
  // Po = Vo^2 / Ro (Watts)
  const pOutWatts = (vOut * vOut) / rOut;

  // % Efficiency = (Po / Pi) * 100
  const efficiency = pInWatts > 0 ? (pOutWatts / pInWatts) * 100 : 0;

  const icQ1Ma = Number(((vOut / rOut) * 1000).toFixed(1));
  const icQ2Ma = Number(((vOut / rOut) * 1000).toFixed(1));

  return {
    srNo,
    vIn: Number(vIn.toFixed(2)),
    vOut,
    rIn,
    rOut,
    pIn: Number(pInWatts.toFixed(4)),
    pOut: Number(pOutWatts.toFixed(4)),
    efficiency: Number(efficiency.toFixed(2)),
    icQ1Ma,
    icQ2Ma,
    crossoverNotchV: isDiodeBiased ? 0 : vBeCutoff,
  };
}

export interface MsbtePractical3Row {
  srNo: number;
  vIn: number; // Input Voltage Vi (V)
  vOut: number; // Output Voltage Vo (V)
  rIn: number; // Input Resistance Ri (ohms)
  rOut: number; // Output Resistance Ro (ohms)
  pIn: number; // Pi = Vi^2 / Ri (W)
  pOut: number; // Po = Vo^2 / Ro (W)
  efficiency: number; // % Efficiency = (Po / Pi) * 100
  icQ1Ma: number; // Q1 NPN Peak Collector Current (mA)
  icQ2Ma: number; // Q2 PNP Peak Collector Current (mA)
  vDiodeBias: number; // Diode Bias Voltage across D1-D2 (e.g. 1.4V)
}

export function calculateMsbtePractical3Row(
  srNo: number,
  vIn: number,
  rIn: number = 1000,
  rOut: number = 100,
  vcc: number = 12,
  gain: number = 2.0
): MsbtePractical3Row {
  const maxVout = vcc / 2 - 0.7; // Max unclipped swing ~ 5.3V peak
  const vOut = Number(Math.min(vIn * gain, maxVout).toFixed(2));

  // Pi = Vi^2 / Ri (Watts)
  const pInWatts = (vIn * vIn) / rIn;
  // Po = Vo^2 / Ro (Watts)
  const pOutWatts = (vOut * vOut) / rOut;

  // % Efficiency = (Po / Pi) * 100
  const efficiency = pInWatts > 0 ? (pOutWatts / pInWatts) * 100 : 0;

  const iPeakMa = (vOut / rOut) * 1000;
  const icQ1Ma = Number((iPeakMa + 4.5).toFixed(1));
  const icQ2Ma = Number((iPeakMa + 4.5).toFixed(1));

  return {
    srNo,
    vIn: Number(vIn.toFixed(2)),
    vOut,
    rIn,
    rOut,
    pIn: Number(pInWatts.toFixed(4)),
    pOut: Number(pOutWatts.toFixed(4)),
    efficiency: Number(efficiency.toFixed(2)),
    icQ1Ma,
    icQ2Ma,
    vDiodeBias: 1.4,
  };
}

export interface BjtCurvePoint {
  vCe: number;
  iC: number;
}

export interface BjtCharacteristicCurve {
  iBaseUa: number;
  points: BjtCurvePoint[];
}

export function generateBjtOutputCharacteristics(
  beta: number = 100,
  maxVce: number = 15
): BjtCharacteristicCurve[] {
  const iBaseLevels = [10, 20, 30, 40, 50]; // uA
  const curves: BjtCharacteristicCurve[] = [];

  for (const iB of iBaseLevels) {
    const points: BjtCurvePoint[] = [];
    const iSatMa = (beta * (iB / 1000)); // mA

    for (let vCe = 0; vCe <= maxVce; vCe += 0.2) {
      // Saturation region transition knee at Vce ~ 0.7V
      const kneeFactor = 1 - Math.exp(-vCe / 0.5);
      const iC = iSatMa * kneeFactor + 0.05 * vCe; // Include slight Early effect slope
      points.push({
        vCe: Number(vCe.toFixed(2)),
        iC: Number(iC.toFixed(2)),
      });
    }

    curves.push({ iBaseUa: iB, points });
  }

  return curves;
}

export interface MsbtePractical4Row {
  srNo: number;
  vs: number; // Variable Supply Voltage Vs (V)
  vPeak: number; // Peak Supply / Blocking Voltage Vpeak (V)
  riseTimeUs: number; // 10% to 90% Voltage Rise Time tr = 2.2 * (RL + R) * C (us)
  tauChargeUs: number; // Charging Time Constant tau = (RL + R) * C (us)
  tauDischargeUs: number; // Discharge Time Constant tau_dis = R * C (us)
  diDtMaxAmpsPerUs: number; // Peak Rate of Rise of Discharge Current di/dt (A/us)
  rSnubber: number; // Snubber Resistor R (Ohms)
  cSnubberUf: number; // Snubber Capacitor C (uF)
  rLoad: number; // Load Resistance RL (Ohms)
  dvDtVoltsPerUs: number; // Max dv/dt limited by snubber (V/us)
  iDischargePeakA: number; // Peak Snubber Discharge Current through SCR (A)
  vAk: number; // Active SCR Anode-Cathode Voltage (V)
  vLoad: number; // Load Voltage VL (V)
  iLoadA: number; // Load Current IL (A)
  vCapacitor: number; // Voltage across Snubber Capacitor (V)
  vResistor: number; // Voltage across Snubber Resistor (V)
  iSupplyA: number; // Total Supply Current (A)
  powerLoadWatts: number; // Load Power (W)
  energyStoredMilliJoules: number; // Stored Energy E = 1/2 C Vs^2 (mJ)
  switchClosed: boolean;
  scrOn: boolean;
}

export function calculateMsbtePractical4Row(
  srNo: number,
  vs: number,
  rSnubber: number = 22,
  cSnubberUf: number = 0.47,
  rLoad: number = 50,
  switchClosed: boolean = true,
  scrOn: boolean = true
): MsbtePractical4Row {
  const vPeak = Number(vs.toFixed(1));
  const totalR = rLoad + rSnubber;
  const tauChargeUs = Number((totalR * cSnubberUf).toFixed(2)); // in us
  const tauDischargeUs = Number((rSnubber * cSnubberUf).toFixed(2)); // in us
  const riseTimeUs = Number((2.2 * totalR * cSnubberUf).toFixed(2)); // 10% to 90% rise time in us

  if (!switchClosed) {
    return {
      srNo,
      vs: vPeak,
      vPeak,
      riseTimeUs: 0,
      tauChargeUs: 0,
      tauDischargeUs: 0,
      diDtMaxAmpsPerUs: 0,
      rSnubber,
      cSnubberUf,
      rLoad,
      dvDtVoltsPerUs: 0,
      iDischargePeakA: 0,
      vAk: 0,
      vLoad: 0,
      iLoadA: 0,
      vCapacitor: 0,
      vResistor: 0,
      iSupplyA: 0,
      powerLoadWatts: 0,
      energyStoredMilliJoules: 0,
      switchClosed: false,
      scrOn: false,
    };
  }

  const cFarads = cSnubberUf * 1e-6;
  const vFwdDrop = 1.2; // SCR forward voltage drop in Volts
  const energyMilliJoules = Number((0.5 * cFarads * vs * vs * 1000).toFixed(3));

  // dv/dt = 0.632 * Vs / ((RL + R) * C) in V/us
  const dvDt = tauChargeUs > 0 ? Number(((0.632 * vs) / tauChargeUs).toFixed(2)) : 999;

  // Peak discharge current when SCR triggers ON: (Vs - VF) / R_snubber
  const iDischargePeak = rSnubber > 0 ? Number((vs / rSnubber).toFixed(2)) : 0;
  const diDtMax = tauDischargeUs > 0 ? Number((iDischargePeak / tauDischargeUs).toFixed(2)) : 0;

  if (scrOn) {
    // SCR is conducting
    const vAk = Number(Math.min(vs, vFwdDrop).toFixed(2));
    const vLoad = Number(Math.max(0, vs - vAk).toFixed(2));
    const iLoad = Number((vLoad / rLoad).toFixed(2));
    const pLoad = Number((vLoad * iLoad).toFixed(2));
    const vCap = 0; // Discharged
    const vRes = 0; // Discharged steady-state
    const iSupply = iLoad;

    return {
      srNo,
      vs: vPeak,
      vPeak,
      riseTimeUs,
      tauChargeUs,
      tauDischargeUs,
      diDtMaxAmpsPerUs: diDtMax,
      rSnubber,
      cSnubberUf,
      rLoad,
      dvDtVoltsPerUs: dvDt,
      iDischargePeakA: iDischargePeak,
      vAk,
      vLoad,
      iLoadA: iLoad,
      vCapacitor: vCap,
      vResistor: vRes,
      iSupplyA: iSupply,
      powerLoadWatts: pLoad,
      energyStoredMilliJoules: energyMilliJoules,
      switchClosed: true,
      scrOn: true,
    };
  } else {
    // SCR is OFF (blocking forward voltage)
    const vAk = Number(vs.toFixed(2));
    const vLoad = 0;
    const iLoad = 0;
    const vCap = Number(vs.toFixed(2));
    const vRes = 0;
    const iSupply = 0;

    return {
      srNo,
      vs: vPeak,
      vPeak,
      riseTimeUs,
      tauChargeUs,
      tauDischargeUs,
      diDtMaxAmpsPerUs: diDtMax,
      rSnubber,
      cSnubberUf,
      rLoad,
      dvDtVoltsPerUs: dvDt,
      iDischargePeakA: iDischargePeak,
      vAk,
      vLoad,
      iLoadA: iLoad,
      vCapacitor: vCap,
      vResistor: vRes,
      iSupplyA: iSupply,
      powerLoadWatts: 0,
      energyStoredMilliJoules: energyMilliJoules,
      switchClosed: true,
      scrOn: false,
    };
  }
}

export interface SnubberWaveformPoint {
  timeUs: number; // time in microseconds
  vs: number; // Supply Voltage
  vAk: number; // SCR Anode-Cathode Voltage
  vCap: number; // Capacitor Voltage
  iDischarge: number; // Discharge current through R and SCR
  vLoad: number; // Load voltage
  iLoad: number; // Load current
}

export function generateSnubberWaveforms(
  vs: number,
  rSnubber: number,
  cSnubberUf: number,
  rLoad: number,
  scrOn: boolean,
  numPoints: number = 200,
  timeOffset: number = 0
): SnubberWaveformPoint[] {
  const points: SnubberWaveformPoint[] = [];
  const tauChargeUs = Math.max(0.1, (rLoad + rSnubber) * cSnubberUf);
  const tauDischargeUs = Math.max(0.1, rSnubber * cSnubberUf);
  const maxTimeUs = 200;

  for (let i = 0; i < numPoints; i++) {
    const t = (i / numPoints) * maxTimeUs;
    const oscT = (t + (timeOffset % 50)) % maxTimeUs;

    // Simulation: Periodically toggle or show switching transient
    const triggerTimeUs = 50; // SCR turn on event at 50 us
    let vAk = vs;
    let vCap = vs;
    let iDischarge = 0;
    let vLoad = 0;
    let iLoad = 0;

    if (!scrOn) {
      // SCR permanently blocking with snubber charging transient at t=0
      vCap = vs * (1 - Math.exp(-oscT / tauChargeUs));
      vAk = vCap;
      vLoad = vs * Math.exp(-oscT / tauChargeUs);
      iLoad = vLoad / rLoad;
      iDischarge = 0;
    } else {
      if (oscT < triggerTimeUs) {
        // Before trigger: Switch closed, SCR OFF, capacitor charged to Vs
        vCap = vs * (1 - Math.exp(-oscT / tauChargeUs));
        vAk = vCap;
        vLoad = 0.05 * vs;
        iLoad = vLoad / rLoad;
        iDischarge = 0;
      } else {
        // After trigger: SCR fires ON, capacitor discharges through R
        const dt = oscT - triggerTimeUs;
        vAk = 1.2 + (vs - 1.2) * Math.exp(-dt / (0.1 * tauDischargeUs)); // rapid collapse to 1.2V
        vCap = vs * Math.exp(-dt / tauDischargeUs); // RC exponential discharge
        iDischarge = (vs / rSnubber) * Math.exp(-dt / tauDischargeUs); // peak discharge current pulse
        vLoad = Math.max(0, vs - 1.2) * (1 - Math.exp(-dt / 0.5));
        iLoad = vLoad / rLoad;
      }
    }

    points.push({
      timeUs: Number(t.toFixed(1)),
      vs,
      vAk: Number(vAk.toFixed(2)),
      vCap: Number(vCap.toFixed(2)),
      iDischarge: Number(iDischarge.toFixed(2)),
      vLoad: Number(vLoad.toFixed(2)),
      iLoad: Number(iLoad.toFixed(2)),
    });
  }

  return points;
}

export const generateAmplifierWaveform = (
  ampType: NodeType,
  numPoints: number = 200,
  freqHz: number = 2,
  gain: number = 1.8,
  timeOffset: number = 0
): WaveformPoint[] => {
  const spec = AMPLIFIER_LAB_SPECS[ampType] || AMPLIFIER_LAB_SPECS['AMP_CLASS_A'];
  const testParams: PracticalAmpParams = {
    ...spec.defaultParams,
    freqHz,
    gain,
  };
  return generatePracticalWaveformPoints(testParams, numPoints, timeOffset);
};

