## Project File Structure

```
openscad_parts/
├── enclosure/
│   ├── base_plate.scad
│   ├── top_frame.scad
│   └── mounting_holes.scad
├── keyboard/
│   ├── key_plate.scad
│   └── switch_holder.scad
├── panels/
│   ├── audio_jack_bezel.scad
│   ├── midi_din_bezel.scad
│   ├── sync_jack_bezel.scad
│   ├── power_jack_bezel.scad
│   ├── usb_c_bezel.scad
│   └── oled_mount.scad
├── components/
│   ├── led_bezel.scad
│   ├── button_surround.scad
│   ├── knob.scad
│   └── cable_clip.scad
└── assembly.scad
```
## BEGIN_SCAD_FILES:

```scad
// ============================================================
// BASE PLATE - Main enclosure bottom
// Fits: 280mm x 200mm board area
// ============================================================

// User parameters
base_length = 300;  // mm
base_width = 220;   // mm  
base_depth = 15;    // mm (thickness)
corner_radius = 8;  // mm

// Mounting hole positions (for Bela + Gem)
board_hole_spacing_x = 260;
board_hole_spacing_y = 180;
hole_diameter = 3.2;  // M3 clearance
hole_inset = 15;      // from edge

// Panel cutout areas
panel_area_length = 200;
panel_area_width = 80;

// Resolution
$fn = 64;

// Main base module
module base_plate() {
    difference() {
        // Main body with rounded corners
        hull() {
            for (x = [corner_radius, base_length - corner_radius]) {
                for (y = [corner_radius, base_width - corner_radius]) {
                    translate([x, y, 0]) {
                        cylinder(r = corner_radius, h = base_depth);
                    }
                }
            }
        }
        
        // Front panel cutout area (lower portion)
        translate([base_length/2 - panel_area_length/2, 
                   base_width/2 - panel_area_width/2, 
                   base_depth - 5]) {
            cube([panel_area_length, panel_area_width, 6]);
        }
        
        // Rear panel cutout area
        translate([base_length/2 - panel_area_length/2, 
                   base_width - 60, 
                   base_depth - 5]) {
            cube([panel_area_length, 45, 6]);
        }
        
        // Board mounting holes
        translate([hole_inset, hole_inset, 0]) {
            cylinder(d = hole_diameter, h = base_depth + 1);
        }
        translate([base_length - hole_inset, hole_inset, 0]) {
            cylinder(d = hole_diameter, h = base_depth + 1);
        }
        translate([hole_inset, base_width - hole_inset, 0]) {
            cylinder(d = hole_diameter, h = base_depth + 1);
        }
        translate([base_length - hole_inset, base_width - hole_inset, 0]) {
            cylinder(d = hole_diameter, h = base_depth + 1);
        }
    }
}

// Standoff pillars for board mounting
module standoff_pillar(height = 10, outer_d = 6, inner_d = 3.2) {
    difference() {
        cylinder(d = outer_d, h = height);
        cylinder(d = inner_d, h = height + 1);
    }
}

// Ventilation slots
module ventilation_slots(x, y, w, h, slot_width = 3, slot_spacing = 6) {
    count = floor(w / slot_spacing);
    for (i = [0:count-1]) {
        translate([x + i * slot_spacing, y, 0]) {
            cube([slot_width, h, base_depth - 2]);
        }
    }
}

// Complete assembly
module complete_base() {
    base_plate();
    
    // Mounting standoffs at corners
    translate([hole_inset, hole_inset, base_depth]) {
        standoff_pillar(10);
    }
    translate([base_length - hole_inset, hole_inset, base_depth]) {
        standoff_pillar(10);
    }
    translate([hole_inset, base_width - hole_inset, base_depth]) {
        standoff_pillar(10);
    }
    translate([base_length - hole_inset, base_width - hole_inset, base_depth]) {
        standoff_pillar(10);
    }
    
    // Ventilation on sides
    ventilation_slots(5, base_width/2 - 30, 40, 60);
    ventilation_slots(base_length - 45, base_width/2 - 30, 40, 60);
}

// Render the base
complete_base();
```

```scad
// ============================================================
// KEY PLATE - Cherry MX Switch Mounting Plate
// Fits standard 60% keyboard layout
// ============================================================

// Parameters
switch_spacing = 19.05;  // Standard MX spacing
switch_cutout = 14;      // Square hole for switch
plate_thickness = 4;     // mm (aluminum recommended)

// Layout configuration (60% keyboard + extra keys)
rows = 5;
cols = 15;

// Key positions (simplified - adjust for real layout)
key_map = [
    ["ESC", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="],
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "Enter"],
    ["Z", "X", "C", "V", "B", "N", "M", ",", ".", "/"],
    ["Space", "Left", "Down", "Right"]
];

// Standard key widths
key_widths = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [2.25, 1, 1, 1]
];

// Plate dimensions
plate_length = cols * switch_spacing + 20;
plate_width = rows * switch_spacing + 20;

$fn = 32;

// Cherry MX switch housing dimensions
module mx_switch_housing() {
    // Main square cutout
    translate([0, 0, -1]) {
        cube([switch_cutout, switch_cutout, plate_thickness + 2]);
    }
    
    // Corner clips (for switch retention)
    clip_size = 2;
    clip_offset = switch_cutout/2 + 1;
    
    for (x = [-1, 1]) {
        for (y = [-1, 1]) {
            translate([x * clip_offset, y * clip_offset, plate_thickness/2]) {
                cube([clip_size, clip_size, 2], center = true);
            }
        }
    }
}

// Keyhole for switch with optional stabilizer cutouts
module keyhole(width = 1, extra = "") {
    w = width * switch_spacing - 2;
    
    union() {
        // Main switch hole
        translate([0, 0, -1]) {
            cube([switch_cutout, switch_cutout, plate_thickness + 2]);
        }
        
        // Stabilizer cutouts for 2u+ keys
        if (width >= 2) {
            stab_width = 4;
            stab_length = 7;
            
            // Left stabilizer
            translate([-w/2 + stab_length/2 + 1, 0, -1]) {
                cube([stab_width, switch_cutout, plate_thickness + 2]);
            }
            
            // Right stabilizer  
            translate([w/2 - stab_length/2 - 1, 0, -1]) {
                cube([stab_width, switch_cutout, plate_thickness + 2]);
            }
        }
    }
}

// Generate key plate with all cutouts
module key_plate() {
    difference() {
        // Main plate
        translate([-10, -10, 0]) {
            cube([plate_length, plate_width, plate_thickness]);
        }
        
        // Add all keyholes
        for (row = [0:rows-1]) {
            x_offset = 0;
            for (col = [0:len(key_widths[row])-1]) {
                x = x_offset + col * switch_spacing;
                y = row * switch_spacing;
                
                w = key_widths[row][col];
                keyhole(w);
                
                x_offset = x_offset + w * switch_spacing;
            }
        }
    }
    
    // Add mounting tabs at corners
    tab_size = 15;
    tab_thickness = plate_thickness + 3;
    
    translate([-5, -5, 0]) {
        cube([tab_size, tab_thickness, tab_thickness]);
    }
    translate([plate_length - 10, -5, 0]) {
        cube([tab_size, tab_thickness, tab_thickness]);
    }
    translate([-5, plate_width - 10, 0]) {
        cube([tab_size, tab_thickness, tab_thickness]);
    }
    translate([plate_length - 10, plate_width - 10, 0]) {
        cube([tab_size, tab_thickness, tab_thickness]);
    }
}

// USB-C cutout for keyboard controller
module usb_cutout() {
    translate([plate_length - 30, -10, plate_thickness/2]) {
        cube([15, 12, 8]);
    }
}

// Generate plate with controller area cutout
module key_plate_with_controller() {
    difference() {
        key_plate();
        usb_cutout();
    }
}

// Render
key_plate_with_controller();
```

