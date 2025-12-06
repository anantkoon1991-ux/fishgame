/*
 modules/gacha.js
 - Multi-pull gacha, pity system, species pools
 - On award: create fish instance (using husbandry.createFishFromSpecies), push to husbandry.inventory,
   register to economy, spawn 3D model via Fish3DManager (if available) and call UI reveal hooks
 - Deduct gems from player wallet (window.GameSystems.market.gems)
*/

(function(){
  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
  const POOLS = {
    // speciesId: weight
    C:   { poolName: 'C', weight: { 'ปลาดุก (Catfish)': 40, 'ปลานิล (Nile Tilapia)': 40, 'ปลาตะเพียน (Barb)': 20 } },
    UC:  { poolName: 'UC', weight: { 'ปลาช่อน (Snakehead)': 25, 'ปลาเทราต์ (Rainbow Trout)': 20, 'ปลาหมอสี (Flowerhorn)': 15, 'ปลาปิรันยา (Piranha)': 10 } },
    R:   { poolName: 'R', weight: { 'ปลาบึก (Mekong Giant Catfish)': 10, 'ปลาเสือตอ (Tiger Fish)': 10, 'ปลากระเบนราหู (Stingray)': 8 } },
    SR:  { poolName: 'SR', weight: { 'ปลาอารามัยป้า (Arapaima)': 3, 'ปลามังกรทอง (Golden Arowana)': 2 } },
    SSR: { poolName: 'SSR', weight: { 'ปลาคาร์ฟจักรพรรดิ (Emperor Koi)': 1 } }
  };

  // rares weights overall - will be converted to chances with pity
  const RARITY_WEIGHTS = { C:700, UC:220, R:60, SR:17, SSR:3 };

  // pity config
  const PITY = { maxPity: 90, guarantee: 'SSR', softPityStart: 60, softPityIncrease: 0.02 };

  // helper: weighted pick from object {key:weight}
  function weightedPickObj(obj){
    const keys = Object.keys(obj);
    const weights = keys.map(k=>obj[k]);
    const sum = weights.reduce((a,b)=>a+b,0);
    let r = Math.random()*sum, acc=0;
    for(let i=0;i<keys.length;i++){ acc+=weights[i]; if(r<=acc) return keys[i]; }
    return keys[keys.length-1];
  }

  // state
  const state = { pity: 0 };

  // compute rarity roll considering pity
  function rollRarity(){
    // if reached max pity
    if(state.pity >= PITY.maxPity) {
      state.pity = 0;
      return PITY.guarantee;
    }
    // compute baseline probabilities from weights
    const total = Object.values(RARITY_WEIGHTS).reduce((a,b)=>a+b,0);
    let r = Math.random()*total;
    // if soft pity, increase SSR chance progressively
    let ssrWeight = RARITY_WEIGHTS['SSR'];
    if(state.pity >= PITY.softPityStart) {
      ssrWeight += (state.pity - PITY.softPityStart) * (PITY.softPityIncrease * RARITY_WEIGHTS['SSR']);
    }
    const adj = Object.assign({}, RARITY_WEIGHTS, { SSR: ssrWeight });
    const keys = Object.keys(adj);
    const weights = keys.map(k=>adj[k]);
    const sum = weights.reduce((a,b)=>a+b,0);
    r = Math.random()*sum;
    let acc = 0;
    for(let i=0;i<keys.length;i++){
      acc += weights[i];
      if(r <= acc) {
        const chosen = keys[i];
        if(chosen === 'SSR') state.pity = 0; else state.pity++;
        return chosen;
      }
    }
    state.pity++;
    return 'C';
  }

  // mapping rarity -> pool object
  function pickSpeciesForRarity(rarity){
    const pool = POOLS[rarity];
    if(!pool) {
      // fallback: pick any species from master table if exists
      if(window.Loader && window.Loader.loadJSON) {
        // cannot synchronously rely on json; fallback default string
      }
      // fallback name
      return 'UnknownFish_' + Math.floor(Math.random()*1000);
    }
    return weightedPickObj(pool.weight);
  }

  // single pull (deduct gem cost by caller)
  function singlePull(opts){
    opts = opts || {};
    const rarity = rollRarity();
    const species = pickSpeciesForRarity(rarity);
    // create fish instance via husbandry factory
    const husbandry = window.GameSystems && window.GameSystems.husbandry;
    let fish = null;
    if(husbandry && typeof husbandry.createFishFromSpecies === 'function'){
      fish = husbandry.createFishFromSpecies(species, { rarity: rarity, level:1, genotype: null });
      // automatically assign to first pond if any
      const ponds = window.GameSystems && window.GameSystems.tankManager && typeof window.GameSystems.tankManager.getAllTanks === 'function' ? window.GameSystems.tankManager.getAllTanks() : [];
      if(ponds && ponds.length>0) fish.pondId = ponds[0].id;
      // push to inventory
      husbandry.state.inventory.push(fish);
    } else {
      // fallback fish object
      fish = { id: 'g_'+Date.now()+'_'+Math.floor(Math.random()*9999), species, rarity, level:1, age_days:0, health:100, weight:1 };
      if(husbandry && husbandry.state && husbandry.state.inventory) husbandry.state.inventory.push(fish);
    }

    // register in economy
    try{ if(window.GameSystems && window.GameSystems.economy && typeof window.GameSystems.economy.registerFishInstance === 'function') window.GameSystems.economy.registerFishInstance(fish); } catch(e){}

    // UI reveal + 3D spawn hooks
    try{
      if(window.GameSystems && window.GameSystems.ui && typeof window.GameSystems.ui.onGachaReveal === 'function') window.GameSystems.ui.onGachaReveal(rarity);
      if(window.GameSystems && window.GameSystems.Fish3DManager && typeof window.GameSystems.Fish3DManager.spawn === 'function') window.GameSystems.Fish3DManager.spawn(fish);
      if(window.GameSystems && window.GameSystems.audioManager && typeof window.GameSystems.audioManager.play === 'function') window.GameSystems.audioManager.play('gacha_pull');
    }catch(e){ console.warn('gacha integration hook failed', e); }

    return { rarity, species, fish };
  }

  // multi-pull (n) - automatically deduct gems
  function multiPull(n){
    n = clamp(n||1, 1, 100);
    const market = window.GameSystems && window.GameSystems.market;
    const costPer = 1; // gems per pull (configure)
    const totalCost = costPer * n;
    if(!market || (market.gems || 0) < totalCost) {
      return { success:false, reason:'not_enough_gems', pityCount: state.pity };
    }
    market.gems = (market.gems || 0) - totalCost;
    const results = [];
    for(let i=0;i<n;i++){
      results.push(singlePull());
    }
    return { success:true, results, pityCount: state.pity };
  }

  // expose
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.gacha = {
    singlePull,
    multiPull,
    state,
    POOLS,
    RARITY_WEIGHTS
  };

  console.log('[Gacha] module loaded. Use window.GameSystems.gacha.multiPull(n) or singlePull().');
})();
