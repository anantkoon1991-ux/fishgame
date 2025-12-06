/*
 modules/health.js
 - Fish health management system
 - Handles HP decay, regeneration, stress effects, and disease damage
 - Integrated with stress system and disease system
 - Exposes: window.GameSystems.health
*/

(function(){
  'use strict';

  const HealthSystem = {
    // Initialize fish health if not already set
    initHealth(fish) {
      if (!fish.health) {
        fish.health = 100;
      }
      if (!fish.maxHealth) {
        fish.maxHealth = 100;
      }
      if (!fish.lastHealthTick) {
        fish.lastHealthTick = Date.now();
      }
    },

    // Main health tick - called each frame
    tick(fish, pond, deltaTime) {
      if (!fish || fish.dead) return;

      this.initHealth(fish);

      // Get stress level from stress system
      const stressSys = window.GameSystems && window.GameSystems.stress;
      const stress = stressSys ? stressSys.calculateStress(fish, pond) : 0;

      // Health decay from stress
      // High stress (0-100) reduces health at 0.02 per second per stress point
      const stressDecay = (stress / 100) * 0.02 * deltaTime;
      fish.health -= stressDecay;

      // Disease damage - if fish is sick
      if (fish.disease) {
        const diseaseSys = window.GameSystems && window.GameSystems.disease;
        if (diseaseSys && diseaseSys.DISEASES && diseaseSys.DISEASES[fish.disease]) {
          const damageRate = diseaseSys.DISEASES[fish.disease].damagePerSecond || 0.5;
          fish.health -= damageRate * deltaTime;
        }
      }

      // Natural health regeneration when stress is low (< 20)
      if (stress < 20) {
        const regenRate = 0.05; // 5% per second at 0 stress
        const stressFactor = 1 - (stress / 20) * 0.5; // Regen slows with stress
        fish.health += regenRate * stressFactor * deltaTime;
      }

      // Clamp health between 0 and maxHealth
      fish.health = Math.max(0, Math.min(fish.health, fish.maxHealth));

      // Fish dies if health reaches 0
      if (fish.health <= 0) {
        fish.dead = true;
        if (window.GameSystems && window.GameSystems.events) {
          window.GameSystems.events.emit('fish_died', { fish: fish });
        }
      }
    },

    // Heal a fish by amount
    heal(fish, amount) {
      if (!fish) return false;
      this.initHealth(fish);
      fish.health = Math.min(fish.maxHealth, fish.health + amount);
      return true;
    },

    // Damage a fish by amount
    damage(fish, amount) {
      if (!fish) return false;
      this.initHealth(fish);
      fish.health = Math.max(0, fish.health - amount);
      if (fish.health <= 0) {
        fish.dead = true;
        if (window.GameSystems && window.GameSystems.events) {
          window.GameSystems.events.emit('fish_died', { fish: fish });
        }
      }
      return true;
    },

    // Get health percentage (0-100)
    getHealthPercent(fish) {
      if (!fish) return 0;
      this.initHealth(fish);
      return (fish.health / fish.maxHealth) * 100;
    },

    // Get health status as text
    getHealthStatus(fish) {
      const percent = this.getHealthPercent(fish);
      if (percent >= 80) return 'excellent';
      if (percent >= 60) return 'good';
      if (percent >= 40) return 'fair';
      if (percent >= 20) return 'poor';
      return 'critical';
    }
  };

  // Expose to global namespace
  if (!window.GameSystems) window.GameSystems = {};
  window.GameSystems.health = HealthSystem;
})();
