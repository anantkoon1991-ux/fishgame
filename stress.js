/*
 modules/stress.js
 - Fish stress calculation system
 - Calculates stress from environmental factors (temperature, pH, overcrowding, water quality, disease)
 - Stress affects disease chance, health decay, and breeding efficiency
 - Exposes: window.GameSystems.stress
*/

(function(){
  'use strict';

  const StressSystem = {
    // Calculate total stress level (0-100 or higher)
    // Higher stress = more health decay, higher disease chance, worse breeding
    calculateStress(fish, pond) {
      if (!fish || !pond) return 0;

      let stress = 0;

      // === ENVIRONMENTAL STRESSORS ===

      // 1. Temperature stress
      // Fish have optimal temp range - outside that = stress
      const optimalTempMin = fish.optimalTemp?.min || 24;
      const optimalTempMax = fish.optimalTemp?.max || 28;
      const currentTemp = pond.temperature || 26;

      if (currentTemp < optimalTempMin) {
        stress += (optimalTempMin - currentTemp) * 2; // Cold stress
      } else if (currentTemp > optimalTempMax) {
        stress += (currentTemp - optimalTempMax) * 2; // Hot stress
      }

      // 2. pH stress
      // Fish have optimal pH range
      const optimalPHMin = fish.optimalPH?.min || 6.5;
      const optimalPHMax = fish.optimalPH?.max || 7.5;
      const currentPH = pond.ph || 7;

      if (currentPH < optimalPHMin) {
        stress += (optimalPHMin - currentPH) * 3;
      } else if (currentPH > optimalPHMax) {
        stress += (currentPH - optimalPHMax) * 3;
      }

      // 3. Ammonia stress (toxic!)
      const ammonia = pond.ammonia || 0;
      if (ammonia > 0.02) stress += ammonia * 50;
      if (ammonia > 0.5) stress += 30;
      if (ammonia > 1.0) stress += 40;

      // 4. Nitrite stress
      const nitrite = pond.nitrite || 0;
      if (nitrite > 0.05) stress += nitrite * 30;

      // 5. Oxygen stress
      const oxygen = pond.oxygen || 8;
      if (oxygen < 5) stress += (5 - oxygen) * 8;
      if (oxygen < 3) stress += 25;

      // 6. Water quality/turbidity stress
      const waterQuality = pond.waterQuality || 100;
      if (waterQuality < 80) stress += (80 - waterQuality) * 0.3;
      if (waterQuality < 50) stress += 15;

      // === BIOLOGICAL STRESSORS ===

      // 7. Hunger stress
      const hunger = fish.hunger || 0;
      if (hunger > 60) stress += (hunger - 60) * 0.5;
      if (hunger > 80) stress += 20;

      // 8. Overcrowding stress
      const fishCount = (pond.fishList?.length || 1);
      const tankCapacity = pond.capacity || 10;
      const density = fishCount / tankCapacity;

      if (density > 1.0) {
        // Over capacity
        stress += (density - 1) * 40;
      } else if (density > 0.8) {
        // Getting crowded
        stress += (density - 0.8) * 20;
      }

      // 9. Disease stress (being sick makes stress worse)
      if (fish.disease) {
        stress += 30; // Sick fish are very stressed
      }

      // 10. Wound/injury stress
      if (fish.injury) {
        stress += 15;
      }

      // === POSITIVE STRESS REDUCERS (negative stress) ===

      // Tank decorations reduce stress (safe hiding spots)
      if (pond.hasDecoration) {
        stress -= 5;
      }

      // Tank plants help (oxygen + shelter)
      if (pond.hasPlants) {
        stress -= 8;
      }

      // Aerator running reduces stress
      if (pond.hasAerator) {
        stress -= 10;
      }

      // Filter running reduces stress
      if (pond.hasFilter) {
        stress -= 12;
      }

      // Clamp stress to 0-100 range (can go over 100 in extreme cases)
      stress = Math.max(0, stress);

      return stress;
    },

    // Get stress level as category string
    getStressLevel(stress) {
      if (stress < 10) return 'relaxed';
      if (stress < 25) return 'calm';
      if (stress < 45) return 'stressed';
      if (stress < 65) return 'very_stressed';
      if (stress < 85) return 'extremely_stressed';
      return 'critical';
    },

    // Get stress color for UI (hex codes)
    getStressColor(stress) {
      const level = this.getStressLevel(stress);
      const colors = {
        'relaxed': '#00FF00',        // Green
        'calm': '#90EE90',           // Light green
        'stressed': '#FFFF00',       // Yellow
        'very_stressed': '#FFA500',  // Orange
        'extremely_stressed': '#FF6347', // Red
        'critical': '#8B0000'        // Dark red
      };
      return colors[level] || '#FFFFFF';
    },

    // Estimate disease chance from stress
    // Higher stress = higher disease chance
    getDiseaseChanceMultiplier(stress) {
      // Linear: 0 stress = 1x multiplier, 100 stress = 3x multiplier
      return 1 + (stress / 100) * 2;
    },

    // Estimate breeding efficiency from stress
    // High stress reduces breeding chance and fry quality
    getBreedingEfficiency(stress) {
      // 0 stress = 100% efficiency, 100 stress = 0% efficiency
      return Math.max(0, 1 - (stress / 100));
    },

    // Estimate sell price reduction from stress
    // High stress fish sell for less (they look bad/weak)
    getPriceMultiplierFromStress(baseStress) {
      // 0 stress = 100%, 50 stress = 80%, 100 stress = 50%
      return Math.max(0.5, 1 - (baseStress / 200));
    }
  };

  // Expose to global namespace
  if (!window.GameSystems) window.GameSystems = {};
  window.GameSystems.stress = StressSystem;
})();
