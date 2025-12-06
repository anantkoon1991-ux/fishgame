# PART 10 ENHANCED — Quick API Reference

## Health System

```javascript
// Get fish health info
fish.health                                    // Current HP (0-100)
window.GameSystems.health.getHealthPercent(f) // 0-100%
window.GameSystems.health.getHealthStatus(f)  // 'excellent'/'good'/'fair'/'poor'/'critical'

// Modify health
window.GameSystems.health.heal(fish, 30)      // +30 HP
window.GameSystems.health.damage(fish, 50)    // -50 HP
```

## Stress System

```javascript
// Calculate stress
const stress = window.GameSystems.stress.calculateStress(fish, pond)  // 0-100+

// Get info from stress
window.GameSystems.stress.getStressLevel(stress)           // 'relaxed'/'calm'/...
window.GameSystems.stress.getDiseaseChanceMultiplier(stress)  // 1.0 to 3.0
window.GameSystems.stress.getBreedingEfficiency(stress)    // 100% to 0%
window.GameSystems.stress.getPriceMultiplierFromStress(s)  // 100% to 50%
```

**Stress Factors** (add to stress):
- Temperature deviation
- pH deviation
- Ammonia (very high impact!)
- Nitrite
- Low oxygen
- Poor water quality
- Hunger
- Overcrowding
- Being sick
- Being injured

**Stress Reducers** (subtract from stress):
- Decorations (-5)
- Plants (-8)
- Aerator (-10)
- Filter (-12)

## Disease System

```javascript
// Disease types
window.GameSystems.disease.DISEASES = {
  'fungus',    // White Fungus — 0.3 HP/sec, cure: fungus_cure
  'dropsy',    // Dropsy — 0.5 HP/sec, cure: dropsy_cure
  'ich',       // Ich Parasite — 0.2 HP/sec, cure: ich_cure
  'finrot'     // Fin Rot — 0.15 HP/sec, cure: finrot_cure
}

// Check disease
fish.disease                                           // null or disease name
window.GameSystems.disease.getInfectionDuration(fish)  // seconds infected
window.GameSystems.disease.isDiseaseSerious(fish)      // > 60 sec?

// Cure disease
window.GameSystems.disease.cure(fish, 'ich_cure')     // true if successful

// Get pond stats
window.GameSystems.disease.getDiseaseStats(pond)      // {fungus: 2, ich: 1}
window.GameSystems.disease.getInfectionSpreadRisk(pond) // 0-100%
```

## Medicine System

```javascript
// Medicine inventory
window.GameSystems.medicine.getMedicineInventory()    // {fungus_cure: 2, ...}
window.GameSystems.medicine.hasMedicine('ich_cure')   // true/false

// Buy medicine
window.GameSystems.medicine.buyMedicine('fungus_cure', 2)  // costs coins

// Use medicine
window.GameSystems.medicine.useMedicineOnFish(fish, 'fungus_cure')

// Get recommended cure for disease
window.GameSystems.medicine.getRecommendedMedicine('ich')  // {medicineId, medicine}
```

## Disease Cures

| Disease | Medicine | Cost | Notes |
|---------|----------|------|-------|
| Fungus | fungus_cure | 150 | Heals 25 HP |
| Dropsy | dropsy_cure | 200 | Heals 25 HP |
| Ich | ich_cure | 180 | Heals 20 HP |
| Fin Rot | finrot_cure | 160 | Heals 22 HP |

## Tonics

| Tonic | Cost | Effect |
|-------|------|--------|
| Super Tonic | 120 | Heal 40 HP |
| Stress Relief | 100 | Heal 15 HP + reduce stress 25 for 5 min |
| Vitamin Boost | 80 | Heal 30 HP |
| Revive Potion | 500 | Emergency: Heal 80 HP + cure any disease |

## Events

```javascript
// Listen to health events
window.GameSystems.events.on('fish_infected', ({fish, disease, diseaseName}) => {
  console.log(`${fish.name} got ${diseaseName}!`);
});

window.GameSystems.events.on('fish_treated', ({fish, disease, diseaseName}) => {
  console.log(`${fish.name} cured of ${diseaseName}`);
});

window.GameSystems.events.on('fish_died', ({fish}) => {
  console.log(`${fish.name} died`);
});

window.GameSystems.events.on('medicine_used', ({fish, medicine, medicineName}) => {
  console.log(`Used ${medicineName} on ${fish.name}`);
});
```

