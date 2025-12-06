/*
 ==========================================
 FISH BREEDER 3D — MAIN GAME BOOTSTRAP
 ==========================================
 Central game initialization & system orchestration
 Integrates all 10 Parts into one coherent game engine
*/

'use strict';

class GameBootstrap {
  constructor() {
    this.systems = {};
    this.initialized = false;
  }

  // Initialize all game systems in correct order
  async init() {
    console.log('[GameBootstrap] Initializing...');

    // Wait for DOM ready
    await this.waitForDOM();

    // Core systems (required first)
    this.initCoreEngine();
    this.initRenderer();

    // Time & Events (foundation for other systems)
    this.initTimeSystem();
    this.initEventSystem();

    // Health, Stress, Disease (Part 10 Enhanced)
    this.initHealthSystem();
    this.initStressSystem();
    this.initDiseaseSystem();

    // Gameplay systems
    this.initBreedingSystem();
    this.initHusbandrySystem();
    this.initTankSystem();
    this.initEconomySystem();
    this.initGachaSystem();
    this.initProgressionSystem();

    // Items & Medicine
    this.initItemsSystem();
    this.initMedicineSystem();

    // UI systems
    this.initUISystem();

    // Utilities
    this.initSaveSystem();
    this.initAudioSystem();
    this.initAssetManager();

    // Load game data
    await this.loadGameData();

    this.initialized = true;
    console.log('[GameBootstrap] ✅ All systems initialized');

    return this;
  }

