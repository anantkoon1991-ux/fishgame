/**
 * ui/ui-hooks.js
 * Vanilla JS event handlers + GameSystems integration
 * Syncs HUD, handles clicks, creates animations
 * 
 * LOAD AFTER game-3d.js so window.GameSystems exists
 */

(function() {
  'use strict';

  // Wait for GameSystems to be ready
  const waitForGameSystems = () => new Promise(r => {
    if (window.GameSystems) return r();
    const i = setInterval(() => {
      if (window.GameSystems) { clearInterval(i); r(); }
    }, 100);
  });

  const init = async () => {
    await waitForGameSystems();

    // Define UI namespace
    if (!window.GameSystems.ui) {
      window.GameSystems.ui = {};
    }

    const gs = window.GameSystems;
    const ui = gs.ui;

    // === HUD SYNC ===
    const syncHUD = () => {
      const market = gs.market || { money: 0, gems: 0, food: 0 };
      document.getElementById('ui-coins').textContent = `💰 ${Math.floor(market.money)}`;
      document.getElementById('ui-gems').textContent = `💎 ${market.gems}`;
      document.getElementById('ui-food').textContent = `🍖 ${market.food}`;

      const inv = gs.husbandry?.state?.inventory || [];
      const maxLevel = Math.max(...inv.map(f => f.level || 1), 1);
      document.getElementById('ui-subtitle').textContent = `Level ${maxLevel}`;
    };

    // Start HUD sync loop
    setInterval(syncHUD, 500);
    syncHUD();

    // === QUICK ACTION BUTTONS ===
    document.getElementById('ui-qa-feed').addEventListener('click', () => {
      if (!gs.husbandry?.state?.inventory?.length) {
        alert('No fish to feed');
        return;
      }
      const fish = gs.husbandry.state.inventory[0];
      gs.husbandry.feedFish(fish.id, 5);
      pulseElement('ui-qa-feed');
      floatCoin(document.getElementById('ui-qa-feed'), '-5 Food', '#ff8a6b');
    });

    document.getElementById('ui-qa-water').addEventListener('click', () => {
      if (!gs.tankManager) {
        alert('Tank system not ready');
        return;
      }
      const tank = gs.tankManager.tanks[0];
      if (tank && gs.pondManager) {
        const simTank = gs.pondManager.getTank(tank.simTankId || 1);
        if (simTank) {
          simTank.cleanWater();
          pulseElement('ui-qa-water');
          floatCoin(document.getElementById('ui-qa-water'), 'Water Treated', '#1e9eff');
        }
      }
    });

    document.getElementById('ui-qa-autofeed').addEventListener('click', () => {
      if (!gs.husbandry?.state) {
        alert('Husbandry system not ready');
        return;
      }
      gs.husbandry.state.autoFeed = !gs.husbandry.state.autoFeed;
      pulseElement('ui-qa-autofeed');
      const msg = gs.husbandry.state.autoFeed ? 'Auto Feed ON' : 'Auto Feed OFF';
      floatCoin(document.getElementById('ui-qa-autofeed'), msg, '#cc55ff');
    });

    // === FAB BUTTONS ===
    document.getElementById('ui-fab-market').addEventListener('click', () => {
      pulseElement('ui-fab-market');
      if (gs.marketUI && typeof gs.marketUI.open === 'function') {
        gs.marketUI.open();
      }
    });

    document.getElementById('ui-fab-gacha').addEventListener('click', () => {
      pulseElement('ui-fab-gacha');
      if (gs.gacha) {
        gs.gacha.openPullUI();
      }
    });

    document.getElementById('ui-fab-breed').addEventListener('click', () => {
      pulseElement('ui-fab-breed');
      if (gs.husbandry && typeof gs.husbandry.openBreedingUI === 'function') {
        gs.husbandry.openBreedingUI();
      } else {
        alert('Breeding system not ready');
      }
    });

    // === BOTTOM NAV ===
    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        navBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        pulseElement(btn);
      });
    });

    // === UI HOOKS (Called by other systems) ===

    /**
     * Called by gacha.js after a pull is complete
     * Displays a popup card with the fish result
     */
    ui.onGachaReveal = (rarity, fish) => {
      const root = document.getElementById('ui-popup-root');
      const card = document.createElement('div');
      const rarityClass = `rarity-${rarity}`;

      card.className = `popup-card ${rarityClass} slide-in`;
      card.innerHTML = `
        <div style="font-size:14px; margin-bottom:12px; color:var(--muted)">New Fish!</div>
        <div style="font-size:24px; margin:8px 0">${fish.species || 'Unknown'}</div>
        <div style="font-size:12px; color:var(--accent)">✨ ${rarity.toUpperCase()}</div>
      `;

      root.appendChild(card);
      setTimeout(() => card.classList.add('fade-out'), 2000);
      setTimeout(() => card.remove(), 2500);
    };

    /**
     * Called by economy.js when a fish is sold
     * Shows floating coin animation + amount
     */
    ui.onSell = (fish, price) => {
      const msg = `+${Math.floor(price)} ฿`;
      floatCoin(document.getElementById('ui-fab-market'), msg, '#ffd700');
    };

    /**
     * Called by husbandry.js when a fish dies
     * Shows notification
     */
    ui.onFishDead = (fish) => {
      const root = document.getElementById('ui-popup-root');
      const card = document.createElement('div');
      card.className = 'popup-card slide-in';
      card.innerHTML = `
        <div style="font-size:14px; color:var(--muted)">Fish Passed Away</div>
        <div style="font-size:16px; margin:8px 0">${fish.name || fish.species}</div>
        <div style="font-size:12px; color:#ff6b6b">Level ${fish.level || 1}</div>
      `;
      root.appendChild(card);
      setTimeout(() => card.classList.add('fade-out'), 2500);
      setTimeout(() => card.remove(), 3000);
    };

    /**
     * Called by tank.js when water quality is critical
     * Shows alert notification
     */
    ui.onWaterAlarm = (msg) => {
      const root = document.getElementById('ui-popup-root');
      const card = document.createElement('div');
      card.className = 'popup-card slide-in';
      card.innerHTML = `
        <div style="font-size:12px; color:#ff6b6b">⚠️ WATER ALERT</div>
        <div style="font-size:13px; margin:6px 0">${msg}</div>
      `;
      root.appendChild(card);
      setTimeout(() => card.classList.add('fade-out'), 3000);
      setTimeout(() => card.remove(), 3500);
    };

    console.log('[UIHooks] Initialized. Listening for events...');
  };

  // === HELPERS ===

  function pulseElement(selector) {
    const el = typeof selector === 'string' 
      ? document.getElementById(selector) 
      : selector;
    if (!el) return;

    el.classList.remove('pulse-anim');
    void el.offsetWidth; // Trigger reflow
    el.classList.add('pulse-anim');

    setTimeout(() => el.classList.remove('pulse-anim'), 450);
  }

  function floatCoin(originEl, text, color = '#ffd700') {
    if (!originEl) return;

    const rect = originEl.getBoundingClientRect();
    const coin = document.createElement('div');
    coin.className = 'floating-coin';
    coin.textContent = text;
    coin.style.left = (rect.left + rect.width / 2) + 'px';
    coin.style.top = (rect.top + rect.height / 2) + 'px';
    coin.style.background = color;

    document.body.appendChild(coin);

    // Animate upward & fade
    const animation = coin.animate([
      { transform: 'translate(-50%, 0)', opacity: 1 },
      { transform: 'translate(-50%, -80px)', opacity: 0 }
    ], {
      duration: 1200,
      easing: 'cubic-bezier(0.2, 0.9, 0.2, 1)'
    });

    animation.onfinish = () => coin.remove();
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
