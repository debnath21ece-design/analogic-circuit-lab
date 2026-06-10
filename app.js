/**
 * Analogic - Main Application Controller (EC492 Syllabus Aligned)
 * Manages UI, simulation loop, virtual instruments (DMM & Oscilloscope/Grapher),
 * and Lab Notebook persistence/export.
 */

// Application State
let activeExperimentId = 'diode_clipping_clamping';
let activeControls = {};
let simulations = window.CircuitSimulations;
let schematics = window.CircuitSchematics;
let lastSimulationResult = {};
let dmmMode = 'voltage'; // voltage or current
let t = 0;
let lastFrameTime = performance.now();

// Experiment Configurations matching the syllabus
const experimentConfigs = {
  diode_clipping_clamping: {
    title: "Exp 1. Diode Clipping & Clamping Circuits",
    objective: "To design and test diode clipping circuits (single and double-ended) and clamping circuits (positive and negative).",
    theory: "<strong>Clipping Circuits:</strong> Used to select and limit a portion of the input signal wave above or below a certain reference level. A single-ended clipper cuts off one peak. A double-ended clipper uses two reference voltages (V_ref1, V_ref2) to chop both positive and negative peaks.<br><br><strong>Clamping Circuits:</strong> Introduce a DC level shift to an AC signal. A positive clamper shifts the entire wave upward so its lowest peak sits on 0V (or a DC bias), while a negative clamper shifts the wave downward.",
    formula: "Clipping: Vout = clamp(Vin, Vref2-0.7, Vref1+0.7) | Clamping: Vout = Vin ± (Vpeak - 0.7)",
    pinouts: `<strong>Diodes:</strong> 1N4148 Silicon (V_knee ≈ 0.7V)<br><strong>Series Resistor:</strong> 1.0 kΩ`,
    controls: [
      { id: 'mode', label: 'Circuit Mode', type: 'select', options: [{val: 'clipping', label: 'Diode Clipper'}, {val: 'clamping', label: 'Diode Clamper'}], default: 'clipping' },
      { id: 'type', label: 'Configuration', type: 'select', options: [{val: 'double', label: 'Double-Ended / Negative'}, {val: 'single', label: 'Single-Ended / Positive'}], default: 'double' },
      { id: 'v_in', label: 'AC Input Amplitude (Vp)', min: 1, max: 10, step: 0.5, default: 6, unit: 'V' },
      { id: 'f_in', label: 'AC Input Frequency', min: 100, max: 5000, step: 100, default: 1000, unit: 'Hz' },
      { id: 'v_ref1', label: 'Positive Ref Battery V_ref1 (if Clip)', min: 0, max: 5, step: 0.1, default: 2, unit: 'V' },
      { id: 'v_ref2', label: 'Negative Ref Battery V_ref2 (if Clip)', min: -5, max: 0, step: 0.1, default: -2, unit: 'V' }
    ],
    probes: ['V_in (Instant)', 'V_out (Instant)', 'DC Bias Level', 'GND']
  },
  rectifiers_efficiency: {
    title: "Exp 2. Full Wave & Bridge Rectifiers",
    objective: "To design full-wave and bridge rectifiers (with and without C-filters) and determine ripple factor and efficiency.",
    theory: "<strong>Rectification:</strong> Converts alternating voltage (AC) into pulsating direct voltage (DC). A center-tapped transformer with 2 diodes, or a Bridge configuration with 4 diodes, rectifies both positive and negative half-cycles.<br><br><strong>Filter Capacitor:</strong> Charges during the peaks and discharges slowly through the load resistor (Rl) during the valleys, smoothing the output DC ripple. <em>Ripple Factor (r)</em> measures the AC ripple remaining in the DC output.",
    formula: "Efficiency η = P_dc / P_ac | Ripple Factor r = V_ripple(rms) / V_dc",
    pinouts: `<strong>Diodes:</strong> 1N4007 power diodes (V_drop ≈ 0.7V)<br><strong>Filter Cap:</strong> 100 µF to 1000 µF (electrolytic)`,
    controls: [
      { id: 'rect_type', label: 'Rectifier Configuration', type: 'select', options: [{val: 'fullwave', label: 'Full-Wave Center-Tapped'}, {val: 'bridge', label: 'Full-Wave Bridge Rectifier'}], default: 'bridge' },
      { id: 'v_ac', label: 'AC Source Input (RMS)', min: 3, max: 15, step: 0.5, default: 12, unit: 'V' },
      { id: 'c_filter', label: 'Filter Capacitor (C)', min: 0, max: 1000, step: 50, default: 100, unit: 'µF' },
      { id: 'r_load', label: 'Load Resistor (R_load)', min: 100, max: 5000, step: 100, default: 1000, unit: 'Ω' }
    ],
    probes: ['AC Input Peak', 'DC Output Voltage', 'Output Ripple P-P', 'GND']
  },
  bjt_ce_amplifier: {
    title: "Exp 3. BJT Common Emitter Feedback Amplifier",
    objective: "To construct a BJT CE amplifier with voltage divider bias, and analyze midband gain and bandwidth with and without feedback.",
    theory: "A Common Emitter (CE) amplifier has high voltage and current gains with 180° phase inversion. <strong>AC feedback</strong> is introduced via emitter degeneration (leaving resistor Re unbypassed).<br><br><strong>With Feedback:</strong> Gain decreases but becomes highly stable, and the frequency response bandwidth (BW) expands.<br><strong>Without Feedback:</strong> Emitter is bypassed to ground (Ce active), maximizing gain but reducing bandwidth.",
    formula: "Av = -Rc / (Re + re') (with feedback) | Av = -Rc / re' (without feedback)",
    pinouts: `<strong>BJT Transistor:</strong> BC547 NPN (Pinout: 1-Collector, 2-Base, 3-Emitter)<br><strong>Capacitors:</strong> C_in = C_out = 10 µF, Ce = 100 µF`,
    controls: [
      { id: 'feedback', label: 'Emitter Feedback Re', type: 'select', options: [{val: 'true', label: 'Feedback Active (Ce Disconnected)'}, {val: 'false', label: 'No Feedback (Ce Bypassed)'}], default: 'true' },
      { id: 'v_cc', label: 'Supply Voltage (Vcc)', min: 5, max: 15, step: 1, default: 12, unit: 'V' },
      { id: 'v_in_ac', label: 'AC Input Amplitude (Vp)', min: 0.005, max: 0.1, step: 0.005, default: 0.02, unit: 'V' },
      { id: 'f_in', label: 'AC Input Frequency', min: 100, max: 10000, step: 100, default: 1000, unit: 'Hz' }
    ],
    probes: ['V_b (Base DC)', 'V_c (Collector DC)', 'V_e (Emitter DC)', 'V_out (Instant)', 'GND']
  },
  class_b_push_pull: {
    title: "Exp 4. Class B Push-Pull Power Amplifier",
    objective: "To study the working of a complementary symmetry Class B push-pull power amplifier and determine its efficiency.",
    theory: "A complementary symmetry push-pull amplifier uses matching NPN and PNP transistors. The NPN conducts during the positive half-cycle, and the PNP conducts during the negative. In pure Class B (no bias), **crossover distortion** occurs near 0V because the transistors require a 0.7V turn-on threshold. Class AB uses bias diodes to eliminate this distortion.",
    formula: "Max Efficiency η_max = (π / 4) * (Vp / Vcc) ≈ 78.5%",
    pinouts: `<strong>Power Transistors:</strong> TIP41 (NPN) & TIP42 (PNP)<br><strong>Load Speaker Impedance:</strong> 8 Ω`,
    controls: [
      { id: 'bias', label: 'Biasing Mode', type: 'select', options: [{val: 'classB', label: 'Pure Class B (shows Crossover distortion)'}, {val: 'classAB', label: 'Class AB (biased, clean sine)'}], default: 'classB' },
      { id: 'v_cc', label: 'Supply Voltage (Vcc)', min: 6, max: 15, step: 1, default: 12, unit: 'V' },
      { id: 'v_in', label: 'AC Input Peak', min: 1, max: 6, step: 0.2, default: 4, unit: 'V' },
      { id: 'f_in', label: 'AC Input Frequency', min: 100, max: 3000, step: 100, default: 1000, unit: 'Hz' },
      { id: 'r_load', label: 'Speaker Load (R_load)', min: 4, max: 32, step: 4, default: 8, unit: 'Ω' }
    ],
    probes: ['V_in (Instant)', 'V_out (Instant)', 'GND']
  },
  bjt_darlington_follower: {
    title: "Exp 5. BJT Darlington Emitter Follower",
    objective: "To realize a BJT Darlington emitter follower (with and without bootstrapping) and determine gain and impedances.",
    theory: "A Darlington pair connects the emitter of one BJT to the base of another. This multiplies their gains, creating a very high total current gain (β_total ≈ β1 * β2). It provides a unity voltage gain (Av ≈ 1), high input impedance, and low output impedance.<br><br>**Bootstrapping:** Feeds back the AC output signal to the biasing divider base node via a capacitor, reducing input leakage current and boosting the circuit's overall input impedance (Zin) to several megohms.",
    formula: "Zin ≈ R1 || R2 (no bootstrap) | Zin ≈ β1 * β2 * Re (with bootstrap)",
    pinouts: `<strong>BJTs:</strong> 2x BC547 NPN (total Beta ≈ 10,000)<br><strong>Capacitors:</strong> C_in = 10 µF, C_boot = 10 µF`,
    controls: [
      { id: 'bootstrapped', label: 'Bootstrapping Loop', type: 'select', options: [{val: 'true', label: 'Bootstrapped (Capacitor active)'}, {val: 'false', label: 'No Bootstrapping (disconnected)'}], default: 'true' },
      { id: 'v_in', label: 'Source Voltage (V_in)', min: 0.5, max: 5, step: 0.5, default: 2, unit: 'V' },
      { id: 'r_source', label: 'Source Impedance (Rs)', min: 1000, max: 100000, step: 1000, default: 10000, unit: 'Ω' },
      { id: 'r_load', label: 'Emitter Resistor (Re)', min: 100, max: 5000, step: 100, default: 1000, unit: 'Ω' }
    ],
    probes: ['V_source', 'V_load (Emitter)', 'GND']
  },
  series_voltage_regulator: {
    title: "Exp 6. Series Voltage Regulator",
    objective: "To construct a series voltage regulator using a Zener diode reference and pass BJT to determine regulation curves.",
    theory: "A series regulator uses an NPN transistor in series with the load. The base voltage is clamped by a Zener diode reference, regulating output to <em>Vout = Vz - Vbe</em>.<br><br>**Line Regulation:** Measures the change in output voltage when input voltage changes.<br>**Load Regulation:** Measures the change in output voltage when load current changes.",
    formula: "Vout = V_zener - V_be | Line Reg = ΔVout/ΔVin | Load Reg = ΔVout/ΔIload",
    pinouts: `<strong>Zener diode:</strong> 5.1 V breakdown (1N4733)<br><strong>Transistor:</strong> TIP31 power transistor`,
    controls: [
      { id: 'sweep_type', label: 'Regulation Curve Sweep', type: 'select', options: [{val: 'line', label: 'Line Regulation (Sweep V_in)'}, {val: 'load', label: 'Load Regulation (Sweep R_load)'}], default: 'line' },
      { id: 'v_in', label: 'Average Input Voltage', min: 6, max: 18, step: 0.5, default: 12, unit: 'V' },
      { id: 'v_zener', label: 'Zener Diode Reference Vz', min: 3, max: 8, step: 0.1, default: 5.1, unit: 'V' },
      { id: 'r_load', label: 'Load Resistor (R_load)', min: 20, max: 1000, step: 10, default: 500, unit: 'Ω' }
    ],
    probes: ['V_input', 'V_out', 'V_zener', 'GND']
  },
  tuned_oscillators: {
    title: "Exp 7. Tuned BJT Oscillators",
    objective: "To design and test BJT-based tuned oscillators (RC Phase Shift and Wien Bridge) to determine frequency.",
    theory: "Oscillators use positive feedback to generate periodic AC waveforms from DC supplies. <strong>RC Phase Shift Oscillator:</strong> Uses a 3-stage RC network, where each stage shifts the phase by 60° (total 180°). The common emitter BJT provides an additional 180° inversion, achieving the 360° phase shift required for oscillation.",
    formula: "RC Phase Shift: f0 = 1 / (2 * pi * R * C * sqrt(6))",
    pinouts: `<strong>Transistor:</strong> BC547 NPN BJT<br><strong>Feedback components:</strong> R = 10kΩ, C = 10nF`,
    controls: [
      { id: 'osc_type', label: 'Oscillator Type', type: 'select', options: [{val: 'rc_phase', label: 'RC Phase Shift Oscillator'}, {val: 'wien', label: 'BJT Wien Bridge Oscillator'}], default: 'rc_phase' },
      { id: 'r', label: 'Feedback Resistor R', min: 1000, max: 50000, step: 1000, default: 10000, unit: 'Ω' },
      { id: 'c', label: 'Feedback Capacitor C', min: 1, max: 100, step: 1, default: 10, unit: 'nF' }
    ],
    probes: ['V_out (Sine)', 'V_feedback', 'GND']
  },
  mosfet_characteristics: {
    title: "Exp 8. n-Channel MOSFET Characteristics",
    objective: "To plot the transfer and drain characteristics of an n-channel MOSFET and calculate drain resistance, transconductance, and amplification factor.",
    theory: "An enhancement n-channel MOSFET conducts when Gate-Source voltage (Vgs) exceeds threshold (Vth).<br><br><strong>Drain Characteristics:</strong> Plot of Drain current (Id) vs. Drain-Source voltage (Vds) for various Vgs levels. Shows Ohmic and Saturation regions.<br><strong>Transfer Characteristics:</strong> Plot of Id vs. Vgs for a constant Vds.",
    formula: "Saturation: Id = kn * (Vgs - Vth)^2 | gm = dId/dVgs | rd = dVds/dId",
    pinouts: `<strong>MOSFET Part:</strong> IRF540N (Pinout: Gate-1, Drain-2, Source-3)<br><strong>Threshold Vth:</strong> 2.0 V`,
    controls: [
      { id: 'v_gs', label: 'Gate-Source Voltage (V_gs)', min: 0, max: 6, step: 0.1, default: 4, unit: 'V' },
      { id: 'v_ds', label: 'Drain-Source Voltage (V_ds)', min: 0, max: 10, step: 0.2, default: 5, unit: 'V' }
    ],
    probes: ['V_gs (Gate-Source)', 'V_ds (Drain-Source)', 'V_th (Threshold)', 'GND']
  },
  common_source_amplifier: {
    title: "Exp 9. Common Source JFET Amplifier",
    objective: "To design and plot the frequency response of a Common Source JFET amplifier and obtain midband gain and bandwidth.",
    theory: "A Common Source (CS) amplifier JFET configuration provides high voltage gain with extremely high input impedance. The gate bias establishes the operating point, and input AC signals modulate the gate potential, controlling drain current through Rd.",
    formula: "Av = -gm * Rd (bypassed Rs) | Av = -gm * Rd / (1 + gm * Rs) (unbypassed)",
    pinouts: `<strong>JFET Part:</strong> 2N3819 N-channel JFET (Pinch-off Vp = -3.0V, Idss = 10mA)<br><strong>Drain resistor Rd:</strong> 2.2 kΩ`,
    controls: [
      { id: 'feedback', label: 'Source Bypass Cs', type: 'select', options: [{val: 'false', label: 'Bypassed Cs (No Feedback)'}, {val: 'true', label: 'Unbypassed Cs (Feedback Active)'}], default: 'false' },
      { id: 'v_dd', label: 'Supply Voltage (Vdd)', min: 9, max: 20, step: 1, default: 15, unit: 'V' },
      { id: 'v_in_ac', label: 'AC Input Amplitude (Vp)', min: 0.02, max: 0.3, step: 0.02, default: 0.1, unit: 'V' },
      { id: 'f_in', label: 'AC Input Frequency', min: 100, max: 10000, step: 100, default: 1000, unit: 'Hz' }
    ],
    probes: ['V_g (Gate DC)', 'V_d (Drain DC)', 'V_s (Source DC)', 'V_out (Instant)', 'GND']
  },
  frequency_modulation: {
    title: "Exp 10. Frequency Modulation (FM)",
    objective: "To generate a Frequency Modulated (FM) wave and determine the modulation index.",
    theory: "Frequency Modulation (FM) is a process where the frequency of a high-frequency carrier wave is varied in accordance with the instantaneous amplitude of a lower-frequency modulating signal.<br><br>The modulation index (β) is the ratio of frequency deviation to the modulating frequency. β = Δf / fm",
    formula: "V_fm(t) = V_c * sin(2π*fc*t + β*sin(2π*fm*t))",
    pinouts: `<strong>Voltage Controlled Oscillator (VCO):</strong> IC 566 or similar`,
    controls: [
      { id: 'v_c', label: 'Carrier Amplitude (Vc)', min: 1, max: 10, step: 0.5, default: 5, unit: 'V' },
      { id: 'f_c', label: 'Carrier Frequency (fc)', min: 1000, max: 20000, step: 1000, default: 10000, unit: 'Hz' },
      { id: 'v_m', label: 'Modulating Amplitude (Vm)', min: 0.1, max: 5, step: 0.1, default: 2, unit: 'V' },
      { id: 'f_m', label: 'Modulating Frequency (fm)', min: 100, max: 1000, step: 100, default: 500, unit: 'Hz' },
      { id: 'k_f', label: 'Freq Deviation Const (kf)', min: 100, max: 2000, step: 100, default: 1000, unit: 'Hz/V' }
    ],
    probes: ['V_modulating (Base)', 'V_fm (Instant)', 'GND']
  },
  amplitude_modulation: {
    title: "Exp 11. Amplitude Modulation (AM)",
    objective: "To generate an Amplitude Modulated (AM) wave and determine the modulation index.",
    theory: "Amplitude Modulation (AM) is a process where the amplitude of a high-frequency carrier wave is varied in proportion to the instantaneous amplitude of a lower-frequency modulating signal.<br><br>The modulation index (m) indicates the depth of modulation. m = V_m / V_c",
    formula: "V_am(t) = (V_c + V_m * sin(2π*fm*t)) * sin(2π*fc*t)",
    pinouts: `<strong>Analog Multiplier:</strong> AD633 or similar`,
    controls: [
      { id: 'v_c', label: 'Carrier Amplitude (Vc)', min: 1, max: 10, step: 0.5, default: 5, unit: 'V' },
      { id: 'f_c', label: 'Carrier Frequency (fc)', min: 1000, max: 50000, step: 1000, default: 20000, unit: 'Hz' },
      { id: 'v_m', label: 'Modulating Amplitude (Vm)', min: 0.1, max: 10, step: 0.1, default: 2.5, unit: 'V' },
      { id: 'f_m', label: 'Modulating Frequency (fm)', min: 100, max: 2000, step: 100, default: 1000, unit: 'Hz' }
    ],
    probes: ['V_modulating (Instant)', 'V_am (Instant)', 'GND']
  }
};

