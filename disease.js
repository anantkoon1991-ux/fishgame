/*
 modules/disease.js
 - Fish disease system with 4 disease types
 - White Fungus, Dropsy, Ich Parasite, Fin Rot
 - Each disease has infection rate, damage rate, and specific cure
 - Diseases spread based on stress and tank conditions
 - Exposes: window.GameSystems.disease
*/

(function(){
  'use strict';

  const DISEASES = {
    'fungus': {
      id: 'fungus',
      name: 'White Fungus',
      description: 'Contagious fungal infection causing white spots',
      baseInfectionRate: 0.002,
      damagePerSecond: 0.3,
      cureItem: 'fungus_cure',
      cureItemName: 'Anti-Fungus Medicine',
      icon: '🍄'
    },
    'dropsy': {
      id: 'dropsy',
      name: 'Dropsy',
      description: 'Bacterial infection causing swelling and bloating',
      baseInfectionRate: 0.001,
      damagePerSecond: 0.5,
      cureItem: 'dropsy_cure',
      cureItemName: 'Dropsy Treatment',
      icon: '💧'
    },
    'ich': {
      id: 'ich',
      name: 'Ich Parasite',
      description: 'Parasitic infection with white spots on body',
      baseInfectionRate: 0.003,
      damagePerSecond: 0.2,
      cureItem: 'ich_cure',
      cureItemName: 'Anti-Ich Medicine',
      icon: '⚪'
    },
    'finrot': {
      id: 'finrot',
      name: 'Fin Rot',
      description: 'Bacterial fin degradation',
      baseInfectionRate: 0.0015,
      damagePerSecond: 0.15,
      cureItem: 'finrot_cure',
      cureItemName: 'Fin Rot Antibiotics',
      icon: '✂️'
    }
  };

  const DiseaseSystem = {
    DISEASES: DISEASES,

    // Roll infection chance
    rollDiseaseRisk(fish, pond, deltaTime) {
      if (!fish || fish.dead || fish.disease) return null;

      const stressSys = window.GameSystems && window.GameSystems.stress;
      const stress = stressSys ? stressSys.calculateStress(fish, pond) : 0;
      const stressMultiplier = stressSys ? stressSys.getDiseaseChanceMultiplier(stress) : 1;

      let immunityFactor = 1;
      if ((fish.health || 100) > 80) {
        immunityFactor = 0.5;
      } else if ((fish.health || 100) < 30) {
        immunityFactor = 2;
      }

      const diseaseKeys = Object.keys(DISEASES);
      for (let i = 0; i < diseaseKeys.length; i++) {
        const diseaseId = diseaseKeys[i];
        const disease = DISEASES[diseaseId];
        const chancePerFrame = disease.baseInfectionRate * stressMultiplier * immunityFactor * deltaTime;

        if (Math.random() < chancePerFrame) {
          fish.disease = diseaseId;
          fish.diseaseStartTime = Date.now();

          if (window.GameSystems && window.GameSystems.events) {
            window.GameSystems.events.emit('fish_infected', {
              fish: fish,
              disease: diseaseId,
              diseaseName: disease.name
            });
          }

          return diseaseId;
        }
      }

      return null;
    },

    // Get damage rate for disease
    getDamageRate(diseaseName) {
      const disease = DISEASES[diseaseName];
      return disease ? disease.damagePerSecond : 0;
    },

    // Cure fish with medicine
    cure(fish, medicineItemId) {
      if (!fish || !fish.disease) return false;

      const disease = DISEASES[fish.disease];
      if (!disease) return false;

      if (disease.cureItem !== medicineItemId) {
        return false;
      }

      const curedDisease = fish.disease;
      fish.disease = null;
      fish.diseaseStartTime = null;

      const healthSys = window.GameSystems && window.GameSystems.health;
      if (healthSys) {
        healthSys.heal(fish, 25);
      }

      if (window.GameSystems && window.GameSystems.events) {
        window.GameSystems.events.emit('fish_treated', {
          fish: fish,
          disease: curedDisease,
          diseaseName: disease.name
        });
      }

      return true;
    },

    // Get infection duration
    getInfectionDuration(fish) {
      if (!fish || !fish.disease || !fish.diseaseStartTime) return 0;
      return (Date.now() - fish.diseaseStartTime) / 1000;
    },

    // Check if disease is serious
    isDiseaseSerious(fish) {
      const duration = this.getInfectionDuration(fish);
      return duration > 60;
    },

    // Get disease stats for pond
    getDiseaseStats(pond) {
      if (!pond || !pond.fishList) return {};

      const stats = {};
      pond.fishList.forEach(fish => {
        if (fish.disease) {
          if (!stats[fish.disease]) {
            stats[fish.disease] = 0;
          }
          stats[fish.disease]++;
        }
      });

      return stats;
    },

    // Get infection spread risk
    getInfectionSpreadRisk(pond) {
      if (!pond || !pond.fishList) return 0;

      let risk = 0;
      const diseaseStats = this.getDiseaseStats(pond);
      const infectedCount = Object.values(diseaseStats).reduce((a, b) => a + b, 0);
      const totalCount = pond.fishList.length;

      if (infectedCount > 0) {
        risk = (infectedCount / totalCount) * 100;
      }

      return risk;
    }
  };
  // Expose to global namespace
  if (!window.GameSystems) window.GameSystems = {};
  window.GameSystems.disease = DiseaseSystem;
})();
