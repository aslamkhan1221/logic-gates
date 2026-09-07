import type { PLCRung, PLCHardwareState } from '../types/plc';

export interface PLCMission {
  id: string;
  title: string;
  category: 'Basics' | 'Motor Control' | 'Timers' | 'Counters' | 'Safety';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  objectives: string[];
  initialRungs: PLCRung[];
  hints: string[];
  scenarioId: 'dol_motor' | 'conveyor_sorting' | 'tank_level' | 'traffic_light' | 'pneumatic_cylinder';
  validate: (rungs: PLCRung[], state: PLCHardwareState) => { passed: boolean; message: string };
}

export const PLC_MISSIONS: PLCMission[] = [
  {
    id: 'mission_1_start_stop',
    title: 'Mission 1: The Motor Seal-In (Holding) Circuit',
    category: 'Motor Control',
    difficulty: 'Beginner',
    description: 'When you press the Start Pushbutton (X0), it is only pressed for a moment. Create a Parallel "Seal-In" branch with an auxiliary contact (Y0) so the Motor Contactor (Y0) stays running after Start (X0) is released, until Stop (X1) is pressed!',
    objectives: [
      'Connect Start PB (NO X0) in parallel with Motor Auxiliary Contact (NO Y0)',
      'Add Stop PB (NC X1) in series',
      'Drive Output Contactor Coil (Y0)',
      'Press Start (X0) and verify Motor Y0 stays ON after releasing X0',
    ],
    initialRungs: [
      {
        id: 'm1_r0',
        rungNumber: 0,
        title: 'Mission 1: Motor Starter Logic',
        comment: 'Add a parallel branch for seal-in contact Y0 across Start PB X0.',
        isEnabled: true,
        items: [
          {
            id: 'm1_start',
            type: 'NO',
            category: 'contact',
            tag: 'Start_PB',
            address: 'X0',
            label: 'Start (NO)',
          },
          {
            id: 'm1_stop',
            type: 'NC',
            category: 'contact',
            tag: 'Stop_PB',
            address: 'X1',
            label: 'Stop (NC)',
          },
        ],
        outputs: [
          {
            id: 'm1_motor',
            type: 'COIL',
            category: 'coil',
            tag: 'Motor_Contactor',
            address: 'Y0',
            label: 'Motor KM1',
          },
        ],
      },
    ],
    hints: [
      'Click "+ Branch" on Rung 0 to create a parallel path.',
      'In Path 1 put Start PB (X0), and in Path 2 put Motor Aux Contact (NO Y0).',
      'When Start is pressed once, Y0 turns ON. Then Y0 feeds power to itself through the parallel branch!',
    ],
    scenarioId: 'dol_motor',
    validate: (rungs, state) => {
      // Check if rung 0 has parallel branch containing X0 and Y0
      const hasParallel = rungs.some((r) =>
        r.items.some(
          (item) =>
            'isParallelBranch' in item &&
            item.isParallelBranch &&
            item.paths.some((p) => p.elements.some((e) => e.address === 'Y0' || e.tag.includes('Motor')))
        )
      );

      const isMotorOn = !!state.outputs['Y0'];
      const isStartReleased = !state.inputs['X0'];

      if (hasParallel && isMotorOn && isStartReleased) {
        return { passed: true, message: '🎉 Excellent! Motor is latched and running continuously via the auxiliary seal-in contact!' };
      }
      if (hasParallel) {
        return { passed: false, message: 'Branch created! Now click "Press Start (X0)" on the motor panel to test if it latches.' };
      }
      return { passed: false, message: 'Add a parallel contact (NO Y0) across Start PB (X0) to seal in the circuit.' };
    },
  },
  {
    id: 'mission_2_timer_delay',
    title: 'Mission 2: Automatic 3-Second Delayed Motor Starter',
    category: 'Timers',
    difficulty: 'Intermediate',
    description: 'In industrial safety, heavy machines often need a 3-second warning buzzer before the main motor starts. Add a TON (On-Delay) Timer T0 set to 3000ms, and use its Done bit (T0.DN) to start the motor!',
    objectives: [
      'Rung 0: Start Switch (X0) enables Warning Siren (Y1) and Timer TON (T0, 3000ms)',
      'Rung 1: When Timer Done (NO T0.DN) is active, energize Motor Contactor (Y0)',
    ],
    initialRungs: [
      {
        id: 'm2_r0',
        rungNumber: 0,
        title: 'Warning Siren & 3s Delay Timer',
        comment: 'Trigger Timer T0 (3000ms) when Switch X0 is ON.',
        isEnabled: true,
        items: [
          { id: 'm2_sw', type: 'NO', category: 'contact', tag: 'System_Start', address: 'X0' },
        ],
        outputs: [
          { id: 'm2_siren', type: 'COIL', category: 'coil', tag: 'Warning_Siren', address: 'Y1' },
          { id: 'm2_ton', type: 'TON', category: 'timer', tag: 'Timer_3s', address: 'T0', presetTimeMs: 3000 },
        ],
      },
      {
        id: 'm2_r1',
        rungNumber: 1,
        title: 'Motor Contactor Start',
        comment: 'Turn ON Motor Y0 only after Timer T0 finishes (T0.DN).',
        isEnabled: true,
        items: [
          { id: 'm2_t0_dn', type: 'NO', category: 'contact', tag: 'T0.DN', address: 'T0.DN', label: 'T0 Done (3s)' },
        ],
        outputs: [
          { id: 'm2_km1', type: 'COIL', category: 'coil', tag: 'Motor_Contactor', address: 'Y0' },
        ],
      },
    ],
    hints: [
      'Turn ON Switch X0. Watch the pink progress bar on Timer T0 fill up over 3 seconds.',
      'Once ET reaches 3.0s, T0.DN turns ON, passing electricity to Rung 1 and starting Motor Y0!',
    ],
    scenarioId: 'dol_motor',
    validate: (_rungs, state) => {
      const isTimerDone = !!state.timers['T0']?.Q;
      const isMotorOn = !!state.outputs['Y0'];

      if (isTimerDone && isMotorOn) {
        return { passed: true, message: '🎉 Perfect! The 3-second delay timer elapsed and successfully started the motor!' };
      }
      return { passed: false, message: 'Turn ON Switch X0 and wait 3 seconds for the timer to complete.' };
    },
  },
  {
    id: 'mission_3_counter_eject',
    title: 'Mission 3: Conveyor 5-Box Batch Counter & Sorter',
    category: 'Counters',
    difficulty: 'Intermediate',
    description: 'Set up an automated conveyor system that counts 5 boxes passing through Optical Sensor X0 using Counter CTU (C0, PV=5). When 5 boxes are counted, activate the Diverter Sorter Y1!',
    objectives: [
      'Connect Optical Sensor (NO X0) to Up-Counter CTU (C0, PV=5)',
      'Use Counter Done (NO C0.DN) to trigger Diverter Gate Y1',
      'Trigger 5 box sensor pulses to complete the batch',
    ],
    initialRungs: [
      {
        id: 'm3_r0',
        rungNumber: 0,
        title: 'Box Optical Sensor Pulse Counter',
        comment: 'Each pulse on X0 increments Counter C0 up to 5.',
        isEnabled: true,
        items: [
          { id: 'm3_sensor', type: 'NO', category: 'contact', tag: 'Opto_Sensor', address: 'X0' },
        ],
        outputs: [
          { id: 'm3_ctu', type: 'CTU', category: 'counter', tag: 'Batch_Counter', address: 'C0', presetCount: 5 },
        ],
      },
      {
        id: 'm3_r1',
        rungNumber: 1,
        title: 'Batch Full Diverter Gate',
        comment: 'When Counter C0 reaches 5 (C0.DN), energize Diverter Y1.',
        isEnabled: true,
        items: [
          { id: 'm3_c0_dn', type: 'NO', category: 'contact', tag: 'C0.DN', address: 'C0.DN', label: '5 Items Counted' },
        ],
        outputs: [
          { id: 'm3_divert', type: 'COIL', category: 'coil', tag: 'Diverter_Arm', address: 'Y1' },
        ],
      },
    ],
    hints: [
      'Click "+ Trigger Sensor Pulse (X0)" on the conveyor panel 5 times to simulate boxes passing the optical eye.',
      'When CV reaches 5, the Done (Q) bit illuminates and kicks the Diverter Arm Y1!',
    ],
    scenarioId: 'conveyor_sorting',
    validate: (_rungs, state) => {
      const count = state.counters['C0']?.CV || 0;
      const isDiverterOn = !!state.outputs['Y1'];

      if (count >= 5 && isDiverterOn) {
        return { passed: true, message: `🎉 Batch Completed! Counted ${count} items and successfully fired the diverter!` };
      }
      return { passed: false, message: `Current count: ${count}/5. Pulse sensor X0 ${5 - count} more times.` };
    },
  },
];
