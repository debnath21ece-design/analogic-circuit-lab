/**
 * Interactive SVGs and schematics for Analogic (EC492 Syllabus)
 * Draws schematics for the 9 syllabus experiments.
 */

window.CircuitSchematics = {
  // Common symbols library
  symbols: {
    gnd: (x, y) => `<g transform="translate(${x},${y})">
      <line x1="-12" y1="0" x2="12" y2="0" stroke="var(--wire-color)" stroke-width="2"/>
      <line x1="-8" y1="4" x2="8" y2="4" stroke="var(--wire-color)" stroke-width="2"/>
      <line x1="-3" y1="8" x2="3" y2="8" stroke="var(--wire-color)" stroke-width="2"/>
    </g>`,
    
    resistor: (x, y, id, label, isVert = false, val = "") => {
      const rot = isVert ? "rotate(90)" : "";
      return `<g transform="translate(${x},${y}) ${rot}" id="${id}" class="component-group">
        <path d="M-30,0 L-15,0 L-12,-6 L-7,6 L-2,-6 L3,6 L8,-6 L13,6 L15,0 L30,0" fill="none" stroke="var(--comp-stroke)" stroke-width="2.5" stroke-linejoin="round"/>
        <text x="0" y="-12" class="comp-label" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${label}</text>
        <text x="0" y="20" class="comp-value" id="${id}-val" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${val}</text>
      </g>`;
    },

    capacitor: (x, y, id, label, isVert = false, val = "") => {
      const rot = isVert ? "rotate(90)" : "";
      return `<g transform="translate(${x},${y}) ${rot}" id="${id}" class="component-group">
        <line x1="-30" y1="0" x2="-4" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="4" y1="0" x2="30" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="-4" y1="-12" x2="-4" y2="12" stroke="var(--comp-stroke)" stroke-width="3"/>
        <line x1="4" y1="-12" x2="4" y2="12" stroke="var(--comp-stroke)" stroke-width="3"/>
        <text x="0" y="-18" class="comp-label" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${label}</text>
        <text x="0" y="24" class="comp-value" id="${id}-val" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${val}</text>
      </g>`;
    },

    diode: (x, y, id, label, isVert = false, val = "") => {
      const rot = isVert ? "rotate(90)" : "";
      return `<g transform="translate(${x},${y}) ${rot}" id="${id}" class="component-group">
        <line x1="-30" y1="0" x2="-8" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="8" y1="0" x2="30" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <polygon points="-8,-10 8,0 -8,10" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="8" y1="-10" x2="8" y2="10" stroke="var(--comp-stroke)" stroke-width="3"/>
        <text x="0" y="-15" class="comp-label" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${label}</text>
        <text x="0" y="22" class="comp-value" id="${id}-val" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${val}</text>
      </g>`;
    },

    zener: (x, y, id, label, isVert = false, val = "") => {
      const rot = isVert ? "rotate(90)" : "";
      return `<g transform="translate(${x},${y}) ${rot}" id="${id}" class="component-group">
        <line x1="-30" y1="0" x2="-8" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="8" y1="0" x2="30" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <polygon points="-8,-10 8,0 -8,10" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Zener bend lines -->
        <path d="M8,-10 L12,-10 M8,10 L4,10 M8,-10 L8,10" stroke="var(--comp-stroke)" stroke-width="3"/>
        <text x="0" y="-15" class="comp-label" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${label}</text>
        <text x="0" y="22" class="comp-value" id="${id}-val" text-anchor="middle" transform="${isVert ? 'rotate(-90)' : ''}">${val}</text>
      </g>`;
    },

    acSource: (x, y, id, label, val = "") => {
      return `<g transform="translate(${x},${y})" id="${id}" class="component-group">
        <circle cx="0" cy="0" r="18" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2.5"/>
        <path d="M -8,0 Q -4,-8 0,0 T 8,0" fill="none" stroke="var(--ch1-color)" stroke-width="2"/>
        <text x="-24" y="0" class="comp-label" text-anchor="end">${label}</text>
        <text x="24" y="0" class="comp-value" id="${id}-val" text-anchor="start">${val}</text>
      </g>`;
    },

    dcSource: (x, y, id, label, val = "") => {
      return `<g transform="translate(${x},${y})" id="${id}" class="component-group">
        <circle cx="0" cy="0" r="18" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2.5"/>
        <text x="0" y="-5" fill="var(--ch1-color)" font-size="14" font-weight="bold" text-anchor="middle">+</text>
        <text x="0" y="11" fill="var(--wire-color)" font-size="14" font-weight="bold" text-anchor="middle">-</text>
        <text x="-24" y="0" class="comp-label" text-anchor="end">${label}</text>
        <text x="24" y="0" class="comp-value" id="${id}-val" text-anchor="start">${val}</text>
      </g>`;
    },

    transistor: (x, y, id, label, type = 'NPN', val = "") => {
      const isPNP = type === 'PNP';
      return `<g transform="translate(${x},${y})" id="${id}" class="component-group">
        <circle cx="0" cy="0" r="22" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Base Bar -->
        <line x1="-12" y1="-12" x2="-12" y2="12" stroke="var(--comp-stroke)" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="-25" y1="0" x2="-12" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Collector -->
        <line x1="-12" y1="-6" x2="10" y2="-16" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="-16" x2="10" y2="-30" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Emitter -->
        <line x1="-12" y1="6" x2="10" y2="16" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="16" x2="10" y2="30" stroke="var(--comp-stroke)" stroke-width="2"/>
        
        <!-- Arrow direction -->
        ${isPNP 
          ? `<polygon points="-10,5 -4,12 -8,11" fill="var(--comp-stroke)"/>` // PNP pointing base
          : `<polygon points="2,12 8,15 4,8" fill="var(--comp-stroke)"/>` // NPN pointing emitter
        }
        
        <text x="24" y="-12" class="comp-label">${label}</text>
        <text x="24" y="6" class="comp-value" id="${id}-val">${val}</text>
      </g>`;
    },

    mosfet: (x, y, id, label, val = "") => {
      return `<g transform="translate(${x},${y})" id="${id}" class="component-group">
        <circle cx="0" cy="0" r="22" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Gate -->
        <line x1="-12" y1="-12" x2="-12" y2="12" stroke="var(--comp-stroke)" stroke-width="3"/>
        <line x1="-25" y1="0" x2="-12" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Channel broken lines -->
        <line x1="-6" y1="-12" x2="-6" y2="-4" stroke="var(--comp-stroke)" stroke-width="3"/>
        <line x1="-6" y1="-2" x2="-6" y2="2" stroke="var(--comp-stroke)" stroke-width="3"/>
        <line x1="-6" y1="4" x2="-6" y2="12" stroke="var(--comp-stroke)" stroke-width="3"/>
        <!-- Drain -->
        <line x1="-6" y1="-8" x2="10" y2="-8" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="-8" x2="10" y2="-30" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Source -->
        <line x1="-6" y1="8" x2="10" y2="8" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="8" x2="10" y2="30" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Body connector & arrow -->
        <line x1="-6" y1="0" x2="10" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="0" x2="10" y2="8" stroke="var(--comp-stroke)" stroke-width="2"/>
        <polygon points="-4,0 4,-4 4,4" fill="var(--comp-stroke)"/> <!-- N-channel arrow pointing in -->
        
        <text x="24" y="-12" class="comp-label">${label}</text>
        <text x="24" y="6" class="comp-value" id="${id}-val">${val}</text>
      </g>`;
    },

    jfet: (x, y, id, label, val = "") => {
      return `<g transform="translate(${x},${y})" id="${id}" class="component-group">
        <circle cx="0" cy="0" r="22" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Channel Bar -->
        <line x1="-6" y1="-14" x2="-6" y2="14" stroke="var(--comp-stroke)" stroke-width="3.5"/>
        <!-- Gate -->
        <line x1="-25" y1="4" x2="-6" y2="4" stroke="var(--comp-stroke)" stroke-width="2"/>
        <polygon points="-10,4 -16,1 -16,7" fill="var(--comp-stroke)"/> <!-- Gate arrow pointing in -->
        <!-- Drain -->
        <line x1="-6" y1="-8" x2="10" y2="-8" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="-8" x2="10" y2="-30" stroke="var(--comp-stroke)" stroke-width="2"/>
        <!-- Source -->
        <line x1="-6" y1="8" x2="10" y2="8" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="8" x2="10" y2="30" stroke="var(--comp-stroke)" stroke-width="2"/>
        
        <text x="24" y="-12" class="comp-label">${label}</text>
        <text x="24" y="6" class="comp-value" id="${id}-val">${val}</text>
      </g>`;
    },

    switch: (x, y, id, label, isOpen = true) => {
      return `<g transform="translate(${x},${y})" id="${id}" class="switch-group" style="cursor: pointer;">
        <line x1="-25" y1="0" x2="-10" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line x1="10" y1="0" x2="25" y2="0" stroke="var(--comp-stroke)" stroke-width="2"/>
        <circle cx="-10" cy="0" r="3" fill="var(--comp-stroke)"/>
        <circle cx="10" cy="0" r="3" fill="var(--comp-stroke)"/>
        <line id="${id}-lever" x1="-10" y1="0" x2="${isOpen ? 8 : 10}" y2="${isOpen ? -10 : 0}" stroke="var(--accent-glow)" stroke-width="3" stroke-linecap="round"/>
        <text x="0" y="-16" class="comp-label" text-anchor="middle">${label}</text>
      </g>`;
    },

    probe: (x, y, ch, label) => {
      const colorClass = ch === 1 ? 'ch1-probe' : 'ch2-probe';
      return `<g transform="translate(${x},${y})" class="probe-marker ${colorClass}">
        <circle cx="0" cy="0" r="5" fill="var(--${ch === 1 ? 'ch1' : 'ch2'}-color)" stroke="#fff" stroke-width="1" style="filter: drop-shadow(0 0 3px var(--${ch === 1 ? 'ch1' : 'ch2'}-color));"/>
        <text x="0" y="-8" fill="var(--${ch === 1 ? 'ch1' : 'ch2'}-color)" font-size="8" font-weight="bold" text-anchor="middle">${label}</text>
      </g>`;
    }
  },

  drawWire: (pathData, speed = 0, ch = null) => {
    let strokeColor = "var(--wire-color)";
    if (ch === 1) strokeColor = "var(--ch1-color-dim)";
    if (ch === 2) strokeColor = "var(--ch2-color-dim)";
    
    let animatedStyle = "";
    if (speed !== 0) {
      const duration = Math.abs(8 / speed);
      const direction = speed > 0 ? "normal" : "reverse";
      animatedStyle = `style="stroke-dasharray: 6, 8; animation: currentFlow ${duration}s linear infinite ${direction};"`;
    }

    return `<path d="${pathData}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" ${animatedStyle}/>`;
  },

  render: (experimentId, params, liveValues) => {
    const s = CircuitSchematics.symbols;
    const w = CircuitSchematics.drawWire;
    const vVal = liveValues.voltages || {};
    const iVal = liveValues.currents || {};
    
    let html = "";

    switch (experimentId) {
      case 'diode_clipping_clamping': {
        const mode = params.mode || 'clipping';
        const type = params.type || 'double';
        const iSpeed = (iVal['I_diode'] || 0) * 1500;
        
        if (mode === 'clipping') {
          html += `
            <!-- AC source to Resistor -->
            ${w("M 80,150 L 80,80 L 160,80", 4)}
            ${s.resistor(190, 80, "r_limit", "R (1 kΩ)", false)}
            
            <!-- Resistor to Shunt branches -->
            ${w("M 220,80 L 320,80 L 320,110", 4)}
            ${w("M 320,80 L 440,80 L 440,150", 4)}
            
            <!-- Shunt to GND and reference voltage -->
            ${w("M 320,170 L 320,200 L 320,230", iSpeed)}
            ${s.gnd(320, 230)}

            <!-- Source & Clipper diode -->
            ${s.acSource(80, 150, "vsource", "V_in", `${parseFloat(params.v_in).toFixed(1)} V`)}
            ${s.diode(320, 140, "diode1", type === 'single' ? "Clipping Diode" : "D1 (+)", true)}
            
            ${type === 'double' ? `
              <!-- Second shunt branch for double clipper -->
              ${w("M 320,80 L 380,80 L 380,110", iSpeed)}
              ${s.diode(380, 140, "diode2", "D2 (-)", true)}
              ${w("M 380,170 L 380,230", iSpeed)}
              ${s.gnd(380, 230)}
            ` : ''}

            <!-- Probes -->
            ${s.probe(130, 80, 1, "V_in")}
            ${s.probe(440, 80, 2, "V_out")}
          `;
        } else {
          // Clamping
          html += `
            <!-- AC Source to Series Capacitor -->
            ${w("M 80,150 L 80,80 L 160,80", 4)}
            ${s.capacitor(190, 80, "c_clamp", "C (10 µF)", false)}
            
            <!-- Shunt Diode and Parallel Resistor -->
            ${w("M 220,80 L 300,80 L 300,110", iSpeed)}
            ${w("M 300,80 L 400,80 L 400,110", 4)}
            ${w("M 300,170 L 300,230", iSpeed)}
            ${w("M 400,170 L 400,230", 4)}
            ${w("M 400,230 L 300,230 L 300,240", 4)}
            
            ${s.acSource(80, 150, "vsource", "V_in")}
            ${s.diode(300, 140, "diode1", "Clamping Diode", true)}
            ${s.resistor(400, 140, "r_leak", "R_load (100kΩ)", true)}
            ${s.gnd(300, 240)}

            ${s.probe(130, 80, 1, "V_in")}
            ${s.probe(400, 80, 2, "V_out")}
          `;
        }
        break;
      }

      case 'rectifiers_efficiency': {
        const isBridge = params.rect_type === 'bridge';
        const cVal = parseFloat(params.c_filter);
        const acSpeed = 4;

        html += `
          <!-- AC transformer source -->
          ${w("M 80,150 L 140,150", acSpeed, 1)}
          ${s.acSource(80, 150, "vac", "AC Source", `${parseFloat(params.v_ac)} Vrms`)}

          <!-- Rectifier representation -->
          ${isBridge ? `
            <g transform="translate(200, 150)">
              <polygon points="0,-25 25,0 0,25 -25,0" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
              <text x="0" y="4" fill="#fff" font-size="9" text-anchor="middle">BRIDGE</text>
            </g>
            ${w("M 225,150 L 300,150", acSpeed * 1.5)}
          ` : `
            <!-- Center tapped uses two diodes -->
            ${s.diode(180, 110, "d1", "D1", false)}
            ${s.diode(180, 190, "d2", "D2", false)}
            ${w("M 140,150 L 140,110 L 150,110", acSpeed)}
            ${w("M 140,150 L 140,190 L 150,190", acSpeed)}
            ${w("M 210,110 L 250,110 L 250,150 L 300,150", acSpeed)}
            ${w("M 210,190 L 250,190 L 250,150", acSpeed)}
          `}

          <!-- Filter capacitor path -->
          ${w("M 300,150 L 380,150 M 340,150 L 340,190", acSpeed)}
          ${cVal > 0 ? `${s.capacitor(340, 215, "c_filter", "C_filter", true, `${cVal} µF`)}` : `<line x1="340" y1="190" x2="340" y2="230" stroke="var(--border-color)" stroke-width="2" stroke-dasharray="4,4"/>`}
          
          <!-- Load path -->
          ${w("M 380,150 L 440,150 L 440,190", acSpeed)}
          ${s.resistor(440, 215, "r_load", "R_load", true, `${parseFloat(params.r_load)/1000} kΩ`)}
          
          ${s.gnd(340, 240)}
          ${s.gnd(440, 240)}

          ${s.probe(110, 150, 1, "AC Input")}
          ${s.probe(380, 150, 2, "Rectified DC")}
        `;
        break;
      }

      case 'bjt_ce_amplifier': {
        const hasFeedback = params.feedback === 'true' || params.feedback === true;
        const acSpeed = 4;
        
        html += `
          <!-- AC Input coupling -->
          ${w("M 80,150 L 140,150", acSpeed, 1)}
          ${s.capacitor(170, 150, "cin", "C_in (10 µF)", false)}
          ${w("M 200,150 L 235,150", acSpeed, 1)}

          <!-- Voltage Divider bias -->
          ${w("M 235,50 L 235,120", 2)}
          ${w("M 235,180 L 235,240", 2)}
          ${s.resistor(235, 70, "r1", "R1 (47kΩ)", true)}
          ${s.resistor(235, 210, "r2", "R2 (10kΩ)", true)}

          <!-- Active Transistor -->
          ${w("M 235,150 L 285,150", acSpeed)}
          ${s.transistor(310, 150, "q1", "BC547 (NPN)")}

          <!-- Collector branch -->
          ${w("M 310,120 L 310,70", acSpeed, 2)}
          ${s.resistor(310, 50, "rc", "Rc (4.7kΩ)", true)}

          <!-- Emitter branch with Feedback Switch -->
          ${w("M 310,180 L 310,210", 2)}
          ${s.resistor(310, 240, "re", "Re (1.0kΩ)", true)}
          
          <!-- Bypass Capacitor branch with Switch -->
          ${w("M 310,210 L 370,210 L 370,225", 2)}
          ${s.switch(370, 245, "sw_bypass", "Bypass Ce", hasFeedback)}
          ${w("M 370,265 L 370,280 L 310,280 L 310,270", 2)}
          
          <!-- Output coupling -->
          ${w("M 310,70 L 390,70", acSpeed, 2)}
          ${s.capacitor(420, 70, "cout", "C_out", false, "10 µF")}
          ${w("M 450,70 L 490,70", acSpeed, 2)}

          ${s.gnd(235, 240)}
          ${s.gnd(310, 270)}

          ${s.probe(120, 150, 1, "AC In")}
          ${s.probe(490, 70, 2, "AC Out")}
        `;
        break;
      }

      case 'class_b_push_pull': {
        const isBiased = params.bias === 'classAB';
        const acSpeed = 5;

        html += `
          <!-- Input AC splits to bases -->
          ${w("M 80,150 L 140,150 L 140,90 L 205,90", acSpeed, 1)}
          ${w("M 140,150 L 140,210 L 205,210", acSpeed, 1)}
          
          ${s.acSource(80, 150, "vac", "V_in")}
          
          <!-- Diodes/Bias in between bases -->
          ${isBiased 
            ? `${w("M 140,90 L 170,90 L 170,110", acSpeed)}
               ${s.diode(170, 130, "d1", "Bias D1", true)}
               ${s.diode(170, 170, "d2", "Bias D2", true)}
               ${w("M 170,190 L 170,210 L 140,210", acSpeed)}`
            : `<line x1="170" y1="90" x2="170" y2="210" stroke="var(--border-color)" stroke-width="2" stroke-dasharray="3,3"/>`
          }

          <!-- Transistor Pair (NPN top, PNP bottom) -->
          ${s.transistor(230, 90, "q1", "TIP41 (NPN)")}
          ${s.transistor(230, 210, "q2", "TIP42 (PNP)", "PNP")}

          <!-- Collector supplies -->
          ${w("M 230,60 L 230,40", 0)} <text x="230" y="32" fill="var(--ch1-color)" font-size="8" text-anchor="middle">+Vcc</text>
          ${w("M 230,240 L 230,260", 0)} <text x="230" y="272" fill="var(--ch2-color)" font-size="8" text-anchor="middle">-Vee</text>

          <!-- Emitters output bridge -->
          ${w("M 230,120 L 230,150 M 230,180 L 230,150 L 320,150 M 320,150 L 320,180", acSpeed, 2)}
          ${s.resistor(320, 210, "rl", "R_load (8 Ω)", true)}
          ${s.gnd(320, 240)}

          ${s.probe(110, 150, 1, "V_in")}
          ${s.probe(320, 150, 2, "V_out")}
        `;
        break;
      }

      case 'bjt_darlington_follower': {
        const isBoot = params.bootstrapped === 'true' || params.bootstrapped === true;
        const acSpeed = 4;

        html += `
          <!-- Source loading resistance -->
          ${w("M 80,150 L 120,150", acSpeed, 1)}
          ${s.resistor(150, 150, "rs", "R_source", false, `${parseFloat(params.r_source)/1000} kΩ`)}
          ${w("M 180,150 L 220,150", acSpeed, 1)}
          ${s.capacitor(250, 150, "cin", "C_in", false)}
          ${w("M 280,150 L 315,150", acSpeed)}

          <!-- Darlington Cascade (Q1 emitter to Q2 base) -->
          ${s.transistor(340, 150, "q1", "Q1 NPN")}
          ${s.transistor(410, 190, "q2", "Q2 NPN")}
          
          ${w("M 340,180 L 340,190 L 385,190", acSpeed)}
          ${w("M 340,120 L 410,120 L 410,160", 0)}
          
          <!-- Emitter load -->
          ${w("M 410,220 L 410,240 M 410,240 L 490,240 M 490,240 L 490,260", acSpeed, 2)}
          ${s.resistor(490, 290, "rl", "R_load", true, `${parseFloat(params.r_load)/1000} kΩ`)}

          <!-- Bootstrapping feedback loop -->
          ${isBoot 
            ? `${w("M 410,240 L 450,240 L 450,90 L 290,90 L 290,150 M 290,90 L 290,80", acSpeed)}
               ${s.capacitor(290, 80, "c_boot", "C_boot", true)}`
            : `<path d="M 410,240 L 450,240" stroke="var(--border-color)" stroke-width="1.5" stroke-dasharray="3,3"/>`
          }

          ${s.acSource(80, 150, "vac", "V_in")}
          ${s.gnd(490, 320)}
          ${s.gnd(290, 320)}

          ${s.probe(120, 150, 1, "V_source")}
          ${s.probe(490, 240, 2, "V_load")}
        `;
        break;
      }

      case 'series_voltage_regulator': {
        const outV = vVal['V_out'] || 0;
        const iSpeed = (iVal['I_load'] || 0) * 800;

        html += `
          <!-- Input DC unregulated -->
          ${w("M 80,150 L 140,150", iSpeed)}
          ${w("M 200,150 L 235,150", iSpeed)}
          
          <!-- Zener Shunt branch -->
          ${w("M 210,150 L 210,200 M 210,260 L 210,280", iSpeed)}
          
          <!-- BJT Pass transistor -->
          ${w("M 260,120 L 260,70 L 350,70 L 350,120", iSpeed)}
          ${w("M 260,180 L 260,280", 0)}
          
          <!-- Output branch to load -->
          ${w("M 350,120 L 440,120 M 440,120 L 440,200 M 440,260 L 440,280", iSpeed)}

          ${s.dcSource(80, 150, "vsource", "Input V_in", `${parseFloat(params.v_in).toFixed(1)} V`)}
          ${s.resistor(170, 150, "rb", "R_bias", false, "470 Ω")}
          ${s.zener(210, 230, "dz", `Zener (${parseFloat(params.v_zener)}V)`, true)}
          ${s.transistor(260, 150, "q1", "Series Pass")}
          
          ${s.resistor(440, 230, "rl", "R_load", true, `${parseFloat(params.r_load)} Ω`)}

          ${s.gnd(210, 280)}
          ${s.gnd(260, 280)}
          ${s.gnd(440, 280)}

          ${s.probe(140, 150, 1, "V_input")}
          ${s.probe(440, 120, 2, "Regulated")}

          <text x="375" y="145" class="live-tag-text" fill="var(--ch2-color)">Vout: ${outV.toFixed(2)} V</text>
        `;
        break;
      }

      case 'tuned_oscillators': {
        const isRC = params.osc_type === 'rc_phase';
        const acSpeed = 5;

        html += `
          <!-- Main BJT amplifier setup -->
          ${w("M 80,180 L 140,180", acSpeed)}
          ${s.transistor(170, 180, "q1", "BC547")}
          ${w("M 170,150 L 170,90 M 170,210 L 170,240", acSpeed)}
          ${s.resistor(170, 60, "rc", "Rc", true, "4.7 kΩ")}
          ${s.resistor(170, 270, "re", "Re", true, "1 kΩ")}
          ${s.gnd(170, 300)}

          <!-- Feedback loop path -->
          ${w("M 170,90 L 250,90 L 250,150", acSpeed, 2)}

          ${isRC ? `
            <!-- 3 stage RC Phase Shift ladder -->
            ${s.capacitor(280, 150, "c1", "C", false)}
            ${s.resistor(310, 210, "r1", "R", true)}
            ${w("M 310,150 L 340,150 M 310,240 L 310,260", acSpeed)}
            
            ${s.capacitor(370, 150, "c2", "C", false)}
            ${s.resistor(400, 210, "r2", "R", true)}
            ${w("M 400,150 L 430,150 M 400,240 L 400,260", acSpeed)}
            
            ${s.capacitor(460, 150, "c3", "C", false)}
            ${s.resistor(490, 210, "r3", "R", true)}
            ${w("M 490,150 L 520,150 L 520,310 L 110,310 L 110,180 L 145,180", acSpeed)}
            
            ${s.gnd(310, 260)}
            ${s.gnd(400, 260)}
            ${s.gnd(490, 260)}
          ` : `
            <!-- Wien Bridge BJT feedback representation -->
            ${s.resistor(300, 150, "r_wien", "R", false)}
            ${s.capacitor(360, 150, "c_wien", "C", false)}
            ${w("M 390,150 L 450,150 L 450,310 L 110,310 L 110,180 L 145,180", acSpeed)}
          `}

          ${s.probe(250, 90, 1, "V_output")}
          ${s.probe(130, 180, 2, "V_feedback")}
        `;
        break;
      }

      case 'mosfet_characteristics': {
        const idVal = iVal['I_drain (Id)'] || 0;
        const iSpeed = idVal * 600;

        html += `
          <!-- Gate bias loop -->
          ${w("M 100,180 L 220,180", 0)}
          ${s.dcSource(100, 180, "vgs_source", "V_gs", `${parseFloat(params.v_gs).toFixed(2)} V`)}
          
          <!-- Drain bias loop -->
          ${w("M 350,150 L 350,70 L 270,70", iSpeed)}
          ${s.dcSource(350, 150, "vds_source", "V_ds", `${parseFloat(params.v_ds).toFixed(2)} V`)}

          <!-- MOSFET Transistor -->
          ${s.mosfet(270, 180, "m1", "n-MOSFET")}
          ${w("M 270,210 L 270,250 M 270,250 L 350,250 L 350,230 M 100,230 L 100,250 L 270,250", iSpeed)}
          
          ${s.gnd(270, 250)}

          ${s.probe(210, 180, 1, "V_gs")}
          ${s.probe(270, 120, 2, "V_ds")}

          <text x="320" y="90" class="live-tag-text" fill="var(--ch2-color)">Id: ${(idVal * 1000).toFixed(2)} mA</text>
        `;
        break;
      }

      case 'common_source_amplifier': {
        const hasFeedback = params.feedback === 'false' || params.feedback === false;
        const acSpeed = 4;

        html += `
          <!-- AC Input to Gate -->
          ${w("M 80,150 L 140,150", acSpeed, 1)}
          ${s.capacitor(170, 150, "cin", "C_in", false)}
          ${w("M 200,150 L 240,150", acSpeed, 1)}
          
          <!-- Gate bias resistor to ground -->
          ${w("M 240,150 L 240,200", 0)}
          ${s.resistor(240, 230, "rg", "Rg (1 MΩ)", true)}
          ${s.gnd(240, 260)}

          <!-- Active JFET -->
          ${w("M 240,150 L 285,150", acSpeed)}
          ${s.jfet(310, 150, "q1", "2N3819 (n-JFET)")}

          <!-- Drain load -->
          ${w("M 310,120 L 310,70", acSpeed, 2)}
          ${s.resistor(310, 50, "rd", "Rd (2.2kΩ)", true)}

          <!-- Source bias with Switch -->
          ${w("M 310,180 L 310,210", 2)}
          ${s.resistor(310, 240, "rs", "Rs (470 Ω)", true)}
          
          <!-- Bypass Cs Capacitor -->
          ${w("M 310,210 L 370,210 L 370,225", 2)}
          ${s.switch(370, 245, "sw_bypass", "Bypass Cs", hasFeedback)}
          ${w("M 370,265 L 370,280 L 310,280 L 310,270", 2)}

          <!-- Output coupling -->
          ${w("M 310,70 L 395,70", acSpeed, 2)}
          ${s.capacitor(425, 70, "cout", "C_out", false)}
          ${w("M 455,70 L 490,70", acSpeed, 2)}

          ${s.gnd(310, 270)}

          ${s.probe(120, 150, 1, "AC In")}
          ${s.probe(490, 70, 2, "AC Out")}
        `;
        break;
      }

      case 'frequency_modulation': {
        const acSpeed = 5;

        html += `
          <!-- Modulating Source -->
          ${w("M 80,150 L 140,150", acSpeed, 1)}
          ${s.acSource(80, 150, "v_m", "Modulating Signal", `${parseFloat(params.v_m).toFixed(1)} V`)}
          
          <!-- VCO Box -->
          <g transform="translate(140, 100)">
            <rect x="0" y="0" width="100" height="100" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
            <text x="50" y="45" fill="var(--text-secondary)" font-family="'Outfit', sans-serif" font-size="14" font-weight="bold" text-anchor="middle">VCO</text>
            <text x="50" y="65" fill="var(--text-muted)" font-family="'Outfit', sans-serif" font-size="10" text-anchor="middle">(IC 566)</text>
          </g>

          <!-- Output -->
          ${w("M 240,150 L 320,150", acSpeed, 2)}
          
          <!-- Ground for VCO -->
          ${w("M 190,200 L 190,230", 0)}
          ${s.gnd(190, 230)}

          ${s.probe(120, 150, 1, "Modulating Input")}
          ${s.probe(320, 150, 2, "FM Output")}
        `;
        break;
      }

      case 'amplitude_modulation': {
        const acSpeed = 5;

        html += `
          <!-- Modulating Source -->
          ${w("M 60,120 L 120,120", acSpeed, 1)}
          ${s.acSource(60, 120, "v_m", "Modulating Signal", `${parseFloat(params.v_m).toFixed(1)} V`)}

          <!-- Carrier Source -->
          ${w("M 60,180 L 120,180", acSpeed, 1)}
          ${s.acSource(60, 180, "v_c", "Carrier Signal", `${parseFloat(params.v_c).toFixed(1)} V`)}
          
          <!-- Analog Multiplier Box -->
          <g transform="translate(120, 100)">
            <rect x="0" y="0" width="100" height="100" fill="var(--bg-card)" stroke="var(--comp-stroke)" stroke-width="2"/>
            <text x="50" y="45" fill="var(--text-secondary)" font-family="'Outfit', sans-serif" font-size="14" font-weight="bold" text-anchor="middle">Multiplier</text>
            <text x="50" y="65" fill="var(--text-muted)" font-family="'Outfit', sans-serif" font-size="10" text-anchor="middle">(AD633)</text>
          </g>

          <!-- Output -->
          ${w("M 220,150 L 320,150", acSpeed, 2)}
          
          <!-- Ground for Multiplier -->
          ${w("M 170,200 L 170,230", 0)}
          ${s.gnd(170, 230)}

          ${s.probe(100, 120, 1, "Modulating Input")}
          ${s.probe(320, 150, 2, "AM Output")}
        `;
        break;
      }

      default:
        html = `<text x="100" y="100" fill="red">Select an experiment to view schematic</text>`;
        break;
    }

    return `<svg width="100%" height="280px" viewBox="0 0 580 290" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          @keyframes currentFlow {
            from { stroke-dashoffset: 0; }
            to { stroke-dashoffset: -14; }
          }
          .component-group:hover path, .component-group:hover polygon {
            stroke: var(--accent-glow);
            filter: drop-shadow(0 0 4px var(--accent-glow));
          }
          .comp-label {
            fill: var(--text-secondary);
            font-family: 'Outfit', sans-serif;
            font-size: 10px;
            font-weight: 500;
          }
          .comp-value {
            fill: var(--accent-glow);
            font-family: 'Outfit', sans-serif;
            font-size: 9px;
            font-weight: bold;
          }
          .live-tag-text {
            font-family: 'Outfit', sans-serif;
            font-size: 10px;
            font-weight: bold;
          }
        </style>
      </defs>
      ${html}
    </svg>`;
  }
};