  waitForDOM() {
    return new Promise((resolve) => {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', resolve);
      } else {
        resolve();
      }
    });
  }

  // ===== CORE SYSTEMS =====
  initCoreEngine() {
    console.log('[Bootstrap] Loading core engine...');
    if (window.GameSystems && window.GameSystems.engine) {
      this.systems.engine = window.GameSystems.engine;
    }
  }

  initRenderer() {
    console.log('[Bootstrap] Loading renderer...');
    if (window.GameSystems && window.GameSystems.renderer) {
      this.systems.renderer = window.GameSystems.renderer;
    }
  }

  // ===== TIME & EVENTS (Part 9) =====
  initTimeSystem() {
    console.log('[Bootstrap] Loading time system...');
    if (window.GameSystems && window.GameSystems.time) {
      this.systems.time = window.GameSystems.time;
      this.systems.time.start();
    }
  }

  initEventSystem() {
    console.log('[Bootstrap] Loading event system...');
    if (window.GameSystems && window.GameSystems.events) {
      this.systems.events = window.GameSystems.events;
    }
  }

  // ===== HEALTH, STRESS, DISEASE (Part 10 Enhanced) =====
  initHealthSystem() {
    console.log('[Bootstrap] Loading health system...');
    if (window.GameSystems && window.GameSystems.health) {
      this.systems.health = window.GameSystems.health;
    }
  }

  initStressSystem() {
    console.log('[Bootstrap] Loading stress system...');
    if (window.GameSystems && window.GameSystems.stress) {
      this.systems.stress = window.GameSystems.stress;
    }
  }

  initDiseaseSystem() {
    console.log('[Bootstrap] Loading disease system...');
    if (window.GameSystems && window.GameSystems.disease) {
      this.systems.disease = window.GameSystems.disease;
    }
  }

  // ===== GAMEPLAY SYSTEMS =====
  initBreedingSystem() {
    console.log('[Bootstrap] Loading breeding system...');
    if (window.GameSystems && window.GameSystems.breeding) {
      this.systems.breeding = window.GameSystems.breeding;
    }
  }

  initHusbandrySystem() {
    console.log('[Bootstrap] Loading husbandry system...');
    if (window.GameSystems && window.GameSystems.husbandry) {
      this.systems.husbandry = window.GameSystems.husbandry;
    }
  }

  initTankSystem() {
    console.log('[Bootstrap] Loading tank system...');
    if (window.GameSystems && window.GameSystems.tankManager) {
      this.systems.tankManager = window.GameSystems.tankManager;
    }
  }

  initEconomySystem() {
    console.log('[Bootstrap] Loading economy system...');
    if (window.GameSystems && window.GameSystems.market) {
      this.systems.market = window.GameSystems.market;
    }
  }

  initGachaSystem() {
    console.log('[Bootstrap] Loading gacha system...');
    if (window.GameSystems && window.GameSystems.gacha) {
      this.systems.gacha = window.GameSystems.gacha;
    }
  }

  initProgressionSystem() {
    console.log('[Bootstrap] Loading progression system...');
    if (window.GameSystems && window.GameSystems.progression) {
      this.systems.progression = window.GameSystems.progression;
    }
  }

  // ===== ITEMS & MEDICINE =====
  initItemsSystem() {
    console.log('[Bootstrap] Loading items system...');
    if (window.GameSystems && window.GameSystems.items) {
      this.systems.items = window.GameSystems.items;
    }
  }

  initMedicineSystem() {
    console.log('[Bootstrap] Loading medicine system...');
    if (window.GameSystems && window.GameSystems.medicine) {
      this.systems.medicine = window.GameSystems.medicine;
    }
  }

  // ===== UI SYSTEM =====
  initUISystem() {
    console.log('[Bootstrap] Loading UI system...');
    this.setupUIBindings();
  }

  setupUIBindings() {
    // Buttons
    const btnSell = document.querySelector('#btn-sell');
    const btnBreed = document.querySelector('#btn-breed');
    const btnGacha = document.querySelector('#btn-gacha');
    const btnFeed = document.querySelector('#btn-feed');
    const btnClean = document.querySelector('#btn-clean');

    if (btnSell) {
      btnSell.onclick = () => this.handleSellFish();
    }
    if (btnBreed) {
      btnBreed.onclick = () => this.handleBreedFish();
    }
    if (btnGacha) {
      btnGacha.onclick = () => this.handleGachaPull();
    }
    if (btnFeed) {
      btnFeed.onclick = () => this.handleFeedFish();
    }
    if (btnClean) {
      btnClean.onclick = () => this.handleCleanTank();
    }

    // Event listeners
    if (this.systems.events) {
      this.systems.events.on('fish_infected', (e) => this.onFishInfected(e));
      this.systems.events.on('fish_treated', (e) => this.onFishTreated(e));
      this.systems.events.on('fish_died', (e) => this.onFishDied(e));
      this.systems.events.on('player_level_up', (e) => this.onPlayerLevelUp(e));
    }

    this.updateUIDisplay();
  }

  // ===== UTILITIES =====
  initSaveSystem() {
    console.log('[Bootstrap] Loading save system...');
    if (window.GameSystems && window.GameSystems.saveSystem) {
      this.systems.saveSystem = window.GameSystems.saveSystem;
      // Auto-save every 30 seconds
      setInterval(() => this.autoSave(), 30000);
    }
  }

  initAudioSystem() {
    console.log('[Bootstrap] Loading audio system...');
    if (window.GameSystems && window.GameSystems.audioManager) {
      this.systems.audioManager = window.GameSystems.audioManager;
    }
  }

  initAssetManager() {
    console.log('[Bootstrap] Loading asset manager...');
    if (window.GameSystems && window.GameSystems.assetManager) {
      this.systems.assetManager = window.GameSystems.assetManager;
    }
  }

  // ===== GAME DATA =====
  async loadGameData() {
    console.log('[Bootstrap] Loading game data...');
    try {
      const response = await fetch('data/fish-data.json');
      const data = await response.json();
      window.GAME_DATA = data;
      console.log('[Bootstrap] ✅ Game data loaded');
    } catch (e) {
      console.warn('[Bootstrap] Could not load fish-data.json', e);
    }
  }

  // ===== UI HANDLERS =====
  handleSellFish() {
    console.log('[UI] Sell fish clicked');
    // Implementation in UI scene
  }

  handleBreedFish() {
    console.log('[UI] Breed fish clicked');
    // Implementation in UI scene
  }

  handleGachaPull() {
    console.log('[UI] Gacha pull clicked');
    if (this.systems.gacha) {
      const result = this.systems.gacha.roll();
      console.log('Gacha result:', result);
    }
  }

  handleFeedFish() {
    console.log('[UI] Feed fish clicked');
    // Implementation in UI scene
  }

  handleCleanTank() {
    console.log('[UI] Clean tank clicked');
    // Implementation in UI scene
  }

  // ===== EVENT HANDLERS =====
  onFishInfected(event) {
    console.log('[Events] Fish infected:', event);
    // Show notification to player
  }

  onFishTreated(event) {
    console.log('[Events] Fish treated:', event);
    // Show success notification
  }

  onFishDied(event) {
    console.log('[Events] Fish died:', event);
    // Show sad notification
  }

  onPlayerLevelUp(event) {
    console.log('[Events] Player leveled up:', event);
    // Show level-up celebration
  }

  // ===== SAVE/LOAD =====
  autoSave() {
    if (this.systems.saveSystem) {
      this.systems.saveSystem.save();
      console.log('[Bootstrap] Auto-saved');
    }
  }

  // ===== UI UPDATES =====
  updateUIDisplay() {
    setInterval(() => {
      this.updateCoinsDisplay();
      this.updatePlayerLevelDisplay();
      this.updateFishListDisplay();
    }, 500);
  }

  updateCoinsDisplay() {
    const el = document.querySelector('#ui-coins');
    if (el && this.systems.market) {
      el.textContent = this.systems.market.money || 0;
    }
  }

  updatePlayerLevelDisplay() {
    const el = document.querySelector('#ui-level');
    if (el && this.systems.progression) {
      const level = this.systems.progression.state?.level || 1;
      const exp = this.systems.progression.state?.exp || 0;
      el.textContent = `Lv ${level} (${exp} XP)`;
    }
  }

  updateFishListDisplay() {
    const el = document.querySelector('#fish-list');
    if (el && this.systems.husbandry) {
      const count = this.systems.husbandry.state.inventory?.length || 0;
      el.textContent = `Fish: ${count}`;
    }
  }

  // ===== UTILITIES =====
  getSystem(name) {
    return this.systems[name] || null;
  }

  getAllSystems() {
    return this.systems;
  }

  getStatus() {
    return {
      initialized: this.initialized,
      systems: Object.keys(this.systems).length,
      systemsList: Object.keys(this.systems)
    };
  }
}

// Export for use
window.GameBootstrap = GameBootstrap;

// Auto-initialize when script loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.gameBootstrap = new GameBootstrap();
    window.gameBootstrap.init().then(() => {
      console.log('[Main] 🎮 Game ready!');
      console.log('Access via window.gameBootstrap');
    });
  });
} else {
  window.gameBootstrap = new GameBootstrap();
  window.gameBootstrap.init().then(() => {
    console.log('[Main] 🎮 Game ready!');
    console.log('Access via window.gameBootstrap');
  });
}
