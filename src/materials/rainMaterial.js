import * as THREE from 'three'

// Rain streaks, fully GPU-animated: instance matrices are never touched
// after boot. Each instance falls from aSeed, wraps inside the volume,
// and rehashes its XZ on every wrap so respawns land somewhere new.
// Streaks align to apparent motion (fall + wind + city scroll) and
// billboard cylindrically around that axis. NormalBlending at low
// alpha: additive across thousands of quads would feed the bloom.
export function createRainMaterial(cfg, shared) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: shared.uTime,
      uCamPos: { value: new THREE.Vector3() },
      uScrollSpeed: { value: cfg.speed },
      uFall: { value: cfg.rain.fall },
      uWind: { value: cfg.rain.wind },
      uVolume: { value: new THREE.Vector3(...cfg.rain.volume) },
      uLen: { value: cfg.rain.length },
      uWidth: { value: cfg.rain.width },
      uAlpha: { value: cfg.rain.alpha },
      uFogDensity: { value: cfg.fog.density }
    },
    vertexShader: `
attribute vec4 aSeed;
uniform float uTime;
uniform vec3 uCamPos;
uniform float uScrollSpeed;
uniform float uFall;
uniform float uWind;
uniform vec3 uVolume;
uniform float uLen;
uniform float uWidth;
varying float vAlong;
varying float vFade;
varying vec3 vTint;
varying float vWorldDist;

float rhash(float n) {
  return fract(sin(n) * 43758.5453);
}

void main() {
  float fallSpeed = uFall * (0.8 + 0.4 * aSeed.w);
  float yRaw = aSeed.y * uVolume.y - uTime * fallSpeed;
  float wrapCount = floor(yRaw / uVolume.y);
  float y = yRaw - wrapCount * uVolume.y;

  float hx = rhash(wrapCount * 12.9898 + aSeed.x * 78.233);
  float hz = rhash(hx * 137.0 + aSeed.z * 91.7);

  vec3 world = vec3(
    uCamPos.x + (hx - 0.5) * uVolume.x,
    uCamPos.y + y - uVolume.y * 0.5,
    uCamPos.z - 25.0 + (hz - 0.5) * uVolume.z
  );

  vec3 dir = normalize(vec3(uWind, -uFall, uScrollSpeed));
  vec3 toCam = normalize(uCamPos - world);
  vec3 side = normalize(cross(dir, toCam));
  float len = uLen * (0.7 + 0.6 * aSeed.w);
  vec3 p = world + dir * (position.y * len) + side * (position.x * uWidth);

  vAlong = position.y + 0.5;
  float dist = length(world - uCamPos);
  vFade = smoothstep(2.0, 7.0, dist);
  vTint = mix(vec3(0.78, 0.55, 0.78), vec3(0.55, 0.78, 0.88), smoothstep(-25.0, 25.0, world.x));

  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vWorldDist = dist;
}`,
    fragmentShader: `
uniform float uAlpha;
uniform float uFogDensity;
varying float vAlong;
varying float vFade;
varying vec3 vTint;
varying float vWorldDist;

void main() {
  float grad = sin(vAlong * 3.14159);
  float fogFade = exp(-uFogDensity * uFogDensity * vWorldDist * vWorldDist * 4.0);
  float a = uAlpha * grad * vFade * fogFade;
  gl_FragColor = vec4(vTint * 0.6, a);
}`
  })
}