```scad
// ============================================================
// PANEL BEZELS - 3.5mm Audio Jack
// ============================================================

// Parameters
outer_diameter = 16;      // Outer rim
inner_diameter = 8;      // Cable hole
flange_diameter = 12;    // Mounting flange
total_height = 8;        // Bezel height
thickness = 2;            // Wall thickness
mount_hole_dia = 3.2;     // M3 clearance
panel_thickness = 3;      // Panel this mounts to

$fn = 64;

// Main bezel body
module audio_jack_bezel(od = outer_diameter, 
                         id = inner_diameter,
                         h = total_height,
                         t = thickness) {
    
    difference() {
        // Outer cylinder
        cylinder(d = od, h = h);
        
        // Inner through hole
        cylinder(d = id, h = h + 2);
        
        // Panel groove (for countersunk panel mount)
        translate([0, 0, h - 2]) {
            cylinder(d = flange_diameter + 0.2, h = 3);
        }
    }
    
    // Mounting wings
    translate([-od/2 - 2, -od/2, 0]) {
        cube([4, od, h]);
    }
    translate([od/2 - 2, -od/2, 0]) {
        cube([4, od, h]);
    }
    
    // Mounting holes in wings
    translate([-od/2 + 1, -od/2 - 2, h/2]) {
        rotate([-90, 0, 0]) {
            cylinder(d = mount_hole_dia, h = od + 6);
        }
    }
    translate([od/2 - 1, -od/2 - 2, h/2]) {
        rotate([-90, 0, 0]) {
            cylinder(d = mount_hole_dia, h = od + 6);
        }
    }
}

// Chamfered inner edge
module audio_jack_bezel_chamfered() {
    difference() {
        audio_jack_bezel();
        
        // Inner chamfer
        translate([0, 0, -1]) {
            cylinder(d1 = inner_diameter + 3, d2 = inner_diameter, h = 4);
        }
    }
}

// Flanged version for thick panels
module audio_jack_bezel_flanged() {
    difference() {
        union() {
            // Flange
            cylinder(d = flange_diameter + 4, h = 2);
            
            // Body
            translate([0, 0, 2]) {
                cylinder(d = outer_diameter, h = total_height - 2);
            }
        }
        
        // Through hole
        cylinder(d = inner_diameter, h = total_height + 2);
        
        // Panel groove
        translate([0, 0, total_height - 3]) {
            cylinder(d = flange_diameter + 0.5, h = 4);
        }
    }
}

// Ring connector (for cable strain relief)
module cable_ring(inner_d = 6, outer_d = 10, h = 4) {
    difference() {
        cylinder(d = outer_d, h = h);
        cylinder(d = inner_d, h = h + 2);
    }
}

// Complete assembly with mounting
module complete_audio_jack() {
    audio_jack_bezel_chamfered();
    
    // Optional: cable grip ring
    translate([0, 0, -4]) {
        cable_ring();
    }
}

// Multi-jack panel for stereo pair
module stereo_pair_panel(spacing = 25) {
    translate([-spacing/2, 0, 0]) {
        complete_audio_jack();
    }
    translate([spacing/2, 0, 0]) {
        complete_audio_jack();
    }
    
    // Connecting brace
    translate([-spacing/2 - 5, -outer_diameter/2 - 2, 0]) {
        cube([spacing + 10, 4, total_height]);
    }
    translate([-spacing/2 - 5, outer_diameter/2 - 2, 0]) {
        cube([spacing + 10, 4, total_height]);
    }
}

// Six jack panel (for 6 audio connections)
module six_jack_panel() {
    for (i = [0:5]) {
        translate([i * spacing, 0, 0]) {
            complete_audio_jack();
        }
    }
    
    // Label area
    translate([spacing * 2.5, -15, 0]) {
        cube([spacing, 8, 1]);
    }
}

// Render single jack
complete_audio_jack();
```

