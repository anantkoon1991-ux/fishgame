/*
 modules/husbandry.js
 ระบบจัดการการเลี้ยงปลา (inventory, growth, feeding, health, auto-feed, save/load)
 Integrates with: window.GameSystems.breeding, window.GameSystems.tankManager, window.GameSystems.economy
 Exposes: window.GameSystems.husbandry and window.GameSystems._tickHusbandry (called by engine)
*/

(function(){
  // utils
  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
  function uid(prefix){ return (prefix||'f') + '_' + Date.now() + '_' + Math.floor(Math.random()*9999); }
  function now(){ return Date.now(); }

  // load species master data if exists (optional)
  let speciesTable = null;
  if(window.Loader && typeof window.Loader.loadJSON === 'function'){
    // non-blocking load if file present
    window.Loader.loadJSON('data/fish-data.json').then(d=>{
      speciesTable = d.fish || d;
      console.log('[Husbandry] loaded speciesTable', speciesTable && Object.keys(speciesTable).length);
    }).catch(()=>{ /* ignore */ });
  }

  const state = {
    inventory: [],    // array of fish objects
    food: 50,
    hormones: 1,
    autoFeed: false,
    lastAutoFeedAt: 0,
    savedAt: 0
  };

  // default parameters (tweakable)
  const PARAMS = {
    hungerRatePerTick: 0.8,      // hunger increment per tick (tick = 1 second by default)
    hungerMax: 100,
    feedRestore: 30,             // hunger reduced per feed action
    growthBaseRate: 0.02,        // growth per tick baseline
    adultAgeDays: 15,            // age threshold to be adult
    breederAgeDays: 30           // minimum age for breeding
  };

  // helper to create fish instance from species master or seed
  function createFishFromSpecies(specId, options){
    options = options || {};
    const speciesData = (speciesTable && speciesTable[specId]) ? speciesTable[specId] : null;
    const name = speciesData ? speciesData.name : (options.name || specId || 'Unknown Fish');
    const rarity = options.rarity || (speciesData ? (speciesData.tier || 'C') : (options.rarity || 'C'));
    const genotype = options.genotype || (speciesData && speciesData.defaultGenotype ? speciesData.defaultGenotype : {
      growthScore: Math.floor(30 + Math.random()*50),
      skinValue: Math.floor(Math.random()*200),
      weightValue: Math.floor(Math.random()*200)
    });

    const f = {
      id: uid('fish'),
      species: specId,
      name: name,
      rarity: rarity,
      level: options.level || 1,
      genotype: genotype,
      age_seconds: options.age_seconds || 0, // internal seconds
      age_days: Math.floor((options.age_seconds||0)/(3600*24)),
      hunger: options.hunger != null ? options.hunger : Math.floor(Math.random()*20),
      health: options.health != null ? options.health : 100,
      pondId: options.pondId || null,
      weight: options.weight || Math.max(1, Math.round((genotype.weightValue||50)/10)),
      createdAt: now(),
      extra: options.extra || {}
    };

    // register to economy price curves if available
    try {
      if(window.GameSystems && window.GameSystems.economy && typeof window.GameSystems.economy.registerFish === 'function'){
        window.GameSystems.economy.registerFish(f);
      }
    } catch(e){ /* ignore */ }

    return f;
  }

  // spawn random fish (for starter / test)
  function spawnRandom(specId){
    // if specId provided, use that; else pick random from speciesTable or fallback to generic
    let sid = specId;
    if(!sid){
      if(speciesTable){
        const keys = Object.keys(speciesTable);
        sid = keys[Math.floor(Math.random()*keys.length)];
      } else {
        sid = 'RandomFish_' + Math.floor(Math.random()*1000);
      }
    }
    const fish = createFishFromSpecies(sid, {});
    state.inventory.push(fish);
    return fish;
  }

  // feed single fish by id
  function feedFish(id, amount){
    const fish = state.inventory.find(f=>f.id === id);
    if(!fish) return false;
    if(state.food <= 0) return false;
    amount = amount || PARAMS.feedRestore;
    fish.hunger = clamp(fish.hunger - amount, 0, PARAMS.hungerMax);
    // reduce food stock (1 unit per feed action)
    state.food = Math.max(0, state.food - 1);
    // slight health restore
    fish.health = clamp(fish.health + Math.round(amount*0.15), 0, 100);
    return true;
  }

  // feed all fish (bulk)
  function feedAll(){
    if(state.food <= 0) return false;
    state.inventory.forEach(f=>{
      f.hunger = clamp(f.hunger - PARAMS.feedRestore, 0, PARAMS.hungerMax);
      f.health = clamp(f.health + Math.round(PARAMS.feedRestore*0.12), 0, 100);
    });
    state.food = Math.max(0, state.food - 1);
    return true;
  }

  function toggleAutoFeed(){
    state.autoFeed = !state.autoFeed;
    return state.autoFeed;
  }

  // tick: called by engine at tick rate (dt in seconds)
  function tick(dt){
    // progress age and hunger/growth
    state.inventory.forEach(f=>{
      // age
      f.age_seconds = (f.age_seconds || 0) + dt;
      f.age_days = Math.floor(f.age_seconds / (3600*24));

      // hunger increase
      f.hunger = clamp((f.hunger || 0) + PARAMS.hungerRatePerTick * dt, 0, PARAMS.hungerMax);

      // health affected by pond conditions if pondId present
      if(f.pondId && window.GameSystems && window.GameSystems.tankManager && typeof window.GameSystems.tankManager.getTank === 'function'){
        const pond = window.GameSystems.tankManager.getTank(f.pondId);
        if(pond){
          // pH penalty
          if(pond.pH < 6.5 || pond.pH > 8.5){
            f.health = clamp(f.health - (0.02 * dt), 0, 100);
          }
          // temperature penalty (assume ideal is 24-26)
          if(pond.temperature < 20 || pond.temperature > 28){
            f.health = clamp(f.health - (0.01 * dt), 0, 100);
          }
          // cleanliness penalty
          if(pond.cleanliness < 30){
            f.health = clamp(f.health - (0.03 * dt), 0, 100);
          }
        }
      }

      // if starving, health decreases faster
      if(f.hunger >= 85){
        f.health = clamp(f.health - 0.05 * (f.hunger/100) * dt, 0, 100);
      }

      // === HEALTH / DISEASE / STRESS SYSTEM (Part 10) ===
      // Integrate with health, stress, and disease systems if available
      if(window.GameSystems && window.GameSystems.health){
        const pond = f.pondId && window.GameSystems.tankManager ? window.GameSystems.tankManager.getTank(f.pondId) : null;
        // Call health tick for stress, disease damage, regeneration
        window.GameSystems.health.tick(f, pond, dt);
      }

      // Disease infection roll
      if(window.GameSystems && window.GameSystems.disease && f.pondId){
        const pond = f.pondId && window.GameSystems.tankManager ? window.GameSystems.tankManager.getTank(f.pondId) : null;
        window.GameSystems.disease.rollDiseaseRisk(f, pond, dt);
      }

      // growth progression (increase level/weight slowly based on genotype growthScore and food/water)
      const growthFactor = ( (f.genotype && f.genotype.growthScore ? f.genotype.growthScore/100 : 0.5) + 0.5 ); // 0.5..1.5
      const foodFactor = (1 - (f.hunger/100)); // 0..1
      let waterFactor = 1.0;
      if(f.pondId && window.GameSystems && window.GameSystems.tankManager){
        const pond = window.GameSystems.tankManager.getTank(f.pondId);
        if(pond){
          waterFactor = 1.0;
          if(pond.pH < 6.5 || pond.pH > 8.5) waterFactor *= 0.6;
          if(pond.cleanliness < 30) waterFactor *= 0.5;
        }
      }
      // growth increment
      const growthInc = PARAMS.growthBaseRate * growthFactor * foodFactor * waterFactor * dt;
      // accumulate maturity in extra.maturity
      f.extra = f.extra || {};
      f.extra.maturity = (f.extra.maturity || 0) + growthInc;
      // level up every maturity 1.0 threshold -> increase level
      if(f.extra.maturity >= 1.0){
        const levelsGained = Math.floor(f.extra.maturity);
        f.level = (f.level || 1) + levelsGained;
        f.extra.maturity -= levelsGained;
        // weight gain
        f.weight = Math.round(f.weight + (levelsGained * ( (f.genotype && f.genotype.weightValue||50)/100 )));
      }
    });

    // auto-feed logic (once every 10 seconds)
    if(state.autoFeed){
      const nowTs = now();
      if(nowTs - state.lastAutoFeedAt >= 10000){
        // feed only if food available and some fish hungry
        const hungry = state.inventory.some(f=> f.hunger > 40);
        if(hungry && state.food > 0){
          state.inventory.forEach(f=>{ if(f.hunger > 40) f.hunger = clamp(f.hunger - 15, 0, PARAMS.hungerMax); });
          state.food = Math.max(0, state.food - 1);
        }
        state.lastAutoFeedAt = nowTs;
      }
    }
  }

  // sell fish helper (used by market UI if needed)
  function removeFishById(id){
    const idx = state.inventory.findIndex(x=>x.id === id);
    if(idx >= 0) return state.inventory.splice(idx,1)[0];
    return null;
  }

  // find breeders eligible for breeding
  function findBreeders(criteria){
    criteria = criteria || {};
    // filter by age and health and optional species
    return state.inventory.filter(f=>{
      if((f.age_days||0) < (criteria.minAgeDays || PARAMS.breederAgeDays)) return false;
      if(f.health < (criteria.minHealth || 60)) return false;
      if(criteria.species && f.species !== criteria.species) return false;
      return true;
    });
  }

  // Export save (simple JSON)
  function exportSave(){
    state.savedAt = now();
    const save = JSON.stringify(state);
    // optional: also save to localStorage
    try { localStorage.setItem('husbandry_save_v1', save); } catch(e){}
    return save;
  }

  function importSave(jsonStr){
    try{
      const o = (typeof jsonStr === 'string') ? JSON.parse(jsonStr) : jsonStr;
      // minimal validation
      if(o && o.inventory) {
        state.inventory = o.inventory;
        state.food = o.food || 0;
        state.hormones = o.hormones || 0;
        state.autoFeed = !!o.autoFeed;
        state.lastAutoFeedAt = o.lastAutoFeedAt || 0;
        state.savedAt = o.savedAt || 0;
        return true;
      }
    }catch(e){ console.warn('import save failed', e); }
    return false;
  }

  function loadFromLocal(){
    try{
      const s = localStorage.getItem('husbandry_save_v1');
      if(s) importSave(s);
    } catch(e){ /* ignore */ }
  }

  // public API
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.husbandry = {
    spawnRandom: spawnRandom,
    createFishFromSpecies: createFishFromSpecies,
    feedFish: feedFish,
    feedAll: feedAll,
    toggleAutoFeed: toggleAutoFeed,
    findBreeders: findBreeders,
    removeFishById: removeFishById,
    exportSave: exportSave,
    importSave: importSave,
    state: state,
    PARAMS: PARAMS
  };

  // tick hook used by Engine
  window.GameSystems._tickHusbandry = tick;

  // load saved state if exists
  loadFromLocal();

  console.log('[Husbandry] loaded. inventory size:', state.inventory.length);
})();
