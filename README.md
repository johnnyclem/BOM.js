## File Structure
```
sampler_groovebox/
├── include/
│   ├── AudioEngine.h
│   ├── SampleManager.h
│   ├── Sequencer.h
│   ├── Mixer.h
│   ├── KeyboardHandler.h
│   ├── MidiHandler.h
│   ├── SyncHandler.h
│   ├── ModeManager.h
│   ├── UIManager.h
│   └── types.h
├── src/
│   ├── AudioEngine.cpp
│   ├── SampleManager.cpp
│   ├── Sequencer.cpp
│   ├── Mixer.cpp
│   ├── KeyboardHandler.cpp
│   ├── MidiHandler.cpp
│   ├── SyncHandler.cpp
│   ├── ModeManager.cpp
│   ├── UIManager.cpp
│   └── main.cpp
└── Makefile
```

## Core Types and Constants
```
// include/types.h
#pragma once

#include <cstdint>
#include <array>
#include <vector>
#include <string>
#include <atomic>

//==============================================================================
// Constants
//==============================================================================

constexpr int NUM_TRACKS        = 6;
constexpr int NUM_SAMPLE_SLOTS  = 26;    // A-Z
constexpr int NUM_STEPS         = 16;
constexpr int NUM_SCENES        = 10;
constexpr int NUM_PROJECTS      = 10;
constexpr int SAMPLE_RATE       = 44100;
constexpr int MAX_SAMPLE_LENGTH = SAMPLE_RATE * 10; // 10 seconds max

//==============================================================================
// Forward Declarations
//==============================================================================

class Sample;
class Track;
class Pattern;
class Scene;
class Project;

//==============================================================================
// Enums
//==============================================================================

enum class Mode {
    Performance,
    ProjectSelect,
    SceneSelect,
    TrackSelect,
    SampleEdit,
    Sequencer,
    Mixer,
    Settings
};

enum class PlayState {
    Stopped,
    Playing,
    Recording
};

enum class SyncSource {
    Internal,
    Midi,
    SyncIn
};

//==============================================================================
// Sample
//==============================================================================

struct Sample {
    std::string name;
    std::vector<float> audio;       // Interleaved stereo
    int sampleRate = SAMPLE_RATE;
    int length = 0;                  // In samples
    int loopStart = 0;
    int loopEnd = 0;
    bool loop = false;
    
    // Playback parameters
    float startPoint = 0.0f;        // 0.0 - 1.0
    float endPoint = 1.0f;          // 0.0 - 1.0
    float pitch = 0.0f;             // Semitones offset
    float velocity = 1.0f;
    float pan = 0.0f;               // -1.0 to 1.0
    
    bool empty() const { return audio.empty(); }
    void clear() { audio.clear(); name.clear(); length = 0; }
};

//==============================================================================
// SequencerStep
//==============================================================================

struct SequencerStep {
    int sampleSlot = -1;            // 0-25 (A-Z), -1 = empty
    bool active = false;
    uint8_t velocity = 127;
    float probability = 1.0f;       // 0.0 - 1.0
    uint8_t microTiming = 0;        // -64 to +63 (1/64th steps)
    uint16_t noteLength = 1000;     // In samples
};

//==============================================================================
// Pattern
//==============================================================================

struct Pattern {
    std::array<SequencerStep, NUM_STEPS> steps;
    int length = NUM_STEPS;
    int swing = 0;                  // 0-100%
};

//==============================================================================
// Track
//==============================================================================

struct Track {
    std::array<Sample, NUM_SAMPLE_SLOTS> samples;
    std::array<Pattern, 4> patterns;    // 4 patterns per track
    int currentPattern = 0;
    float volume = 0.8f;
    float pan = 0.0f;
    bool muted = false;
    bool solo = false;
};

//==============================================================================
// Scene
//==============================================================================

struct Scene {
    std::string name;
    std::array<Pattern, NUM_TRACKS> trackPatterns;  // One pattern per track
    std::array<int, NUM_TRACKS> trackPatternIdx;    // Which pattern for each track
};

//==============================================================================
// Project
//==============================================================================

struct Project {
    std::string name;
    std::array<Scene, NUM_SCENES> scenes;
    int currentScene = 0;
    int bpm = 120;
    float swing = 0.0f;
    SyncSource syncSource = SyncSource::Internal;
    int midiChannel = 1;
};

//==============================================================================
// PlaybackState (for real-time audio thread)
//==============================================================================

struct PlaybackState {
    int sampleSlot = -1;
    int position = 0;              // Current playback position
    int loopStart = 0;
    int loopEnd = 0;
    float pitchRatio = 1.0f;
    float velocity = 1.0f;
    float pan = 0.0f;
    float volume = 1.0f;
    bool active = false;
    bool loop = false;
    float positionFrac = 0.0f;     // Sub-sample position for pitch shifting
};

```


