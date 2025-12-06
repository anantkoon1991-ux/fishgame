# PART 10 ENHANCED — Health, Disease & Stress System 🏥🦠

**ระบบสุขภาพและโรคของปลาแบบสมบูรณ์**

**Status**: ✅ **COMPLETE**  
**Files Added**: 4 new modules + 1 item system  
**Lines of Code**: ~1,100 lines  
**Integration**: Fully wired into husbandry tick cycle  

---

## 📋 Overview

This enhanced Part 10 system replaces and extends the basic disease system with:

### 🆕 What's New
- **Health System** (modules/health.js) — Complete HP management with regeneration
- **Stress System** (modules/stress.js) — Detailed environmental stress calculation
- **Enhanced Diseases** (modules/disease.js) — 4 disease types with realistic mechanics
- **Medicine Items** (items/medicine.js) — 8 medicine/tonic types with specific effects
- **Full Integration** — Hooked into husbandry tick for real-time updates

---

## 📁 Files Created

### 1️⃣ modules/health.js (260 lines)
**Purpose**: Fish health management with regeneration and stress effects

```javascript
window.GameSystems.health = {
  tick(fish, pond, deltaTime),      // Main update - called by husbandry
  heal(fish, amount),                // Restore health
  damage(fish, amount),              // Deal damage to fish
  getHealthPercent(fish),            // Get health 0-100
  getHealthStatus(fish)              // Get status: excellent/good/fair/poor/critical
}
```

### 2️⃣ modules/stress.js (360 lines)
**Purpose**: Calculate stress from 10+ environmental factors

```javascript
window.GameSystems.stress = {
  calculateStress(fish, pond),                    // Get 0-100+ stress level
  getStressLevel(stress),                        // Get level name
  getStressColor(stress),                        // Get UI color
  getDiseaseChanceMultiplier(stress),            // 1x at 0 stress, 3x at 100
  getBreedingEfficiency(stress),                 // 100% at 0 stress, 0% at 100
  getPriceMultiplierFromStress(stress)           // 100% at 0 stress, 50% at 100
}
```

### 3️⃣ modules/disease.js (ENHANCED - 300 lines)
**Purpose**: 4 diseases with stress-based infection

```javascript
window.GameSystems.disease = {
  DISEASES: {
    'fungus',      // White Fungus — 0.3 HP/sec damage
    'dropsy',      // Dropsy — 0.5 HP/sec damage
    'ich',         // Ich Parasite — 0.2 HP/sec damage
    'finrot'       // Fin Rot — 0.15 HP/sec damage
  },
  rollDiseaseRisk(fish, pond, deltaTime),    // Check infection chance
  getDamageRate(diseaseName),                // Get damage per second
  cure(fish, medicineItemId),                // Cure with medicine
  getInfectionDuration(fish),                // Time since infection
  isDiseaseSerious(fish),                    // Infected > 60 seconds?
  getDiseaseStats(pond),                     // Count diseases in pond
  getInfectionSpreadRisk(pond)               // Risk percentage
}
```

### 4️⃣ items/medicine.js (280 lines)
**Purpose**: 8 medicine and tonic items

```javascript
window.GameSystems.medicine = {
  MEDICINES: {
    // Disease cures (4)
    'fungus_cure',    // Costs 150 coins
    'dropsy_cure',    // Costs 200 coins
    'ich_cure',       // Costs 180 coins
    'finrot_cure',    // Costs 160 coins
    
    // Tonics (4)
    'super_tonic',         // 40 HP restore, 120 coins
    'stress_relief',       // Reduce stress 25 for 5 min, 100 coins
    'vitamin_boost',       // 30 HP restore, 80 coins
    'revive_potion'        // Emergency: 80 HP + cure disease, 500 coins
  },
  useMedicineOnFish(fish, medicineId),       // Use medicine
  buyMedicine(medicineId, quantity),         // Buy from shop
  hasMedicine(medicineId, quantity),         // Check inventory
  getRecommendedMedicine(diseaseId)          // Get cure for disease
}
```

---

## 🔄 How The Systems Work Together

### Health System Flow
```
Each Frame (via husbandry.tick):
  1. Get fish stress level (from stress system)
  2. Apply stress damage → -0.02 HP per stress per second
  3. If sick → apply disease damage
  4. If stress < 20 → natural regeneration
  5. Clamp health 0-100
  6. If health = 0 → mark dead, emit 'fish_died' event
```

