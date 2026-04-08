// KBsample 3D Hardware Exploded View
// Based on actual OpenSCAD design dimensions
(function() {
    'use strict';

    // Scale: mm to scene units
    var S = 0.01;

    // State
    var scene, camera, renderer, controls;
    var components = [];
    var raycaster, mouse;
    var explosionAmount = 0.7;
    var targetExplosion = 0.7;
    var autoRotate = true;
    var hoveredComponent = null;
    var selectedComponent = null;
    var animationId = null;
    var containerEl = null;
    var initialized = false;

    // 60% ANSI keyboard layout: each row is an array of key widths in units (1u = 19.05mm)
    var KB_LAYOUT = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],           // Row 0: Esc, 1-=, Backspace
        [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],       // Row 1: Tab, Q-\
        [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],         // Row 2: Caps, A-Enter
        [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],            // Row 3: LShift, Z-RShift
        [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]       // Row 4: Ctrl-Ctrl
    ];
    var KB_UNIT = 19.05; // mm per unit
    var KB_ROW_HEIGHT = 19.05; // mm between row centers
    // Trigger key indices: Q,W,E,R (row1 idx 1-4), A,S,D,F (row2 idx 1-4), Z,X,C,V (row3 idx 1-4)
    var KB_TRIGGER_KEYS = [
        {row: 1, col: 1}, {row: 1, col: 2}, {row: 1, col: 3}, {row: 1, col: 4},
        {row: 2, col: 1}, {row: 2, col: 2}, {row: 2, col: 3}, {row: 2, col: 4},
        {row: 3, col: 1}, {row: 3, col: 2}, {row: 3, col: 3}, {row: 3, col: 4}
    ];

    function isTriggerKey(row, col) {
        for (var i = 0; i < KB_TRIGGER_KEYS.length; i++) {
            if (KB_TRIGGER_KEYS[i].row === row && KB_TRIGGER_KEYS[i].col === col) return true;
        }
        return false;
    }

    // Compute key center positions relative to plate center
    function getKeyPositions() {
        var positions = [];
        var totalWidth = 15 * KB_UNIT; // 15u total per row
        var totalHeight = 5 * KB_ROW_HEIGHT;
        for (var r = 0; r < KB_LAYOUT.length; r++) {
            var row = KB_LAYOUT[r];
            var x = 0;
            for (var c = 0; c < row.length; c++) {
                var w = row[c];
                var cx = (x + w / 2) * KB_UNIT - totalWidth / 2;
                var cz = (r + 0.5) * KB_ROW_HEIGHT - totalHeight / 2;
                positions.push({ x: cx, z: cz, width: w, row: r, col: c, trigger: isTriggerKey(r, c) });
                x += w;
            }
        }
        return positions;
    }

    // Component definitions with real dimensions from SCAD files
    var COMPONENT_DEFS = [
        {
            name: 'Base Plate',
            desc: 'CNC machined aluminum base plate with mounting holes, ventilation slots, and panel cutouts. Houses all internal components.',
            icon: '\u2B1C',
            color: 0x2a2a3a,
            source: 'Custom Design',
            specs: { Dimensions: '300 x 220 x 15mm', Material: 'Aluminum 6061', 'Corner Radius': '8mm', 'Mounting Holes': '4x M3' },
            assembled: [0, 0, 0],
            exploded: [0, -1.8, 0],
            create: function() {
                var shape = new THREE.Shape();
                var w = 300*S, h = 220*S, r = 8*S;
                shape.moveTo(-w/2+r, -h/2);
                shape.lineTo(w/2-r, -h/2);
                shape.quadraticCurveTo(w/2, -h/2, w/2, -h/2+r);
                shape.lineTo(w/2, h/2-r);
                shape.quadraticCurveTo(w/2, h/2, w/2-r, h/2);
                shape.lineTo(-w/2+r, h/2);
                shape.quadraticCurveTo(-w/2, h/2, -w/2, h/2-r);
                shape.lineTo(-w/2, -h/2+r);
                shape.quadraticCurveTo(-w/2, -h/2, -w/2+r, -h/2);
                var extrudeSettings = { depth: 15*S, bevelEnabled: true, bevelThickness: 1*S, bevelSize: 1*S, bevelSegments: 3 };
                var geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
                geo.rotateX(-Math.PI/2);
                return geo;
            }
        },
        {
            name: 'Top Frame',
            desc: 'Aluminum frame that secures the keyboard plate and provides structural rigidity. Rounded corners for ergonomic handling.',
            icon: '\u25A3',
            color: 0x3a3a4a,
            source: 'Custom Design',
            specs: { Dimensions: '300 x 220 x 12mm', Material: 'Aluminum', 'Cutout': '260 x 180mm', Type: 'Frame' },
            assembled: [0, 0.42, 0],
            exploded: [0, 4.0, 0],
            create: function() {
                var outer = new THREE.Shape();
                var w = 300*S, h = 220*S, r = 8*S;
                outer.moveTo(-w/2+r, -h/2);
                outer.lineTo(w/2-r, -h/2);
                outer.quadraticCurveTo(w/2, -h/2, w/2, -h/2+r);
                outer.lineTo(w/2, h/2-r);
                outer.quadraticCurveTo(w/2, h/2, w/2-r, h/2);
                outer.lineTo(-w/2+r, h/2);
                outer.quadraticCurveTo(-w/2, h/2, -w/2, h/2-r);
                outer.lineTo(-w/2, -h/2+r);
                outer.quadraticCurveTo(-w/2, -h/2, -w/2+r, -h/2);
                var iw = 260*S, ih = 180*S, ir = 5*S;
                var hole = new THREE.Path();
                hole.moveTo(-iw/2+ir, -ih/2);
                hole.lineTo(iw/2-ir, -ih/2);
                hole.quadraticCurveTo(iw/2, -ih/2, iw/2, -ih/2+ir);
                hole.lineTo(iw/2, ih/2-ir);
                hole.quadraticCurveTo(iw/2, ih/2, iw/2-ir, ih/2);
                hole.lineTo(-iw/2+ir, ih/2);
                hole.quadraticCurveTo(-iw/2, ih/2, -iw/2, ih/2-ir);
                hole.lineTo(-iw/2, -ih/2+ir);
                hole.quadraticCurveTo(-iw/2, -ih/2, -iw/2+ir, -ih/2);
                outer.holes.push(hole);
                var extrudeSettings = { depth: 12*S, bevelEnabled: true, bevelThickness: 0.5*S, bevelSize: 0.5*S, bevelSegments: 2 };
                var geo = new THREE.ExtrudeGeometry(outer, extrudeSettings);
                geo.rotateX(-Math.PI/2);
                return geo;
            }
        },
        {
            name: 'Keyboard Plate',
            desc: '4mm aluminum plate with Cherry MX compatible switch cutouts. Standard 60% layout with 19.05mm key spacing.',
            icon: '\u2328',
            color: 0x5a5a6a,
            source: 'Custom Design',
            specs: { Dimensions: '260 x 100 x 4mm', 'Switch Cutout': '14 x 14mm', 'Key Spacing': '19.05mm', Material: 'Aluminum' },
            assembled: [0, 0.35, 0],
            exploded: [0, 2.0, 0],
            create: function() {
                var geo = new THREE.BoxGeometry(260*S, 4*S, 100*S);
                return geo;
            }
        },
        {
            name: 'Cherry MX Switches',
            desc: '61 Cherry MX Brown tactile switches. 2mm actuation, 45g force. Mounted in the keyboard plate at 19.05mm spacing.',
            icon: '\u2B1B',
            color: 0x8B4513,
            source: 'Off-the-shelf',
            specs: { Count: '61 switches', Type: 'Cherry MX Brown (MX1A-1NNN)', Actuation: '2mm / 45g', Spacing: '19.05mm' },
            assembled: [0, 0.39, 0],
            exploded: [0, 2.5, 0],
            create: function() {
                var group = new THREE.Group();
                var keys = getKeyPositions();
                var switchGeo = new THREE.BoxGeometry(14*S, 11*S, 14*S);
                var stemGeo = new THREE.CylinderGeometry(1.5*S, 1.5*S, 4*S, 8);
                var switchMat = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.7, metalness: 0.2 });
                var stemMat = new THREE.MeshStandardMaterial({ color: 0x6B3410, roughness: 0.5, metalness: 0.3 });
                for (var i = 0; i < keys.length; i++) {
                    var sw = new THREE.Mesh(switchGeo, switchMat);
                    sw.position.set(keys[i].x * S, 0, keys[i].z * S);
                    sw.castShadow = true;
                    group.add(sw);
                    var stem = new THREE.Mesh(stemGeo, stemMat);
                    stem.position.set(keys[i].x * S, 7.5*S, keys[i].z * S);
                    group.add(stem);
                }
                return group;
            }
        },
        {
            name: 'DSA Keycaps',
            desc: '61 blank DSA profile keycaps. Uniform height across all rows. 12 trigger keys (Q-R, A-F, Z-V) highlighted for sample performance.',
            icon: '\u2B1C',
            color: 0x3a3a4a,
            source: 'Off-the-shelf',
            specs: { Count: '61 keycaps', Profile: 'DSA (uniform)', Material: 'PBT plastic', 'Trigger Keys': '12 highlighted (Q-R, A-F, Z-V)' },
            assembled: [0, 0.46, 0],
            exploded: [0, 3.2, 0],
            create: function() {
                var group = new THREE.Group();
                var keys = getKeyPositions();
                var capMat = new THREE.MeshStandardMaterial({ color: 0x3a3a4a, roughness: 0.5, metalness: 0.3 });
                var triggerMat = new THREE.MeshStandardMaterial({ color: 0x00d4ff, roughness: 0.3, metalness: 0.4, emissive: 0x00d4ff, emissiveIntensity: 0.15 });
                triggerMat.userData.custom = true;
                for (var i = 0; i < keys.length; i++) {
                    var k = keys[i];
                    var capW = (k.width * KB_UNIT - 1) * S; // 1mm gap between keycaps
                    var capH = 8 * S;
                    var capD = (KB_ROW_HEIGHT - 1) * S;
                    var capGeo = new THREE.BoxGeometry(capW, capH, capD);
                    var mat = k.trigger ? triggerMat : capMat;
                    var cap = new THREE.Mesh(capGeo, mat);
                    cap.position.set(k.x * S, 0, k.z * S);
                    cap.castShadow = true;
                    group.add(cap);
                }
                return group;
            }
        },
        {
            name: 'Keyboard Controller',
            desc: 'Pro Micro ATmega32U4 with 74HC595/74HC165 shift registers. Scans the 61-key matrix over USB HID.',
            icon: '\u2699',
            color: 0x2a6a1a,
            source: 'Off-the-shelf',
            specs: { MCU: 'ATmega32U4 (Pro Micro)', 'Shift Registers': '74HC595 + 74HC165', Interface: 'USB HID', Matrix: '61-key NKRO' },
            assembled: [0, 0.25, 0.3],
            exploded: [0, 1.2, 1.2],
            create: function() {
                var group = new THREE.Group();
                // Pro Micro PCB
                var pcb = new THREE.Mesh(new THREE.BoxGeometry(33*S, 2*S, 18*S));
                group.add(pcb);
                // USB Micro port
                var usb = new THREE.Mesh(new THREE.BoxGeometry(8*S, 3*S, 6*S), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8, roughness: 0.3 }));
                usb.position.set(15*S, 1.5*S, 0);
                group.add(usb);
                // 74HC595 chip
                var chip1 = new THREE.Mesh(new THREE.BoxGeometry(10*S, 1.5*S, 5*S), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.3, roughness: 0.7 }));
                chip1.position.set(-5*S, 1.5*S, 5*S);
                group.add(chip1);
                // 74HC165 chip
                var chip2 = new THREE.Mesh(new THREE.BoxGeometry(10*S, 1.5*S, 5*S), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.3, roughness: 0.7 }));
                chip2.position.set(-5*S, 1.5*S, -5*S);
                group.add(chip2);
                return group;
            }
        },
        {
            name: 'Bela Mini',
            desc: 'ARM-based real-time audio processor. Sub-millisecond latency, 44.1kHz sample rate. The brain of KBsample.',
            icon: '\u2699',
            color: 0x1a5c1a,
            source: 'Off-the-shelf',
            specs: { Dimensions: '55 x 35mm', Processor: 'ARM Cortex-A8', 'Sample Rate': '44.1 kHz', Latency: '< 1ms' },
            assembled: [-0.5, 0.15, 0.2],
            exploded: [-1.8, 0.6, 0.8],
            create: function() {
                var group = new THREE.Group();
                var pcb = new THREE.Mesh(new THREE.BoxGeometry(55*S, 2*S, 35*S));
                group.add(pcb);
                // Add USB port
                var usb = new THREE.Mesh(new THREE.BoxGeometry(8*S, 3*S, 6*S), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8, roughness: 0.3 }));
                usb.position.set(25*S, 1.5*S, 0);
                group.add(usb);
                // Add processor chip
                var chip = new THREE.Mesh(new THREE.BoxGeometry(15*S, 1.5*S, 15*S), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.3, roughness: 0.7 }));
                chip.position.set(-5*S, 1.5*S, 0);
                group.add(chip);
                return group;
            }
        },
        {
            name: 'Bela Gem I/O',
            desc: 'Expansion board providing 16 analog channels (8 in, 8 out). Connected via 34-pin ribbon cable.',
            icon: '\u26A1',
            color: 0x1a3a6a,
            source: 'Off-the-shelf',
            specs: { Dimensions: '65 x 45mm', 'Analog Channels': '16 (8 in / 8 out)', Connection: '34-pin ribbon', Type: 'I/O Expansion' },
            assembled: [0.4, 0.15, 0.2],
            exploded: [1.8, 0.6, 0.8],
            create: function() {
                var group = new THREE.Group();
                var pcb = new THREE.Mesh(new THREE.BoxGeometry(65*S, 2*S, 45*S));
                group.add(pcb);
                // Add header
                var header = new THREE.Mesh(new THREE.BoxGeometry(45*S, 4*S, 3*S), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.2, roughness: 0.8 }));
                header.position.set(0, 2*S, -18*S);
                group.add(header);
                return group;
            }
        },
        {
            name: 'OLED Display',
            desc: '128x64 pixel I2C OLED display. Shows track info, waveforms, BPM, and scene data. 0.96 inch diagonal.',
            icon: '\u25FB',
            color: 0x111111,
            source: 'Off-the-shelf',
            specs: { Resolution: '128 x 64 px', Size: '0.96"', Interface: 'I2C', Address: '0x3C' },
            assembled: [0, 0.38, -0.85],
            exploded: [0, 1.4, -1.8],
            create: function() {
                var group = new THREE.Group();
                var frame = new THREE.Mesh(new THREE.BoxGeometry(30*S, 3*S, 18*S));
                group.add(frame);
                var screen = new THREE.Mesh(new THREE.BoxGeometry(26*S, 0.5*S, 14*S), new THREE.MeshStandardMaterial({ color: 0x001133, emissive: 0x001133, emissiveIntensity: 0.3, metalness: 0.9, roughness: 0.1 }));
                screen.position.set(0, 1.5*S, 0);
                group.add(screen);
                return group;
            }
        },
        {
            name: 'Audio Output Jacks',
            desc: 'Six 3.5mm stereo output jacks. OPA2134 buffered, -10dBV nominal, +6dBV max. Individual track routing.',
            icon: '\u266B',
            color: 0xc0c0c0,
            source: 'Custom Design',
            specs: { Count: '6 stereo', Type: '3.5mm TRS', 'Op-Amp': 'OPA2134', 'Output Level': '-10dBV nom' },
            assembled: [0.3, 0.22, -1.05],
            exploded: [0.5, 0.4, -2.4],
            create: function() {
                var group = new THREE.Group();
                for (var i = 0; i < 6; i++) {
                    var jack = new THREE.Group();
                    var body = new THREE.Mesh(new THREE.CylinderGeometry(3*S, 3*S, 12*S, 12));
                    body.rotation.x = Math.PI/2;
                    jack.add(body);
                    var ring = new THREE.Mesh(new THREE.TorusGeometry(3.2*S, 0.5*S, 8, 16), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.9, roughness: 0.1 }));
                    ring.rotation.x = Math.PI/2;
                    ring.position.z = -5*S;
                    jack.add(ring);
                    jack.position.x = (i - 2.5) * 12*S;
                    group.add(jack);
                }
                return group;
            }
        },
        {
            name: 'Audio Input Jacks',
            desc: 'Two 3.5mm stereo input jacks. 10k ohm impedance, OPA2134 buffered for external sampling.',
            icon: '\u266A',
            color: 0xa0a0a0,
            source: 'Custom Design',
            specs: { Count: '2 stereo', Type: '3.5mm TRS', Impedance: '10k\u03A9', 'Op-Amp': 'OPA2134' },
            assembled: [-0.7, 0.22, -1.05],
            exploded: [-1.2, 0.4, -2.4],
            create: function() {
                var group = new THREE.Group();
                for (var i = 0; i < 2; i++) {
                    var jack = new THREE.Group();
                    var body = new THREE.Mesh(new THREE.CylinderGeometry(3*S, 3*S, 12*S, 12));
                    body.rotation.x = Math.PI/2;
                    jack.add(body);
                    var ring = new THREE.Mesh(new THREE.TorusGeometry(3.2*S, 0.5*S, 8, 16), new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.9, roughness: 0.1 }));
                    ring.rotation.x = Math.PI/2;
                    ring.position.z = -5*S;
                    jack.add(ring);
                    jack.position.x = (i - 0.5) * 14*S;
                    group.add(jack);
                }
                return group;
            }
        },
        {
            name: 'MIDI Connectors',
            desc: '5-pin DIN MIDI In/Out/Thru. 6N138 opto-isolated input. Standard MIDI protocol.',
            icon: '\u2389',
            color: 0x333333,
            source: 'Custom Design',
            specs: { Count: '3 (In/Out/Thru)', Type: '5-pin DIN', Isolation: '6N138 opto', Protocol: 'Standard MIDI' },
            assembled: [-0.2, 0.22, 1.05],
            exploded: [-0.3, 0.4, 2.4],
            create: function() {
                var group = new THREE.Group();
                for (var i = 0; i < 3; i++) {
                    var conn = new THREE.Group();
                    var body = new THREE.Mesh(new THREE.CylinderGeometry(8*S, 8*S, 14*S, 16));
                    body.rotation.x = Math.PI/2;
                    conn.add(body);
                    var face = new THREE.Mesh(new THREE.CylinderGeometry(7*S, 7*S, 1*S, 16), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.2, roughness: 0.9 }));
                    face.rotation.x = Math.PI/2;
                    face.position.z = 7*S;
                    conn.add(face);
                    // Add pins
                    for (var p = 0; p < 5; p++) {
                        var angle = (p / 5) * Math.PI * 1.4 - Math.PI * 0.7;
                        var pin = new THREE.Mesh(new THREE.CylinderGeometry(0.5*S, 0.5*S, 3*S, 6), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.2 }));
                        pin.rotation.x = Math.PI/2;
                        pin.position.set(Math.cos(angle) * 4*S, Math.sin(angle) * 4*S, 8*S);
                        conn.add(pin);
                    }
                    conn.position.x = (i - 1) * 25*S;
                    group.add(conn);
                }
                return group;
            }
        },
        {
            name: 'Sync Jacks',
            desc: '3.5mm TRS sync jacks. Pocket Operator compatible. 24 PPQN clock, 5V TTL.',
            icon: '\u21C4',
            color: 0xb0b0b0,
            source: 'Custom Design',
            specs: { Count: '2 (In/Out)', Type: '3.5mm TRS', Clock: '24 PPQN', Signal: '5V TTL' },
            assembled: [0.9, 0.22, 1.05],
            exploded: [1.5, 0.4, 2.4],
            create: function() {
                var group = new THREE.Group();
                for (var i = 0; i < 2; i++) {
                    var jack = new THREE.Group();
                    var body = new THREE.Mesh(new THREE.CylinderGeometry(3*S, 3*S, 12*S, 12));
                    body.rotation.x = Math.PI/2;
                    jack.add(body);
                    jack.position.x = (i - 0.5) * 14*S;
                    group.add(jack);
                }
                return group;
            }
        },
        {
            name: 'Power Jack',
            desc: '2.1mm barrel jack. 12V DC input with 1N5819 reverse polarity protection and 2A fuse.',
            icon: '\u26A1',
            color: 0x333333,
            source: 'Custom Design',
            specs: { Type: '2.1 x 5.5mm barrel', Input: '12V DC', Protection: '1N5819 Schottky', Fuse: '2A slow-blow' },
            assembled: [1.2, 0.22, 1.05],
            exploded: [2.2, 0.4, 2.0],
            create: function() {
                var group = new THREE.Group();
                var body = new THREE.Mesh(new THREE.CylinderGeometry(5.5*S, 5.5*S, 14*S, 12));
                body.rotation.x = Math.PI/2;
                group.add(body);
                var hole = new THREE.Mesh(new THREE.CylinderGeometry(2.1*S, 2.1*S, 4*S, 8), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.5, roughness: 0.5 }));
                hole.rotation.x = Math.PI/2;
                hole.position.z = 6*S;
                group.add(hole);
                return group;
            }
        },
        {
            name: 'Rotary Knobs',
            desc: '40mm aluminum knobs for parameter control. Endless rotation encoders.',
            icon: '\u2B58',
            color: 0x222222,
            source: 'Custom Design',
            specs: { Diameter: '40mm', Height: '25mm', Type: 'Endless encoder', Material: 'Aluminum' },
            assembled: [-1.0, 0.42, -0.5],
            exploded: [-2.2, 1.6, -1.0],
            create: function() {
                var group = new THREE.Group();
                for (var i = 0; i < 2; i++) {
                    var knob = new THREE.Group();
                    var body = new THREE.Mesh(new THREE.CylinderGeometry(20*S, 18*S, 25*S, 32));
                    knob.add(body);
                    // Accent ring
                    var ring = new THREE.Mesh(new THREE.TorusGeometry(19*S, 1*S, 8, 32), new THREE.MeshStandardMaterial({ color: 0x00d4ff, emissive: 0x00d4ff, emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.2 }));
                    ring.position.y = 12*S;
                    knob.add(ring);
                    // Indicator dot
                    var dot = new THREE.Mesh(new THREE.SphereGeometry(2*S, 8, 8), new THREE.MeshStandardMaterial({ color: 0x00d4ff, emissive: 0x00d4ff, emissiveIntensity: 0.6 }));
                    dot.position.set(14*S, 12*S, 0);
                    knob.add(dot);
                    knob.position.x = (i - 0.5) * 55*S;
                    group.add(knob);
                }
                return group;
            }
        },
        {
            name: 'Power Regulators',
            desc: 'MP1584 (12V to 5V) and LM2596 (12V to 3.3V) buck converters with filtering capacitors.',
            icon: '\u2393',
            color: 0x1a4a1a,
            source: 'Off-the-shelf',
            specs: { 'Regulator 1': 'MP1584 (5V @ 3A)', 'Regulator 2': 'LM2596 (3.3V @ 2A)', 'Power Budget': '~1.5A @ 12V', Input: '12V DC' },
            assembled: [0.6, 0.15, 0.6],
            exploded: [1.8, 0.3, 1.2],
            create: function() {
                var group = new THREE.Group();
                // MP1584
                var mp = new THREE.Mesh(new THREE.BoxGeometry(22*S, 4*S, 17*S));
                mp.position.x = -15*S;
                group.add(mp);
                // LM2596
                var lm = new THREE.Mesh(new THREE.BoxGeometry(43*S, 5*S, 21*S));
                lm.position.x = 20*S;
                group.add(lm);
                // Capacitors
                for (var i = 0; i < 3; i++) {
                    var cap = new THREE.Mesh(new THREE.CylinderGeometry(3*S, 3*S, 8*S, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a3a, metalness: 0.3, roughness: 0.7 }));
                    cap.position.set((i-1)*18*S, 5*S, 15*S);
                    group.add(cap);
                }
                return group;
            }
        },
        {
            name: 'Standoffs',
            desc: 'M3 brass hex standoffs. 10mm height. Elevate PCBs for airflow and isolation.',
            icon: '\u2B21',
            color: 0xb08030,
            source: 'Custom Design',
            specs: { Thread: 'M3', Height: '10mm', Material: 'Brass', Count: '4 corners' },
            assembled: [0, 0.075, 0],
            exploded: [0, -0.6, 0],
            create: function() {
                var group = new THREE.Group();
                var positions = [
                    [-130*S, 0, -90*S], [130*S, 0, -90*S],
                    [-130*S, 0, 90*S], [130*S, 0, 90*S]
                ];
                for (var i = 0; i < positions.length; i++) {
                    var standoff = new THREE.Mesh(new THREE.CylinderGeometry(3*S, 3*S, 10*S, 6));
                    standoff.position.set(positions[i][0], positions[i][1], positions[i][2]);
                    group.add(standoff);
                }
                return group;
            }
        }
    ];

    // ---- Scene Setup ----
    function initScene() {
        containerEl = document.getElementById('hardware3dContainer');
        if (!containerEl || !window.THREE) return false;

        var canvas = document.getElementById('hardware3dCanvas');
        var rect = containerEl.getBoundingClientRect();

        // Renderer
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
        renderer.setSize(rect.width, rect.height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setClearColor(0x0a0a0f, 1);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.2;

        // Scene
        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x0a0a0f, 0.15);

        // Camera
        camera = new THREE.PerspectiveCamera(45, rect.width / rect.height, 0.01, 100);
        camera.position.set(3.5, 2.5, 3.5);
        camera.lookAt(0, 0.2, 0);

        // Controls
        if (THREE.OrbitControls) {
            controls = new THREE.OrbitControls(camera, canvas);
            controls.enableDamping = true;
            controls.dampingFactor = 0.08;
            controls.target.set(0, 0.2, 0);
            controls.minDistance = 1.5;
            controls.maxDistance = 8;
            controls.maxPolarAngle = Math.PI * 0.85;
            controls.autoRotate = true;
            controls.autoRotateSpeed = 0.8;
        }

        // Raycaster
        raycaster = new THREE.Raycaster();
        mouse = new THREE.Vector2(-999, -999);

        return true;
    }

    function addLighting() {
        // Ambient
        var ambient = new THREE.AmbientLight(0x404060, 0.4);
        scene.add(ambient);

        // Key light
        var key = new THREE.DirectionalLight(0xffffff, 0.8);
        key.position.set(5, 8, 3);
        key.castShadow = true;
        key.shadow.mapSize.width = 1024;
        key.shadow.mapSize.height = 1024;
        key.shadow.camera.near = 0.1;
        key.shadow.camera.far = 20;
        key.shadow.camera.left = -5;
        key.shadow.camera.right = 5;
        key.shadow.camera.top = 5;
        key.shadow.camera.bottom = -5;
        scene.add(key);

        // Fill light
        var fill = new THREE.DirectionalLight(0x7b61ff, 0.3);
        fill.position.set(-4, 3, -2);
        scene.add(fill);

        // Rim light
        var rim = new THREE.DirectionalLight(0x00d4ff, 0.4);
        rim.position.set(0, 2, -5);
        scene.add(rim);

        // Bottom fill
        var bottom = new THREE.DirectionalLight(0xff61dc, 0.15);
        bottom.position.set(0, -3, 0);
        scene.add(bottom);
    }

    function addEnvironment() {
        // Ground grid
        var gridHelper = new THREE.GridHelper(8, 40, 0x1a1a2e, 0x1a1a2e);
        gridHelper.position.y = -0.3;
        gridHelper.material.opacity = 0.3;
        gridHelper.material.transparent = true;
        scene.add(gridHelper);

        // Ground plane for shadow
        var groundGeo = new THREE.PlaneGeometry(10, 10);
        var groundMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0f, roughness: 1, metalness: 0 });
        var ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.29;
        ground.receiveShadow = true;
        scene.add(ground);

        // Ambient particles
        var particleCount = 200;
        var particleGeo = new THREE.BufferGeometry();
        var positions = new Float32Array(particleCount * 3);
        for (var i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 8;
            positions[i * 3 + 1] = Math.random() * 4;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
        }
        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        var particleMat = new THREE.PointsMaterial({ color: 0x00d4ff, size: 0.015, transparent: true, opacity: 0.4, sizeAttenuation: true });
        var particles = new THREE.Points(particleGeo, particleMat);
        particles.userData.isParticle = true;
        scene.add(particles);
    }

    function buildComponents() {
        for (var i = 0; i < COMPONENT_DEFS.length; i++) {
            var def = COMPONENT_DEFS[i];
            var result = def.create();
            var mesh;

            if (result instanceof THREE.Group) {
                mesh = result;
                // Apply material to all children that don't have custom materials
                mesh.traverse(function(child) {
                    if (child instanceof THREE.Mesh && !child.material.userData.custom) {
                        if (child.material.color && child.material.color.getHex() === 0xffffff) {
                            child.material = new THREE.MeshStandardMaterial({
                                color: def.color,
                                metalness: 0.4,
                                roughness: 0.6
                            });
                        }
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });
            } else {
                var mat = new THREE.MeshStandardMaterial({
                    color: def.color,
                    metalness: 0.5,
                    roughness: 0.5
                });
                mesh = new THREE.Mesh(result, mat);
                mesh.castShadow = true;
                mesh.receiveShadow = true;
            }

            // Store component data
            mesh.userData.componentIndex = i;
            mesh.userData.componentName = def.name;
            mesh.userData.assembled = new THREE.Vector3(def.assembled[0], def.assembled[1], def.assembled[2]);
            mesh.userData.exploded = new THREE.Vector3(def.exploded[0], def.exploded[1], def.exploded[2]);
            mesh.userData.desc = def.desc;
            mesh.userData.specs = def.specs;
            mesh.userData.icon = def.icon;
            mesh.userData.baseColor = def.color;
            mesh.userData.source = def.source || 'Custom Design';

            // Set initial position (exploded)
            var pos = mesh.userData.assembled.clone().lerp(mesh.userData.exploded, explosionAmount);
            mesh.position.copy(pos);

            scene.add(mesh);
            components.push(mesh);
        }
    }

    // ---- Annotation Lines ----
    function updateAnnotationLines() {
        // Remove old lines
        scene.children = scene.children.filter(function(c) {
            if (c.userData.isAnnotation) {
                c.geometry.dispose();
                c.material.dispose();
                return false;
            }
            return true;
        });

        if (explosionAmount < 0.05) return;

        for (var i = 0; i < components.length; i++) {
            var comp = components[i];
            var assembled = comp.userData.assembled;
            var current = comp.position;

            if (current.distanceTo(assembled) < 0.05) continue;

            var points = [assembled.clone(), current.clone()];
            var lineGeo = new THREE.BufferGeometry().setFromPoints(points);
            var lineMat = new THREE.LineBasicMaterial({
                color: 0x00d4ff,
                transparent: true,
                opacity: 0.15 + explosionAmount * 0.15,
                linewidth: 1
            });
            var line = new THREE.Line(lineGeo, lineMat);
            line.userData.isAnnotation = true;
            scene.add(line);

            // Small dot at assembly point
            var dotGeo = new THREE.SphereGeometry(0.01, 6, 6);
            var dotMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.3 });
            var dot = new THREE.Mesh(dotGeo, dotMat);
            dot.position.copy(assembled);
            dot.userData.isAnnotation = true;
            scene.add(dot);
        }
    }

    // ---- Interaction ----
    function onMouseMove(event) {
        if (!containerEl) return;
        var rect = containerEl.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function onMouseClick(event) {
        if (!containerEl) return;
        var rect = containerEl.getBoundingClientRect();
        var mx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        var my = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(new THREE.Vector2(mx, my), camera);
        var meshes = [];
        for (var i = 0; i < components.length; i++) {
            components[i].traverse(function(c) {
                if (c instanceof THREE.Mesh) meshes.push(c);
            });
        }
        var intersects = raycaster.intersectObjects(meshes);

        if (intersects.length > 0) {
            var hit = intersects[0].object;
            // Walk up to find the component root
            var root = hit;
            while (root.parent && root.parent !== scene) {
                root = root.parent;
            }
            if (root.userData.componentName) {
                selectComponent(root);
            }
        } else {
            deselectComponent();
        }
    }

    function selectComponent(comp) {
        deselectComponent();
        selectedComponent = comp;

        // Highlight
        comp.traverse(function(child) {
            if (child instanceof THREE.Mesh && child.material) {
                child.material._origEmissive = child.material.emissive ? child.material.emissive.getHex() : 0;
                child.material._origEmissiveIntensity = child.material.emissiveIntensity || 0;
                if (child.material.emissive) {
                    child.material.emissive.setHex(0x00d4ff);
                    child.material.emissiveIntensity = 0.3;
                }
            }
        });

        // Show info panel
        var panel = document.getElementById('hw3dInfoPanel');
        var titleEl = document.getElementById('hw3dInfoTitle');
        var descEl = document.getElementById('hw3dInfoDesc');
        var iconEl = document.getElementById('hw3dInfoIcon');
        var specsEl = document.getElementById('hw3dInfoSpecs');

        var sourceBadgeEl = document.getElementById('hw3dInfoSource');

        if (panel && titleEl && descEl && specsEl) {
            titleEl.textContent = comp.userData.componentName;
            descEl.textContent = comp.userData.desc;
            iconEl.textContent = comp.userData.icon;

            if (sourceBadgeEl) {
                var isOts = comp.userData.source === 'Off-the-shelf';
                sourceBadgeEl.textContent = comp.userData.source;
                sourceBadgeEl.className = 'hw3d-source-badge ' + (isOts ? 'hw3d-source-ots' : 'hw3d-source-custom');
                sourceBadgeEl.style.display = 'inline-block';
            }

            var specsHtml = '';
            var specs = comp.userData.specs;
            for (var key in specs) {
                specsHtml += '<div class="hw3d-spec-row"><span class="hw3d-spec-label">' + key + '</span><span class="hw3d-spec-value">' + specs[key] + '</span></div>';
            }
            specsEl.innerHTML = specsHtml;
            panel.classList.add('visible');
        }
    }

    function deselectComponent() {
        if (selectedComponent) {
            selectedComponent.traverse(function(child) {
                if (child instanceof THREE.Mesh && child.material && child.material._origEmissive !== undefined) {
                    child.material.emissive.setHex(child.material._origEmissive);
                    child.material.emissiveIntensity = child.material._origEmissiveIntensity;
                    delete child.material._origEmissive;
                    delete child.material._origEmissiveIntensity;
                }
            });
            selectedComponent = null;
        }
    }

    function updateHover() {
        if (!raycaster || !camera) return;
        raycaster.setFromCamera(mouse, camera);

        var meshes = [];
        for (var i = 0; i < components.length; i++) {
            components[i].traverse(function(c) {
                if (c instanceof THREE.Mesh) meshes.push(c);
            });
        }
        var intersects = raycaster.intersectObjects(meshes);

        // Reset previous hover
        if (hoveredComponent && hoveredComponent !== selectedComponent) {
            hoveredComponent.traverse(function(child) {
                if (child instanceof THREE.Mesh && child.material && child.material._hoverEmissive) {
                    child.material.emissive.setHex(child.material._hoverOrigEmissive);
                    child.material.emissiveIntensity = child.material._hoverOrigIntensity;
                    delete child.material._hoverEmissive;
                    delete child.material._hoverOrigEmissive;
                    delete child.material._hoverOrigIntensity;
                }
            });
            hoveredComponent = null;
        }

        if (intersects.length > 0) {
            var hit = intersects[0].object;
            var root = hit;
            while (root.parent && root.parent !== scene) {
                root = root.parent;
            }
            if (root.userData.componentName && root !== selectedComponent && root !== hoveredComponent) {
                hoveredComponent = root;
                root.traverse(function(child) {
                    if (child instanceof THREE.Mesh && child.material && !child.material._hoverEmissive) {
                        child.material._hoverEmissive = true;
                        child.material._hoverOrigEmissive = child.material.emissive ? child.material.emissive.getHex() : 0;
                        child.material._hoverOrigIntensity = child.material.emissiveIntensity || 0;
                        if (child.material.emissive) {
                            child.material.emissive.setHex(0x7b61ff);
                            child.material.emissiveIntensity = 0.2;
                        }
                    }
                });
                containerEl.style.cursor = 'pointer';
            }
        } else {
            containerEl.style.cursor = 'grab';
        }
    }

    // ---- Animation Loop ----
    function animate() {
        animationId = requestAnimationFrame(animate);

        // Smooth explosion transition
        explosionAmount += (targetExplosion - explosionAmount) * 0.05;

        // Update component positions
        for (var i = 0; i < components.length; i++) {
            var comp = components[i];
            var target = comp.userData.assembled.clone().lerp(comp.userData.exploded, explosionAmount);
            comp.position.lerp(target, 0.08);
        }

        // Update annotation lines every few frames
        if (Math.random() < 0.1) {
            updateAnnotationLines();
        }

        // Animate particles
        scene.traverse(function(obj) {
            if (obj.userData.isParticle && obj.geometry) {
                var pos = obj.geometry.attributes.position;
                for (var i = 0; i < pos.count; i++) {
                    pos.array[i * 3 + 1] += Math.sin(Date.now() * 0.001 + i) * 0.0002;
                }
                pos.needsUpdate = true;
            }
        });

        // Hover check
        updateHover();

        // Update controls
        if (controls) {
            controls.autoRotate = autoRotate && !hoveredComponent;
            controls.update();
        }

        renderer.render(scene, camera);
    }

    // ---- Resize Handler ----
    function onResize() {
        if (!containerEl || !camera || !renderer) return;
        var rect = containerEl.getBoundingClientRect();
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height);
    }

    // ---- Public API ----
    window.hardware3DToggleExplode = function() {
        if (targetExplosion > 0.5) {
            targetExplosion = 0;
            document.getElementById('hw3dExplodeBtn').classList.remove('hw3d-btn-active');
            document.getElementById('hw3dAssembleBtn').classList.add('hw3d-btn-active');
        } else {
            targetExplosion = document.getElementById('hw3dExplosionSlider').value / 100;
            document.getElementById('hw3dExplodeBtn').classList.add('hw3d-btn-active');
            document.getElementById('hw3dAssembleBtn').classList.remove('hw3d-btn-active');
        }
        document.getElementById('hw3dExplosionSlider').value = Math.round(targetExplosion * 100);
    };

    window.hardware3DAssemble = function() {
        targetExplosion = 0;
        document.getElementById('hw3dExplosionSlider').value = 0;
        document.getElementById('hw3dExplodeBtn').classList.remove('hw3d-btn-active');
        document.getElementById('hw3dAssembleBtn').classList.add('hw3d-btn-active');
    };

    window.hardware3DToggleAutoRotate = function() {
        autoRotate = !autoRotate;
        var btn = document.getElementById('hw3dAutoRotateBtn');
        if (autoRotate) {
            btn.classList.add('hw3d-btn-active');
        } else {
            btn.classList.remove('hw3d-btn-active');
        }
    };

    window.hardware3DResetCamera = function() {
        if (camera && controls) {
            camera.position.set(3.5, 2.5, 3.5);
            controls.target.set(0, 0.2, 0);
            controls.update();
        }
    };

    window.hardware3DCloseInfo = function() {
        var panel = document.getElementById('hw3dInfoPanel');
        if (panel) panel.classList.remove('visible');
        deselectComponent();
    };

    // ---- Slider ----
    function setupSlider() {
        var slider = document.getElementById('hw3dExplosionSlider');
        if (slider) {
            slider.addEventListener('input', function() {
                targetExplosion = parseFloat(this.value) / 100;
                if (targetExplosion > 0.05) {
                    document.getElementById('hw3dExplodeBtn').classList.add('hw3d-btn-active');
                    document.getElementById('hw3dAssembleBtn').classList.remove('hw3d-btn-active');
                } else {
                    document.getElementById('hw3dExplodeBtn').classList.remove('hw3d-btn-active');
                    document.getElementById('hw3dAssembleBtn').classList.add('hw3d-btn-active');
                }
            });
        }
    }

    // ---- Lazy Init on Scroll ----
    function initHardware3D() {
        if (initialized) return;
        initialized = true;

        if (!initScene()) {
            console.warn('Hardware 3D: Three.js not available or container not found');
            return;
        }

        addLighting();
        addEnvironment();
        buildComponents();
        updateAnnotationLines();
        setupSlider();

        // Events
        containerEl.addEventListener('mousemove', onMouseMove);
        containerEl.addEventListener('click', onMouseClick);
        window.addEventListener('resize', onResize);

        // Auto-rotate button starts active
        document.getElementById('hw3dAutoRotateBtn').classList.add('hw3d-btn-active');

        // Hide loading
        var loading = document.getElementById('hw3dLoading');
        if (loading) loading.classList.add('hidden');

        // Start render loop
        animate();
    }

    // Intersection observer to lazy-init when scrolled into view
    function setupObserver() {
        var section = document.getElementById('hardware3d');
        if (!section) return;

        if ('IntersectionObserver' in window) {
            var obs = new IntersectionObserver(function(entries) {
                if (entries[0].isIntersecting) {
                    initHardware3D();
                    obs.disconnect();
                }
            }, { rootMargin: '200px' });
            obs.observe(section);
        } else {
            // Fallback
            initHardware3D();
        }
    }

    // Boot
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupObserver);
    } else {
        setupObserver();
    }

})();
