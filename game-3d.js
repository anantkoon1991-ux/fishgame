// game-3d.js
(function(){
  console.log('[Game3D] initializing...');

  // Initialize all game systems
  if(window.GameSystems){
    window.GameSystems.breeding && window.GameSystems.breeding.init && window.GameSystems.breeding.init({});
    window.GameSystems.tankManager && window.GameSystems.tankManager.init && window.GameSystems.tankManager.init({});
    window.GameSystems.economy && window.GameSystems.economy && console.log('[Game3D] economy system ready');
    window.GameSystems.gacha && window.GameSystems.gacha && console.log('[Game3D] gacha system ready');
    window.GameSystems.marketUI && window.GameSystems.marketUI && console.log('[Game3D] marketUI ready');
    window.GameSystems.gachaReveal && window.GameSystems.gachaReveal && console.log('[Game3D] gachaReveal ready');
    window.GameSystems.husbandry && window.GameSystems.husbandry && console.log('[Game3D] husbandry system ready');
    window.GameSystems.pondManager && console.log('[Game3D] pondManager (tank simulation) ready');
  }

  // Initialize market wallet
  window.GameSystems = window.GameSystems || {};
  if(!window.GameSystems.market) {
    window.GameSystems.market = { money: 1000, gems: 50, food: 50 };
  }

  // Initialize PFX (particle effects)
  setTimeout(() => {
    if(window.PFX && window.GameRenderer){
      window.PFX.init(
        window.GameRenderer.renderer,
        window.GameRenderer.scene,
        window.GameRenderer.camera
      );
      console.log('[Game3D] PFX particles system initialized');
    }
  }, 200);

  // Create water plane with shader
  setTimeout(() => {
    if(window.createWaterMaterial && window.GameRenderer){
      const waterMat = createWaterMaterial();
      const waterGeo = new THREE.PlaneGeometry(30, 30, 128, 128);
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.y = 0;
      waterMesh.name = 'WaterPlane';
      
      window.GameRenderer.scene.add(waterMesh);
      window.GameRenderer.waterPlane = waterMesh;
      window.GameRenderer.waterMaterial = waterMat;
      
      console.log('[Game3D] water plane created with shader');

      // Update water shader in render loop
      const originalUpdate = window.GameRenderer.update;
      window.GameRenderer.update = function(dt){
        if(typeof originalUpdate === 'function') originalUpdate.call(this, dt);
        if(this.waterMaterial){
          this.waterMaterial.uniforms.uTime.value += dt;
        }
      };
    }
  }, 300);

  // Demo: Create initial tank and spawn some fish via husbandry
  setTimeout(() => {
    if(window.GameSystems && window.GameSystems.tankManager && window.GameSystems.husbandry && window.GameSystems.pondManager){
      // Create main tank (also creates simulation tank)
      const mainTank = window.GameSystems.tankManager.create('Main Tank', {capacity: 20, size: 500});
      console.log('[Game3D] created main tank:', mainTank);
      
      // Get the simulation tank
      const simTank = window.GameSystems.pondManager.getTank(mainTank.simTankId || 1);
      if(simTank) {
        // Equip with gear
        simTank.setEquipment({ filter: true, aerator: true });
        console.log('[Game3D] equipped tank with filter + aerator');
      }
      
      // Spawn a few fish via husbandry
      for(let i = 0; i < 5; i++){
        const fish = window.GameSystems.husbandry.spawnRandom();
        fish.pondId = mainTank.id;
        fish.tankId = mainTank.id;
        fish.growthModifier = 1.0; // init growth modifier
        window.GameSystems.tankManager.addFish(mainTank.id, fish.id);
        // Register fish in economy
        if(window.GameSystems.economy && typeof window.GameSystems.economy.registerFishInstance === 'function'){
          window.GameSystems.economy.registerFishInstance(fish);
        }
        // Add to simulation tank
        if(simTank) simTank.addFish(fish);
      }
      
      console.log('[Game3D] spawned initial fish via husbandry');
      console.log('[Game3D] husbandry inventory:', window.GameSystems.husbandry.state.inventory.length);

      // Spawn initial bubble field for atmosphere
      if(window.PFX){
        window.PFX.spawnBubbleField({
          count: 80,
          area: { x: 4, y: 1.6, z: 4 },
          position: new THREE.Vector3(0, 0, 0),
          color: new THREE.Color(0.8, 0.93, 1.0),
          lifetime: 12000
        });
        console.log('[Game3D] spawned initial bubble field');
      }
    }
  }, 500);

  // Canvas click handler for ripple effect
  setTimeout(() => {
    const canvas = document.getElementById('main-canvas');
    if(canvas && window.PFX){
      canvas.addEventListener('pointerdown', (e) => {
        // Calculate normalized screen coords (accounting for bottom UI bar ~78px)
        const x = e.clientX;
        const y = e.clientY;
        window.PFX.spawnRipple({ x, y });
      });
      console.log('[Game3D] canvas ripple effect activated');
    }
  }, 400);

  // Hook gacha SSR/SR reveal to spawn sunbeams
  if(window.GameSystems && window.GameSystems.gacha){
    const origRoll = window.GameSystems.gacha.roll;
    window.GameSystems.gacha.roll = function(rarity){
      const result = origRoll.call(this, rarity);
      
      // Trigger FX on high rarity
      if(rarity === 'SSR' || rarity === 'SR'){
        if(window.PFX){
          window.PFX.spawnSunbeam({
            screenX: 0.5,
            screenY: 0.15,
            exposure: 1.0,
            duration: 2000
          });
          window.PFX.spawnBubbleField({
            count: 200,
            area: { x: 2.5, y: 1.2, z: 2.5 },
            position: new THREE.Vector3(0, 1.5, 0),
            color: new THREE.Color(1.0, 0.94, 0.6),
            lifetime: 3000
          });
          console.log('[Game3D] gacha SSR/SR FX triggered');
        }
      }
      
      return result;
    };
  }

  console.log('[Game3D] ready - all systems + FX initialized');
})();
