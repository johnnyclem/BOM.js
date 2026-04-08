// Initialize syntax highlighting
hljs.highlightAll();

// Copy code function
function copyCode(button) {
    const codeBlock = button.closest('.code-block');
    const code = codeBlock.querySelector('code').textContent;
    navigator.clipboard.writeText(code).then(() => {
        button.textContent = 'Copied!';
        setTimeout(() => button.textContent = 'Copy', 2000);
    });
}

// Interactive diagram
document.querySelectorAll('.diagram-node').forEach(node => {
    node.addEventListener('click', () => {
        const infoId = node.dataset.info;
        document.querySelectorAll('.diagram-details').forEach(d => d.classList.remove('visible'));
        const detailPanel = document.getElementById('info-' + infoId);
        if (detailPanel) {
            detailPanel.classList.add('visible');
        }
    });
});

// Tutorial progress
const progressSteps = document.querySelectorAll('.progress-step');
const tutorialSteps = document.querySelectorAll('.tutorial-step');

function updateProgress() {
    const scrollPos = window.scrollY + 300;
    
    tutorialSteps.forEach((step, index) => {
        const stepTop = step.offsetTop;
        const stepBottom = stepTop + step.offsetHeight;
        
        if (scrollPos >= stepTop && scrollPos < stepBottom) {
            progressSteps.forEach((p, i) => {
                p.classList.remove('active');
                if (i < index) p.classList.add('completed');
            });
            progressSteps[index].classList.add('active');
        }
    });
}

window.addEventListener('scroll', updateProgress);
updateProgress();

// Progress step click navigation
progressSteps.forEach((step, index) => {
    step.addEventListener('click', () => {
        tutorialSteps[index].scrollIntoView({ behavior: 'smooth' });
    });
});

// BoM filters
const bomFilters = document.querySelectorAll('.bom-filter');
const bomRows = document.querySelectorAll('#bomTable tbody tr');

bomFilters.forEach(filter => {
    filter.addEventListener('click', () => {
        const category = filter.dataset.filter;
        
        bomFilters.forEach(f => f.classList.remove('active'));
        filter.classList.add('active');
        
        bomRows.forEach(row => {
            if (category === 'all' || row.dataset.category === category) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    });
});

// Wiring diagram tabs
const wiringTabs = document.querySelectorAll('.wiring-tab');
const wiringPanels = document.querySelectorAll('.wiring-panel');

wiringTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const target = tab.dataset.panel;
        
        wiringTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        wiringPanels.forEach(panel => {
            panel.classList.remove('active');
            if (panel.id === target) {
                panel.classList.add('active');
            }
        });
    });
});

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// Animate elements on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

document.querySelectorAll('.feature-card, .download-card, .tutorial-step').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
});

// ============================================================
// BOM Cart System
// ============================================================