// Initialize Application
window.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  loadExperiment(activeExperimentId);
  setupOscilloscope();
  
  // Start Simulation Loop
  requestAnimationFrame(loop);
});

// Sidebar navigation wireframe
function setupNavigation() {
  const items = document.querySelectorAll('.experiment-item');
  items.forEach(item => {
    item.addEventListener('click', () => {
      items.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      const id = item.getAttribute('data-id');
      loadExperiment(id);
    });
  });

  // Display mode change listener
  document.getElementById('scope-display-mode').addEventListener('change', () => {
    autoScaleOscilloscope();
  });
}

// Load chosen experiment settings
function loadExperiment(id) {
  activeExperimentId = id;
  const config = experimentConfigs[id];
  if (!config) return;

  // Header Title
  document.getElementById('header-experiment-title').textContent = config.title;

  // Reset timer
  t = 0;

  // Initialize parameters with default values
  activeControls = {};
  config.controls.forEach(ctrl => {
    activeControls[ctrl.id] = ctrl.default;
  });

  // Render Controls Panel
  renderControls(config.controls);

  // Set up Multimeter choices
  setupMultimeterProbes(config.probes);

  // Render Theory / Pinout
  renderTheory(config);

  // Load Notebook text
  loadNotebookText(id);

  // Setup Observations Table headers
  setupObservationsTable(id);

  // Route display mode based on experiment
  const modeSelect = document.getElementById('scope-display-mode');
  if (id === 'bjt_ce_amplifier' || id === 'common_source_amplifier') {
    modeSelect.value = 'time'; // let them switch to bode
  } else if (id === 'mosfet_characteristics') {
    modeSelect.value = 'mosfet';
  } else if (id === 'series_voltage_regulator') {
    modeSelect.value = 'regulation';
  } else {
    modeSelect.value = 'time';
  }

  // Auto Scale oscilloscope to clean ranges for this experiment
  autoScaleOscilloscope();
}

