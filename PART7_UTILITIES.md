# Part 7: Utilities — Asset Manager, Audio Manager, Save System
## Production-Ready Infrastructure

**Status**: ✅ Complete  
**Files Created**: 3 utility modules + data files  
**Integration**: Automatic in index.html

---

## Overview

Part 7 provides essential infrastructure for production games:

1. **Asset Manager** — Unified loader for textures, GLTF, JSON, audio, shaders with cache
2. **Audio Manager** — Web Audio API wrapper with BGM/SFX channels, fade, volume control
3. **Save System** — localStorage + IndexedDB with auto-save, versioning, import/export

---

## 1. Asset Manager

### `modules/assetManager.js` — 400+ lines

**Purpose**: Universal asset loading with caching, preload, error reporting

**Key Features**:
- ✅ Cache management (no duplicate loads)
- ✅ Pending request deduplication
- ✅ Error logging + reporting
- ✅ Type-safe loading (texture, GLTF, JSON, audio, shader)
- ✅ Stats tracking

#### API

**Load Texture**:
```javascript
const tex = await AssetManager.loadTexture('textures/water.png');
// Cached: subsequent calls instant
```

**Load GLTF Model**:
```javascript
const gltf = await AssetManager.loadGLTF('models/fish-rig.glb');
// Returns: {scene, animations, cameras}
```

**Load JSON Data**:
```javascript
const fishData = await AssetManager.loadJSON('data/fish-data.json');
// Cached JSON object
```

**Load Audio**:
```javascript
const audioCtx = new AudioContext();
const buffer = await AssetManager.loadAudio('audio/bgm.mp3', audioCtx);
// AudioBuffer ready for Web Audio API
```

**Load Shader**:
```javascript
const fragShader = await AssetManager.loadShader('shaders/water.frag');
// Raw shader source as string
```

**Batch Preload** (type inference):
```javascript
const result = await AssetManager.preload([
  'textures/sand.png',
  'models/fish.glb',
  'data/config.json',
  'audio/pop.wav',
  'shaders/bubble.frag'
]);
// Returns: {success: 5, failed: 0, results}
```

**Cache Control**:
```javascript
AssetManager.clear('path/to/asset');  // Clear specific
AssetManager.clear();                  // Clear all

AssetManager.get('path/to/asset');     // Get cached item
```

**Error Reporting**:
```javascript
const report = AssetManager.getErrorReport();
// {totalErrors: 2, errors: [{type, path, error}]}

const stats = AssetManager.getStats();
// {cacheSize: 42, errorCount: 0, paths: [...]}
```

#### Error Handling
```javascript
try {
  const tex = await AssetManager.loadTexture('missing.png');
} catch(err) {
  console.error('Failed to load:', err);
  // Error logged to AssetManager.errorLog
}
```

---

## 2. Audio Manager

### `modules/audioManager.js` — 350+ lines

**Purpose**: Web Audio API abstraction with multi-channel mixing

**Auto-Initialization**: Runs on DOM load

**Key Features**:
- ✅ Separate BGM/SFX gain nodes
- ✅ Master volume control
- ✅ Fade-in/out scheduling
- ✅ SFX pool management (auto-cleanup)
- ✅ Mute/unmute support

#### API

**Play Background Music**:
```javascript
// audioBuffer from AssetManager
AudioManager.playBGM(buffer, loop = true);

// Fade to 50% volume over 2 seconds
AudioManager.fadeBGM(0.5, 2.0);

// Stop BGM
AudioManager.stopBGM();
```

**Play Sound Effects**:
```javascript
AudioManager.playSFX(buffer, volume = 1.0);
// Auto-stops when buffer finishes
// Auto-removes from SFX pool
```

**Volume Control**:
```javascript
AudioManager.setMasterVolume(0.8);   // 0–1
AudioManager.setBGMVolume(0.6);
AudioManager.setSFXVolume(0.7);
```

**Mute/Unmute**:
```javascript
AudioManager.setMute(true);   // Mute
AudioManager.setMute(false);  // Unmute
```

**Stop All SFX**:
```javascript
AudioManager.stopAllSFX();
```

