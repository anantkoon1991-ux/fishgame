// core/engine.js
(function(){
  window.GameEngine = window.GameEngine || {};

  const Engine = {
    lastTime: performance.now(),
    accum: 0,
    tickRate: 1.0, // ticks per second (game logic)
    tickInterval: 1000, // ms per tick
    running: false,
    
    init(opts){
      opts = opts || {};
      if(opts.tickRate) this.tickRate = opts.tickRate;
      this.tickInterval = 1000 / this.tickRate;
      this.lastTime = performance.now();
      this.accum = 0;
      console.log('[Engine] initialized with tickRate:', this.tickRate, 'ticks/sec');
    },
    
    start(){
      if(this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      this.accum = 0;
      console.log('[Engine] started');
      requestAnimationFrame(this.loop.bind(this));
    },
    
    stop(){ 
      this.running = false;
      console.log('[Engine] stopped');
    },
    
    loop(now){
      if(!this.running) return;
      
      const dtMs = now - this.lastTime;
      this.lastTime = now;
      
      // render update (pass fractional dt in seconds)
      const dt = dtMs / 1000;
      if(window.GameRenderer && typeof window.GameRenderer.update === 'function'){
        window.GameRenderer.update(dt);
      }
      
      // accumulate for game ticks
      this.accum += dtMs;
      if(this.accum >= this.tickInterval){
        const n = Math.floor(this.accum / this.tickInterval);
        for(let i=0;i<n;i++) this.tick(1.0 / this.tickRate);
        this.accum -= n * this.tickInterval;
      }
      
      requestAnimationFrame(this.loop.bind(this));
    },
    
    tick(dt){
      // dt in seconds per tick invocation
      // call system ticks
      if(window.GameSystems){
        // tick time module (in-game clock)
        if(window.GameSystems._timeEngineTick) {
          window.GameSystems._timeEngineTick(dt);
        }
        // tick husbandry (feeding/growth)
        if(window.GameSystems._tickHusbandry) {
          window.GameSystems._tickHusbandry(dt);
        }
        // tick tank manager
        if(window.GameSystems.tankManager && typeof window.GameSystems.tankManager.tick === 'function') {
          window.GameSystems.tankManager.tick(dt);
        }
        // tick pond simulation (water quality)
        if(window.GameSystems._tickPonds) {
          window.GameSystems._tickPonds(dt);
        }
        // economy tick
        if(window.GameSystems.economy && typeof window.GameSystems.economy.tick === 'function') {
          window.GameSystems.economy.tick();
        }
        // other subsystems as needed
        if(window.GameSystems._tickMisc) {
          window.GameSystems._tickMisc(dt);
        }
      }
      
      // custom tick hook
      if(typeof this.onTick === 'function') {
        this.onTick(dt);
      }
    }
  };

  window.GameEngine = Engine;
  console.log('[Engine] module loaded');
})();
