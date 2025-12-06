/*
 modules/marketUI.js
 - Polished mobile-friendly Market UI
 - Shows player's coins/gems, inventory list with dynamic prices (from economy.getPrice)
 - Quick buy food & sell actions
 - Exposes window.GameSystems.marketUI.open() / close() / render()
*/

(function(){
  function format(n){ return (n==null) ? '0' : Math.round(n).toLocaleString(); }
  function createRoot(){
    if(document.getElementById('market-ui-root')) return;
    const root = document.createElement('div');
    root.id = 'market-ui-root';
    root.style.cssText = 'position:fixed;inset:0;z-index:12000;display:none;font-family:system-ui,Segoe UI,Roboto,Noto Sans;';
    root.innerHTML = `
      <div style="position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0.6),rgba(0,0,0,0.6));backdrop-filter:blur(4px)"></div>
      <div style="position:absolute;right:0;top:0;bottom:0;width:420px;max-width:96%;background:linear-gradient(180deg,#021826,#022b36);color:#eaf6ff;padding:14px;box-shadow:-8px 0 32px rgba(0,0,0,0.6);overflow:auto">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
          <div style="font-weight:700;font-size:18px">Market</div>
          <div style="margin-left:auto;display:flex;gap:6px;align-items:center">
            <div style="font-size:14px">Coins: <span id="mk-coins">0</span></div>
            <div style="font-size:14px">Gems: <span id="mk-gems">0</span></div>
            <button id="mk-close" style="background:transparent;border:0;color:#9be3ff;font-size:18px;cursor:pointer">✕</button>
          </div>
        </div>

        <div id="mk-inv-wrap" style="display:flex;flex-direction:column;gap:10px"></div>

        <div style="margin-top:12px;border-top:1px solid rgba(255,255,255,0.03);padding-top:10px">
          <div style="display:flex;gap:8px;align-items:center">
            <button id="mk-buy-food" style="padding:10px 12px;border-radius:10px;border:0;background:#1e9eff;color:#021122;cursor:pointer;font-weight:600">Buy Food (10) - 50฿</button>
            <div style="opacity:0.9">You have <span id="mk-food-count">0</span> food</div>
          </div>
        </div>

      </div>
    `;
    document.body.appendChild(root);

    document.getElementById('mk-close').addEventListener('click', ()=> window.GameSystems.marketUI.close());
    document.getElementById('mk-buy-food').addEventListener('click', buyFood);
  }

  function getMarketStore(){
    window.GameSystems = window.GameSystems || {};
    if(!window.GameSystems.market) window.GameSystems.market = { money:1000, gems:50, food:50 };
    return window.GameSystems.market;
  }

  function render(){
    createRoot();
    const mk = document.getElementById('market-ui-root');
    mk.style.display = 'block';
    const store = getMarketStore();
    document.getElementById('mk-coins').textContent = format(store.money);
    document.getElementById('mk-gems').textContent = format(store.gems);
    document.getElementById('mk-food-count').textContent = format(store.food || 0);

    const invWrap = document.getElementById('mk-inv-wrap');
    invWrap.innerHTML = '';

    const inv = (window.GameSystems && window.GameSystems.husbandry && window.GameSystems.husbandry.state && window.GameSystems.husbandry.state.inventory) || [];
    if(inv.length === 0){
      invWrap.innerHTML = '<div style="opacity:0.6">No fish in your inventory.</div>';
      return;
    }

    inv.forEach(f=>{
      const price = (window.GameSystems && window.GameSystems.economy) ? window.GameSystems.economy.getPrice(f) : (f.basePrice || (f.rarity==='SSR'?1200: f.rarity==='SR'?400: f.rarity==='R'?150: f.rarity==='UC'?60:20));
      const card = document.createElement('div');
      card.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:10px;border-radius:10px;background:linear-gradient(90deg, rgba(255,255,255,0.02), rgba(0,0,0,0.06));';
      card.innerHTML = `
        <div style="display:flex;gap:10px;align-items:center">
          <div style="width:56px;height:56px;border-radius:8px;background:linear-gradient(180deg,#0a2b35,#062029);display:flex;align-items:center;justify-content:center;font-weight:700">${f.rarity||'C'}</div>
          <div>
            <div style="font-weight:700">${f.name||f.species}</div>
            <div style="font-size:12px;opacity:0.85">lvl ${f.level} • ${f.age_days||0}d • hp ${Math.round(f.health)}</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
          <div style="font-weight:800">${format(price)} ฿</div>
          <div style="display:flex;gap:8px">
            <button class="mk-sell" data-id="${f.id}" style="padding:6px 8px;border-radius:8px;border:0;background:#ff8a6b;color:#021122;cursor:pointer;font-weight:600">Sell</button>
            <button class="mk-inspect" data-id="${f.id}" style="padding:6px 8px;border-radius:8px;border:0;background:#1e9eff;color:#021122;cursor:pointer;font-weight:600">Inspect</button>
          </div>
        </div>
      `;
      invWrap.appendChild(card);
    });

    // attach handlers
    Array.from(document.getElementsByClassName('mk-sell')).forEach(btn=>{
      btn.addEventListener('click', (e)=> {
        const id = e.currentTarget.getAttribute('data-id');
        sellById(id);
      });
    });
    Array.from(document.getElementsByClassName('mk-inspect')).forEach(btn=>{
      btn.addEventListener('click', (e)=>{
        const id = e.currentTarget.getAttribute('data-id');
        inspectById(id);
      });
    });
  }

  function open(){ createRoot(); render(); }
  function close(){ const r = document.getElementById('market-ui-root'); if(r) r.style.display='none'; }

  function sellById(id){
    // call economy.sellFish (autoRemove true)
    if(window.GameSystems && window.GameSystems.economy){
      const res = window.GameSystems.economy.sellFish(id, {autoRemove:true});
      alert('Sold for ' + format(res.price) + ' ฿');
    } else {
      // fallback remove from husbandry directly
      if(window.GameSystems && window.GameSystems.husbandry){
        const fish = window.GameSystems.husbandry.removeFishById(id);
        if(fish){
          const amt = fish.basePrice || 20;
          const m = getMarketStore();
          m.money = (m.money||0) + amt;
          alert('Sold for ' + format(amt) + ' ฿ (fallback)');
        }
      }
    }
    render();
  }

  function inspectById(id){
    const inv = (window.GameSystems && window.GameSystems.husbandry && window.GameSystems.husbandry.state && window.GameSystems.husbandry.state.inventory) || [];
    const f = inv.find(x=>x.id===id);
    if(!f) { alert('Fish not found'); return; }
    alert(`Inspect ${f.name || f.species}\nRarity: ${f.rarity}\nLevel: ${f.level}\nHP: ${Math.round(f.health)}\nAge (days): ${f.age_days||0}\nWeight: ${f.weight}`);
  }

  function buyFood(){
    const market = getMarketStore();
    const cost = 50; // fixed pack cost
    if((market.money || 0) < cost){ alert('Not enough coins'); return; }
    market.money -= cost;
    market.food = (market.food || 0) + 10;
    alert('Bought 10 food');
    render();
  }

  // attach to GameSystems
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.marketUI = {
    open, close, render
  };

  console.log('[MarketUI] loaded.');
})();
