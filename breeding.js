// modules/breeding.js
(function(){
  window.GameSystems = window.GameSystems || {};

  const Breeding = {
    fishes: [],
    nextId: 1,
    
    init(opts){
      opts = opts || {};
      console.log('[Breeding] system initialized');
    },
    
    spawnRandom(){
      const id = this.nextId++;
      const species = ['Goldfish', 'Betta', 'Clownfish', 'Angelfish', 'Catfish'][Math.floor(Math.random()*5)];
      const fish = {
        id,
        species,
        age: 0,
        hunger: 50,
        happiness: 70,
        energy: 100,
        health: 100,
        genes: {
          color: Math.floor(Math.random() * 10),
          size: Math.floor(Math.random() * 10),
          speed: Math.floor(Math.random() * 10)
        },
        createdAt: Date.now()
      };
      
      this.fishes.push(fish);
      console.log('[Breeding] spawned', species, 'ID:', id);
      
      if(window.ParticleManager){
        window.ParticleManager.spawnEffect('sparkle', {
          type: 'text-float',
          text: species,
          x: Math.random() * window.innerWidth,
          y: Math.random() * (window.innerHeight - 100)
        });
      }
      
      return fish;
    },
    
    breed(fishId1, fishId2){
      const f1 = this.fishes.find(f => f.id === fishId1);
      const f2 = this.fishes.find(f => f.id === fishId2);
      
      if(!f1 || !f2){
        console.warn('[Breeding] Invalid fish IDs');
        return null;
      }
      
      // Simplified breeding: random child
      const child = this.spawnRandom();
      child.genes.color = (f1.genes.color + f2.genes.color) / 2 + (Math.random() - 0.5) * 4;
      child.genes.size = (f1.genes.size + f2.genes.size) / 2 + (Math.random() - 0.5) * 4;
      
      console.log('[Breeding] child born from', fishId1, 'and', fishId2);
      return child;
    },
    
    getFish(id){
      return this.fishes.find(f => f.id === id);
    },
    
    getAllFish(){
      return this.fishes;
    },
    
    removeFish(id){
      const idx = this.fishes.findIndex(f => f.id === id);
      if(idx >= 0){
        this.fishes.splice(idx, 1);
      }
    }
  };

  // Tick handler for husbandry (feeding, growth, hunger decay)
  window.GameSystems._tickHusbandry = function(dt){
    Breeding.fishes.forEach(fish => {
      fish.age += dt;
      fish.hunger = Math.min(100, fish.hunger + dt * 5); // increases over time
      fish.happiness = Math.max(0, fish.happiness - dt * 2); // decreases over time
      fish.energy = Math.max(0, fish.energy - dt * 3);
      
      // Death condition
      if(fish.hunger > 95 || fish.health < 10){
        console.log('[Breeding] Fish', fish.id, 'died');
      }
    });
  };

  window.GameSystems.breeding = Breeding;
  console.log('[Breeding] module loaded');
})();
