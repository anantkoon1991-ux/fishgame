# Fish Breeder 3D — Part 2: Husbandry System

## ประวัติการอัพเดต

**Part 2 สร้างเสร็จแล้ว!** ✓

- ✅ `modules/husbandry.js` — Complete husbandry system
- ✅ Updated `index.html` — Load order fixed
- ✅ Updated `modules/tankSystem.js` — Enhanced tank properties
- ✅ Updated `game-3d.js` — Husbandry integration

## ระบบ Husbandry (การเลี้ยงปลา)

### Features

1. **Inventory Management** 🐠
   - ปลาแต่ละตัวมี unique ID, species, level, age, hunger, health
   - Support สำหรับ genotype (growth score, skin value, weight value)
   - Rarity tiers (Common, Rare, Epic, Legendary)

2. **Feeding System** 🍖
   - `feedFish(id, amount)` — ให้อาหารปลาตัวเดียว
   - `feedAll()` — ให้อาหารปลาทั้งหมด
   - `toggleAutoFeed()` — Auto-feed ทุก 10 วินาที (เมื่อ hunger > 40)
   - Food inventory tracking

3. **Growth & Aging** 📈
   - Age progression (age_seconds → age_days)
   - Level system (maturity threshold = 1.0)
   - Weight scaling based on genotype
   - Growth factors influenced by: food, water quality, genotype

4. **Health System** ❤️
   - Health affected by hunger (if hunger >= 85, lose health faster)
   - Water quality penalties:
     - pH out of range (6.5-8.5) → health -0.02/tick
     - Temperature out of range (20-28°C) → health -0.01/tick
     - Low cleanliness (< 30) → health -0.03/tick
   - Health restoration from feeding

5. **Tank Integration** 🏞️
   - Fish assigned to pond (via `pondId`)
   - Pond conditions affect growth & health
   - Supports multiple tanks

6. **Save/Load** 💾
   - `exportSave()` → JSON string + localStorage
   - `importSave(json)` → Restore state
   - Auto-load from localStorage on init
   - Key: `husbandry_save_v1`

7. **Breeding Support** 👶
   - `findBreeders(criteria)` — Find eligible fish for breeding
   - Criteria: age >= 30 days, health >= 60
   - Filter by species if needed

### Public API

```javascript
window.GameSystems.husbandry = {
  spawnRandom(specId),              // spawn random fish
  createFishFromSpecies(id, opts),  // spawn specific species
  feedFish(id, amount),             // feed single fish
  feedAll(),                        // feed all fish
  toggleAutoFeed(),                 // toggle auto-feed
  findBreeders(criteria),           // find breeding-eligible fish
  removeFishById(id),               // remove/sell fish
  exportSave(),                     // save to JSON + localStorage
  importSave(jsonStr),              // load from JSON
  state: {inventory, food, hormones, autoFeed, ...},
  PARAMS: {...}                     // configurable parameters
}

// Internal tick hook (called by engine)
window.GameSystems._tickHusbandry(dt)
```

## การทดสอบแบบเร็ว

เปิด `index.html` และทดสอบในคอนโซล (F12):

### Test 1: Spawn Fish
```javascript
window.GameSystems.husbandry.spawnRandom();
window.GameSystems.husbandry.spawnRandom();
console.log(window.GameSystems.husbandry.state.inventory);
```

**Output:**
```javascript
[
  {id: "fish_1733..._1234", species: "...", name: "...", level: 1, hunger: 15, health: 100, ...},
  {id: "fish_1733..._5678", species: "...", name: "...", level: 1, hunger: 18, health: 100, ...}
]
```

### Test 2: Create Tank & Assign Fish
```javascript
let pond = window.GameSystems.tankManager.create('Pond Test', {capacity: 20});
if(pond){
  window.GameSystems.husbandry.state.inventory[0].pondId = pond.id;
  console.log('Fish assigned to pond:', pond.name);
}
```

### Test 3: Feed Fish
```javascript
const id = window.GameSystems.husbandry.state.inventory[0].id;
console.log('Before:', window.GameSystems.husbandry.state.inventory[0].hunger);

window.GameSystems.husbandry.feedFish(id);
console.log('After:', window.GameSystems.husbandry.state.inventory[0].hunger);
console.log('Food stock:', window.GameSystems.husbandry.state.food);
```

### Test 4: Auto-Feed Toggle
```javascript
const autoFeedOn = window.GameSystems.husbandry.toggleAutoFeed();
console.log('Auto-feed:', autoFeedOn);

// After 10 seconds, hungry fish will auto-feed
setTimeout(() => {
  const fish = window.GameSystems.husbandry.state.inventory[0];
  console.log('Auto-fed! New hunger:', fish.hunger);
}, 12000);
```

### Test 5: Find Breeders
```javascript
// Make fish 35 days old and healthy
window.GameSystems.husbandry.state.inventory[0].age_days = 35;
window.GameSystems.husbandry.state.inventory[0].health = 75;

const breeders = window.GameSystems.husbandry.findBreeders();
console.log('Eligible breeders:', breeders.length);
```

