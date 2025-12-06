/*
 items/medicine.js
 - Medicine items for treating fish diseases
 - Each medicine cures a specific disease
 - Also includes general tonics and health items
 - Exposes: window.GameSystems.medicine
*/

(function(){
  'use strict';

  const MEDICINES = {
    // Disease treatments - specific cures
    'fungus_cure': {
      id: 'fungus_cure',
      name: 'Anti-Fungus Medicine',
      description: 'Cures White Fungus infections',
      type: 'medicine',
      cost: 150,
      curesDisease: 'fungus',
      healAmount: 25,
      icon: '🍄'
    },
    'dropsy_cure': {
      id: 'dropsy_cure',
      name: 'Dropsy Treatment',
      description: 'Cures Dropsy (bacterial swelling)',
      type: 'medicine',
      cost: 200,
      curesDisease: 'dropsy',
      healAmount: 25,
      icon: '💧'
    },
    'ich_cure': {
      id: 'ich_cure',
      name: 'Anti-Ich Medicine',
      description: 'Cures Ich Parasite infections',
      type: 'medicine',
      cost: 180,
      curesDisease: 'ich',
      healAmount: 20,
      icon: '⚪'
    },
    'finrot_cure': {
      id: 'finrot_cure',
      name: 'Fin Rot Antibiotics',
      description: 'Cures Fin Rot infections',
      type: 'medicine',
      cost: 160,
      curesDisease: 'finrot',
      healAmount: 22,
      icon: '✂️'
    },

    // General tonics and health items
    'super_tonic': {
      id: 'super_tonic',
      name: 'Super Tonic',
      description: 'Boosts immune system and health recovery',
      type: 'tonic',
      cost: 120,
      curesDisease: null,
      healAmount: 40,
      icon: '💊'
    },
    'stress_relief': {
      id: 'stress_relief',
      name: 'Stress Relief Potion',
      description: 'Reduces fish stress levels temporarily',
      type: 'tonic',
      cost: 100,
      curesDisease: null,
      healAmount: 15,
      stressReduction: 25,
      duration: 300, // 5 minutes in seconds
      icon: '🧘'
    },
    'vitamin_boost': {
      id: 'vitamin_boost',
      name: 'Vitamin Boost',
      description: 'Improves overall health and immunity',
      type: 'vitamin',
      cost: 80,
      curesDisease: null,
      healAmount: 30,
      icon: '🟨'
    },
    'revive_potion': {
      id: 'revive_potion',
      name: 'Revive Potion',
      description: 'Critical care for dying fish (very expensive)',
      type: 'emergency',
      cost: 500,
      curesDisease: null,
      healAmount: 80,
      icon: '⚡'
    }
  };

  const MedicineSystem = {
    MEDICINES: MEDICINES,

    // Get medicine item by ID
    getMedicine(medicineId) {
      return MEDICINES[medicineId] || null;
    },

    // Check if medicine can cure disease
    canCureDisease(medicineId, diseaseId) {
      const medicine = MEDICINES[medicineId];
      if (!medicine) return false;
      return medicine.curesDisease === diseaseId;
    },

    // Use medicine on fish
    useMedicineOnFish(fish, medicineId) {
      if (!fish) return { success: false, reason: 'no_fish' };

      const medicine = MEDICINES[medicineId];
      if (!medicine) return { success: false, reason: 'no_medicine' };

      // If fish has disease and medicine cures it
      if (fish.disease && medicine.curesDisease === fish.disease) {
        const diseaseSys = window.GameSystems && window.GameSystems.disease;
        if (diseaseSys) {
          diseaseSys.cure(fish, medicineId);
        }

        // Also heal the fish
        const healthSys = window.GameSystems && window.GameSystems.health;
        if (healthSys) {
          healthSys.heal(fish, medicine.healAmount);
        }

        // Remove medicine from inventory
        this.removeMedicineFromInventory(medicineId, 1);

        if (window.GameSystems && window.GameSystems.events) {
          window.GameSystems.events.emit('medicine_used', {
            fish: fish,
            medicine: medicineId,
            medicineName: medicine.name
          });
        }

        return { success: true, message: `${medicine.name} applied to ${fish.name || 'fish'}` };
      }

      // If fish doesn't have disease but medicine is a tonic/vitamin
      if (!fish.disease && (medicine.type === 'tonic' || medicine.type === 'vitamin')) {
        const healthSys = window.GameSystems && window.GameSystems.health;
        if (healthSys) {
          healthSys.heal(fish, medicine.healAmount);
        }

        // Remove medicine from inventory
        this.removeMedicineFromInventory(medicineId, 1);

        // Apply stress reduction if applicable
        if (medicine.stressReduction && medicine.duration) {
          fish.stressReduction = medicine.stressReduction;
          fish.stressReductionUntil = Date.now() + (medicine.duration * 1000);
        }

        if (window.GameSystems && window.GameSystems.events) {
          window.GameSystems.events.emit('medicine_used', {
            fish: fish,
            medicine: medicineId,
            medicineName: medicine.name
          });
        }

        return { success: true, message: `${medicine.name} used on ${fish.name || 'fish'}` };
      }

      // Emergency: revive potion on very sick fish
      if (fish.health < 30 && medicineId === 'revive_potion') {
        const healthSys = window.GameSystems && window.GameSystems.health;
        if (healthSys) {
          healthSys.heal(fish, medicine.healAmount);
        }

        // Also cure disease if present
        if (fish.disease) {
          const diseaseSys = window.GameSystems && window.GameSystems.disease;
          if (diseaseSys) {
            diseaseSys.cure(fish, medicineId);
          }
        }

        this.removeMedicineFromInventory(medicineId, 1);

        if (window.GameSystems && window.GameSystems.events) {
          window.GameSystems.events.emit('medicine_used', {
            fish: fish,
            medicine: medicineId,
            medicineName: medicine.name,
            emergency: true
          });
        }

        return { success: true, message: `${medicine.name} saved ${fish.name || 'fish'}!` };
      }

      return { success: false, reason: 'not_applicable' };
    },

    // Get all medicines in inventory
    getMedicineInventory() {
      // This would typically be managed by items.js
      // But we expose a getter here for convenience
      if (window.GameSystems && window.GameSystems.items) {
        const allItems = window.GameSystems.items.state?.items || {};
        const medicines = {};
        Object.keys(MEDICINES).forEach(medId => {
          if (allItems[medId]) {
            medicines[medId] = allItems[medId];
          }
        });
        return medicines;
      }
      return {};
    },

    // Add medicine to inventory
    addMedicineToInventory(medicineId, quantity) {
      if (window.GameSystems && window.GameSystems.items) {
        window.GameSystems.items.addItem(medicineId, quantity);
        return true;
      }
      return false;
    },

    // Remove medicine from inventory
    removeMedicineFromInventory(medicineId, quantity) {
      if (window.GameSystems && window.GameSystems.items) {
        window.GameSystems.items.removeItem(medicineId, quantity);
        return true;
      }
      return false;
    },

    // Buy medicine from shop
    buyMedicine(medicineId, quantity) {
      const medicine = MEDICINES[medicineId];
      if (!medicine) return { success: false, reason: 'no_medicine' };

      const totalCost = medicine.cost * quantity;

      // Check if player has enough coins
      if (window.GameSystems && window.GameSystems.items) {
        const result = window.GameSystems.items.buyItem(medicineId, quantity);
        if (result.success) {
          return { success: true, cost: result.cost, message: `Bought ${quantity}x ${medicine.name}` };
        }
        return result;
      }

      return { success: false, reason: 'no_system' };
    },

    // Get medicine price
    getMedicinePrice(medicineId) {
      const medicine = MEDICINES[medicineId];
      return medicine ? medicine.cost : 0;
    },

    // Get all medicines available in shop
    getAvailableMedicines() {
      return { ...MEDICINES };
    },

    // Check if player has medicine in inventory
    hasMedicine(medicineId, quantity = 1) {
      if (window.GameSystems && window.GameSystems.items) {
        const inventory = window.GameSystems.items.state?.items || {};
        return (inventory[medicineId] || 0) >= quantity;
      }
      return false;
    },

    // Get recommended medicine for disease
    getRecommendedMedicine(diseaseId) {
      for (const medId in MEDICINES) {
        if (MEDICINES[medId].curesDisease === diseaseId) {
          return { medicineId: medId, medicine: MEDICINES[medId] };
        }
      }
      return null;
    }
  };

  // Expose to global namespace
  if (!window.GameSystems) window.GameSystems = {};
  window.GameSystems.medicine = MedicineSystem;
})();
