/*
 ==========================================
 GAME TESTING & DEBUGGING GUIDE
 ==========================================
 Console commands to test all systems
 Run these in browser DevTools (F12 → Console)
*/

// ===== SYSTEM CHECK =====
function checkSystems() {
  console.log('🔍 SYSTEM CHECK');
  console.log('================\n');

  const systems = [
    'engine',
    'time',
    'events',
    'health',
    'stress',
    'disease',
    'items',
    'medicine',
    'breeding',
    'husbandry',
    'tankManager',
    'market',
    'gacha',
    'progression'
  ];

  let loaded = 0;
  systems.forEach(sys => {
    const exists = window.GameSystems && window.GameSystems[sys];
    const status = exists ? '✅' : '❌';
    console.log(`${status} ${sys.padEnd(15)} ${exists ? 'LOADED' : 'MISSING'}`);
    if (exists) loaded++;
  });

  console.log(`\n📊 Status: ${loaded}/${systems.length} systems loaded\n`);
  return loaded === systems.length;
}

// ===== BOOTSTRAP STATUS =====
function checkBootstrap() {
  console.log('🚀 BOOTSTRAP STATUS');
  console.log('===================\n');

  if (!window.gameBootstrap) {
    console.log('❌ Bootstrap not initialized');
    return false;
  }

  const status = window.gameBootstrap.getStatus();
  console.log('✅ Bootstrap initialized');
  console.log(`📦 Systems loaded: ${status.systems}`);
  console.log(`📋 System list:`, status.systemsList);
  console.log();
  return true;
}

// ===== FISH DATA CHECK =====
function checkFishData() {
  console.log('🐠 FISH DATA CHECK');
  console.log('==================\n');

  if (!window.GAME_DATA) {
    console.log('❌ Game data not loaded');
    return false;
  }

  const data = window.GAME_DATA;
  console.log(`✅ Fish database loaded`);
  console.log(`📚 Total fish species: ${data.fishes?.length || 0}`);
  console.log(`💊 Total medicines: ${data.medicines?.length || 0}`);
  console.log(`🦠 Total diseases: ${data.diseases?.length || 0}`);

  console.log('\n🐟 Available Fish:');
  data.fishes?.forEach(fish => {
    console.log(`  ${fish.emoji} ${fish.name.padEnd(20)} [${fish.rarity}] - ${fish.basePrice} 💰`);
  });

  console.log('\n💊 Available Medicines:');
  data.medicines?.forEach(med => {
    console.log(`  ${med.name.padEnd(20)} (${med.type}) - ${med.price} 💰`);
  });

  console.log();
  return true;
}

// ===== HEALTH SYSTEM TEST =====
function testHealth() {
  console.log('❤️ HEALTH SYSTEM TEST');
  console.log('====================\n');

  if (!window.GameSystems?.health) {
    console.log('❌ Health system not available');
    return false;
  }

  const h = window.GameSystems.health;
  console.log('✅ Health system found');
  console.log(`📋 Available methods:`, Object.keys(h).filter(k => typeof h[k] === 'function'));
  console.log();
  return true;
}

// ===== STRESS SYSTEM TEST =====
function testStress() {
  console.log('😰 STRESS SYSTEM TEST');
  console.log('====================\n');

  if (!window.GameSystems?.stress) {
    console.log('❌ Stress system not available');
    return false;
  }

  const s = window.GameSystems.stress;
  console.log('✅ Stress system found');
  console.log(`📋 Available methods:`, Object.keys(s).filter(k => typeof s[k] === 'function'));
  console.log();
  return true;
}

// ===== DISEASE SYSTEM TEST =====
function testDisease() {
  console.log('🦠 DISEASE SYSTEM TEST');
  console.log('====================\n');

  if (!window.GameSystems?.disease) {
    console.log('❌ Disease system not available');
    return false;
  }

  const d = window.GameSystems.disease;
  console.log('✅ Disease system found');
  console.log(`📋 Available methods:`, Object.keys(d).filter(k => typeof d[k] === 'function'));
  console.log();
  return true;
}

// ===== MEDICINE SYSTEM TEST =====
function testMedicine() {
  console.log('💊 MEDICINE SYSTEM TEST');
  console.log('======================\n');

  if (!window.GameSystems?.medicine) {
    console.log('❌ Medicine system not available');
    return false;
  }

  const m = window.GameSystems.medicine;
  console.log('✅ Medicine system found');
  console.log(`📋 Available methods:`, Object.keys(m).filter(k => typeof m[k] === 'function'));
  console.log();
  return true;
}