## Key Handler
```
// include/KeyboardHandler.h
#pragma once

#include "types.h"
#include <linux/input.h>
#include <atomic>
#include <functional>
#include <array>

struct KeyEvent {
    bool pressed;
    int keyCode;
    uint32_t timestamp;
};

class KeyboardHandler {
public:
    using KeyCallback = std::function<void(int keyCode, bool pressed)>;
    
    KeyboardHandler();
    ~KeyboardHandler();
    
    bool init(const char* devicePath = "/dev/input/event0");
    void processEvents();
    
    void setKeyCallback(KeyCallback callback);
    bool isKeyDown(int keyCode) const;
    bool wasKeyPressed(int keyCode) const;  // Edge trigger
    bool wasKeyReleased(int keyCode) const;  // Edge trigger
    
    void clearKeyStates();
    
    // Key mapping helpers
    static int letterToSlot(char letter);     // 'A' -> 0, 'B' -> 1, etc.
    static char slotToLetter(int slot);       // 0 -> 'A', 1 -> 'B', etc.
    static int numberKeyToValue(int keyCode); // KEY_1 -> 1, KEY_0 -> 0
    
    // Modifier states
    bool shift() const { return isKeyDown(KEY_LEFTSHIFT) || isKeyDown(KEY_RIGHTSHIFT); }
    bool ctrl() const { return isKeyDown(KEY_LEFTCTRL) || isKeyDown(KEY_RIGHTCTRL); }
    bool alt() const { return isKeyDown(KEY_LEFTALT) || isKeyDown(KEY_RIGHTALT); }
    bool altGr() const { return isKeyDown(KEY_RIGHTALT); }
    
private:
    int fd_ = -1;
    std::array<std::atomic<bool>, KEY_CNT> keyStates_;
    std::array<bool, KEY_CNT> prevKeyStates_;
    KeyCallback keyCallback_;
};

// Key codes we care about (from linux/input.h)
// KEY_A to KEY_Z = 30 to 55
// KEY_0 to KEY_9 = 11 to 21
// KEY_SPACE = 57
// KEY_ENTER = 28
// KEY_ESC = 1
// KEY_TAB = 15
// KEY_CAPSLOCK = 58
// KEY_LEFTSHIFT = 42, KEY_RIGHTSHIFT = 54
// KEY_LEFTCTRL = 29, KEY_RIGHTCTRL = 97
// KEY_LEFTALT = 56, KEY_RIGHTALT = 100
// KEY_BACKSPACE = 14
// KEY_F1 to KEY_F12 = 59 to 68
// KEY_UP = 103, KEY_DOWN = 108, KEY_LEFT = 105, KEY_RIGHT = 106
// KEY_HOME = 102, KEY_END = 107
// KEY_PAGEDOWN = 109, KEY_PAGEUP = 104

```
```
// src/KeyboardHandler.cpp
#include "KeyboardHandler.h"
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <cstring>
#include <iostream>

KeyboardHandler::KeyboardHandler() {
    keyStates_.fill(false);
    prevKeyStates_.fill(false);
}

KeyboardHandler::~KeyboardHandler() {
    if (fd_ >= 0) close(fd_);
}

bool KeyboardHandler::init(const char* devicePath) {
    fd_ = open(devicePath, O_RDONLY | O_NONBLOCK);
    if (fd_ < 0) {
        std::cerr << "Failed to open keyboard: " << strerror(errno) << std::endl;
        return false;
    }
    
    // Set key callback for real-time notifications
    return true;
}

void KeyboardHandler::processEvents() {
    if (fd_ < 0) return;
    
    struct input_event ev;
    ssize_t bytesRead;
    
    while ((bytesRead = read(fd_, &ev, sizeof(ev))) > 0) {
        if (ev.type == EV_KEY) {
            if (ev.code < KEY_CNT) {
                prevKeyStates_[ev.code] = keyStates_[ev.code].load();
                keyStates_[ev.code].store(ev.value != 0);
                
                if (keyCallback_ && (ev.value == 1 || ev.value == 0)) {
                    keyCallback_(ev.code, ev.value != 0);
                }
            }
        }
    }
}

void KeyboardHandler::setKeyCallback(KeyCallback callback) {
    keyCallback_ = std::move(callback);
}

bool KeyboardHandler::isKeyDown(int keyCode) const {
    if (keyCode < 0 || keyCode >= KEY_CNT) return false;
    return keyStates_[keyCode].load();
}

bool KeyboardHandler::wasKeyPressed(int keyCode) const {
    if (keyCode < 0 || keyCode >= KEY_CNT) return false;
    return keyStates_[keyCode].load() && !prevKeyStates_[keyCode];
}

bool KeyboardHandler::wasKeyReleased(int keyCode) const {
    if (keyCode < 0 || keyCode >= KEY_CNT) return false;
    return !keyStates_[keyCode].load() && prevKeyStates_[keyCode];
}

void KeyboardHandler::clearKeyStates() {
    keyStates_.fill(false);
    prevKeyStates_.fill(false);
}

int KeyboardHandler::letterToSlot(char letter) {
    char upper = toupper(letter);
    if (upper >= 'A' && upper <= 'Z') {
        return upper - 'A';
    }
    return -1;
}

char KeyboardHandler::slotToLetter(int slot) {
    if (slot >= 0 && slot < 26) {
        return 'A' + slot;
    }
    return '?';
}

int KeyboardHandler::numberKeyToValue(int keyCode) {
    switch (keyCode) {
        case KEY_0: return 0;
        case KEY_1: return 1;
        case KEY_2: return 2;
        case KEY_3: return 3;
        case KEY_4: return 4;
        case KEY_5: return 5;
        case KEY_6: return 6;
        case KEY_7: return 7;
        case KEY_8: return 8;
        case KEY_9: return 9;
        default: return -1;
    }
}
```
## Sample Manager
```
// include/SampleManager.h
#pragma once

#include "types.h"
#include <memory>
#include <shared_mutex>

class SampleManager {
public:
    SampleManager();
    ~SampleManager();
    
    // Loading samples
    bool loadSample(int trackIdx, int slotIdx, const std::string& path);
    bool loadSampleFromBuffer(int trackIdx, int slotIdx, const float* buffer, 
                              int numSamples, int sampleRate, const std::string& name = "");
    
    // Sample access (thread-safe)
    const Sample* getSample(int trackIdx, int slotIdx) const;
    Sample* getSample(int trackIdx, int slotIdx);
    
    // Sample manipulation
    void clearSample(int trackIdx, int slotIdx);
    void setSampleParams(int trackIdx, int slotIdx, float start, float end, 
                         float pitch, float velocity, float pan);
    
    // Utility
    int getSampleLength(int trackIdx, int slotIdx) const;
    bool isSampleLoaded(int trackIdx, int slotIdx) const;
    
private:
    std::array<std::array<Sample, NUM_SAMPLE_SLOTS>, NUM_TRACKS> samples_;
    mutable std::shared_mutex mutex_;
};

//==============================================================================
// Implementation
//==============================================================================

inline const Sample* SampleManager::getSample(int trackIdx, int slotIdx) const {
    if (trackIdx < 0 || trackIdx >= NUM_TRACKS || 
        slotIdx < 0 || slotIdx >= NUM_SAMPLE_SLOTS) {
        return nullptr;
    }
    std::shared_lock lock(mutex_);
    return &samples_[trackIdx][slotIdx];
}

inline Sample* SampleManager::getSample(int trackIdx, int slotIdx) {
    if (trackIdx < 0 || trackIdx >= NUM_TRACKS || 
        slotIdx < 0 || slotIdx >= NUM_SAMPLE_SLOTS) {
        return nullptr;
    }
    std::unique_lock lock(mutex_);
    return &samples_[trackIdx][slotIdx];
}

inline int SampleManager::getSampleLength(int trackIdx, int slotIdx) const {
    auto* sample = getSample(trackIdx, slotIdx);
    return sample ? sample->length : 0;
}

inline bool SampleManager::isSampleLoaded(int trackIdx, int slotIdx) const {
    auto* sample = getSample(trackIdx, slotIdx);
    return sample && !sample->empty();
}
```
```
// src/SampleManager.cpp
#include "SampleManager.h"
#include <fstream>
#include <cmath>
#include <algorithm>

SampleManager::SampleManager() {
    // Pre-allocate minimal sample buffers if needed
}

SampleManager::~SampleManager() {
    // Cleanup handled by vector destructors
}

bool SampleManager::loadSample(int trackIdx, int slotIdx, const std::string& path) {
    auto* sample = getSample(trackIdx, slotIdx);
    if (!sample) return false;
    
    // Simple WAV loader (16-bit stereo)
    std::ifstream file(path, std::ios::binary);
    if (!file) return false;
    
    // Read WAV header
    char riff[4];
    file.read(riff, 4);
    if (std::string(riff, 4) != "RIFF") return false;
    
    file.ignore(4); // file size
    
    char wave[4];
    file.read(wave, 4);
    if (std::string(wave, 4) != "WAVE") return false;
    
    // Find data chunk
    char chunkId[4];
    int chunkSize = 0;
    while (file.read(chunkId, 4)) {
        file.read(reinterpret_cast<char*>(&chunkSize), 4);
        if (std::string(chunkId, 4) == "data") break;
        file.ignore(chunkSize);
        // Pad to word boundary
        if (chunkSize % 2) file.ignore(1);
    }
    
    if (!file) return false;
    
    // Read audio data (16-bit stereo assumed)
    int numSamples = chunkSize / 4; // 2 channels * 2 bytes per sample
    sample->audio.resize(numSamples);
    
    int16_t left, right;
    for (int i = 0; i < numSamples && file; ++i) {
        file.read(reinterpret_cast<char*>(&left), 2);
        file.read(reinterpret_cast<char*>(&right), 2);
        // Convert to float and normalize
        sample->audio[i * 2] = left / 32768.0f;
        sample->audio[i * 2 + 1] = right / 32768.0f;
    }
    
    sample->length = numSamples;
    sample->sampleRate = SAMPLE_RATE;
    sample->name = path;
    sample->loopStart = 0;
    sample->loopEnd = numSamples;
    sample->loop = false;
    sample->startPoint = 0.0f;
    sample->endPoint = 1.0f;
    sample->pitch = 0.0f;
    sample->velocity = 1.0f;
    sample->pan = 0.0f;
    
    return true;
}

bool SampleManager::loadSampleFromBuffer(int trackIdx, int slotIdx, 
                                         const float* buffer, int numSamples,
                                         int sampleRate, const std::string& name) {
    auto* sample = getSample(trackIdx, slotIdx);
    if (!sample) return false;
    
    sample->audio.assign(buffer, buffer + numSamples);
    sample->length = numSamples;
    sample->sampleRate = sampleRate;
    sample->name = name;
    sample->loopStart = 0;
    sample->loopEnd = numSamples;
    sample->loop = false;
    sample->startPoint = 0.0f;
    sample->endPoint = 1.0f;
    sample->pitch = 0.0f;
    sample->velocity = 1.0f;
    sample->pan = 0.0f;
    
    return true;
}

void SampleManager::clearSample(int trackIdx, int slotIdx) {
    auto* sample = getSample(trackIdx, slotIdx);
    if (sample) sample->clear();
}

void SampleManager::setSampleParams(int trackIdx, int slotIdx, float start, 
                                     float end, float pitch, float velocity, float pan) {
    auto* sample = getSample(trackIdx, slotIdx);
    if (!sample) return;
    
    sample->startPoint = std::clamp(start, 0.0f, 1.0f);
    sample->endPoint = std::clamp(end, 0.0f, 1.0f);
    sample->pitch = pitch;
    sample->velocity = velocity;
    sample->pan = std::clamp(pan, -1.0f, 1.0f);
}
```

## Sequencer
```
// include/Sequencer.h
#pragma once

#include "types.h"
#include <array>
#include <atomic>
#include <functional>

class Sequencer {
public:
    using StepCallback = std::function<void(int trackIdx, int step, const SequencerStep& stepData)>;
    
    Sequencer();
    
    // Transport
    void play();
    void stop();
    void record();
    void togglePlay();
    void toggleRecord();
    
    PlayState getState() const { return state_; }
    bool isPlaying() const { return state_ == PlayState::Playing || state_ == PlayState::Recording; }
    bool isRecording() const { return state_ == PlayState::Recording; }
    
    // Tempo
    void setBpm(float bpm);
    float getBpm() const { return bpm_.load(); }
    void tapTempo();
    
    // Position
    void setStep(int trackIdx, int step);
    int getStep(int trackIdx) const;
    int getCurrentStep() const { return currentStep_.load(); }
    void advanceStep();
    
    // Pattern
    void setPattern(int trackIdx, int patternIdx);
    Pattern* getPattern(int trackIdx);
    const Pattern* getPattern(int trackIdx) const;
    int getPatternLength(int trackIdx) const;
    
    // Steps
    void setStepData(int trackIdx, int stepIdx, const SequencerStep& step);
    SequencerStep* getStepData(int trackIdx, int stepIdx);
    void clearStep(int trackIdx, int stepIdx);
    
    // Recording
    void recordNote(int trackIdx, int slotIdx, int velocity = 127);
    
    // Callbacks
    void setStepCallback(StepCallback callback) { stepCallback_ = std::move(callback); }
    
    // Swing
    void setSwing(float amount) { swing_ = std::clamp(amount, 0.0f, 1.0f); }
    float getSwing() const { return swing_.load(); }
    
    // Quantization
    void setStepLength(int samples) { stepLengthSamples_ = samples; }
    int getStepLengthSamples() const { return stepLengthSamples_.load(); }
    
    // Calculate step position accounting for swing
    float getSwingOffset(int step) const;
    
private:
    void updateStepLength();
    
    std::array<std::array<Pattern, NUM_TRACKS>, 1> patterns_; // Simplified: 1 pattern per track for now
    std::array<std::atomic<int>, NUM_TRACKS> currentSteps_;
    std::atomic<int> currentStep_ = 0;
    std::atomic<PlayState> state_ = {PlayState::Stopped};
    std::atomic<float> bpm_ = {120.0f};
    std::atomic<float> swing_ = {0.0f};
    std::atomic<int> stepLengthSamples_ = {SAMPLE_RATE * 60 / 120 / 4}; // Quarter note at 120 BPM
    std::atomic<uint32_t> lastTapTime_ = {0};
    float tapTempoBuffer_[4] = {0};
    int tapTempoIndex_ = 0;
    
    StepCallback stepCallback_;
};

//==============================================================================
// Implementation
//==============================================================================

inline float Sequencer::getSwingOffset(int step) const {
    float swing = swing_.load();
    if (swing <= 0.0f) return 0.0f;
    
    // Swing affects even steps (off-beats)
    if (step % 2 == 1) {
        float swingAmount = swing * 0.5f; // Max 50% of step length
        return swingAmount * static_cast<float>(stepLengthSamples_.load());
    }
    return 0.0f;
}

inline void Sequencer::setStep(int trackIdx, int step) {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        currentSteps_[trackIdx].store(step % NUM_STEPS);
    }
}

inline int Sequencer::getStep(int trackIdx) const {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return currentSteps_[trackIdx].load();
    }
    return 0;
}

inline Pattern* Sequencer::getPattern(int trackIdx) {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return &patterns_[0][trackIdx]; // Simplified single pattern
    }
    return nullptr;
}

inline const Pattern* Sequencer::getPattern(int trackIdx) const {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return &patterns_[0][trackIdx];
    }
    return nullptr;
}

inline int Sequencer::getPatternLength(int trackIdx) const {
    auto* pattern = getPattern(trackIdx);
    return pattern ? pattern->length : 0;
}

inline SequencerStep* Sequencer::getStepData(int trackIdx, int stepIdx) {
    auto* pattern = getPattern(trackIdx);
    if (pattern && stepIdx >= 0 && stepIdx < NUM_STEPS) {
        return &pattern->steps[stepIdx];
    }
    return nullptr;
}
```
```
// src/Sequencer.cpp
#include "Sequencer.h"
#include <cmath>
#include <algorithm>
#include <cstring>

Sequencer::Sequencer() {
    currentSteps_.fill(0);
}

void Sequencer::play() {
    state_ = PlayState::Playing;
}

void Sequencer::stop() {
    state_ = PlayState::Stopped;
    currentStep_.store(0);
    currentSteps_.fill(0);
}

void Sequencer::record() {
    state_ = PlayState::Recording;
}

void Sequencer::togglePlay() {
    if (isPlaying()) {
        stop();
    } else {
        play();
    }
}

void Sequencer::toggleRecord() {
    if (isRecording()) {
        play(); // Keep playing, just stop recording
    } else {
        record();
    }
}

void Sequencer::setBpm(float bpm) {
    bpm_.store(std::clamp(bpm, 20.0f, 300.0f));
    updateStepLength();
}

void Sequencer::tapTempo() {
    uint32_t now = getCurrentTimeMs();
    uint32_t elapsed = now - lastTapTime_.load();
    
    if (elapsed > 2000) {
        // Reset if too long between taps
        tapTempoIndex_ = 0;
    } else if (tapTempoIndex_ < 4) {
        tapTempoBuffer_[tapTempoIndex_++] = static_cast<float>(elapsed);
    } else {
        // Shift and add
        for (int i = 0; i < 3; ++i) {
            tapTempoBuffer_[i] = tapTempoBuffer_[i + 1];
        }
        tapTempoBuffer_[3] = static_cast<float>(elapsed);
    }
    
    lastTapTime_.store(now);
    
    if (tapTempoIndex_ >= 2) {
        // Calculate average interval
        float avg = 0;
        for (int i = 0; i < tapTempoIndex_; ++i) {
            avg += tapTempoBuffer_[i];
        }
        avg /= tapTempoIndex_;
        
        // Convert to BPM (assuming 16th notes, 4 taps per beat)
        float newBpm = 240000.0f / avg;
        setBpm(newBpm);
    }
}

void Sequencer::updateStepLength() {
    // 16th notes: samples per beat / 4
    float samplesPerBeat = static_cast<float>(SAMPLE_RATE * 60) / bpm_.load();
    stepLengthSamples_.store(static_cast<int>(samplesPerBeat / 4.0f));
}

void Sequencer::advanceStep() {
    int step = (currentStep_.load() + 1) % NUM_STEPS;
    currentStep_.store(step);
    
    // Advance all tracks
    for (int t = 0; t < NUM_TRACKS; ++t) {
        currentSteps_[t].store(step);
        
        // Fire step callback
        auto* pattern = getPattern(t);
        if (pattern && stepCallback_) {
            const auto& stepData = pattern->steps[step];
            if (stepData.active) {
                stepCallback_(t, step, stepData);
            }
        }
    }
}

void Sequencer::setPattern(int trackIdx, int patternIdx) {
    // Simplified: patternIdx is ignored for now
    (void)trackIdx;
    (void)patternIdx;
}

void Sequencer::setStepData(int trackIdx, int stepIdx, const SequencerStep& step) {
    auto* data = getStepData(trackIdx, stepIdx);
    if (data) {
        *data = step;
    }
}

void Sequencer::clearStep(int trackIdx, int stepIdx) {
    auto* data = getStepData(trackIdx, stepIdx);
    if (data) {
        data->active = false;
        data->sampleSlot = -1;
    }
}

void Sequencer::recordNote(int trackIdx, int slotIdx, int velocity) {
    if (!isRecording()) return;
    
    int step = currentStep_.load();
    SequencerStep stepData;
    stepData.active = true;
    stepData.sampleSlot = slotIdx;
    stepData.velocity = velocity;
    stepData.probability = 1.0f;
    stepData.microTiming = 0;
    
    setStepData(trackIdx, step, stepData);
}
```

