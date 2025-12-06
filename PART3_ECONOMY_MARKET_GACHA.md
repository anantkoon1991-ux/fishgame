# Fish Breeder 3D — Part 3: Economy, Market UI, Gacha System

## ประวัติการอัพเดต

**Part 3 สร้างเสร็จแล้ว!** ✓

- ✅ `modules/economy.js` — Complete market simulator with demand model
- ✅ `modules/marketUI.js` — Polished mobile-friendly UI
- ✅ `modules/gacha.js` — Multi-pull gacha with pity system
- ✅ Updated `index.html` — Correct load order (economy → marketUI → gacha)
- ✅ Updated `core/engine.js` — Economy tick integration
- ✅ Updated `game-3d.js` — Market initialization

## Part 3 ระบบ

### 1. Economy System (modules/economy.js)

#### Features
- **Dynamic Pricing** 💰
  - Demand model (Ornstein-Uhlenbeck process)
  - Rarity multipliers (C: 1.0x → SSR: 30x)
  - Age factor (adults sell better)
  - Health & weight multipliers
  - Price history tracking

- **Species Master Data** 📊
  - Register species with basePrice, tier, name
  - Auto-generate demand state per species

- **Fish Instance Registration** 🐠
  - Register each fish at spawn/gacha/breeding
  - Cache base price
  - Track price history (up to 200 entries)

- **Market API** 📦
  - `registerSpecies(spec)` — Register species master
  - `registerFishInstance(fish)` — Register individual fish
  - `getPrice(fishOrId)` — Get dynamic price
  - `sellFish(fishOrId, options)` — Sell fish, credit coins
  - `historyFor(fishId)` — Get price history

#### Price Calculation
```
price = basePrice * demandFactor * ageFactor * healthFactor * weightFactor

basePrice = rarity_mult * genotype_weight * species_base
ageFactor = (days >= 15) ? 1.0 + (days-15)*0.02 : 0.6 + (days/15)*0.4
healthFactor = health / 100 (clamped 0.1-1.2)
weightFactor = 1 + (weight-1)*0.03
demandFactor = mean-reverting random walk (0.2-3.5 range)
```

#### Example
```javascript
// Register species
window.GameSystems.economy.registerSpecies({
  id: 'goldfish',
  name: 'Goldfish',
  basePrice: 50,
  tier: 'C'
});

// Register fish instance
const fish = window.GameSystems.husbandry.spawnRandom();
window.GameSystems.economy.registerFishInstance(fish);

// Get current price
const price = window.GameSystems.economy.getPrice(fish);
console.log('Current price:', price); // e.g., 142 coins

// Sell fish
const result = window.GameSystems.economy.sellFish(fish.id, {autoRemove: true});
console.log('Sold for:', result.price); // Removed from inventory + credited coins
```

### 2. Market UI (modules/marketUI.js)

#### Features
- **Mobile-Friendly** 📱
  - Slide-in panel (right side)
  - Responsive layout
  - Touch-friendly buttons

- **Inventory View** 🐠
  - Display all fish with:
    - Rarity badge (C/UC/R/SR/SSR)
    - Name, level, age, health
    - **Dynamic price** from economy

- **Actions** ⚙️
  - **Sell** — Immediate coin payout
  - **Inspect** — View detailed stats
  - **Buy Food** — 50฿ for 10 food

- **Wallet Display** 💳
  - Show coins & gems in header

#### API
```javascript
window.GameSystems.marketUI.open()     // Show market
window.GameSystems.marketUI.close()    // Hide market
window.GameSystems.marketUI.render()   // Refresh UI
```