function renderControls(controlsList) {
  const container = document.getElementById('circuit-controls-container');
  container.innerHTML = "";

  controlsList.forEach(ctrl => {
    const item = document.createElement('div');
    item.className = "control-item";

    if (ctrl.type === 'select') {
      let optionsHTML = ctrl.options.map(o => `<option value="${o.val}" ${o.val === ctrl.default ? 'selected' : ''}>${o.label}</option>`).join('');
      item.innerHTML = `
        <div class="control-label-row">
          <span>${ctrl.label}</span>
        </div>
        <select id="ctrl-${ctrl.id}" class="knob-select" style="width: 100%; margin-top: 5px; height: 30px;">
          ${optionsHTML}
        </select>
      `;
      
      setTimeout(() => {
        const sel = document.getElementById(`ctrl-${ctrl.id}`);
        sel.addEventListener('change', (e) => {
          activeControls[ctrl.id] = e.target.value;
          updateDmm();
        });
      }, 0);
      
    } else {
      item.innerHTML = `
        <div class="control-label-row">
          <span>${ctrl.label}</span>
          <span class="control-value" id="val-display-${ctrl.id}">${ctrl.default} ${ctrl.unit || ''}</span>
        </div>
        <input type="range" class="control-input-slider" id="ctrl-${ctrl.id}" 
               min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${ctrl.default}">
      `;

      setTimeout(() => {
        const sld = document.getElementById(`ctrl-${ctrl.id}`);
        sld.addEventListener('input', (e) => {
          let val = parseFloat(e.target.value);
          activeControls[ctrl.id] = val;
          document.getElementById(`val-display-${ctrl.id}`).textContent = `${val} ${ctrl.unit || ''}`;
        });
      }, 0);
    }

    container.appendChild(item);
  });
}

