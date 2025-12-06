# Fish Breeder 3D — Part 4: Tank Water Simulation System

## ประวัติการอัพเดต

**Part 4 สร้างเสร็จแล้ว!** ✓

- ✅ `modules/tank.js` — Complete water simulation engine
- ✅ Updated `index.html` — Load order (tank.js before game-3d.js)
- ✅ Updated `core/engine.js` — Pond tick integration (_tickPonds)
- ✅ Updated `game-3d.js` — Tank initialization with equipment

## Part 4 ระบบ

### 1. Tank/Pond Water Simulation (modules/tank.js)

#### Water Quality Parameters

| Parameter | Unit | Ideal Range | Notes |
|-----------|------|-------------|-------|
| **Oxygen** | mg/L | 6-10 | Fish need oxygen; too low = stress |
| **pH** | - | 6.5-7.8 | Acidity; extreme = stress |
| **Ammonia (NH3)** | mg/L | 0-0.2 | Toxic waste from fish; needs filter |
| **Nitrite (NO2)** | mg/L | 0-0.2 | Intermediate toxin; less bad than ammonia |
| **Nitrate (NO3)** | mg/L | 0-40 | End product; least toxic but accumulates |
| **Temperature** | °C | 24-28 | Wrong temp = stress + slow growth |
| **Turbidity** | 0-10 | 0-2 | Water cloudiness; high = stress |

#### Tank Class

```javascript
class Tank {
  // Properties
  id, name, capacity, volume
  temperature, ph, oxygen, ammonia, nitrite, nitrate, turbidity
  fishList
  
  // Equipment
  hasAerator, hasFilter, hasUV, hasHeater
  
  // Methods
  addFish(fish)              // Add fish to tank
  removeFish(fishId)         // Remove fish (death/sale)
  update(deltaSec)           // Simulation tick
  handleFishStress(deltaSec) // Calculate stress → health/growth
  cleanWater()               // Manual water change (reduces toxins)
  addWater(volumeL)          // Partial water change (dilutes pollutants)
  setEquipment(opts)         // Enable/disable equipment
  getQualityScore()          // 0-100 quality rating
  getStatus()                // Get full tank status
}
```

#### PondManager Class

```javascript
class PondManager {
  tanks                      // Map of all tanks
  
  // Methods
  createTank(opts)           // Create new tank
  getTank(id)                // Get tank by ID
  getAllTanks()              // Get all tanks
  removeTank(id)             // Delete tank
  updateAll(deltaSec)        // Tick all tanks
  getStats()                 // Aggregate stats
}
```

### 2. Water Quality Simulation

#### Ammonia Production & Nitrogen Cycle

```
Fish waste
  ↓ (biological oxidation)
Ammonia (NH3) — TOXIC
  ↓ (Nitrosomonas bacteria, if filter present)
Nitrite (NO2) — LESS TOXIC
  ↓ (Nitrobacter bacteria)
Nitrate (NO3) — LEAST TOXIC (but accumulates)
```

**Per Tick:**
- Ammonia += fishCount × 0.0002 mg/L (waste production)
- If ammonia > 0.3 mg/L → Nitrite += 0.002 mg/L
- If nitrite > 0.1 mg/L → Nitrate += 0.001 mg/L

**Filter Effect (if equipped):**
- Ammonia -= 0.0015 mg/L per sec (accelerates conversion)

#### Oxygen Dynamics

```
Initial: ~8.5 mg/L (saturation depends on temp)

Consumption: fishCount × 0.0001 mg/L per sec
Aeration bonus (if aerator): +0.002 mg/L per sec

Critical levels:
  < 4 mg/L  → High stress (+30%)
  < 6 mg/L  → Moderate stress (+10%)
  ≥ 6 mg/L  → Safe
```

#### Temperature Regulation

```
Environmental: 30°C

Natural drift: (envTemp - currentTemp) × 0.00005 × dt
Heater bonus: Prevents cooling; adds +0.0001 per sec

Stress applied if:
  < 20°C  → stress +20%
  > 32°C  → stress +20%
  
Optimal: 24-28°C
```

### 3. Stress System & Fish Health Impact

#### Stress Calculation