#### Screenshot-like Layout
```
┌─────────────────────────────────────────┐
│ Market       Coins: 1000  Gems: 50   ✕  │
├─────────────────────────────────────────┤
│ [R] Goldfish                    142 ฿   │
│     lvl 5 • 3d • hp 98      [Sell] [Ins]│
│                                          │
│ [UC] Betta                     400 ฿    │
│      lvl 1 • 0d • hp 100    [Sell] [Ins]│
│                                          │
│ [SSR] Emperor Koi             1200 ฿    │
│       lvl 2 • 1d • hp 95    [Sell] [Ins]│
├─────────────────────────────────────────┤
│ [Buy Food (10) - 50฿]  You have 50 food│
└─────────────────────────────────────────┘
```

### 3. Gacha System (modules/gacha.js)

#### Features
- **Pity System** 🎲
  - Max pity: 90 pulls (guarantees SSR)
  - Soft pity: Starting at pull 60, SSR chance increases
  - Auto-reset on SSR pull

- **Rarity Pools** 🌟
  ```
  C (Common):    70% | 40 species types
  UC (Uncommon): 22% | 25 species types
  R (Rare):       6% | 15 species types
  SR (Super):    1.7% | 5 species types
  SSR (Legend):  0.3% | 1-2 species types
  ```

- **Species Selection** 🐟
  - Each rarity has weighted species pool (Thai fish names)
  - Thai species: ปลาดุก, ปลาช่อน, ปลาบึก, etc.

- **Multi-Pull** 🎁
  - `singlePull()` — Pull once (1 gem)
  - `multiPull(n)` — Pull n times (n gems)
  - Auto deduct gems from `market.gems`

- **Fish Creation** ✨
  - Creates fish via `husbandry.createFishFromSpecies()`
  - Auto-registers to economy
  - Assigns to first available pond
  - Pushes to husbandry inventory

#### Example
```javascript
// Setup
window.GameSystems.market.gems = 100;

// Single pull
const result = window.GameSystems.gacha.singlePull();
console.log(result);
// { rarity: 'R', species: 'ปลาเสือตอ (Tiger Fish)', fish: {...} }

// Multi-pull 10x
const multi = window.GameSystems.gacha.multiPull(10);
console.log(multi);
// { success: true, results: [...], pityCount: 5 }

// Check pity counter
console.log('Pity:', window.GameSystems.gacha.state.pity); // 5/90
```

#### Pity Mechanics
```
Pull #1-59:    0.3% SSR, 1.7% SR, 6% R, 22% UC, 70% C
Pull #60-89:   Increased SSR (soft pity ramp-up)
Pull #90:      100% SSR (hard guarantee)

On SSR pull:   pity resets to 0
```

## Integration Flow

```
GameEngine Loop
  ├── Engine.tick(dt)
  │   ├── _tickHusbandry(dt) — Age, hunger, growth
  │   ├── tankManager.tick(dt) — Tank conditions
  │   └── economy.tick() — Demand evolution
  │
  ├── User pulls gacha
  │   ├── gacha.multiPull(n)
  │   │   ├── Deduct n gems from market.gems
  │   │   ├── Roll rarity (with pity)
  │   │   ├── Pick species from pool
  │   │   ├── Create fish via husbandry
  │   │   ├── Register to economy
  │   │   └── Return fish objects
  │   │
  │   └── Display reveal UI (gachaReveal.reveal)
  │
  ├── User opens market
  │   ├── marketUI.open()
  │   ├── Loop through husbandry.inventory
  │   ├── Call economy.getPrice(fish) for each
  │   └── Display prices dynamically
  │
  └── User sells fish
      ├── economy.sellFish(fishId)
      ├── Credit coins to market.money
      ├── Remove from inventory
      └── Delete price history
```

## Market Wallet (window.GameSystems.market)

```javascript
{
  money: 1000,    // Coins (from initial, gacha rerolls, fish sales)
  gems: 50,       // Gems (premium, limited source)
  food: 50        // Food stock (bought via market)
}
```

#### Coin Sources
- Initial allocation: 1000
- Selling fish: Dynamic price
- Future: Tasks, breeding rewards, etc.

