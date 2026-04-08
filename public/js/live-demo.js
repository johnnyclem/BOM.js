// KBSample LIVE Interactive Demo
// Web Audio API synthesized sampler with keyboard/mouse/touch input

(function() {
    'use strict';

    var audioCtx = null;
    var analyser = null;
    var masterGain = null;
    var initialized = false;
    var demoInterval = null;
    var demoStep = 0;
    var activeKeys = {};

    // Sample name map for display
    var sampleNames = {
        A: 'kick_808.wav',
        B: 'snare_crack.wav',
        C: 'hihat_closed.wav',
        D: 'hihat_open.wav',
        E: 'clap_vinyl.wav',
        F: 'rimshot_tight.wav',
        G: 'tom_low.wav',
        H: 'tom_mid.wav',
        I: 'tom_high.wav',
        J: 'crash_bright.wav',
        K: 'cowbell_analog.wav',
        L: 'shaker_16th.wav',
        M: 'bass_deep.wav',
        N: 'chord_minor.wav',
        O: 'synth_hit.wav',
        P: 'pluck_string.wav',
        Q: 'sub_bass.wav',
        R: 'perc_click.wav',
        S: 'ride_jazz.wav',
        T: 'fx_sweep.wav'
    };

    // ── Audio Context Init ──────────────────────────────────────────

    function initAudio() {
        if (initialized) return;
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.7;
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        masterGain.connect(analyser);
        analyser.connect(audioCtx.destination);
        initialized = true;
    }

    function ensureAudio() {
        if (!initialized) initAudio();
        if (audioCtx.state === 'suspended') audioCtx.resume();
    }

    // ── Noise Buffer Utility ────────────────────────────────────────

    function createNoiseBuffer(duration) {
        var length = audioCtx.sampleRate * duration;
        var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    // ── Sound Synthesis Functions ────────────────────────────────────

    function playKick() {
        var t = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);
        gain.gain.setValueAtTime(1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
    }

    function playSnare() {
        var t = audioCtx.currentTime;
        // Noise component
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.2);
        var nFilter = audioCtx.createBiquadFilter();
        nFilter.type = 'bandpass';
        nFilter.frequency.value = 3000;
        nFilter.Q.value = 0.7;
        var nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.8, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(masterGain);
        noise.start(t);
        // Body
        var osc = audioCtx.createOscillator();
        var oGain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 200;
        oGain.gain.setValueAtTime(0.7, t);
        oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(oGain);
        oGain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.1);
    }

    function playClosedHat() {
        var t = audioCtx.currentTime;
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.05);
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 8000;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.4, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        noise.start(t);
    }

    function playOpenHat() {
        var t = audioCtx.currentTime;
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.3);
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 7000;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.4, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        noise.start(t);
    }

    function playClap() {
        var t = audioCtx.currentTime;
        for (var i = 0; i < 3; i++) {
            var noise = audioCtx.createBufferSource();
            noise.buffer = createNoiseBuffer(0.04);
            var filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 2500;
            filter.Q.value = 1.5;
            var gain = audioCtx.createGain();
            var offset = i * 0.015;
            gain.gain.setValueAtTime(0, t + offset);
            gain.gain.linearRampToValueAtTime(0.8, t + offset + 0.005);
            gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.04);
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(masterGain);
            noise.start(t + offset);
        }
        // Tail
        var tail = audioCtx.createBufferSource();
        tail.buffer = createNoiseBuffer(0.3);
        var tFilter = audioCtx.createBiquadFilter();
        tFilter.type = 'bandpass';
        tFilter.frequency.value = 2500;
        var tGain = audioCtx.createGain();
        tGain.gain.setValueAtTime(0.3, t + 0.04);
        tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        tail.connect(tFilter);
        tFilter.connect(tGain);
        tGain.connect(masterGain);
        tail.start(t + 0.04);
    }

    function playRimshot() {
        var t = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 800;
        gain.gain.setValueAtTime(0.8, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.05);
        // Click noise
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.02);
        var nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.5, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
        noise.connect(nGain);
        nGain.connect(masterGain);
        noise.start(t);
    }

    function playTom(baseFreq) {
        var t = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, t);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, t + 0.2);
        gain.gain.setValueAtTime(0.8, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.35);
    }

    function playCrash() {
        var t = audioCtx.currentTime;
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(1.5);
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 5000;
        filter.Q.value = 0.3;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        noise.start(t);
    }

    function playCowbell() {
        var t = audioCtx.currentTime;
        var osc1 = audioCtx.createOscillator();
        var osc2 = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc1.type = 'square';
        osc2.type = 'square';
        osc1.frequency.value = 545;
        osc2.frequency.value = 800;
        gain.gain.setValueAtTime(0.4, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(masterGain);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 0.3);
        osc2.stop(t + 0.3);
    }

    function playShaker() {
        var t = audioCtx.currentTime;
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.12);
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 10000;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.setValueAtTime(0.15, t + 0.03);
        gain.gain.setValueAtTime(0.3, t + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        noise.start(t);
    }

    function playBass() {
        var t = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 55;
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.exponentialRampToValueAtTime(100, t + 0.3);
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.6, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.4);
    }

    function playChordStab() {
        var t = audioCtx.currentTime;
        var freqs = [220, 261.6, 329.6]; // A minor chord
        for (var i = 0; i < freqs.length; i++) {
            var osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freqs[i];
            var gain = audioCtx.createGain();
            gain.gain.setValueAtTime(0.25, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(t);
            osc.stop(t + 0.35);
        }
    }

    function playSynthHit() {
        var t = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = 110;
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(4000, t);
        filter.frequency.exponentialRampToValueAtTime(200, t + 0.2);
        filter.Q.value = 5;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.3);
    }

    function playPluck() {
        var t = audioCtx.currentTime;
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.02);
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3000, t);
        filter.frequency.exponentialRampToValueAtTime(300, t + 0.15);
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.6, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        noise.start(t);
        // Add tonal component
        var osc = audioCtx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = 440;
        var oGain = audioCtx.createGain();
        oGain.gain.setValueAtTime(0.3, t);
        oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(oGain);
        oGain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.25);
    }

    function playSubBass() {
        var t = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 40;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.7, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
    }

    function playPerc() {
        var t = audioCtx.currentTime;
        var carrier = audioCtx.createOscillator();
        var mod = audioCtx.createOscillator();
        var modGain = audioCtx.createGain();
        mod.frequency.value = 1200;
        modGain.gain.value = 600;
        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.frequency.value = 400;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        carrier.connect(gain);
        gain.connect(masterGain);
        carrier.start(t);
        mod.start(t);
        carrier.stop(t + 0.06);
        mod.stop(t + 0.06);
    }

    function playRide() {
        var t = audioCtx.currentTime;
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.8);
        var filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 9000;
        filter.Q.value = 0.5;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        noise.start(t);
    }

    function playFxSweep() {
        var t = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(2000, t + 0.4);
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.4, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
        // Noise layer
        var noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(0.4);
        var nFilter = audioCtx.createBiquadFilter();
        nFilter.type = 'bandpass';
        nFilter.frequency.setValueAtTime(400, t);
        nFilter.frequency.exponentialRampToValueAtTime(4000, t + 0.4);
        var nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.2, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(masterGain);
        noise.start(t);
    }

    // ── Sound Dispatch ──────────────────────────────────────────────

    var soundMap = {
        A: playKick,
        B: playSnare,
        C: playClosedHat,
        D: playOpenHat,
        E: playClap,
        F: playRimshot,
        G: function() { playTom(120); },
        H: function() { playTom(200); },
        I: function() { playTom(300); },
        J: playCrash,
        K: playCowbell,
        L: playShaker,
        M: playBass,
        N: playChordStab,
        O: playSynthHit,
        P: playPluck,
        Q: playSubBass,
        R: playPerc,
        S: playRide,
        T: playFxSweep
    };

    // ── Visual Feedback ─────────────────────────────────────────────

    var displayStatus = null;
    var displayInfo = null;
    var displaySample = null;

    function triggerKeyVisual(key) {
        var el = document.querySelector('.mockup-key[data-key="' + key + '"]');
        if (!el) return;
        el.classList.add('active');
        setTimeout(function() {
            el.classList.remove('active');
        }, 150);
    }

    function updateDisplay(key) {
        if (displayStatus) displayStatus.textContent = '\u25b6 PLAYING';
        if (displaySample) displaySample.textContent = 'Selected: [' + key + '] ' + (sampleNames[key] || 'unknown');
        // Reset to READY after a short delay
        clearTimeout(updateDisplay._timeout);
        updateDisplay._timeout = setTimeout(function() {
            if (displayStatus && !demoInterval) displayStatus.textContent = '\u25a0 READY';
        }, 600);
    }

    // ── Play Sound (Main Entry Point) ───────────────────────────────

    function playSound(key) {
        ensureAudio();
        var fn = soundMap[key];
        if (fn) {
            fn();
            triggerKeyVisual(key);
            updateDisplay(key);
        }
    }

    // ── Waveform Visualization ──────────────────────────────────────

    var waveformCanvas = null;
    var waveformCtx = null;
    var animFrameId = null;
    var isDrawing = false;

    function initWaveform() {
        waveformCanvas = document.getElementById('liveWaveform');
        if (!waveformCanvas) return;
        waveformCtx = waveformCanvas.getContext('2d');
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        drawIdleWaveform();
    }

    function resizeCanvas() {
        if (!waveformCanvas) return;
        var rect = waveformCanvas.parentElement.getBoundingClientRect();
        waveformCanvas.width = rect.width;
        waveformCanvas.height = 60;
    }

    function drawIdleWaveform() {
        if (!waveformCtx || !waveformCanvas) return;
        var w = waveformCanvas.width;
        var h = waveformCanvas.height;
        var ctx = waveformCtx;
        var time = Date.now() * 0.001;

        ctx.clearRect(0, 0, w, h);

        // Subtle idle sine wave
        var gradient = ctx.createLinearGradient(0, 0, w, 0);
        gradient.addColorStop(0, 'rgba(0, 212, 255, 0.15)');
        gradient.addColorStop(0.5, 'rgba(123, 97, 255, 0.15)');
        gradient.addColorStop(1, 'rgba(255, 97, 220, 0.15)');

        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        for (var x = 0; x < w; x++) {
            var y = h / 2 + Math.sin(x * 0.02 + time * 2) * 4 + Math.sin(x * 0.01 + time) * 2;
            ctx.lineTo(x, y);
        }
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (!isDrawing) {
            animFrameId = requestAnimationFrame(drawIdleWaveform);
        }
    }

    function drawActiveWaveform() {
        if (!waveformCtx || !waveformCanvas || !analyser) return;
        isDrawing = true;

        var bufferLength = analyser.frequencyBinCount;
        var dataArray = new Uint8Array(bufferLength);
        var w = waveformCanvas.width;
        var h = waveformCanvas.height;
        var ctx = waveformCtx;

        function draw() {
            analyser.getByteTimeDomainData(dataArray);

            ctx.clearRect(0, 0, w, h);

            // Background glow
            var bgGrad = ctx.createLinearGradient(0, 0, w, 0);
            bgGrad.addColorStop(0, 'rgba(0, 212, 255, 0.05)');
            bgGrad.addColorStop(0.5, 'rgba(123, 97, 255, 0.05)');
            bgGrad.addColorStop(1, 'rgba(255, 97, 220, 0.05)');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, w, h);

            // Waveform line
            var gradient = ctx.createLinearGradient(0, 0, w, 0);
            gradient.addColorStop(0, '#00d4ff');
            gradient.addColorStop(0.5, '#7b61ff');
            gradient.addColorStop(1, '#ff61dc');

            ctx.beginPath();
            var sliceWidth = w / bufferLength;
            var x = 0;
            for (var i = 0; i < bufferLength; i++) {
                var v = dataArray[i] / 128.0;
                var y = v * h / 2;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
                x += sliceWidth;
            }
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 2;
            ctx.stroke();

            // Glow effect
            ctx.shadowColor = '#00d4ff';
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Check if audio is still active (any amplitude above threshold)
            var hasSignal = false;
            for (var j = 0; j < bufferLength; j++) {
                if (Math.abs(dataArray[j] - 128) > 3) {
                    hasSignal = true;
                    break;
                }
            }

            if (hasSignal || demoInterval) {
                animFrameId = requestAnimationFrame(draw);
            } else {
                isDrawing = false;
                drawIdleWaveform();
            }
        }

        if (animFrameId) cancelAnimationFrame(animFrameId);
        draw();
    }

    // ── Auto-Demo Sequencer ─────────────────────────────────────────

    // 16-step pattern at 120 BPM (125ms per 16th note)
    var demoPattern = [
        ['A'],           // 1 - kick
        ['C'],           // 2 - closed hat
        [],              // 3
        ['C'],           // 4 - closed hat
        ['A', 'B'],      // 5 - kick + snare
        ['C'],           // 6 - closed hat
        ['C'],           // 7 - closed hat
        ['D'],           // 8 - open hat
        ['A'],           // 9 - kick
        ['C'],           // 10 - closed hat
        ['R'],           // 11 - perc
        ['C'],           // 12 - closed hat
        ['B'],           // 13 - snare
        ['C', 'A'],      // 14 - closed hat + kick
        ['L'],           // 15 - shaker
        ['C'],           // 16 - closed hat
    ];

    var demoBtn = null;

    function startDemo() {
        ensureAudio();
        demoStep = 0;
        if (displayStatus) displayStatus.textContent = '\u25b6 DEMO';
        if (displayInfo) displayInfo.textContent = 'Track: 01 | Scene: 01 | BPM: 120';

        // Highlight step indicators
        demoInterval = setInterval(function() {
            var keys = demoPattern[demoStep];
            for (var i = 0; i < keys.length; i++) {
                playSound(keys[i]);
            }
            demoStep = (demoStep + 1) % demoPattern.length;
        }, 125); // 120 BPM = 500ms per beat = 125ms per 16th note

        if (demoBtn) {
            demoBtn.textContent = '\u25a0 Stop';
            demoBtn.classList.add('active');
        }
        drawActiveWaveform();
    }

    function stopDemo() {
        if (demoInterval) {
            clearInterval(demoInterval);
            demoInterval = null;
        }
        demoStep = 0;
        if (displayStatus) displayStatus.textContent = '\u25a0 READY';
        if (demoBtn) {
            demoBtn.textContent = '\u25b6 Demo';
            demoBtn.classList.remove('active');
        }
    }

    function toggleDemo() {
        if (demoInterval) {
            stopDemo();
        } else {
            startDemo();
        }
    }

    // ── Input Handling ──────────────────────────────────────────────

    function handleKeyDown(e) {
        // Ignore if typing in an input field
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        var key = e.key.toUpperCase();
        if (!soundMap[key]) return;
        if (activeKeys[key]) return; // Prevent key repeat
        activeKeys[key] = true;

        // If demo is running, stop it and hand control to user
        if (demoInterval) stopDemo();

        playSound(key);
        drawActiveWaveform();
        e.preventDefault();
    }

    function handleKeyUp(e) {
        var key = e.key.toUpperCase();
        if (soundMap[key]) {
            activeKeys[key] = false;
        }
    }

    function handleMouseDown(e) {
        var keyEl = e.target.closest('.mockup-key[data-key]');
        if (!keyEl) return;
        var key = keyEl.getAttribute('data-key');
        if (!key) return;

        if (demoInterval) stopDemo();

        playSound(key);
        drawActiveWaveform();
        e.preventDefault();
    }

    function handleTouchStart(e) {
        var keyEl = e.target.closest('.mockup-key[data-key]');
        if (!keyEl) return;
        var key = keyEl.getAttribute('data-key');
        if (!key) return;

        if (demoInterval) stopDemo();

        playSound(key);
        drawActiveWaveform();
        e.preventDefault();
    }

    // ── Initialization ──────────────────────────────────────────────

    function init() {
        // Cache display elements
        displayStatus = document.getElementById('liveStatus');
        displayInfo = document.getElementById('liveInfo');
        displaySample = document.getElementById('liveSample');

        // Demo button
        demoBtn = document.getElementById('liveDemoBtn');
        if (demoBtn) {
            demoBtn.addEventListener('click', toggleDemo);
        }

        // Keyboard events
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('keyup', handleKeyUp);

        // Mouse/touch events on the mockup
        var mockupKeys = document.querySelector('.mockup-keys');
        if (mockupKeys) {
            mockupKeys.addEventListener('mousedown', handleMouseDown);
            mockupKeys.addEventListener('touchstart', handleTouchStart, { passive: false });
        }

        // Initialize waveform
        initWaveform();
    }

    // Boot when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
