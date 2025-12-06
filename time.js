/*
 modules/time.js
 In-Game time manager + scheduler.
 Exposes window.GameSystems.time
*/

(function(){
  // config
  const DEFAULT = {
    realSecondsPerGameSecond: 1, // 1 real sec = 1 game sec (default real-time)
    // you can set to 0.5 -> faster in-game clock, or set speed multiplier directly via setSpeed()
    startHour: 9,
    startMinute: 0
  };

  // state
  const state = {
    running: true,
    // game time in seconds since day 0
    gameTimeSec: ((DEFAULT.startHour * 3600) + (DEFAULT.startMinute * 60)),
    // speed: multiplier of realTime -> gameTime
    // if speed = 60 then 1 real second == 60 game seconds (1 minute)
    speed: 60,
    lastRealTs: performance.now(),
    listeners: {
      second: [],
      minute: [],
      hour: [],
      day: [],
      tick: [] // every engine tick
    }
  };

  // helpers
  function subscribe(what, fn){
    if(!state.listeners[what]) throw new Error('Unknown event ' + what);
    state.listeners[what].push(fn);
    return ()=> { state.listeners[what] = state.listeners[what].filter(x=>x!==fn); };
  }
  function emit(what, payload){
    const list = state.listeners[what] || [];
    for(const fn of list) try{ fn(payload); } catch(e){ console.warn('time listener error', e); }
  }

  function getTimeParts(){
    const s = Math.floor(state.gameTimeSec);
    const days = Math.floor(s / 86400);
    const rem = s % 86400;
    const hour = Math.floor(rem / 3600);
    const minute = Math.floor((rem % 3600) / 60);
    const second = rem % 60;
    return { days, hour, minute, second, totalSec: s };
  }

  // API
  const API = {
    start(){ state.running = true; state.lastRealTs = performance.now(); },
    stop(){ state.running = false; },
    setSpeed(mult){ state.speed = mult; }, // e.g. 1 = realtime, 60 = 1 real sec == 1 game minute
    getSpeed(){ return state.speed; },
    setTime(hour, minute, second=0){
      const s = (hour*3600) + (minute*60) + second;
      state.gameTimeSec = s;
      // emit immediate update
      emit('tick', getTimeParts());
      emit('second', getTimeParts());
      emit('minute', getTimeParts());
      emit('hour', getTimeParts());
    },
    now(){ return getTimeParts(); },
    subscribeSecond(fn){ return subscribe('second', fn); },
    subscribeMinute(fn){ return subscribe('minute', fn); },
    subscribeHour(fn){ return subscribe('hour', fn); },
    subscribeDay(fn){ return subscribe('day', fn); },
    subscribeTick(fn){ return subscribe('tick', fn); }
  };

  // Hook into Engine: export a tick function that Engine will call per tick in seconds
  // But we will also advance based on real-time * speed when GameEngine calls update()
  function engineTick(deltaSeconds){
    // deltaSeconds is the real elapsed seconds between engine tick calls
    if(!state.running) return;
    // advance game time
    const advance = deltaSeconds * state.speed;
    const prev = getTimeParts();
    state.gameTimeSec += advance;

    const nowParts = getTimeParts();
    // Always emit tick for listeners
    emit('tick', nowParts);

    // emit second events for each crossing of second boundary
    const prevTotal = prev.totalSec;
    const nowTotal = nowParts.totalSec;
    if(Math.floor(nowTotal) !== Math.floor(prevTotal)){
      emit('second', nowParts);
    }
    // minute boundary
    if(nowParts.minute !== prev.minute || nowParts.hour !== prev.hour || nowParts.days !== prev.days){
      emit('minute', nowParts);
    }
    // hour boundary
    if(nowParts.hour !== prev.hour || nowParts.days !== prev.days){
      emit('hour', nowParts);
    }
    // day boundary
    if(nowParts.days !== prev.days){
      emit('day', nowParts);
    }
  }

  // expose to GameSystems and instruct Engine to call window.GameSystems.time.engineTick(dt)
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.time = API;
  // register engine hook (Engine will call if we add to its tick list)
  // We also add an internal reference used by core/engine.js if you want
  window.GameSystems._timeEngineTick = engineTick;

  console.log('[Time] module loaded. Default speed:', state.speed);
})();