## Mixer
```
// include/Mixer.h
#pragma once

#include "types.h"
#include <array>
#include <atomic>
#include <mutex>

class Mixer {
public:
    Mixer();
    
    // Per-track controls
    void setTrackVolume(int trackIdx, float volume);
    float getTrackVolume(int trackIdx) const;
    
    void setTrackPan(int trackIdx, float pan);
    float getTrackPan(int trackIdx) const;
    
    void setTrackMute(int trackIdx, bool mute);
    bool isTrackMuted(int trackIdx) const;
    
    void setTrackSolo(int trackIdx, bool solo);
    bool isTrackSolo(int trackIdx) const;
    
    // Master
    void setMasterVolume(float volume);
    float getMasterVolume() const;
    
    // Processing
    void process(float** outputs, int numSamples);
    void mixTrack(int trackIdx, const float* trackBuffer, float* output, int numSamples);
    
    // Voice management
    void startVoice(int trackIdx, int slotIdx);
    void stopVoice(int trackIdx);
    int getActiveVoices(int trackIdx) const;
    
    // Get output buffer for a track (for recording/export)
    const float* getTrackOutput(int trackIdx) const;
    
private:
    struct TrackMix {
        std::atomic<float> volume{0.8f};
        std::atomic<float> pan{0.0f};
        std::atomic<bool> muted{false};
        std::atomic<bool> solo{false};
    };
    
    struct Voice {
        int trackIdx = -1;
        int slotIdx = -1;
        int position = 0;
        float positionFrac = 0.0f;
        float pitchRatio = 1.0f;
        float velocity = 1.0f;
        float volume = 1.0f;
        float pan = 0.0f;
        bool active = false;
        bool looping = false;
        int loopStart = 0;
        int loopEnd = 0;
    };
    
    std::array<TrackMix, NUM_TRACKS> tracks_;
    std::atomic<float> masterVolume_{1.0f};
    
    // Voice pool (6 tracks * 8 voices each = 48 simultaneous voices)
    static constexpr int MAX_VOICES_PER_TRACK = 8;
    static constexpr int MAX_VOICES = NUM_TRACKS * MAX_VOICES_PER_TRACK;
    std::array<Voice, MAX_VOICES> voices_;
    std::mutex voiceMutex_;
    
    // Track output buffers (for monitoring/recording)
    std::array<std::vector<float>, NUM_TRACKS> trackBuffers_;
    
    // Sample manager reference (set externally)
    class SampleManager* sampleManager_ = nullptr;
    
    bool hasSolo() const;
    Voice* findFreeVoice(int trackIdx);
};

// Inline implementations for frequently called methods
inline void Mixer::setTrackVolume(int trackIdx, float volume) {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        tracks_[trackIdx].volume.store(std::clamp(volume, 0.0f, 2.0f));
    }
}

inline float Mixer::getTrackVolume(int trackIdx) const {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return tracks_[trackIdx].volume.load();
    }
    return 0.0f;
}

inline void Mixer::setTrackPan(int trackIdx, float pan) {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        tracks_[trackIdx].pan.store(std::clamp(pan, -1.0f, 1.0f));
    }
}

inline float Mixer::getTrackPan(int trackIdx) const {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return tracks_[trackIdx].pan.load();
    }
    return 0.0f;
}

inline void Mixer::setTrackMute(int trackIdx, bool mute) {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        tracks_[trackIdx].muted.store(mute);
    }
}

inline bool Mixer::isTrackMuted(int trackIdx) const {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return tracks_[trackIdx].muted.load();
    }
    return false;
}

inline void Mixer::setTrackSolo(int trackIdx, bool solo) {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        tracks_[trackIdx].solo.store(solo);
    }
}

inline bool Mixer::isTrackSolo(int trackIdx) const {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return tracks_[trackIdx].solo.load();
    }
    return false;
}

inline void Mixer::setMasterVolume(float volume) {
    masterVolume_.store(std::clamp(volume, 0.0f, 2.0f));
}

inline float Mixer::getMasterVolume() const {
    return masterVolume_.load();
}
```

