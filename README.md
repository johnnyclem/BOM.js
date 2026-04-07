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
