// shaders/ripple.frag
// Ripple postprocess effect — wave rings + light distortion
precision highp float;

uniform float uTime;
uniform vec2 uCenter;         // ripple center in [0,1] screen coords
uniform float uRadius;        // ripple radius
uniform float uStrength;      // distortion strength
uniform sampler2D uScene;     // scene render target

varying vec2 vUv;

void main(){
  vec2 uv = vUv;
  float dist = distance(uv, uCenter);
  
  // Ring wave: expands outward, oscillates
  float ring = smoothstep(uRadius, uRadius - 0.02, dist) * sin((dist - (uTime * 0.6)) * 60.0);
  
  // Distortion displacement
  float disp = ring * uStrength * exp(-dist * 6.0);
  vec2 offset = vec2(disp * 0.002, disp * 0.002);
  
  vec4 scene = texture2D(uScene, uv + offset);
  
  // Add faint white rim
  float rim = smoothstep(uRadius + 0.005, uRadius - 0.005, dist);
  vec3 col = mix(scene.rgb, vec3(1.0, 1.0, 1.0), rim * 0.07);
  
  gl_FragColor = vec4(col, scene.a);
}