### Stress System Calculation
```
Base Stress = 0

Add stressors:
  + Temperature deviation (×2 each degree off)
  + pH deviation (×3 each 0.1 off ideal)
  + Ammonia level (×50 per ppm, +30 if > 0.5, +40 if > 1.0)
  + Nitrite level (×30 per ppm)
  + Low oxygen (×8 per ppm below 5)
  + Poor water quality (×0.3 per % below 80)
  + Hunger (×0.5 per point above 60)
  + Overcrowding (×40 per fish beyond capacity)
  + Being sick (+30)
  + Injury (+15)

Reduce stress (benefits):
  - Tank decoration (-5)
  - Plants (-8)
  - Aerator (-10)
  - Filter (-12)

Result: 0-100+ scale
```

### Disease Infection Process
```
Each Frame:
  1. Get stress multiplier (1 at 0 stress, 3 at 100 stress)
  2. Get immunity factor (0.5 if healthy >80 HP, 2 if weak <30 HP)
  3. For each disease type:
     a. Roll: baseRate × stressMultiplier × immunityFactor × deltaTime
     b. If random() < probability → Fish infected!
     c. Emit 'fish_infected' event
  4. If disease active → deal damage each frame
  5. If health ≤ 0 → die
```

### Medicine Application
```
Use medicine on sick fish:
  1. Check if medicine cures that disease
  2. If yes → cure disease, heal 25 HP, remove from inventory
  3. Emit 'fish_treated' event

Use tonic on healthy fish:
  1. Heal fish (30-40 HP depending on tonic)
  2. May apply stress reduction temporarily
  3. Emit 'medicine_used' event
```

---

## 🐠 Disease Details

### Disease #1: White Fungus 🍄
- **Appearance**: White fuzzy spots on body
- **Base Infection Rate**: 0.2% per frame
- **Damage**: 0.3 HP/second (slowest)
- **Cure**: Fungus Cure (150 coins)
- **Trigger**: Medium stress conditions

### Disease #2: Dropsy 💧
- **Appearance**: Fish becomes bloated/swollen
- **Base Infection Rate**: 0.1% per frame
- **Damage**: 0.5 HP/second (fastest!)
- **Cure**: Dropsy Treatment (200 coins)
- **Trigger**: High stress + poor water quality

### Disease #3: Ich Parasite ⚪
- **Appearance**: White spots like salt on body
- **Base Infection Rate**: 0.3% per frame (most common)
- **Damage**: 0.2 HP/second
- **Cure**: Anti-Ich Medicine (180 coins)
- **Trigger**: High temperature stress

### Disease #4: Fin Rot ✂️
- **Appearance**: Fins get jagged/torn
- **Base Infection Rate**: 0.15% per frame
- **Damage**: 0.15 HP/second (least damaging)
- **Cure**: Fin Rot Antibiotics (160 coins)
- **Trigger**: Dirty water conditions

---

## 💊 Medicine Details

### Disease Cures
| Medicine | Cost | Heals | Effect |
|----------|------|-------|--------|
| **Anti-Fungus** | 150 | 25 | Cures White Fungus |
| **Dropsy Treat** | 200 | 25 | Cures Dropsy |
| **Anti-Ich** | 180 | 20 | Cures Ich Parasite |
| **Fin Rot Antibiotics** | 160 | 22 | Cures Fin Rot |

### General Tonics
| Medicine | Cost | Heals | Effect |
|----------|------|-------|--------|
| **Super Tonic** | 120 | 40 | General health boost |
| **Stress Relief** | 100 | 15 | Reduce stress -25 for 5 min |
| **Vitamin Boost** | 80 | 30 | Immunity support |
| **Revive Potion** | 500 | 80 | Emergency revival + disease cure |

---

## 🎯 Gameplay Mechanics

### Stress Effects on Gameplay

**At 0 Stress** (Perfect conditions):
- ✅ 0% health decay
- ✅ 100% disease resistance
- ✅ 100% breeding efficiency
- ✅ 100% sell price

**At 50 Stress** (Moderate stress):
- ⚠️ 1% health decay per second
- ⚠️ 75% disease resistance
- ⚠️ 70% breeding efficiency
- ⚠️ 80% sell price