function setupMultimeterProbes(probes) {
  const posSelect = document.getElementById('dmm-probe-pos');
  const negSelect = document.getElementById('dmm-probe-neg');

  posSelect.innerHTML = "";
  negSelect.innerHTML = `<option value="GND">GND</option>`;

  probes.forEach(probe => {
    if (probe !== 'GND') {
      const opt = document.createElement('option');
      opt.value = probe;
      opt.textContent = probe;
      posSelect.appendChild(opt);

      const optNeg = document.createElement('option');
      optNeg.value = probe;
      optNeg.textContent = probe;
      negSelect.appendChild(optNeg);
    }
  });

  updateDmm();
}

function renderTheory(config) {
  const container = document.getElementById('experiment-theory-content');
  container.innerHTML = `
    <h3>${config.title}</h3>
    <p><strong>Objective:</strong> ${config.objective}</p>
    <br>
    <h3>Theory</h3>
    <p>${config.theory}</p>
    <br>
    <div class="formula-card">
      ${config.formula}
    </div>
    <br>
    <div class="component-pinout-box">
      <div class="pinout-title">Component Spec sheet Pinouts</div>
      <div class="pinout-detail">
        ${config.pinouts}
      </div>
    </div>
  `;
}

// Multimeter control
function setDmmMode(mode) {
  dmmMode = mode;
  document.querySelectorAll('.dmm-mode-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelector(`.dmm-mode-btn[data-mode="${mode}"]`).classList.add('active');

  const knob = document.getElementById('dmm-knob-rot');
  knob.style.transform = mode === 'voltage' ? 'rotate(-30deg)' : 'rotate(30deg)';
  updateDmm();
}

function updateDmm() {
  if (!lastSimulationResult.voltages) return;

  const posNode = document.getElementById('dmm-probe-pos').value;
  const negNode = document.getElementById('dmm-probe-neg').value;

  const dmmReading = document.getElementById('dmm-reading');
  const dmmUnit = document.getElementById('dmm-unit');
  const probeLabel = document.getElementById('dmm-probe-label');

  if (dmmMode === 'voltage') {
    let vPos = lastSimulationResult.voltages[posNode] || 0;
    let vNeg = negNode === 'GND' ? 0 : (lastSimulationResult.voltages[negNode] || 0);
    let diff = vPos - vNeg;

    dmmReading.textContent = diff.toFixed(3);
    dmmUnit.textContent = "V DC";
    probeLabel.textContent = `${posNode} to ${negNode}`;
  } else {
    const currents = lastSimulationResult.currents || {};
    const keys = Object.keys(currents);
    if (keys.length > 0) {
      let currentVal = currents[keys[0]] * 1000; // to mA
      dmmReading.textContent = currentVal.toFixed(2);
      dmmUnit.textContent = "mA";
      probeLabel.textContent = `${keys[0]}`;
    } else {
      dmmReading.textContent = "0.000";
      dmmUnit.textContent = "mA";
      probeLabel.textContent = "No current loop";
    }
  }
}

// Virtual Scope Graticule and sweeps
let scopeCanvas, scopeCtx;

function setupOscilloscope() {
  scopeCanvas = document.getElementById('scope-canvas');
  scopeCtx = scopeCanvas.getContext('2d');
  resizeScopeCanvas();
  window.addEventListener('resize', resizeScopeCanvas);
}

function resizeScopeCanvas() {
  if (!scopeCanvas) return;
  const rect = scopeCanvas.parentElement.getBoundingClientRect();
  scopeCanvas.width = rect.width;
  scopeCanvas.height = rect.height;
}

// Render dynamic plots based on Mode
function drawScopeGrid(mode) {
  const w = scopeCanvas.width;
  const h = scopeCanvas.height;

  scopeCtx.fillStyle = "#03070C";
  scopeCtx.fillRect(0, 0, w, h);

  scopeCtx.lineWidth = 1;

  if (mode === 'time') {
    // Standard division grid (10 x 8)
    scopeCtx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    scopeCtx.setLineDash([2, 4]);

    for (let i = 1; i < 10; i++) {
      const x = (w / 10) * i;
      scopeCtx.beginPath(); scopeCtx.moveTo(x, 0); scopeCtx.lineTo(x, h); scopeCtx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const y = (h / 8) * i;
      scopeCtx.beginPath(); scopeCtx.moveTo(0, y); scopeCtx.lineTo(w, y); scopeCtx.stroke();
    }

    scopeCtx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    scopeCtx.setLineDash([]);
    scopeCtx.beginPath();
    scopeCtx.moveTo(w / 2, 0); scopeCtx.lineTo(w / 2, h);
    scopeCtx.moveTo(0, h / 2); scopeCtx.lineTo(w, h / 2);
    scopeCtx.stroke();

  } else if (mode === 'bode') {
    // Logarithmic Freq Response Grid (Decade grid)
    scopeCtx.strokeStyle = "rgba(99, 102, 241, 0.08)";
    scopeCtx.setLineDash([]);
    
    // Draw decades 10Hz, 100Hz, 1kHz, 10kHz, 100kHz, 1MHz, 10MHz
    const decades = ['10Hz', '100Hz', '1kHz', '10kHz', '100kHz', '1MHz', '10MHz'];
    for (let i = 0; i < 7; i++) {
      const x = (w / 6) * i;
      scopeCtx.beginPath(); scopeCtx.moveTo(x, 0); scopeCtx.lineTo(x, h - 20); scopeCtx.stroke();
      
      // label
      scopeCtx.fillStyle = "var(--text-secondary)";
      scopeCtx.font = "8px 'Share Tech Mono'";
      scopeCtx.fillText(decades[i], x + 2, h - 6);
    }
    
    // Draw vertical gain lines (dB steps: -40, -20, 0, 20, 40)
    scopeCtx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    scopeCtx.setLineDash([1, 4]);
    for (let i = 0; i <= 4; i++) {
      const y = (h - 20) / 4 * i;
      scopeCtx.beginPath(); scopeCtx.moveTo(0, y); scopeCtx.lineTo(w, y); scopeCtx.stroke();
      scopeCtx.fillStyle = "var(--text-muted)";
      scopeCtx.font = "8px 'Share Tech Mono'";
      scopeCtx.fillText(`${40 - i * 20} dB`, 5, y - 2);
    }
  } else {
    // Coordinates grid for MOSFET / Regulation curves
    scopeCtx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    scopeCtx.setLineDash([2, 4]);
    
    for (let i = 1; i < 10; i++) {
      const x = (w / 10) * i;
      scopeCtx.beginPath(); scopeCtx.moveTo(x, 0); scopeCtx.lineTo(x, h - 20); scopeCtx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const y = (h - 20) / 8 * i;
      scopeCtx.beginPath(); scopeCtx.moveTo(0, y); scopeCtx.lineTo(w, y); scopeCtx.stroke();
    }
  }
}

function plotWaveforms(waveforms, mode) {
  if (!waveforms) return;

  const w = scopeCanvas.width;
  const h = scopeCanvas.height;

  if (mode === 'time') {
    const ch1Div = parseFloat(document.getElementById('scope-ch1-div').value);
    const ch2Div = parseFloat(document.getElementById('scope-ch2-div').value);

    const pixelsPerDivCh1 = h / 8 / ch1Div;
    const pixelsPerDivCh2 = h / 8 / ch2Div;

    // Plot CH1
    if (waveforms.ch1 && waveforms.ch1.length > 0) {
      scopeCtx.strokeStyle = "var(--ch1-color)";
      scopeCtx.lineWidth = 2.2;
      scopeCtx.shadowBlur = 4;
      scopeCtx.shadowColor = "var(--ch1-color)";
      scopeCtx.beginPath();
      for (let i = 0; i < waveforms.ch1.length; i++) {
        const x = (w / (waveforms.ch1.length - 1)) * i;
        const y = (h / 2) - (waveforms.ch1[i] * pixelsPerDivCh1);
        if (i === 0) scopeCtx.moveTo(x, y);
        else scopeCtx.lineTo(x, y);
      }
      scopeCtx.stroke();
    }

    // Plot CH2
    if (waveforms.ch2 && waveforms.ch2.length > 0) {
      scopeCtx.strokeStyle = "var(--ch2-color)";
      scopeCtx.lineWidth = 2.2;
      scopeCtx.shadowBlur = 4;
      scopeCtx.shadowColor = "var(--ch2-color)";
      scopeCtx.beginPath();
      for (let i = 0; i < waveforms.ch2.length; i++) {
        const x = (w / (waveforms.ch2.length - 1)) * i;
        const y = (h / 2) - (waveforms.ch2[i] * pixelsPerDivCh2);
        if (i === 0) scopeCtx.moveTo(x, y);
        else scopeCtx.lineTo(x, y);
      }
      scopeCtx.stroke();
    }

  } else if (mode === 'bode') {
    // Plot Bode frequency response curve
    if (waveforms.bode_y && waveforms.bode_y.length > 0) {
      scopeCtx.strokeStyle = "var(--ch2-color)";
      scopeCtx.lineWidth = 2.5;
      scopeCtx.shadowBlur = 6;
      scopeCtx.shadowColor = "var(--ch2-color)";
      scopeCtx.beginPath();
      
      const pts = waveforms.bode_y;
      for (let i = 0; i < pts.length; i++) {
        const x = (w / (pts.length - 1)) * i;
        // Map gain dB (-40dB to +40dB) to vertical height (0 to h - 20)
        const db = pts[i];
        const y = (h - 20) / 2 - (db * (h - 20) / 80);
        if (i === 0) scopeCtx.moveTo(x, y);
        else scopeCtx.lineTo(x, Math.max(0, Math.min(h - 20, y)));
      }
      scopeCtx.stroke();
      
      // Draw midband gain indicator line
      const midVal = parseFloat(liveValuesText('Voltage Gain (Av)')) || 0;
      const midDb = 20 * Math.log10(Math.abs(midVal) || 1);
      const midY = (h - 20) / 2 - (midDb * (h - 20) / 80);
      
      scopeCtx.strokeStyle = "rgba(234, 179, 8, 0.4)";
      scopeCtx.lineWidth = 1;
      scopeCtx.setLineDash([4, 4]);
      scopeCtx.beginPath();
      scopeCtx.moveTo(0, midY); scopeCtx.lineTo(w, midY);
      scopeCtx.stroke();
      scopeCtx.setLineDash([]);
      
      scopeCtx.fillStyle = "var(--ch1-color)";
      scopeCtx.font = "8px var(--font-sans)";
      scopeCtx.fillText(`Midband Gain: ${midDb.toFixed(1)} dB`, 10, midY - 4);
    }
  } else if (mode === 'regulation') {
    // Plot Regulator sweeps
    if (waveforms.sweep_y && waveforms.sweep_y.length > 0) {
      scopeCtx.strokeStyle = "var(--ch2-color)";
      scopeCtx.lineWidth = 2.5;
      scopeCtx.shadowBlur = 4;
      scopeCtx.shadowColor = "var(--ch2-color)";
      scopeCtx.beginPath();

      const isLine = activeControls.sweep_type === 'line';
      const pts_x = waveforms.sweep_x;
      const pts_y = waveforms.sweep_y;

      for (let i = 0; i < pts_y.length; i++) {
        // Map X: Line 2-18V -> 0-w; Load 0-100mA -> 0-w
        // Map Y: Output 0-10V -> h-20 to 0
        const x = isLine 
          ? ((pts_x[i] - 2) / 16) * w
          : (pts_x[i] / 100) * w;
        const y = (h - 20) - (pts_y[i] / 10) * (h - 20);
        if (i === 0) scopeCtx.moveTo(x, y);
        else scopeCtx.lineTo(x, y);
      }
      scopeCtx.stroke();

      // Draw active operating point indicator dot
      const currentVin = lastSimulationResult.voltages['V_input'] || 0;
      const currentVout = lastSimulationResult.voltages['V_out'] || 0;
      const currentIout = (lastSimulationResult.currents['I_load'] || 0) * 1000; // mA

      const dotX = isLine 
        ? ((currentVin - 2) / 16) * w
        : (currentIout / 100) * w;
      const dotY = (h - 20) - (currentVout / 10) * (h - 20);

      scopeCtx.fillStyle = "var(--ch1-color)";
      scopeCtx.beginPath();
      scopeCtx.arc(dotX, dotY, 5, 0, 2*Math.PI);
      scopeCtx.fill();
      
      // Axes labels
      scopeCtx.fillStyle = "var(--text-secondary)";
      scopeCtx.font = "9px 'Share Tech Mono'";
      scopeCtx.fillText(`V_out (V) [0 to 10V]`, 10, 15);
      scopeCtx.fillText(isLine ? `Input V_in (V) [2 to 18V]` : `Load Current I_load (mA) [0 to 100mA]`, w - 180, h - 6);
    }
  } else if (mode === 'mosfet') {
    // Plot MOSFET curves
    if (waveforms.sweep_y && waveforms.sweep_y.length > 0) {
      scopeCtx.strokeStyle = "var(--ch2-color)";
      scopeCtx.lineWidth = 2.2;
      scopeCtx.shadowBlur = 4;
      scopeCtx.shadowColor = "var(--ch2-color)";
      scopeCtx.beginPath();

      const pts_x = waveforms.sweep_x; // Vds
      const pts_y = waveforms.sweep_y; // Id mA

      for (let i = 0; i < pts_y.length; i++) {
        // Map X: Vds 0-10V -> 0-w
        // Map Y: Id 0-25mA -> h-20 to 0
        const x = (pts_x[i] / 10) * w;
        const y = (h - 20) - (pts_y[i] / 25) * (h - 20);
        if (i === 0) scopeCtx.moveTo(x, y);
        else scopeCtx.lineTo(x, y);
      }
      scopeCtx.stroke();

      // Plot curve family (draw 2 other reference curves for Vgs=3V and Vgs=5V)
      scopeCtx.shadowBlur = 0;
      const drawRefCurve = (vgs_ref, col) => {
        scopeCtx.strokeStyle = col;
        scopeCtx.lineWidth = 1;
        scopeCtx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const vds = (i / 100) * 10;
          const vds_sat = vgs_ref - 2.0;
          let id = 0;
          if (vgs_ref > 2.0) {
            if (vds < vds_sat) id = 0.02 * (2 * (vgs_ref - 2.0) * vds - vds * vds);
            else id = 0.02 * Math.pow(vgs_ref - 2.0, 2) * (1 + 0.02 * (vds - vds_sat));
          }
          const x = (vds / 10) * w;
          const y = (h - 20) - ((id * 1000) / 25) * (h - 20);
          if (i === 0) scopeCtx.moveTo(x, y);
          else scopeCtx.lineTo(x, y);
        }
        scopeCtx.stroke();
      };
      
      drawRefCurve(3.0, "rgba(6, 182, 212, 0.2)");
      drawRefCurve(5.0, "rgba(6, 182, 212, 0.4)");

      // Active point dot
      const currentVds = lastSimulationResult.voltages['V_ds (Drain-Source)'] || 0;
      const currentId = (lastSimulationResult.currents['I_drain (Id)'] || 0) * 1000;

      const dotX = (currentVds / 10) * w;
      const dotY = (h - 20) - (currentId / 25) * (h - 20);

      scopeCtx.fillStyle = "var(--ch1-color)";
      scopeCtx.beginPath();
      scopeCtx.arc(dotX, dotY, 5, 0, 2*Math.PI);
      scopeCtx.fill();

      // Axis labels
      scopeCtx.fillStyle = "var(--text-secondary)";
      scopeCtx.font = "9px 'Share Tech Mono'";
      scopeCtx.fillText(`Drain Current I_d (mA) [0 to 25mA]`, 10, 15);
      scopeCtx.fillText(`Drain-Source V_ds (V) [0 to 10V]`, w - 180, h - 6);
    }
  }

  scopeCtx.shadowBlur = 0;
}