```scad
// ============================================================
// PANEL BEZELS - 5-Pin DIN MIDI Connector
// ============================================================

// Parameters
din_pitch = 12.7;         // Standard DIN pin spacing
flange_width = 34;       // Overall flange width
flange_height = 24;      // Overall flange height
body_depth = 14;         // Body protrusion
mount_hole_dia = 3.2;    // M3 clearance
pin_diameter = 1.6;      // Pin hole diameter
panel_thickness = 3;     // Panel thickness

$fn = 48;

// DIN pin positions (arc arrangement)
function din_pin_pos(index) = 
    let(angle = 90 + index * 60)
    let(r = din_pitch / sqrt(3))
    [r * cos(angle), r * sin(angle)];

// Main DIN connector bezel
module midi_din_bezel() {
    difference() {
        // Main body (hexagonal shape typical of DIN)
        hull() {
            for (a = [0:5]) {
                translate([
                    cos(a * 60) * (flange_width/2 - 3),
                    sin(a * 60) * (flange_height/2 - 3),
                    0
                ]) {
                    cylinder(d = 6, h = body_depth + 2);
                }
            }
        }
        
        // Rear opening (cable entry)
        hull() {
            for (a = [0:5]) {
                translate([
                    cos(a * 60) * (flange_width/2 - 5),
                    sin(a * 60) * (flange_height/2 - 5),
                    -1
                ]) {
                    cylinder(d = 5, h = 3);
                }
            }
        }
        
        // Pin holes (5-pin DIN arrangement)
        for (i = [0:4]) {
            pos = din_pin_pos(i);
            translate([pos[0], pos[1], -1]) {
                cylinder(d = pin_diameter, h = body_depth + 4);
            }
        }
        
        // Mounting holes
        translate([-flange_width/2 + 5, 0, 0]) {
            cylinder(d = mount_hole_dia, h = body_depth + 2);
        }
        translate([flange_width/2 - 5, 0, 0]) {
            cylinder(d = mount_hole_dia, h = body_depth + 2);
        }
    }
    
    // Cable clamp ridges
    for (z = [3:3:body_depth - 3]) {
        translate([0, 0, z]) {
            hull() {
                for (a = [0:5]) {
                    translate([
                        cos(a * 60) * (flange_width/2 - 4),
                        sin(a * 60) * (flange_height/2 - 4),
                        0
                    ]) {
                        cylinder(d = 3, h = 1);
                    }
                }
            }
        }
    }
}

// Panel mount ring
module din_panel_ring() {
    difference() {
        // Outer flange
        hull() {
            for (a = [0:5]) {
                translate([
                    cos(a * 60) * (flange_width/2 + 2),
                    sin(a * 60) * (flange_height/2 + 2),
                    0
                ]) {
                    cylinder(d = 4, h = 3);
                }
            }
        }
        
        // Inner recess for connector
        hull() {
            for (a = [0:5]) {
                translate([
                    cos(a * 60) * (flange_width/2 - 2),
                    sin(a * 60) * (flange_height/2 - 2),
                    -1
                ]) {
                    cylinder(d = 3, h = 4);
                }
            }
        }
    }
}

// Three-way MIDI panel
module midi_three_port() {
    spacing = 45;
    
    // Three DIN bezels
    for (i = [0:2]) {
        translate([(i - 1) * spacing, 0, 0]) {
            midi_din_bezel();
            translate([0, 0, body_depth + 2]) {
                din_panel_ring();
            }
        }
    }
    
    // Label plate
    translate([0, flange_height/2 + 8, 0]) {
        cube([spacing + 20, 10, 2], center = true);
    }
    
    // Mounting plate
    translate([0, 0, -2]) {
        cube([spacing + flange_width, flange_height + 20, 4], center = true);
    }
}

// In/Out/Thru labels
module midi_labels() {
    labels = ["IN", "OUT", "THRU"];
    spacing = 45;
    
    for (i = [0:2]) {
        translate([(i - 1) * spacing, flange_height/2 + 12, 0]) {
            // Text placeholder (engrave or label separately)
            cylinder(d = 3, h = 1);
        }
    }
}

// Render single MIDI bezel
midi_din_bezel();
```

```scad
// ============================================================
// PANEL BEZELS - 3.5mm Sync Jack (Pocket Operator Style)
// ============================================================

// Parameters
tip_diameter = 3.5;       // 3.5mm jack
outer_diameter = 10;      // Body outer diameter
flange_diameter = 14;     // Mounting flange
body_height = 10;         // Body height
panel_thickness = 3;      // Panel thickness
mount_hole = 3.2;         // M3 clearance

$fn = 48;

// Standard 3.5mm jack bezel
module sync_jack_bezel() {
    difference() {
        // Main body
        cylinder(d = outer_diameter, h = body_height);
        
        // Tip hole (for signal)
        cylinder(d = tip_diameter + 0.5, h = body_height + 2);
        
        // Ring groove (optional, for TRS)
        translate([0, 0, body_height - 3]) {
            cylinder(d = tip_diameter + 2, h = 4);
        }
    }
    
    // Hex nut grip (for hand-tightening)
    translate([0, 0, body_height]) {
        cylinder(d = flange_diameter, h = 3, $fn = 6);
    }
}

// Panel mount version with flange
module sync_jack_panel_mount() {
    union() {
        // Panel flange
        cylinder(d = flange_diameter, h = 2);
        
        // Body
        translate([0, 0, 2]) {
            cylinder(d = outer_diameter, h = body_height - 2);
        }
        
        // Hex nut section
        translate([0, 0, body_height]) {
            cylinder(d = flange_diameter, h = 4, $fn = 6);
        }
    }
    
    difference() {
        translate([0, 0, -0.1]) {
            cylinder(d = flange_diameter, h = 2.2);
        }
        cylinder(d = tip_diameter + 0.5, h = 4);
    }
}

// Dust cap (protects when not in use)
module sync_dust_cap() {
    cylinder(d = outer_diameter - 0.5, h = 8);
    // Lanyard hole
    translate([0, outer_diameter/2 - 1, 4]) {
        cylinder(d = 2, h = 3);
    }
}

// Lanyard loop
module lanyard_loop(length = 20) {
    translate([0, 0, length/2]) {
        rotate([90, 0, 0]) {
            difference() {
                cylinder(d = 6, h = length);
                cylinder(d = 3, h = length + 2);
            }
        }
    }
}

// Paired sync panel (IN + OUT)
module sync_pair_panel() {
    spacing = 30;
    
    for (i = [0, 1]) {
        translate([(i - 0.5) * spacing, 0, 0]) {
            sync_jack_panel_mount();
        }
    }
    
    // Mounting plate
    translate([0, -flange_diameter/2 - 2, -3]) {
        cube([spacing + flange_diameter, 6, body_height + 10]);
    }
    
    // Labels
    translate([-spacing/2, -10, body_height/2]) {
        cylinder(d = 2, h = 1);
    }
    translate([spacing/2, -10, body_height/2]) {
        cylinder(d = 2, h = 1);
    }
}

// Complete panel with dust caps
module sync_panel_with_caps() {
    spacing = 30;
    
    // Jacks
    sync_pair_panel();
    
    // Dust caps (stored on sides)
    translate([-spacing/2 - 10, -flange_diameter - 5, 0]) {
        sync_dust_cap();
        lanyard_loop(15);
    }
    translate([spacing/2 + 10, -flange_diameter - 5, 0]) {
        sync_dust_cap();
        lanyard_loop(15);
    }
}

// Render
sync_jack_panel_mount();
```