```
// src/Mixer.cpp
#include "Mixer.h"
#include "SampleManager.h"
#include <cmath>
#include <algorithm>
#include <cstring>

Mixer::Mixer() {
    for (auto& buffer : trackBuffers_) {
        buffer.resize(1024); // Initial size, will resize as needed
    }
}

bool Mixer::hasSolo() const {
    for (const auto& track : tracks_) {
        if (track.solo.load()) return true;
    }
    return false;
}

Mixer::Voice* Mixer::findFreeVoice(int trackIdx) {
    // Simple first-fit voice allocation
    for (auto& voice : voices_) {
        if (!voice.active) {
            voice.trackIdx = trackIdx;
            return &voice;
        }
    }
    return nullptr;
}

void Mixer::startVoice(int trackIdx, int slotIdx) {
    if (!sampleManager_ || trackIdx < 0 || trackIdx >= NUM_TRACKS) return;
    
    const auto* sample = sampleManager_->getSample(trackIdx, slotIdx);
    if (!sample || sample->empty()) return;
    
    std::lock_guard<std::mutex> lock(voiceMutex_);
    
    Voice* voice = findFreeVoice(trackIdx);
    if (!voice) return; // No free voice
    
    voice->slotIdx = slotIdx;
    voice->position = static_cast<int>(sample->startPoint * sample->length);
    voice->positionFrac = 0.0f;
    voice->pitchRatio = std::pow(2.0f, sample->pitch / 12.0f);
    voice->velocity = sample->velocity;
    voice->volume = 1.0f;
    voice->pan = sample->pan;
    voice->active = true;
    voice->looping = sample->loop;
    voice->loopStart = static_cast<int>(sample->startPoint * sample->length);
    voice->loopEnd = static_cast<int>(sample->endPoint * sample->length);
}

void Mixer::stopVoice(int trackIdx) {
    std::lock_guard<std::mutex> lock(voiceMutex_);
    for (auto& voice : voices_) {
        if (voice.active && voice.trackIdx == trackIdx) {
            voice.active = false;
        }
    }
}

int Mixer::getActiveVoices(int trackIdx) const {
    int count = 0;
    for (const auto& voice : voices_) {
        if (voice.active && voice.trackIdx == trackIdx) {
            ++count;
        }
    }
    return count;
}

const float* Mixer::getTrackOutput(int trackIdx) const {
    if (trackIdx >= 0 && trackIdx < NUM_TRACKS) {
        return trackBuffers_[trackIdx].data();
    }
    return nullptr;
}

void Mixer::process(float** outputs, int numSamples) {
    // Ensure buffers are sized correctly
    for (auto& buffer : trackBuffers_) {
        if (static_cast<int>(buffer.size()) < numSamples * 2) {
            buffer.resize(numSamples * 2);
        }
    }
    
    // Clear track buffers
    for (auto& buffer : trackBuffers_) {
        std::fill(buffer.begin(), buffer.begin() + numSamples * 2, 0.0f);
    }
    
    // Process all voices
    std::lock_guard<std::mutex> lock(voiceMutex_);
    
    if (!sampleManager_) return;
    
    for (auto& voice : voices_) {
        if (!voice.active) continue;
        
        const auto* sample = sampleManager_->getSample(voice.trackIdx, voice.slotIdx);
        if (!sample || sample->empty()) {
            voice.active = false;
            continue;
        }
        
        // Get track settings
        const auto& track = tracks_[voice.trackIdx];
        bool muted = track.muted.load();
        bool solo = track.solo.load();
        
        // Skip if muted and no solo active
        if (muted && !hasSolo()) continue;
        if (hasSolo() && !solo) continue;
        
        float trackVol = track.volume.load();
        float trackPan = track.pan.load();
        
        // Calculate pan gains
        float panAngle = (trackPan + 1.0f) * 0.5f * (M_PI / 2.0f); // 0 to PI/2
        float panGainL = std::cos(panAngle);
        float panGainR = std::sin(panAngle);
        
        // Get track buffer
        auto& trackBuffer = trackBuffers_[voice.trackIdx];
        
        for (int i = 0; i < numSamples; ++i) {
            if (!voice.active) break;
            
            // Interpolated sample playback
            int posInt = voice.position;
            float posFrac = voice.positionFrac;
            
            // Check bounds
            if (posInt >= sample->length || posInt >= voice.loopEnd) {
                if (voice.looping && voice.loopStart < voice.loopEnd) {
                    voice.position = voice.loopStart;
                    posInt = voice.position;
                    posFrac = 0.0f;
                } else {
                    voice.active = false;
                    break;
                }
            }
            
            // Read sample with linear interpolation
            float sampleL, sampleR;
            int nextPos = std::min(posInt + 1, sample->length - 1);
            
            if (posInt < sample->length) {
                sampleL = sample->audio[posInt * 2] + posFrac * 
                          (sample->audio[nextPos * 2] - sample->audio[posInt * 2]);
                sampleR = sample->audio[posInt * 2 + 1] + posFrac * 
                          (sample->audio[nextPos * 2 + 1] - sample->audio[posInt * 2 + 1]);
            } else {
                sampleL = sampleR = 0.0f;
            }
            
            // Apply gains
            float outL = sampleL * panGainL * voice.velocity * voice.volume * trackVol;
            float outR = sampleR * panGainR * voice.velocity * voice.volume * trackVol;
            
            // Add to track buffer
            trackBuffer[i * 2] += outL;
            trackBuffer[i * 2 + 1] += outR;
            
            // Advance position
            voice.positionFrac += voice.pitchRatio;
            while (voice.positionFrac >= 1.0f) {
                voice.positionFrac -= 1.0f;
                ++voice.position;
            }
        }
    }
    
    // Mix all tracks to output
    float masterVol = masterVolume_.load();
    bool anySolo = hasSolo();
    
    for (int trackIdx = 0; trackIdx < NUM_TRACKS; ++trackIdx) {
        const auto& track = tracks_[trackIdx];
        const auto& buffer = trackBuffers_[trackIdx];
        
        bool shouldMix = true;
        if (anySolo) {
            shouldMix = track.solo.load();
        } else if (track.muted.load()) {
            shouldMix = false;
        }
        
        if (shouldMix) {
            float trackVol = track.volume.load();
            for (int i = 0; i < numSamples * 2; ++i) {
                outputs[0][i] += buffer[i] * masterVol; // Left
                outputs[1][i] += buffer[i] * masterVol; // Right (mono for now, stereo later)
            }
        }
    }
    
    // Soft clip to prevent harsh distortion
    for (int i = 0; i < numSamples * 2; ++i) {
        float s = outputs[0][i];
        if (s > 1.0f) {
            outputs[0][i] = 1.0f - std::exp(-(s - 1.0f));
        } else if (s < -1.0f) {
            outputs[0][i] = -1.0f + std::exp(-(-s - 1.0f));
        }
    }
}
```

