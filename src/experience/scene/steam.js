import * as THREE from 'three'

/**
 * Hot-food vapour: thin curling sheets from domain-warped ridged noise, not
 * puffs of smoke. Its clock is the scroll position, so it rises while you
 * scroll, sinks when you scroll back, and holds still when you stop.
 */
const vert = /* glsl */ `
  uniform vec2 uSize;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 c = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 toCam = cameraPosition - c.xyz;
    vec3 right = normalize(vec3(toCam.z, 0.0, -toCam.x));
    vec3 p = c.xyz + right * position.x * uSize.x + vec3(0.0, 1.0, 0.0) * position.y * uSize.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`

const frag = /* glsl */ `
  uniform float uTime, uSeed, uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
    return s / 0.9375;
  }
  void main() {
    float x = vUv.x * 2.0 - 1.0, y = clamp(vUv.y, 0.0, 1.0);
    float t = uTime + uSeed * 9.0;
    float sway = (n2(vec2(y * 1.6 - t * 0.55, uSeed * 31.0)) - 0.5) * 1.7 * smoothstep(0.0, 0.8, y);
    float sx = (x - sway) / mix(0.62, 1.15, y);
    vec2 q = vec2(sx * 1.15, y * 1.5 - t * 0.6) + uSeed * 17.0;
    vec2 w = vec2(fbm(q + 3.1), fbm(q * 1.1 + 8.7)) - 0.5;
    float f = fbm(q * vec2(1.2, 0.95) + w * 1.9);
    float ridge = pow(max(0.0, 1.0 - abs(2.0 * f - 1.0)), 3.6);
    float soft = smoothstep(0.35, 0.8, f);
    float env = exp(-sx * sx * 3.4) * smoothstep(1.0, 0.55, abs(x));
    env *= smoothstep(0.02, 0.34, y) * pow(1.0 - y, 1.15);
    float a = (ridge * 0.6 * smoothstep(0.05, 0.5, y) + soft * 0.55) * env * uOpacity;
    gl_FragColor = vec4(uColor, a);
  }`

const plane = new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0)

export class Steam {
  constructor(w, h, seed, color = 0xfff4e4) {
    this.u = {
      uTime: { value: 0 }, uSeed: { value: seed }, uOpacity: { value: 0 },
      uSize: { value: new THREE.Vector2(w, h) }, uColor: { value: new THREE.Color(color) },
    }
    this.mesh = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 10
  }

  set(t, opacity) {
    this.u.uTime.value = t
    this.u.uOpacity.value = opacity
    this.mesh.visible = opacity > 0.003
  }
}