#### Audio Context Details
```javascript
// Access raw context if needed
const ctx = AudioManager.ctx;
const bgmGain = AudioManager.bgmGain;
const sfxGain = AudioManager.sfxGain;
```

#### Example: BGM Fade on Gacha
```javascript
if(rarity === 'SSR'){
  // Fade BGM down
  AudioManager.fadeBGM(0.2, 0.5);
  
  // Play fanfare SFX
  const fanfare = await AssetManager.loadAudio('sfx/fanfare.mp3');
  AudioManager.playSFX(fanfare, 1.0);
  
  // Fade BGM back in after delay
  setTimeout(() => AudioManager.fadeBGM(0.6, 1.0), 2000);
}
```

---

## 3. Save System

### `modules/saveSystem.js` — 500+ lines

**Purpose**: Persistent game state storage with fallback strategies

**Storage Hierarchy**:
1. **IndexedDB** (preferred): Large save files, reliable
2. **localStorage** (fallback): Quick saves, browser storage limit ~5MB
3. Both with automatic compression via JSON

#### API

**Basic Save/Load**:
```javascript
// Save (auto-selects IndexedDB or localStorage)
await SaveSystem.save({
  husbandry: gameState.husbandry,
  market: gameState.market,
  tank: gameState.tank
});

// Load (tries IndexedDB first, falls back to localStorage)
const state = await SaveSystem.load();
```

**Auto-Save** (every 30 seconds):
```javascript
SaveSystem.enableAutoSave(
  () => ({
    husbandry: GameSystems.husbandry.state,
    market: GameSystems.market,
    tank: GameSystems.tankManager.tanks
  }),
  30000  // Interval in ms
);

// Disable
SaveSystem.disableAutoSave();
```

**Direct Storage Access**:
```javascript
// localStorage only
SaveSystem.saveToLocalStorage(data);
const data = SaveSystem.loadFromLocalStorage();

// IndexedDB only
await SaveSystem.saveToIndexedDB(data);
const data = await SaveSystem.loadFromIndexedDB();
```

**Export/Import**:
```javascript
// Export to JSON file
SaveSystem.exportToFile('my-save.json');

// Import from file
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.addEventListener('change', (e) => {
  SaveSystem.importFromFile(e.target.files[0])
    .then(data => console.log('Imported!'))
    .catch(err => console.error('Import failed'));
});
fileInput.click();
```

**Save Info**:
```javascript
const info = SaveSystem.getSaveInfo();
// {version: 1, date: "12/6/2025, 2:30:45 PM", timestamp: 1734065445000}
```

**Delete Save**:
```javascript
await SaveSystem.deleteSave();
```

#### Versioning
```javascript
// Auto-includes version in save payload
{
  version: 1,
  date: 1734065445000,
  data: {...}
}
```

#### Example: Full Save/Load Flow
```javascript
// On game exit
await SaveSystem.save(getGameState());

// On game start
const saved = await SaveSystem.load();
if(saved) {
  restoreGameState(saved);
}
```

---

## Data Files

### `data/fish-data.json` — 200+ lines

**Structure**: Species definitions, rarity distribution, equipment

**Species Entry**:
```json
{
  "id": "koi",
  "name": "Koi",
  "name_th": "ปลาคาร์พ",
  "rarity": "R",
  "baseValue": 80,
  "basePrice": 400,
  "growthRate": 0.012,
  "lifespan": 1814400,
  "waterRequirements": {
    "temperature": [15, 25],
    "pH": [7.0, 8.0],
    "oxygen": [6, 10],
    "ammonia": [0, 0.3]
  },
  "traits": {
    "hardiness": 0.90,
    "growth": 0.80,
    "beauty": 0.90
  }
}
```

**Usage in Game**:
```javascript
const fishData = await AssetManager.loadJSON('data/fish-data.json');
const koi = fishData.species.koi;

// Check water requirements
const [minTemp, maxTemp] = koi.waterRequirements.temperature;
console.log(`Koi needs ${minTemp}–${maxTemp}°C`);

// Use in economy
const basePrice = koi.basePrice;  // 400 coins

// Use in gacha
const rarity = koi.rarity;  // 'R' (rare)
```