```javascript
stressFactor = 0;

if (oxygen < 4)           stressFactor += 0.3;
else if (oxygen < 6)      stressFactor += 0.1;

if (ammonia > 1.0)        stressFactor += 0.4;
else if (ammonia > 0.5)   stressFactor += 0.2;

if (nitrite > 0.5)        stressFactor += 0.3;
else if (nitrite > 0.2)   stressFactor += 0.1;

if (temp < 20 || temp > 32)    stressFactor += 0.2;
if (ph < 6.0 || ph > 8.5)      stressFactor += 0.2;
if (turbidity > 6)             stressFactor += 0.15;
```

#### Health & Growth Impact

**Per Tick:**
```
healthLoss = stressFactor × 0.02 × deltaSec
fish.health -= healthLoss

growthModifier = max(0.2, 1 - stressFactor × 0.5)
// Growth slows if stressed
// Minimum 20% of normal growth (even in bad conditions)

if (fish.health <= 0) {
  fish.dead = true  // Fish dies
}
```

#### Example
```
Scenario: Tank with high ammonia (1.5 mg/L), low oxygen (3 mg/L)

stressFactor = 0.3 (low oxygen) + 0.4 (high ammonia) = 0.7

Per second:
  healthLoss = 0.7 × 0.02 = 0.014 (1.4% health/sec)
  growthMod = max(0.2, 1 - 0.7×0.5) = 0.65 (65% growth rate)

Result: Fish stressed, slow growth, health declining
Solution: Add aerator + filter equipment
```

### 4. Equipment System

#### Aerator
- **Effect:** +0.002 mg/L oxygen per sec
- **Use:** Low oxygen situations
- **Cost:** Future (Part 5+)

#### Filter
- **Effect:** -0.0015 mg/L ammonia per sec
- **Use:** High bioload (many fish)
- **Important:** Needs bacteria colonization time IRL

#### UV Sterilizer
- **Effect:** -0.0005 mg/L nitrite per sec
- **Use:** Disease prevention
- **Bonus:** Reduces algae

#### Heater
- **Effect:** Prevents temperature drop
- **Use:** In cold environments
- **Range:** Maintains 24-28°C

```javascript
tank.setEquipment({
  filter: true,
  aerator: true,
  uv: false,
  heater: true
});
```

### 5. Manual Interventions

#### Water Change
```javascript
tank.cleanWater();
// Instantly reduces:
//   ammonia ×0.3 (70% removed)
//   nitrite ×0.5 (50% removed)
//   turbidity -2
```

#### Partial Water Addition
```javascript
tank.addWater(200); // Add 200L of clean water
// Dilutes pollutants proportionally
// ammonia × (1 - 0.8×ratio)
// nitrite × (1 - 0.6×ratio)
```

### 6. Quality Score System

```
Score = 100 - penalties

Ammonia penalty:    max(0, ammonia/2) × 10
Nitrite penalty:    max(0, nitrite/1) × 10
Temp penalty:       |temp - 26| / 2
pH penalty:         |ph - 7.0| × 5
Turbidity penalty:  turbidity × 5

Final: clamp(0, 100)

Rating:
  90-100: Excellent
  70-89:  Good
  50-69:  Fair (fish stressed)
  < 50:   Critical (fish dying)
```

### 7. API & Integration

#### Creating & Managing Tanks

```javascript
// Create new tank
const tank = window.GameSystems.pondManager.createTank({
  name: 'Breeding Pond',
  volume: 500,      // liters
  capacity: 20,     // max fish
  temperature: 27,  // °C
  ph: 7.2
});

// Get tank
const tank = window.GameSystems.pondManager.getTank(1);

// Add fish
const fish = window.GameSystems.husbandry.spawnRandom();
tank.addFish(fish);

// Equip
tank.setEquipment({ filter: true, aerator: true });

// Maintain
tank.addWater(100);    // Water change
tank.cleanWater();     // Full clean

// Monitor
console.log(tank.getStatus());
// {
//   id: 1,
//   name: 'Main Tank',
//   fishCount: 5,
//   temperature: 26.8,
//   oxygen: 7.2,
//   ammonia: 0.15,
//   qualityScore: 87,
//   ...
// }
```

#### Engine Integration

```javascript
// Automatic tick in engine loop
GameEngine.tick(dt)
  ├── _tickHusbandry(dt)    ← fish age/hunger
  ├── _tickPonds(dt)        ← water quality simulation
  ├── economy.tick()
  └── ...

// Pond update happens every tick
pondManager.updateAll(dt)
  ├── tank1.update(dt)
  │   ├── ammonia production
  │   ├── oxygen consumption
  │   ├── temp drift
  │   ├── equipment effects
  │   └── fish stress calculation
  ├── tank2.update(dt)
  └── ...
```

