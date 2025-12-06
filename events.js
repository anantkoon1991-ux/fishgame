/*
 modules/events.js
 Event scheduler & random encounter system.
 Works with window.GameSystems.time for scheduling.
 Exposes window.GameSystems.events
*/

(function(){
  const DEFAULTS = {
    // probability per day for random incidents
    daily: {
      water_incident: 0.06,  // 6% per day
      mutation: 0.015,       // 1.5% per day across eligible breeders
      market_surge: 0.03
    },
    // pity-like escalation: if no event X for n days, chance increases
    pityWindowDays: 7
  };

  const state = {
    listeners: {}, // eventName -> [fn]
    scheduled: [], // {id, timeParts, type, payload}
    lastEventDayStamp: null,
    dayCounter: 0,
    history: []
  };

  function on(eventName, fn){
    state.listeners[eventName] = state.listeners[eventName] || [];
    state.listeners[eventName].push(fn);
    return ()=> { state.listeners[eventName] = state.listeners[eventName].filter(x=>x!==fn); };
  }
  function emit(eventName, payload){
    const list = state.listeners[eventName] || [];
    for(const fn of list) try{ fn(payload); } catch(e){ console.warn('[events] listener error', e); }
    // push to history
    state.history.push({t: Date.now(), event: eventName, payload});
    if(state.history.length > 200) state.history.shift();
  }

  // Helper to schedule a one-off event in game-time seconds from now
  function scheduleIn(secondsFromNow, type, payload){
    // compute absolute gameTimeSec if time module exists
    const tp = window.GameSystems && window.GameSystems.time && window.GameSystems.time.now ? window.GameSystems.time.now() : { totalSec: 0 };
    const abs = (tp.totalSec || 0) + secondsFromNow;
    const id = 'ev_' + Date.now() + '_' + Math.floor(Math.random()*9999);
    state.scheduled.push({id, atSec: abs, type, payload});
    return id;
  }

  // Trigger implementations
  function trigger_water_incident(payload){
    // random pond gets a spike of ammonia / turbidity
    const tankManager = window.GameSystems && window.GameSystems.tankManager;
    if(!tankManager) return;
    const ponds = tankManager.list ? tankManager.list() : Object.values(tankManager.tanks || {});
    if(ponds.length === 0) return;
    const pond = ponds[Math.floor(Math.random()*ponds.length)];
    // apply damage
    pond.ammonia = (pond.ammonia || 0) + (0.4 + Math.random()*0.6);
    pond.turbidity = (pond.turbidity || 0) + (5 + Math.random()*12);
    // notify
    emit('water_incident', {pondId: pond.id, severity: 'medium'});
    // auto-schedule cleanup hint
    scheduleIn(3600 * 2, 'hint_clean', {pondId: pond.id});
  }

  function trigger_mutation(payload){
    // try to mutate one eligible breeder fish
    const husbandry = window.GameSystems && window.GameSystems.husbandry;
    if(!husbandry) return;
    const breeders = (husbandry.findBreeders && husbandry.findBreeders()) || [];
    if(breeders.length === 0) return;
    const f = breeders[Math.floor(Math.random()*breeders.length)];
    // apply mutation: add small bump to genotype skinValue or growthScore
    f.genotype = f.genotype || {};
    const roll = Math.random();
    if(roll < 0.6) { f.genotype.skinValue = (f.genotype.skinValue||0) + 30 + Math.floor(Math.random()*40); }
    else { f.genotype.growthScore = Math.min(100, (f.genotype.growthScore||40) + 8 + Math.floor(Math.random()*20)); }
    emit('mutation', {fishId: f.id, species: f.species});
  }

  function trigger_market_surge(payload){
    // nudge global demand in economy
    if(window.GameSystems && window.GameSystems.economy && window.GameSystems.economy._internal){
      const store = window.GameSystems.economy._internal;
      // random species gets demand spike
      const keys = Object.keys(store.speciesState || {});
      if(keys.length === 0) return;
      const s = keys[Math.floor(Math.random()*keys.length)];
      store.speciesState[s].demand = Math.min(3.5, (store.speciesState[s].demand || 1.0) + (0.3 + Math.random()*0.8));
      emit('market_surge', {species: s});
    }
  }

  // daily evaluate probabilities — called when time emits 'day'
  function dailyEvaluate(dayParts){
    state.dayCounter++;
    // water incident
    if(Math.random() < DEFAULTS.daily.water_incident){
      trigger_water_incident({});
    }
    // mutation chance
    if(Math.random() < DEFAULTS.daily.mutation){
      trigger_mutation({});
    }
    // market surge
    if(Math.random() < DEFAULTS.daily.market_surge){
      trigger_market_surge({});
    }
    // daily reward (small)
    if(Math.random() < 0.5){
      emit('daily_reward', {coins: 20 + Math.floor(Math.random()*60)});
      // credit player
      if(window.GameSystems && window.GameSystems.market) window.GameSystems.market.money = (window.GameSystems.market.money || 0) + (20 + Math.floor(Math.random()*60));
    }
  }

  // manual trigger API
  function trigger(name, payload){
    if(name === 'water_incident') return trigger_water_incident(payload);
    if(name === 'mutation') return trigger_mutation(payload);
    if(name === 'market_surge') return trigger_market_surge(payload);
    // custom listeners
    emit(name, payload);
  }

  // scheduled runner: check scheduled events against current gameTime
  function scheduledRunner(){
    const tp = window.GameSystems && window.GameSystems.time && window.GameSystems.time.now ? window.GameSystems.time.now() : { totalSec: 0 };
    const nowSec = tp.totalSec || 0;
    const due = state.scheduled.filter(s=> s.atSec <= nowSec);
    for(const d of due){
      // emit generic event
      emit(d.type, d.payload || {});
    }
    // remove executed
    state.scheduled = state.scheduled.filter(s=> s.atSec > nowSec);
  }

  // attach to time module minute/day ticks
  if(window.GameSystems && window.GameSystems.time && window.GameSystems.time.subscribeMinute){
    window.GameSystems.time.subscribeMinute((parts)=> {
      scheduledRunner();
    });
    window.GameSystems.time.subscribeDay((parts)=>{
      dailyEvaluate(parts);
    });
  } else {
    // fallback: poll every 30 seconds real-time
    setInterval(()=> scheduledRunner(), 30000);
  }

  // expose API
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.events = {
    on,
    emit: trigger,
    scheduleIn,
    getScheduled: ()=> state.scheduled.slice(),
    history: ()=> state.history.slice()
  };

  console.log('[Events] module loaded.');
})();