const BOM_DATA = [
    { id:'bela-mini', name:'Bela Mini', part:'BELA-MINI', qty:1, unitPrice:89.00, vendor:'bela', vendorLabel:'bela.io', url:'https://bela.io', amazonASIN:null, category:'Core Electronics', section:'1.1 Bela Platform' },
    { id:'bela-gem', name:'Bela Gem I/O Board', part:'BELA-GEM', qty:1, unitPrice:79.00, vendor:'bela', vendorLabel:'bela.io', url:'https://bela.io', amazonASIN:null, category:'Core Electronics', section:'1.1 Bela Platform' },
    { id:'beaglebone', name:'BeagleBone Black', part:'AM3358', qty:1, unitPrice:59.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00KVEIYTM', amazonASIN:'B00KVEIYTM', category:'Core Electronics', section:'1.1 Bela Platform' },
    { id:'microsd', name:'16GB microSD Card', part:'SF16GB', qty:1, unitPrice:8.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00K5SG516', amazonASIN:'B00K5SG516', category:'Core Electronics', section:'1.1 Bela Platform' },
    { id:'psu-12v', name:'12V 3A Power Supply (Barrel)', part:'MW3-NA', qty:1, unitPrice:12.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07T79NS1Z', amazonASIN:'B07T79NS1Z', category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'barrel-jack', name:'DC Barrel Jack Panel Mount', part:'PJ-202A', qty:1, unitPrice:0.71, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/cui-devices/PJ-202A/725122', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'fuse-holder', name:'Fuse Holder 5x20mm', part:'01530002Z', qty:1, unitPrice:1.28, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/littelfuse-inc/01530002Z/1543623', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'fuse-2a', name:'Fuse 2A Slow-Blow 5x20mm', part:'0218002.MXP', qty:1, unitPrice:0.41, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/littelfuse-inc/0218002-MXP/1543515', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'diode-1n5819', name:'Schottky Diode 1N5819', part:'1N5819', qty:1, unitPrice:0.12, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/onsemi/1N5819/659221', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'buck-5v', name:'Buck Converter 5V/3A (MP1584)', part:'LLM2596', qty:1, unitPrice:6.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07SYBSZF9', amazonASIN:'B07SYBSZF9', category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'buck-3v3', name:'Buck Converter 3.3V/2A', part:'LM2596', qty:1, unitPrice:5.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07YPVLXBF', amazonASIN:'B07YPVLXBF', category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'cap-470uf', name:'470uF 25V Electrolytic', part:'UVR1E471MED', qty:2, unitPrice:0.36, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/nichicon/UVR1E471MED/2800408', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'cap-100uf', name:'100uF 16V Electrolytic', part:'UVR1C101MED', qty:4, unitPrice:0.25, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/nichicon/UVR1C101MED/2800169', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'cap-100nf', name:'100nF Ceramic (105)', part:'C320C104K5R5CA', qty:8, unitPrice:0.14, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/kemet/C320C104K5R5CA/2795700', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'cap-10uf', name:'10uF 16V Electrolytic', part:'UVR1C100MDD', qty:2, unitPrice:0.22, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/nichicon/UVR1C100MDD/2800114', amazonASIN:null, category:'Core Electronics', section:'1.2 Power Supply' },
    { id:'opa2134', name:'OPA2134PA Dual Op-Amp (DIP-8)', part:'OPA2134PA', qty:3, unitPrice:4.49, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/texas-instruments/OPA2134PA/251996', amazonASIN:null, category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'res-4k7', name:'4.7k Resistor 1%', part:'CF1/4C472J', qty:12, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4C472J/587855', amazonASIN:null, category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'res-100', name:'100 Resistor 1%', part:'CF1/4C101J', qty:12, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4C101J/587850', amazonASIN:null, category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'jack-35-pcb', name:'3.5mm Stereo Jack PCB Mount', part:'SJ1-3555AST', qty:6, unitPrice:0.81, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/cui-devices/SJ1-3555AST/491798', amazonASIN:null, category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'jack-35-panel', name:'3.5mm Stereo Jack Panel Mount', part:'SJ-3555', qty:6, unitPrice:0.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07H2XRS1L', amazonASIN:'B07H2XRS1L', category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'heatshrink-audio', name:'Heatshrink Tubing Assortment', part:'ASST-6MM', qty:6, unitPrice:7.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00OMPEMGY', amazonASIN:'B00OMPEMGY', category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'protoboard-audio', name:'Protoboard for Audio Buffers', part:'PRT-12070', qty:1, unitPrice:8.95, vendor:'sparkfun', vendorLabel:'Sparkfun', url:'https://www.sparkfun.com/products/12070', amazonASIN:null, category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'header-pins', name:'Header Pins Male', part:'PRT-00116', qty:1, unitPrice:1.50, vendor:'sparkfun', vendorLabel:'Sparkfun', url:'https://www.sparkfun.com/products/116', amazonASIN:null, category:'Core Electronics', section:'1.3 Audio Components' },
    { id:'6n138', name:'6N138 Optocoupler (DIP-8)', part:'6N138', qty:1, unitPrice:0.62, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/onsemi/6N138/659298', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'mc3403', name:'MC3403P Quad Op-Amp (DIP-14)', part:'MC3403AP', qty:1, unitPrice:0.47, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/texas-instruments/MC3403AP/2771742', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'din5-pcb', name:'5-Pin DIN Connector PCB Mount', part:'MDJ-5P-AB', qty:3, unitPrice:1.28, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/cui-devices/MDJ-5P-AB/491810', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'din5-panel', name:'5-Pin DIN Jack Panel Mount', part:'DIN-5-PCB', qty:3, unitPrice:2.49, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07K7GBX3V', amazonASIN:'B07K7GBX3V', category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'res-220', name:'220 Resistor (1/4W)', part:'CF1/4W221J', qty:1, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4W221J/588027', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'res-470', name:'470 Resistor (1/4W)', part:'CF1/4W471J', qty:1, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4W471J/588034', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'res-1k', name:'1k Resistor (1/4W)', part:'CF1/4W102J', qty:1, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4W102J/587855', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'cap-10uf-50v', name:'10uF 50V Electrolytic', part:'UVR1H100MDD', qty:2, unitPrice:0.22, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/nichicon/UVR1H100MDD/2800042', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'cap-100nf-midi', name:'100nF Ceramic', part:'C315C104K5R5CA', qty:4, unitPrice:0.14, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/kemet/C315C104K5R5CA/2795700', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'protoboard-midi', name:'Protoboard for MIDI', part:'PRT-12070', qty:1, unitPrice:8.95, vendor:'sparkfun', vendorLabel:'Sparkfun', url:'https://www.sparkfun.com/products/12070', amazonASIN:null, category:'Core Electronics', section:'1.4 MIDI Components' },
    { id:'jack-sync-panel', name:'3.5mm Jack Panel Mount (Sync)', part:'SJ-0353', qty:2, unitPrice:1.49, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07H2XPQ3W', amazonASIN:'B07H2XPQ3W', category:'Core Electronics', section:'1.5 Sync & Display' },
    { id:'jack-sync-pcb', name:'3.5mm Jack PCB Mount (Sync)', part:'SJ1-3523N', qty:2, unitPrice:0.79, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/cui-devices/SJ1-3523N/491803', amazonASIN:null, category:'Core Electronics', section:'1.5 Sync & Display' },
    { id:'res-1k-sync', name:'1k Resistor (Sync)', part:'CF1/4W102J', qty:2, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4W102J/588037', amazonASIN:null, category:'Core Electronics', section:'1.5 Sync & Display' },
    { id:'oled', name:'128x64 OLED I2C 0.96" (SSD1306)', part:'OLED-12864', qty:1, unitPrice:6.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B06XW9D3CM', amazonASIN:'B06XW9D3CM', category:'Core Electronics', section:'1.5 Sync & Display' },
    { id:'jst-cable', name:'JST SH 4-Pin Cable 20cm', part:'PRT-17259', qty:1, unitPrice:1.95, vendor:'sparkfun', vendorLabel:'Sparkfun', url:'https://www.sparkfun.com/products/17259', amazonASIN:null, category:'Core Electronics', section:'1.5 Sync & Display' },
    { id:'jst-header', name:'JST SH 4-Pin Header', part:'PRT-17257', qty:1, unitPrice:0.95, vendor:'sparkfun', vendorLabel:'Sparkfun', url:'https://www.sparkfun.com/products/17257', amazonASIN:null, category:'Core Electronics', section:'1.5 Sync & Display' },
    { id:'led-green', name:'Green LED 3mm', part:'C503B-GCS-CW0X0AA1', qty:1, unitPrice:0.21, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/creeled/C503B-GCS-CW0X0AA1/2078721', amazonASIN:null, category:'Core Electronics', section:'1.6 Indicators & Controls' },
    { id:'led-yellow', name:'Yellow LED 3mm', part:'C503B-YCS-CW0X0AA1', qty:1, unitPrice:0.21, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/creeled/C503B-YCS-CW0X0AA1/2078723', amazonASIN:null, category:'Core Electronics', section:'1.6 Indicators & Controls' },
    { id:'led-red', name:'Red LED 3mm', part:'C503B-RCS-CW0C0AA1', qty:1, unitPrice:0.21, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/creeled/C503B-RCS-CW0C0AA1/2078725', amazonASIN:null, category:'Core Electronics', section:'1.6 Indicators & Controls' },
    { id:'res-330', name:'330 Resistor (1/4W)', part:'CF1/4W331J', qty:1, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4W331J/588027', amazonASIN:null, category:'Core Electronics', section:'1.6 Indicators & Controls' },
    { id:'tactile-btn', name:'Tactile Button (Panel Mount)', part:'B3F-1000', qty:1, unitPrice:0.32, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/omron-electronics-inc-emc-div/B3F-1000/36875', amazonASIN:null, category:'Core Electronics', section:'1.6 Indicators & Controls' },
    { id:'res-10k', name:'10k Resistor (1/4W)', part:'CF1/4W103J', qty:1, unitPrice:0.10, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/stackpole-electronics-inc/CF1/4W103J/588038', amazonASIN:null, category:'Core Electronics', section:'1.6 Indicators & Controls' },
    { id:'led-holders', name:'LED Holder 3mm Panel Mount', part:'TL-3300', qty:3, unitPrice:5.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07YYXFGYG', amazonASIN:'B07YYXFGYG', category:'Core Electronics', section:'1.6 Indicators & Controls' },
    { id:'hookup-wire', name:'Hookup Wire Kit (Various Colors)', part:'WH23-01', qty:1, unitPrice:9.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07ZPCKQ3Q', amazonASIN:'B07ZPCKQ3Q', category:'Core Electronics', section:'1.7 Wiring & Connectors' },
    { id:'dupont-kit', name:'Dupont Connector Kit', part:'CWO-KIT-2540', qty:1, unitPrice:8.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07KFYYT3P', amazonASIN:'B07KFYYT3P', category:'Core Electronics', section:'1.7 Wiring & Connectors' },
    { id:'ribbon-cable', name:'34-Pin Ribbon Cable 12"', part:'151R-3436', qty:1, unitPrice:2.12, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/assmann-wsw-components/AE34G-4-D-1-12INCH/1896672', amazonASIN:null, category:'Core Electronics', section:'1.7 Wiring & Connectors' },
    { id:'barrel-plug', name:'2.1mm DC Barrel Plug (10 pack)', part:'P/N: 2.1X5.5X10', qty:1, unitPrice:6.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B079KFJ7V4', amazonASIN:'B079KFJ7V4', category:'Core Electronics', section:'1.7 Wiring & Connectors' },
    { id:'heatshrink-kit', name:'Heat Shrink Kit', part:'330661', qty:1, unitPrice:8.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B08DKYK5VY', amazonASIN:'B08DKYK5VY', category:'Core Electronics', section:'1.7 Wiring & Connectors' },
    { id:'cable-ties', name:'Cable Ties (500 pack)', part:'CT100', qty:1, unitPrice:5.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07XWXYW4V', amazonASIN:'B07XWXYW4V', category:'Core Electronics', section:'1.7 Wiring & Connectors' },
    { id:'braided-sleeve', name:'Braided Sleeving 10ft', part:'BS-10FT', qty:1, unitPrice:6.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07Q7LG5G3', amazonASIN:'B07Q7LG5G3', category:'Core Electronics', section:'1.7 Wiring & Connectors' },
    { id:'walnut-blank', name:'Walnut Blank 12x8x0.75"', part:'WB-1275', qty:1, unitPrice:24.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07Z8F3H9D', amazonASIN:'B07Z8F3H9D', category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'acrylic-sheet', name:'Acrylic Sheet Clear 12x12x0.125"', part:'AS-1212', qty:1, unitPrice:12.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07W5YXY6V', amazonASIN:'B07W5YXY6V', category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'m3-standoff', name:'M3x15mm Standoffs (F/F)', part:'2174-12-AG', qty:4, unitPrice:0.84, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/bud-industries/2174-12-AG/12200', amazonASIN:null, category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'m3-screws', name:'M3x6mm Screws', part:'NY NYW-M3-6N', qty:8, unitPrice:0.08, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/keeney-mfg/NY-NYW-M3-6N/2658649', amazonASIN:null, category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'m2-standoff', name:'M2x8mm Standoffs', part:'2102-12-AG', qty:4, unitPrice:0.49, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/bud-industries/2102-12-AG/12197', amazonASIN:null, category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'m2-screws', name:'M2 Screws', part:'NY NYW-M2-4N', qty:8, unitPrice:0.06, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/keeney-mfg/NY-NYW-M2-4N/2658634', amazonASIN:null, category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'rubber-feet', name:'Rubber Feet (4 pack)', part:'RF4', qty:1, unitPrice:4.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00E6PT4G4', amazonASIN:'B00E6PT4G4', category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'usb-panel', name:'USB-C Panel Mount', part:'UCP-001', qty:1, unitPrice:4.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07W8HMPQ4', amazonASIN:'B07W8HMPQ4', category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'wood-oil', name:'Wood Oil Finish', part:'WOF-001', qty:1, unitPrice:12.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00J5XT5F4', amazonASIN:'B00J5XT5F4', category:'Core Electronics', section:'1.8 Hardware & Enclosure' },
    { id:'cherry-mx', name:'Cherry MX Brown Switches (61x)', part:'MX1A-1NNN', qty:61, unitPrice:0.55, vendor:'other', vendorLabel:'CherryAmericas', url:'https://www.cherryamericas.com/mx1a-1nnn-brown', amazonASIN:null, category:'Mechanical Keyboard', section:'2.1 Switches & Keycaps' },
    { id:'keycaps', name:'Cherry MX Keycaps Blank DSA (61x)', part:'G80-3000HAD', qty:1, unitPrice:39.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B06VWKW6P3', amazonASIN:'B06VWKW6P3', category:'Mechanical Keyboard', section:'2.1 Switches & Keycaps' },
    { id:'keycap-puller', name:'Keycap Puller', part:'KCP-001', qty:1, unitPrice:5.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07Y8R9Y4Z', amazonASIN:'B07Y8R9Y4Z', category:'Mechanical Keyboard', section:'2.1 Switches & Keycaps' },
    { id:'switch-puller', name:'Switch Puller', part:'MSP-001', qty:1, unitPrice:7.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07XLWXJ8Q', amazonASIN:'B07XLWXJ8Q', category:'Mechanical Keyboard', section:'2.1 Switches & Keycaps' },
    { id:'diode-1n4148', name:'Diode 1N4148 (for NKRO, 61x)', part:'1N4148', qty:61, unitPrice:0.02, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/onsemi/1N4148/659221', amazonASIN:null, category:'Mechanical Keyboard', section:'2.1 Switches & Keycaps' },
    { id:'promicro', name:'Pro Micro 5V (USB Controller)', part:'DEV-12640', qty:1, unitPrice:20.95, vendor:'sparkfun', vendorLabel:'Sparkfun', url:'https://www.sparkfun.com/products/12640', amazonASIN:null, category:'Mechanical Keyboard', section:'2.2 Keyboard Electronics' },
    { id:'74hc595', name:'74HC595 Shift Register (8-bit)', part:'74HC595', qty:1, unitPrice:0.37, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/nexperia/74HC595D-118/1578014', amazonASIN:null, category:'Mechanical Keyboard', section:'2.2 Keyboard Electronics' },
    { id:'74hc165', name:'74HC165 Shift Register (8-bit)', part:'74HC165', qty:1, unitPrice:0.40, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/nexperia/74HC165D-653/1578014', amazonASIN:null, category:'Mechanical Keyboard', section:'2.2 Keyboard Electronics' },
    { id:'res-array-10k', name:'10k Resistor Array (8-pin)', part:'4609X-101-103LF', qty:1, unitPrice:0.36, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/bourns/4609X-101-103LF/2480078', amazonASIN:null, category:'Mechanical Keyboard', section:'2.2 Keyboard Electronics' },
    { id:'cap-100nf-kb', name:'0.1uF Ceramic Capacitor', part:'C315C104K5R5CA', qty:2, unitPrice:0.14, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/kemet/C315C104K5R5CA/2795700', amazonASIN:null, category:'Mechanical Keyboard', section:'2.2 Keyboard Electronics' },
    { id:'protoboard-kb', name:'Protoboard for Controller', part:'PRT-12070', qty:1, unitPrice:8.95, vendor:'sparkfun', vendorLabel:'Sparkfun', url:'https://www.sparkfun.com/products/12070', amazonASIN:null, category:'Mechanical Keyboard', section:'2.2 Keyboard Electronics' },
    { id:'prebuilt-kb', name:'60% Mechanical Keyboard (USB, QMK)', part:'Anne Pro 2', qty:1, unitPrice:69.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B077XHSKVC', amazonASIN:'B077XHSKVC', category:'Alt: Pre-built Keyboard', section:'2.3 Alternative: Pre-built USB Keyboard' },
    { id:'usb-cable', name:'USB-A to USB-C Cable (6")', part:'CAB-USB31', qty:1, unitPrice:5.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07W5XK9JH', amazonASIN:'B07W5XK9JH', category:'Alt: Pre-built Keyboard', section:'2.3 Alternative: Pre-built USB Keyboard' },
    { id:'solder-iron', name:'Soldering Iron (60W Adjustable)', part:'SI-1310', qty:1, unitPrice:26.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07R5XK6MY', amazonASIN:'B07R5XK6MY', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'solder-wire', name:'Solder Wire 63/37 (100g)', part:'SN63PB37', qty:1, unitPrice:12.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07BCNMTMD', amazonASIN:'B07BCNMTMD', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'solder-wick', name:'Solder Wick', part:'SW-4PK', qty:1, unitPrice:4.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00FZP7EU8', amazonASIN:'B00FZP7EU8', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'flux-pen', name:'Flux Pen', part:'FP-01', qty:1, unitPrice:7.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B01N1HLF6S', amazonASIN:'B01N1HLF6S', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'helping-hands', name:'Helping Hands', part:'HH-01', qty:1, unitPrice:12.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00ZJ4OVK6', amazonASIN:'B00ZJ4OVK6', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'wire-strippers', name:'Wire Strippers', part:'WS-01', qty:1, unitPrice:9.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07RN1VVYY', amazonASIN:'B07RN1VVYY', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'multimeter', name:'Multimeter', part:'DM-01', qty:1, unitPrice:24.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07H2RXR2W', amazonASIN:'B07H2RXR2W', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'ipa', name:'IPA Cleaning Solution', part:'IPA-500', qty:1, unitPrice:8.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07DVS2XLC', amazonASIN:'B07DVS2XLC', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'microfiber', name:'Microfiber Cloths (5 pack)', part:'MC-5PK', qty:1, unitPrice:6.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07XQVGXR3', amazonASIN:'B07XQVGXR3', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'allen-keys', name:'Allen Key Set', part:'AK-9PC', qty:1, unitPrice:7.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07Q38YJJF', amazonASIN:'B07Q38YJJF', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'precision-screwdriver', name:'Precision Screwdriver Set', part:'PSD-32', qty:1, unitPrice:12.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07XNL9VP5', amazonASIN:'B07XNL9VP5', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'drill-bits', name:'Drill Bit Set', part:'DBS-20', qty:1, unitPrice:16.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07S7JYZ7D', amazonASIN:'B07S7JYZ7D', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'dremel', name:'Dremel or Rotary Tool', part:'DRT-3000', qty:1, unitPrice:34.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00N45RP02', amazonASIN:'B00N45RP02', category:'Tools & Consumables', section:'3. Tools & Consumables' },
    { id:'encoder', name:'Bourns PEC11R Encoder', part:'PEC11R-4215K-N0015', qty:4, unitPrice:2.21, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/bourns/PEC11R-4215K-N0015/1088681', amazonASIN:null, category:'Optional Enhancements', section:'4.1 Rotary Encoders' },
    { id:'encoder-knob', name:'Knob for Encoder', part:'SA-40B', qty:4, unitPrice:1.17, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/e-switch/SA-40B/2717032', amazonASIN:null, category:'Optional Enhancements', section:'4.1 Rotary Encoders' },
    { id:'gpio-expander', name:'I2C GPIO Expander', part:'MCP23017', qty:1, unitPrice:1.49, vendor:'digikey', vendorLabel:'Digikey', url:'https://www.digikey.com/en/products/detail/microchip-technology/MCP23017-E-SP/745849', amazonASIN:null, category:'Optional Enhancements', section:'4.2 Expansion' },
    { id:'sd-module', name:'SD Card Module', part:'DFR0059', qty:1, unitPrice:4.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B00LSW4PR2', amazonASIN:'B00LSW4PR2', category:'Optional Enhancements', section:'4.2 Expansion' },
    { id:'ir-remote', name:'IR Remote Kit', part:'IR-01', qty:1, unitPrice:5.99, vendor:'amazon', vendorLabel:'Amazon', url:'https://www.amazon.com/dp/B07QFJ3C5Y', amazonASIN:'B07QFJ3C5Y', category:'Optional Enhancements', section:'4.2 Expansion' },
];

const CONFIGS = {
    core: ['bela-mini','bela-gem','beaglebone','microsd','psu-12v','barrel-jack','fuse-holder','fuse-2a','diode-1n5819','buck-5v','buck-3v3','cap-470uf','cap-100uf','cap-100nf','cap-10uf','opa2134','res-4k7','res-100','jack-35-pcb','jack-35-panel','heatshrink-audio','protoboard-audio','header-pins','6n138','mc3403','din5-pcb','din5-panel','res-220','res-470','res-1k','cap-10uf-50v','cap-100nf-midi','protoboard-midi','jack-sync-panel','jack-sync-pcb','res-1k-sync','oled','jst-cable','jst-header','led-green','led-yellow','led-red','res-330','tactile-btn','res-10k','led-holders','hookup-wire','dupont-kit','ribbon-cable','barrel-plug','heatshrink-kit','cable-ties','braided-sleeve','walnut-blank','acrylic-sheet','m3-standoff','m3-screws','m2-standoff','m2-screws','rubber-feet','usb-panel','wood-oil','prebuilt-kb','usb-cable','solder-iron','solder-wire','solder-wick','flux-pen','helping-hands','wire-strippers','multimeter','ipa','microfiber','allen-keys','precision-screwdriver','drill-bits','dremel'],
    custom: ['bela-mini','bela-gem','beaglebone','microsd','psu-12v','barrel-jack','fuse-holder','fuse-2a','diode-1n5819','buck-5v','buck-3v3','cap-470uf','cap-100uf','cap-100nf','cap-10uf','opa2134','res-4k7','res-100','jack-35-pcb','jack-35-panel','heatshrink-audio','protoboard-audio','header-pins','6n138','mc3403','din5-pcb','din5-panel','res-220','res-470','res-1k','cap-10uf-50v','cap-100nf-midi','protoboard-midi','jack-sync-panel','jack-sync-pcb','res-1k-sync','oled','jst-cable','jst-header','led-green','led-yellow','led-red','res-330','tactile-btn','res-10k','led-holders','hookup-wire','dupont-kit','ribbon-cable','barrel-plug','heatshrink-kit','cable-ties','braided-sleeve','walnut-blank','acrylic-sheet','m3-standoff','m3-screws','m2-standoff','m2-screws','rubber-feet','usb-panel','wood-oil','cherry-mx','keycaps','keycap-puller','switch-puller','diode-1n4148','promicro','74hc595','74hc165','res-array-10k','cap-100nf-kb','protoboard-kb','solder-iron','solder-wire','solder-wick','flux-pen','helping-hands','wire-strippers','multimeter','ipa','microfiber','allen-keys','precision-screwdriver','drill-bits','dremel'],
    full: null
};

let cart = new Map();

function loadCart() {
    try {
        const saved = localStorage.getItem('kbsample_cart');
        if (saved) {
            const parsed = JSON.parse(saved);
            cart = new Map(parsed);
        }
    } catch (e) { cart = new Map(); }
}

function saveCart() {
    localStorage.setItem('kbsample_cart', JSON.stringify([...cart]));
}

function addToCart(id) {
    const item = BOM_DATA.find(b => b.id === id);
    if (!item) return;
    if (cart.has(id)) {
        const entry = cart.get(id);
        entry.qty += item.qty;
        cart.set(id, entry);
    } else {
        cart.set(id, { item, qty: item.qty });
    }
    saveCart();
    updateCartUI();
    const btn = document.getElementById('add-btn-' + id);
    if (btn) {
        btn.classList.add('cart-pop');
        setTimeout(() => btn.classList.remove('cart-pop'), 300);
    }
}

function removeFromCart(id) {
    cart.delete(id);
    saveCart();
    updateCartUI();
}

function updateCartQty(id, delta) {
    if (!cart.has(id)) return;
    const entry = cart.get(id);
    entry.qty = Math.max(1, entry.qty + delta);
    cart.set(id, entry);
    saveCart();
    updateCartUI();
}

function clearCart() {
    cart.clear();
    saveCart();
    updateCartUI();
}

function loadConfig(type) {
    if (type === 'clear') { clearCart(); return; }
    cart.clear();
    const ids = type === 'full' ? BOM_DATA.map(b => b.id) : (CONFIGS[type] || []);
    ids.forEach(id => {
        const item = BOM_DATA.find(b => b.id === id);
        if (item) cart.set(id, { item, qty: item.qty });
    });
    saveCart();
    updateCartUI();
}

function toggleCart() {
    const drawer = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    const isOpen = drawer.classList.contains('open');
    if (isOpen) {
        drawer.classList.remove('open');
        overlay.classList.remove('open');
        document.body.style.overflow = '';
    } else {
        renderCartDrawer();
        drawer.classList.add('open');
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}

function checkout() {
    if (cart.size === 0) return;
    const amazonItems = [];
    const otherItems = [];
    cart.forEach(entry => {
        if (entry.item.amazonASIN) amazonItems.push(entry.item);
        else otherItems.push(entry.item);
    });
    if (amazonItems.length > 0) {
        amazonItems.forEach(item => {
            window.open('https://www.amazon.com/dp/' + item.amazonASIN + '?tag=kbsample-20', '_blank');
        });
    }
    if (otherItems.length > 0) {
        otherItems.forEach(item => {
            window.open(item.url, '_blank');
        });
    }
}

function renderBomShop() {
    const container = document.getElementById('bomShop');
    if (!container) return;
    const sections = {};
    BOM_DATA.forEach(item => {
        if (!sections[item.section]) sections[item.section] = [];
        sections[item.section].push(item);
    });
    let html = '';
    Object.entries(sections).forEach(([sectionName, items]) => {
        html += '<div class="bom-section" data-section="' + sectionName + '">';
        html += '<div class="bom-section-header" onclick="this.parentElement.classList.toggle(\'collapsed\')">';
        html += '<span class="bom-section-title">' + sectionName + ' <span class="bom-section-count">(' + items.length + ' items)</span></span>';
        html += '<span class="bom-section-toggle">▼</span>';
        html += '</div>';
        html += '<div class="bom-section-body">';
        items.forEach(item => {
            const inCart = cart.has(item.id);
            const total = (item.qty * item.unitPrice).toFixed(2);
            html += '<div class="bom-item' + (inCart ? ' in-cart' : '') + '" id="bom-item-' + item.id + '">';
            html += '<div class="bom-item-info">';
            html += '<div class="bom-item-name" title="' + item.name + '">' + item.name + '</div>';
            html += '<div class="bom-item-meta">';
            html += '<span class="vendor-' + item.vendor + '">' + item.vendorLabel + '</span>';
            html += '<span>Qty: ' + item.qty + '</span>';
            html += '</div></div>';
            html += '<div class="bom-item-price">$' + total + '</div>';
            html += '<button class="bom-add-btn' + (inCart ? ' in-cart' : '') + '" id="add-btn-' + item.id + '" onclick="' + (inCart ? 'removeFromCart(\'' + item.id + '\')' : 'addToCart(\'' + item.id + '\')') + '">' + (inCart ? '✓ In Cart' : '+ Add') + '</button>';
            html += '</div>';
        });
        html += '</div></div>';
    });
    container.innerHTML = html;
}

function renderCartDrawer() {
    const body = document.getElementById('cartDrawerBody');
    const footer = document.getElementById('cartDrawerFooter');
    if (cart.size === 0) {
        body.innerHTML = '<div class="cart-empty"><div class="cart-empty-icon">🛒</div><p>Your cart is empty.<br>Browse the BOM and add parts to get started.</p></div>';
        footer.style.display = 'none';
        return;
    }
    footer.style.display = '';
    const vendorGroups = {};
    let subtotal = 0;
    cart.forEach((entry, id) => {
        const vendor = entry.item.vendorLabel;
        if (!vendorGroups[vendor]) vendorGroups[vendor] = [];
        const lineTotal = entry.qty * entry.item.unitPrice;
        subtotal += lineTotal;
        vendorGroups[vendor].push({ ...entry, lineTotal });
    });
    let html = '<div class="cart-vendor-groups">';
    Object.entries(vendorGroups).forEach(([vendor, items]) => {
        html += '<div class="cart-vendor-group"><div class="cart-vendor-label">' + vendor + '</div>';
        items.forEach(entry => {
            html += '<div class="cart-item">';
            html += '<div class="cart-item-info"><div class="cart-item-name">' + entry.item.name + '</div>';
            html += '<div class="cart-item-price">$' + entry.lineTotal.toFixed(2) + '</div></div>';
            html += '<div class="cart-item-qty">';
            html += '<button class="cart-qty-btn" onclick="updateCartQty(\'' + entry.item.id + '\', -1)">-</button>';
            html += '<span class="cart-qty-value">' + entry.qty + '</span>';
            html += '<button class="cart-qty-btn" onclick="updateCartQty(\'' + entry.item.id + '\', 1)">+</button>';
            html += '</div>';
            html += '<button class="cart-item-remove" onclick="removeFromCart(\'' + entry.item.id + '\')">✕</button>';
            html += '</div>';
        });
        html += '</div>';
    });
    html += '</div>';
    body.innerHTML = html;
    document.getElementById('cartSubtotal').textContent = '$' + subtotal.toFixed(2);
    document.getElementById('cartGrandTotal').textContent = '$' + subtotal.toFixed(2);
    const vendorGroupsEl = document.getElementById('cartVendorGroups');
    if (vendorGroupsEl) vendorGroupsEl.innerHTML = '';
}

function updateCartUI() {
    let count = 0;
    let total = 0;
    cart.forEach(entry => {
        count += entry.qty;
        total += entry.qty * entry.item.unitPrice;
    });
    const badge = document.getElementById('cartBadge');
    if (badge) badge.textContent = count;
    const barCount = document.getElementById('barItemCount');
    if (barCount) barCount.textContent = count;
    const barTotal = document.getElementById('barTotal');
    if (barTotal) barTotal.textContent = '$' + total.toFixed(2);
    const summaryBar = document.getElementById('cartSummaryBar');
    if (summaryBar) {
        if (cart.size > 0) summaryBar.classList.add('visible');
        else summaryBar.classList.remove('visible');
    }
    renderBomShop();
    if (document.getElementById('cartDrawer').classList.contains('open')) {
        renderCartDrawer();
    }
}

loadCart();
renderBomShop();
updateCartUI();