```scad
// ============================================================
// PANEL BEZELS - 2.1mm Power Jack
// ============================================================

// Parameters
outer_diameter = 12;      // Barrel outer
inner_diameter = 5.5;     // Barrel inner (2.1mm center)
flange_diameter = 16;     // Mounting flange
body_height = 10;         // Body height
center_pin = 2.1;         // Center pin diameter
mount_hole = 3.2;         // M3 mounting

$fn = 48;

// Standard DC power jack bezel
module power_jack_bezel() {
    difference() {
        union() {
            // Main body
            cylinder(d = outer_diameter, h = body_height);
            
            // Hex flange for wrench flats
            cylinder(d = flange_diameter, h = 3, $fn = 6);
        }
        
        // Barrel hole
        cylinder(d = inner_diameter + 0.3, h = body_height + 2);
        
        // Panel recess
        translate([0, 0, body_height - 2]) {
            cylinder(d = flange_diameter + 0.4, h = 3);
        }
    }
    
    // Key slot (polarity key)
    translate([outer_diameter/2 - 2, -1, body_height/2]) {
        cube([3, 2, 4]);
    }
}

// Panel mount with integral nut
module power_jack_panel_mount() {
    difference() {
        union() {
            // Outer flange
            cylinder(d = flange_diameter, h = 3);
            
            // Body
            translate([0, 0, 3]) {
                cylinder(d = outer_diameter + 2, h = body_height - 3);
            }
            
            // Hex nut section
            translate([0, 0, body_height]) {
                cylinder(d = flange_diameter - 2, h = 5, $fn = 6);
            }
        }
        
        // Main barrel hole
        cylinder(d = inner_diameter + 0.3, h = body_height + 10);
        
        // Panel hole
        translate([0, 0, -1]) {
            cylinder(d = flange_diameter - 1, h = 4);
        }
    }
}

// Power indicator LED bezel (integrated)
module power_jack_with_led() {
    translate([0, 0, 0]) {
        power_jack_panel_mount();
    }
    
    // LED ring around jack
    translate([0, 0, body_height + 5]) {
        difference() {
            cylinder(d = flange_diameter + 6, h = 2);
            cylinder(d = flange_diameter + 1, h = 3);
        }
    }
    
    // LED holder (3mm LED)
    translate([flange_diameter/2 + 3, 0, body_height + 5]) {
        cylinder(d = 5, h = 4);
        translate([0, 0, -1]) {
            cylinder(d = 3.5, h = 6);
        }
    }
}

// Dust cover
module power_dust_cover() {
    translate([0, 0, 2]) {
        difference() {
            cylinder(d = outer_diameter + 2, h = 8);
            cylinder(d = outer_diameter - 1, h = 10);
        }
    }
    
    // Handle
    translate([0, outer_diameter/2 + 3, 6]) {
        rotate([90, 0, 0]) {
            difference() {
                cylinder(d = 5, h = outer_diameter/2 + 6);
                cylinder(d = 2, h = outer_diameter + 8);
            }
        }
    }
}

// Render
power_jack_bezel();
```

```scad
// ============================================================
// PANEL BEZELS - USB-C Connector
// ============================================================

// Parameters
usb_width = 10;           // USB-C opening width
usb_height = 5.5;         // USB-C opening height
outer_width = 14;         // Outer bezel width
outer_height = 10;        // Outer bezel height
flange_size = 20;         // Mounting flange
body_depth = 8;           // Body depth
mount_hole = 3.2;         // M3 clearance

$fn = 32;

// USB-C bezel
module usb_c_bezel() {
    difference() {
        // Main body
        translate([-outer_width/2, -outer_height/2, 0]) {
            cube([outer_width, outer_height, body_depth]);
        }
        
        // USB-C opening (rounded rectangle)
        translate([-usb_width/2, -usb_height/2, -1]) {
            hull() {
                cylinder(d = usb_height, h = body_depth + 2);
                translate([usb_width - usb_height, 0, 0]) {
                    cylinder(d = usb_height, h = body_depth + 2);
                }
            }
        }
    }
    
    // Mounting wings
    translate([-flange_size/2, -outer_height/2 - 3, 0]) {
        cube([4, outer_height + 6, body_depth]);
    }
    translate([flange_size/2 - 4, -outer_height/2 - 3, 0]) {
        cube([4, outer_height + 6, body_depth]);
    }
    
    // Mounting holes
    translate([-flange_size/2 + 2, -flange_size/2 + 2, body_depth/2]) {
        cylinder(d = mount_hole, h = 5);
    }
    translate([flange_size/2 - 2, -flange_size/2 + 2, body_depth/2]) {
        cylinder(d = mount_hole, h = 5);
    }
    translate([-flange_size/2 + 2, flange_size/2 - 2, body_depth/2]) {
        cylinder(d = mount_hole, h = 5);
    }
    translate([flange_size/2 - 2, flange_size/2 - 2, body_depth/2]) {
        cylinder(d = mount_hole, h = 5);
    }
}

// Panel mount version
module usb_c_panel_mount() {
    difference() {
        // Bezel body
        translate([-outer_width/2 - 2, -outer_height/2 - 2, 0]) {
            cube([outer_width + 4, outer_height + 4, 3]);
        }
        translate([-outer_width/2, -outer_height/2, -1]) {
            cube([outer_width, outer_height, 5]);
        }
    }
    
    translate([0, 0, 3]) {
        usb_c_bezel();
    }
}

// USB extension port (for flush mount)
module usb_extension_port() {
    // Outer frame
    difference() {
        translate([-flange_size/2, -flange_size/2, 0]) {
            cube([flange_size, flange_size, 2]);
        }
        translate([-outer_width/2, -outer_height/2, -1]) {
            hull() {
                cylinder(d = usb_height, h = 4);
                translate([usb_width - usb_height, 0, 0]) {
                    cylinder(d = usb_height, h = 4);
                }
            }
        }
    }
    
    // Inner sleeve
    translate([-outer_width/2, -outer_height/2, 2]) {
        cube([outer_width, outer_height, 6]);
    }
    translate([-usb_width/2, -usb_height/2, 2]) {
        hull() {
            cylinder(d = usb_height, h = 8);
            translate([usb_width - usb_height, 0, 0]) {
                cylinder(d = usb_height, h = 8);
            }
        }
    }
}

// Dust cover for USB
module usb_dust_cover() {
    difference() {
        hull() {
            cylinder(d = usb_height + 2, h = 4);
            translate([usb_width - usb_height, 0, 0]) {
                cylinder(d = usb_height + 2, h = 4);
            }
        }
        
        // Hollow interior
        hull() {
            cylinder(d = usb_height - 1, h = 6);
            translate([usb_width - usb_height, 0, 0]) {
                cylinder(d = usb_height - 1, h = 6);
            }
        }
        
        // Lanyard hole
        translate([0, usb_height/2 + 1, 2]) {
            cylinder(d = 2, h = 4);
        }
    }
}

// Render
usb_c_panel_mount();
```

