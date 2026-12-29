import * as THREE from 'three'
import { Stage } from './stage.js'

// The dome light (second shadow light) lights surfaces but leaves no highlight: steel and glaze keep
// the reflections of the studio.
const chunk = THREE.ShaderChunk
chunk.lights_physical_pars_fragment = 'float glint = 1.0;\n' + chunk.lights_physical_pars_fragment
  .replace('reflectedLight.directSpecular += irradiance', 'reflectedLight.directSpecular += glint * irradiance')
  .replace('clearcoatSpecularDirect += ccIrradiance', 'clearcoatSpecularDirect += glint * ccIrradiance')
chunk.lights_fragment_begin = chunk.lights_fragment_begin.replace(
  /(getDirectionalLightInfo\([^;]*;)/, '$1\n#ifdef STANDARD\n glint = NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX == 1 ? 0.0 : 1.0;\n#endif',
)

const QUALITY = { shadow: 4096, rice: [2600, 3000], veg: 170 }

const quadVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const quad = (frag, uniforms, extra) =>
  new THREE.ShaderMaterial({
    vertexShader: quadVert, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra,
  })

/** Low-discrepancy sequence for the still-frame samples. */
const radical = (i, b) => {
  let f = 1
  let r = 0
  for (; i > 0; i = Math.floor(i / b)) {
    f /= b
    r += f * (i % b)
  }
  return r
}

/** Renders single frames of the film, each the average of many jittered samples. Offline only: see tools/film.js. */
export class Engine {
  constructor(canvas) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }))
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.toneMappingExposure = 1.08
    this.stage = new Stage(r, QUALITY)
    this.quadScene = new THREE.Scene()
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
    this.quadMesh.frustumCulled = false
    this.quadScene.add(this.quadMesh)

    const optics = `uniform sampler2D td; uniform float focus, nearZ, farZ, blurFrom;
       float coc(vec2 uv){
         float z = texture2D(td, uv).r * 2.0 - 1.0;
         z = 2.0 * nearZ * farZ / (farZ + nearZ - z * (farZ - nearZ));
         return max(smoothstep(focus * blurFrom, focus * (blurFrom + 0.19), z - focus), 0.8 * smoothstep(focus * 0.3, focus * 0.62, focus - z));
       }\n`
    this.optics = { td: { value: null }, focus: { value: 10 }, nearZ: { value: 0.5 }, farZ: { value: 80 }, blurFrom: { value: 0.27 } }
    // Colour is weighted by its own defocus, so sharp steel never bleeds a halo.
    this.mCoc = quad(
      optics + 'uniform sampler2D t; void main(){ float k = coc(vUv); gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(7.0)) * k, k); }',
      { t: { value: null }, ...this.optics },
    )
    this.mBlur = quad(
      `uniform sampler2D t; uniform vec2 d;
       void main(){ vec4 s = vec4(0.0); float n = 0.0;
         for (int i = -6; i <= 6; i++) { float w = exp(-float(i*i) / 13.0); s += texture2D(t, vUv + d * float(i)) * w; n += w; }
         gl_FragColor = s / n; }`,
      { t: { value: null }, d: { value: new THREE.Vector2() } },
    )
    // Depth of field per sample, blended into the running average with weight w.
    this.mDof = quad(
      optics + `uniform sampler2D t, tb; uniform float w;
       void main(){
         vec3 c = texture2D(t, vUv).rgb;
         vec4 b = texture2D(tb, vUv);
         c = mix(c, b.rgb / max(b.a, 1e-3), min(1.0, coc(vUv) * 1.4));
         gl_FragColor = vec4(min(c, vec3(24.0)), w);
       }`,
      { t: { value: null }, tb: { value: null }, w: { value: 1 }, ...this.optics },
      { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor },
    )
    this.mOut = quad(
      `uniform sampler2D t; uniform float aspect;
       void main(){
         vec3 c = texture2D(t, vUv).rgb;
         vec2 q = (vUv - 0.5) * vec2(min(aspect, 1.35), 1.0);
         c *= mix(1.0, 0.42, smoothstep(0.32, 0.95, length(q))); // vignette
         gl_FragColor = vec4(c, 1.0);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`,
      { t: { value: null }, aspect: { value: 1 } },
      { toneMapped: true },
    )
  }

  build() {
    for (const _ of this.stage.build()); // eslint-disable-line no-empty
    this.stage.intro = 1
  }

  size(w, h) {
    this.W = w
    this.Hh = h
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(w, h, false)
    this.stage.camera.aspect = w / h
    this.stage.setLayout(w / h <= 0.85 ? 'mobile' : 'desktop')
    this.optics.blurFrom.value = w / h <= 0.85 ? 0.41 : 0.27
    for (const k of ['rtStill', 'rtAccum', 'rtA', 'rtB']) {
      this[k]?.depthTexture?.dispose()
      this[k]?.dispose()
    }
    const flat = { type: THREE.HalfFloatType, depthBuffer: false }
    this.rtStill = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })
    this.rtStill.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType)
    this.rtAccum = new THREE.WebGLRenderTarget(w, h, flat)
    this.rtA = new THREE.WebGLRenderTarget(w >> 2, h >> 2, flat)
    this.rtB = new THREE.WebGLRenderTarget(w >> 2, h >> 2, flat)
  }

  pass(material, target) {
    this.quadMesh.material = material
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.quadScene, this.quadCam)
  }

  shoot(rt, jx, jy, lx, lz) {
    const { stage, renderer } = this
    const c = stage.cam
    stage.camera.setViewOffset(this.W, this.Hh, -c[6] * this.W + jx, c[7] * this.Hh + jy, this.W, this.Hh)
    stage.key.position.copy(stage.keyPos).add(stage.key.target.position)
    stage.key.position.x += lx
    stage.key.position.z += lz
    renderer.setRenderTarget(rt)
    renderer.render(stage.scene, stage.camera)
  }

  /** Adds one rendered sample to the running average. */
  blend(rt, weight, out) {
    const { rtA, rtB, mBlur, mDof } = this
    this.optics.td.value = rt.depthTexture
    this.optics.focus.value = this.stage.focus
    this.mCoc.uniforms.t.value = rt.texture
    this.pass(this.mCoc, rtA)
    for (const k of [1, 1.7]) {
      mBlur.uniforms.t.value = rtA.texture
      mBlur.uniforms.d.value.set(k / rtA.width, 0)
      this.pass(mBlur, rtB)
      mBlur.uniforms.t.value = rtB.texture
      mBlur.uniforms.d.value.set(0, k / rtA.height)
      this.pass(mBlur, rtA)
    }
    mDof.uniforms.t.value = rt.texture
    mDof.uniforms.tb.value = rtA.texture
    mDof.uniforms.w.value = weight
    this.renderer.autoClear = false
    this.pass(mDof, out)
    this.renderer.autoClear = true
  }

  present(from) {
    this.mOut.uniforms.t.value = from.texture
    this.mOut.uniforms.aspect.value = this.W / this.Hh
    this.pass(this.mOut, null)
  }

  refine() {
    const i = ++this.sample
    const a = radical(i, 5) * Math.PI * 2
    const d = Math.sqrt(radical(i, 7)) * 0.5
    // One more direction of soft light from the room, with its own shadow: over all samples this is ambient occlusion.
    const t = radical(i, 13) * Math.PI * 2, s = Math.sqrt(radical(i, 11)) * 0.97
    this.stage.dome.position.set(Math.cos(t) * s, Math.sqrt(1 - s * s), Math.sin(t) * s).multiplyScalar(14).add(this.stage.key.target.position)
    this.shoot(this.rtStill, radical(i, 2) - 0.5, radical(i, 3) - 0.5, Math.cos(a) * d, Math.sin(a) * d)
    this.blend(this.rtStill, 1 / i, this.rtAccum)
  }

  still(p, samples = 40) {
    this.sample = 0
    this.stage.update(p)
    for (let i = 0; i < samples; i++) this.refine()
    this.present(this.rtAccum)
    return this.renderer.domElement
  }

  /** Where a point of the scene lands in the frame, 0-1 from the top left. */
  project(v) {
    this.stage.camera.updateMatrixWorld()
    v.project(this.stage.camera)
    return [v.x * 0.5 + 0.5, 0.5 - v.y * 0.5]
  }
}
