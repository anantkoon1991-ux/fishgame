// core/particles.js
(function(){
  window.ParticleManager = {
    particles: [],
    
    spawnEffect(name, opts){
      opts = opts || {};
      console.log('[Particles] spawn', name, opts);
      
      const type = opts.type || 'sparkle';
      let particle = null;
      
      if(type === 'sparkle'){
        particle = this._createSparkle(opts);
      } else if(type === 'bubble'){
        particle = this._createBubble(opts);
      } else if(type === 'text-float'){
        particle = this._createTextFloat(opts);
      } else {
        particle = this._createSparkle(opts);
      }
      
      if(particle){
        this.particles.push(particle);
      }
    },
    
    _createSparkle(opts){
      const el = document.createElement('div');
      el.style.position = 'fixed';
      el.style.left = (opts.x || window.innerWidth / 2) + 'px';
      el.style.top = (opts.y || window.innerHeight / 2) + 'px';
      el.style.width = '60px';
      el.style.height = '60px';
      el.style.borderRadius = '50%';
      el.style.background = 'radial-gradient(circle, rgba(255,255,255,0.9), rgba(255,255,255,0.0))';
      el.style.zIndex = '9999';
      el.style.pointerEvents = 'none';
      el.style.boxShadow = '0 0 20px rgba(255,255,255,0.6)';
      document.body.appendChild(el);
      
      setTimeout(() => {
        el.style.transition = 'all 0.6s ease-out';
        el.style.opacity = '0';
        el.style.transform = 'scale(1.5)';
      }, 10);
      
      setTimeout(() => el.remove(), 700);
      
      return { el, created: Date.now() };
    },
    
    _createBubble(opts){
      const el = document.createElement('div');
      const size = opts.size || 30;
      el.style.position = 'fixed';
      el.style.left = (opts.x || window.innerWidth / 2) + 'px';
      el.style.top = (opts.y || window.innerHeight / 2) + 'px';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.borderRadius = '50%';
      el.style.border = '2px solid rgba(255,255,255,0.5)';
      el.style.background = 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.2), transparent)';
      el.style.zIndex = '9999';
      el.style.pointerEvents = 'none';
      document.body.appendChild(el);
      
      setTimeout(() => {
        el.style.transition = 'all 1s ease-out';
        el.style.opacity = '0';
        el.style.transform = 'translateY(-80px) scale(0.5)';
      }, 10);
      
      setTimeout(() => el.remove(), 1100);
      
      return { el, created: Date.now() };
    },
    
    _createTextFloat(opts){
      const el = document.createElement('div');
      el.textContent = opts.text || '+10';
      el.style.position = 'fixed';
      el.style.left = (opts.x || window.innerWidth / 2) + 'px';
      el.style.top = (opts.y || window.innerHeight / 2) + 'px';
      el.style.color = opts.color || '#ffff00';
      el.style.fontSize = (opts.size || 24) + 'px';
      el.style.fontWeight = 'bold';
      el.style.zIndex = '9999';
      el.style.pointerEvents = 'none';
      el.style.textShadow = '0 0 4px rgba(0,0,0,0.8)';
      document.body.appendChild(el);
      
      setTimeout(() => {
        el.style.transition = 'all 0.8s ease-out';
        el.style.opacity = '0';
        el.style.transform = 'translateY(-60px)';
      }, 10);
      
      setTimeout(() => el.remove(), 900);
      
      return { el, created: Date.now() };
    }
  };
  console.log('[Particles] manager ready');
})();
