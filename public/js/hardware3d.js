// ============================================================
// KBsample 3D Hardware Explorer
// Interactive exploded view built with Three.js
// Geometry derived from OpenSCAD designs in 3D_FILES.md
// ============================================================

(function () {
    'use strict';

    const container = document.getElementById('hw3dViewer');
    if (!container || typeof THREE === 'undefined') return;

    // --- Scene setup ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 2000);
    camera.position.set(280, 200, 350);
    camera.lookAt(0, 30, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0a0a0f, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.insertBefore(renderer.domElement, container.firstChild);

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
    keyLight.position.set(200, 300, 200);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x00d4ff, 0.3);
    fillLight.position.set(-150, 100, -100);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xff61dc, 0.2);
    rimLight.position.set(0, -50, -200);
    scene.add(rimLight);

    // Grid helper
    const gridHelper = new THREE.GridHelper(500, 30, 0x1a1a3a, 0x12121f);
    gridHelper.position.y = -5;
    scene.add(gridHelper);

    // --- Materials ---
    const materials = {
        enclosure: new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.3, metalness: 0.7 }),
        keyboard: new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.4, metalness: 0.6 }),
        keycap: new THREE.MeshStandardMaterial({ color: 0x3a3a4a, roughness: 0.5, metalness: 0.3 }),
        keycapHighlight: new THREE.MeshStandardMaterial({ color: 0x00d4ff, roughness: 0.3, metalness: 0.4, emissive: 0x003344, emissiveIntensity: 0.5 }),
        audio: new THREE.MeshStandardMaterial({ color: 0xc0c0d0, roughness: 0.2, metalness: 0.9 }),
        midi: new THREE.MeshStandardMaterial({ color: 0x7b61ff, roughness: 0.3, metalness: 0.6 }),
        display: new THREE.MeshStandardMaterial({ color: 0x001122, roughness: 0.1, metalness: 0.8 }),
        displayScreen: new THREE.MeshStandardMaterial({ color: 0x00d4ff, roughness: 0.1, metalness: 0.0, emissive: 0x00d4ff, emissiveIntensity: 0.8 }),
        pcb: new THREE.MeshStandardMaterial({ color: 0x0a6628, roughness: 0.6, metalness: 0.3 }),
        power: new THREE.MeshStandardMaterial({ color: 0xffaa00, roughness: 0.3, metalness: 0.7 }),
        usb: new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.2, metalness: 0.8 }),
        knob: new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.25, metalness: 0.8 }),
        led: new THREE.MeshStandardMaterial({ color: 0x00ff88, roughness: 0.1, metalness: 0.2, emissive: 0x00ff88, emissiveIntensity: 0.9 }),
        ledRed: new THREE.MeshStandardMaterial({ color: 0xff4466, roughness: 0.1, metalness: 0.2, emissive: 0xff4466, emissiveIntensity: 0.9 }),
        ledBlue: new THREE.MeshStandardMaterial({ color: 0x00d4ff, roughness: 0.1, metalness: 0.2, emissive: 0x00d4ff, emissiveIntensity: 0.9 }),
        sync: new THREE.MeshStandardMaterial({ color: 0xd0d0d0, roughness: 0.2, metalness: 0.85 }),
        button: new THREE.MeshStandardMaterial({ color: 0x4a4a5a, roughness: 0.4, metalness: 0.5 }),
        cable: new THREE.MeshStandardMaterial({ color: 0x333340, roughness: 0.7, metalness: 0.1 }),
    };

    // --- Component registry ---
    const components = [];
    const componentGroups = {};

    function registerComponent(name, mesh, info) {
        mesh.userData = { name: name, info: info, assembledPos: mesh.position.clone(), explodedOffset: new THREE.Vector3() };
        components.push(mesh);
        if (!componentGroups[info.group]) componentGroups[info.group] = [];
        componentGroups[info.group].push(mesh);
        scene.add(mesh);
        return mesh;
    }

    // ============================================================
    // COMPONENT BUILDERS - geometry from SCAD designs
    // ============================================================

    // --- Base Plate (300x220x15mm from base_plate.scad) ---
    function buildBasePlate() {
        const group = new THREE.Group();
        // Main plate with rounded look
        const baseGeo = new THREE.BoxGeometry(300, 15, 220);
        baseGeo.translate(0, 0, 0);
        const base = new THREE.Mesh(baseGeo, materials.enclosure);
        base.receiveShadow = true;
        group.add(base);
        // Ventilation slots (left side)
        for (let i = 0; i < 6; i++) {
            const slotGeo = new THREE.BoxGeometry(3, 10, 2);
            const slot = new THREE.Mesh(slotGeo, materials.enclosure.clone());
            slot.material.color.setHex(0x0a0a1e);
            slot.position.set(-130 + i * 7, 3, -80);
            group.add(slot);
        }
        // Ventilation slots (right side)
        for (let i = 0; i < 6; i++) {
            const slotGeo = new THREE.BoxGeometry(3, 10, 2);
            const slot = new THREE.Mesh(slotGeo, materials.enclosure.clone());
            slot.material.color.setHex(0x0a0a1e);
            slot.position.set(90 + i * 7, 3, -80);
            group.add(slot);
        }
        // Standoff pillars (4 corners, 10mm tall, 6mm dia per SCAD)
        const standoffGeo = new THREE.CylinderGeometry(3, 3, 10, 16);
        const standoffMat = materials.enclosure.clone();
        standoffMat.color.setHex(0x2a2a3e);
        [[-125, -85], [-125, 85], [125, -85], [125, 85]].forEach(function(pos) {
            const s = new THREE.Mesh(standoffGeo, standoffMat);
            s.position.set(pos[0], 12.5, pos[1]);
            group.add(s);
        });
        group.position.set(0, 0, 0);
        return registerComponent('Base Plate', group, {
            group: 'Enclosure',
            dims: '300 x 220 x 15 mm',
            desc: 'Main enclosure bottom with rounded corners, ventilation slots, and M3 mounting standoffs for the Bela board stack.',
            material: 'PETG, 0.2mm layers, 20% infill',
            color: '#1a1a2e'
        });
    }

    // --- Key Plate (60% keyboard, 4mm thick from key_plate.scad) ---
    function buildKeyPlate() {
        var group = new THREE.Group();
        var plateW = 285, plateD = 100, plateH = 4;
        var plateGeo = new THREE.BoxGeometry(plateW, plateH, plateD);
        var plate = new THREE.Mesh(plateGeo, materials.keyboard);
        plate.castShadow = true;
        group.add(plate);

        // Cherry MX switch cutouts (14mm sq per SCAD, 19.05mm spacing)
        var spacing = 19.05;
        var cutoutSize = 14;
        var cutMat = materials.enclosure.clone();
        cutMat.color.setHex(0x0e0e1a);
        var rows = [13, 12, 12, 12, 10];
        var rowOffsets = [0, 4, 8, 12, 20];
        for (var r = 0; r < rows.length; r++) {
            for (var c = 0; c < rows[r]; c++) {
                var cutGeo = new THREE.BoxGeometry(cutoutSize * 0.7, plateH + 1, cutoutSize * 0.7);
                var cut = new THREE.Mesh(cutGeo, cutMat);
                var xPos = -plateW / 2 + 18 + rowOffsets[r] + c * spacing;
                var zPos = -plateD / 2 + 15 + r * spacing;
                cut.position.set(xPos, 0, zPos);
                group.add(cut);
            }
        }
        group.position.set(0, 22, 10);
        return registerComponent('Key Plate', group, {
            group: 'Keyboard',
            dims: '285 x 100 x 4 mm',
            desc: 'Cherry MX switch mounting plate for 60% keyboard layout with stabilizer slots. CNC aluminum recommended for rigidity.',
            material: 'Aluminum (CNC) or PETG',
            color: '#2a2a3a'
        });
    }

    // --- Keycaps ---
    function buildKeycaps() {
        var group = new THREE.Group();
        var spacing = 19.05;
        var rows = [13, 12, 12, 12, 10];
        var rowOffsets = [0, 4, 8, 12, 20];
        var sampleKeys = { '0-0': 1, '1-0': 1, '2-0': 1, '2-2': 1, '2-4': 1, '2-6': 1, '3-0': 1, '3-2': 1, '3-4': 1, '4-1': 1, '4-3': 1, '4-5': 1 };

        for (var r = 0; r < rows.length; r++) {
            for (var c = 0; c < rows[r]; c++) {
                var capGeo = new THREE.BoxGeometry(14, 8, 14);
                var isSample = sampleKeys[r + '-' + c];
                var cap = new THREE.Mesh(capGeo, isSample ? materials.keycapHighlight : materials.keycap);
                cap.position.set(
                    -285 / 2 + 18 + rowOffsets[r] + c * spacing,
                    4,
                    -100 / 2 + 15 + r * spacing
                );
                cap.castShadow = true;
                group.add(cap);
            }
        }
        group.position.set(0, 22, 10);
        return registerComponent('Keycaps', group, {
            group: 'Keyboard',
            dims: '14 x 8 x 14 mm each',
            desc: 'Cherry MX compatible keycaps. Cyan-highlighted keys are sample trigger zones (A-Z). Standard keycap profile.',
            material: 'PBT or ABS plastic',
            color: '#3a3a4a'
        });
    }

    // --- Bela Core Board (PCB) ---
    function buildBela() {
        var group = new THREE.Group();
        var pcbGeo = new THREE.BoxGeometry(86, 3, 54);
        var pcb = new THREE.Mesh(pcbGeo, materials.pcb);
        group.add(pcb);
        // Chip
        var chipGeo = new THREE.BoxGeometry(20, 4, 20);
        var chipMat = materials.enclosure.clone();
        chipMat.color.setHex(0x111118);
        var chip = new THREE.Mesh(chipGeo, chipMat);
        chip.position.set(-10, 3.5, 0);
        group.add(chip);
        // Headers
        var headerGeo = new THREE.BoxGeometry(60, 6, 3);
        var headerMat = materials.enclosure.clone();
        headerMat.color.setHex(0x222230);
        var h1 = new THREE.Mesh(headerGeo, headerMat);
        h1.position.set(0, 4.5, -22);
        group.add(h1);
        var h2 = new THREE.Mesh(headerGeo, headerMat);
        h2.position.set(0, 4.5, 22);
        group.add(h2);
        group.position.set(-40, 12, 0);
        return registerComponent('Bela Core Board', group, {
            group: 'Electronics',
            dims: '86 x 54 mm',
            desc: 'Bela Mini core board - BeagleBone-based real-time audio computer. Runs the C++ sampler engine with 1ms latency at 44.1kHz.',
            material: 'FR4 PCB',
            color: '#0a6628'
        });
    }

    // --- Bela Gem I/O Board ---
    function buildGem() {
        var group = new THREE.Group();
        var pcbGeo = new THREE.BoxGeometry(72, 3, 48);
        var pcb = new THREE.Mesh(pcbGeo, materials.pcb.clone());
        pcb.material.color.setHex(0x0a5520);
        group.add(pcb);
        // Channel headers (8 pairs per SCAD)
        for (var i = 0; i < 8; i++) {
            var hGeo = new THREE.BoxGeometry(5, 5, 5);
            var h = new THREE.Mesh(hGeo, materials.audio);
            h.position.set(-30 + i * 9, 4, -10);
            group.add(h);
        }
        for (var i = 0; i < 8; i++) {
            var hGeo2 = new THREE.BoxGeometry(5, 5, 5);
            var h2 = new THREE.Mesh(hGeo2, materials.audio);
            h2.position.set(-30 + i * 9, 4, 10);
            group.add(h2);
        }
        // Ribbon connector
        var ribbonGeo = new THREE.BoxGeometry(40, 4, 6);
        var ribbonMat = materials.enclosure.clone();
        ribbonMat.color.setHex(0x333340);
        var ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
        ribbon.position.set(0, -3, 0);
        group.add(ribbon);
        group.position.set(50, 12, 0);
        return registerComponent('Bela Gem I/O', group, {
            group: 'Electronics',
            dims: '72 x 48 mm',
            desc: 'Bela Gem expansion board providing 16 analog I/O channels. Maps to 6 stereo output pairs for independent track routing.',
            material: 'FR4 PCB',
            color: '#0a5520'
        });
    }

    // --- Audio Jacks (6x 3.5mm stereo, from audio_jack_bezel.scad) ---
    function buildAudioJacks() {
        var group = new THREE.Group();
        var jackOuterD = 16, jackH = 8;
        for (var i = 0; i < 6; i++) {
            var jackGroup = new THREE.Group();
            // Outer cylinder (per SCAD: outer_diameter=16, total_height=8)
            var outerGeo = new THREE.CylinderGeometry(jackOuterD / 2, jackOuterD / 2, jackH, 24);
            var outer = new THREE.Mesh(outerGeo, materials.audio);
            outer.rotation.x = Math.PI / 2;
            jackGroup.add(outer);
            // Inner hole
            var innerGeo = new THREE.CylinderGeometry(4, 4, jackH + 2, 16);
            var innerMat = materials.enclosure.clone();
            innerMat.color.setHex(0x080810);
            var inner = new THREE.Mesh(innerGeo, innerMat);
            inner.rotation.x = Math.PI / 2;
            jackGroup.add(inner);
            // Mounting flange ring
            var flangeGeo = new THREE.TorusGeometry(6, 1.5, 8, 24);
            var flange = new THREE.Mesh(flangeGeo, materials.audio);
            flange.rotation.x = Math.PI / 2;
            flange.position.z = -4;
            jackGroup.add(flange);
            jackGroup.position.set(-62 + i * 25, 0, 0);
            group.add(jackGroup);
        }
        // Label bar
        var labelGeo = new THREE.BoxGeometry(150, 2, 8);
        var labelMat = materials.enclosure.clone();
        labelMat.color.setHex(0x1a1a28);
        var label = new THREE.Mesh(labelGeo, labelMat);
        label.position.set(0, -10, -6);
        group.add(label);
        group.position.set(30, 15, -110);
        group.rotation.x = Math.PI * 0.05;
        return registerComponent('Audio Jacks (6x)', group, {
            group: 'I/O Panel',
            dims: '16mm dia x 8mm each',
            desc: '6 stereo 3.5mm audio jacks with OPA2134 op-amp buffers. Tracks 1-6 independent outputs at line level.',
            material: 'PETG/PLA, 0.2mm, 40% infill',
            color: '#c0c0d0'
        });
    }

    // --- MIDI DIN Connectors (3x 5-pin, from midi_din_bezel.scad) ---
    function buildMidiPorts() {
        var group = new THREE.Group();
        var labels = ['IN', 'OUT', 'THRU'];
        for (var i = 0; i < 3; i++) {
            var portGroup = new THREE.Group();
            // Hexagonal body (per SCAD: body_depth=14)
            var hexGeo = new THREE.CylinderGeometry(14, 14, 14, 6);
            var hex = new THREE.Mesh(hexGeo, materials.midi);
            hex.rotation.x = Math.PI / 2;
            portGroup.add(hex);
            // Pin holes (5-pin DIN arc)
            for (var p = 0; p < 5; p++) {
                var angle = (Math.PI / 2) + p * (Math.PI * 2 / 5);
                var pr = 5;
                var pinGeo = new THREE.CylinderGeometry(0.8, 0.8, 15, 8);
                var pinMat = materials.enclosure.clone();
                pinMat.color.setHex(0x050510);
                var pin = new THREE.Mesh(pinGeo, pinMat);
                pin.rotation.x = Math.PI / 2;
                pin.position.set(Math.cos(angle) * pr, Math.sin(angle) * pr, 0);
                portGroup.add(pin);
            }
            portGroup.position.set((i - 1) * 45, 0, 0);
            group.add(portGroup);
        }
        group.position.set(-70, 15, -110);
        group.rotation.x = Math.PI * 0.05;
        return registerComponent('MIDI Ports (In/Out/Thru)', group, {
            group: 'I/O Panel',
            dims: '34 x 24 mm each',
            desc: '5-pin DIN MIDI connectors with 6N138 optocoupler isolation. Full In/Out/Thru for hardware MIDI chains.',
            material: 'PETG, 0.2mm, 40% infill',
            color: '#7b61ff'
        });
    }

    // --- Sync Jacks (2x 3.5mm, from sync_jack_bezel.scad) ---
    function buildSyncJacks() {
        var group = new THREE.Group();
        for (var i = 0; i < 2; i++) {
            var jGroup = new THREE.Group();
            // Body (outer_diameter=10, body_height=10 per SCAD)
            var bodyGeo = new THREE.CylinderGeometry(5, 5, 10, 20);
            var body = new THREE.Mesh(bodyGeo, materials.sync);
            body.rotation.x = Math.PI / 2;
            jGroup.add(body);
            // Hex nut (flange_diameter=14, $fn=6 per SCAD)
            var nutGeo = new THREE.CylinderGeometry(7, 7, 3, 6);
            var nut = new THREE.Mesh(nutGeo, materials.sync);
            nut.rotation.x = Math.PI / 2;
            nut.position.z = -6;
            jGroup.add(nut);
            jGroup.position.set((i - 0.5) * 30, 0, 0);
            group.add(jGroup);
        }
        group.position.set(-130, 10, -110);
        group.rotation.x = Math.PI * 0.05;
        return registerComponent('Sync Jacks (In/Out)', group, {
            group: 'I/O Panel',
            dims: '14mm dia x 10mm each',
            desc: 'Pocket Operator-compatible 3.5mm sync jacks with hex nut grip. Sync In/Out for clock synchronization.',
            material: 'PLA, 0.2mm, 30% infill',
            color: '#d0d0d0'
        });
    }

    // --- Power Jack (2.1mm DC, from power_jack_bezel.scad) ---
    function buildPowerJack() {
        var group = new THREE.Group();
        // Body (outer_diameter=12, body_height=10 per SCAD)
        var bodyGeo = new THREE.CylinderGeometry(6, 6, 10, 20);
        var body = new THREE.Mesh(bodyGeo, materials.power);
        body.rotation.x = Math.PI / 2;
        group.add(body);
        // Hex flange
        var flangeGeo = new THREE.CylinderGeometry(8, 8, 3, 6);
        var flange = new THREE.Mesh(flangeGeo, materials.power);
        flange.rotation.x = Math.PI / 2;
        flange.position.z = -6;
        group.add(flange);
        // LED indicator ring
        var ringGeo = new THREE.TorusGeometry(9, 1, 8, 20);
        var ring = new THREE.Mesh(ringGeo, materials.led);
        ring.rotation.x = Math.PI / 2;
        ring.position.z = -8;
        group.add(ring);
        group.position.set(130, 10, -110);
        group.rotation.x = Math.PI * 0.05;
        return registerComponent('Power Jack (12V DC)', group, {
            group: 'I/O Panel',
            dims: '16mm dia x 10mm',
            desc: '2.1mm DC barrel jack with LED power indicator ring. 12V input feeds dual buck converters (5V/3A + 3.3V/2A).',
            material: 'PLA, 0.2mm, 30% infill',
            color: '#ffaa00'
        });
    }

    // --- USB-C (from usb_c_bezel.scad) ---
    function buildUSBC() {
        var group = new THREE.Group();
        // Bezel body (outer_width=14, outer_height=10, body_depth=8 per SCAD)
        var bezelGeo = new THREE.BoxGeometry(14, 10, 8);
        var bezel = new THREE.Mesh(bezelGeo, materials.usb);
        group.add(bezel);
        // USB-C slot (rounded rectangle)
        var slotGeo = new THREE.BoxGeometry(10, 5.5, 9);
        var slotMat = materials.enclosure.clone();
        slotMat.color.setHex(0x080810);
        var slot = new THREE.Mesh(slotGeo, slotMat);
        group.add(slot);
        // Mounting wings
        var wingGeo = new THREE.BoxGeometry(4, 16, 8);
        var wingMat = materials.usb.clone();
        wingMat.color.setHex(0xbbbbcc);
        var wingL = new THREE.Mesh(wingGeo, wingMat);
        wingL.position.set(-9, 0, 0);
        group.add(wingL);
        var wingR = new THREE.Mesh(wingGeo, wingMat);
        wingR.position.set(9, 0, 0);
        group.add(wingR);
        group.position.set(150, 20, 50);
        group.rotation.y = Math.PI / 2;
        return registerComponent('USB-C Port', group, {
            group: 'I/O Panel',
            dims: '14 x 10 x 8 mm',
            desc: 'USB-C panel mount for keyboard controller connection. Side-mounted with snap-fit wings.',
            material: 'PLA, 0.15mm, 40% infill + supports',
            color: '#e0e0e0'
        });
    }

    // --- OLED Display (0.96" SSD1306, from oled_mount.scad) ---
    function buildOLED() {
        var group = new THREE.Group();
        // Bezel frame (bezel_width=30, bezel_height=30, bezel_depth=3 per SCAD)
        var bezelGeo = new THREE.BoxGeometry(30, 30, 3);
        var bezel = new THREE.Mesh(bezelGeo, materials.display);
        group.add(bezel);
        // Screen window (screen_width=24, screen_height=12 per SCAD)
        var screenGeo = new THREE.BoxGeometry(24, 12, 1);
        var screen = new THREE.Mesh(screenGeo, materials.displayScreen);
        screen.position.z = 2;
        group.add(screen);
        // Standoff posts (hex, per SCAD standoff_height=8)
        var standGeo = new THREE.CylinderGeometry(3, 3, 8, 6);
        var standMat = materials.enclosure.clone();
        standMat.color.setHex(0x2a2a3e);
        [[-12, -12], [-12, 12], [12, -12], [12, 12]].forEach(function(pos) {
            var s = new THREE.Mesh(standGeo, standMat);
            s.rotation.x = Math.PI / 2;
            s.position.set(pos[0], pos[1], -5.5);
            group.add(s);
        });
        group.position.set(80, 40, 110);
        group.rotation.x = -Math.PI * 0.15;
        return registerComponent('OLED Display', group, {
            group: 'Controls',
            dims: '30 x 30 mm (0.96" screen)',
            desc: 'SSD1306 128x64 OLED display with I2C interface. Shows track info, waveforms, BPM, and menu navigation.',
            material: 'PETG, 0.2mm, 30% infill',
            color: '#001122'
        });
    }

    // --- Rotary Encoder Knobs (4x, from knob.scad) ---
    function buildKnobs() {
        var group = new THREE.Group();
        for (var i = 0; i < 4; i++) {
            var kGroup = new THREE.Group();
            // Knob body (knob_diameter=40, knob_height=25 per SCAD, scaled down for visual)
            var knobGeo = new THREE.CylinderGeometry(12, 8, 18, 32);
            var knob = new THREE.Mesh(knobGeo, materials.knob);
            kGroup.add(knob);
            // Top dome
            var domeGeo = new THREE.SphereGeometry(11, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
            var dome = new THREE.Mesh(domeGeo, materials.knob);
            dome.position.y = 9;
            kGroup.add(dome);
            // Pointer line
            var ptrGeo = new THREE.BoxGeometry(1.5, 1, 10);
            var ptrMat = materials.enclosure.clone();
            ptrMat.color.setHex(0x00d4ff);
            ptrMat.emissive = new THREE.Color(0x004466);
            ptrMat.emissiveIntensity = 0.5;
            var ptr = new THREE.Mesh(ptrGeo, ptrMat);
            ptr.position.set(0, 10, 5);
            kGroup.add(ptr);
            // Grip ridges
            for (var r = 0; r < 24; r++) {
                var a = (r / 24) * Math.PI * 2;
                var ridgeGeo = new THREE.BoxGeometry(1.5, 14, 1.5);
                var ridge = new THREE.Mesh(ridgeGeo, materials.knob);
                ridge.position.set(Math.cos(a) * 11, 2, Math.sin(a) * 11);
                ridge.rotation.y = -a;
                kGroup.add(ridge);
            }
            // Indicator ring base
            var ringGeo = new THREE.TorusGeometry(14, 0.8, 8, 32);
            var ring = new THREE.Mesh(ringGeo, materials.knob);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = -8;
            kGroup.add(ring);

            kGroup.rotation.set(i * 0.3, 0, 0);
            kGroup.position.set((i - 1.5) * 40, 0, 0);
            group.add(kGroup);
        }
        group.position.set(-50, 40, 110);
        return registerComponent('Encoder Knobs (4x)', group, {
            group: 'Controls',
            dims: '40mm dia x 25mm each',
            desc: 'Rotary encoder knobs with 24-ridge grip and position pointer. Control volume, filter, pan, and send per track.',
            material: 'PETG, 0.15mm, 50% infill + supports',
            color: '#2a2a3a'
        });
    }

    // --- LED Indicators (3x, from led_bezel.scad) ---
    function buildLEDs() {
        var group = new THREE.Group();
        var ledMats = [materials.led, materials.ledBlue, materials.ledRed];
        var ledNames = ['PWR', 'PLAY', 'REC'];
        for (var i = 0; i < 3; i++) {
            var lGroup = new THREE.Group();
            // Flanged bezel (flange_diameter=8, total_height=5 per SCAD)
            var flangeGeo = new THREE.CylinderGeometry(4, 4, 2, 16);
            var flange = new THREE.Mesh(flangeGeo, materials.button);
            lGroup.add(flange);
            // LED dome (3mm LED)
            var domeGeo = new THREE.SphereGeometry(2.5, 16, 16);
            var dome = new THREE.Mesh(domeGeo, ledMats[i]);
            dome.position.y = 2.5;
            lGroup.add(dome);
            // Glow sprite
            var glowGeo = new THREE.SphereGeometry(4, 16, 16);
            var glowMat = ledMats[i].clone();
            glowMat.transparent = true;
            glowMat.opacity = 0.15;
            var glow = new THREE.Mesh(glowGeo, glowMat);
            glow.position.y = 2.5;
            lGroup.add(glow);

            lGroup.position.set(i * 12, 0, 0);
            group.add(lGroup);
        }
        // Mounting strip plate
        var stripGeo = new THREE.BoxGeometry(40, 2, 10);
        var strip = new THREE.Mesh(stripGeo, materials.button);
        strip.position.set(12, -2, 0);
        group.add(strip);
        group.position.set(30, 40, 110);
        return registerComponent('LED Indicators', group, {
            group: 'Controls',
            dims: '3mm LEDs, 10mm spacing',
            desc: 'Triple indicator strip: Power (green), Play (cyan), Record (red). Flanged panel-mount bezels with soft glow.',
            material: 'PLA, 0.1mm, 30% infill',
            color: '#00ff88'
        });
    }

    // --- Buttons (4x tactile, from button_surround.scad) ---
    function buildButtons() {
        var group = new THREE.Group();
        for (var i = 0; i < 4; i++) {
            var bGroup = new THREE.Group();
            // Surround (outer_diameter=12, height=8 per SCAD)
            var outerGeo = new THREE.CylinderGeometry(6, 7, 8, 20);
            var outer = new THREE.Mesh(outerGeo, materials.button);
            bGroup.add(outer);
            // Button top
            var topGeo = new THREE.CylinderGeometry(3.5, 3.5, 2, 16);
            var topMat = materials.enclosure.clone();
            topMat.color.setHex(0x5a5a6a);
            var top = new THREE.Mesh(topGeo, topMat);
            top.position.y = 5;
            bGroup.add(top);
            // Base flange
            var fGeo = new THREE.CylinderGeometry(8, 8, 2, 20);
            var f = new THREE.Mesh(fGeo, materials.button);
            f.position.y = -5;
            bGroup.add(f);
            bGroup.position.set((i - 1.5) * 20, 0, 0);
            group.add(bGroup);
        }
        group.position.set(-50, 55, 110);
        return registerComponent('Function Buttons (4x)', group, {
            group: 'Controls',
            dims: '16mm base, 8mm tall each',
            desc: 'Tactile function buttons with illuminated surround option. Scene select, mode, play/stop, and record.',
            material: 'PETG, 0.2mm, 40% infill',
            color: '#4a4a5a'
        });
    }

    // --- Cable Clips (from cable_clip.scad) ---
    function buildCableClips() {
        var group = new THREE.Group();
        for (var i = 0; i < 3; i++) {
            var cGroup = new THREE.Group();
            // C-clip body (clip_length=20, clip_height=12 per SCAD)
            var clipGeo = new THREE.BoxGeometry(20, 3, 12);
            var clip = new THREE.Mesh(clipGeo, materials.cable);
            cGroup.add(clip);
            // Channel groove
            var chanGeo = new THREE.CylinderGeometry(3, 3, 22, 12);
            var chanMat = materials.enclosure.clone();
            chanMat.color.setHex(0x222230);
            var chan = new THREE.Mesh(chanGeo, chanMat);
            chan.rotation.z = Math.PI / 2;
            chan.position.y = 2;
            cGroup.add(chan);
            cGroup.position.set(i * 50, 0, 0);
            group.add(cGroup);
        }
        group.position.set(-50, 5, 50);
        return registerComponent('Cable Clips (3x)', group, {
            group: 'Enclosure',
            dims: '20 x 12 x 3 mm each',
            desc: 'Internal cable management C-clips with snap-in mounting. Routes ribbon cables and power wiring cleanly.',
            material: 'PLA, 0.2mm, 30% infill (flexible)',
            color: '#333340'
        });
    }

    // --- Top Frame / Cover ---
    function buildTopFrame() {
        var group = new THREE.Group();
        // Frame ring (open center)
        var frameGeo = new THREE.BoxGeometry(300, 8, 220);
        var frame = new THREE.Mesh(frameGeo, materials.enclosure.clone());
        frame.material.color.setHex(0x222236);
        frame.material.transparent = true;
        frame.material.opacity = 0.85;
        group.add(frame);
        // Cutout (hollow center)
        var cutGeo = new THREE.BoxGeometry(270, 10, 190);
        var cutMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0f, roughness: 0.5, metalness: 0.3 });
        var cut = new THREE.Mesh(cutGeo, cutMat);
        group.add(cut);
        // Front panel opening for controls
        var fpGeo = new THREE.BoxGeometry(250, 10, 30);
        var fp = new THREE.Mesh(fpGeo, cutMat);
        fp.position.z = 95;
        group.add(fp);
        group.position.set(0, 55, 0);
        return registerComponent('Top Frame', group, {
            group: 'Enclosure',
            dims: '300 x 220 x 8 mm',
            desc: 'Upper enclosure frame with openings for keyboard, display, controls, and rear I/O panel.',
            material: 'PETG, 0.2mm, 20% infill',
            color: '#222236'
        });
    }

    // ============================================================
    // BUILD ALL COMPONENTS
    // ============================================================
    var basePlate = buildBasePlate();
    var keyPlate = buildKeyPlate();
    var keycaps = buildKeycaps();
    var bela = buildBela();
    var gem = buildGem();
    var audioJacks = buildAudioJacks();
    var midiPorts = buildMidiPorts();
    var syncJacks = buildSyncJacks();
    var powerJack = buildPowerJack();
    var usbC = buildUSBC();
    var oled = buildOLED();
    var knobs = buildKnobs();
    var leds = buildLEDs();
    var buttons = buildButtons();
    var cableClips = buildCableClips();
    var topFrame = buildTopFrame();

    // ============================================================
    // EXPLODE OFFSETS (spread components outward)
    // ============================================================
    basePlate.userData.explodedOffset.set(0, -60, 0);
    keyPlate.userData.explodedOffset.set(0, 30, 20);
    keycaps.userData.explodedOffset.set(0, 70, 20);
    bela.userData.explodedOffset.set(-60, -15, 30);
    gem.userData.explodedOffset.set(60, -15, 30);
    audioJacks.userData.explodedOffset.set(40, 30, -60);
    midiPorts.userData.explodedOffset.set(-60, 30, -60);
    syncJacks.userData.explodedOffset.set(-120, 20, -50);
    powerJack.userData.explodedOffset.set(130, 20, -50);
    usbC.userData.explodedOffset.set(80, 30, 50);
    oled.userData.explodedOffset.set(70, 50, 60);
    knobs.userData.explodedOffset.set(-50, 60, 60);
    leds.userData.explodedOffset.set(30, 70, 60);
    buttons.userData.explodedOffset.set(-50, 80, 60);
    cableClips.userData.explodedOffset.set(-30, -30, 40);
    topFrame.userData.explodedOffset.set(0, 100, 0);

    // ============================================================
    // LEGEND
    // ============================================================
    var legendEl = document.getElementById('hw3dLegend');
    var groupColors = {
        'Enclosure': '#1a1a2e',
        'Keyboard': '#2a2a3a',
        'Electronics': '#0a6628',
        'I/O Panel': '#c0c0d0',
        'Controls': '#00d4ff'
    };
    Object.keys(groupColors).forEach(function(gName) {
        var item = document.createElement('div');
        item.className = 'legend-item';
        item.innerHTML = '<div class="legend-swatch" style="background:' + groupColors[gName] + '"></div>' + gName;
        item.addEventListener('click', function() {
            var meshes = componentGroups[gName];
            if (meshes) {
                meshes.forEach(function(m) { m.visible = !m.visible; });
            }
        });
        legendEl.appendChild(item);
    });

    // ============================================================
    // STATE
    // ============================================================
    var exploded = true;
    var spreadFactor = 0.6;
    var autoRotate = false;
    var targetSpread = 0.6;
    var currentSpread = 0.6;
    var selectedMesh = null;
    var mouse = new THREE.Vector2();
    var raycaster = new THREE.Raycaster();

    // ============================================================
    // CAMERA CONTROLS (simple orbit)
    // ============================================================
    var isDragging = false;
    var prevMouse = { x: 0, y: 0 };
    var camTheta = 0.6;
    var camPhi = 0.5;
    var camDist = 420;
    var camTarget = new THREE.Vector3(0, 25, 0);

    function updateCamera() {
        camera.position.x = camTarget.x + camDist * Math.sin(camTheta) * Math.cos(camPhi);
        camera.position.y = camTarget.y + camDist * Math.sin(camPhi);
        camera.position.z = camTarget.z + camDist * Math.cos(camTheta) * Math.cos(camPhi);
        camera.lookAt(camTarget);
    }
    updateCamera();

    renderer.domElement.addEventListener('mousedown', function(e) {
        if (e.button === 0) { isDragging = true; prevMouse.x = e.clientX; prevMouse.y = e.clientY; }
    });
    renderer.domElement.addEventListener('mousemove', function(e) {
        if (isDragging) {
            var dx = e.clientX - prevMouse.x;
            var dy = e.clientY - prevMouse.y;
            camTheta -= dx * 0.005;
            camPhi = Math.max(-0.2, Math.min(1.4, camPhi + dy * 0.005));
            prevMouse.x = e.clientX;
            prevMouse.y = e.clientY;
            updateCamera();
        }
        // Track mouse for raycaster
        var rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    });
    renderer.domElement.addEventListener('mouseup', function() { isDragging = false; });
    renderer.domElement.addEventListener('mouseleave', function() { isDragging = false; });
    renderer.domElement.addEventListener('wheel', function(e) {
        e.preventDefault();
        camDist = Math.max(150, Math.min(800, camDist + e.deltaY * 0.5));
        updateCamera();
    }, { passive: false });

    // Touch support
    var touchStart = { x: 0, y: 0 };
    var touchDist = 0;
    renderer.domElement.addEventListener('touchstart', function(e) {
        if (e.touches.length === 1) {
            isDragging = true;
            touchStart.x = e.touches[0].clientX;
            touchStart.y = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
            var dx = e.touches[0].clientX - e.touches[1].clientX;
            var dy = e.touches[0].clientY - e.touches[1].clientY;
            touchDist = Math.sqrt(dx * dx + dy * dy);
        }
    }, { passive: true });
    renderer.domElement.addEventListener('touchmove', function(e) {
        e.preventDefault();
        if (e.touches.length === 1 && isDragging) {
            var dx = e.touches[0].clientX - touchStart.x;
            var dy = e.touches[0].clientY - touchStart.y;
            camTheta -= dx * 0.008;
            camPhi = Math.max(-0.2, Math.min(1.4, camPhi + dy * 0.008));
            touchStart.x = e.touches[0].clientX;
            touchStart.y = e.touches[0].clientY;
            updateCamera();
        } else if (e.touches.length === 2) {
            var dx2 = e.touches[0].clientX - e.touches[1].clientX;
            var dy2 = e.touches[0].clientY - e.touches[1].clientY;
            var dist = Math.sqrt(dx2 * dx2 + dy2 * dy2);
            camDist = Math.max(150, Math.min(800, camDist - (dist - touchDist) * 1.5));
            touchDist = dist;
            updateCamera();
        }
    }, { passive: false });
    renderer.domElement.addEventListener('touchend', function() { isDragging = false; });

    // ============================================================
    // CLICK / INFO PANEL
    // ============================================================
    var infoPanel = document.getElementById('hw3dInfo');
    var infoTitle = document.getElementById('hw3dInfoTitle');
    var infoDims = document.getElementById('hw3dInfoDims');
    var infoDesc = document.getElementById('hw3dInfoDesc');
    var infoMat = document.getElementById('hw3dInfoMat');

    renderer.domElement.addEventListener('click', function(e) {
        if (Math.abs(e.clientX - (prevMouse._clickX || 0)) > 5) return; // was a drag
        raycaster.setFromCamera(mouse, camera);
        var intersects = raycaster.intersectObjects(components, true);
        if (intersects.length > 0) {
            var obj = intersects[0].object;
            // Walk up to find registered component
            while (obj && !obj.userData.info) { obj = obj.parent; }
            if (obj && obj.userData.info) {
                selectComponent(obj);
            }
        } else {
            deselectComponent();
        }
    });

    // Track click start for drag detection
    renderer.domElement.addEventListener('mousedown', function(e) {
        prevMouse._clickX = e.clientX;
    });

    function selectComponent(mesh) {
        deselectComponent();
        selectedMesh = mesh;
        var info = mesh.userData.info;
        infoTitle.textContent = mesh.userData.name;
        infoDims.textContent = info.dims;
        infoDesc.textContent = info.desc;
        infoMat.textContent = info.material;
        infoPanel.classList.add('visible');
        // Highlight
        mesh.traverse(function(child) {
            if (child.isMesh && child.material) {
                child._origEmissive = child.material.emissive ? child.material.emissive.getHex() : 0;
                child._origEmissiveI = child.material.emissiveIntensity || 0;
                if (child.material.emissive) {
                    child.material.emissive.setHex(0x00d4ff);
                    child.material.emissiveIntensity = 0.3;
                }
            }
        });
    }

    function deselectComponent() {
        if (selectedMesh) {
            selectedMesh.traverse(function(child) {
                if (child.isMesh && child.material && child._origEmissive !== undefined) {
                    child.material.emissive.setHex(child._origEmissive);
                    child.material.emissiveIntensity = child._origEmissiveI;
                }
            });
            selectedMesh = null;
        }
        infoPanel.classList.remove('visible');
    }

    // ============================================================
    // CONTROLS WIRING
    // ============================================================
    document.getElementById('hw3dExplodeBtn').addEventListener('click', function() {
        exploded = !exploded;
        targetSpread = exploded ? parseFloat(document.getElementById('hw3dSpread').value) / 100 : 0;
        this.classList.toggle('active', exploded);
        this.textContent = exploded ? 'Assemble' : 'Explode View';
    });

    document.getElementById('hw3dAutoBtn').addEventListener('click', function() {
        autoRotate = !autoRotate;
        this.classList.toggle('active', autoRotate);
    });

    document.getElementById('hw3dResetBtn').addEventListener('click', function() {
        camTheta = 0.6;
        camPhi = 0.5;
        camDist = 420;
        updateCamera();
        deselectComponent();
    });

    document.getElementById('hw3dSpread').addEventListener('input', function() {
        if (exploded) {
            targetSpread = parseFloat(this.value) / 100;
        }
    });

    // ============================================================
    // ANIMATION LOOP
    // ============================================================
    var clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);
        var dt = clock.getDelta();

        // Smooth spread interpolation
        currentSpread += (targetSpread - currentSpread) * Math.min(1, dt * 4);

        // Update component positions
        components.forEach(function(mesh) {
            var ud = mesh.userData;
            var tx = ud.assembledPos.x + ud.explodedOffset.x * currentSpread;
            var ty = ud.assembledPos.y + ud.explodedOffset.y * currentSpread;
            var tz = ud.assembledPos.z + ud.explodedOffset.z * currentSpread;
            mesh.position.x += (tx - mesh.position.x) * Math.min(1, dt * 5);
            mesh.position.y += (ty - mesh.position.y) * Math.min(1, dt * 5);
            mesh.position.z += (tz - mesh.position.z) * Math.min(1, dt * 5);
        });

        // Auto-rotate
        if (autoRotate && !isDragging) {
            camTheta += dt * 0.3;
            updateCamera();
        }

        renderer.render(scene, camera);
    }
    animate();

    // ============================================================
    // RESIZE HANDLER
    // ============================================================
    window.addEventListener('resize', function() {
        var w = container.clientWidth;
        var h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    });

    // ============================================================
    // INTERSECTION OBSERVER - only render when visible
    // ============================================================
    var isVisible = false;
    var visObserver = new IntersectionObserver(function(entries) {
        isVisible = entries[0].isIntersecting;
    }, { threshold: 0.1 });
    visObserver.observe(container);

    // Override animate to check visibility
    var _origAnimate = animate;
    animate = function visibleAnimate() {
        requestAnimationFrame(visibleAnimate);
        if (!isVisible) return;
        var dt = clock.getDelta();
        currentSpread += (targetSpread - currentSpread) * Math.min(1, dt * 4);
        components.forEach(function(mesh) {
            var ud = mesh.userData;
            var tx = ud.assembledPos.x + ud.explodedOffset.x * currentSpread;
            var ty = ud.assembledPos.y + ud.explodedOffset.y * currentSpread;
            var tz = ud.assembledPos.z + ud.explodedOffset.z * currentSpread;
            mesh.position.x += (tx - mesh.position.x) * Math.min(1, dt * 5);
            mesh.position.y += (ty - mesh.position.y) * Math.min(1, dt * 5);
            mesh.position.z += (tz - mesh.position.z) * Math.min(1, dt * 5);
        });
        if (autoRotate && !isDragging) {
            camTheta += dt * 0.3;
            updateCamera();
        }
        renderer.render(scene, camera);
    };

})();
