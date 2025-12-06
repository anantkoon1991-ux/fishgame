/**
 * core/waterShader.js
 * Simple water surface shader (Gerstner-lite waves + fresnel + foam)
 * Attach to a plane geometry for realistic water effect
 */

(function(){
  if(!window.THREE) {
    console.warn('[WaterShader] Three.js not loaded');
    return;
  }

  const THREE = window.THREE;

  window.createWaterMaterial = function(){
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x063a4a) },    // Deep cyan-blue
        uShininess: { value: 0.3 },
        uFoam: { value: 0.2 },
        uCamPos: { value: new THREE.Vector3() }
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vPos;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        
        void main(){
          vPos = position;
          vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
          
          // Gerstner-lite waves
          float freq = 0.6;
          float amp = 0.08;
          vec3 p = position;
          
          // Primary wave (x-direction)
          p.z += sin((position.x + uTime * 1.1) * freq) * amp;
          
          // Secondary wave (z-direction)
          p.x += cos((position.z + uTime * 0.9) * freq * 0.8) * amp * 0.5;
          
          // Calculate normal from wave displacement
          vec3 normal = normalize(normalMatrix * normal);
          
          vNormal = normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uFoam;
        varying vec3 vPos;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        
        void main(){
          // Fresnel effect (more reflective at grazing angles)
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 2.0);
          
          // Base color with depth variation
          vec3 col = uColor * (0.6 + 0.4 * (1.0 - vPos.y * 0.02));
          
          // Add fresnel reflection
          col += vec3(0.12) * fresnel;
          
          // Foam near peaks (based on wave pattern)
          float foam = smoothstep(0.02, 0.08, abs(sin(vPos.x * 3.0 + vPos.z * 2.0)));
          col = mix(col, vec3(0.95, 0.98, 1.0), foam * uFoam * 0.6);
          
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      transparent: false
    });
    
    return mat;
  };

  console.log('[WaterShader] Loaded. Use: const waterMat = createWaterMaterial();');
})();
