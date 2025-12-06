/**
 * modules/particles3d.js
 * Three.js particle FX manager — bubbles, ripples, sunbeams
 * Exposes window.PFX with spawn functions
 * 
 * Usage:
 *   PFX.init(renderer, scene, camera);
 *   PFX.spawnBubbleField({count: 100, position: new THREE.Vector3(0,0,0)});
 *   PFX.spawnRipple({x: screenX, y: screenY});
 *   PFX.spawnSunbeam({screenX: 0.5, screenY: 0.1});
 */

(function(){
  'use strict';

  if(!window.THREE) {
    console.warn('[PFX] Three.js not loaded — particles3d disabled');
    return;
  }

  const THREE = window.THREE;

  const PFX = {
    scene: null,
    camera: null,
    renderer: null,
    composer: null,
    time: 0,
    pools: {},
    activeBubbles: []
  };

  /**
   * Initialize PFX with renderer context
   */
  PFX.init = function(renderer, scene, camera){
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.time = 0;
    this.pools = {};
    this.activeBubbles = [];
    console.log('[PFX] Initialized');
  };

  /**
   * Spawn bubble field (GPU point particles with animation)
   * @param {Object} opts - Options: count, area, color, sizeRange, position, lifetime
   */
  PFX.spawnBubbleField = function(opts){
    opts = Object.assign({
      count: 120,
      area: { x: 5, y: 2, z: 5 },
      color: new THREE.Color(0.85, 0.95, 1.0),
      sizeRange: [6, 18],
      position: new THREE.Vector3(0, 0.2, 0),
      lifetime: 6000
    }, opts);

    const count = opts.count;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);

    // Generate particle positions
    for(let i = 0; i < count; i++){
      const x = (Math.random() - 0.5) * opts.area.x + opts.position.x;
      const y = Math.random() * opts.area.y + opts.position.y;
      const z = (Math.random() - 0.5) * opts.area.z + opts.position.z;
      
      pos[i * 3 + 0] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      
      size[i] = Math.random() * (opts.sizeRange[1] - opts.sizeRange[0]) + opts.sizeRange[0];
      seed[i] = Math.random();
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));

    // Shader material (inlined for portability)
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: opts.color }
      },
      vertexShader: `
        attribute float size;
        attribute float seed;
        varying float vSeed;
        uniform float uTime;
        
        void main(){
          vec3 p = position;
          float t = uTime + seed * 10.0;
          
          // Wrapped vertical rise
          p.y += mod(t * 0.25 + seed * 2.1, 2.0);
          
          // Sway
          p.x += sin(t * 1.3 + seed * 4.0) * 0.02;
          p.z += cos(t * 1.1 + seed * 2.0) * 0.02;
          
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = size * (300.0 / max(60.0, -mv.z));
          gl_Position = projectionMatrix * mv;
          vSeed = seed;
        }
      `,
      fragmentShader: `
        precision mediump float;
        varying float vSeed;
        uniform vec3 uColor;
        
        void main(){
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          
          if(d > 0.5) discard;
          
          float rim = smoothstep(0.5, 0.35, d);
          float inner = smoothstep(0.2, 0.0, d);
          float shine = pow(max(0.0, 1.0 - d * 2.0), 3.0);
          
          vec3 col = mix(uColor, vec3(1.0), 0.4 * shine);
          float alpha = rim * 0.9 + inner * 0.6;
          
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.scene.add(points);

    // Lifetime management
    const startTime = performance.now();
    const self = this;

    function updateBubbles(){
      const elapsed = (performance.now() - startTime) / 1000;
      mat.uniforms.uTime.value = elapsed;

      if(performance.now() - startTime > opts.lifetime){
        if(points.parent) points.parent.remove(points);
        geo.dispose();
        mat.dispose();
        self.activeBubbles = self.activeBubbles.filter(b => b !== points);
        return;
      }

      requestAnimationFrame(updateBubbles);
    }

    this.activeBubbles.push(points);
    updateBubbles();

    return points;
  };

  /**
   * Spawn ripple effect
   * DOM fallback if no postprocess composer available
   */
  PFX.spawnRipple = function(opts){
    opts = Object.assign({
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.5,
      radius: 0.15,
      strength: 1.0
    }, opts);

    if(this.composer && this.composer.addPass){
      // TODO: Add ripple pass to composer
      console.warn('[PFX] Add ripple pass to your EffectComposer for fullscreen effect');
    } else {
      // DOM fallback: animated glow ring
      const el = document.createElement('div');
      const size = 240;
      el.style.position = 'fixed';
      el.style.left = (opts.x - size / 2) + 'px';
      el.style.top = (opts.y - size / 2) + 'px';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.borderRadius = '50%';
      el.style.boxShadow = '0 0 60px rgba(255,255,255,0.12), inset 0 0 60px rgba(255,255,255,0.05)';
      el.style.zIndex = '20000';
      el.style.pointerEvents = 'none';
      el.style.border = '2px solid rgba(158,224,255,0.2)';
      document.body.appendChild(el);

      // Animate expansion + fade
      const anim = el.animate([
        { transform: 'scale(0.3)', opacity: 0.9 },
        { transform: 'scale(1.6)', opacity: 0 }
      ], {
        duration: 900,
        easing: 'cubic-bezier(0.2, 0.9, 0.2, 1)'
      });

      anim.onfinish = () => el.remove();
    }
  };

  /**
   * Spawn sunbeam (godray) effect
   * DOM fallback if no postprocess available
   */
  PFX.spawnSunbeam = function(opts){
    opts = Object.assign({
      screenX: 0.5,
      screenY: 0.12,
      exposure: 0.8,
      density: 0.9,
      decay: 0.95,
      weight: 0.6,
      duration: 1800
    }, opts);

    if(this.composer && this.composer.addPass){
      // TODO: Implement godray pass integration
      console.warn('[PFX] Add sunbeam pass to your EffectComposer');
    } else {
      // DOM fallback: radial gradient overlay
      const el = document.createElement('div');
      el.style.position = 'fixed';
      el.style.left = '0';
      el.style.top = '0';
      el.style.width = '100%';
      el.style.height = '100%';
      el.style.pointerEvents = 'none';
      el.style.zIndex = '15000';
      
      const centerX = opts.screenX * 100;
      const centerY = opts.screenY * 100;
      el.style.background = `radial-gradient(circle at ${centerX}% ${centerY}%, rgba(255,222,120,0.25) 0%, rgba(255,222,120,0.12) 8%, rgba(255,222,120,0.06) 15%, transparent 35%)`;
      
      document.body.appendChild(el);

      // Fade out
      setTimeout(() => {
        el.style.transition = 'opacity 600ms cubic-bezier(0.2, 0.9, 0.2, 1)';
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 610);
      }, opts.duration * 0.8);
    }
  };

  /**
   * Attach EffectComposer for advanced postprocess effects
   */
  PFX.attachComposer = function(composer){
    this.composer = composer;
    console.log('[PFX] EffectComposer attached');
  };

  /**
   * Update all active particles (call from render loop if needed)
   */
  PFX.update = function(dt){
    this.time += dt;
  };

  /**
   * Clean up all active effects
   */
  PFX.dispose = function(){
    this.activeBubbles.forEach(bubble => {
      if(bubble.geometry) bubble.geometry.dispose();
      if(bubble.material) bubble.material.dispose();
      if(bubble.parent) bubble.parent.remove(bubble);
    });
    this.activeBubbles = [];
  };

  window.PFX = PFX;
  console.log('[PFX] particles3d.js loaded — window.PFX ready');
})();