## Mode Manager
```
// include/ModeManager.h
#pragma once

#include "types.h"
#include <functional>

class KeyboardHandler;
class Sequencer;
class Mixer;
class SampleManager;
class UIManager;

class ModeManager {
public:
    ModeManager(KeyboardHandler& keyboard, Sequencer& sequencer, 
                Mixer& mixer, SampleManager& samples, UIManager& ui);
    
    void processInput();
    
    Mode getCurrentMode() const { return currentMode_; }
    void setMode(Mode mode);
    
    int getSelectedTrack() const { return selectedTrack_; }
    int getSelectedSlot() const { return selectedSlot_; }
    void setSelectedTrack(int track) { selectedTrack_ = std::clamp(track, 0, NUM_TRACKS - 1); }
    void setSelectedSlot(int slot) { selectedSlot_ = std::clamp(slot, 0, NUM_SAMPLE_SLOTS - 1); }
    
    int getSelectedStep() const { return selectedStep_; }
    void setSelectedStep(int step) { selectedStep_ = std::clamp(step, 0, NUM_STEPS - 1); }
    
    void triggerSample(int slot);
    void update(); // Called from main loop
    
private:
    // Mode-specific handlers
    void handlePerformanceMode(int keyCode, bool pressed);
    void handleProjectMode(int keyCode, bool pressed);
    void handleSceneMode(int keyCode, bool pressed);
    void handleTrackMode(int keyCode, bool pressed);
    void handleSequencerMode(int keyCode, bool pressed);
    void handleMixerMode(int keyCode, bool pressed);
    void handleSampleEditMode(int keyCode, bool pressed);
    void handleSettingsMode(int keyCode, bool pressed);
    
    // Helper methods
    void loadProject(int projectIdx);
    void loadScene(int sceneIdx);
    void loadTrack(int trackIdx);
    
    // Members
    Mode currentMode_ = Mode::Performance;
    KeyboardHandler& keyboard_;
    Sequencer& sequencer_;
    Mixer& mixer_;
    SampleManager& samples_;
    UIManager& ui_;
    
    int selectedTrack_ = 0;
    int selectedSlot_ = 0;
    int selectedStep_ = 0;
    
    Project currentProject_;
    int currentProjectIdx_ = 0;
    int currentSceneIdx_ = 0;
    
    // For number key selection
    int selectionAccumulator_ = 0;
    uint32_t lastSelectionTime_ = 0;
    static constexpr uint32_t SELECTION_TIMEOUT_MS = 500;
};
```
```
// src/ModeManager.cpp
#include "ModeManager.h"
#include "KeyboardHandler.h"
#include "Sequencer.h"
#include "Mixer.h"
#include "SampleManager.h"
#include "UIManager.h"
#include <cctype>
#include <iostream>

ModeManager::ModeManager(KeyboardHandler& keyboard, Sequencer& sequencer,
                         Mixer& mixer, SampleManager& samples, UIManager& ui)
    : keyboard_(keyboard)
    , sequencer_(sequencer)
    , mixer_(mixer)
    , samples_(samples)
    , ui_(ui)
{
    // Set up keyboard callback
    keyboard_.setKeyCallback([this](int keyCode, bool pressed) {
        if (pressed) {
            this->processKeyDown(keyCode);
        }
    });
}

void ModeManager::processInput() {
    keyboard_.processEvents();
}

void ModeManager::processKeyDown(int keyCode) {
    switch (currentMode_) {
        case Mode::Performance:    handlePerformanceMode(keyCode, true); break;
        case Mode::ProjectSelect:  handleProjectMode(keyCode, true); break;
        case Mode::SceneSelect:    handleSceneMode(keyCode, true); break;
        case Mode::TrackSelect:    handleTrackMode(keyCode, true); break;
        case Mode::Sequencer:      handleSequencerMode(keyCode, true); break;
        case Mode::Mixer:          handleMixerMode(keyCode, true); break;
        case Mode::SampleEdit:     handleSampleEditMode(keyCode, true); break;
        case Mode::Settings:       handleSettingsMode(keyCode, true); break;
    }
}

void ModeManager::setMode(Mode mode) {
    if (currentMode_ != mode) {
        currentMode_ = mode;
        ui_.updateModeDisplay(mode);
    }
}

void ModeManager::triggerSample(int slot) {
    if (slot >= 0 && slot < NUM_SAMPLE_SLOTS) {
        selectedSlot_ = slot;
        mixer_.startVoice(selectedTrack_, slot);
        ui_.showSampleTriggered(selectedTrack_, slot);
    }
}

void ModeManager::handlePerformanceMode(int keyCode, bool pressed) {
    (void)pressed;
    
    // Letter keys (A-Z) - trigger samples
    if (keyCode >= KEY_A && keyCode <= KEY_Z) {
        int slot = keyCode - KEY_A;
        triggerSample(slot);
        return;
    }
    
    // Space - Play/Pause
    if (keyCode == KEY_SPACE) {
        if (keyboard_.shift()) {
            sequencer_.toggleRecord();
        } else {
            sequencer_.togglePlay();
        }
        return;
    }
    
    // Arrow keys - Navigate
    if (keyCode == KEY_LEFT) {
        if (keyboard_.alt()) {
            selectedSlot_ = (selectedSlot_ - 10 + NUM_SAMPLE_SLOTS) % NUM_SAMPLE_SLOTS;
        } else {
            selectedSlot_ = (selectedSlot_ - 1 + NUM_SAMPLE_SLOTS) % NUM_SAMPLE_SLOTS;
        }
        ui_.updateSelection(selectedTrack_, selectedSlot_);
        return;
    }
    if (keyCode == KEY_RIGHT) {
        if (keyboard_.alt()) {
            selectedSlot_ = (selectedSlot_ + 10) % NUM_SAMPLE_SLOTS;
        } else {
            selectedSlot_ = (selectedSlot_ + 1) % NUM_SAMPLE_SLOTS;
        }
        ui_.updateSelection(selectedTrack_, selectedSlot_);
        return;
    }
    if (keyCode == KEY_UP) {
        selectedTrack_ = (selectedTrack_ - 1 + NUM_TRACKS) % NUM_TRACKS;
        ui_.updateSelection(selectedTrack_, selectedSlot_);
        return;
    }
    if (keyCode == KEY_DOWN) {
        selectedTrack_ = (selectedTrack_ + 1) % NUM_TRACKS;
        ui_.updateSelection(selectedTrack_, selectedSlot_);
        return;
    }
    
    // Shift + Up/Down - Adjust BPM
    if (keyboard_.shift() && (keyCode == KEY_UP || keyCode == KEY_DOWN)) {
        float delta = (keyCode == KEY_UP) ? 5.0f : -5.0f;
        sequencer_.setBpm(sequencer_.getBpm() + delta);
        ui_.showBpm(sequencer_.getBpm());
        return;
    }
    
    // Tab - Project mode
    if (keyCode == KEY_TAB && !keyboard_.ctrl()) {
        setMode(Mode::ProjectSelect);
        return;
    }
    
    // Caps Lock - Scene mode
    if (keyCode == KEY_CAPSLOCK) {
        setMode(Mode::SceneSelect);
        return;
    }
    
    // Escape - Stop and return to performance
    if (keyCode == KEY_ESC) {
        sequencer_.stop();
        setMode(Mode::Performance);
        return;
    }
    
    // Ctrl + Letter - Mute track
    if (keyboard_.ctrl() && keyCode >= KEY_A && keyCode <= KEY_Z) {
        int slot = keyCode - KEY_A;
        // Mute/unmute based on sample presence
        if (samples_.isSampleLoaded(selectedTrack_, slot)) {
            // Toggle mute for this sample (would need sample-level mute tracking)
        }
        return;
    }
    
    // F-keys - Mode switches
    if (keyCode == KEY_F1) {
        setMode(Mode::SampleEdit);
        return;
    }
    if (keyCode == KEY_F2) {
        setMode(Mode::Sequencer);
        return;
    }
    if (keyCode == KEY_F3) {
        setMode(Mode::Mixer);
        return;
    }
    if (keyCode == KEY_F4) {
        setMode(Mode::Settings);
        return;
    }
}

void ModeManager::handleProjectMode(int keyCode, bool pressed) {
    if (!pressed) return;
    
    // Number keys - select project
    int num = KeyboardHandler::numberKeyToValue(keyCode);
    if (num >= 0) {
        loadProject(num);
        setMode(Mode::Performance);
        return;
    }
    
    // Tab or Escape - return to performance
    if (keyCode == KEY_TAB || keyCode == KEY_ESC) {
        setMode(Mode::Performance);
        return;
    }
}

void ModeManager::handleSceneMode(int keyCode, bool pressed) {
    if (!pressed) return;
    
    int num = KeyboardHandler::numberKeyToValue(keyCode);
    if (num >= 0) {
        loadScene(num);
        setMode(Mode::Performance);
        return;
    }
    
    if (keyCode == KEY_ESC || keyCode == KEY_CAPSLOCK) {
        setMode(Mode::Performance);
        return;
    }
}

void ModeManager::handleTrackMode(int keyCode, bool pressed) {
    if (!pressed) return;
    
    int num = KeyboardHandler::numberKeyToValue(keyCode);
    if (num >= 0 && num < NUM_TRACKS) {
        loadTrack(num);
        setMode(Mode::Performance);
        return;
    }
    
    if (keyCode == KEY_ESC) {
        setMode(Mode::Performance);
        return;
    }
}

void ModeManager::handleSequencerMode(int keyCode, bool pressed) {
    if (!pressed) return;
    
    // Arrow keys - move cursor
    if (keyCode == KEY_LEFT) {
        selectedStep_ = (selectedStep_ - 1 + NUM_STEPS) % NUM_STEPS;
        ui_.updateSequencerCursor(selectedTrack_, selectedStep_);
        return;
    }
    if (keyCode == KEY_RIGHT) {
        selectedStep_ = (selectedStep_ + 1) % NUM_STEPS;
        ui_.updateSequencerCursor(selectedTrack_, selectedStep_);
        return;
    }
    if (keyCode == KEY_UP) {
        selectedTrack_ = (selectedTrack_ - 1 + NUM_TRACKS) % NUM_TRACKS;
        ui_.updateSequencerCursor(selectedTrack_, selectedStep_);
        return;
    }
    if (keyCode == KEY_DOWN) {
        selectedTrack_ = (selectedTrack_ + 1) % NUM_TRACKS;
        ui_.updateSequencerCursor(selectedTrack_, selectedStep_);
        return;
    }
    
    // Letter keys - place sample at current step
    if (keyCode >= KEY_A && keyCode <= KEY_Z) {
        int slot = keyCode - KEY_A;
        SequencerStep step;
        step.active = true;
        step.sampleSlot = slot;
        step.velocity = keyboard_.shift() ? 127 : 64;
        sequencer_.setStepData(selectedTrack_, selectedStep_, step);
        ui_.updateSequencerGrid(selectedTrack_, selectedStep_, true);
        return;
    }
    
    // Backspace - clear step
    if (keyCode == KEY_BACKSPACE) {
        sequencer_.clearStep(selectedTrack_, selectedStep_);
        ui_.updateSequencerGrid(selectedTrack_, selectedStep_, false);
        return;
    }
    
    // Space - play/stop
    if (keyCode == KEY_SPACE) {
        sequencer_.togglePlay();
        return;
    }
    
    // F2 or Escape - return to performance
    if (keyCode == KEY_F2 || keyCode == KEY_ESC) {
        setMode(Mode::Performance);
        return;
    }
}

void ModeManager::handleMixerMode(int keyCode, bool pressed) {
    if (!pressed) return;
    
    // Arrow keys - select track
    if (keyCode == KEY_LEFT) {
        selectedTrack_ = (selectedTrack_ - 1 + NUM_TRACKS) % NUM_TRACKS;
        ui_.updateMixerSelection(selectedTrack_);
        return;
    }
    if (keyCode == KEY_RIGHT) {
        selectedTrack_ = (selectedTrack_ + 1) % NUM_TRACKS;
        ui_.updateMixerSelection(selectedTrack_);
        return;
    }
    
    // Shift + Up/Down - volume
    if (keyboard_.shift()) {
        if (keyCode == KEY_UP) {
            mixer_.setTrackVolume(selectedTrack_, mixer_.getTrackVolume(selectedTrack_) + 0.05f);
        } else if (keyCode == KEY_DOWN) {
            mixer_.setTrackVolume(selectedTrack_, mixer_.getTrackVolume(selectedTrack_) - 0.05f);
        } else if (keyCode == KEY_LEFT) {
            mixer_.setTrackPan(selectedTrack_, mixer_.getTrackPan(selectedTrack_) - 0.1f);
        } else if (keyCode == KEY_RIGHT) {
            mixer_.setTrackPan(selectedTrack_, mixer_.getTrackPan(selectedTrack_) + 0.1f);
        }
        ui_.updateMixerValues(selectedTrack_);
        return;
    }
    
    // M - mute, S - solo
    if (keyCode == KEY_M) {
        mixer_.setTrackMute(selectedTrack_, !mixer_.isTrackMuted(selectedTrack_));
        ui_.updateMixerValues(selectedTrack_);
        return;
    }
    if (keyCode == KEY_S) {
        mixer_.setTrackSolo(selectedTrack_, !mixer_.isTrackSolo(selectedTrack_));
        ui_.updateMixerValues(selectedTrack_);
        return;
    }
    
    // F3 or Escape
    if (keyCode == KEY_F3 || keyCode == KEY_ESC) {
        setMode(Mode::Performance);
        return;
    }
}

void ModeManager::handleSampleEditMode(int keyCode, bool pressed) {
    if (!pressed) return;
    
    // Arrow keys - adjust parameters
    if (keyboard_.shift()) {
        if (keyCode == KEY_LEFT) {
            auto* sample = samples_.getSample(selectedTrack_, selectedSlot_);
            if (sample) {
                samples_.setSampleParams(selectedTrack_, selectedSlot_,
                    sample->startPoint - 0.01f, sample->endPoint,
                    sample->pitch, sample->velocity, sample->pan);
            }
        } else if (keyCode == KEY_RIGHT) {
            auto* sample = samples_.getSample(selectedTrack_, selectedSlot_);
            if (sample) {
                samples_.setSampleParams(selectedTrack_, selectedSlot_,
                    sample->startPoint + 0.01f, sample->endPoint,
                    sample->pitch, sample->velocity, sample->pan);
            }
        } else if (keyCode == KEY_UP) {
            auto* sample = samples_.getSample(selectedTrack_, selectedSlot_);
            if (sample) {
                samples_.setSampleParams(selectedTrack_, selectedSlot_,
                    sample->startPoint, sample->endPoint,
                    sample->pitch + 1.0f, sample->velocity, sample->pan);
            }
        } else if (keyCode == KEY_DOWN) {
            auto* sample = samples_.getSample(selectedTrack_, selectedSlot_);
            if (sample) {
                samples_.setSampleParams(selectedTrack_, selectedSlot_,
                    sample->startPoint, sample->endPoint,
                    sample->pitch - 1.0f, sample->velocity, sample->pan);
            }
        }
        ui_.updateSampleEdit(selectedTrack_, selectedSlot_);
        return;
    }
    
    // Arrow keys without shift - navigate samples
    if (keyCode == KEY_LEFT) {
        selectedSlot_ = (selectedSlot_ - 1 + NUM_SAMPLE_SLOTS) % NUM_SAMPLE_SLOTS;
        ui_.updateSampleEdit(selectedTrack_, selectedSlot_);
        return;
    }
    if (keyCode == KEY_RIGHT) {
        selectedSlot_ = (selectedSlot_ + 1) % NUM_SAMPLE_SLOTS;
        ui_.updateSampleEdit(selectedTrack_, selectedSlot_);
        return;
    }
    if (keyCode == KEY_UP) {
        selectedTrack_ = (selectedTrack_ - 1 + NUM_TRACKS) % NUM_TRACKS;
        ui_.updateSampleEdit(selectedTrack_, selectedSlot_);
        return;
    }
    if (keyCode == KEY_DOWN) {
        selectedTrack_ = (selectedTrack_ + 1) % NUM_TRACKS;
        ui_.updateSampleEdit(selectedTrack_, selectedSlot_);
        return;
    }
    
    // Space - preview sample
    if (keyCode == KEY_SPACE) {
        triggerSample(selectedSlot_);
        return;
    }
    
    // F1 or Escape
    if (keyCode == KEY_F1 || keyCode == KEY_ESC) {
        setMode(Mode::Performance);
        return;
    }
}

void ModeManager::handleSettingsMode(int keyCode, bool pressed) {
    if (!pressed) return;
    
    // Arrow keys - navigate settings
    // Enter - select/change
    // Escape - return
    
    if (keyCode == KEY_ESC || keyCode == KEY_F4) {
        setMode(Mode::Performance);
        return;
    }
}

void ModeManager::loadProject(int projectIdx) {
    // Load project from storage (would implement file I/O)
    currentProjectIdx_ = projectIdx;
    ui_.showMessage("Loading Project " + std::to_string(projectIdx));
}

void ModeManager::loadScene(int sceneIdx) {
    currentSceneIdx_ = sceneIdx;
    currentProject_.currentScene = sceneIdx;
    ui_.showMessage("Loading Scene " + std::to_string(sceneIdx));
}

void ModeManager::loadTrack(int trackIdx) {
    selectedTrack_ = trackIdx;
    ui_.showMessage("Selected Track " + std::to_string(trackIdx + 1));
}

void ModeManager::update() {
    // Periodic updates (OLED refresh, etc.)
    ui_.refresh();
}
```

