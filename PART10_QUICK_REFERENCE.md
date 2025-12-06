# PART 10 API QUICK REFERENCE

## Items System (`window.GameSystems.items`)

### Buy Items
```javascript
window.GameSystems.items.buyItem('food_med', 2);
// Cost: 50 coins, returns {success, cost} or {success: false, reason}
```

### Use Items
```javascript
// On single fish
window.GameSystems.items.useItem('vitamin', {type: 'fish', id: fishId});

// On entire pond
window.GameSystems.items.useItem('food_small', {type: 'pond', id: pondId});

// Install equipment
window.GameSystems.items.useItem('oxygen_pump', {type: 'pond', id: pondId});
```

### Inventory
```javascript
window.GameSystems.items.state.items;
// {food_med: 5, vitamin: 2, antibiotic: 1}

window.GameSystems.items.addItem('food_small', 10);
window.GameSystems.items.removeItem('food_small', 1);
```

### Items List
```
food_small (10 coins) — Hunger -30, Health +2.4
food_med (25 coins) — Hunger -75, Health +9
vitamin (60 coins) — Health +15
cleaner (80 coins) — Ammonia -0.6, Turbidity -10
hormone (300 coins) — Breeding +0.15
oxygen_pump (500 coins) — Install aerator
filter_1 (400 coins) — Install filter
heater (200 coins) — Install heater
antibiotic (220 coins) — Cure disease
```

---

## Disease System (`window.GameSystems.disease`)

### Check Disease Status
```javascript
fish.diseases;  // ['bacterial_infection']
fish.health;    // Current health (0-100)
```

### Treat Fish
```javascript
window.GameSystems.disease.treatFishWithItem(fishId, 'antibiotic');
// Returns {success, cured}
```

### Disease Types
```
bacterial_infection — 0.1% daily, -2 HP/hour
fungal — 0.08% daily, -1.5 HP/hour
ammonia_poison — auto-trigger at ammonia ≥1.2, -3 HP/hour
```

### Manual Infection (Testing)
```javascript
window.GameSystems.disease.infectFish(fish, 'bacterial_infection');
```

### Auto Check
- Runs every game hour via `time.subscribeHour()`
- Checks all fish for stress-based infections
- Applies health decay
- Kills fish if health ≤ 0

---

## Progression System (`window.GameSystems.progression`)

### Check Progress
```javascript
const p = window.GameSystems.progression.state;
p.level;         // Current level (starts 1)
p.exp;           // Current EXP in level
p.expToNext;     // EXP needed for next level
p.unlocks;       // {extra_pond_slot, sr_breeding, auto_feeder_upgrade}
p.stats;         // {totalFishSold, totalBreeds, totalFeed}
```

### Gain EXP
```javascript
window.GameSystems.progression.giveExp(50);
// May trigger level up and unlocks

// Or via actions
window.GameSystems.progression.onFeed();      // 2 EXP
window.GameSystems.progression.onSell(200);   // ⌊200/50⌋ = 4 EXP
window.GameSystems.progression.onBreed(true); // 12 EXP (success)
```

### Level Formula
```
EXP for level N: 100 * 1.5^(N-1)
Level 1 → 100 EXP
Level 2 → 150 EXP
Level 3 → 225 EXP
... (exponential curve)
```

### Unlocks Timeline
```
Level 1: Default
Level 3: extra_pond_slot
Level 5: sr_breeding
Level 8: auto_feeder_upgrade
```

### Auto Integration
- Listens to events:
  - `feed_action` → +2 EXP
  - `sell_action` → +5-N EXP
  - `breed_result` → +3 or +12 EXP
- Saves to localStorage automatically

---

## Complete Example

```javascript
// 1. Buy and feed all fish
window.GameSystems.items.buyItem('food_med', 10);
window.GameSystems.husbandry.state.inventory.forEach((fish, idx) => {
  window.GameSystems.items.useItem('food_med', {type: 'fish', id: fish.id});
});
// Progression: +2 EXP per feed

// 2. Clean pond
const pond = window.GameSystems.tankManager.list()[0];
window.GameSystems.items.buyItem('cleaner', 2);
window.GameSystems.items.useItem('cleaner', {type: 'pond', id: pond.id});
// Reduces infection risk

// 3. Check level
const p = window.GameSystems.progression.state;
console.log(`Level ${p.level}: ${p.exp}/${p.expToNext} EXP`);

// 4. If fish gets infected
const infected = window.GameSystems.husbandry.state.inventory[0];
if(infected.diseases.length > 0) {
  window.GameSystems.items.buyItem('antibiotic', 1);
  window.GameSystems.disease.treatFishWithItem(infected.id, 'antibiotic');
}

// 5. Sell fish (level up)
window.GameSystems.events.emit('sell_action', {amount: 500});
// Progression: +10 EXP
```

---

## Events Emitted

**From Items System:**
- `'feed_action'` — When food item used on fish

**From Disease System:**
- `'fish_infected'` — {fish, disease}
- `'fish_treated'` — {fish, disease}
- `'fish_died'` — {fish}

**From Progression System:**
- `'player_level_up'` — {level, unlockedFeatures}

---

## State Persistence

All state saved to localStorage:
```javascript
localStorage.getItem('player_progress');
// {level, exp, expToNext, unlocks, stats}

localStorage.getItem('items_inventory');
// {food_med: 5, antibiotic: 2, ...}
```

Automatically restored on page reload.
