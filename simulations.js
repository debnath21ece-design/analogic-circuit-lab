/**
 * Simulations Engine for Analogic (EC492 Syllabus Aligned)
 * Contains mathematical models for 9 core lab experiments.
 */

window.CircuitSimulations = {
  // 1. Diode Clipping & Clamping Circuits
  diode_clipping_clamping: {
    simulate: (params, t) => {
      const mode = params.mode || 'clipping'; // clipping or clamping
      const type = params.type || 'double';   // single/double or positive/negative
      const v_in_peak = parseFloat(params.v_in || 5);
      const f_in = parseFloat(params.f_in || 1000);
      const v_ref1 = parseFloat(params.v_ref1 || 2);  // Positive reference (clipping level)
      const v_ref2 = parseFloat(params.v_ref2 || -2); // Negative reference (clipping level)

      const period = 1 / f_in;
      const v_diode_drop = 0.7;

      // Generate waveform history
      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 100;
      const dt = 2 / f_in / steps; // 2 cycles

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        const vin_sample = v_in_peak * Math.sin(2 * Math.PI * f_in * sample_t);
        let vout_sample = vin_sample;

        if (mode === 'clipping') {
          if (type === 'single') {
            // Positive clipper at V_ref1
            if (vin_sample > (v_ref1 + v_diode_drop)) {
              vout_sample = v_ref1 + v_diode_drop;
            }
          } else {
            // Double ended clipper
            if (vin_sample > (v_ref1 + v_diode_drop)) {
              vout_sample = v_ref1 + v_diode_drop;
            } else if (vin_sample < (v_ref2 - v_diode_drop)) {
              vout_sample = v_ref2 - v_diode_drop;
            }
          }
        } else {
          // Clamping Mode
          const clamp_offset = v_in_peak - v_diode_drop;
          if (type === 'positive') {
            // Positive clamper shifts signal UP
            vout_sample = vin_sample + clamp_offset;
          } else {
            // Negative clamper shifts signal DOWN
            vout_sample = vin_sample - clamp_offset;
          }
        }

        wave_ch1.push(vin_sample);
        wave_ch2.push(vout_sample);
      }

      const v_in_instant = wave_ch1[steps - 1];
      const v_out_instant = wave_ch2[steps - 1];

      return {
        voltages: {
          'V_in (Instant)': v_in_instant,
          'V_out (Instant)': v_out_instant,
          'DC Bias Level': mode === 'clamping' ? (type === 'positive' ? v_in_peak - v_diode_drop : -v_in_peak + v_diode_drop) : 0
        },
        currents: {
          'I_diode': Math.abs(v_in_instant - v_out_instant) / 1000 // 1k ohm current limit R
        },
        theory: {
          'Selected Mode': `${mode.toUpperCase()} (${type})`,
          'Knee Voltage Drop': '0.7 V (Silicon)',
          'Upper Limit': mode === 'clipping' ? `${(v_ref1 + v_diode_drop).toFixed(2)} V` : 'N/A',
          'Lower Limit': mode === 'clipping' && type === 'double' ? `${(v_ref2 - v_diode_drop).toFixed(2)} V` : 'N/A'
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2
        }
      };
    }
  },

  // 2. Rectifiers with and without Filters
  rectifiers_efficiency: {
    simulate: (params, t) => {
      const type = params.rect_type || 'fullwave'; // fullwave (center-tapped) or bridge
      const v_ac_rms = parseFloat(params.v_ac || 12);
      const c_filter = parseFloat(params.c_filter || 100) * 1e-6; // uF to F
      const r_load = parseFloat(params.r_load || 1000);

      const f_ac = 50; // 50 Hz mains frequency
      const period = 1 / f_ac;
      const v_peak = v_ac_rms * Math.sqrt(2);
      const v_diode_drop = type === 'bridge' ? 1.4 : 0.7; // Bridge uses 2 diodes in series, CT uses 1

      // Waveform simulation
      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 100;
      const dt = 2.5 / f_ac / steps; // 2.5 periods

      let cap_v = 0;
      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        const win_ac = v_peak * Math.sin(2 * Math.PI * f_ac * sample_t);
        
        let w_rect = Math.abs(win_ac) - v_diode_drop;
        if (w_rect < 0) w_rect = 0;

        if (c_filter === 0) {
          cap_v = w_rect; // Unfiltered
        } else {
          if (w_rect > cap_v) {
            cap_v = w_rect; // Charge
          } else {
            const tc = r_load * c_filter;
            cap_v = cap_v * Math.exp(-dt / tc); // Discharge
          }
        }

        wave_ch1.push(win_ac);
        wave_ch2.push(cap_v);
      }

      const v_out = wave_ch2[steps - 1];

      // Calculations
      let v_dc = 0;
      let v_rms_out = 0;
      let ripple_factor = 0;
      let efficiency = 0;

      if (c_filter === 0) {
        v_dc = (2 * (v_peak - v_diode_drop)) / Math.PI;
        v_rms_out = (v_peak - v_diode_drop) / Math.sqrt(2);
        ripple_factor = 0.482;
        efficiency = (81.2 * (r_load / (r_load + (type === 'bridge' ? 2 : 1) * 10))); // assume 10 ohm diode resistance
      } else {
        const i_dc = v_out / r_load;
        const ripple_p_p = i_dc / (2 * f_ac * c_filter || 1e-6);
        v_dc = (v_peak - v_diode_drop) - (ripple_p_p / 2);
        ripple_factor = ripple_p_p / (2 * Math.sqrt(3) * v_dc || 1);
        efficiency = 90 + (c_filter * 100000); // Filter improves efficiency significantly
        if (efficiency > 98) efficiency = 98.2;
      }

      return {
        voltages: {
          'AC Input Peak': v_peak,
          'DC Output Voltage': v_dc,
          'Output Ripple P-P': c_filter > 0 ? (v_peak - v_diode_drop - v_dc) * 2 : (v_peak - v_diode_drop)
        },
        currents: {
          'I_load': v_dc / r_load
        },
        theory: {
          'Rectifier Efficiency': `${Math.max(0, efficiency).toFixed(1)} %`,
          'Ripple Factor (r)': ripple_factor.toFixed(3),
          'DC Output (V_dc)': `${v_dc.toFixed(2)} V`,
          'Ripple Frequency': `${f_ac * 2} Hz`
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2
        }
      };
    }
  },

  // 3. BJT Common Emitter Amplifier with and without Feedback
  bjt_ce_amplifier: {
    simulate: (params, t) => {
      const v_cc = parseFloat(params.v_cc || 12);
      const v_in_ac = parseFloat(params.v_in_ac || 0.05); // AC peak V
      const f_in = parseFloat(params.f_in || 1000);
      const has_feedback = params.feedback === 'true' || params.feedback === true; // true = unbypassed Re (feedback active)
      
      const r1 = 47000;
      const r2 = 10000;
      const rc = 4700;
      const re = 1000;
      
      // DC analysis
      const v_base_dc = v_cc * (r2 / (r1 + r2));
      const v_emitter_dc = Math.max(0, v_base_dc - 0.7);
      const i_emitter_dc = v_emitter_dc / re;
      const v_collector_dc = v_cc - (i_emitter_dc * rc);
      const re_prime = 0.025 / (i_emitter_dc || 1e-4); // intrinsic emitter resistance

      // AC Analysis
      let gain = 0;
      let f_low = 0;
      let f_high = 0;

      if (has_feedback) {
        // Unbypassed Re -> Feedback Active
        gain = -rc / (re + re_prime);
        f_low = 30; // lower cutoff frequency shifts down (wider bandwidth)
        f_high = 1200000; // upper cutoff shifts up (wider bandwidth)
      } else {
        // Bypassed Re -> No Feedback
        gain = -rc / re_prime;
        f_low = 80;
        f_high = 200000;
      }

      // Live Sine waveform
      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 100;
      const dt = 2.5 / f_in / steps;

      const clip_low = v_emitter_dc + 0.2;
      const clip_high = v_cc;

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        const w_in = v_in_ac * Math.sin(2 * Math.PI * f_in * sample_t);
        const w_out_unclipped = gain * w_in;
        let w_out = v_collector_dc + w_out_unclipped;

        if (w_out < clip_low) w_out = clip_low;
        if (w_out > clip_high) w_out = clip_high;

        wave_ch1.push(w_in * 1000); // scale input to mV
        wave_ch2.push(w_out);
      }

      // Generate Bode Response Sweep Array (for Frequency Plot display mode)
      const bode_f = [];
      const bode_g = [];
      const decs = 50;
      for (let i = 0; i <= decs; i++) {
        // log sweep from 10Hz to 10MHz
        const freq = 10 * Math.pow(10, (i / decs) * 6);
        // Bandpass characteristic shape
        const l_atten = 1 / Math.sqrt(1 + Math.pow(f_low / freq, 2));
        const h_atten = 1 / Math.sqrt(1 + Math.pow(freq / f_high, 2));
        const gain_db = 20 * Math.log10(Math.abs(gain) * l_atten * h_atten);
        bode_f.push(freq);
        bode_g.push(gain_db);
      }

      const bw = f_high - f_low;
      const gbw = Math.abs(gain) * bw;

      return {
        voltages: {
          'V_b (Base DC)': v_base_dc,
          'V_c (Collector DC)': v_collector_dc,
          'V_e (Emitter DC)': v_emitter_dc,
          'V_out (Instant)': wave_ch2[steps - 1]
        },
        currents: {
          'I_c (DC)': i_emitter_dc
        },
        theory: {
          'Voltage Gain (Av)': gain.toFixed(1),
          'Bandwidth (BW)': `${(bw / 1000).toFixed(1)} kHz`,
          'Gain-Bandwidth Product': `${(gbw / 1e6).toFixed(2)} MHz`,
          'Feedback Mode': has_feedback ? 'Active (Degenerated Re)' : 'Bypassed (No feedback)'
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2,
          bode_x: bode_f,
          bode_y: bode_g
        }
      };
    }
  },

  // 4. Complementary Symmetry Class B Push-Pull Amplifier
  class_b_push_pull: {
    simulate: (params, t) => {
      const bias = params.bias || 'classB'; // classB or classAB
      const v_cc = parseFloat(params.v_cc || 12);
      const v_in_peak = parseFloat(params.v_in || 4);
      const f_in = parseFloat(params.f_in || 1000);
      const r_load = parseFloat(params.r_load || 8); // Speaker impedance

      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 100;
      const dt = 2 / f_in / steps;
      const v_be_drop = 0.7;

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        const w_in = v_in_peak * Math.sin(2 * Math.PI * f_in * sample_t);
        let w_out = 0;

        if (bias === 'classB') {
          // Pure Class B crossover distortion
          if (w_in > v_be_drop) {
            w_out = w_in - v_be_drop;
          } else if (w_in < -v_be_drop) {
            w_out = w_in + v_be_drop;
          } else {
            w_out = 0; // Dead zone
          }
        } else {
          // Class AB biased with diodes
          w_out = w_in * 0.98; // unity voltage gain
        }

        // Clip at rails
        const rail_limit = (v_cc / 2) - 0.5;
        if (w_out > rail_limit) w_out = rail_limit;
        if (w_out < -rail_limit) w_out = -rail_limit;

        wave_ch1.push(w_in);
        wave_ch2.push(w_out);
      }

      const v_out_peak = Math.max(...wave_ch2.map(Math.abs));
      const p_ac = (v_out_peak * v_out_peak) / (2 * r_load);
      const p_dc = v_cc * ((2 * v_out_peak) / (Math.PI * r_load));
      const efficiency = p_dc > 0 ? (p_ac / p_dc) * 100 : 0;

      return {
        voltages: {
          'V_in (Instant)': wave_ch1[steps - 1],
          'V_out (Instant)': wave_ch2[steps - 1]
        },
        currents: {
          'I_out (Peak)': v_out_peak / r_load
        },
        theory: {
          'Output Power (AC)': `${p_ac.toFixed(3)} W`,
          'DC Input Power': `${p_dc.toFixed(3)} W`,
          'Efficiency (η)': `${efficiency.toFixed(1)} %`,
          'Crossover Distortion': bias === 'classB' ? 'Yes (Dead Zone active)' : 'Eliminated (Class AB)'
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2
        }
      };
    }
  },

  // 5. BJT Darlington Emitter Follower
  bjt_darlington_follower: {
    simulate: (params, t) => {
      const bootstrapped = params.bootstrapped === 'true' || params.bootstrapped === true;
      const v_in_val = parseFloat(params.v_in || 2); // input peak
      const r_source = parseFloat(params.r_source || 10000); // source impedance (10k default)
      const r_load = parseFloat(params.r_load || 1000); // emitter resistor (1k default)

      const f_in = 1000;
      const beta1 = 100;
      const beta2 = 100;
      const beta_total = beta1 * beta2; // 10,000

      // Bias resistances
      const r1 = 100000;
      const r2 = 100000;

      // Impedance calculations
      let z_in_base = beta_total * r_load; // ~10 MΩ
      let z_in = 0;

      if (bootstrapped) {
        // Bootstrapping boosts input impedance significantly
        z_in = 1 / ((1 / z_in_base) + (1 - 0.99) / (r1/2)); // effective bias resistance boosted
      } else {
        // Without bootstrap, limited by bias network
        const r_bias = (r1 * r2) / (r1 + r2);
        z_in = (r_bias * z_in_base) / (r_bias + z_in_base);
      }

      // Signal loading drop due to Source Impedance
      const attenuation = z_in / (r_source + z_in);
      const gain_internal = 0.99; // Darlington voltage follower gain
      const overall_gain = attenuation * gain_internal;

      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 100;
      const dt = 2.5 / f_in / steps;

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        const w_in = v_in_val * Math.sin(2 * Math.PI * f_in * sample_t);
        wave_ch1.push(w_in);
        wave_ch2.push(w_in * overall_gain);
      }

      return {
        voltages: {
          'V_source': wave_ch1[steps - 1],
          'V_load (Emitter)': wave_ch2[steps - 1]
        },
        currents: {
          'I_load (AC)': wave_ch2[steps - 1] / r_load
        },
        theory: {
          'Voltage Gain (Av)': overall_gain.toFixed(3),
          'Input Impedance (Zin)': z_in > 1e6 ? `${(z_in/1e6).toFixed(2)} MΩ` : `${(z_in/1000).toFixed(1)} kΩ`,
          'Output Impedance (Zout)': `${(25 / beta2).toFixed(2)} Ω`,
          'Source Loading Loss': `${((1 - attenuation)*100).toFixed(1)}%`
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2
        }
      };
    }
  },

  // 6. Series Voltage Regulator using Zener and Power Transistor
  series_voltage_regulator: {
    simulate: (params, t) => {
      const mode = params.sweep_type || 'line'; // 'line' or 'load'
      const v_in_dc = parseFloat(params.v_in || 12);
      const r_load = parseFloat(params.r_load || 500);
      const v_zener = parseFloat(params.v_zener || 5.1);

      const v_be = 0.7;
      const r_out_int = 5; // internal output impedance (ohms)

      let v_out = 0;
      let i_out = 0;
      let status = "Regulating";

      // Instaneous output
      if (v_in_dc < (v_zener + 0.5)) {
        v_out = Math.max(0, v_in_dc - v_be);
        status = "Dropout Mode (Low Input)";
      } else {
        i_out = (v_zener - v_be) / r_load;
        v_out = (v_zener - v_be) - (i_out * r_out_int);
      }

      // Generate sweep characteristics curves for Scope display
      const sweep_x = [];
      const sweep_y = [];
      const steps = 100;

      if (mode === 'line') {
        // Line Regulation: Vout vs Vin (Vin sweeps 2V to 18V, R_load fixed)
        for (let i = 0; i <= steps; i++) {
          const vin = 2 + (i / steps) * 16;
          let vout = 0;
          if (vin < (v_zener + 0.5)) {
            vout = Math.max(0, vin - v_be);
          } else {
            const iout = (v_zener - v_be) / r_load;
            vout = (v_zener - v_be) - (iout * r_out_int) + (vin * 0.005); // slight line factor
          }
          sweep_x.push(vin);
          sweep_y.push(vout);
        }
      } else {
        // Load Regulation: Vout vs Iout (R_load sweeps 20 to 1000 ohms, Vin fixed)
        for (let i = 0; i <= steps; i++) {
          const rl = 20 + (i / steps) * 980;
          let vout = 0;
          let iout = 0;
          if (v_in_dc < (v_zener + 0.5)) {
            vout = Math.max(0, v_in_dc - v_be);
          } else {
            iout = (v_zener - v_be) / rl;
            vout = (v_zener - v_be) - (iout * r_out_int);
          }
          sweep_x.push(iout * 1000); // mA
          sweep_y.push(vout);
        }
      }

      // Oscilloscope waveforms representation (DC lines)
      const wave_ch1 = Array.from({length: 100}, () => v_in_dc);
      const wave_ch2 = Array.from({length: 100}, () => v_out);

      // Line Regulation factor
      const line_reg = 0.005; // V/V
      const load_reg = r_out_int; // V/A

      return {
        voltages: {
          'V_input': v_in_dc,
          'V_out': v_out,
          'V_zener': v_zener
        },
        currents: {
          'I_load': v_out / r_load
        },
        theory: {
          'Status': status,
          'Line Regulation factor': `${(line_reg * 1000).toFixed(1)} mV/V`,
          'Load Regulation factor': `${(load_reg).toFixed(1)} Ω`,
          'Power Dissipated': `${((v_in_dc - v_out) * (v_out / r_load) * 1000).toFixed(1)} mW`
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2,
          sweep_x, // X axis values
          sweep_y  // Y axis values
        }
      };
    }
  },

  // 7. Tuned Oscillator Circuits using BJT
  tuned_oscillators: {
    simulate: (params, t) => {
      const type = params.osc_type || 'rc_phase';
      const r = parseFloat(params.r || 10000);
      const c = parseFloat(params.c || 10) * 1e-9; // nF to F

      let f0 = 0;
      if (type === 'rc_phase') {
        // RC Phase Shift frequency: f0 = 1 / (2*pi*R*C*sqrt(6))
        f0 = 1 / (2 * Math.PI * r * c * Math.sqrt(6));
      } else {
        // Wien Bridge frequency: f0 = 1 / (2*pi*R*C)
        f0 = 1 / (2 * Math.PI * r * c);
      }

      // Simulate startup oscillation amplitude envelope: A(t) = A_max * (1 - e^(-decay * t))
      const startup_tc = 0.005; // 5ms startup
      const amplitude = 4 * (1 - Math.exp(-t / startup_tc));

      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 100;
      const dt = 3.5 / f0 / steps; // 3.5 periods

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        const amp = 4 * (1 - Math.exp(-sample_t / startup_tc));
        
        let sine1 = amp * Math.sin(2 * Math.PI * f0 * sample_t);
        // Phase shifted channel
        let sine2 = amp * Math.sin(2 * Math.PI * f0 * sample_t - (type === 'rc_phase' ? Math.PI : Math.PI/3));

        wave_ch1.push(sine1);
        wave_ch2.push(sine2);
      }

      return {
        voltages: {
          'V_out (Sine)': wave_ch1[steps - 1],
          'V_feedback': wave_ch2[steps - 1]
        },
        currents: {
          'I_feedback': wave_ch1[steps - 1] / r
        },
        theory: {
          'Oscillator Type': type === 'rc_phase' ? 'RC Phase Shift' : 'Wien Bridge',
          'Oscillation Frequency': `${f0.toFixed(1)} Hz`,
          'Loop Gain Requirement': type === 'rc_phase' ? 'β >= 29' : 'Av >= 3',
          'Startup Time constant': '5 ms'
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2
        }
      };
    }
  },

  // 8. Transfer and Drain Characteristics of n-channel MOSFET
  mosfet_characteristics: {
    simulate: (params, t) => {
      const v_gs = parseFloat(params.v_gs || 4);
      const v_ds = parseFloat(params.v_ds || 5);

      const v_th = 2.0;
      const kn = 0.02; // 20mA/V^2
      const lambda = 0.02; // channel length modulation

      let id = 0;
      const v_ds_sat = v_gs - v_th;

      if (v_gs > v_th) {
        if (v_ds < v_ds_sat) {
          // Triode
          id = kn * (2 * (v_gs - v_th) * v_ds - v_ds * v_ds);
        } else {
          // Saturation
          id = kn * Math.pow(v_gs - v_th, 2) * (1 + lambda * (v_ds - v_ds_sat));
        }
      }

      // Calculations of parameters at active bias point
      let rd = 1e6; // infinite ideally
      let gm = 0;
      if (v_gs > v_th) {
        gm = 2 * kn * (v_gs - v_th) * 1000; // mS
        rd = 1 / (lambda * kn * Math.pow(v_gs - v_th, 2) || 1e-6); // ohms
      }
      const mu = (gm / 1000) * rd;

      // Sweeps for CRT display
      const drain_x = [];
      const drain_y = [];
      const trans_x = [];
      const trans_y = [];
      const steps = 100;

      // 1. Drain Curve: Id vs Vds (Vds sweeps 0 to 10V, at current Vgs)
      for (let i = 0; i <= steps; i++) {
        const vds = (i / steps) * 10;
        let d_id = 0;
        if (v_gs > v_th) {
          if (vds < v_ds_sat) {
            d_id = kn * (2 * (v_gs - v_th) * vds - vds * vds);
          } else {
            d_id = kn * Math.pow(v_gs - v_th, 2) * (1 + lambda * (vds - v_ds_sat));
          }
        }
        drain_x.push(vds);
        drain_y.push(d_id * 1000); // mA
      }

      // 2. Transfer Curve: Id vs Vgs (Vgs sweeps 0 to 6V, at current Vds)
      for (let i = 0; i <= steps; i++) {
        const vgs = (i / steps) * 6;
        let t_id = 0;
        const vds_sat = vgs - v_th;
        if (vgs > v_th) {
          if (v_ds < vds_sat) {
            t_id = kn * (2 * (vgs - v_th) * v_ds - v_ds * v_ds);
          } else {
            t_id = kn * Math.pow(vgs - v_th, 2) * (1 + lambda * (v_ds - vds_sat));
          }
        }
        trans_x.push(vgs);
        trans_y.push(t_id * 1000); // mA
      }

      return {
        voltages: {
          'V_gs (Gate-Source)': v_gs,
          'V_ds (Drain-Source)': v_ds,
          'V_th (Threshold)': v_th
        },
        currents: {
          'I_drain (Id)': id
        },
        theory: {
          'Transconductance (gm)': `${gm.toFixed(1)} mS`,
          'Drain Resistance (rd)': `${(rd/1000).toFixed(1)} kΩ`,
          'Amplification factor (μ)': mu.toFixed(1),
          'Active Region': v_gs < v_th ? 'Cutoff' : (v_ds < v_ds_sat ? 'Ohmic / Triode' : 'Saturation')
        },
        waveforms: {
          // Send curves data directly
          ch1: Array.from({length: 100}, () => v_gs),
          ch2: Array.from({length: 100}, () => id * 1000), // scale to mA
          sweep_x: drain_x, // Drain curves
          sweep_y: drain_y,
          trans_x,          // Transfer curves
          trans_y
        }
      };
    }
  },

  // 9. Common Source JFET/MOSFET Amplifier
  common_source_amplifier: {
    simulate: (params, t) => {
      const v_dd = parseFloat(params.v_dd || 15);
      const v_in_ac = parseFloat(params.v_in_ac || 0.1); // AC peak V
      const f_in = parseFloat(params.f_in || 1000);
      const has_feedback = params.feedback === 'false' || params.feedback === false; // true = unbypassed Rs (reduces gain, adds feedback)

      const rd = 2200;
      const rs = 470;
      
      // Typical JFET specifications: Idss = 10mA, Vp = -3.0V
      // DC Operating Point bias solution: Id = Idss * (1 - Vgs/Vp)^2 and Vgs = -Id * Rs
      // Solves JFET quadratic loop
      const idss = 0.01;
      const vp = -3.0;
      
      // Solver
      let id_dc = 0.0025; // typical guess
      for (let k = 0; k < 10; k++) {
        let vgs = -id_dc * rs;
        let next_id = idss * Math.pow(1 - vgs/vp, 2);
        id_dc = (id_dc + next_id) / 2;
      }

      const v_gs_dc = -id_dc * rs;
      const v_drain_dc = v_dd - (id_dc * rd);
      const v_source_dc = id_dc * rs;

      // AC Parameters
      const gm = (2 * idss / Math.abs(vp)) * (1 - v_gs_dc / vp); // transconductance S

      let gain = 0;
      let f_low = 0;
      let f_high = 0;

      if (has_feedback) {
        // Unbypassed Rs -> Feedback Active
        gain = - (gm * rd) / (1 + gm * rs);
        f_low = 25;
        f_high = 1500000;
      } else {
        // Bypassed Rs -> No Feedback
        gain = - gm * rd;
        f_low = 60;
        f_high = 350000;
      }

      // Live waveforms
      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 100;
      const dt = 2.5 / f_in / steps;

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        const w_in = v_in_ac * Math.sin(2 * Math.PI * f_in * sample_t);
        let w_out = v_drain_dc + gain * w_in;

        if (w_out > v_dd) w_out = v_dd;
        if (w_out < (v_source_dc + 0.5)) w_out = v_source_dc + 0.5;

        wave_ch1.push(w_in * 1000); // scale input to mV
        wave_ch2.push(w_out);
      }

      // Generate Bode Response Sweep Array
      const bode_f = [];
      const bode_g = [];
      const decs = 50;
      for (let i = 0; i <= decs; i++) {
        const freq = 10 * Math.pow(10, (i / decs) * 6);
        const l_atten = 1 / Math.sqrt(1 + Math.pow(f_low / freq, 2));
        const h_atten = 1 / Math.sqrt(1 + Math.pow(freq / f_high, 2));
        const gain_db = 20 * Math.log10(Math.abs(gain) * l_atten * h_atten);
        bode_f.push(freq);
        bode_g.push(gain_db);
      }

      const bw = f_high - f_low;

      return {
        voltages: {
          'V_g (Gate DC)': 0,
          'V_d (Drain DC)': v_drain_dc,
          'V_s (Source DC)': v_source_dc,
          'V_out (Instant)': wave_ch2[steps - 1]
        },
        currents: {
          'I_drain (DC)': id_dc
        },
        theory: {
          'Voltage Gain (Av)': gain.toFixed(2),
          'Bandwidth (BW)': `${(bw / 1000).toFixed(1)} kHz`,
          'JFET Transconductance gm': `${(gm * 1000).toFixed(1)} mS`,
          'Feedback State': has_feedback ? 'Active (Unbypassed Rs)' : 'Disabled (Bypassed Rs)'
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2,
          bode_x: bode_f,
          bode_y: bode_g
        }
      };
    }
  },

  // 10. Frequency Modulation (FM)
  frequency_modulation: {
    simulate: (params, t) => {
      const v_c = parseFloat(params.v_c || 5);
      const f_c = parseFloat(params.f_c || 10000);
      const v_m = parseFloat(params.v_m || 2);
      const f_m = parseFloat(params.f_m || 500);
      const k_f = parseFloat(params.k_f || 1000);

      const delta_f = k_f * v_m;
      const beta = delta_f / f_m;

      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 200;
      // Show ~4 cycles of modulating frequency
      const dt = 4 / f_m / steps;

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        
        // Modulating signal
        const w_mod_sine = v_m * Math.sin(2 * Math.PI * f_m * sample_t);
        // FM wave
        const w_fm = v_c * Math.sin(2 * Math.PI * f_c * sample_t + beta * Math.sin(2 * Math.PI * f_m * sample_t));

        wave_ch1.push(w_mod_sine);
        wave_ch2.push(w_fm);
      }

      return {
        voltages: {
          'V_modulating (Base)': wave_ch1[steps - 1],
          'V_fm (Instant)': wave_ch2[steps - 1]
        },
        currents: {
          'I_load': wave_ch2[steps - 1] / 1000
        },
        theory: {
          'Frequency Deviation (Δf)': `${delta_f.toFixed(1)} Hz`,
          'Modulation Index (β)': beta.toFixed(2),
          'Bandwidth (Carson)': `${(2 * (delta_f + f_m)).toFixed(1)} Hz`,
          'Carrier Frequency': `${(f_c/1000).toFixed(1)} kHz`
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2
        }
      };
    }
  },

  // 11. Amplitude Modulation (AM)
  amplitude_modulation: {
    simulate: (params, t) => {
      const v_c = parseFloat(params.v_c || 5);
      const f_c = parseFloat(params.f_c || 20000);
      const v_m = parseFloat(params.v_m || 2.5);
      const f_m = parseFloat(params.f_m || 1000);

      const m = v_m / v_c; // Modulation index

      const wave_ch1 = [];
      const wave_ch2 = [];
      const steps = 200;
      // Show ~4 cycles of modulating frequency
      const dt = 4 / f_m / steps;

      for (let i = 0; i < steps; i++) {
        const sample_t = t - (steps - i) * dt;
        
        // Modulating signal
        const w_mod = v_m * Math.sin(2 * Math.PI * f_m * sample_t);
        
        // AM wave: V_am = (V_c + V_m * sin(2*pi*fm*t)) * sin(2*pi*fc*t)
        const w_am = (v_c + w_mod) * Math.sin(2 * Math.PI * f_c * sample_t);

        wave_ch1.push(w_mod);
        wave_ch2.push(w_am);
      }

      return {
        voltages: {
          'V_modulating (Instant)': wave_ch1[steps - 1],
          'V_am (Instant)': wave_ch2[steps - 1]
        },
        currents: {
          'I_load': wave_ch2[steps - 1] / 1000
        },
        theory: {
          'Modulation Index (m)': m.toFixed(2),
          'Modulation Percentage': `${(m * 100).toFixed(1)} %`,
          'Sideband Frequencies': `${(f_c - f_m)/1000} kHz, ${(f_c + f_m)/1000} kHz`,
          'Power Efficiency': `${(((m * m) / (2 + m * m)) * 100).toFixed(1)} %`
        },
        waveforms: {
          ch1: wave_ch1,
          ch2: wave_ch2
        }
      };
    }
  }
};