UI Manager (OLED Display)
```
// include/UIManager.h
#pragma once

#include "types.h"
#include <cstdint>
#include <string>

class UIManager {
public:
    UIManager();
    ~UIManager();
    
    bool init();
    
    // Updates
    void updateModeDisplay(Mode mode);
    void updateSelection(int track, int slot);
    void updateSequencerCursor(int track, int step);
    void updateSequencerGrid(int track, int step, bool hasSample);
    void updateMixerSelection(int track);
    void updateMixerValues(int track);
    void updateSampleEdit(int track, int slot);
    void showSampleTriggered(int track, int slot);
    void showBpm(float bpm);
    void showMessage(const std::string& message);
    void refresh();
    
private:
    void drawModeBar();
    void drawSequencerGrid();
    void drawMixerView();
    void drawSampleInfo();
    void drawTransport();
    
    void setCursor(int x, int y);
    void print(const std::string& text);
    void printAt(int x, int y, const std::string& text);
    
    int fd_;  // I2C file descriptor
    Mode currentMode_ = Mode::Performance;
    int selectedTrack_ = 0;
    int selectedSlot_ = 0;
    int selectedStep_ = 0;
    
    static constexpr int DISPLAY_WIDTH = 128;
    static constexpr int DISPLAY_HEIGHT = 64;
    uint8_t buffer_[DISPLAY_WIDTH * DISPLAY_HEIGHT / 8];
};
```
```
// src/UIManager.cpp
#include "UIManager.h"
#include <fcntl.h>
#include <unistd.h>
#include <sys/ioctl.h>
#include <linux/i2c-dev.h>
#include <cstring>
#include <iostream>

// SSD1306 OLED display commands
constexpr uint8_t SSD1306_ADDR = 0x3C;
constexpr uint8_t SSD1306_SETCONTRAST = 0x81;
constexpr uint8_t SSD1306_DISPLAYALLON = 0xA5;
constexpr uint8_t SSD1306_DISPLAYON = 0xAF;
constexpr uint8_t SSD1306_DISPLAYOFF = 0xAE;
constexpr uint8_t SSD1306_NORMALDISPLAY = 0xA6;
constexpr uint8_t SSD1306_SETVERTICALMODE = 0xD8;
constexpr uint8_t SSD1306_SETMULTIPLEX = 0xA8;
constexpr uint8_t SSD1306_SETDISPLAYOFFSET = 0xD3;
constexpr uint8_t SSD1306_SETCOMPINS = 0xDA;
constexpr uint8_t SSD1306_SETVCOMDETECT = 0xDB;
constexpr uint8_t SSD1306_SETCLOCKDIV = 0xD5;
constexpr uint8_t SSD1306_SETPRECHARGE = 0xD9;
constexpr uint8_t SSD1306_SETSTARTLINE = 0x40;
constexpr uint8_t SSD1306_MEMORYMODE = 0x20;
constexpr uint8_t SSD1306_COLUMNADDR = 0x21;
constexpr uint8_t SSD1306_PAGEADDR = 0x22;
constexpr uint8_t SSD1306_COMSCANDEC = 0xC8;
constexpr uint8_t SSD1306_COMSCANINC = 0xC0;
constexpr uint8_t SSD1306_SEGREMAP = 0xA0;
constexpr uint8_t SSD1306_CHARGEPUMP = 0x8D;

UIManager::UIManager() {
    memset(buffer_, 0, sizeof(buffer_));
}

UIManager::~UIManager() {
    if (fd_ >= 0) close(fd_);
}

bool UIManager::init() {
    fd_ = open("/dev/i2c-1", O_RDWR);
    if (fd_ < 0) {
        std::cerr << "Failed to open I2C" << std::endl;
        return false;
    }
    
    if (ioctl(fd_, I2C_SLAVE, SSD1306_ADDR) < 0) {
        std::cerr << "Failed to set I2C address" << std::endl;
        return false;
    }
    
    // Initialize OLED display (simplified sequence)
    uint8_t initCmds[] = {
        SSD1306_DISPLAYOFF,
        SSD1306_SETCLOCKDIV, 0x80,
        SSD1306_SETMULTIPLEX, 0x3F,
        SSD1306_SETDISPLAYOFFSET, 0x00,
        SSD1306_SETSTARTLINE | 0x00,
        SSD1306_CHARGEPUMP, 0x14,
        SSD1306_MEMORYMODE, 0x00,
        SSD1306_SEGREMAP | 0x01,
        SSD1306_COMSCANDEC,
        SSD1306_SETCOMPINS, 0x12,
        SSD1306_SETCONTRAST, 0xCF,
        SSD1306_SETPRECHARGE, 0xF1,
        SSD1306_SETVCOMDETECT, 0x40,
        SSD1306_DISPLAYALLON, // Was SSD1306_NORMALDISPLAY in original, this resets
        SSD1306_DISPLAYON
    };
    
    // Send commands
    for (size_t i = 0; i < sizeof(initCmds); ++i) {
        uint8_t cmd[2] = {0x00, initCmds[i]}; // 0x00 = command prefix
        if (write(fd_, cmd, 2) != 2) {
            std::cerr << "Failed to send init command" << std::endl;
            return false;
        }
        usleep(1000);
    }
    
    return true;
}

void UIManager::updateModeDisplay(Mode mode) {
    currentMode_ = mode;
    drawModeBar();
    refresh();
}

void UIManager::updateSelection(int track, int slot) {
    selectedTrack_ = track;
    selectedSlot_ = slot;
    drawSampleInfo();
    refresh();
}

void UIManager::updateSequencerCursor(int track, int step) {
    selectedTrack_ = track;
    selectedStep_ = step;
    drawSequencerGrid();
    refresh();
}

void UIManager::updateSequencerGrid(int track, int step, bool hasSample) {
    // Update internal grid state
    (void)track;
    (void)step;
    (void)hasSample;
    drawSequencerGrid();
    refresh();
}

void UIManager::updateMixerSelection(int track) {
    selectedTrack_ = track;
    drawMixerView();
    refresh();
}

void UIManager::updateMixerValues(int track) {
    (void)track;
    drawMixerView();
    refresh();
}

void UIManager::updateSampleEdit(int track, int slot) {
    selectedTrack_ = track;
    selectedSlot_ = slot;
    drawSampleInfo();
    refresh();
}

void UIManager::showSampleTriggered(int track, int slot) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%c on T%d", 'A' + slot, track + 1);
    showMessage(buf);
}

void UIManager::showBpm(float bpm) {
    char buf[16];
    snprintf(buf, sizeof(buf), "BPM: %.1f", bpm);
    showMessage(buf);
}

void UIManager::showMessage(const std::string& message) {
    // Show message in center of display for 2 seconds
    memset(buffer_, 0, sizeof(buffer_));
    printAt(DISPLAY_WIDTH / 2 - message.length() * 3, DISPLAY_HEIGHT / 2, message);
    refresh();
}

void UIManager::refresh() {
    if (fd_ < 0) return;
    
    // Set column address
    uint8_t colCmd[3] = {0x00, SSD1306_COLUMNADDR, 0x00, 0x7F};
    write(fd_, colCmd, 4);
    
    // Set page address
    uint8_t pageCmd[3] = {0x00, SSD1306_PAGEADDR, 0x00, 0x07};
    write(fd_, pageCmd, 4);
    
    // Send display buffer
    uint8_t* displayData = new uint8_t[DISPLAY_WIDTH + 1];
    displayData[0] = 0x40; // Data mode prefix
    
    for (int page = 0; page < 8; ++page) {
        memcpy(&displayData[1], &buffer_[page * DISPLAY_WIDTH], DISPLAY_WIDTH);
        write(fd_, displayData, DISPLAY_WIDTH + 1);
    }
    
    delete[] displayData;
}

void UIManager::drawModeBar() {
    // Clear first row
    memset(buffer_, 0, DISPLAY_WIDTH);
    
    const char* modeName = "";
    switch (currentMode_) {
        case Mode::Performance: modeName = "PERF"; break;
        case Mode::ProjectSelect: modeName = "PROJ"; break;
        case Mode::SceneSelect: modeName = "SCENE"; break;
        case Mode::TrackSelect: modeName = "TRACK"; break;
        case Mode::Sequencer: modeName = "SEQ"; break;
        case Mode::Mixer: modeName = "MIXER"; break;
        case Mode::SampleEdit: modeName = "EDIT"; break;
        case Mode::Settings: modeName = "SETUP"; break;
    }
    
    printAt(0, 0, modeName);
}

void UIManager::drawSequencerGrid() {
    // Simplified 16-step grid display
    // Each step is 6 pixels wide, 4 tracks shown
    for (int step = 0; step < 16; ++step) {
        int x = step * 8;
        bool isSelected = (step == selectedStep_);
        uint8_t color = isSelected ? 0xFF : 0x55;
        
        // Draw step rectangles
        for (int track = 0; track < 4 && track + selectedTrack_ < NUM_TRACKS; ++track) {
            int y = 10 + track * 12;
            if (isSelected) {
                buffer_[y * DISPLAY_WIDTH / 8 + x / 8] |= (0x0F << (x % 8));
            }
        }
    }
}

void UIManager::drawMixerView() {
    // Draw mixer with 6 channels
    for (int t = 0; t < NUM_TRACKS; ++t) {
        int x = t * 20;
        char label[4];
        snprintf(label, sizeof(label), "T%d", t + 1);
        printAt(x, 20, label);
    }
}

void UIManager::drawSampleInfo() {
    // Draw sample name and waveform representation
    char slotChar = 'A' + selectedSlot_;
    char buf[32];
    snprintf(buf, sizeof(buf), "Slot %c Track %d", slotChar, selectedTrack_ + 1);
    printAt(0, 10, buf);
}

void UIManager::drawTransport() {
    // Play/stop/record indicators
    printAt(100, 0, ">");
}

void UIManager::setCursor(int x, int y) {
    // Set cursor position for text
    (void)x;
    (void)y;
}

void UIManager::print(const std::string& text) {
    // Simple 5x7 font rendering (would need font data)
    (void)text;
}

void UIManager::printAt(int x, int y, const std::string& text) {
    // Place text at position (simplified)
    (void)x;
    (void)y;
    (void)text;
    // Actual implementation would render characters to buffer_
}
```