**At 100 Stress** (Critical stress):
- 🔴 2% health decay per second
- 🔴 300% disease infection rate!
- 🔴 0% breeding efficiency (won't breed)
- 🔴 50% sell price

### Player Strategy

**To Keep Fish Healthy:**
1. ✅ Maintain tank conditions (24-28°C, pH 6.5-7.5)
2. ✅ Don't overcrowd (density ≤ 0.8)
3. ✅ Feed regularly (hunger < 60)
4. ✅ Install aerators and filters
5. ✅ Add decorations and plants
6. ✅ Keep water clean (ammonia < 0.1)

**If Fish Gets Sick:**
1. First → Check what disease
2. Buy specific cure medicine
3. Use medicine on fish
4. Monitor for recovery
5. Fix tank conditions to prevent spread

**Prevention is Cheaper:**
- Maintain good tank conditions = no disease = save money
- Sick fish have low value = lose money on sale
- Prevention cost: 100 coins/tonic < Loss from sick fish

---

## 📊 Console Testing

### Test Health System
```javascript
// Get a fish
const fish = window.GameSystems.husbandry.state.inventory[0];

// Check health
console.log('Health:', window.GameSystems.health.getHealthPercent(fish), '%');
console.log('Status:', window.GameSystems.health.getHealthStatus(fish));

// Damage fish
window.GameSystems.health.damage(fish, 30);
console.log('After damage:', fish.health);

// Heal fish
window.GameSystems.health.heal(fish, 20);
console.log('After healing:', fish.health);
```

### Test Stress System
```javascript
const fish = window.GameSystems.husbandry.state.inventory[0];
const pond = window.GameSystems.tankManager.getTank(fish.pondId);

// Calculate stress
const stress = window.GameSystems.stress.calculateStress(fish, pond);
console.log('Stress level:', stress);
console.log('Status:', window.GameSystems.stress.getStressLevel(stress));

// Disease multiplier
console.log('Disease chance multiplier:', window.GameSystems.stress.getDiseaseChanceMultiplier(stress));

// Breeding efficiency
console.log('Breeding efficiency:', window.GameSystems.stress.getBreedingEfficiency(stress) * 100, '%');

// Price multiplier
console.log('Sell price multiplier:', window.GameSystems.stress.getPriceMultiplierFromStress(stress) * 100, '%');
```

### Test Disease System
```javascript
const fish = window.GameSystems.husbandry.state.inventory[0];

// Infect manually (for testing)
fish.disease = 'ich';
fish.diseaseStartTime = Date.now();
console.log('Fish infected with:', fish.disease);

// Check disease info
const disease = window.GameSystems.disease.DISEASES[fish.disease];
console.log('Disease:', disease.name, 'Damage:', disease.damagePerSecond, 'HP/sec');

// Check duration
console.log('Infection duration:', window.GameSystems.disease.getInfectionDuration(fish), 'seconds');

// Try to cure
window.GameSystems.items.addItem('ich_cure', 1);
const result = window.GameSystems.disease.cure(fish, 'ich_cure');
console.log('Cure result:', result);
console.log('Fish disease now:', fish.disease);
```

### Test Medicine System
```javascript
// Check available medicines
console.log(window.GameSystems.medicine.MEDICINES);

// Get recommended medicine for disease
const rec = window.GameSystems.medicine.getRecommendedMedicine('fungus');
console.log('Recommended for fungus:', rec);

// Check if player has medicine
console.log('Has fungus cure?', window.GameSystems.medicine.hasMedicine('fungus_cure'));

// Buy medicine
window.GameSystems.medicine.buyMedicine('fungus_cure', 3);
console.log('Bought fungus cure');

// Use on fish
const fish = window.GameSystems.husbandry.state.inventory[0];
fish.disease = 'fungus';
const result = window.GameSystems.medicine.useMedicineOnFish(fish, 'fungus_cure');
console.log('Medicine used:', result);
```

---

## 🔗 Integration Points

### In husbandry.js
```javascript
// Integrated into tick() function:
if(window.GameSystems && window.GameSystems.health){
  const pond = f.pondId && window.GameSystems.tankManager ? 
    window.GameSystems.tankManager.getTank(f.pondId) : null;
  window.GameSystems.health.tick(f, pond, dt);
}

// Disease infection checks:
if(window.GameSystems && window.GameSystems.disease && f.pondId){
  const pond = f.pondId && window.GameSystems.tankManager ? 
    window.GameSystems.tankManager.getTank(f.pondId) : null;
  window.GameSystems.disease.rollDiseaseRisk(f, pond, dt);
}
```

### Events Emitted
```javascript
'fish_infected'   // {fish, disease, diseaseName}
'fish_treated'    // {fish, disease, diseaseName}
'fish_died'       // {fish}
'medicine_used'   // {fish, medicine, medicineName}
```

### Load Order (index.html)
```html
<!-- Part 9: Time & Events (required) -->
<script src="modules/time.js"></script>
<script src="modules/events.js"></script>

<!-- Part 10: Items, Disease, Progression (base systems) -->
<script src="modules/items.js"></script>
<script src="modules/disease.js"></script>
<script src="modules/progression.js"></script>

<!-- Part 10 Enhanced: Health, Stress, Medicine (depends on above) -->
<script src="modules/health.js"></script>
<script src="modules/stress.js"></script>
<script src="items/medicine.js"></script>

<!-- Then: breeding.js, husbandry.js (uses health/stress/disease) -->
```

---

## 🎮 Gameplay Examples

### Example 1: Preventing Disease
```javascript
// Player maintains good tank
pond.temperature = 26;    // Optimal
pond.pH = 7.0;            // Optimal
pond.ammonia = 0.05;      // Very low
pond.waterQuality = 95;   // Excellent

// Fish stays healthy
fish.stress = 5;          // Minimal
fish.health = 100;        // Perfect
fish.disease = null;      // No illness

// Result: Fish worth full price when sold
```

### Example 2: Sick Fish Crisis
```javascript
// Poor tank management
pond.temperature = 30;    // Too hot
pond.pH = 8.5;            // Too high
pond.ammonia = 0.8;       // High
pond.waterQuality = 40;   // Poor

// Fish gets stressed and sick
fish.stress = 85;         // Very high!
fish.disease = 'dropsy';  // Gets infected

// Health decays fast (-0.5 HP/sec from disease, -1.7 HP/sec from stress)
// Unless player buys and uses Dropsy Treatment (200 coins)

// Result: Either spend 200 to cure or lose fish
```

### Example 3: Emergency Care
```javascript
// Fish nearly dead (5 HP)
fish.health = 5;
fish.disease = 'ich';

// Player panics, buys Revive Potion (500 coins)
window.GameSystems.medicine.useMedicineOnFish(fish, 'revive_potion');

// Result:
// - Fish health → 85 (80 + base 5)
// - Disease cured
// - Very expensive but saves the fish!
```

---

## 📈 Balancing & Tuning

To adjust difficulty:

### Easy Mode (Fish survive longer)
- Lower baseInfectionRate in disease.js (÷2)
- Lower damagePerSecond values (×0.5)
- Medicine cheaper
- Tank equipment more effective

### Hard Mode (Challenging management)
- Higher baseInfectionRate (×1.5)
- Higher damagePerSecond (×1.5)
- Medicine expensive
- Stress multiplier higher (×1.2)

### Example: Easy Mode Patch
```javascript
// In disease.js DISEASES constant
'fungus': {
  baseInfectionRate: 0.001,    // Was 0.002, now half as likely
  damagePerSecond: 0.15,        // Was 0.3, half damage
  ...
}

// In medicine.js MEDICINES constant
'fungus_cure': {
  cost: 75,                     // Was 150
  ...
}
```

---

## 🚀 What This Adds to Gameplay

### 1. **Daily Engagement**
Players must check fish health daily or they die → higher retention

### 2. **Economic Loop**
- Buy medicine when fish sick (spending coins)
- Maintain tank to prevent disease (investing in aerators/filters)
- Sick fish sell for less (money loss if neglected)

### 3. **Strategic Depth**
- Balance: Safe tank vs aggressive breeding
- Prevention vs treatment costs
- Which fish to save/sell

### 4. **Tension/Narrative**
- "My favorite fish is sick!" emotionality
- Pressure to come back and check
- Celebration when fish recovers

### 5. **Realism**
- Makes aquarium feel like living system
- Stakes: fish can actually die
- Consequences for neglect

---

## 📋 Next Steps

### Optional Enhancements
- [ ] Visual health bar in UI
- [ ] Disease icons on fish cards
- [ ] Stress meter display
- [ ] Auto-buy best medicine when fish sick
- [ ] Fish quarantine system (prevent spread)
- [ ] Antibiotic resistance (repeated cures less effective)
- [ ] Seasonal diseases (winter = more fungus)
- [ ] Breeding prevents disease temporarily

### Integration with UI
- Display health %, disease status, stress level
- Quick buttons to buy/use medicine
- Alert when fish critical health
- Disease warning before critical

---

## Summary

**Part 10 Enhanced Status**: ✅ **100% COMPLETE**

You now have:
- 💚 **Health System** — HP management with regeneration
- 😰 **Stress System** — 10+ environmental factors
- 🦠 **Disease System** — 4 diseases, realistic mechanics
- 💊 **Medicine System** — 8 items to treat/tonics

**The game is now more alive!** Fish actually die, get sick, require management. This makes the economy matter (need coins for medicine), makes daily engagement important (check health), and adds emotional stakes to the game.

🐟✨ **Happy fish breeding!** ✨🐟