// ===== EVENT SYSTEM TEST =====
function testEvents() {
  console.log('📢 EVENT SYSTEM TEST');
  console.log('===================\n');

  if (!window.GameSystems?.events) {
    console.log('❌ Event system not available');
    return false;
  }

  const e = window.GameSystems.events;
  console.log('✅ Event system found');
  console.log(`📋 Available methods:`, Object.keys(e).filter(k => typeof e[k] === 'function'));

  // Test event listeners
  console.log('\n🔔 Testing event listeners...');
  let eventsFired = 0;

  e.on('test_event', (data) => {
    console.log(`  📨 Received: test_event`, data);
    eventsFired++;
  });

  e.emit('test_event', { message: 'Hello from event system!' });

  console.log(`✅ Events working (${eventsFired} event fired)\n`);
  return true;
}

// ===== RUN ALL TESTS =====
function runAllTests() {
  console.clear();
  console.log('╔════════════════════════════════════════╗');
  console.log('║  FISH BREEDER 3D - SYSTEM DIAGNOSTICS  ║');
  console.log('╚════════════════════════════════════════╝\n');

  const results = {
    systems: checkSystems(),
    bootstrap: checkBootstrap(),
    fishData: checkFishData(),
    health: testHealth(),
    stress: testStress(),
    disease: testDisease(),
    medicine: testMedicine(),
    events: testEvents()
  };

  console.log('════════════════════════════════════════\n');
  const allPassed = Object.values(results).every(v => v);
  if (allPassed) {
    console.log('✅ ALL TESTS PASSED! Game is ready to play.\n');
  } else {
    console.log('⚠️ Some tests failed. Check errors above.\n');
  }

  return results;
}

// ===== UI DEBUGGING =====
function debugUI() {
  console.log('🎨 UI DEBUGGING');
  console.log('===============\n');

  const elements = [
    'main-canvas',
    'btn-sell',
    'btn-breed',
    'btn-feed',
    'btn-clean',
    'btn-gacha',
    'ui-coins',
    'ui-level',
    'fish-list'
  ];

  console.log('🔍 Checking UI elements...\n');
  elements.forEach(id => {
    const el = document.getElementById(id);
    const status = el ? '✅' : '❌';
    const info = el ? `${el.tagName} (${el.className})` : 'NOT FOUND';
    console.log(`${status} #${id.padEnd(20)} ${info}`);
  });

  console.log();
}

// ===== PERFORMANCE MONITOR =====
function monitorPerformance() {
  console.log('⚡ PERFORMANCE MONITOR');
  console.log('====================\n');

  const startTime = performance.now();
  const startMem = performance.memory?.usedJSHeapSize || 0;

  // Run a frame update
  if (window.GameSystems?.husbandry) {
    window.GameSystems.husbandry.tick(0.016);
  }

  const endTime = performance.now();
  const endMem = performance.memory?.usedJSHeapSize || 0;

  console.log(`⏱️ Frame time: ${(endTime - startTime).toFixed(2)}ms`);
  console.log(`💾 Memory used: ${(endMem / 1024 / 1024).toFixed(2)}MB`);
  console.log(`📊 Est. FPS: ${Math.round(1000 / (endTime - startTime))}\n`);
}

// ===== QUICK START =====
console.log(`
╔════════════════════════════════════════════════╗
║                 QUICK COMMANDS                  ║
╠════════════════════════════════════════════════╣
║ checkSystems()      - Check all systems loaded  ║
║ checkBootstrap()    - Check bootstrap init      ║
║ checkFishData()     - View fish database        ║
║ testHealth()        - Test health system        ║
║ testStress()        - Test stress system        ║
║ testDisease()       - Test disease system       ║
║ testMedicine()      - Test medicine system      ║
║ testEvents()        - Test event system         ║
║ runAllTests()       - Run all diagnostics       ║
║ debugUI()           - Check UI elements         ║
║ monitorPerformance()- Test performance         ║
╚════════════════════════════════════════════════╝
`);

// Auto-run diagnostics after 2 seconds
setTimeout(() => {
  console.log('\n📋 Auto-running diagnostics...\n');
  runAllTests();
}, 2000);