## Main Application
```
// src/main.cpp
#include "AudioEngine.h"
#include "SampleManager.h"
#include "Sequencer.h"
#include "Mixer.h"
#include "KeyboardHandler.h"
#include "MidiHandler.h"
#include "SyncHandler.h"
#include "ModeManager.h"
#include "UIManager.h"

#include <Bela.h>
#include <iostream>
#include <memory>
#include <signal.h>

// Global state
std::unique_ptr<AudioEngine> gAudioEngine;
std::unique_ptr<SampleManager> gSampleManager;
std::unique_ptr<Sequencer> gSequencer;
std::unique_ptr<Mixer> gMixer;
std::unique_ptr<KeyboardHandler> gKeyboard;
std::unique_ptr<MidiHandler> gMidi;
std::unique_ptr<SyncHandler> gSync;
std::unique_ptr<ModeManager> gModeManager;
std::unique_ptr<UIManager> gUI;

bool gShouldStop = false;

void signalHandler(int sig) {
    gShouldStop = true;
}

bool setup(BelaContext* context, void* userData) {
    (void)userData;
    
    std::cout << "=== Sampler/Groovebox Starting ===" << std::endl;
    std::cout << "Sample rate: " << context->audioSampleRate << std::endl;
    std::cout << "Audio frames: " << context->audioFrames << std::endl;
    std::cout << "Analog channels: " << context->analogChannels << std::endl;
    
    // Initialize components
    gSampleManager = std::make_unique<SampleManager>();
    gSequencer = std::make_unique<Sequencer>();
    gMixer = std::make_unique<Mixer>();
    gKeyboard = std::make_unique<KeyboardHandler>();
    gMidi = std::make_unique<MidiHandler>();
    gSync = std::make_unique<SyncHandler>();
    gUI = std::make_unique<UIManager>();
    
    // Configure mixer to use sample manager
    gMixer->sampleManager_ = gSampleManager.get(); // Note: need to make this public or add setter
    
    // Initialize keyboard
    if (!gKeyboard->init()) {
        std::cerr << "Warning: Keyboard not initialized" << std::endl;
    }
    
    // Initialize display
    if (!gUI->init()) {
        std::cerr << "Warning: Display not initialized" << std::endl;
    }
    
    // Initialize mode manager
    gModeManager = std::make_unique<ModeManager>(
        *gKeyboard, *gSequencer, *gMixer, *gSampleManager, *gUI
    );
    
    // Set up sequencer callback to trigger samples
    gSequencer->setStepCallback([](int trackIdx, int step, const SequencerStep& stepData) {
        if (stepData.active && stepData.sampleSlot >= 0) {
            // Check probability
            if (stepData.probability < 1.0f && 
                (rand() / static_cast<float>(RAND_MAX)) > stepData.probability) {
                return; // Skip due to probability
            }
            gMixer->startVoice(trackIdx, stepData.sampleSlot);
        }
    });
    
    // Set up signal handler
    signal(SIGINT, signalHandler);
    signal(SIGTERM, signalHandler);
    
    // Load default samples (if any exist)
    // Example: gSampleManager->loadSample(0, 0, "/boot/samples/kick.wav");
    
    std::cout << "=== Ready ===" << std::endl;
    std::cout << "Controls:" << std::endl;
    std::cout << "  A-Z: Trigger samples" << std::endl;
    std::cout << "  Space: Play/Pause" << std::endl;
    std::cout << "  Shift+Space: Record" << std::endl;
    std::cout << "  Arrows: Navigate" << std::endl;
    std::cout << "  Tab: Project mode" << std::endl;
    std::cout << "  CapsLock: Scene mode" << std::endl;
    std::cout << "  F1-F4: Mode switches" << std::endl;
    
    return true;
}

void render(BelaContext* context, void* userData) {
    (void)userData;
    
    // Get audio buffers
    float* outLeft = context->audioOut[0];
    float* outRight = context->audioOut[1];
    int numFrames = context->audioFrames;
    
    // Process keyboard input (non-blocking)
    gKeyboard->processEvents();
    gModeManager->processInput();
    
    // Process MIDI input
    gMidi->processMidiIn([](uint8_t status, uint8_t note, uint8_t velocity) {
        if ((status & 0xF0) == 0x90 && velocity > 0) {
            // Note on - map note to sample slot
            int slot = note % 26;
            gMixer->startVoice(0, slot); // Route to track 1 by default
        }
    });
    
    // Process sync input
    gSync->process([](SyncEvent event) {
        switch (event) {
            case SyncEvent::Clock:
                // Advance sequencer clock
                break;
            case SyncEvent::Start:
                gSequencer->play();
                break;
            case SyncEvent::Stop:
                gSequencer_->stop();
                break;
        }
    });
    
    // Update sequencer position (called from audio thread)
    static int sampleCounter = 0;
    static int stepLengthSamples = 44100 / 4; // Quarter note at 120 BPM
    
    if (gSequencer->isPlaying()) {
        sampleCounter += numFrames;
        if (sampleCounter >= stepLengthSamples) {
            sampleCounter -= stepLengthSamples;
            gSequencer->advanceStep();
        }
    } else {
        sampleCounter = 0;
    }
    
    // Clear output buffers
    memset(outLeft, 0, numFrames * sizeof(float));
    memset(outRight, 0, numFrames * sizeof(float));
    
    // Mix audio
    float* outputs[2] = { outLeft, outRight };
    gMixer->process(outputs, numFrames);
    
    // Copy to remaining output channels (6 stereo pairs = 12 channels)
    for (int ch = 2; ch < context->audioOutChannels; ch += 2) {
        memcpy(context->audioOut[ch], outLeft, numFrames * sizeof(float));
        if (ch + 1 < context->audioOutChannels) {
            memcpy(context->audioOut[ch + 1], outRight, numFrames * sizeof(float));
        }
    }
    
    // Process analog I/O (gate outputs, etc.)
    // ... would map tracks to analog outputs for CV/gate control
    
    // Periodic UI update (throttled)
    static int uiCounter = 0;
    if (++uiCounter > 1000) {
        uiCounter = 0;
        gModeManager->update();
    }
}

void cleanup(BelaContext* context, void* userData) {
    (void)context;
    (void)userData;
    
    std::cout << "=== Shutting Down ===" << std::endl;
    
    gSequencer->stop();
    gModeManager.reset();
    gUI.reset();
    gSync.reset();
    gMidi.reset();
    gKeyboard.reset();
    gMixer.reset();
    gSampleManager.reset();
}
```

## Makefile
```
# Makefile for Bela Sampler/Groovebox

PROJECT_NAME = sampler_groovebox

# Bela environment variables
BELA_ROOT ?= /root/Bela
BELA_SCOPE ?= $(BELA_ROOT)/build/scope
BELA_LIBS = $(BELA_ROOT)/libraries
BELA_LDFLAGS = -L$(BELA_ROOT)/build -lBela -lpthread -lrt -lm

# Source files
SRCS = src/main.cpp \
       src/AudioEngine.cpp \
       src/SampleManager.cpp \
       src/Sequencer.cpp \
       src/Mixer.cpp \
       src/KeyboardHandler.cpp \
       src/MidiHandler.cpp \
       src/SyncHandler.cpp \
       src/ModeManager.cpp \
       src/UIManager.cpp

OBJS = $(SRCS:.cpp=.o)

# Include paths
INCLUDES = -I$(BELA_LIBS)/Bela/include \
           -Iinclude \
           -I$(BELA_ROOT)/libraries

# Compiler flags
CXXFLAGS = -std=c++17 -Wall -Wextra -O2 -ffast-math \
           $(INCLUDES) -DBELA_PROJECT_NAME=\"$(PROJECT_NAME)\"

# Linker flags
LDFLAGS = $(BELA_LDFLAGS) -lstdc++

# Bela build directory
BELA_BUILD = $(BELA_ROOT)/build

.PHONY: all clean

all: $(BELA_BUILD)/$(PROJECT_NAME)

$(BELA_BUILD)/$(PROJECT_NAME): $(OBJS)
	$(CXX) $(CXXFLAGS) -o $@ $^ $(LDFLAGS)

%.o: %.cpp
	$(CXX) $(CXXFLAGS) -c -o $@ $<

clean:
	rm -f $(OBJS) $(BELA_BUILD)/$(PROJECT_NAME)

# For local testing (non-Bela)
test: $(OBJS)
	$(CXX) $(CXXFLAGS) -o test_runner $^ $(LDFLAGS) -DTEST_MAIN

# Debug build
debug: CXXFLAGS += -g -DDEBUG
debug: all
```

