/*
 modules/tank.js
 Tank / Pond Simulation System
 Realistic water quality + fish growth/health impact
 Exposes: window.GameSystems.Tank, window.GameSystems.PondManager
*/

(function(){
  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
  function now(){ return Date.now(); }

  // ======================================================
  // Tank Class
  // ======================================================
  class Tank {
    constructor(id, opts = {}) {
      this.id = id;
      this.capacity = opts.capacity || 20;         // max fish count
      this.volume = opts.volume || 500;            // liters
      this.temperature = opts.temperature || 27;   // °C
      this.ph = opts.ph || 7.2;
      this.oxygen = opts.oxygen || 8.5;            // mg/L
      this.ammonia = 0;                            // mg/L NH3
      this.nitrite = 0;                            // mg/L NO2
      this.nitrate = 0;                            // mg/L NO3
      this.turbidity = opts.turbidity || 0;        // 0-10 scale

      this.fishList = [];

      // EQUIPMENT
      this.hasAerator = opts.hasAerator || false;
      this.hasFilter = opts.hasFilter || false;
      this.hasUV = opts.hasUV || false;
      this.hasHeater = opts.hasHeater || false;

      this.lastTick = now();
      this.name = opts.name || ('Tank_' + id);
      this.createdAt = now();
    }

    // ======================================================
    // Add fish to tank
    // ======================================================
    addFish(fish) {
      if (this.fishList.length >= this.capacity) return false;
      this.fishList.push(fish);
      fish.tankId = this.id;
      return true;
    }

    // ======================================================
    // Remove fish (when selling / death)
    // ======================================================
    removeFish(fishId) {
      const idx = this.fishList.findIndex(f => f.id === fishId);
      if (idx >= 0) {
        this.fishList.splice(idx, 1);
        return true;
      }
      return false;
    }

    getFish(fishId) {
      return this.fishList.find(f => f.id === fishId);
    }

    // ======================================================
    // Daily tick simulation
    // ======================================================
    update(deltaSec) {
      // ---------------------------------
      // 1. Natural ammonia increase (waste)
      // ---------------------------------
      const fishCount = this.fishList.length;
      this.ammonia += fishCount * 0.0002 * deltaSec; // mg/L per sec

      // ---------------------------------
      // 2. Oxygen consumption
      // ---------------------------------
      this.oxygen -= fishCount * 0.0001 * deltaSec;

      // ---------------------------------
      // 3. Temperature drift (heater effect)
      // ---------------------------------
      const envTemp = 30; // global environment temp
      let tempDrift = (envTemp - this.temperature) * 0.00005 * deltaSec;
      if (this.hasHeater) {
        tempDrift = Math.max(tempDrift, 0.0001 * deltaSec); // heater prevents cooling
      }
      this.temperature += tempDrift;

      // ---------------------------------
      // 4. Equipment effects
      // ---------------------------------
      if (this.hasAerator) this.oxygen += 0.002 * deltaSec;
      if (this.hasFilter) this.ammonia -= 0.0015 * deltaSec;
      if (this.hasUV) this.nitrite -= 0.0005 * deltaSec;

      // clamp values
      this.oxygen = clamp(this.oxygen, 0, 15);
      this.ammonia = Math.max(0, this.ammonia);
      this.nitrite = Math.max(0, this.nitrite);
      this.nitrate = Math.max(0, this.nitrate);
      this.temperature = clamp(this.temperature, 15, 40);
      this.turbidity = clamp(this.turbidity, 0, 10);

      // ---------------------------------
      // 5. Convert ammonia → nitrite (bad)
      // ---------------------------------
      if (this.ammonia > 0.3) {
        this.nitrite += 0.002 * deltaSec;
      }

      // ---------------------------------
      // 6. Convert nitrite → nitrate (less bad)
      // ---------------------------------
      if (this.nitrite > 0.1) {
        this.nitrate += 0.001 * deltaSec;
      }

      // ---------------------------------
      // 7. Apply stress → fish health/growth
      // ---------------------------------
      this.handleFishStress(deltaSec);

      // ---------------------------------
      // 8. Natural decay of pollutants
      // ---------------------------------
      this.ammonia -= 0.0001 * deltaSec;
      this.nitrite -= 0.00005 * deltaSec;
    }

    // ======================================================
    // Stress Calculation & Fish Health Impact
    // ======================================================
    handleFishStress(deltaSec) {
      let stressFactor = 0;

      // Oxygen too low
      if (this.oxygen < 4) stressFactor += 0.3;
      else if (this.oxygen < 6) stressFactor += 0.1;

      // Ammonia toxic
      if (this.ammonia > 1.0) stressFactor += 0.4;
      else if (this.ammonia > 0.5) stressFactor += 0.2;

      // Nitrite toxic
      if (this.nitrite > 0.5) stressFactor += 0.3;
      else if (this.nitrite > 0.2) stressFactor += 0.1;

      // Temp wrong (ideal: 24-28°C)
      if (this.temperature < 20 || this.temperature > 32) stressFactor += 0.2;

      // pH drift (ideal: 6.5-7.8)
      if (this.ph < 6.0 || this.ph > 8.5) stressFactor += 0.2;

      // High turbidity
      if (this.turbidity > 6) stressFactor += 0.15;

      // Apply stress to fish
      for (const fish of this.fishList) {
        if (!fish) continue;

        // Stress reduces health
        const healthLoss = stressFactor * 0.02 * deltaSec;
        fish.health = clamp((fish.health || 100) - healthLoss, 0, 100);

        // Growth modifier (stress reduces growth)
        fish.growthModifier = Math.max(0.2, 1 - stressFactor * 0.5);

        // Fish death if health depletes
        if (fish.health <= 0) {
          fish.dead = true;
          console.log('[Tank] Fish', fish.id, 'died from poor conditions');
        }
      }

      // Remove dead fish from tank
      this.fishList = this.fishList.filter(f => !f.dead);
    }

    // ======================================================
    // Manual actions / interventions
    // ======================================================

    cleanWater() {
      this.ammonia *= 0.3;
      this.nitrite *= 0.5;
      this.turbidity = Math.max(0, this.turbidity - 2);
      console.log('[Tank', this.id + '] water cleaned');
    }

    addWater(volumeL) {
      // Dilute pollutants
      const ratio = Math.min(volumeL / this.volume, 1.0);
      this.ammonia *= (1 - ratio * 0.8);
      this.nitrite *= (1 - ratio * 0.6);
      this.turbidity = Math.max(0, this.turbidity - ratio * 3);
      console.log('[Tank', this.id + '] water added +', volumeL, 'L');
    }

    setEquipment(opts = {}) {
      if (opts.aerator !== undefined) this.hasAerator = opts.aerator;
      if (opts.filter !== undefined) this.hasFilter = opts.filter;
      if (opts.uv !== undefined) this.hasUV = opts.uv;
      if (opts.heater !== undefined) this.hasHeater = opts.heater;
    }

    getQualityScore() {
      // 0-100 score
      let score = 100;
      score -= Math.max(0, this.ammonia / 2) * 10;
      score -= Math.max(0, this.nitrite / 1) * 10;
      score -= Math.abs(this.temperature - 26) / 2;
      score -= Math.abs(this.ph - 7.0) * 5;
      score -= this.turbidity * 5;
      return clamp(score, 0, 100);
    }

    getStatus() {
      return {
        id: this.id,
        name: this.name,
        fishCount: this.fishList.length,
        capacity: this.capacity,
        temperature: Math.round(this.temperature * 10) / 10,
        ph: Math.round(this.ph * 100) / 100,
        oxygen: Math.round(this.oxygen * 10) / 10,
        ammonia: Math.round(this.ammonia * 100) / 100,
        nitrite: Math.round(this.nitrite * 100) / 100,
        turbidity: Math.round(this.turbidity * 10) / 10,
        qualityScore: Math.round(this.getQualityScore()),
        equipment: {
          aerator: this.hasAerator,
          filter: this.hasFilter,
          uv: this.hasUV,
          heater: this.hasHeater
        }
      };
    }
  }

  // ======================================================
  // Pond Manager (multiple tanks)
  // ======================================================
  class PondManager {
    constructor() {
      this.tanks = {};
      this.nextId = 1;
    }

    createTank(opts = {}) {
      const id = this.nextId++;
      const tank = new Tank(id, opts);
      this.tanks[id] = tank;
      console.log('[PondManager] created tank', tank.name, 'ID:', id);
      return tank;
    }

    getTank(id) {
      return this.tanks[id];
    }

    getAllTanks() {
      return Object.values(this.tanks);
    }

    removeTank(id) {
      delete this.tanks[id];
    }

    updateAll(deltaSec) {
      for (const tank of Object.values(this.tanks)) {
        if (tank) tank.update(deltaSec);
      }
    }

    getStats() {
      const tanks = Object.values(this.tanks);
      return {
        tankCount: tanks.length,
        totalFish: tanks.reduce((sum, t) => sum + t.fishList.length, 0),
        avgQuality: Math.round(
          tanks.reduce((sum, t) => sum + t.getQualityScore(), 0) / (tanks.length || 1)
        ),
        tanks: tanks.map(t => t.getStatus())
      };
    }
  }

  // Global instance
  const pondManager = new PondManager();

  // Expose API
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.Tank = Tank;
  window.GameSystems.PondManager = PondManager;
  window.GameSystems.pondManager = pondManager;

  // Integrate with existing tankManager if present
  if (window.GameSystems.tankManager) {
    const oldCreate = window.GameSystems.tankManager.create;
    window.GameSystems.tankManager.create = function(name, opts) {
      opts = opts || {};
      const tank = oldCreate.call(this, name, opts);
      // Also create in pondManager for simulation
      const simTank = pondManager.createTank({
        name: name,
        volume: opts.size || 500,
        capacity: opts.capacity || 20,
        temperature: opts.temperature || 27,
        ph: opts.pH || 7.2
      });
      tank.simTankId = simTank.id; // link them
      return tank;
    };
  }

  // Tick hook for engine
  window.GameSystems._tickPonds = function(dt) {
    pondManager.updateAll(dt);
  };

  console.log('[Tank] module loaded. PondManager ready.');
})();