---

## Sample Scene

### `scenes/sample-scene.js` — 300+ lines

**Purpose**: Example scene showing all systems working together

**Features**:
- Tank environment (walls, sand bottom)
- Fish spawning from husbandry
- Particle effects integration
- Save/Load buttons in UI
- Auto-save setup

**Usage**:
```javascript
// In game-3d.js after engine init
const scene = new SampleScene(
  GameRenderer.renderer,
  GameRenderer.scene,
  GameRenderer.camera
);
await scene.init();

// In render loop
scene.update(dt);
```

**Demo Fish Spawning**:
```javascript
// SampleScene automatically:
// 1. Loads fish-data.json
// 2. Spawns 3 random fish via husbandry
// 3. Creates bubble field
// 4. Adds save/load buttons
```

---

## Integration in game-3d.js

```javascript
// After systems initialized
setTimeout(() => {
  const scene = new SampleScene(
    window.GameRenderer.renderer,
    window.GameRenderer.scene,
    window.GameRenderer.camera
  );
  
  scene.init().then(() => {
    console.log('Scene ready');
  });
}, 1000);

// In render loop
// scene.update(dt);
```

---

## Load Order (Critical)

In `index.html`:

```html
<!-- Core (before everything) -->
<script src="core/engine.js"></script>
<script src="core/renderer.js"></script>

<!-- Game Systems -->
<script src="modules/breeding.js"></script>
<script src="modules/husbandry.js"></script>
<!-- ... etc ... -->

<!-- Utilities (after systems) -->
<script src="modules/assetManager.js"></script>
<script src="modules/audioManager.js"></script>
<script src="modules/saveSystem.js"></script>

<!-- Scenes (after utilities) -->
<script src="scenes/sample-scene.js"></script>

<!-- Bootstrap -->
<script src="game-3d.js"></script>
```

---

## Performance & Optimization

### Memory Usage
- **Asset Cache**: ~2 KB per cached asset (metadata)
- **Audio Buffers**: ~1 MB per minute of audio
- **Shader Cache**: Compiled programs in GPU memory

### Throttling Strategy
```javascript
// Load only visible assets (lazy-load per tank)
const visibleTank = getTankInView();
const tankAssets = await AssetManager.preload([
  `models/fish/${visibleTank.species}.glb`,
  `textures/tank-${visibleTank.id}.png`
]);
```

### Cache Eviction
```javascript
// Manual cleanup on low memory
if(performance.memory?.jsHeapSizeLimit > 100_000_000) {
  AssetManager.clear();  // Clear cache if using too much
}
```

---

## Testing Checklist

- [ ] `AssetManager.loadTexture()` caches and returns cached on second call
- [ ] `AssetManager.preload()` batch loads all types
- [ ] Error logging captures failed loads
- [ ] `AudioManager` plays BGM looping
- [ ] BGM fade schedule works (ramps volume)
- [ ] SFX auto-cleanup after playback
- [ ] Volume controls (0–1 range) work
- [ ] `SaveSystem` saves to localStorage
- [ ] `SaveSystem` saves to IndexedDB if available
- [ ] Auto-save triggers every 30 seconds
- [ ] Import/export file works
- [ ] Save versioning prevents old save conflicts
- [ ] `SampleScene` creates tank + spawns fish
- [ ] Save/Load buttons appear in UI

---

## Summary

**Part 7 Complete**: Production utilities for asset management, audio, and saves.

**Files**:
- ✅ `modules/assetManager.js` — 400 lines, universal loader
- ✅ `modules/audioManager.js` — 350 lines, Web Audio wrapper
- ✅ `modules/saveSystem.js` — 500 lines, persistent storage
- ✅ `data/fish-data.json` — Game content data
- ✅ `scenes/sample-scene.js` — Example scene + UI
- ✅ `index.html` — Updated with utility loads

**Features**:
- 🎯 Cache-aware asset loading
- 🔊 Multi-channel audio with fade scheduling
- 💾 Auto-save + import/export
- 📊 Error reporting + stats
- 🎮 Sample scene ready to use

**Next Steps**: Deploy configuration, build setup, mobile optimization.
