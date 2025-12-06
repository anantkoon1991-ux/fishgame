// core/renderer.js
(function(){
  const THREE = window.THREE;
  if(!THREE) {
    console.error('[Renderer] Three.js is required');
    return;
  }

  const canvas = document.getElementById('main-canvas');
  if(!canvas){
    console.error('[Renderer] Canvas element not found');
    return;
  }

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  
  renderer.setPixelRatio(window.devicePixelRatio ? window.devicePixelRatio : 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071022);
  scene.fog = new THREE.Fog(0x071022, 50, 200);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / (window.innerHeight - 78),
    0.1,
    1000
  );
  camera.position.set(0, 3, 6);
  camera.lookAt(0, 1, 0);

  // Lights
  const hemi = new THREE.HemisphereLight(0x8899ff, 0x222233, 0.8);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(5, 10, 7);
  dir.castShadow = true;
  dir.shadow.mapSize.width = 2048;
  dir.shadow.mapSize.height = 2048;
  dir.shadow.camera.far = 50;
  scene.add(dir);

  const ambient = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(ambient);

  // Simple ground-plane/water placeholder
  const planeGeo = new THREE.PlaneGeometry(20, 20, 32, 32);
  const planeMat = new THREE.MeshStandardMaterial({
    color: 0x083044,
    metalness: 0.1,
    roughness: 0.8
  });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0;
  plane.receiveShadow = true;
  scene.add(plane);

  // Small test cube
  const testGeo = new THREE.BoxGeometry(1, 1, 1);
  const testMat = new THREE.MeshStandardMaterial({color: 0xff6b6b});
  const testCube = new THREE.Mesh(testGeo, testMat);
  testCube.position.set(0, 0.5, 0);
  testCube.castShadow = true;
  testCube.receiveShadow = true;
  scene.add(testCube);

  // Expose manager for other modules
  window.GameRenderer = {
    renderer,
    scene,
    camera,
    
    update(dt){
      // Example animation: rotate test cube
      if(testCube) testCube.rotation.y += dt * 0.5;
      // Render scene
      renderer.render(scene, camera);
    },
    
    resize(){
      const h = window.innerHeight - 78;
      renderer.setSize(window.innerWidth, h);
      camera.aspect = window.innerWidth / h;
      camera.updateProjectionMatrix();
    },
    
    getScene(){
      return scene;
    },
    
    getCamera(){
      return camera;
    },
    
    addObject(obj){
      scene.add(obj);
    },
    
    removeObject(obj){
      scene.remove(obj);
    }
  };

  window.addEventListener('resize', () => {
    window.GameRenderer.resize();
  });

  window.GameRenderer.resize();
  console.log('[Renderer] Three.js scene ready');
})();
