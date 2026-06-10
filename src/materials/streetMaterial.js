import * as THREE from 'three'

// Wet asphalt. The plane is semi-transparent so the flipped mirror city
// below it shows through where puddles sit. Reflectivity = puddle mask
// times fresnel times shimmer. depthWrite stays ON despite transparency:
// the plane seals everything below y=0 so later transparents (rain)
// depth-test correctly against the street.
//
// Puddle noise is periodic with world period 300 so the scroll input
// can wrap without a seam.
export function createStreetMaterial(cfg, shared) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: shared.uTime,
      uPuddleScroll: shared.uPuddleScroll,
      uBase: { value: new THREE.Color(cfg.palette.ground) },
      uFogColor: { value: new THREE.Color(cfg.palette.fog) },
      uFogDensity: { value: cfg.fog.density }
    },
    vertexShader: `
varying vec3 vWorld;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
    fragmentShader: `
uniform float uTime;
uniform float uPuddleScroll;
uniform vec3 uBase;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec3 vWorld;

float phash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float pnoise(vec2 p, float period) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 i00 = mod(i, period);
  vec2 i10 = mod(i + vec2(1.0, 0.0), period);
  vec2 i01 = mod(i + vec2(0.0, 1.0), period);
  vec2 i11 = mod(i + vec2(1.0, 1.0), period);
  return mix(
    mix(phash(i00), phash(i10), f.x),
    mix(phash(i01), phash(i11), f.x),
    f.y
  );
}

void main() {
  vec2 wp = vec2(vWorld.x, vWorld.z + uPuddleScroll);
  vec2 p = wp / 30.0;
  float fbm = pnoise(p, 10.0) * 0.5
            + pnoise(p * 2.0, 20.0) * 0.3
            + pnoise(p * 4.0, 40.0) * 0.2;
  float puddle = smoothstep(0.52, 0.72, fbm);

  vec3 viewDir = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(viewDir.y, 0.0), 3.0);

  float shimmer = 0.9 + 0.1 * pnoise(wp * 1.3 + vec2(0.0, uTime * 2.4), 390.0);

  float reflectivity = (0.3 + 0.7 * puddle) * mix(0.45, 1.0, fres) * shimmer;
  float alpha = 1.0 - clamp(reflectivity, 0.0, 0.92);

  // Distance per fragment: the plane has 4 vertices, so a per-vertex
  // distance would interpolate from far corners and saturate the fog.
  float dist = length(cameraPosition - vWorld);
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  vec3 color = mix(uBase, uFogColor, fogFactor);
  alpha = mix(alpha, 1.0, fogFactor);

  gl_FragColor = vec4(color, alpha);
}`
  })
  return material
}
