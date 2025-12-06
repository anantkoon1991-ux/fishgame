/**
 * scenes/sample-scene.js
 * Example scene demonstrating all game systems together
 * Shows tank with fish, particles, UI integration, save/load
 */

(function(){
  'use strict';

  window.SampleScene = class SampleScene {
    constructor(renderer, scene, camera){
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.fishData = null;
      this.initialized = false;
    }

    /**
     * Initialize scene: load assets, create tank, spawn fish
     */
    async init(){
      console.log('[SampleScene] Initializing...');

      try {
        // Load fish data
        this.fishData = await window.AssetManager.loadJSON('data/fish-data.json');
        console.log('[SampleScene] Fish data loaded:', Object.keys(this.fishData.species).length, 'species');

        // Create tank environment
        this.createTank();

        // Spawn initial fish if husbandry available
        if(window.GameSystems && window.GameSystems.husbandry){
          this.spawnDemoFish();
        }

        // Setup save/load
        this.setupSaveLoad();

        // Enable auto-save
        if(window.SaveSystem){
          window.SaveSystem.enableAutoSave(
            () => this.getGameState(),
            30000  // Every 30 seconds
          );
        }

        this.initialized = true;
        console.log('[SampleScene] Initialization complete');
      } catch(err) {
        console.error('[SampleScene] Initialization failed:', err);
      }
    },

    /**
     * Create tank geometry and add to scene
     */
    createTank(){
      const tankWidth = 3;
      const tankHeight = 1.5;
      const tankDepth = 2;

      // Tank walls (wireframe for visualization)
      const tankGeo = new THREE.BoxGeometry(tankWidth, tankHeight, tankDepth);
      const tankMat = new THREE.MeshStandardMaterial({
        color: 0x1a5f7a,
        transparent: true,
        opacity: 0.3,
        side: THREE.BackSide
      });

      const tankMesh = new THREE.Mesh(tankGeo, tankMat);
      tankMesh.position.y = tankHeight / 2;
      tankMesh.name = 'TankWalls';
      this.scene.add(tankMesh);

      // Tank bottom (sand)
      const sandGeo = new THREE.PlaneGeometry(tankWidth * 0.95, tankDepth * 0.95);
      const sandMat = new THREE.MeshStandardMaterial({
        color: 0xc2a882,
        roughness: 0.8
      });
      const sandMesh = new THREE.Mesh(sandGeo, sandMat);
      sandMesh.rotation.x = -Math.PI / 2;
      sandMesh.position.y = 0.01;
      sandMesh.name = 'TankBottom';
      this.scene.add(sandMesh);

      console.log('[SampleScene] Tank created');
    },

    /**
     * Spawn demo fish from husbandry
     */
    spawnDemoFish(){
      if(!window.GameSystems.husbandry) return;

      const speciesKeys = Object.keys(this.fishData.species);
      
      for(let i = 0; i < 3; i++){
        const speciesKey = speciesKeys[Math.floor(Math.random() * speciesKeys.length)];
        const species = this.fishData.species[speciesKey];
        
        const fish = window.GameSystems.husbandry.spawnRandom();
        fish.species = species.name;
        
        console.log(`[SampleScene] Spawned ${fish.species}`);
      }

      // Spawn bubble field
      if(window.PFX){
        window.PFX.spawnBubbleField({
          count: 100,
          area: {x: 2.5, y: 1.2, z: 1.5},
          position: new THREE.Vector3(0, 0.5, 0),
          lifetime: 15000
        });
      }
    },

    /**
     * Setup save/load buttons
     */
    setupSaveLoad(){
      if(!window.SaveSystem) return;

      // Add save button to UI
      const saveBtn = document.createElement('button');
      saveBtn.textContent = '💾 Save';
      saveBtn.style.cssText = `
        position: fixed;
        bottom: 90px;
        right: 14px;
        padding: 12px 16px;
        border-radius: 12px;
        border: 0;
        background: linear-gradient(180deg, #4a9eff, #1276d9);
        color: white;
        font-weight: 700;
        cursor: pointer;
        z-index: 10000;
      `;

      saveBtn.addEventListener('click', async () => {
        const state = this.getGameState();
        await window.SaveSystem.save(state);
        alert('Game saved!');
      });

      document.body.appendChild(saveBtn);

      // Add load button to UI
      const loadBtn = document.createElement('button');
      loadBtn.textContent = '📂 Load';
      loadBtn.style.cssText = `
        position: fixed;
        bottom: 90px;
        right: 120px;
        padding: 12px 16px;
        border-radius: 12px;
        border: 0;
        background: linear-gradient(180deg, #8a4aff, #5a20d9);
        color: white;
        font-weight: 700;
        cursor: pointer;
        z-index: 10000;
      `;

      loadBtn.addEventListener('click', async () => {
        const state = await window.SaveSystem.load();
        if(state){
          this.loadGameState(state);
          alert('Game loaded!');
        } else {
          alert('No save found');
        }
      });

      document.body.appendChild(loadBtn);

      console.log('[SampleScene] Save/Load buttons created');
    },

    /**
     * Get current game state for saving
     */
    getGameState(){
      return {
        timestamp: Date.now(),
        husbandry: window.GameSystems?.husbandry?.state || null,
        market: window.GameSystems?.market || null,
        tank: window.GameSystems?.tankManager?.tanks || null,
        gacha: window.GameSystems?.gacha?.state || null
      };
    },

    /**
     * Load game state from save
     */
    loadGameState(state){
      if(state.husbandry && window.GameSystems?.husbandry){
        window.GameSystems.husbandry.state = state.husbandry;
      }
      if(state.market && window.GameSystems){
        window.GameSystems.market = state.market;
      }
      console.log('[SampleScene] Game state loaded');
    },

    /**
     * Update scene each frame
     */
    update(dt){
      // Rotate tank for visual interest
      const tank = this.scene.getObjectByName('TankWalls');
      if(tank){
        tank.rotation.y += dt * 0.05;
      }
    }
  };

  console.log('[SampleScene] Loaded');
})();
