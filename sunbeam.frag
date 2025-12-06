// shaders/sunbeam.frag
// Screen-space fake godrays (expensive — use low-res render target)
precision highp float;

uniform sampler2D uScene;
uniform vec2 uLightPos;       // light position in screen coords [0,1]
uniform float uExposure;      // 0.8–1.2 typical
uniform float uDecay;         // 0.95–0.98 typical (attenuation per sample)
uniform float uDensity;       // 0.8–1.0 typical
uniform float uWeight;        // 0.5–0.8 typical

varying vec2 vUv;

void main(){
  vec2 deltaTextCoord = vUv - uLightPos;
  deltaTextCoord *= 1.0 / 100.0 * uDensity;
  
  vec2 coord = vUv;
  float illuminationDecay = 1.0;
  vec4 col = vec4(0.0);
  
  // Sample along ray from light source (60 iterations)
  for(int i = 0; i < 60; i++){
    coord -= deltaTextCoord;
    vec4 sample = texture2D(uScene, coord);
    sample *= illuminationDecay * uWeight;
    col += sample;
    illuminationDecay *= uDecay;
  }
  
  col *= uExposure;
  
  // Composite with original scene
  vec4 orig = texture2D(uScene, vUv);
  gl_FragColor = vec4(orig.rgb + col.rgb, 1.0);
}