```scad
// ============================================================
// OLED DISPLAY MOUNT - 0.96" SSD1306
// ============================================================

// Parameters
display_width = 27;       // Module width
display_height = 27;      // Module height
display_depth = 4;        // Module thickness
screen_width = 24;        // Visible screen
screen_height = 12;       // Visible screen
bezel_width = 30;        // Outer bezel
bezel_height = 30;        // Outer bezel
bezel_depth = 3;         // Bezel thickness
mount_screw = 2.5;        // M2.5 clearance
standoff_height = 8;      // Standoff posts
standoff_dia = 6;         // Standoff outer
standoff_inner = 2.5;    // Standoff thread

$fn = 48;

// Display bezel
module oled_bezel() {
    difference() {
        // Outer bezel
        translate([-bezel_width/2, -bezel_height/2, 0]) {
            cube([bezel_width, bezel_height, bezel_depth]);
        }
        
        // Screen window
        translate([-screen_width/2, -screen_height/2, -1]) {
            cube([screen_width, screen_height, bezel_depth + 2]);
        }
        
        // Corner radii on bezel
        translate([-bezel_width/2 + 2, -bezel_height/2 + 2, -1]) {
            cylinder(d = 4, h = bezel_depth + 4);
        }
        translate([bezel_width/2 - 2, -bezel_height/2 + 2, -1]) {
            cylinder(d = 4, h = bezel_depth + 4);
        }
        translate([-bezel_width/2 + 2, bezel_height/2 - 2, -1]) {
            cylinder(d = 4, h = bezel_depth + 4);
        }
        translate([bezel_width/2 - 2, bezel_height/2 - 2, -1]) {
            cylinder(d = 4, h = bezel_depth + 4);
        }
    }
}

// Standoff posts (M2.5 threaded)
module standoff_posts() {
    positions = [
        [-bezel_width/2 + 3, -bezel_height/2 + 3],
        [bezel_width/2 - 3, -bezel_height/2 + 3],
        [-bezel_width/2 + 3, bezel_height/2 - 3],
        [bezel_width/2 - 3, bezel_height/2 - 3]
    ];
    
    for (pos = positions) {
        translate([pos[0], pos[1], 0]) {
            // Hex standoff
            cylinder(d = standoff_dia, h = standoff_height, $fn = 6);
            
            // Center hole
            translate([0, 0, standoff_height]) {
                cylinder(d = standoff_inner, h = 4);
            }
        }
    }
}

// Complete OLED mount assembly
module oled_mount_assembly() {
    // Bezel
    oled_bezel();
    
    // Standoffs
    standoff_posts();
}

// Angled mount bracket
module oled_angle_bracket() {
    angle = 30;  // Viewing angle
    
    translate([0, 0, bezel_depth]) {
        rotate([angle, 0, 0]) {
            // Main plate
            translate([-bezel_width/2, 0, 0]) {
                cube([bezel_width, 20, 3]);
            }
            
            // Standoffs
            translate([-bezel_width/2 + 3, 5, 3]) {
                cylinder(d = standoff_dia, h = standoff_height, $fn = 6);
                translate([0, 0, standoff_height]) {
                    cylinder(d = standoff_inner, h = 4);
                }
            }
            translate([bezel_width/2 - 3, 5, 3]) {
                cylinder(d = standoff_dia, h = standoff_height, $fn = 6);
                translate([0, 0, standoff_height]) {
                    cylinder(d = standoff_inner, h = 4);
                }
            }
            
            // Bezel
            translate([0, 20, 0]) {
                oled_bezel();
                standoff_posts();
            }
        }
    }
    
    // Base plate
    translate([-bezel_width/2 - 5, -10, -5]) {
        cube([bezel_width + 10, 20, 5]);
    }
}

// Panel mount frame
module oled_panel_frame() {
    frame_width = bezel_width + 8;
    frame_height = bezel_height + 8;
    
    difference() {
        // Outer frame
        translate([-frame_width/2, -frame_height/2, -5]) {
            cube([frame_width, frame_height, bezel_depth + 8]);
        }
        
        // Inner recess for bezel
        translate([-bezel_width/2 - 2, -bezel_height/2 - 2, -4]) {
            cube([bezel_width + 4, bezel_height + 4, bezel_depth + 6]);
        }
        
        // Cutout for display
        translate([-screen_width/2 - 2, -screen_height/2 - 2, -6]) {
            cube([screen_width + 4, screen_height + 4, bezel_depth + 10]);
        }
        
        // Mounting holes
        translate([-frame_width/2 + 3, -frame_height/2 + 3, 0]) {
            cylinder(d = mount_screw, h = 8);
        }
        translate([frame_width/2 - 3, -frame_height/2 + 3, 0]) {
            cylinder(d = mount_screw, h = 8);
        }
        translate([-frame_width/2 + 3, frame_height/2 - 3, 0]) {
            cylinder(d = mount_screw, h = 8);
        }
        translate([frame_width/2 - 3, frame_height/2 - 3, 0]) {
            cylinder(d = mount_screw, h = 8);
        }
    }
    
    // Bezel
    translate([0, 0, bezel_depth + 3]) {
        oled_bezel();
    }
}

// Render
oled_mount_assembly();
```

