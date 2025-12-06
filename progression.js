/*
 modules/progression.js
 - Player progression: EXP, Level, Unlocks
 - Reward hooks for actions: feed, sell, breed
 - Exposes window.GameSystems.progression
*/

(function(){
  const state = {
    level: 1,
    exp: 0,
    expToNext: 100,
    unlocks: {}, // e.g. { pondSize2:true, srBreed:true }
    stats: {
      totalFishSold:0,
      totalBreeds:0,
      totalFeed:0
    }
  };

  function expRequiredFor(level){
    // simple curve: 100 * level * 1.5^ (level-1)
    return Math.round(100 * Math.pow(1.5, level-1));
  }

  function giveExp(amount){
    amount = amount || 0;
    state.exp += amount;
    let leveled = false;
    while(state.exp >= expRequiredFor(state.level)){
      state.exp -= expRequiredFor(state.level);
      state.level += 1;
      leveled = true;
      // unlocks: example unlocks at certain levels
      applyUnlocksForLevel(state.level);
      if(window.GameSystems && window.GameSystems.events) window.GameSystems.events.emit('player_level_up', {level: state.level});
    }
    // persist maybe via localStorage or SaveSystem
    try{ localStorage.setItem('player_progress', JSON.stringify(state)); } catch(e){}
    return leveled;
  }

  function applyUnlocksForLevel(level){
    // sample unlock rules
    if(level === 3) state.unlocks['extra_pond_slot'] = true;
    if(level === 5) state.unlocks['sr_breeding'] = true;
    if(level === 8) state.unlocks['auto_feeder_upgrade'] = true;
  }

  function onFeed(amount){
    state.stats.totalFeed += 1;
    giveExp(2); // small exp per feed
  }

  function onSell(amount){
    state.stats.totalFishSold += 1;
    giveExp(Math.max(5, Math.round(amount/50))); // exp scaled by money
  }

  function onBreed(success){
    state.stats.totalBreeds += 1;
    if(success) giveExp(12);
    else giveExp(3);
  }

  // restore from local storage at load
  (function init(){
    try{
      const raw = localStorage.getItem('player_progress');
      if(raw){
        const o = JSON.parse(raw);
        if(o && o.level) {
          state.level = o.level; state.exp = o.exp || 0; state.unlocks = o.unlocks || {}; state.stats = o.stats || state.stats;
        }
      }
    }catch(e){}
  })();

  // Expose API
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.progression = {
    state,
    giveExp,
    onFeed,
    onSell,
    onBreed,
    expRequiredFor
  };

  // Hooks: wire to events if available
  if(window.GameSystems && window.GameSystems.events){
    window.GameSystems.events.on('feed_action', ()=> onFeed());
    window.GameSystems.events.on('sell_action', (p)=> onSell(p ? p.amount : 0));
    window.GameSystems.events.on('breed_result', (p)=> onBreed(p && p.success));
  }

  console.log('[Progression] loaded. Level:', state.level);
})();
