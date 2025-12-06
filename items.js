/*
 modules/items.js
 - Item definitions, shop, item use logic (apply to pond / fish / player)
 - Exposes window.GameSystems.items
*/

(function(){
  // basic item DB
  const ITEMS = {
    "food_small": { id:"food_small", name:"Food Pack (Small)", type:"consumable", price:10, stack:99, description:"Feed fish (restore hunger 30)" },
    "food_med":   { id:"food_med",   name:"Food Pack (Medium)", type:"consumable", price:25, stack:99, description:"Feed fish (restore hunger 75)" },
    "vitamin":    { id:"vitamin",    name:"Vitamin Booster", type:"consumable", price:60, stack:20, description:"Boost health by 15" },
    "cleaner":    { id:"cleaner",    name:"Water Cleanser", type:"consumable", price:80, stack:20, description:"Reduce ammonia & turbidity in pond" },
    "hormone":    { id:"hormone",    name:"Breeding Hormone", type:"consumable", price:300, stack:5, description:"Increase breeding success chance for next breeding" },
    "oxygen_pump": { id:"oxygen_pump", name:"Oxygen Pump", type:"equipment", price:500, stack:10, description:"Install in pond to improve oxygen" },
    "filter_1":   { id:"filter_1",   name:"Basic Filter", type:"equipment", price:400, stack:10, description:"Improve water filtering" },
    "heater":     { id:"heater",     name:"Heater", type:"equipment", price:200, stack:10, description:"Stabilize temperature" },
    "antibiotic": { id:"antibiotic", name:"Antibiotic", type:"consumable", price:220, stack:10, description:"Treat bacterial infection" }
  };

  // player's inventory (simple)
  const state = {
    items: {}, // id => count
  };

  function addItem(itemId, qty){
    qty = qty || 1;
    if(!ITEMS[itemId]) return false;
    state.items[itemId] = (state.items[itemId]||0) + qty;
    return true;
  }

  function removeItem(itemId, qty){
    qty = qty || 1;
    if(!state.items[itemId] || state.items[itemId] < qty) return false;
    state.items[itemId] -= qty;
    if(state.items[itemId] <= 0) delete state.items[itemId];
    return true;
  }

  function buyItem(itemId, qty){
    qty = qty || 1;
    const item = ITEMS[itemId];
    if(!item) return {success:false, reason:'no_item'};
    const market = window.GameSystems && window.GameSystems.market;
    const cost = item.price * qty;
    if(!market || (market.money || 0) < cost) return {success:false, reason:'no_money'};
    market.money -= cost;
    addItem(itemId, qty);
    // UI hook
    if(window.GameSystems && window.GameSystems.ui && window.GameSystems.ui.onBuy) window.GameSystems.ui.onBuy(item, qty);
    return { success:true, cost };
  }

  // Use item on fish or pond
  // target: { type:'fish', id: fishId } or { type:'pond', id: pondId }
  function useItem(itemId, target){
    if(!state.items[itemId]) return {success:false, reason:'not_have'};
    const item = ITEMS[itemId];
    if(!item) return {success:false, reason:'no_item'};
    // Consumables
    if(item.type === 'consumable'){
      if(itemId === 'food_small' || itemId === 'food_med'){
        const amount = (itemId === 'food_small') ? 30 : 75;
        if(!target || target.type === 'fish'){
          // feed single fish
          const f = findFish(target && target.id);
          if(!f) return {success:false, reason:'no_fish'};
          // feed logic
          f.hunger = Math.max(0, (f.hunger || 0) - amount);
          f.health = Math.min(100, (f.health || 100) + Math.round(amount * 0.12));
          removeItem(itemId,1);
          if(window.GameSystems && window.GameSystems.ui && window.GameSystems.ui.onUse) window.GameSystems.ui.onUse(item, target);
          // Progression hook
          if(window.GameSystems && window.GameSystems.events) window.GameSystems.events.emit('feed_action', {itemId, target});
          return {success:true};
        } else if(target && target.type === 'pond'){
          // feed all fish in pond
          const pond = window.GameSystems && window.GameSystems.tankManager && window.GameSystems.tankManager.get(target.id);
          if(!pond) return {success:false, reason:'no_pond'};
          // find fish in husbandry with pondId
          const inv = window.GameSystems && window.GameSystems.husbandry && window.GameSystems.husbandry.state && window.GameSystems.husbandry.state.inventory || [];
          const fishes = inv.filter(x=> x.pondId === pond.id);
          fishes.forEach(f=>{ f.hunger = Math.max(0, (f.hunger||0) - amount); f.health = Math.min(100, (f.health||100)+Math.round(amount*0.08)); });
          removeItem(itemId,1);
          if(window.GameSystems && window.GameSystems.events) window.GameSystems.events.emit('feed_action', {itemId, target});
          return {success:true};
        }
      }
      if(itemId === 'vitamin'){
        const f = findFish(target && target.id);
        if(!f) return {success:false, reason:'no_fish'};
        f.health = Math.min(100, (f.health || 100) + 15);
        removeItem(itemId,1);
        if(window.GameSystems && window.GameSystems.events) window.GameSystems.events.emit('feed_action', {itemId, target});
        return {success:true};
      }
      if(itemId === 'cleaner'){
        if(!target || target.type !== 'pond') return {success:false, reason:'use_on_pond'};
        const pond = window.GameSystems && window.GameSystems.tankManager && window.GameSystems.tankManager.get(target.id);
        if(!pond) return {success:false, reason:'no_pond'};
        pond.ammonia = Math.max(0, (pond.ammonia||0) - 0.6);
        pond.turbidity = Math.max(0, (pond.turbidity||0) - 10);
        removeItem(itemId,1);
        return {success:true};
      }
      if(itemId === 'hormone'){
        // store temp flag on husbandry for next breed
        window.GameSystems = window.GameSystems || {};
        window.GameSystems._nextBreedingBonus = (window.GameSystems._nextBreedingBonus || 0) + 0.15;
        removeItem(itemId,1);
        return {success:true};
      }
      if(itemId === 'antibiotic'){
        // treat an infected fish
        const f = findFish(target && target.id);
        if(!f) return {success:false, reason:'no_fish'};
        if(!f.status || !f.status.includes('infected')) return {success:false, reason:'not_infected'};
        // remove infected flag and boost hp
        f.status = (f.status || '').replace('infected','').trim();
        f.health = Math.min(100, (f.health || 50) + 35);
        removeItem(itemId,1);
        return {success:true};
      }
    }

    // Equipment (install on pond)
    if(item.type === 'equipment'){
      if(!target || target.type !== 'pond') return {success:false, reason:'use_on_pond'};
      const pond = window.GameSystems && window.GameSystems.tankManager && window.GameSystems.tankManager.get(target.id);
      if(!pond) return {success:false, reason:'no_pond'};
      if(itemId === 'oxygen_pump') pond.hasAerator = true;
      if(itemId === 'filter_1') pond.hasFilter = true;
      if(itemId === 'heater') pond.heater = true;
      removeItem(itemId,1);
      return {success:true};
    }

    return {success:false, reason:'unsupported'};
  }

  function findFish(id){
    if(!id) return null;
    const inv = window.GameSystems && window.GameSystems.husbandry && window.GameSystems.husbandry.state && window.GameSystems.husbandry.state.inventory || [];
    return inv.find(x=>x.id === id) || null;
  }

  // Quick sell from shop (buy multiple)
  function buyFromShop(itemId, qty){
    return buyItem(itemId, qty);
  }

  // Expose API
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.items = {
    ITEMS,
    state,
    addItem,
    removeItem,
    buyItem,
    useItem,
    buyFromShop
  };

  console.log('[Items] loaded.');
})();
