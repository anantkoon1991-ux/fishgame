// modules/tankSystem.js
(function(){
  window.GameSystems = window.GameSystems || {};

  const TankManager = {
    tanks: {},
    nextTankId: 1,
    
    init(opts){
      opts = opts || {};
      console.log('[TankManager] initialized');
    },
    
    create(name, opts){
      opts = opts || {};
      const id = this.nextTankId++;
      const tank = {
        id,
        name,
        capacity: opts.capacity || 10,
        fishes: [],
        level: opts.level || 1,
        cleanliness: opts.cleanliness || 100,
        temperature: opts.temperature || 24,
        pH: opts.pH || 7.0,
        size: opts.size || 50,
        upgrades: [],
        createdAt: Date.now()
      };
      
      this.tanks[id] = tank;
      console.log('[TankManager] created tank:', name, 'ID:', id);
      return tank;
    },
    
    addFish(tankId, fishId){
      const tank = this.tanks[tankId];
      if(!tank){
        console.warn('[TankManager] Tank not found');
        return false;
      }
      
      const fish = window.GameSystems.breeding ? window.GameSystems.breeding.getFish(fishId) : null;
      if(!fish){
        console.warn('[TankManager] Fish not found');
        return false;
      }
      
      if(tank.fishes.length >= tank.capacity){
        console.warn('[TankManager] Tank is full');
        return false;
      }
      
      tank.fishes.push(fishId);
      console.log('[TankManager] added fish', fishId, 'to tank', tankId);
      return true;
    },
    
    removeFish(tankId, fishId){
      const tank = this.tanks[tankId];
      if(!tank) return false;
      
      const idx = tank.fishes.indexOf(fishId);
      if(idx >= 0){
        tank.fishes.splice(idx, 1);
        console.log('[TankManager] removed fish', fishId, 'from tank', tankId);
        return true;
      }
      return false;
    },
    
    getTank(id){
      return this.tanks[id];
    },
    
    getAllTanks(){
      return Object.values(this.tanks);
    },
    
    tick(dt){
      // Update tank conditions over time
      Object.values(this.tanks).forEach(tank => {
        tank.cleanliness = Math.max(0, tank.cleanliness - dt * 2);
        if(tank.fishes.length > tank.capacity * 0.7){
          tank.cleanliness = Math.max(0, tank.cleanliness - dt * 3);
        }
      });
    }
  };

  window.GameSystems.tankManager = TankManager;
  console.log('[TankManager] module loaded');
})();
