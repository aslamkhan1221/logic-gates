import type { PLCRung } from '../../types/plc';

export interface PLCPreset {
  id: string;
  name: string;
  category: 'Industrial Control' | 'Motor Drives' | 'Process Control' | 'Logic Gates' | 'Timers & Counters';
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tagsMapping: {
    inputs: { address: string; name: string; role: string; type: 'MOMENTARY_NO' | 'MOMENTARY_NC' | 'TOGGLE' }[];
    outputs: { address: string; name: string; role: string }[];
  };
  rungs: PLCRung[];
}

export const PLC_PRESETS: PLCPreset[] = [
  {
    id: 'allen_bradley_sequence',
    name: 'Industrial Multi-Timer Sequencer (RSLogix Demo)',
    category: 'Timers & Counters',
    description: 'Classic Allen-Bradley / LogixPro industrial sequence with interlocking bit registers (B:0.6, B:0.2), cascaded TON / TOF timers, counter done permissive, and direct output coils.',
    difficulty: 'Intermediate',
    tagsMapping: {
      inputs: [
        { address: 'I:0/1', name: 'I:0/1', role: 'Stop Interlock Pushbutton', type: 'MOMENTARY_NC' },
        { address: 'I:0/0', name: 'I:0/0', role: 'Cycle Start Trigger', type: 'MOMENTARY_NO' },
      ],
      outputs: [
        { address: 'O:0/1', name: 'O:0/1', role: 'Sequence Output Solenoid' },
        { address: 'O:0/0', name: 'O:0/0', role: 'System Active Lamp' },
      ],
    },
    rungs: [
      {
        id: 'r_ab_1',
        rungNumber: 1,
        title: 'Rung 1: Latch Relay & Counter Permissive',
        comment: 'Branch contact C:0/DN or B:0/6 energizes internal relay B:0/6 through stop permissive I:0/1.',
        isEnabled: true,
        items: [
          {
            id: 'b_ab_branch1',
            isParallelBranch: true,
            paths: [
              {
                id: 'p_ab_c0',
                elements: [
                  {
                    id: 'e_c0_dn',
                    type: 'NO',
                    category: 'contact',
                    tag: 'C:0/DN',
                    address: 'C:0/DN',
                    label: 'C:0/DN',
                  },
                ],
              },
              {
                id: 'p_ab_b06',
                elements: [
                  {
                    id: 'e_b06_in',
                    type: 'NO',
                    category: 'contact',
                    tag: 'B:0/6',
                    address: 'B:0/6',
                    label: 'B:0/6',
                  },
                ],
              },
            ],
          },
          {
            id: 'e_i01_nc',
            type: 'NC',
            category: 'contact',
            tag: 'I:0/1',
            address: 'I:0/1',
            label: 'I:0/1',
          },
        ],
        outputs: [
          {
            id: 'e_b06_coil',
            type: 'COIL',
            category: 'coil',
            tag: 'B:0/6',
            address: 'B:0/6',
            label: 'B:0/6',
          },
        ],
      },
      {
        id: 'r_ab_2',
        rungNumber: 2,
        title: 'Rung 2: Permissive Interlock to Output Solenoid O:0/1 & B:0/2',
        comment: 'Triple parallel branch energizes output coils O:0/1 and B:0/2 if Timer 0 is not done.',
        isEnabled: true,
        items: [
          {
            id: 'b_ab_branch2',
            isParallelBranch: true,
            paths: [
              {
                id: 'p_c0_2',
                elements: [
                  {
                    id: 'e_c0_dn_2',
                    type: 'NO',
                    category: 'contact',
                    tag: 'C:0/DN',
                    address: 'C:0/DN',
                    label: 'C:0/DN',
                  },
                ],
              },
              {
                id: 'p_b06_2',
                elements: [
                  {
                    id: 'e_b06_2',
                    type: 'NO',
                    category: 'contact',
                    tag: 'B:0/6',
                    address: 'B:0/6',
                    label: 'B:0/6',
                  },
                ],
              },
              {
                id: 'p_t2_2',
                elements: [
                  {
                    id: 'e_t2_dn_2',
                    type: 'NO',
                    category: 'contact',
                    tag: 'T:2/DN',
                    address: 'T:2/DN',
                    label: 'T:2/DN',
                  },
                ],
              },
            ],
          },
          {
            id: 'e_b06_series',
            type: 'NO',
            category: 'contact',
            tag: 'B:0/6',
            address: 'B:0/6',
            label: 'B:0/6',
          },
          {
            id: 'e_b00_series',
            type: 'NO',
            category: 'contact',
            tag: 'B:0/0',
            address: 'B:0/0',
            label: 'B:0/0',
          },
          {
            id: 'e_t0dn_nc',
            type: 'NC',
            category: 'contact',
            tag: 'T:0/DN',
            address: 'T:0/DN',
            label: 'T:0/DN',
          },
        ],
        outputs: [
          {
            id: 'e_o01_coil',
            type: 'COIL',
            category: 'coil',
            tag: 'O:0/1',
            address: 'O:0/1',
            label: 'O:0/1',
          },
          {
            id: 'e_b02_coil',
            type: 'COIL',
            category: 'coil',
            tag: 'B:0/2',
            address: 'B:0/2',
            label: 'B:0/2',
          },
        ],
      },
      {
        id: 'r_ab_3',
        rungNumber: 3,
        title: 'Rung 3: Timer On-Delay (TON) T:0',
        comment: 'Energized by B:0/2, runs TON timer with Preset 80 (8.0s). Drives T:0/DN and T:0/TT.',
        isEnabled: true,
        items: [
          {
            id: 'e_b02_no',
            type: 'NO',
            category: 'contact',
            tag: 'B:0/2',
            address: 'B:0/2',
            label: 'B:0/2',
          },
          {
            id: 'e_ton_t0',
            type: 'TON',
            category: 'timer',
            tag: 'Timer On-Delay',
            address: 'T:0',
            label: 'T:0',
            presetTimeMs: 8000,
            timeBase: 0.1,
          },
        ],
        outputs: [
          {
            id: 'e_t0_dn_coil',
            type: 'COIL',
            category: 'coil',
            tag: 'T:0/DN',
            address: 'T:0/DN',
            label: 'T:0/DN',
          },
          {
            id: 'e_t0_tt_coil',
            type: 'COIL',
            category: 'coil',
            tag: 'T:0/TT',
            address: 'T:0/TT',
            label: 'T:0/TT',
          },
        ],
      },
      {
        id: 'r_ab_4',
        rungNumber: 4,
        title: 'Rung 4: Timer Off-Delay (TOF) T:2',
        comment: 'Triggered by Timer Timing bit T:0/TT, operates TOF timer driving T:2/DN.',
        isEnabled: true,
        items: [
          {
            id: 'e_t0_tt_no',
            type: 'NO',
            category: 'contact',
            tag: 'T:0/TT',
            address: 'T:0/TT',
            label: 'T:0/TT',
          },
          {
            id: 'e_tof_t2',
            type: 'TOF',
            category: 'timer',
            tag: 'Timer Off-Delay',
            address: 'T:2',
            label: 'T:2',
            presetTimeMs: 5000,
            timeBase: 0.1,
          },
        ],
        outputs: [
          {
            id: 'e_t2_dn_coil',
            type: 'COIL',
            category: 'coil',
            tag: 'T:2/DN',
            address: 'T:2/DN',
            label: 'T:2/DN',
          },
        ],
      },
    ],
  },
  {
    id: 'dol_motor_starter',
    name: 'DOL Motor Starter with Seal-In & Interlocks',
    category: 'Motor Drives',
    description: 'Direct-On-Line 3-Phase induction motor starter with Start/Stop pushbuttons, auxiliary seal-in holding contact, Emergency Stop, and Thermal Overload trip protection.',
    difficulty: 'Beginner',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Start_PB', role: 'Green Start Pushbutton', type: 'MOMENTARY_NO' },
        { address: 'X1', name: 'Stop_PB', role: 'Red Stop Pushbutton', type: 'MOMENTARY_NC' },
        { address: 'X2', name: 'E_Stop', role: 'Emergency Stop Mushroom Button', type: 'TOGGLE' },
        { address: 'X3', name: 'Overload_Relay', role: 'Thermal Overload Trip Relay', type: 'TOGGLE' },
      ],
      outputs: [
        { address: 'Y0', name: 'Motor_Contactor', role: 'Main Contactor KM1 (Runs Motor)' },
        { address: 'Y1', name: 'Run_Pilot_Lamp', role: 'Green Running Indicator Lamp' },
        { address: 'Y2', name: 'Trip_Alarm_Lamp', role: 'Red Overload Alarm Strobe' },
      ],
    },
    rungs: [
      {
        id: 'r_dol_0',
        rungNumber: 0,
        title: 'Main Contactor & Seal-In (Holding) Logic',
        comment: 'Pressing Start (X0) energizes Contactor (Y0). Auxiliary contact Y0 seals in the circuit until Stop (X1), E-Stop (X2), or Overload (X3) trips.',
        isEnabled: true,
        items: [
          {
            id: 'e_estop',
            type: 'NC',
            category: 'contact',
            tag: 'E_Stop',
            address: 'X2',
            label: 'E-Stop (NC)',
          },
          {
            id: 'e_ol',
            type: 'NC',
            category: 'contact',
            tag: 'Overload_Relay',
            address: 'X3',
            label: 'O/L Trip (NC)',
          },
          {
            id: 'pb_seal',
            isParallelBranch: true,
            paths: [
              {
                id: 'p_start',
                elements: [
                  {
                    id: 'e_start',
                    type: 'NO',
                    category: 'contact',
                    tag: 'Start_PB',
                    address: 'X0',
                    label: 'Start (NO)',
                  },
                ],
              },
              {
                id: 'p_aux',
                elements: [
                  {
                    id: 'e_aux',
                    type: 'NO',
                    category: 'contact',
                    tag: 'Motor_Contactor',
                    address: 'Y0',
                    label: 'KM1 Aux Seal-In',
                  },
                ],
              },
            ],
          },
          {
            id: 'e_stop',
            type: 'NC',
            category: 'contact',
            tag: 'Stop_PB',
            address: 'X1',
            label: 'Stop (NC)',
          },
        ],
        outputs: [
          {
            id: 'out_km1',
            type: 'COIL',
            category: 'coil',
            tag: 'Motor_Contactor',
            address: 'Y0',
            label: 'KM1 Contactor',
          },
        ],
      },
      {
        id: 'r_dol_1',
        rungNumber: 1,
        title: 'Running Status Pilot Lamp',
        comment: 'Green Indicator illuminates when Motor Contactor is active.',
        isEnabled: true,
        items: [
          {
            id: 'e_run_ind',
            type: 'NO',
            category: 'contact',
            tag: 'Motor_Contactor',
            address: 'Y0',
            label: 'KM1 Status',
          },
        ],
        outputs: [
          {
            id: 'out_lamp_run',
            type: 'COIL',
            category: 'coil',
            tag: 'Run_Pilot_Lamp',
            address: 'Y1',
            label: 'Green Run Lamp',
          },
        ],
      },
      {
        id: 'r_dol_2',
        rungNumber: 2,
        title: 'Thermal Overload Trip Alarm',
        comment: 'Red Alarm Strobe illuminates if Overload contact triggers.',
        isEnabled: true,
        items: [
          {
            id: 'e_ol_trip_cond',
            type: 'NO',
            category: 'contact',
            tag: 'Overload_Relay',
            address: 'X3',
            label: 'O/L Fault',
          },
        ],
        outputs: [
          {
            id: 'out_trip_lamp',
            type: 'COIL',
            category: 'coil',
            tag: 'Trip_Alarm_Lamp',
            address: 'Y2',
            label: 'Red Fault Lamp',
          },
        ],
      },
    ],
  },
  {
    id: 'fwd_rev_motor',
    name: 'Forward / Reverse Motor Interlocking',
    category: 'Motor Drives',
    description: 'Two-direction motor starter with mutual electrical and software cross-interlocking to prevent catastrophic short-circuit when switching directions.',
    difficulty: 'Intermediate',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Fwd_PB', role: 'Forward Start PB', type: 'MOMENTARY_NO' },
        { address: 'X1', name: 'Rev_PB', role: 'Reverse Start PB', type: 'MOMENTARY_NO' },
        { address: 'X2', name: 'Stop_PB', role: 'Master Stop PB', type: 'MOMENTARY_NC' },
        { address: 'X3', name: 'E_Stop', role: 'Emergency Stop', type: 'TOGGLE' },
      ],
      outputs: [
        { address: 'Y0', name: 'Fwd_Contactor', role: 'KM_FWD (Forward Contactor)' },
        { address: 'Y1', name: 'Rev_Contactor', role: 'KM_REV (Reverse Contactor)' },
      ],
    },
    rungs: [
      {
        id: 'r_fwd_0',
        rungNumber: 0,
        title: 'Forward Direction Contactor with Rev Interlock',
        comment: 'Fwd Contactor (Y0) is blocked if Rev Contactor (Y1) is energized.',
        isEnabled: true,
        items: [
          { id: 'f_estop', type: 'NC', category: 'contact', tag: 'E_Stop', address: 'X3' },
          {
            id: 'pb_fwd_seal',
            isParallelBranch: true,
            paths: [
              { id: 'p_fwd_btn', elements: [{ id: 'e_fwd_btn', type: 'NO', category: 'contact', tag: 'Fwd_PB', address: 'X0' }] },
              { id: 'p_fwd_aux', elements: [{ id: 'e_fwd_aux', type: 'NO', category: 'contact', tag: 'Fwd_Contactor', address: 'Y0' }] },
            ],
          },
          { id: 'e_rev_lock', type: 'NC', category: 'contact', tag: 'Rev_Contactor', address: 'Y1', label: 'Rev Lockout' },
          { id: 'e_stop_fwd', type: 'NC', category: 'contact', tag: 'Stop_PB', address: 'X2' },
        ],
        outputs: [
          { id: 'out_fwd', type: 'COIL', category: 'coil', tag: 'Fwd_Contactor', address: 'Y0' },
        ],
      },
      {
        id: 'r_fwd_1',
        rungNumber: 1,
        title: 'Reverse Direction Contactor with Fwd Interlock',
        comment: 'Rev Contactor (Y1) is blocked if Fwd Contactor (Y0) is energized.',
        isEnabled: true,
        items: [
          { id: 'r_estop', type: 'NC', category: 'contact', tag: 'E_Stop', address: 'X3' },
          {
            id: 'pb_rev_seal',
            isParallelBranch: true,
            paths: [
              { id: 'p_rev_btn', elements: [{ id: 'e_rev_btn', type: 'NO', category: 'contact', tag: 'Rev_PB', address: 'X1' }] },
              { id: 'p_rev_aux', elements: [{ id: 'e_rev_aux', type: 'NO', category: 'contact', tag: 'Rev_Contactor', address: 'Y1' }] },
            ],
          },
          { id: 'e_fwd_lock', type: 'NC', category: 'contact', tag: 'Fwd_Contactor', address: 'Y0', label: 'Fwd Lockout' },
          { id: 'e_stop_rev', type: 'NC', category: 'contact', tag: 'Stop_PB', address: 'X2' },
        ],
        outputs: [
          { id: 'out_rev', type: 'COIL', category: 'coil', tag: 'Rev_Contactor', address: 'Y1' },
        ],
      },
    ],
  },
  {
    id: 'star_delta_starter',
    name: 'Star-Delta (Y-Δ) Motor Starter with TON Timer',
    category: 'Motor Drives',
    description: 'Reduced voltage starting method: starts motor in Star (Y) connection for 5 seconds to reduce inrush current, then automatically switches to Delta (Δ) connection via On-Delay Timer T0.',
    difficulty: 'Intermediate',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Start_PB', role: 'Start Pushbutton', type: 'MOMENTARY_NO' },
        { address: 'X1', name: 'Stop_PB', role: 'Stop Pushbutton', type: 'MOMENTARY_NC' },
      ],
      outputs: [
        { address: 'Y0', name: 'Main_Contactor', role: 'KM1 Main Contactor' },
        { address: 'Y1', name: 'Star_Contactor', role: 'KM2 Star Contactor' },
        { address: 'Y2', name: 'Delta_Contactor', role: 'KM3 Delta Contactor' },
      ],
    },
    rungs: [
      {
        id: 'r_sd_0',
        rungNumber: 0,
        title: 'Main Contactor & 5s Star Timer (TON)',
        comment: 'Pressing Start latches Main Contactor Y0 and initiates On-Delay Timer T0 (PT = 5000ms).',
        isEnabled: true,
        items: [
          {
            id: 'pb_sd_seal',
            isParallelBranch: true,
            paths: [
              { id: 'p_sd_start', elements: [{ id: 'e_sd_start', type: 'NO', category: 'contact', tag: 'Start_PB', address: 'X0' }] },
              { id: 'p_sd_aux', elements: [{ id: 'e_sd_aux', type: 'NO', category: 'contact', tag: 'Main_Contactor', address: 'Y0' }] },
            ],
          },
          { id: 'e_sd_stop', type: 'NC', category: 'contact', tag: 'Stop_PB', address: 'X1' },
        ],
        outputs: [
          { id: 'out_main_km1', type: 'COIL', category: 'coil', tag: 'Main_Contactor', address: 'Y0' },
          { id: 'timer_star_delay', type: 'TON', category: 'timer', tag: 'Timer_Star_Delta', address: 'T0', presetTimeMs: 5000, label: 'Star Duration (5s)' },
        ],
      },
      {
        id: 'r_sd_1',
        rungNumber: 1,
        title: 'Star Contactor KM2 (Active while T0 is Timing)',
        comment: 'Star Contactor stays energized until Timer T0 is Done (T0.DN).',
        isEnabled: true,
        items: [
          { id: 'e_sd_main_on', type: 'NO', category: 'contact', tag: 'Main_Contactor', address: 'Y0' },
          { id: 'e_sd_t0_not_done', type: 'NC', category: 'contact', tag: 'T0.DN', address: 'T0.DN', label: 'T0 Not Done' },
          { id: 'e_sd_delta_interlock', type: 'NC', category: 'contact', tag: 'Delta_Contactor', address: 'Y2', label: 'Delta Interlock' },
        ],
        outputs: [
          { id: 'out_star_km2', type: 'COIL', category: 'coil', tag: 'Star_Contactor', address: 'Y1', label: 'Star Contactor (Y)' },
        ],
      },
      {
        id: 'r_sd_2',
        rungNumber: 2,
        title: 'Delta Contactor KM3 (Active after T0 is Done)',
        comment: 'Delta Contactor turns ON when Timer T0 is Done (T0.DN) and Star is disconnected.',
        isEnabled: true,
        items: [
          { id: 'e_sd_main_on2', type: 'NO', category: 'contact', tag: 'Main_Contactor', address: 'Y0' },
          { id: 'e_sd_t0_done', type: 'NO', category: 'contact', tag: 'T0.DN', address: 'T0.DN', label: 'T0 Done (5s Passed)' },
          { id: 'e_sd_star_interlock', type: 'NC', category: 'contact', tag: 'Star_Contactor', address: 'Y1', label: 'Star Interlock' },
        ],
        outputs: [
          { id: 'out_delta_km3', type: 'COIL', category: 'coil', tag: 'Delta_Contactor', address: 'Y2', label: 'Delta Contactor (Δ)' },
        ],
      },
    ],
  },
  {
    id: 'conveyor_counter_batch',
    name: 'Conveyor Parts Batch Counter (CTU)',
    category: 'Industrial Control',
    description: 'Automated assembly line conveyor with optical proximity sensor X0 counting boxes with Up-Counter C0 (PV=5). When 5 items are counted, conveyor pauses, diverter gate Y1 activates, and counter auto-resets.',
    difficulty: 'Intermediate',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Opto_Sensor', role: 'Photoelectric Box Sensor', type: 'MOMENTARY_NO' },
        { address: 'X1', name: 'Conveyor_Start', role: 'Conveyor Run Switch', type: 'TOGGLE' },
        { address: 'X2', name: 'Manual_Reset_PB', role: 'Manual Counter Reset', type: 'MOMENTARY_NO' },
      ],
      outputs: [
        { address: 'Y0', name: 'Conveyor_Belt', role: 'Main Conveyor Motor' },
        { address: 'Y1', name: 'Diverter_Gate', role: 'Pneumatic Batch Diverter Pusher' },
        { address: 'Y2', name: 'Batch_Full_Lamp', role: 'Batch Complete Indicator' },
      ],
    },
    rungs: [
      {
        id: 'r_cnt_0',
        rungNumber: 0,
        title: 'Parts Up-Counter CTU (Count = 5)',
        comment: 'Every box passing Opto_Sensor (X0) increments Up-Counter C0.',
        isEnabled: true,
        items: [
          { id: 'e_opto', type: 'NO', category: 'contact', tag: 'Opto_Sensor', address: 'X0', label: 'Box Detected' },
        ],
        outputs: [
          { id: 'cnt_c0', type: 'CTU', category: 'counter', tag: 'Batch_Counter', address: 'C0', presetCount: 5, label: 'Batch Counter (PV=5)' },
        ],
      },
      {
        id: 'r_cnt_1',
        rungNumber: 1,
        title: 'Conveyor Belt Motor Drive',
        comment: 'Conveyor runs when switched ON (X1) and batch is not full (NOT C0.DN).',
        isEnabled: true,
        items: [
          { id: 'e_conv_on', type: 'NO', category: 'contact', tag: 'Conveyor_Start', address: 'X1' },
          { id: 'e_conv_not_full', type: 'NC', category: 'contact', tag: 'C0.DN', address: 'C0.DN', label: 'Batch Not Full' },
        ],
        outputs: [
          { id: 'out_conv_motor', type: 'COIL', category: 'coil', tag: 'Conveyor_Belt', address: 'Y0' },
        ],
      },
      {
        id: 'r_cnt_2',
        rungNumber: 2,
        title: 'Batch Full Diverter & Indicator Lamp',
        comment: 'When Counter C0 reaches 5 (C0.DN), Diverter Y1 & Full Lamp Y2 energize.',
        isEnabled: true,
        items: [
          { id: 'e_cnt_dn', type: 'NO', category: 'contact', tag: 'C0.DN', address: 'C0.DN', label: 'Batch Target Reached' },
        ],
        outputs: [
          { id: 'out_divert', type: 'COIL', category: 'coil', tag: 'Diverter_Gate', address: 'Y1' },
          { id: 'out_full_lamp', type: 'COIL', category: 'coil', tag: 'Batch_Full_Lamp', address: 'Y2' },
        ],
      },
      {
        id: 'r_cnt_3',
        rungNumber: 3,
        title: 'Counter Reset (Manual or Automated)',
        comment: 'Pressing Reset PB (X2) or auto timer resets Counter C0 to 0.',
        isEnabled: true,
        items: [
          { id: 'e_reset_btn', type: 'NO', category: 'contact', tag: 'Manual_Reset_PB', address: 'X2' },
        ],
        outputs: [
          { id: 'out_res_c0', type: 'CTR_RESET', category: 'counter', tag: 'Reset_C0', address: 'C0', label: 'Reset Counter C0' },
        ],
      },
    ],
  },
  {
    id: 'flashing_oscillator',
    name: 'Flashing Beacon Oscillator (Dual TON Clock Generator)',
    category: 'Timers & Counters',
    description: 'Generates a square-wave clock pulse (1s ON / 1s OFF) using two cross-coupled On-Delay timers to drive industrial warning lights or audible buzzers without external pulse hardware.',
    difficulty: 'Intermediate',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Beacon_Enable', role: 'Flashing System Enable Switch', type: 'TOGGLE' },
      ],
      outputs: [
        { address: 'Y0', name: 'Warning_Beacon_Lamp', role: 'Flashing Amber Beacon' },
      ],
    },
    rungs: [
      {
        id: 'r_fl_0',
        rungNumber: 0,
        title: 'Timer T0 (ON Period Timer = 1000ms)',
        comment: 'Timer T0 runs as long as System is Enabled (X0) and Timer T1 is NOT Done.',
        isEnabled: true,
        items: [
          { id: 'e_fl_en', type: 'NO', category: 'contact', tag: 'Beacon_Enable', address: 'X0' },
          { id: 'e_fl_t1_dn', type: 'NC', category: 'contact', tag: 'T1.DN', address: 'T1.DN', label: 'T1 Not Done' },
        ],
        outputs: [
          { id: 't_on_delay0', type: 'TON', category: 'timer', tag: 'Timer_ON_Pulse', address: 'T0', presetTimeMs: 1000, label: 'TON 1.0s' },
        ],
      },
      {
        id: 'r_fl_1',
        rungNumber: 1,
        title: 'Timer T1 (OFF Period Timer = 1000ms)',
        comment: 'Timer T1 triggers when Timer T0 is Done, resetting the cycle.',
        isEnabled: true,
        items: [
          { id: 'e_fl_t0_dn', type: 'NO', category: 'contact', tag: 'T0.DN', address: 'T0.DN', label: 'T0 Done' },
        ],
        outputs: [
          { id: 't_on_delay1', type: 'TON', category: 'timer', tag: 'Timer_OFF_Pulse', address: 'T1', presetTimeMs: 1000, label: 'TON 1.0s' },
        ],
      },
      {
        id: 'r_fl_2',
        rungNumber: 2,
        title: 'Warning Beacon Output Lamp',
        comment: 'Lamp is ON during the first half-cycle (while T0 is timing and T0.DN is false).',
        isEnabled: true,
        items: [
          { id: 'e_fl_en_lamp', type: 'NO', category: 'contact', tag: 'Beacon_Enable', address: 'X0' },
          { id: 'e_fl_t0_not_done', type: 'NC', category: 'contact', tag: 'T0.DN', address: 'T0.DN', label: 'Flash Pulse ON' },
        ],
        outputs: [
          { id: 'out_beacon_lamp', type: 'COIL', category: 'coil', tag: 'Warning_Beacon_Lamp', address: 'Y0' },
        ],
      },
    ],
  },
  {
    id: 'tank_level_control',
    name: 'Automated Water Tank Level Controller with Pump Latch',
    category: 'Process Control',
    description: 'Maintains water reservoir level between Low Float (X0) and High Float (X1) sensors. Automatically turns ON inlet pump Y0 when level drops below Low float and stops when High float triggers, with high alarm lamp.',
    difficulty: 'Intermediate',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Low_Level_Sensor', role: 'Low Float Sensor (Closed when water is low)', type: 'TOGGLE' },
        { address: 'X1', name: 'High_Level_Sensor', role: 'High Float Sensor (Closed when tank is full)', type: 'TOGGLE' },
        { address: 'X2', name: 'Auto_Manual_SW', role: 'Auto Mode Selector Switch', type: 'TOGGLE' },
      ],
      outputs: [
        { address: 'Y0', name: 'Inlet_Water_Pump', role: 'Electric Inlet Filling Pump' },
        { address: 'Y1', name: 'High_Level_Alarm', role: 'High Level Warning Alarm' },
      ],
    },
    rungs: [
      {
        id: 'r_tank_0',
        rungNumber: 0,
        title: 'Inlet Water Pump Latch Control',
        comment: 'Pump turns ON when water is low (X0) and stays sealed-in until High Level (X1) is reached.',
        isEnabled: true,
        items: [
          { id: 'e_tk_auto', type: 'NO', category: 'contact', tag: 'Auto_Manual_SW', address: 'X2', label: 'Auto Mode' },
          {
            id: 'pb_pump_seal',
            isParallelBranch: true,
            paths: [
              { id: 'p_low_flt', elements: [{ id: 'e_low_flt', type: 'NO', category: 'contact', tag: 'Low_Level_Sensor', address: 'X0', label: 'Low Level (Need Fill)' }] },
              { id: 'p_pump_aux', elements: [{ id: 'e_pump_aux', type: 'NO', category: 'contact', tag: 'Inlet_Water_Pump', address: 'Y0', label: 'Pump Aux Latch' }] },
            ],
          },
          { id: 'e_high_flt', type: 'NC', category: 'contact', tag: 'High_Level_Sensor', address: 'X1', label: 'High Level Cutoff' },
        ],
        outputs: [
          { id: 'out_pump', type: 'COIL', category: 'coil', tag: 'Inlet_Water_Pump', address: 'Y0' },
        ],
      },
      {
        id: 'r_tank_1',
        rungNumber: 1,
        title: 'High Water Alarm Indicator',
        comment: 'High Level Strobe Y1 illuminates when water reaches emergency high sensor.',
        isEnabled: true,
        items: [
          { id: 'e_high_alarm_cond', type: 'NO', category: 'contact', tag: 'High_Level_Sensor', address: 'X1', label: 'Tank Full Alert' },
        ],
        outputs: [
          { id: 'out_hi_alarm', type: 'COIL', category: 'coil', tag: 'High_Level_Alarm', address: 'Y1' },
        ],
      },
    ],
  },
  {
    id: 'logic_gates_ladder',
    name: 'Logic Gates Equivalents in Ladder (AND, OR, NAND, NOR, XOR)',
    category: 'Logic Gates',
    description: 'Fundamental reference diagram demonstrating how traditional digital logic gates (AND, OR, NAND, NOR, XOR) are built using series/parallel NO and NC relay contacts in Ladder Logic.',
    difficulty: 'Beginner',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Input_A', role: 'Binary Input A', type: 'TOGGLE' },
        { address: 'X1', name: 'Input_B', role: 'Binary Input B', type: 'TOGGLE' },
      ],
      outputs: [
        { address: 'Y0', name: 'AND_Output', role: 'Y0 = A AND B (Series Contacts)' },
        { address: 'Y1', name: 'OR_Output', role: 'Y1 = A OR B (Parallel Contacts)' },
        { address: 'Y2', name: 'NAND_Output', role: 'Y2 = NOT(A AND B)' },
        { address: 'Y3', name: 'NOR_Output', role: 'Y3 = NOT(A OR B)' },
        { address: 'Y4', name: 'XOR_Output', role: 'Y4 = A XOR B (Cross Contacts)' },
      ],
    },
    rungs: [
      {
        id: 'r_lg_0',
        rungNumber: 0,
        title: 'AND Gate: Two NO Contacts in Series (A · B)',
        comment: 'Output Y0 is TRUE only if both Contact A and Contact B are closed.',
        isEnabled: true,
        items: [
          { id: 'e_and_a', type: 'NO', category: 'contact', tag: 'Input_A', address: 'X0' },
          { id: 'e_and_b', type: 'NO', category: 'contact', tag: 'Input_B', address: 'X1' },
        ],
        outputs: [
          { id: 'out_and', type: 'COIL', category: 'coil', tag: 'AND_Output', address: 'Y0' },
        ],
      },
      {
        id: 'r_lg_1',
        rungNumber: 1,
        title: 'OR Gate: Two NO Contacts in Parallel (A + B)',
        comment: 'Output Y1 is TRUE if either Contact A OR Contact B is closed.',
        isEnabled: true,
        items: [
          {
            id: 'pb_or',
            isParallelBranch: true,
            paths: [
              { id: 'p_or_a', elements: [{ id: 'e_or_a', type: 'NO', category: 'contact', tag: 'Input_A', address: 'X0' }] },
              { id: 'p_or_b', elements: [{ id: 'e_or_b', type: 'NO', category: 'contact', tag: 'Input_B', address: 'X1' }] },
            ],
          },
        ],
        outputs: [
          { id: 'out_or', type: 'COIL', category: 'coil', tag: 'OR_Output', address: 'Y1' },
        ],
      },
      {
        id: 'r_lg_2',
        rungNumber: 2,
        title: 'NAND Gate: Two NC Contacts in Parallel (A · B)',
        comment: 'De Morgan law: NOT(A AND B) = (NOT A) OR (NOT B).',
        isEnabled: true,
        items: [
          {
            id: 'pb_nand',
            isParallelBranch: true,
            paths: [
              { id: 'p_nand_a', elements: [{ id: 'e_nand_a', type: 'NC', category: 'contact', tag: 'Input_A', address: 'X0' }] },
              { id: 'p_nand_b', elements: [{ id: 'e_nand_b', type: 'NC', category: 'contact', tag: 'Input_B', address: 'X1' }] },
            ],
          },
        ],
        outputs: [
          { id: 'out_nand', type: 'COIL', category: 'coil', tag: 'NAND_Output', address: 'Y2' },
        ],
      },
      {
        id: 'r_lg_3',
        rungNumber: 3,
        title: 'NOR Gate: Two NC Contacts in Series (A + B)',
        comment: 'De Morgan law: NOT(A OR B) = (NOT A) AND (NOT B).',
        isEnabled: true,
        items: [
          { id: 'e_nor_a', type: 'NC', category: 'contact', tag: 'Input_A', address: 'X0' },
          { id: 'e_nor_b', type: 'NC', category: 'contact', tag: 'Input_B', address: 'X1' },
        ],
        outputs: [
          { id: 'out_nor', type: 'COIL', category: 'coil', tag: 'NOR_Output', address: 'Y3' },
        ],
      },
      {
        id: 'r_lg_4',
        rungNumber: 4,
        title: 'XOR Gate: Exclusive OR (A · B + A · B)',
        comment: 'Output Y4 is TRUE when A and B have different states.',
        isEnabled: true,
        items: [
          {
            id: 'pb_xor',
            isParallelBranch: true,
            paths: [
              {
                id: 'p_xor_1',
                elements: [
                  { id: 'e_xor_a_no', type: 'NO', category: 'contact', tag: 'Input_A', address: 'X0' },
                  { id: 'e_xor_b_nc', type: 'NC', category: 'contact', tag: 'Input_B', address: 'X1' },
                ],
              },
              {
                id: 'p_xor_2',
                elements: [
                  { id: 'e_xor_a_nc', type: 'NC', category: 'contact', tag: 'Input_A', address: 'X0' },
                  { id: 'e_xor_b_no', type: 'NO', category: 'contact', tag: 'Input_B', address: 'X1' },
                ],
              },
            ],
          },
        ],
        outputs: [
          { id: 'out_xor', type: 'COIL', category: 'coil', tag: 'XOR_Output', address: 'Y4' },
        ],
      },
    ],
  },
  {
    id: 'temp_math_control',
    name: 'Analog Temperature Threshold & Math Calculator (GT / LT / ADD)',
    category: 'Process Control',
    description: 'Reads Process Value register D0 (Temperature in °C). If Temp > 75°C (GT Comparator), activates Cooling Fan Y0. If Temp < 40°C (LT Comparator), activates Heater Y1. Performs automatic moving average math calculation in register D1.',
    difficulty: 'Advanced',
    tagsMapping: {
      inputs: [
        { address: 'X0', name: 'Temp_Control_Enable', role: 'Master Temperature Loop Enable', type: 'TOGGLE' },
        { address: 'X1', name: 'Simulate_Heat_Up', role: 'Simulate Heater Increment (+5°C)', type: 'MOMENTARY_NO' },
      ],
      outputs: [
        { address: 'Y0', name: 'Cooling_Fan', role: 'High Temp Exhaust Cooling Fan' },
        { address: 'Y1', name: 'Electric_Heater', role: 'Heating Element Contactor' },
      ],
    },
    rungs: [
      {
        id: 'r_tmp_0',
        rungNumber: 0,
        title: 'Temperature Sensor Increment (ADD 5 to D0)',
        comment: 'Pressing X1 adds 5 to register D0 (Temperature value).',
        isEnabled: true,
        items: [
          { id: 'e_tmp_heat_pulse', type: 'RISING_EDGE', category: 'contact', tag: 'Simulate_Heat_Up', address: 'X1', label: 'Heat Step Pulse' },
        ],
        outputs: [
          { id: 'math_add_temp', type: 'ADD', category: 'math', tag: 'Temp_Add', address: 'D0', sourceA: 'D0', sourceB: '5', destination: 'D0', label: 'D0 := D0 + 5' },
        ],
      },
      {
        id: 'r_tmp_1',
        rungNumber: 1,
        title: 'High Temperature Threshold Comparator (GT D0 > 75)',
        comment: 'If Temperature in D0 is greater than 75°C, energizes Exhaust Cooling Fan Y0.',
        isEnabled: true,
        items: [
          { id: 'e_tmp_en1', type: 'NO', category: 'contact', tag: 'Temp_Control_Enable', address: 'X0' },
          { id: 'comp_gt_75', type: 'GT', category: 'comparator', tag: 'High_Temp_Check', address: 'D0', sourceA: 'D0', sourceB: '75', label: 'D0 > 75°C' },
        ],
        outputs: [
          { id: 'out_fan', type: 'COIL', category: 'coil', tag: 'Cooling_Fan', address: 'Y0' },
        ],
      },
      {
        id: 'r_tmp_2',
        rungNumber: 2,
        title: 'Low Temperature Threshold Comparator (LT D0 < 40)',
        comment: 'If Temperature in D0 is less than 40°C, energizes Electric Heater Y1.',
        isEnabled: true,
        items: [
          { id: 'e_tmp_en2', type: 'NO', category: 'contact', tag: 'Temp_Control_Enable', address: 'X0' },
          { id: 'comp_lt_40', type: 'LT', category: 'comparator', tag: 'Low_Temp_Check', address: 'D0', sourceA: 'D0', sourceB: '40', label: 'D0 < 40°C' },
        ],
        outputs: [
          { id: 'out_heater', type: 'COIL', category: 'coil', tag: 'Electric_Heater', address: 'Y1' },
        ],
      },
    ],
  },
];