```scad
// ============================================================
// LED BEZEL - Panel Mount LED Holder
// ============================================================

// Parameters
led_diameter = 3;         // 3mm LED
bezel_outer = 6;          // Outer bezel diameter
bezel_inner = 3.5;        // Inner hole (LED fits through)
flange_diameter = 8;      // Mounting flange
total_height = 5;         // Total height
panel_thickness = 3;      // Panel thickness

$fn = 48;

// Basic LED bezel
module led_bezel() {
    difference() {
        // Main body
        cylinder(d = bezel_outer, h = total_height);
        
        // LED hole
        cylinder(d = bezel_inner, h = total_height + 2);
        
        // Panel groove
        translate([0, 0, total_height - 1]) {
            cylinder(d = flange_diameter, h = 2);
        }
    }
}

// Flanged LED bezel
module led_bezel_flanged() {
    union() {
        // Flange
        cylinder(d = flange_diameter, h = 2);
        
        // Body
        translate([0, 0, 2]) {
            cylinder(d = bezel_outer, h = total_height - 2);
        }
    }
    
    difference() {
        translate([0, 0, -0.1]) {
            cylinder(d = flange_diameter, h = 2.2);
        }
        cylinder(d = bezel_inner, h = 4);
    }
}

// Recessed LED bezel (for soft glow effect)
module led_bezel_recessed(recess = 2) {
    union() {
        // Flange
        cylinder(d = flange_diameter, h = 2);
        
        // Body
        translate([0, 0, 2]) {
            cylinder(d = bezel_outer, h = total_height - recess - 2);
        }
        
        // Recessed well
        translate([0, 0, total_height - recess]) {
            cylinder(d = bezel_outer + 1, h = recess);
        }
    }
    
    difference() {
        translate([0, 0, -0.1]) {
            cylinder(d = flange_diameter, h = 2.2);
        }
        cylinder(d = bezel_inner, h = 4);
    }
}

// Light pipe (for distant LED indication)
module light_pipe(length = 15, diameter = 3) {
    // Outer shell
    difference() {
        cylinder(d = diameter + 1, h = length);
        cylinder(d = diameter - 0.5, h = length + 2);
    }
    
    // Mounting base
    translate([0, 0, -2]) {
        cylinder(d = diameter + 3, h = 2);
    }
    
    // LED receiver
    translate([0, 0, length]) {
        difference() {
            cylinder(d = diameter + 2, h = 3);
            cylinder(d = diameter + 0.5, h = 5);
        }
    }
}

// Triple LED strip (Play/Rec/Status)
module led_strip_triple(spacing = 10) {
    positions = [0, spacing, spacing * 2];
    labels = ["PWR", "PLAY", "REC"];
    
    for (i = [0:2]) {
        translate([positions[i], 0, 0]) {
            led_bezel_flanged();
        }
    }
    
    // Mounting plate
    translate([-5, -flange_diameter/2 - 1, -2]) {
        cube([spacing * 2 + 10, flange_diameter + 2, 4]);
    }
}

// Wide LED indicator bar
module led_bar_indicator(length = 40, count = 5) {
    spacing = length / (count + 1);
    
    for (i = [1:count]) {
        translate([i * spacing - length/2, 0, 0]) {
            led_bezel_flanged();
        }
    }
    
    // Housing
    difference() {
        translate([-length/2 - 2, -flange_diameter/2 - 1, -2]) {
            cube([length + 4, flange_diameter + 2, 6]);
        }
        
        // Recesses for each LED
        for (i = [1:count]) {
            translate([i * spacing - length/2, -flange_diameter/2, -1]) {
                cylinder(d = flange_diameter - 1, h = 4);
            }
        }
    }
}

// Render
led_strip_triple();
```

```scad
// ============================================================
// BUTTON SURROUND - User Button Housing
// ============================================================

// Parameters
button_diameter = 6;      // Tactile button size
outer_diameter = 12;      // Outer surround
height = 8;               // Total height
panel_thickness = 3;      // Panel thickness
base_flange = 16;         // Base flange diameter

$fn = 48;

// Basic button surround
module button_surround() {
    difference() {
        union() {
            // Base flange
            cylinder(d = base_flange, h = 2);
            
            // Body
            translate([0, 0, 2]) {
                cylinder(d = outer_diameter, h = height - 2);
            }
            
            // Top ring
            translate([0, 0, height - 1]) {
                cylinder(d = outer_diameter + 1, h = 2);
            }
        }
        
        // Button hole
        cylinder(d = button_diameter + 0.5, h = height + 2);
        
        // Panel groove
        translate([0, 0, height - 3]) {
            cylinder(d = base_flange - 1, h = 4);
        }
    }
}

// Tall button surround (for recessed panels)
module button_surround_tall(tall = 12) {
    difference() {
        union() {
            // Base flange
            cylinder(d = base_flange, h = 2);
            
            // Tall body
            translate([0, 0, 2]) {
                cylinder(d = outer_diameter, h = tall);
            }
        }
        
        // Button hole
        cylinder(d = button_diameter + 0.5, h = tall + 4);
    }
}

// Illuminated button housing (with LED recess)
module button_illuminated() {
    difference() {
        union() {
            // Base flange
            cylinder(d = base_flange + 4, h = 2);
            
            // Body
            translate([0, 0, 2]) {
                cylinder(d = outer_diameter, h = height);
            }
            
            // LED ring
            translate([0, 0, height]) {
                difference() {
                    cylinder(d = outer_diameter + 3, h = 3);
                    cylinder(d = outer_diameter + 1, h = 4);
                }
            }
        }
        
        // Button hole
        cylinder(d = button_diameter + 0.5, h = height + 4);
        
        // LED hole (side)
        translate([outer_diameter/2 + 1, 0, height/2 + 2]) {
            rotate([90, 0, 0]) {
                cylinder(d = 3, h = outer_diameter + 4);
            }
        }
    }
}

// Function button cluster (4 buttons)
module button_cluster_4x1(spacing = 18) {
    for (i = [0:3]) {
        translate([(i - 1.5) * spacing, 0, 0]) {
            button_surround();
        }
    }
    
    // Mounting plate
    translate([-spacing * 2 + 2, -base_flange/2 - 1, -2]) {
        cube([spacing * 4 - 4, base_flange + 2, 4]);
    }
}

// Function button cluster (2x2)
module button_cluster_2x2(spacing = 18) {
    for (x = [0, 1]) {
        for (y = [0, 1]) {
            translate([(x - 0.5) * spacing, (y - 0.5) * spacing, 0]) {
                button_surround();
            }
        }
    }
    
    // Mounting plate
    translate([-spacing - 2, -spacing/2 - 2, -2]) {
        cube([spacing * 2 + 4, spacing + 4, 4]);
    }
}

// Cap for button (if button sticks above surround)
module button_cap(diameter = 8, height = 3) {
    difference() {
        cylinder(d = diameter, h = height);
        cylinder(d = button_diameter, h = height + 2);
    }
    
    // Grip ridges
    for (a = [0:30:330]) {
        translate([cos(a) * (diameter/2 - 1), sin(a) * (diameter/2 - 1), height - 0.5]) {
            sphere(d = 1.5);
        }
    }
}

// Render
button_illuminated();
```

