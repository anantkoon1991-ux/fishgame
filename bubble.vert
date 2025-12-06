// shaders/bubble.vert
// GPU particle shader for bubble field — simple upward bob + sway
precision highp float;

attribute vec3 position;
attribute float size;
attribute float seed;

uniform mat4 projectionMatrix;
uniform mat4 modelViewMatrix;
uniform float uTime;

varying float vSeed;

void main(){
  // Simple upward bob + sway animation
  vec3 pos = position;
  float t = uTime + seed * 10.0;
  
  // Wrapped vertical rise (cycles through 2 units)
  pos.y += mod(t * 0.25 + seed * 2.1, 2.0);
  
  // Horizontal sway
  pos.x += sin(t * 1.3 + seed * 4.0) * 0.02;
  pos.z += cos(t * 1.1 + seed * 2.0) * 0.02;
  
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPos;
  
  // Size attenuation by depth
  float dist = -mvPos.z;
  gl_PointSize = size * (300.0 / max(60.0, dist));
  
  vSeed = seed;
}