// Read specific simulation parameters text value
function liveValuesText(key) {
  if (!lastSimulationResult.theory) return "0";
  return lastSimulationResult.theory[key] || "0";
}

// Auto scale Volts/Div and Time/Div depending on experiment
function autoScaleOscilloscope() {
  const ch1Sel = document.getElementById('scope-ch1-div');
  const ch2Sel = document.getElementById('scope-ch2-div');
  const tSel = document.getElementById('scope-time-div');

  const mode = document.getElementById('scope-display-mode').value;
  const knobsBar = document.getElementById('scope-knobs-bar');
  const legendBox = document.getElementById('scope-legend-box');

  if (mode !== 'time') {
    knobsBar.style.opacity = "0.3";
    knobsBar.style.pointerEvents = "none";
    legendBox.style.display = "none";
    return;
  } else {
    knobsBar.style.opacity = "1";
    knobsBar.style.pointerEvents = "auto";
    legendBox.style.display = "flex";
  }

  switch (activeExperimentId) {
    case 'diode_clipping_clamping':
      ch1Sel.value = "2"; ch2Sel.value = "2"; tSel.value = "0.0002";
      break;
    case 'rectifiers_efficiency':
      ch1Sel.value = "5"; ch2Sel.value = "5"; tSel.value = "0.005";
      break;
    case 'bjt_ce_amplifier':
      ch1Sel.value = "0.05"; ch2Sel.value = "2"; tSel.value = "0.0005";
      break;
    case 'class_b_push_pull':
      ch1Sel.value = "2"; ch2Sel.value = "2"; tSel.value = "0.0005";
      break;
    case 'bjt_darlington_follower':
      ch1Sel.value = "1"; ch2Sel.value = "1"; tSel.value = "0.0005";
      break;
    case 'series_voltage_regulator':
      ch1Sel.value = "5"; ch2Sel.value = "2"; tSel.value = "0.01";
      break;
    case 'tuned_oscillators':
      ch1Sel.value = "2"; ch2Sel.value = "2"; tSel.value = "0.001";
      break;
    case 'mosfet_characteristics':
      ch1Sel.value = "2"; ch2Sel.value = "5"; tSel.value = "0.05";
      break;
    case 'common_source_amplifier':
      ch1Sel.value = "0.1"; ch2Sel.value = "2"; tSel.value = "0.0005";
      break;
    case 'frequency_modulation':
      ch1Sel.value = "2"; ch2Sel.value = "5"; tSel.value = "0.001";
      break;
    case 'amplitude_modulation':
      ch1Sel.value = "2"; ch2Sel.value = "5"; tSel.value = "0.001";
      break;
  }
}