## Complete Workflow

```javascript
// 1. Fish gets sick (automatic)
// Listen to: 'fish_infected' event

// 2. Check what disease
const disease = window.GameSystems.disease.DISEASES[fish.disease];
console.log('Disease:', disease.name);

// 3. Get recommended medicine
const rec = window.GameSystems.medicine.getRecommendedMedicine(fish.disease);

// 4. Buy medicine if needed
if (!window.GameSystems.medicine.hasMedicine(rec.medicineId)) {
  window.GameSystems.medicine.buyMedicine(rec.medicineId, 1);
}

// 5. Use medicine
window.GameSystems.medicine.useMedicineOnFish(fish, rec.medicineId);

// 6. Listen to: 'fish_treated' event → fish recovered!
```

## UI Display Recommendations

```javascript
// Health bar color
const health = window.GameSystems.health.getHealthPercent(fish);
let color = '#00FF00'; // green
if (health < 50) color = '#FFFF00'; // yellow
if (health < 25) color = '#FF0000'; // red

// Stress indicator
const stress = window.GameSystems.stress.calculateStress(fish, pond);
const color = window.GameSystems.stress.getStressColor(stress);

// Disease indicator
if (fish.disease) {
  const disease = window.GameSystems.disease.DISEASES[fish.disease];
  console.log(`${disease.icon} ${disease.name}`);
  // Show medicine button: Get recommended cure and allow purchase/use
}

// Price estimate
const basePrice = 100; // example
const priceMultiplier = window.GameSystems.stress.getPriceMultiplierFromStress(stress);
const finalPrice = basePrice * priceMultiplier;
```

## Automated Flow (Already Running)

These happen automatically in the game loop:

1. **Every frame** (via husbandry.tick):
   - Calculate stress for each fish
   - Apply stress damage to health
   - Apply disease damage to health
   - Check for natural regeneration
   - Roll for disease infection

2. **Events auto-emit**:
   - 'fish_infected' when disease occurs
   - 'fish_treated' when medicine used
   - 'fish_died' when health = 0
   - 'medicine_used' when item applied

3. **No manual setup needed** — just listen to events and display UI!

---

## Example: Complete Disease Management UI

```javascript
function updateFishHealthUI(fish) {
  if (!fish) return;
  
  // Health bar
  const healthPercent = window.GameSystems.health.getHealthPercent(fish);
  updateHealthBar(healthPercent);
  
  // Stress indicator
  const pond = getPondForFish(fish);
  const stress = window.GameSystems.stress.calculateStress(fish, pond);
  updateStressBar(stress);
  
  // Disease info
  if (fish.disease) {
    const disease = window.GameSystems.disease.DISEASES[fish.disease];
    showDiseaseBadge(disease);
    
    // Show cure button
    const rec = window.GameSystems.medicine.getRecommendedMedicine(fish.disease);
    showButton('Treat', () => {
      if (!window.GameSystems.medicine.hasMedicine(rec.medicineId)) {
        // Buy medicine
        window.GameSystems.medicine.buyMedicine(rec.medicineId, 1);
      }
      // Use medicine
      window.GameSystems.medicine.useMedicineOnFish(fish, rec.medicineId);
      updateFishHealthUI(fish); // Refresh display
    });
  } else {
    // Show preventive tonics
    showButton('Super Tonic (120 coins)', () => {
      window.GameSystems.medicine.buyMedicine('super_tonic', 1);
      window.GameSystems.medicine.useMedicineOnFish(fish, 'super_tonic');
      updateFishHealthUI(fish);
    });
  }
}
```

---

## Console Testing Checklist

```javascript
// Test health
const f = window.GameSystems.husbandry.state.inventory[0];
window.GameSystems.health.damage(f, 50);
window.GameSystems.health.heal(f, 25);
console.log(f.health, window.GameSystems.health.getHealthPercent(f));

// Test stress
const p = window.GameSystems.tankManager.getTank(f.pondId);
const s = window.GameSystems.stress.calculateStress(f, p);
console.log('Stress:', s, window.GameSystems.stress.getStressLevel(s));

// Test disease
f.disease = 'ich';
console.log(window.GameSystems.disease.DISEASES.ich);

// Test medicine
window.GameSystems.items.addItem('ich_cure', 1);
window.GameSystems.disease.cure(f, 'ich_cure');
console.log('Cured!', f.disease);
```

**All ready!** 🎮