## MIDI Handler (Stub implementation)
```
// include/MidiHandler.h
#pragma once

#include <functional>
#include <cstdint>

class MidiHandler {
public:
    using MidiCallback = std::function<void(uint8_t status, uint8_t note, uint8_t velocity)>;
    
    MidiHandler();
    ~MidiHandler();
    
    bool init(const char* devicePath = "/dev/midi1");
    void processMidiIn(MidiCallback callback);
    
    void sendNoteOn(int channel, int note, int velocity);
    void sendNoteOff(int channel, int note);
    void sendControlChange(int channel, int controller, int value);
    void sendClock();
    void sendStart();
    void sendStop();
    
private:
    int fdIn_ = -1;
    int fdOut_ = -1;
};

//==============================================================================
// Sync Handler
//==============================================================================

enum class SyncEvent {
    Clock,
    Start,
    Stop,
    Continue
};

class SyncHandler {
public:
    using SyncCallback = std::function<void(SyncEvent)>;
    
    SyncHandler();
    ~SyncHandler();
    
    bool initIn(const char* devicePath);
    bool initOut(const char* devicePath);
    
    void process(SyncCallback callback);
    void sendClock();
    void sendStart();
    void sendStop();
    
    void setAsMaster(bool master) { isMaster_ = master; }
    bool isMaster() const { return isMaster_; }
    
private:
    int fdIn_ = -1;
    int fdOut_ = -1;
    bool isMaster_ = true;
    int clockCounter_ = 0;
};
```

```
// src/MidiHandler.cpp
#include "MidiHandler.h"
#include <fcntl.h>
#include <unistd.h>
#include <cstring>
#include <iostream>

MidiHandler::MidiHandler() {}

MidiHandler::~MidiHandler() {
    if (fdIn_ >= 0) close(fdIn_);
    if (fdOut_ >= 0) close(fdOut_);
}

bool MidiHandler::init(const char* devicePath) {
    fdIn_ = open(devicePath, O_RDONLY | O_NONBLOCK);
    if (fdIn_ < 0) {
        std::cerr << "Failed to open MIDI device: " << devicePath << std::endl;
        return false;
    }
    
    fdOut_ = open(devicePath, O_WRONLY | O_NONBLOCK);
    // Don't fail if output not available
    
    return true;
}

void MidiHandler::processMidiIn(MidiCallback callback) {
    if (fdIn_ < 0 || !callback) return;
    
    uint8_t buffer[3];
    ssize_t bytesRead;
    
    while ((bytesRead = read(fdIn_, buffer, sizeof(buffer))) > 0) {
        uint8_t status = buffer[0];
        uint8_t data1 = bytesRead > 1 ? buffer[1] : 0;
        uint8_t data2 = bytesRead > 2 ? buffer[2] : 0;
        
        callback(status, data1, data2);
    }
}

void MidiHandler::sendNoteOn(int channel, int note, int velocity) {
    if (fdOut_ < 0) return;
    uint8_t msg[3] = { 0x90 | (channel & 0x0F), static_cast<uint8_t>(note), static_cast<uint8_t>(velocity) };
    write(fdOut_, msg, 3);
}

void MidiHandler::sendNoteOff(int channel, int note) {
    if (fdOut_ < 0) return;
    uint8_t msg[3] = { 0x80 | (channel & 0x0F), static_cast<uint8_t>(note), 0 };
    write(fdOut_, msg, 3);
}

void MidiHandler::sendControlChange(int channel, int controller, int value) {
    if (fdOut_ < 0) return;
    uint8_t msg[3] = { 0xB0 | (channel & 0x0F), static_cast<uint8_t>(controller), static_cast<uint8_t>(value) };
    write(fdOut_, msg, 3);
}

void MidiHandler::sendClock() {
    if (fdOut_ < 0) return;
    uint8_t msg[1] = { 0xF8 };
    write(fdOut_, msg, 1);
}

void MidiHandler::sendStart() {
    if (fdOut_ < 0) return;
    uint8_t msg[1] = { 0xFA };
    write(fdOut_, msg, 1);
}

void MidiHandler::sendStop() {
    if (fdOut_ < 0) return;
    uint8_t msg[1] = { 0xFC };
    write(fdOut_, msg, 1);
}

//==============================================================================
// Sync Handler
//==============================================================================

SyncHandler::SyncHandler() {}

SyncHandler::~SyncHandler() {
    if (fdIn_ >= 0) close(fdIn_);
    if (fdOut_ >= 0) close(fdOut_);
}

bool SyncHandler::initIn(const char* devicePath) {
    fdIn_ = open(devicePath, O_RDONLY | O_NONBLOCK);
    return fdIn_ >= 0;
}

bool SyncHandler::initOut(const char* devicePath) {
    fdOut_ = open(devicePath, O_WRONLY | O_NONBLOCK);
    return fdOut_ >= 0;
}

void SyncHandler::process(SyncCallback callback) {
    if (fdIn_ < 0 || !callback) return;
    
    uint8_t byte;
    ssize_t bytesRead;
    
    while ((bytesRead = read(fdIn_, &byte, 1)) > 0) {
        switch (byte) {
            case 0xFA: // Start
                callback(SyncEvent::Start);
                clockCounter_ = 0;
                break;
            case 0xFC: // Stop
                callback(SyncEvent::Stop);
                clockCounter_ = 0;
                break;
            case 0xFB: // Continue
                callback(SyncEvent::Continue);
                break;
            case 0xF8: // Clock
                ++clockCounter_;
                callback(SyncEvent::Clock);
                break;
        }
    }
}

void SyncHandler::sendClock() {
    if (fdOut_ < 0) return;
    uint8_t byte = 0xF8;
    write(fdOut_, &byte, 1);
}

void SyncHandler::sendStart() {
    if (fdOut_ < 0) return;
    uint8_t byte = 0xFA;
    write(fdOut_, &byte, 1);
}

void SyncHandler::sendStop() {
    if (fdOut_ < 0) return;
    uint8_t byte = 0xFC;
    write(fdOut_, &byte, 1);
}
```


# Sampler/Groovebox Hardware Design
## 1. System Overview Block Diagram
```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           SAMPLER/GROOVEBOX SYSTEM                              │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐                    │
│  │   POWER      │      │   BELA       │      │   GEM        │                    │
│  │   SUPPLY     │──────│   CORE       │──────│   I/O        │                    │
│  │   12V/5V     │      │   BOARD      │      │   BOARD      │                    │
│  └──────────────┘      └──────┬───────┘      └──────┬───────┘                    │
│                               │                       │                           │
│         ┌─────────────────────┼───────────────────────┤                           │
│         │                     │                       │                           │
│         ▼                     ▼                       ▼                           │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐                   │
│  │  KEYBOARD     │      │  DISPLAY      │      │  AUDIO I/O   │                   │
│  │  MATRIX       │      │  (OLED)        │      │  6x STEREO    │                   │
│  │  (USB/Direct) │      │  I2C           │      │  3.5mm JACKS  │                   │
│  └──────────────┘      └──────────────┘      └──────────────┘                   │
│                                                          │                        │
│                                                          │                        │
│         ┌─────────────────────────────┬───────────────────┘                        │
│         │                             │                                            │
│         ▼                             ▼                                            │
│  ┌──────────────┐              ┌──────────────┐                                  │
│  │  MIDI         │              │  SYNC         │                                  │
│  │  IN/OUT/THRU   │              │  IN/OUT        │                                  │
│  │  5-PIN DIN     │              │  3.5mm JACKS   │                                  │
│  └──────────────┘              └──────────────┘                                  │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 2. Bela Core Board Pinout
### 2.1 Bela Mini Pinout
```
┌─────────────────────────────────────────────────────────────────┐
│                        BELA MINI                                 │
│                    (Top View - Component Side)                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                                                         │   │
│   │     BELA MINI                                           │   │
│   │                                                         │   │
│   │                                                         │   │
│   │                                                         │   │
│   │                                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                    │
├─────────────────────────────────────────────────────────────────┤
│ P1 - EXPANSION HEADER (40-pin)                                    │
├────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬────┤
│ 1  │ 2  │ 3  │ 4  │ 5  │ 6  │ 7  │ 8  │ 9  │ 10 │ 11 │ 12 │ 13 │
├────┼────┼────┼────┼────┼────┼────┼────┼────┼────┼────┼────┼────┤
│ 14 │ 15 │ 16 │ 17 │ 18 │ 19 │ 20 │ 21 │ 22 │ 23 │ 24 │ 25 │ 26 │
├────┴────┴────┴────┴────┴────┴────┴────┴────┴────┴────┴────┴────┤
│ P2 - ANALOG/GPIO HEADER (40-pin)                                  │
├────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬────┤
│ 1  │ 2  │ 3  │ 4  │ 5  │ 6  │ 7  │ 8  │ 9  │ 10 │ 11 │ 12 │ 13 │
├────┼────┼────┼────┼────┼────┼────┼────┼────┼────┼────┼────┼────┤
│ 14 │ 15 │ 16 │ 17 │ 18 │ 19 │ 20 │ 21 │ 22 │ 23 │ 24 │ 25 │ 26 │
└────┴────┴────┴────┴────┴────┴────┴────┴────┴────┴────┴────┴────┘

P1 PIN ASSIGNMENTS (Relevant for Audio/Digital I/O):
─────────────────────────────────────────────────────
Pin  1: 3.3V (100mA max)
Pin  2: 5V (500mA max)       ← USB power backup
Pin  3: GND
Pin  4: GND
Pin  5: AIN0 (Audio In 1)    ← Analog input channel 0
Pin  6: AIN1 (Audio In 2)    ← Analog input channel 1
Pin  7: AIN2 (Audio In 3)    ← Analog input channel 2
Pin  8: AIN3 (Audio In 4)    ← Analog input channel 3
Pin  9: GND
Pin 10: DAC0 (Audio Out 1)  ← Analog output channel 0
Pin 11: DAC1 (Audio Out 2)  ← Analog output channel 1
Pin 12: DAC2 (Audio Out 3)  ← Analog output channel 2
Pin 13: DAC3 (Audio Out 4)  ← Analog output channel 3
Pin 14: GND
Pin 15: GPIO8 (I2C SCL)     ← I2C clock for OLED
Pin 16: GPIO9 (I2C SDA)      ← I2C data for OLED
Pin 17: 3.3V
Pin 18: GPIO4 (MIDI TX)
Pin 19: GPIO5 (MIDI RX)
Pin 20: GND
Pin 21: GPIO2 (SYNC OUT)
Pin 22: GPIO3 (SYNC IN)
Pin 23: GPIO0 (Status LED)
Pin 24: GPIO1 (User Button)
Pin 25: GND
Pin 26: +5V VBUS

P2 PIN ASSIGNMENTS (Additional GPIO/Analog):
────────────────────────────────────────────
Pin  1-8:  GPIO16-GPIO23 (Available for expansion)
Pin  9-16: AIN4-AIN7 (Additional analog inputs)
Pin 17-24: GND
Pin 25-32: Reserved/Debug
Pin 33-40: USB OTG pins
```
