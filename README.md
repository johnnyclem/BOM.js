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
Core Types and Constants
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
