/*
 modules/economy.js
 - Market simulator with demand model (mean-reverting), price curves
 - Register species master data OR fish instance; getPrice(fish) computes dynamic price
 - sellFish(fishId) returns coin amount and removes price history entry (does not remove fish from inventory)
 - Exposes window.GameSystems.economy
*/

(function(){
  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
  function now(){ return Date.now(); }

  // base multipliers by rarity
  const RARITY_MULT = { C:1.0, UC:1.6, R:3.5, SR:9.0, SSR:30.0 };

  // demand process params (Ornstein-Uhlenbeck style)
  const DEMAND_CONFIG = {
    mean: 1.0,        // long-run mean demand multiplier
    theta: 0.01,      // speed of reversion
    sigma: 0.02       // volatility
  };

  const store = {
    speciesMaster: {},   // speciesId -> { basePrice, tier, name, ... }
    speciesState: {},    // speciesId -> { demand }
    instanceHistory: {}, // fishId -> [price history]
    instanceBasePrice: {},// fishId -> basePrice (cached at register)
    lastTick: now()
  };

  // register species master record (callable at load time)
  function registerSpecies(spec){
    // spec: { id, name, basePrice, tier }
    if(!spec || !spec.id) return;
    store.speciesMaster[spec.id] = Object.assign({}, spec);
    // init species demand
    store.speciesState[spec.id] = { demand: DEMAND_CONFIG.mean };
  }

  // register a fish instance (when spawned/gacha/breeded)
  function registerFishInstance(fish){
    if(!fish || !fish.id) return;
    // determine base price: prefer explicit basePrice, else use rarity multiplier on species base
    let base = 20;
    const sp = store.speciesMaster[fish.species];
    if(sp && sp.basePrice) base = sp.basePrice;
    // apply rarity baseline
    const rar = fish.rarity || (sp && sp.tier) || 'C';
    const mult = RARITY_MULT[rar] || 1.0;
    // weight/age factor might further adjust base
    let weightFactor = 1 + ((fish.weight || 1) - 1) * 0.02;
    base = Math.max(5, Math.round(base * mult * weightFactor));
    store.instanceBasePrice[fish.id] = base;
    store.instanceHistory[fish.id] = store.instanceHistory[fish.id] || [];
    // ensure species state exists
    if(!store.speciesState[fish.species]) store.speciesState[fish.species] = { demand: DEMAND_CONFIG.mean };
    // seed initial price into history
    store.instanceHistory[fish.id].push({ t: now(), price: base });
    return base;
  }

  // internal: evolve demand for each species (called each tick)
  function tickDemand(dtSeconds){
    Object.keys(store.speciesState).forEach(specId=>{
      const s = store.speciesState[specId];
      const theta = DEMAND_CONFIG.theta;
      const mu = DEMAND_CONFIG.mean;
      // OU discretization: x_{t+dt} = x_t + theta*(mu - x_t)*dt + sigma*sqrt(dt)*N(0,1)
      const sigma = DEMAND_CONFIG.sigma;
      const dt = Math.max(1, dtSeconds); // keep scale
      const dw = (Math.random()*2 - 1) * Math.sqrt(dt) * sigma;
      s.demand = s.demand + theta*(mu - s.demand)*dt + dw;
      // clamp reasonable range
      s.demand = clamp(s.demand, 0.2, 3.5);
    });
  }

  // compute dynamic price for a given fish instance
  function computePrice(fish){
    if(!fish || !fish.id) return 0;
    // base
    const base = store.instanceBasePrice[fish.id] || registerFishInstance(fish);
    const spState = store.speciesState[fish.species] || { demand: DEMAND_CONFIG.mean };
    // age factor (adult sells better)
    const ageDays = fish.age_days || Math.floor((fish.age_seconds || 0)/(3600*24)) || 0;
    const ageFactor = (ageDays >= 15) ? 1.0 + Math.min(0.6, (ageDays-15)*0.02) : 0.6 + (ageDays/15)*0.4;
    // health factor
    const health = (fish.health != null) ? clamp(fish.health/100, 0.1, 1.2) : 1.0;
    // weight factor
    const weightFactor = 1 + ((fish.weight || 1)-1)*0.03;
    // final price
    let price = base * spState.demand * ageFactor * health * weightFactor;
    price = Math.round(clamp(price, 1, 9999999));
    // push short history window
    store.instanceHistory[fish.id] = store.instanceHistory[fish.id] || [];
    const h = store.instanceHistory[fish.id];
    h.push({t: now(), price});
    if(h.length > 200) h.shift();
    return price;
  }

  // public API: get price numeric for fish instance or fishId (if fish object exists in husbandry)
  function getPriceByFishObjOrId(fishOrId){
    const hsys = window.GameSystems && window.GameSystems.husbandry;
    if(!fishOrId) return 0;
    if(typeof fishOrId === 'string') {
      // try to find in husbandry inventory
      if(hsys && hsys.state && hsys.state.inventory){
        const fi = hsys.state.inventory.find(x=>x.id === fishOrId);
        if(fi) return computePrice(fi);
      }
      // fallback to cached base
      return store.instanceBasePrice[fishOrId] || 0;
    } else {
      return computePrice(fishOrId);
    }
  }

  // sell fish API: expects fish object (or id -> will remove from husbandry if autoRemove true)
  function sellFish(fishOrId, options){
    options = options || { autoRemove: true };
    const hsys = window.GameSystems && window.GameSystems.husbandry;
    let fish = null;
    if(typeof fishOrId === 'string'){
      if(hsys && hsys.state && hsys.state.inventory) fish = hsys.state.inventory.find(x=>x.id === fishOrId);
      if(!fish) {
        // if not found, but base price cached, return that
        const fallback = store.instanceBasePrice[fishOrId] || 0;
        if(options.autoRemove) { /* nothing to remove */ }
        return { price: fallback, removed: false };
      }
    } else {
      fish = fishOrId;
    }

    const price = getPriceByFishObjOrId(fish);
    // credit player's money
    if(window.GameSystems && window.GameSystems.market){
      window.GameSystems.market.money = (window.GameSystems.market.money || 0) + price;
    } else {
      // create market container if missing
      window.GameSystems = window.GameSystems || {};
      window.GameSystems.market = window.GameSystems.market || { money: price };
    }

    // remove instance history & base price if requested
    if(options.autoRemove){
      try{
        if(hsys && typeof hsys.removeFishById === 'function') hsys.removeFishById(fish.id);
        delete store.instanceBasePrice[fish.id];
        delete store.instanceHistory[fish.id];
      }catch(e){}
    }

    return { price, removed: !!options.autoRemove };
  }

  // tick function called by engine
  function tick(){
    const nowTs = now();
    const dtMs = Math.max(1, nowTs - (store.lastTick || nowTs));
    // scale dt to seconds (small)
    const dtSeconds = dtMs / 1000;
    tickDemand(dtSeconds);
    store.lastTick = nowTs;
  }

  // helper: retrieve short history array for fish id
  function historyFor(fishId){
    return store.instanceHistory[fishId] ? store.instanceHistory[fishId].slice(-50) : [];
  }

  // expose API
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.economy = {
    registerSpecies,
    registerFishInstance,
    getPrice: getPriceByFishObjOrId,
    sellFish,
    tick,
    historyFor,
    _internal: store,
    RARITY_MULT
  };

  // auto tick every 2s lightweight fallback (Engine will call economy.tick too)
  setInterval(()=>{ try{ window.GameSystems.economy.tick(); }catch(e){} }, 2000);

  console.log('[Economy] module loaded');
})();
