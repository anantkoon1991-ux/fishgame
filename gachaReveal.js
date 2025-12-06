// modules/gachaReveal.js
(function(){
  window.GameSystems = window.GameSystems || {};

  const GachaReveal = {
    isRevealing: false,
    
    init(opts){
      opts = opts || {};
      console.log('[GachaReveal] initialized');
    },
    
    reveal(items){
      if(this.isRevealing) return;
      this.isRevealing = true;
      
      const modalEl = document.createElement('div');
      modalEl.className = 'modal';
      
      let itemsHTML = '';
      items.forEach((item, idx) => {
        const color = window.GameSystems.gacha ? window.GameSystems.gacha.getRarityColor(item.rarity) : '#fff';
        itemsHTML += `
          <div style="
            border: 2px solid ${color};
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            background: rgba(0,0,0,0.3);
            animation: slideIn 0.3s ease-out ${idx * 0.1}s both;
          ">
            <div style="font-size: 20px; font-weight: bold; color: ${color}; margin-bottom: 8px">${item.name}</div>
            <div style="font-size: 14px; color: #aaa">${item.rarity.toUpperCase()}</div>
          </div>
        `;
      });
      
      modalEl.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h2>Gacha Result!</h2>
            <button class="modal-close">×</button>
          </div>
          <div style="
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 16px;
            margin-top: 20px;
          ">
            ${itemsHTML}
          </div>
          <div style="text-align: center; margin-top: 20px">
            <button id="gacha-confirm-btn" style="padding: 12px 24px">Close</button>
          </div>
        </div>
        <style>
          @keyframes slideIn {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        </style>
      `;
      
      document.body.appendChild(modalEl);
      
      const closeBtn = modalEl.querySelector('.modal-close');
      const confirmBtn = modalEl.querySelector('#gacha-confirm-btn');
      
      const cleanup = () => {
        modalEl.remove();
        this.isRevealing = false;
      };
      
      if(closeBtn) closeBtn.addEventListener('click', cleanup);
      if(confirmBtn) confirmBtn.addEventListener('click', cleanup);
      
      modalEl.addEventListener('click', (e) => {
        if(e.target === modalEl) cleanup();
      });
      
      console.log('[GachaReveal] showing', items.length, 'items');
    }
  };

  window.GameSystems.gachaReveal = GachaReveal;
  console.log('[GachaReveal] module loaded');
})();