```scad
// ============================================================
// KNOB - Rotary Encoder/Shaft Knob
// ============================================================

// Parameters
shaft_diameter = 6;       // Shaft/encoder diameter
knob_diameter = 40;       // Overall knob diameter
knob_height = 25;         // Total knob height
grip_segments = 24;       // Number of grip ridges
pointer_length = 12;      // Length of position indicator
base_flange = 10;         // Base flange diameter

$fn = 64;

// Basic knob
module knob_basic() {
    union() {
        // Base flange
        cylinder(d = base_flange, h = 3);
        
        // Conical body
        translate([0, 0, 3]) {
            cylinder(d1 = shaft_diameter + 4, d2 = knob_diameter - 5, h = knob_height - 3);
        }
        
        // Top dome
        translate([0, 0, knob_height]) {
            sphere(d = knob_diameter - 4);
        }
    }
    
    // Shaft hole
    difference() {
        translate([0, 0, -1]) {
            cylinder(d = shaft_diameter, h = 5);
        }
    }
}

// Knob with grip ridges
module knob_grip() {
    union() {
        // Base
        translate([0, 0, -1]) {
            cylinder(d = base_flange, h = 5);
        }
        
        // Body
        translate([0, 0, 3]) {
            // Main body
            cylinder(d1 = shaft_diameter + 4, d2 = knob_diameter - 5, h = knob_height - 8);
            
            // Grip ridges
            for (a = [0:360/grip_segments:360]) {
                translate([cos(a) * (knob_diameter/2 - 3), sin(a) * (knob_diameter/2 - 3), knob_height/2]) {
                    rotate([0, 45, a]) {
                        cube([3, 3, knob_height - 5], center = true);
                    }
                }
            }
            
            // Top cap
            cylinder(d = knob_diameter - 6, h = 5);
        }
    }
    
    // Shaft hole with set screw hole
    translate([0, 0, -1]) {
        cylinder(d = shaft_diameter, h = 6);
    }
    
    // Set screw hole
    translate([knob_diameter/2 - 3, 0, knob_height/2]) {
        rotate([90, 0, 0]) {
            cylinder(d = 2, h = knob_diameter);
        }
    }
}

// Pointer indicator
module knob_with_pointer() {
    knob_grip();
    
    // Position pointer
    translate([0, knob_diameter/2, knob_height + 2]) {
        rotate([45, 0, 0]) {
            translate([0, 0, -pointer_length/2]) {
                cube([2, pointer_length, 2], center = true);
            }
        }
    }
    
    // Position indicator ring
    translate([0, 0, -1]) {
        difference() {
            cylinder(d = base_flange + 8, h = 2);
            cylinder(d = base_flange + 6, h = 3);
        }
    }
}

// Skiff-style knob (minimal)
module knob_skiff() {
    union() {
        // Tapered body
        translate([0, 0, -1]) {
            cylinder(d1 = shaft_diameter, d2 = knob_diameter - 8, h = knob_height + 1);
        }
        
        // Top cap
        translate([0, 0, knob_height - 2]) {
            sphere(d = knob_diameter - 6);
        }
    }
    
    // Shaft hole
    translate([0, 0, -2]) {
        cylinder(d = shaft_diameter, h = 6);
    }
    
    // Set screw
    translate([knob_diameter/2 - 4, 0, 5]) {
        rotate([90, 0, 0]) {
            cylinder(d = 2, h = knob_diameter);
        }
    }
}

// Pointer cap (for marking position on panel)
module pointer_cap(size = 8) {
    translate([0, 0, -1]) {
        cylinder(d = shaft_diameter, h = 3);
    }
    
    // Triangle pointer
    translate([0, size/2, 3]) {
        rotate([90, 0, 0]) {
            linear_extrude(height = 4) {
                polygon([[0, -size/2], [size/2, size/2], [-size/2, size/2]]);
            }
        }
    }
}

// Four-knob panel
module knob_panel_4(spacing = 50) {
    for (i = [0:3]) {
        translate([(i - 1.5) * spacing, 0, 0]) {
            knob_with_pointer();
        }
    }
    
    // Label strip
    translate([-spacing * 2, -knob_diameter/2 - 8, -1]) {
        cube([spacing * 4, 5, 3]);
    }
}

// Render
knob_with_pointer();
```

```scad
// ============================================================
// CABLE CLIP - Strain Relief & Management
// ============================================================

// Parameters
cable_diameter = 6;       // Cable OD
clip_length = 20;         // Overall length
clip_height = 12;         // Overall height
thickness = 3;            // Wall thickness
hole_spacing = 8;         // Mounting hole distance

$fn = 32;

// Basic C-clip
module cable_clip() {
    difference() {
        // Outer body
        translate([-clip_length/2, -clip_height/2, 0]) {
            cube([clip_length, clip_height, thickness]);
        }
        
        // Cable channel
        translate([-clip_length/2 - 1, 0, -1]) {
            cube([clip_length + 2, cable_diameter + 1, thickness + 2]);
        }
    }
    
    // Mounting wings
    translate([-clip_length/2, -clip_height/2 - 3, 0]) {
        cube([4, clip_height + 6, thickness]);
    }
    translate([clip_length/2 - 4, -clip_height/2 - 3, 0]) {
        cube([4, clip_height + 6, thickness]);
    }
    
    // Mounting holes
    translate([-hole_spacing/2, -clip_height/2 - 4, thickness/2]) {
        cylinder(d = 3.2, h = thickness + 2);
    }
    translate([hole_spacing/2, -clip_height/2 - 4, thickness/2]) {
        cylinder(d = 3.2, h = thickness + 2);
    }
}

// Snap-in clip (for panels)
module cable_clip_snap() {
    difference() {
        // Main body
        translate([-clip_length/2, 0, 0]) {
            cube([clip_length, clip_height, thickness]);
        }
        
        // Cable channel
        translate([-clip_length/2 - 1, thickness, -1]) {
            cube([clip_length + 2, cable_diameter + 1, thickness + 2]);
        }
    }
    
    // Snap barbs
    translate([-clip_length/2 + 2, -3, 0]) {
        cube([3, 3, thickness]);
    }
    translate([clip_length/2 - 5, -3, 0]) {
        cube([3, 3, thickness]);
    }
}

// Wrap-around clip
module cable_clip_wrap() {
    difference() {
        // Outer ring
        translate([0, 0, 0]) {
            difference() {
                cylinder(d = cable_diameter + thickness * 2, h = thickness);
                cylinder(d = cable_diameter + 0.5, h = thickness + 2);
            }
        }
        
        // Gap for insertion
        translate([cable_diameter/2 + thickness, -thickness/2, -1]) {
            cube([thickness, thickness + 1, thickness + 2]);
        }
    }
    
    // Mounting base
    translate([0, cable_diameter/2 + thickness, 0]) {
        cube([thickness * 3, thickness * 2, thickness]);
    }
}

// Cable guide channel
module cable_guide(length = 30, width = 15) {
    difference() {
        // Outer shell
        translate([-length/2, 0, 0]) {
            cube([length, width/2 + thickness, thickness]);
        }
        
        // Channel
        translate([-length/2 - 1, thickness, -1]) {
            cube([length + 2, width/2, thickness + 2]);
        }
    }
    
    // Mounting base
    translate([-length/2, width/2 + thickness, -2]) {
        cube([length, thickness * 2, thickness + 2]);
    }
    
    // End caps
    translate([-length/2 - thickness/2, 0, 0]) {
        cube([thickness, width/2 + thickness, thickness]);
    }
    translate([length/2 - thickness/2, 0, 0]) {
        cube([thickness, width/2 + thickness, thickness]);
    }
}

// Multiple cable management clip
module cable_cluster_clip(count = 3, spacing = 10) {
    for (i = [0:count-1]) {
        translate([(i - (count-1)/2) * spacing, 0, 0]) {
            cable_clip();
        }
    }
    
    // Common mounting base
    base_width = (count - 1) * spacing + clip_length + 10;
    translate([-base_width/2, -clip_height/2 - 6, -1]) {
        cube([base_width, 4, thickness + 2]);
    }
}

// 90-degree bend guide
module cable_bend_guide(radius = 15, angle = 90) {
    translate([0, radius, 0]) {
        difference() {
            cylinder(d = cable_diameter + thickness * 2, h = thickness, center = true);
            cylinder(d = cable_diameter + 0.5, h = thickness + 2, center = true);
            // Entry cutout
            translate([radius + cable_diameter/2 + 1, 0, 0]) {
                cube([cable_diameter + 2, cable_diameter + thickness * 2 + 2, thickness + 2], center = true);
            }
        }
    }
    
    // Mounting holes
    translate([radius + cable_diameter + thickness + 2, -2, thickness/2]) {
        cylinder(d = 3.2, h = thickness + 2);
    }
    translate([-2, radius + cable_diameter + thickness + 2, thickness/2]) {
        cylinder(d = 3.2, h = thickness + 2);
    }
}

// Render
cable_clip();
```