#### Gem Sources
- Initial: 50
- Purchase (real money): TBD
- Events/login: TBD

## Data Flow Example

### Scenario: Gacha Pull → Sell
```
1. Player has 50 gems, 1000 coins
2. Click "Gacha" → multiPull(10) called
   ├── Cost: 10 gems → market.gems = 40
   └── Results: [5x C, 3x UC, 1x R, 1x SSR]
3. 11 new fish appear in husbandry.inventory
4. Each registered in economy (basePrice cached)
5. Open market UI
   ├── Show 11 fish cards
   ├── Pull prices dynamically (economy.getPrice)
   ├── Example: SSR fish → 1200 coins
6. Click "Sell" on SSR fish
   ├── economy.sellFish(fish.id) called
   ├── market.money += 1200 → 2200 coins
   ├── Remove from inventory
   └── Delete price history
7. UI updates → "Sold for 1200 ฿"
```

## Configuration

### Economy (modules/economy.js)
```javascript
const RARITY_MULT = {
  C:   1.0,      // common base
  UC:  1.6,      // uncommon multiplier
  R:   3.5,      // rare
  SR:  9.0,      // super rare
  SSR: 30.0      // super super rare
};

const DEMAND_CONFIG = {
  mean: 1.0,     // long-term mean
  theta: 0.01,   // mean reversion speed
  sigma: 0.02    // volatility
};
```

### Gacha (modules/gacha.js)
```javascript
const RARITY_WEIGHTS = {
  C:   700,  // 70.0%
  UC:  220,  // 22.0%
  R:   60,   //  6.0%
  SR:  17,   //  1.7%
  SSR: 3     //  0.3%
};

const PITY = {
  maxPity: 90,           // Hard guarantee
  guarantee: 'SSR',
  softPityStart: 60,     // Soft pity begins here
  softPityIncrease: 0.02 // % increase per pull in soft pity
};
```

## Testing (Console Commands)

```javascript
// 1. Start engine
GameEngine.init({tickRate:1});
GameEngine.start();

// 2. Check market
console.log(window.GameSystems.market);
// {money: 1000, gems: 50, food: 50}

// 3. Gacha pull 10x
const r = window.GameSystems.gacha.multiPull(10);
console.log('Pulled:', r.results.length, 'fish');
console.log('Gems left:', window.GameSystems.market.gems);
console.log('Pity:', window.GameSystems.gacha.state.pity);

// 4. Check prices
const inv = window.GameSystems.husbandry.state.inventory;
inv.forEach(f => {
  const p = window.GameSystems.economy.getPrice(f);
  console.log(f.name, '→', p, '฿');
});

// 5. Sell a fish
const fish = inv[0];
const result = window.GameSystems.economy.sellFish(fish.id);
console.log('Sold for:', result.price, '฿');
console.log('Coins now:', window.GameSystems.market.money);

// 6. Open market UI
window.GameSystems.marketUI.open();

// 7. Buy food
// (Click button in UI, or:)
const m = window.GameSystems.market;
m.money -= 50; m.food += 10;
window.GameSystems.marketUI.render();
```

## Known Issues & TODOs

- ❌ No real-money gem purchase system yet
- ❌ No pity guarantee display in UI
- ❌ Demand model doesn't account for seasonal changes
- ❌ No fish breeding for economy (genetic variants)
- ❌ No time-based rewards system
- ⚠️ Gacha reveal animation minimal (Part 6 will expand)

## Next Steps (Part 4+)

- Part 4: 3D Fish models, Fish3DManager, particle effects
- Part 5: Advanced breeding UI, genetic cross-breeding with price curves
- Part 6: Seasonal demand shifts, limited-time events
- Part 7: Premium shop, daily login rewards, battle pass
- Part 8: Analytics dashboard, economy tuning

---

**Last Updated**: Dec 6, 2025  
**Status**: Part 3 Complete ✓  
**Ready for**: Part 4 Development (3D Integration)