document.getElementById('scope-auto-scale').addEventListener('click', autoScaleOscilloscope);

// Lab Notebook Persistence & Tabs switcher
function switchNotebookTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

  document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
  document.getElementById(`tab-${tabName}`).classList.add('active');
}

function loadNotebookText(id) {
  const saved = localStorage.getItem(`analogic_notes_${id}`);
  const editor = document.getElementById('notes-editor');

  if (saved !== null) {
    editor.value = saved;
  } else {
    const config = experimentConfigs[id];
    editor.value = `# Lab Report: ${config.title}

## 1. Objective
${config.objective}

## 2. Theory & Circuit Parameter Calculations
Theoretical Formulas:
- ${config.formula}

Calculated midband values, cutoff points, or frequencies:
- ...

## 3. Observations & Comparison
(Input parameter settings and record measured values in DMM to compare with equations)
- ...

## 4. Discussion and Conclusion
- ...`;
  }
}

document.getElementById('notes-editor').addEventListener('input', (e) => {
  localStorage.setItem(`analogic_notes_${activeExperimentId}`, e.target.value);
});

// Setup comparison log tables
function setupObservationsTable(id) {
  const headRow = document.getElementById('obs-table-head');
  headRow.innerHTML = "<th>Time</th>";

  const config = experimentConfigs[id];
  config.controls.forEach(ctrl => {
    if (ctrl.type !== 'select') {
      const th = document.createElement('th');
      th.textContent = `${ctrl.id} (${ctrl.unit || ''})`;
      headRow.appendChild(th);
    }
  });

  const thVal = document.createElement('th');
  thVal.textContent = "DMM Value";
  headRow.appendChild(thVal);

  renderLoggedObservations();
}

