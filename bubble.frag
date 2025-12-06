// shaders/bubble.frag
// Bubble particle with rim highlight and shine
precision mediump float;

varying float vSeed;
uniform vec3 uColor;
uniform float uTime;

void main(){
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv);
  
  if(d > 0.5) discard;
  
  // Rim highlight (outer edge)
  float rim = smoothstep(0.5, 0.35, d);
  
  // Inner fill
  float inner = smoothstep(0.2, 0.0, d);
  
  // Shine spot (top of bubble)
  float shine = pow(max(0.0, 1.0 - d * 2.0), 3.0);
  
  vec3 col = mix(uColor, vec3(1.0, 1.0, 1.0), 0.4 * shine);
  float alpha = rim * 0.9 + inner * 0.6;
  
  gl_FragColor = vec4(col, alpha);
}