### 8. Data Flow Example

#### Scenario: Poor Tank Conditions

```
Initial State:
  Tank: 10 fish, no equipment
  Water: ammonia=0, oxygen=8, temp=28°C

After 10 seconds of simulation:
  ammonia = 0 + (10 × 0.0002 × 10) = 0.02 mg/L
  oxygen = 8 + (-10 × 0.0001 × 10) = 7.9 mg/L
  temp = 28 + ((30-28) × 0.00005 × 10) = 28.01°C

After 100 seconds (no intervention):
  ammonia = 0.2 mg/L (moderate: stress +20%)
  oxygen = 7.0 mg/L (acceptable)
  stressFactor = 0.2
  
  Per fish per sec:
    health -= 0.2 × 0.02 = 0.004 (-0.4%/sec)
    growth rate = 65% of normal

After 1000 seconds (no intervention):
  ammonia = 0.5 mg/L (high: stress +20%)
  ammonia → nitrite conversion starts
  nitrite = 0.02 mg/L (building up)
  stressFactor = 0.2 + 0.2 = 0.4
  
  Per fish per sec:
    health -= 0.4 × 0.02 = 0.008 (-0.8%/sec)
    growth rate = 40% of normal

SOLUTION: Add filter + aerator
  ammonia -= 0.0015 × 1000 = 1.5 mg/L over 1000 sec
  oxygen += 0.002 × 1000 = 2.0 mg/L over 1000 sec
  
  Result: Conditions stabilize, stress factor drops
```

## Testing (Console)

```javascript
// Start engine
GameEngine.init({tickRate:1});
GameEngine.start();

// Wait 500ms for tank creation
setTimeout(() => {
  // Get tank
  const tank = window.GameSystems.pondManager.getTank(1);
  console.log('Tank:', tank.name);
  console.log('Fish:', tank.fishList.length);
  
  // Check water quality
  console.log('Water Quality:', tank.getStatus());
  
  // Simulate 10 seconds
  setTimeout(() => {
    console.log('After 10 sec:', tank.getStatus());
  }, 10000);
  
  // Add equipment
  tank.setEquipment({ filter: true, aerator: true });
  
  // Perform water change
  tank.addWater(100);
  console.log('After water change:', tank.getStatus());
}, 500);

// Get global stats
console.log(window.GameSystems.pondManager.getStats());
```

## Features Summary

✅ Real water chemistry simulation (ammonia/nitrite/pH/oxygen)
✅ Nitrogen cycle (ammonia → nitrite → nitrate)
✅ Equipment system (aerator/filter/UV/heater)
✅ Stress-based health/growth penalties
✅ Realistic fish growth rates (affected by conditions)
✅ Manual interventions (water changes, cleaning)
✅ Quality scoring system (0-100)
✅ Multiple tank support (PondManager)
✅ Engine integration (automatic ticking)
✅ Readable status reporting

## Configuration (Tweakable)

In `modules/tank.js`, adjust these constants:

```javascript
// Ammonia production rate (mg/L per fish per sec)
this.ammonia += fishCount * 0.0002 * deltaSec;

// Oxygen consumption
this.oxygen -= fishCount * 0.0001 * deltaSec;

// Equipment efficiency
if (this.hasAerator) this.oxygen += 0.002 * deltaSec;
if (this.hasFilter) this.ammonia -= 0.0015 * deltaSec;

// Stress thresholds
if (this.oxygen < 4) stressFactor += 0.3;  // Critical low
if (this.ammonia > 1.0) stressFactor += 0.4;  // Very toxic
```

Increase values for:
- More bioload = higher ammonia production
- More oxygen consumption
- Faster equipment effects

## Known Limitations

- ❌ No denitrification (nitrate doesn't decrease naturally)
- ❌ No dynamic bacteria colonization simulation
- ❌ Tank size/surface area only affects volume (dilution factor)
- ❌ No pH buffering system (stays constant)
- ⚠️ Water parameters don't persist to localStorage yet (Part 7)

## Next Steps (Part 5+)

- Add denitrification (nitrate removal over time)
- Implement plant system (aquatic plants reduce waste)
- Add scheduled maintenance UI (cleaning reminders)
- 3D water visualization (shader effects based on quality)
- Fish disease system (poor water = illness)
- Tank decorations (affect stress modifiers)

---

**Last Updated**: Dec 6, 2025  
**Status**: Part 4 Complete ✓  
**Ready for**: Part 5 Development (3D Fish Models)