```scad
// ============================================================
// MASTER ASSEMBLY FILE - Renders all components
// Set $show = [component] to render individual parts
// ============================================================

// Include all component files
use <base_plate.scad>;
use <key_plate.scad>;
use <audio_jack_bezel.scad>;
use <midi_din_bezel.scad>;
use <sync_jack_bezel.scad>;
use <power_jack_bezel.scad>;
use <usb_c_bezel.scad>;
use <oled_mount.scad>;
use <led_bezel.scad>;
use <button_surround.scad>;
use <knob.scad>;
use <cable_clip.scad>;

// Component visibility flags
show_base = true;
show_keyboard = true;
show_audio = true;
show_midi = true;
show_sync = true;
show_power = true;
show_usb = true;
show_display = true;
show_leds = true;
show_buttons = true;
show_knobs = true;
show_cables = true;

// Assembly spacing
keyboard_spacing = 60;
audio_spacing = 25;
panel_offset = 100;

// Render all components in assembly position
module full_assembly() {
    // Base plate
    if (show_base) {
        translate([0, 0, 0]) {
            complete_base();
        }
    }
    
    // Key plate (positioned above base)
    if (show_keyboard) {
        translate([0, 220, 30]) {
            rotate([-90, 0, 0]) {
                key_plate_with_controller();
            }
        }
    }
    
    // Audio jacks (rear panel)
    if (show_audio) {
        translate([150, 200, 20]) {
            six_jack_panel();
        }
    }
    
    // MIDI connectors (rear panel)
    if (show_midi) {
        translate([100, 200, 20]) {
            midi_three_port();
        }
    }
    
    // Sync jacks (rear panel)
    if (show_sync) {
        translate([70, 200, 20]) {
            sync_pair_panel();
        }
    }
    
    // Power jack (rear panel)
    if (show_power) {
        translate([40, 200, 20]) {
            rotate([90, 0, 0]) {
                power_jack_bezel();
            }
        }
    }
    
    // USB-C (side panel)
    if (show_usb) {
        translate([300, 110, 25]) {
            rotate([0, 90, 0]) {
                usb_c_panel_mount();
            }
        }
    }
    
    // OLED Display (front panel)
    if (show_display) {
        translate([240, 10, 50]) {
            oled_mount_assembly();
        }
    }
    
    // LED indicators (front panel)
    if (show_leds) {
        translate([200, 10, 50]) {
            rotate([90, 0, 0]) {
                led_strip_triple();
            }
        }
    }
    
    // Control buttons (front panel)
    if (show_buttons) {
        translate([160, 10, 50]) {
            rotate([90, 0, 0]) {
                button_cluster_4x1();
            }
        }
    }
    
    // Encoder knobs (front panel)
    if (show_knobs) {
        translate([80, 10, 50]) {
            rotate([90, 0, 0]) {
                knob_panel_4();
            }
        }
    }
    
    // Cable clips (internal)
    if (show_cables) {
        translate([50, 150, 5]) {
            cable_clip();
        }
        translate([100, 150, 5]) {
            cable_clip();
        }
        translate([150, 150, 5]) {
            cable_clip();
        }
    }
}

// Render assembly or individual parts
full_assembly();

// To render individual parts, set all flags to false except the one you want:
// show_base = true; show_keyboard = false; // etc.
```

## STL Export Instructions

To generate STL files from these OpenSCAD files:

```bash
# Install OpenSCAD if not already installed
# On Linux: sudo apt-get install openscad
# On Mac: brew install --cask openscad
# On Windows: Download from openscad.org

# Render individual files
openscad -o base_plate.stl base_plate.scad
openscad -o key_plate.stl key_plate.scad
openscad -o audio_jack_bezel.stl audio_jack_bezel.scad
openscad -o midi_din_bezel.stl midi_din_bezel.scad
openscad -o sync_jack_bezel.stl sync_jack_bezel.scad
openscad -o power_jack_bezel.stl power_jack_bezel.scad
openscad -o usb_c_bezel.stl usb_c_bezel.scad
openscad -o oled_mount.stl oled_mount.scad
openscad -o led_bezel.stl led_bezel.scad
openscad -o button_surround.stl button_surround.scad
openscad -o knob.stl knob.scad
openscad -o cable_clip.stl cable_clip.scad
openscad -o assembly.stl assembly.scad

# Or render all at once with a script
for f in *.scad; do
    openscad -o "${f%.scad}.stl" "$f"
done
```

## Print Settings Guide

| Part | Material | Layer Height | Infill | Supports | Notes |
|------|----------|--------------|--------|----------|-------|
| Base Plate | PETG | 0.2mm | 20% | No | Tighter tolerances |
| Key Plate | Aluminum (CNC) | N/A | N/A | N/A | Not 3D printed |
| Audio Jack Bezel | PETG/PLA | 0.2mm | 40% | No | Slight chamfers |
| MIDI Bezel | PETG | 0.2mm | 40% | No | Fine details |
| Sync Jack Bezel | PLA | 0.2mm | 30% | No | |
| Power Jack Bezel | PLA | 0.2mm | 30% | No | |
| USB Bezel | PLA | 0.15mm | 40% | Yes | |
| OLED Mount | PETG | 0.2mm | 30% | No | |
| LED Bezel | PLA | 0.1mm | 30% | No | Smooth surface |
| Button Surround | PETG | 0.2mm | 40% | No | |
| Knob | PETG | 0.15mm | 50% | Yes | Smooth grip |
| Cable Clip | PLA | 0.2mm | 30% | No | Flexible |