### Test 6: Save/Load
```javascript
// Export save
const saveJson = window.GameSystems.husbandry.exportSave();
console.log('Saved:', saveJson.substring(0, 100) + '...');

// Check localStorage
console.log('LocalStorage:', localStorage.getItem('husbandry_save_v1'));

// Clear and reload
window.GameSystems.husbandry.state.inventory = [];
console.log('After clear:', window.GameSystems.husbandry.state.inventory.length);

// Import save
window.GameSystems.husbandry.importSave(saveJson);
console.log('After import:', window.GameSystems.husbandry.state.inventory.length);
```

## Script Load Order (index.html)

```html
<!-- Core -->
<script src="https://cdn.jsdelivr.net/npm/three@0.154.0/build/three.min.js"></script>
<script src="core/loader.js"></script>
<script src="core/engine.js"></script>
<script src="core/renderer.js"></script>
<script src="core/particles.js"></script>

<!-- Modules (systems first) -->
<script src="core/engine.js"></script>
<script src="modules/breeding.js"></script>
<script src="modules/husbandry.js"></script>         <!-- IMPORTANT: After breeding -->
<script src="modules/tankSystem.js"></script>
<script src="modules/economy.js"></script>
<script src="modules/gacha.js"></script>
<script src="modules/marketUI.js"></script>
<script src="modules/gachaReveal.js"></script>

<!-- Bootstrap -->
<script src="game-3d.js"></script>
```

⚠️ **CRITICAL**: `husbandry.js` ต้องโหลดหลัง `breeding.js` แต่จะทำงาน safely ถ้า `tankManager` ยังไม่โหลด

## Parameters (Tweakable)

ใน `modules/husbandry.js`:

```javascript
const PARAMS = {
  hungerRatePerTick: 0.8,        // hunger increment per second
  hungerMax: 100,
  feedRestore: 30,               // hunger reduction per feed
  growthBaseRate: 0.02,          // growth speed baseline
  adultAgeDays: 15,              // threshold for adult
  breederAgeDays: 30             // minimum age for breeding
};
```

ปรับค่าเหล่านี้เพื่อ balance gameplay:
- ↑ `hungerRatePerTick` = ปลาหิวเร็วขึ้น
- ↑ `growthBaseRate` = ปลาโตเร็วขึ้น
- ↑ `breederAgeDays` = ต้องเลี้ยงนาน → breeding ยาก

## Data Structures

### Fish Object
```javascript
{
  id: "fish_1733..._1234",           // unique ID
  species: "Goldfish",               // species ID
  name: "Goldfish",                  // display name
  rarity: "C",                       // rarity tier
  level: 1,                          // current level
  genotype: {
    growthScore: 45,                 // 0-100 (affects growth speed)
    skinValue: 150,                  // affects appearance/value
    weightValue: 120                 // affects final weight
  },
  age_seconds: 3600,                 // internal age in seconds
  age_days: 0,                       // calculated age in days
  hunger: 25,                        // 0-100 (0=not hungry, 100=starving)
  health: 100,                       // 0-100
  pondId: 1,                         // assigned tank/pond ID
  weight: 12,                        // current weight
  createdAt: 1733...,                // timestamp
  extra: {
    maturity: 0.5                    // growth accumulator (levels up at 1.0)
  }
}
```

### Tank Object
```javascript
{
  id: 1,
  name: "Main Tank",
  capacity: 20,
  fishes: [],                        // array of fish IDs
  level: 1,
  cleanliness: 100,                  // 0-100
  temperature: 24,                   // °C
  pH: 7.0,                           // 0-14
  size: 50,                          // liters
  upgrades: [],
  createdAt: 1733...
}
```

## Architecture

```
Engine Loop (60 FPS)
  ├── Render (GameRenderer.update)
  └── Accumulate time
      └── Tick (per tickRate, default 1 sec)
          ├── _tickHusbandry(dt)     ← Husbandry system
          │   ├── Age progression
          │   ├── Hunger increase
          │   ├── Health penalties (pond conditions, starvation)
          │   ├── Growth & level up
          │   └── Auto-feed check
          ├── tankManager.tick()
          ├── economy.tick()
          └── _tickMisc()
```

## Integration Points

| System | Integration |
|--------|-------------|
| **breeding** | Husbandry spawns fish; could cross-breed |
| **tankManager** | Fish assigned to ponds; tank conditions → health |
| **economy** | Fish prices registered (future); sell fish |
| **engine** | _tickHusbandry called at tick rate |
| **localStorage** | Auto-save/load state |

## Known Limitations (for Part 3+)

- ❌ No 3D fish rendering yet (visual feedback minimal)
- ❌ No UI panel to manage individual fish
- ❌ Economy integration incomplete
- ❌ Breeding doesn't use husbandry inventory yet
- ❌ No particle effects on level-up

## Next Steps (Part 3)

- Integrate husbandry with market (sell fish)
- Implement breeding UI & genetic cross-breeding
- Add tank upgrade system
- Economy balancing & coin rewards
- Husbandry UI panel (inspect/feed/release fish)

---

**Last Updated**: Dec 6, 2025  
**Status**: Part 2 Complete ✓  
**Ready for**: Part 3 Development