function logObservation() {
  const config = experimentConfigs[activeExperimentId];
  const timestamp = new Date().toLocaleTimeString();

  const rowParams = {};
  config.controls.forEach(ctrl => {
    if (ctrl.type !== 'select') {
      rowParams[ctrl.id] = activeControls[ctrl.id];
    }
  });

  const dmmVal = document.getElementById('dmm-reading').textContent;
  const dmmUnit = document.getElementById('dmm-unit').textContent;
  const probe = document.getElementById('dmm-probe-label').textContent;

  const logEntry = {
    timestamp,
    params: rowParams,
    reading: `${dmmVal} ${dmmUnit} (${probe})`
  };

  const logsKey = `analogic_obs_${activeExperimentId}`;
  const existing = JSON.parse(localStorage.getItem(logsKey) || "[]");
  existing.push(logEntry);
  localStorage.setItem(logsKey, JSON.stringify(existing));

  renderLoggedObservations();
}

function renderLoggedObservations() {
  const tbody = document.getElementById('obs-table-body');
  tbody.innerHTML = "";

  const logsKey = `analogic_obs_${activeExperimentId}`;
  const logs = JSON.parse(localStorage.getItem(logsKey) || "[]");
  const config = experimentConfigs[activeExperimentId];

  if (logs.length === 0) {
    const row = document.createElement('tr');
    const cellCount = config.controls.filter(c => c.type !== 'select').length + 2;
    row.innerHTML = `<td colspan="${cellCount}" style="text-align: center; color: var(--text-muted);">No readings logged yet. Adjust values and click Log.</td>`;
    tbody.appendChild(row);
    return;
  }

  logs.forEach(log => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${log.timestamp}</td>`;

    config.controls.forEach(ctrl => {
      if (ctrl.type !== 'select') {
        tr.innerHTML += `<td>${log.params[ctrl.id]}</td>`;
      }
    });

    tr.innerHTML += `<td>${log.reading}</td>`;
    tbody.appendChild(tr);
  });
}

function clearObservations() {
  if (confirm("Are you sure you want to clear logged readings for this experiment?")) {
    localStorage.removeItem(`analogic_obs_${activeExperimentId}`);
    renderLoggedObservations();
  }
}

// Markdown and print exporter
function exportNotebook(format) {
  const reportText = document.getElementById('notes-editor').value;
  const config = experimentConfigs[activeExperimentId];
  
  const logsKey = `analogic_obs_${activeExperimentId}`;
  const logs = JSON.parse(localStorage.getItem(logsKey) || "[]");
  
  let mdTable = "\n### Logged Laboratory Observations\n\n";
  const numControls = config.controls.filter(c => c.type !== 'select');
  
  mdTable += "| Time | ";
  numControls.forEach(ctrl => { mdTable += `${ctrl.label} | `; });
  mdTable += "Measured Value |\n";
  
  mdTable += "| --- | ";
  numControls.forEach(() => { mdTable += "--- | "; });
  mdTable += "--- |\n";

  if (logs.length > 0) {
    logs.forEach(l => {
      mdTable += `| ${l.timestamp} | `;
      numControls.forEach(ctrl => {
        mdTable += `${l.params[ctrl.id]} | `;
      });
      mdTable += `${l.reading} |\n`;
    });
  } else {
    mdTable += "| - | No readings logged | - |\n";
  }

  const finalReport = reportText + "\n" + mdTable;

  if (format === 'markdown') {
    const blob = new Blob([finalReport], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeExperimentId}_lab_report.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } else {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
      <head>
        <title>EC492 Lab Report - ${config.title}</title>
        <style>
          body { font-family: 'Inter', sans-serif; padding: 40px; color: #1E293B; line-height: 1.6; }
          h1, h2, h3 { font-family: 'Outfit', sans-serif; color: #0F172A; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th, td { border: 1px solid #CBD5E1; padding: 10px; text-align: left; }
          th { background: #F1F5F9; }
          pre { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px; border-radius: 6px; font-family: monospace; white-space: pre-wrap; }
        </style>
      </head>
      <body>
        <h1>ANALOGIC - EC492 Analog Circuits Lab</h1>
        <hr style="border: none; border-top: 2px solid #E2E8F0; margin-bottom: 30px;">
        ${marked(finalReport)}
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  }
}

function marked(src) {
  let html = src;
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');
  html = html.replace(/\n\n/g, '<br><br>');
  html = html.replace(/\|(.*)\|/g, function(match) {
    const cells = match.split('|').map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
    if (cells.length === 0) return "";
    if (match.includes('---')) return "";
    let isHeader = match.includes('Time') || match.includes('Measured');
    const tag = isHeader ? 'th' : 'td';
    return `<tr>` + cells.map(c => `<${tag}>${c}</${tag}>`).join('') + `</tr>`;
  });
  html = html.replace(/(<tr>.*<\/tr>)+/g, '<table>$&</table>');
  return html;
}

// 60FPS loop
function loop(now) {
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;
  t += dt;

  if (simulations[activeExperimentId]) {
    lastSimulationResult = simulations[activeExperimentId].simulate(activeControls, t);

    // Render schematic
    const container = document.getElementById('circuit-schematic-container');
    container.innerHTML = schematics.render(activeExperimentId, activeControls, lastSimulationResult);

    // Update DMM
    updateDmm();

    // Plot Oscilloscope or characteristic curves
    const mode = document.getElementById('scope-display-mode').value;
    drawScopeGrid(mode);
    plotWaveforms(lastSimulationResult.waveforms, mode);
  }

  requestAnimationFrame(loop);
}
