/**
 * HTIT terminal — procedural Three.js scene for the home hero.
 * Scale: 1 unit = 10 m. Quay edge on z = 0, sea is z < 0, terminal land z > 0, ground top at y = 0.5.
 * Plan as the layout drawing reads (land at the top, sea at the bottom — the view from the sea), left → right = +x → -x:
 *   barge berth 150 m -> along the end face x = 42, z ∈ [2, 26]  (Xà Lan, beside berth 4)
 *   berth 4           -> x ∈ [0, 37.5]    (MSC KALINA, the only vessel alongside)
 *   berth 3           -> x ∈ [-37.5, 0]   (a small ZIM feeder worked by the other two cranes)
 *   land-side row     -> technical house, workers' house (L), office, Smart Gate 1 (x = 0, 12 lanes: 4 out + 8 in), Smart Gate 2 (x = -30, 6 lanes, at the far west corner of the land side)
 *   47 ha             -> yard + apron behind the quay; blocks A1–A14 (berth 3 side) and B1–B14 (berth 4 side)
 *   6 STS cranes, 24 E-RTG, 50 terminal trucks — the real equipment list.
 * The neighbouring terminal (berths 1 & 2) sits beyond berth 3, west of x = -42, for context, drawn with less detail.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export type Pose = { pos: THREE.Vector3; target: THREE.Vector3 };
export type SceneLabels = Record<'quay' | 'dwt' | 'yard' | 'barge' | 'gate', string>;

const C = {
  night: '#04173a',
  sand: '#e7cf7f',
  crane: '#f7941e',
  hull: '#2b3546',
  hullRed: '#8e2b22',
  asphalt: '#30363f',
  apron: '#5d636b',
  land: '#2a3430',
  steel: '#8a9099',
  dark: '#23272e',
  glass: '#1a2433',
  white: '#e8ebef',
};
const VESSEL = {
  name: 'MSC KALINA',
  type: 'CONTAINER CARRIER',
  hull: '#202b3a',
  hullHighlight: '#354253',
  waterline: '#a82e28',
  boot: '#d8dde2',
  deck: '#3c4652',
  funnel: '#e7ebef',
  funnelBand: '#d9b44a',
  glass: '#34485d',
};
/** ZIM feeder at berth 3, worked by STS-01/02: same build as MSC KALINA at a smaller scale. */
/** Main Smart Gate: 12 lanes, 4 OUT (left) + 8 IN (right), in the same 19.2-unit span as Smart Gate 2's 6. */
const MAIN_GATE = { lanes: 12, out: 4, pitch: 19.2 / 12 };
/** Centre x of lane i of the main gate (0 = leftmost OUT lane). */
const mainLaneX = (i: number) => -9.6 + (i + 0.5) * MAIN_GATE.pitch;
const GATE2_LANES = 6;
/** Centre of Smart Gate 2 (behind berth 3); the main Smart Gate sits at x = 0. */
const GATE2_X = -30; // its plaza runs right up to the terminal's west edge (x = -42)
const FEEDER = { name: 'ZIM SAN DIEGO', scale: 0.55, x: -27 };
const CONTAINER_COLORS = ['#b8432c', '#c96b2c', '#2f6e9e', '#d9a43a', '#e5e2da', '#3e7f6a', '#7a2f2a', '#5b6f8c', '#9c9a92', '#1f4f7a'];
const SUN_DIR = new THREE.Vector3(-80, 45, -60).normalize();
/** The painted sky; the water samples the same gradient along its reflected rays. */
// a clear late-morning sky: deep blue overhead, bright blue lower down, a pale warm band on the horizon
const SKY = { top: '#2a68c6', mid: '#6ea8ec', horizon: '#eee6d2', haze: '#cddff2', sun: new THREE.Vector3(-0.8, 0.12, -0.6).normalize() };
const GROUND = 0.5;

const rand = mulberry32(20250405); // first vessel call is the main MSC KALINA
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Stack = { x: number; z: number; y0: number; tiers: number; twenty?: boolean; color?: string };
type Block = { x0: number; x1: number; z0: number; z1: number; reefer?: boolean; name?: string };
type VesselOptions = {
  name?: string;
  scale?: number;
};

export function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

/** Collects box/beam/cylinder parts per material slot and merges them into one grouped geometry. */
class Parts {
  private lists = new Map<number, THREE.BufferGeometry[]>();
  add(mi: number, g: THREE.BufferGeometry) {
    if (!this.lists.has(mi)) this.lists.set(mi, []);
    this.lists.get(mi)!.push(g);
    return g;
  }
  box(mi: number, w: number, h: number, d: number, x: number, y: number, z: number) {
    return this.add(mi, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  }
  /** A square member running from a to b (braces, stays, chords). */
  beam(mi: number, a: THREE.Vector3, b: THREE.Vector3, w: number, h = w) {
    const dir = b.clone().sub(a);
    const g = new THREE.BoxGeometry(w, h, dir.length());
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    return this.add(mi, g.translate(m.x, m.y, m.z));
  }
  cyl(mi: number, r: number, h: number, x: number, y: number, z: number, axis: 'x' | 'y' | 'z' = 'y', seg = 10, rTop = r) {
    const g = new THREE.CylinderGeometry(rTop, r, h, seg);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    return this.add(mi, g.translate(x, y, z));
  }
  geometry() {
    const keys = [...this.lists.keys()].sort((a, b) => a - b);
    const all = mergeGeometries(
      keys.map((k) => mergeGeometries(this.lists.get(k)!)!),
      true,
    )!;
    all.groups.forEach((g, i) => (g.materialIndex = keys[i]));
    return all;
  }
  mesh(materials: THREE.Material[], shadows = true) {
    const m = new THREE.Mesh(this.geometry(), materials);
    m.castShadow = m.receiveShadow = shadows;
    return m;
  }
}

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });

export class PortScene {
  renderer: THREE.WebGLRenderer;
  labelRenderer: CSS2DRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  timer = new THREE.Timer();
  poses: Pose[];
  private posCurve: THREE.CatmullRomCurve3;
  private tgtCurve: THREE.CatmullRomCurve3;
  private waterMat!: THREE.ShaderMaterial;
  private containerMat!: THREE.MeshStandardMaterial;
  private containerMats!: THREE.MeshStandardMaterial[];
  private trolleys: { group: THREE.Group; phase: number; spreader: THREE.Object3D; box: THREE.Object3D; cables: THREE.Object3D; seaZ: number; seaDrop: number }[] = [];
  private trucks!: THREE.InstancedMesh;
  private truckBoxes!: THREE.InstancedMesh;
  private truckLaden: boolean[] = [];
  private truckPaths: { curve: THREE.CatmullRomCurve3; speed: number }[] = [];
  private rtgs!: THREE.InstancedMesh;
  private rtgData: { x0: number; z: number; range: number; phase: number }[] = [];
  private tugs: { obj: THREE.Group; x0: number; sway: number; phase: number }[] = [];
  private buoys: { obj: THREE.Object3D; phase: number }[] = [];
  private markers: { mesh: THREE.Mesh[]; label: CSS2DObject; key: keyof SceneLabels; center: number }[] = [];
  private running = false;
  private lite: boolean;
  private still: boolean;
  private labels: SceneLabels;
  /** scroll progress the camera is easing toward; `progress` is where it is now */
  private target = 0;
  progress = 0;
  intro = 1;
  /** adaptive resolution: frame-time average and the pixel-ratio bounds it moves between */
  private frameAvg = 16;
  private sinceAdapt = 0;
  private pr: number;
  private prMax: number;
  private prMin: number;
  /** Highest ratio we may climb back to: lowered for good once a step down was needed. */
  private prCap: number;
  private introFrom: Pose;
  private tmpM = new THREE.Matrix4();
  private tmpQ = new THREE.Quaternion();
  private tmpV = new THREE.Vector3();
  private tmpS = new THREE.Vector3(1, 1, 1);
  private zero = new THREE.Matrix4().makeScale(0, 0, 0);

  constructor(
    private host: HTMLElement,
    private canvas: HTMLCanvasElement,
    labels: SceneLabels,
    opts: { lite?: boolean; still?: boolean } = {},
  ) {
    this.lite = !!opts.lite;
    this.still = !!opts.still;
    this.labels = labels;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    // phones render at up to 2x and never downscale: the visible softness came from a 1.25x buffer
    this.prMax = Math.min(window.devicePixelRatio, this.lite ? 2 : 1.75);
    // never below the screen's own resolution: under 1.0 the canvas is upscaled and reads as blur
    this.prMin = this.lite ? this.prMax : Math.min(this.prMax, 1);
    this.pr = this.lite ? this.prMax : Math.min(this.prMax, 1.5);
    this.prCap = this.prMax;
    this.renderer.setPixelRatio(this.pr);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (!this.lite) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      // the terminal itself does not move: draw the shadow map once, not every frame
      this.renderer.shadowMap.autoUpdate = false;
    }

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.domElement.className = 'hero__labels';
    this.labelRenderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(this.labelRenderer.domElement);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.3, 1200);

    // Camera stations, always moving inland as the visitor scrolls on: sea approach → quay → barge berth
    // (still at the water's edge) → yard → gate.
    this.poses = [
      { pos: new THREE.Vector3(-55, 12, -60), target: new THREE.Vector3(30, 1, 12) },
      { pos: new THREE.Vector3(-24, 6.5, -17), target: new THREE.Vector3(20, 4, 0) },
      // held out over the water and a little high, so the run along berth 4 clears the STS booms and the
      // ship's deck stacks by ~4.7 units (checked by sampling the curve)
      { pos: new THREE.Vector3(64, 12, -18), target: new THREE.Vector3(45, 1.5, 15) },
      { pos: new THREE.Vector3(14, 40, 4), target: new THREE.Vector3(2, 0, 30) },
      { pos: new THREE.Vector3(16, 7.5, 86), target: new THREE.Vector3(0, 2.5, 60) },
    ];
    this.introFrom = { pos: new THREE.Vector3(-120, 30, -130), target: new THREE.Vector3(-10, 4, 10) };
    this.posCurve = new THREE.CatmullRomCurve3(this.poses.map((p) => p.pos), false, 'centripetal');
    this.tgtCurve = new THREE.CatmullRomCurve3(this.poses.map((p) => p.target), false, 'centripetal');

  }

  /**
   * Builds the world in slices, yielding to the main thread between them so the page stays
   * responsive, then compiles every shader in parallel before the first visible frame.
   */
  async init() {
    for (const step of this.buildSteps()) {
      step();
      await yieldToMain();
    }
    this.resize(false);
    this.applyCamera(this.target);
    // no frame may be drawn before this resolves, or the first draw compiles every shader synchronously
    await this.renderer.compileAsync(this.scene, this.camera);
    this.renderer.shadowMap.needsUpdate = true;
    this.render();
  }

  /* ------------------------------------------------------------------ world */
  private buildSteps(): (() => void)[] {
    const s = this.scene;
    return [
      () => this.buildBase(),
      () => {
        s.add(this.water());
        s.add(this.terminalGround());
        s.add(this.neighbourGround());
      },
      () => {
        s.add(this.hinterland());
        s.add(this.bridge());
        s.add(this.hills());
        s.add(this.clouds());
        s.add(this.distantShips());
        s.add(this.channelBuoys());
      },
      () => {
        s.add(this.containerField());
        s.add(this.reeferRacks());
        s.add(this.quayFurniture());
      },
      () => {
        // the one large vessel in the scene: MSC KALINA alongside berth 4, bow toward the barge berth
        const ship = this.vessel({ name: VESSEL.name });
        ship.position.set(19, 0, -2.65);
        s.add(ship);
        // small feeder under the two cranes on berth 3; the hull scales about its centre, so keep
        // its quay-side hull face at z = -0.1 like the big ship
        const feeder = this.vessel({ name: FEEDER.name, scale: FEEDER.scale });
        feeder.position.set(FEEDER.x, 0, -0.1 - 2.55 * FEEDER.scale);
        s.add(feeder);
        s.add(this.mooringLines());
        s.add(this.barge());
        s.add(this.bargeCranes());
      },
      () => {
        this.buildCranes();
        this.buildRTGs();
        this.buildTrucks();
      },
      () => {
        s.add(this.gate('HTIT SMART GATE', MAIN_GATE.lanes, MAIN_GATE.out));
        // Smart Gate 2 out at the far west corner of the land side: the same build as the main gate, with 6 lanes
        const gate2 = this.gate('HTIT SMART GATE 2', GATE2_LANES);
        gate2.position.x = GATE2_X;
        s.add(gate2);
        s.add(this.buildings());
        s.add(this.trees());
        s.add(this.lights());
        this.buildTugs();
        this.buildMarkers(this.labels);
      },
    ];
  }

  private buildBase() {
    const s = this.scene;
    const fogColor = new THREE.Color(SKY.haze);
    s.fog = new THREE.FogExp2(fogColor, 0.0042);
    s.background = fogColor;

    const skyMesh = this.sky();
    s.add(skyMesh);
    // Bake a sky-to-sea reflection cubemap once so steel, glass and hulls pick up real Fresnel light.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), skyMesh.material));
    s.environment = pmrem.fromScene(envScene, 0.04).texture;
    s.environmentIntensity = this.lite ? 0.55 : 0.85;
    pmrem.dispose();
    s.add(new THREE.HemisphereLight('#dbe8fb', '#5a616b', 1.7));
    const sun = new THREE.DirectionalLight('#ffe2b4', 3.1);
    const focus = v3(-25, 0, 30);
    sun.position.copy(focus).addScaledVector(SUN_DIR, 220);
    sun.target.position.copy(focus);
    if (!this.lite) {
      sun.castShadow = true;
      const size = Math.min(4096, this.renderer.capabilities.maxTextureSize);
      sun.shadow.mapSize.set(size, size);
      const cam = sun.shadow.camera;
      cam.left = -115;
      cam.right = 115;
      cam.top = 85;
      cam.bottom = -85;
      cam.near = 60;
      cam.far = 420;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.025;
    }
    s.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#b5cbf0', 1.05);
    fill.position.set(60, 30, 80);
    s.add(fill);

    this.buildContainerMaterials();
  }

  private buildTugs() {
    const s = this.scene;
    const tug = this.tugboat();
    tug.position.set(-8, 0, -9);
    tug.rotation.y = 0.35;
    s.add(tug);
    this.tugs.push({ obj: tug, x0: -8, sway: 6, phase: 0 });
    const tug2 = this.tugboat();
    tug2.position.set(39, 0, -8.2);
    tug2.rotation.y = 2.9;
    s.add(tug2);
    this.tugs.push({ obj: tug2, x0: 39, sway: 1.2, phase: 2 });
  }

  private sky() {
    const geo = new THREE.SphereGeometry(900, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color(SKY.top) },
        mid: { value: new THREE.Color(SKY.mid) },
        horizon: { value: new THREE.Color(SKY.horizon) },
        haze: { value: new THREE.Color(SKY.haze) },
        sunDir: { value: SKY.sun.clone() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 haze; uniform vec3 sunDir;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
          col = mix(col, top, smoothstep(0.18, 0.75, h));
          // warm glow toward the low sun (west / sea side) and the disc itself
          float d = max(dot(sunDir, vDir), 0.0);
          col += vec3(1.0, 0.78, 0.5) * pow(d, 12.0) * 0.35;
          col += vec3(1.0, 0.85, 0.62) * pow(d, 180.0) * 0.6;
          col += vec3(1.0, 0.93, 0.8) * smoothstep(0.9993, 0.9997, d) * 1.4;
          col = mix(haze, col, smoothstep(-0.02, 0.06, h));
          // dark sea floor below horizon improves PMREM metallic underside reflections
          col = mix(col, vec3(0.08, 0.16, 0.24), smoothstep(-0.03, -0.35, h));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return new THREE.Mesh(geo, mat);
  }

  /**
   * Harbour water. Scene units are 10 m, so g = 0.98 units/s².
   * - Geometry carries only the long swell (the mesh is ~12 units per cell).
   * - The surface detail is a 12-wave directional spectrum evaluated per pixel with analytic slopes:
   *   wavelengths 60 m → 2 m spread around the wind, deep-water dispersion ω = √(gk), amplitudes
   *   modulated by slow gust patches. Waves shorter than two pixels fade out, so the far water
   *   calms into a mirror instead of shimmering, and its sun path widens with distance.
   * - Shading: Schlick Fresnel for water (F0 = 0.02) over the analytic sky, a sun-lit body colour
   *   with light scattered through wave crests, dark hull reflections beside the berthed ships,
   *   and noise-broken foam along the quay wall, the barge berth and the hulls.
   */
  private water() {
    const seg = this.lite ? 90 : 150;
    const geo = new THREE.PlaneGeometry(1800, 1800, seg, seg);
    geo.rotateX(-Math.PI / 2);
    this.waterMat = new THREE.ShaderMaterial({
      fog: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color('#0d3f58') },
          uBody: { value: new THREE.Color('#2b7590') },
          uScatter: { value: new THREE.Color('#3fa6a6') },
          uSkyTop: { value: new THREE.Color(SKY.top) },
          uSkyMid: { value: new THREE.Color(SKY.mid) },
          uHorizon: { value: new THREE.Color(SKY.horizon) },
          uHaze: { value: new THREE.Color(SKY.haze) },
          uSkySun: { value: SKY.sun.clone() },
          uSun: { value: new THREE.Color('#ffd49a') },
          uSunDir: { value: SUN_DIR.clone() },
          uDetail: { value: this.lite ? 8 : 12 },
        },
      ]),
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWorld;
        #include <fog_pars_vertex>
        // long swell only: 300–550 m crests rolling in from the open sea (−z)
        float swell(vec2 p) {
          float h = 0.0;
          vec2 d1 = normalize(vec2(0.35, 1.0)), d2 = normalize(vec2(-0.5, 1.0)), d3 = normalize(vec2(0.9, 0.6));
          h += sin(dot(d1, p) * 0.115 - uTime * 0.34) * 0.09;
          h += sin(dot(d2, p) * 0.155 - uTime * 0.39 + 1.7) * 0.06;
          h += sin(dot(d3, p) * 0.21 - uTime * 0.45 + 4.1) * 0.035;
          return h;
        }
        void main() {
          vec3 p = position;
          float d = clamp(-p.z / 6.0, 0.0, 1.0);   // calm right at the quay wall
          p.y += swell(p.xz) * d;
          vec4 world = modelMatrix * vec4(p, 1.0);
          vWorld = world.xyz;
          vec4 mvPosition = viewMatrix * world;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform float uDetail;
        uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uScatter;
        uniform vec3 uSkyTop; uniform vec3 uSkyMid; uniform vec3 uHorizon; uniform vec3 uHaze; uniform vec3 uSkySun;
        uniform vec3 uSun; uniform vec3 uSunDir;
        varying vec3 vWorld;
        #include <fog_pars_fragment>

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
        }
        float fbm(vec2 p) {
          return vnoise(p) * 0.55 + vnoise(p * 2.03 + 7.1) * 0.3 + vnoise(p * 4.1 + 2.3) * 0.15;
        }

        // the sky shader, sampled along the reflected ray
        vec3 sky(vec3 d) {
          float h = max(d.y, 0.0);
          vec3 col = mix(uHorizon, uSkyMid, smoothstep(0.0, 0.22, h));
          col = mix(col, uSkyTop, smoothstep(0.18, 0.75, h));
          float s = max(dot(uSkySun, d), 0.0);
          col += vec3(1.0, 0.78, 0.5) * pow(s, 12.0) * 0.35;
          return mix(uHaze, col, smoothstep(-0.02, 0.06, d.y));
        }

        // surface slope dh/dx, dh/dz of the wave spectrum; 'crest' is the signed height (−1..1-ish)
        vec2 spectrum(vec2 p, float footprint, out float crest) {
          vec2 g = vec2(0.0);
          crest = 0.0;
          float wl = 6.0, amp = 0.03, wind = 1.12;   // wind blows toward the quay (+z), a little to +x
          // slow gust patches (cat's paws): the long waves and the short chop breathe independently
          float gustL = 0.55 + 0.9 * vnoise(p * 0.011 + vec2(uTime * 0.01, -uTime * 0.006));
          float gustS = 0.35 + 1.3 * vnoise(p * 0.035 + vec2(-uTime * 0.02, uTime * 0.015) + 13.0);
          for (int i = 0; i < 12; i++) {
            if (float(i) >= uDetail) break;
            float fi = float(i);
            float ang = wind + 1.25 * sin(fi * 2.39996 + 0.7);
            vec2 dir = vec2(cos(ang), sin(ang));
            float k = 6.2831853 / wl;
            float w = sqrt(0.98 * k);
            float ph = k * dot(dir, p) - w * uTime + fi * 1.618;
            // fade waves shorter than ~3 pixels: no aliasing shimmer, and the far sea calms naturally
            float keep = clamp(wl / footprint * 0.5 - 1.0, 0.0, 1.0);
            float a = amp * keep * (i < 4 ? gustL : gustS);
            g += dir * (a * k * cos(ph));
            crest += a * sin(ph) / amp * 0.12;
            wl *= 0.73;
            amp *= 0.7;
          }
          // a little non-periodic ripple on top so no two patches repeat
          float keepN = clamp(0.8 / footprint * 0.5 - 1.0, 0.0, 1.0);
          if (keepN > 0.0) {
            vec2 q = p * 1.3 + vec2(uTime * 0.21, uTime * 0.34);
            float e = 0.08;
            float n0 = fbm(q);
            g += vec2(fbm(q + vec2(e, 0.0)) - n0, fbm(q + vec2(0.0, e)) - n0) / e * 0.022 * keepN * gustS;
          }
          return g;
        }

        void main() {
          vec2 p = vWorld.xz;
          vec3 toCam = cameraPosition - vWorld;
          float dist = length(toCam);
          vec3 v = toCam / dist;
          float footprint = max(length(fwidth(p)), 1e-3);
          float crest;
          vec2 g = spectrum(p, footprint, crest);
          float calm = mix(0.35, 1.0, clamp(-vWorld.z / 3.0, 0.0, 1.0)); // sheltered right against the wall
          vec3 n = normalize(vec3(-g.x * calm, 1.0, -g.y * calm));

          // reflection: Schlick Fresnel for water over the sky
          float cosT = clamp(dot(n, v), 0.0, 1.0);
          float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
          vec3 r = reflect(-v, n);
          r.y = abs(r.y);
          vec3 refl = sky(r) * 0.9;

          // dark reflections of the berthed hulls, rippled by the surface normal
          float rz = vWorld.z + n.z * 1.6;
          float hullK = smoothstep(-7.4, -5.4, rz) * step(rz, -5.25) * smoothstep(0.0, 1.2, vWorld.x) * smoothstep(37.8, 36.5, vWorld.x);
          float hullF = smoothstep(-4.4, -3.0, rz) * step(rz, -2.95) * smoothstep(-37.6, -36.6, vWorld.x) * smoothstep(-16.4, -17.4, vWorld.x);
          refl = mix(refl, vec3(0.035, 0.05, 0.07), max(hullK, hullF) * 0.75);

          // water body: deep when looking down, lit by the sun on the faces turned to it,
          // and glowing teal where light passes through the thin wave crests
          float lambert = max(dot(n, uSunDir), 0.0);
          vec3 body = mix(uDeep, uBody, 0.45 + 0.45 * lambert);
          float through = pow(max(dot(-v, uSunDir) * 0.5 + 0.5, 0.0), 3.0);
          body += uScatter * clamp(crest, 0.0, 1.0) * (0.25 + 0.75 * through) * 0.55;
          vec3 col = mix(body, refl, F);

          // sun: a tight glitter close by that broadens into a soft path with distance
          vec3 hv = normalize(uSunDir + v);
          float nh = max(dot(n, hv), 0.0);
          float shine = mix(1400.0, 90.0, smoothstep(0.04, 2.0, footprint));
          col += uSun * pow(nh, shine) * mix(5.0, 1.2, smoothstep(0.04, 2.0, footprint));

          // foam: broken white water along the quay wall, the barge berth and the hulls
          float band = smoothstep(-0.9, -0.02, vWorld.z) * step(-126.0, vWorld.x) * step(vWorld.x, 42.0);
          band = max(band, smoothstep(-0.9, -0.02, 42.0 - vWorld.x) * step(0.0, vWorld.z) * step(vWorld.z, 68.0));
          float shipEdge = smoothstep(0.9, 0.0, abs(vWorld.z + 5.25)) * step(0.5, vWorld.x) * step(vWorld.x, 37.5);
          shipEdge = max(shipEdge, smoothstep(0.6, 0.0, abs(vWorld.z + 2.95)) * step(-37.3, vWorld.x) * step(vWorld.x, -16.7));
          float bargeEdge = smoothstep(0.65, 0.0, abs(vWorld.x - 44.75)) * step(8.4, vWorld.z) * step(vWorld.z, 17.6);
          float mask = max(band, max(shipEdge, bargeEdge) * 0.75);
          float lace = fbm(p * vec2(1.7, 2.6) + vec2(uTime * 0.11, -uTime * 0.07) + g * 3.0);
          float foam = mask * smoothstep(0.42, 0.72, lace + mask * 0.18);
          col = mix(col, vec3(0.82, 0.87, 0.9), foam * 0.55);

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, this.waterMat);
    m.position.y = -0.05;
    return m;
  }

  /** Terminal slab with a painted top: apron, rails, berth numbers, yard blocks, lanes, gate, parking. */
  private terminalGround() {
    const g = new THREE.Group();
    const xmin = -42,
      xmax = 42,
      zmin = 0,
      zmax = 68;
    const W = xmax - xmin,
      D = zmax - zmin;
    const H = 0.7;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), std('#7a7e84', { roughness: 0.95 }));
    slab.position.set((xmin + xmax) / 2, H / 2 - 0.2, (zmin + zmax) / 2);
    slab.receiveShadow = true;
    g.add(slab);

    const cw = this.lite ? 1600 : Math.min(3072, this.renderer.capabilities.maxTextureSize);
    const ch = Math.round((cw * D) / W);
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const x = cv.getContext('2d')!;
    const draw = () => {
      const r = mulberry32(7);
      const X = (v: number) => ((v - xmin) / W) * cw;
      const Z = (v: number) => ((v - zmin) / D) * ch;
      const S = cw / W;
      x.fillStyle = C.asphalt;
      x.fillRect(0, 0, cw, ch);
      // asphalt wear: patches and tyre streaks
      for (let i = 0; i < 2600; i++) {
        x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.035)';
        x.fillRect(r() * cw, r() * ch, (0.3 + r() * 2.2) * S, (0.05 + r() * 0.25) * S);
      }
      // apron (concrete) along the quay + barge berth, with slab joints
      x.fillStyle = C.apron;
      x.fillRect(X(-37.5), Z(0), X(37.5) - X(-37.5), Z(8));
      x.fillStyle = '#566069';
      x.fillRect(X(37.5), Z(0), X(xmax) - X(37.5), Z(28));
      x.strokeStyle = 'rgba(0,0,0,0.16)';
      x.lineWidth = Math.max(1, 0.03 * S);
      for (let gx = -37.5; gx <= 37.5; gx += 1) {
        x.beginPath();
        x.moveTo(X(gx), Z(0));
        x.lineTo(X(gx), Z(8));
        x.stroke();
      }
      for (let gz = 1; gz < 8; gz += 1) {
        x.beginPath();
        x.moveTo(X(-37.5), Z(gz));
        x.lineTo(X(37.5), Z(gz));
        x.stroke();
      }
      // quay edge safety line, crane rails with their rail pits
      x.fillStyle = C.sand;
      x.fillRect(X(-37.5), Z(0.12), X(37.5) - X(-37.5), 0.2 * S);
      x.fillRect(X(37.5), Z(0.12), X(xmax) - X(37.5), 0.2 * S);
      x.fillRect(X(xmax - 0.32), Z(0), 0.2 * S, 28 * S);
      // barge-crane rails along the end face
      for (const rx of [39.48, 40.52]) {
        x.fillStyle = '#4b5158';
        x.fillRect(X(rx - 0.12), Z(1), 0.24 * S, 26 * S);
        x.fillStyle = '#b9bec4';
        x.fillRect(X(rx - 0.025), Z(1), Math.max(1.5, 0.05 * S), 26 * S);
      }
      for (const rz of [1.1, 4.1]) {
        x.fillStyle = '#4b5158';
        x.fillRect(X(-37.5), Z(rz - 0.12), X(37.5) - X(-37.5), 0.24 * S);
        x.fillStyle = '#b9bec4';
        x.fillRect(X(-37.5), Z(rz - 0.025), X(37.5) - X(-37.5), Math.max(1.5, 0.05 * S));
      }
      // truck lane under the cranes
      x.setLineDash([0.8 * S, 0.6 * S]);
      x.strokeStyle = 'rgba(255,255,255,0.55)';
      x.lineWidth = 0.06 * S;
      for (const lz of [1.9, 3.3]) {
        x.beginPath();
        x.moveTo(X(-37), Z(lz));
        x.lineTo(X(37), Z(lz));
        x.stroke();
      }
      x.setLineDash([]);
      // hatched hatch-cover laydown zone
      x.strokeStyle = 'rgba(231,207,127,0.5)';
      x.lineWidth = 0.05 * S;
      for (let hx = -14; hx < -2; hx += 0.6) {
        x.beginPath();
        x.moveTo(X(hx), Z(5.2));
        x.lineTo(X(hx + 0.8), Z(7.6));
        x.stroke();
      }
      x.strokeRect(X(-14), Z(5.2), 12.6 * S, 2.4 * S);
      // berth numbers painted on the apron, readable from the sea
      x.save();
      x.fillStyle = 'rgba(255,255,255,0.82)';
      x.font = `900 ${Math.round(5.2 * S)}px "Big Shoulders Display", Impact, sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (const [num, cx] of [
        ['4', 18.75],
        ['3', -18.75],
      ] as const) {
        x.save();
        x.translate(X(cx), Z(6.1));
        x.rotate(Math.PI);
        x.fillText(num, 0, 0);
        x.restore();
      }
      x.restore();
      // yard blocks: outlines, slot ticks and block names
      const blocks = yardBlocks();
      // small enough that the two names facing each other across the 3-unit spine never touch
      x.font = `800 ${Math.round(0.8 * S)}px "Big Shoulders Display", Impact, sans-serif`;
      x.textBaseline = 'middle';
      blocks.forEach((b) => {
        x.fillStyle = b.reefer ? '#3c434c' : '#363c45';
        x.fillRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * S, (b.z1 - b.z0) * S);
        x.strokeStyle = 'rgba(255,255,255,0.6)';
        x.lineWidth = 0.07 * S;
        x.strokeRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * S, (b.z1 - b.z0) * S);
        x.strokeStyle = 'rgba(255,255,255,0.22)';
        x.lineWidth = 0.03 * S;
        for (let bx = b.x0 + 1.3; bx < b.x1 - 0.1; bx += 1.3) {
          x.beginPath();
          x.moveTo(X(bx), Z(b.z0));
          x.lineTo(X(bx), Z(b.z1));
          x.stroke();
        }
      });
      x.fillStyle = 'rgba(255,255,255,0.75)';
      // the block name sits at both ends of its row, just outside the pad, so a driver entering
      // the row from either the spine or the outer road reads it
      blocks.forEach((b) => {
        for (const [ex, align] of [
          [b.x0 - 0.25, 'left'],
          [b.x1 + 0.25, 'right'],
        ] as const) {
          // upright when seen from the land side (the yard camera looks inland); after the half turn
          // 'left' runs towards -x and 'right' towards +x, i.e. always away from the pad
          x.save();
          x.translate(X(ex), Z((b.z0 + b.z1) / 2));
          x.rotate(Math.PI);
          x.textAlign = align;
          x.fillText(b.name ?? '', 0, 0);
          x.restore();
        }
      });
      // traffic lanes between blocks: dashed centre line + direction arrows
      x.setLineDash([1.2 * S, 0.9 * S]);
      x.strokeStyle = 'rgba(231,207,127,0.6)';
      x.lineWidth = 0.07 * S;
      for (let k = 0; k <= YARD.rows; k++) {
        x.beginPath();
        x.moveTo(X(-37), Z(laneZ(k)));
        x.lineTo(X(36.5), Z(laneZ(k)));
        x.stroke();
      }
      // central spine lane between the A and B lines, up to the main gate
      x.beginPath();
      x.moveTo(X(0), Z(laneZ(0)));
      x.lineTo(X(0), Z(laneZ(YARD.rows)));
      x.stroke();
      x.setLineDash([]);
      x.fillStyle = 'rgba(255,255,255,0.5)';
      for (let k = 0; k <= YARD.rows; k++)
        for (let ax = -32; ax < 36; ax += 9) {
          if (Math.abs(ax) < 2) continue; // keep the spine clear
          const dir = k % 2 ? 1 : -1;
          const ay = Z(laneZ(k) + dir * 0.3);
          x.beginPath();
          x.moveTo(X(ax + dir * 0.7), ay);
          x.lineTo(X(ax - dir * 0.3), ay - 0.22 * S);
          x.lineTo(X(ax - dir * 0.3), ay + 0.22 * S);
          x.closePath();
          x.fill();
        }
      // both smart gates share one design: zebra crossing, plaza and n lanes (`out` OUT lanes left, the rest IN right)
      const paintGate = (gx: number, n: number, out = n / 2) => {
        const pitch = 19.2 / n,
          half = out;
        const GX = (v: number) => X(v + gx);
        // zebra crossing in front of the gate
        x.fillStyle = 'rgba(255,255,255,0.7)';
        for (let zx = -11.5; zx < 11.5; zx += 0.7) x.fillRect(GX(zx), Z(52.2), 0.35 * S, 1.4 * S);
        // gate plaza & lanes
        x.fillStyle = '#3a4049';
        x.fillRect(GX(-12), Z(54), 24 * S, 14 * S);
        x.lineWidth = 0.08 * S;
        for (let i = 0; i <= n; i++) {
          const lx = -9.6 + i * pitch;
          if (i === half) {
            // double yellow center divider separating the OUT and IN lanes
            x.strokeStyle = '#f0b830';
            for (const dx of [-0.09, 0.09]) {
              x.beginPath();
              x.moveTo(GX(lx + dx), Z(54.4));
              x.lineTo(GX(lx + dx), Z(67.2));
              x.stroke();
            }
          } else {
            x.strokeStyle = 'rgba(255,255,255,0.7)';
            x.beginPath();
            x.moveTo(GX(lx), Z(56));
            x.lineTo(GX(lx), Z(66));
            x.stroke();
          }
          if (i < n) {
            // directional lane arrows painted on asphalt: left OUT (+z), right IN (-z)
            const cx = lx + pitch / 2;
            const dir = i < half ? 1 : -1;
            x.fillStyle = i < half ? 'rgba(245, 198, 102, 0.78)' : 'rgba(130, 238, 172, 0.78)';
            for (const az of [57.6, 64.9]) {
              x.fillRect(GX(cx - 0.1), Z(az - 0.45), 0.2 * S, 0.9 * S);
              x.beginPath();
              x.moveTo(GX(cx), Z(az + dir * 0.85));
              x.lineTo(GX(cx - 0.38), Z(az + dir * 0.35));
              x.lineTo(GX(cx + 0.38), Z(az + dir * 0.35));
              x.closePath();
              x.fill();
            }
          }
        }
      };
      paintGate(0, MAIN_GATE.lanes, MAIN_GATE.out);
      paintGate(GATE2_X, GATE2_LANES);
      // building pads, substation pad, landscaped edge
      x.fillStyle = '#6b7077';
      x.fillRect(X(10.5), Z(58.6), 11 * S, 7 * S);
      x.fillRect(X(21.6), Z(57.8), 6.8 * S, 7.4 * S);
      x.fillRect(X(28.5), Z(57.2), 11 * S, 8 * S);
      x.fillRect(X(-16.8), Z(57.2), 3 * S, 8 * S); // substation, between the two gates
      x.fillStyle = '#3b5236';
      x.fillRect(X(-18), Z(66.3), X(-12.5) - X(-18), 1.7 * S);
      x.fillRect(X(12.5), Z(66.3), X(xmax) - X(12.5), 1.7 * S);
    };
    draw();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    document.fonts?.ready.then(() => {
      draw();
      tex.needsUpdate = true;
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 }));
    top.rotation.x = -Math.PI / 2;
    top.position.set((xmin + xmax) / 2, H - 0.199, (zmin + zmax) / 2);
    top.receiveShadow = true;
    g.add(top);
    return g;
  }

  /** Berths 1 & 2 next door: same layout language, simpler paint. */
  private neighbourGround() {
    const xmin = -126,
      xmax = -42,
      zmax = 68;
    const W = xmax - xmin;
    const cw = this.lite ? 700 : 1400;
    const ch = Math.round((cw * zmax) / W);
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const x = cv.getContext('2d')!;
    const S = cw / W;
    const X = (v: number) => (v - xmin) * S;
    x.fillStyle = '#343a43';
    x.fillRect(0, 0, cw, ch);
    x.fillStyle = '#5a6068';
    x.fillRect(0, 0, cw, 8 * S);
    x.fillStyle = C.sand;
    x.fillRect(0, 0.12 * S, cw, 0.2 * S);
    x.strokeStyle = 'rgba(255,255,255,0.45)';
    x.lineWidth = 0.07 * S;
    for (const b of neighbourBlocks()) x.strokeRect(X(b.x0), b.z0 * S, (b.x1 - b.x0) * S, (b.z1 - b.z0) * S);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const g = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.7, zmax), [
      std('#7a7e84'),
      std('#7a7e84'),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }),
      std('#7a7e84'),
      std('#7a7e84'),
      std('#7a7e84'),
    ]);
    slab.position.set((xmin + xmax) / 2, 0.15, zmax / 2);
    slab.receiveShadow = true;
    g.add(slab);
    return g;
  }

  private hinterland() {
    const g = new THREE.Group();
    const land = new THREE.Mesh(new THREE.PlaneGeometry(700, 320), std(C.land, { roughness: 1 }));
    land.rotation.x = -Math.PI / 2;
    land.position.set(-40, 0.25, 68 + 160);
    land.receiveShadow = true;
    g.add(land);
    const roadMat = std('#3a3f46', { roughness: 0.9 });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(10, 240), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.3, 68 + 120);
    road.receiveShadow = true;
    g.add(road);
    // short access road from Smart Gate 2 out to the cross road
    const access = new THREE.Mesh(new THREE.PlaneGeometry(10, 8.5), roadMat);
    access.rotation.x = -Math.PI / 2;
    access.position.set(GATE2_X, 0.3, 68 + 4.25);
    access.receiveShadow = true;
    g.add(access);
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(420, 3.5), roadMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(-40, 0.29, 76);
    cross.receiveShadow = true;
    g.add(cross);
    // logistics park: depots and warehouses behind the terminals
    const n = this.lite ? 18 : 40;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std('#ffffff', { roughness: 0.7 }), n);
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let bx = -220 + rand() * 380;
      if (Math.abs(bx) < 12) bx += 24;
      const bz = 84 + rand() * 120;
      const w = 6 + rand() * 12,
        d = 4 + rand() * 8,
        h = 0.8 + rand() * 1.8;
      this.tmpM.compose(this.tmpV.set(bx, 0.25, bz), this.tmpQ.identity(), new THREE.Vector3(w, h, d));
      im.setMatrixAt(i, this.tmpM);
      im.setColorAt(i, col.set(['#c9cdd3', '#aeb5bf', '#d8d2c4', '#8d9aab'][i % 4]));
    }
    im.castShadow = im.receiveShadow = true;
    g.add(im);
    return g;
  }

  /** Tân Vũ – Lạch Huyện sea bridge, far in the haze. */
  private bridge() {
    const g = new THREE.Group();
    const mat = std('#8d96a3', { roughness: 0.8 });
    const a = new THREE.Vector3(-300, 0, 10);
    const b = new THREE.Vector3(-95, 0, -175);
    const len = a.distanceTo(b);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, 2.2), mat);
    deck.position.copy(a).lerp(b, 0.5).setY(3.2);
    deck.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    g.add(deck);
    const n = Math.floor(len / 5);
    const piers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 3.2, 1.4), mat, n);
    for (let i = 0; i < n; i++) {
      this.tmpV.copy(a).lerp(b, i / (n - 1)).setY(1.6);
      this.tmpM.compose(this.tmpV, deck.quaternion, this.tmpS);
      piers.setMatrixAt(i, this.tmpM);
    }
    g.add(piers);
    // lamp posts along the deck
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1, 0.08), mat, Math.floor(n / 2));
    for (let i = 0; i < lamps.count; i++) {
      this.tmpV.copy(a).lerp(b, (i * 2 + 1) / (n - 1)).setY(3.95);
      this.tmpM.compose(this.tmpV, deck.quaternion, this.tmpS);
      lamps.setMatrixAt(i, this.tmpM);
    }
    g.add(lamps);
    return g;
  }

  /** Cát Hải / Cát Bà karst silhouettes on the horizon. */
  private hills() {
    const g = new THREE.Group();
    const mat = std('#2c3a40', { roughness: 1 });
    const spots = [
      [150, -190, 30, 9],
      [190, -170, 18, 13],
      [230, -210, 34, 8],
      [110, -230, 26, 11],
      [270, -140, 24, 7],
      [320, -260, 40, 14],
      [60, -300, 22, 9],
    ];
    for (const [x, z, r, h] of spots) {
      const geo = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const k = 0.88 + rand() * 0.24;
        pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * (0.8 + rand() * 0.4), pos.getZ(i) * k);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(r, h, r * 0.8);
      m.position.set(x, -1, z);
      g.add(m);
    }
    return g;
  }

  private clouds() {
    const tex = cloudTexture();
    const g = new THREE.Group();
    const n = this.lite ? 8 : 16;
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({
        map: tex,
        color: new THREE.Color().setHSL(0.08, 0.4, 0.8 + rand() * 0.14),
        transparent: true,
        opacity: 0.3 + rand() * 0.35,
        depthWrite: false,
        fog: false,
      });
      const s = new THREE.Sprite(m);
      const ang = rand() * Math.PI * 2;
      const r = 420 + rand() * 260;
      s.position.set(Math.cos(ang) * r, 60 + rand() * 110, Math.sin(ang) * r);
      s.scale.set(160 + rand() * 160, 34 + rand() * 30, 1);
      g.add(s);
    }
    return g;
  }

  /** Ships waiting in the outer anchorage, mostly haze. */
  private distantShips() {
    const g = new THREE.Group();
    const hull = std('#2a313c');
    const top = std('#59626f');
    const white = std('#cfd4da');
    for (const [x, z, len, rot] of [
      [70, -200, 30, 0.2],
      [-30, -270, 34, -0.1],
      [190, -110, 26, 0.6],
      [-170, -230, 28, 0.35],
      [260, -260, 32, -0.25],
    ]) {
      const s = new THREE.Group();
      const h = new THREE.Mesh(new THREE.BoxGeometry(len, 1.6, len * 0.15), hull);
      h.position.y = 0.6;
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(len * 0.62, 1.4, len * 0.14), top);
      cargo.position.set(len * 0.12, 2.1, 0);
      const acc = new THREE.Mesh(new THREE.BoxGeometry(len * 0.05, 2.6, len * 0.13), white);
      acc.position.set(-len * 0.3, 2.7, 0);
      s.add(h, cargo, acc);
      s.position.set(x, 0, z);
      s.rotation.y = rot;
      g.add(s);
    }
    return g;
  }

  /** Lateral marks along the approach channel: red to port, green to starboard. */
  private channelBuoys() {
    const g = new THREE.Group();
    const red = std('#c23a2b', { roughness: 0.5 });
    const green = std('#2f8a4e', { roughness: 0.5 });
    const geoCan = mergeGeometries([new THREE.CylinderGeometry(0.28, 0.32, 0.7, 12).translate(0, 0.25, 0), new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6).translate(0, 0.85, 0)])!;
    const geoCone = mergeGeometries([new THREE.CylinderGeometry(0.28, 0.32, 0.5, 12).translate(0, 0.15, 0), new THREE.ConeGeometry(0.22, 0.6, 12).translate(0, 0.7, 0)])!;
    for (let i = 0; i < 5; i++) {
      for (const side of [0, 1]) {
        const b = new THREE.Mesh(side ? geoCone : geoCan, side ? green : red);
        b.position.set(-90 + i * 38, 0, side ? -46 : -24);
        g.add(b);
        this.buoys.push({ obj: b, phase: rand() * 6.28 });
      }
    }
    return g;
  }

  /* ------------------------------------------------------------------ containers */
  private buildContainerMaterials() {
    // Side/roof texture: corrugated steel ribs, corner castings, rails, stenciled ID markings + bump map.
    const makeTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) => {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      draw(cv.getContext('2d')!);
      const tex = new THREE.CanvasTexture(cv);
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    };
    const sideMap = makeTex(256, 64, (x) => {
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 256, 64);
      for (let i = 8; i < 248; i += 6) {
        x.fillStyle = 'rgba(0,0,0,0.18)';
        x.fillRect(i, 5, 2.2, 54);
        x.fillStyle = 'rgba(255,255,255,0.22)';
        x.fillRect(i + 2.6, 5, 1.5, 54);
      }
      // top/bottom structural rails and corner posts + castings
      x.fillStyle = 'rgba(0,0,0,0.32)';
      x.fillRect(0, 0, 256, 5);
      x.fillRect(0, 59, 256, 5);
      x.fillRect(0, 0, 7, 64);
      x.fillRect(249, 0, 7, 64);
      x.fillStyle = 'rgba(0,0,0,0.5)';
      for (const [cx, cy] of [[0, 0], [248, 0], [0, 56], [248, 56]]) x.fillRect(cx, cy, 8, 8);
      // stenciled shipping mark + serial block
      x.fillStyle = 'rgba(255,255,255,0.58)';
      x.fillRect(22, 18, 66, 9);
      x.fillRect(22, 31, 40, 4);
      x.fillRect(204, 12, 34, 4);
      x.fillRect(204, 19, 24, 3);
      x.fillRect(204, 25, 28, 3);
    });
    const sideBump = makeTex(256, 64, (x) => {
      x.fillStyle = '#808080';
      x.fillRect(0, 0, 256, 64);
      for (let i = 8; i < 248; i += 6) {
        x.fillStyle = '#c8c8c8';
        x.fillRect(i + 2.4, 5, 2.6, 54);
        x.fillStyle = '#3c3c3c';
        x.fillRect(i, 5, 2.2, 54);
      }
      x.fillStyle = '#d8d8d8';
      x.fillRect(0, 0, 256, 5);
      x.fillRect(0, 59, 256, 5);
      x.fillRect(0, 0, 7, 64);
      x.fillRect(249, 0, 7, 64);
    }, false);
    // Short-end cargo doors: double-door gasket seam, 4 galvanized vertical locking bars & handles.
    const endMap = makeTex(64, 64, (x) => {
      x.fillStyle = '#f2f2f2';
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = 'rgba(0,0,0,0.34)';
      x.fillRect(0, 0, 64, 5);
      x.fillRect(0, 59, 64, 5);
      x.fillRect(0, 0, 5, 64);
      x.fillRect(59, 0, 5, 64);
      // door centre gasket + horizontal panel grooves
      x.fillStyle = 'rgba(0,0,0,0.55)';
      x.fillRect(31, 5, 2, 54);
      x.fillStyle = 'rgba(0,0,0,0.14)';
      for (let py = 12; py < 56; py += 9) x.fillRect(6, py, 52, 2);
      // 4 vertical locking bars
      for (const lx of [14, 24, 38, 48]) {
        x.fillStyle = '#cfd4dc';
        x.fillRect(lx, 5, 2.2, 54);
        x.fillStyle = 'rgba(0,0,0,0.4)';
        x.fillRect(lx + 2.2, 5, 1.2, 54);
        x.fillRect(lx - 1, 36, 4, 3);
      }
    });
    const endBump = makeTex(64, 64, (x) => {
      x.fillStyle = '#808080';
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = '#202020';
      x.fillRect(31, 5, 2, 54);
      x.fillStyle = '#f0f0f0';
      for (const lx of [14, 24, 38, 48]) x.fillRect(lx, 5, 2.5, 54);
    }, false);
    const sideMat = new THREE.MeshStandardMaterial({
      map: sideMap,
      bumpMap: this.lite ? null : sideBump,
      bumpScale: 0.022,
      roughness: 0.68,
      metalness: 0.22,
    });
    const endMat = new THREE.MeshStandardMaterial({
      map: endMap,
      bumpMap: this.lite ? null : endBump,
      bumpScale: 0.024,
      roughness: 0.65,
      metalness: 0.25,
    });
    this.containerMat = sideMat;
    // BoxGeometry face order: +x, -x (short ends), +y, -y, +z, -z (long sides)
    this.containerMats = [endMat, endMat, sideMat, sideMat, sideMat, sideMat];
  }

  /** Instanced 40' boxes (or pairs of 20' boxes) for a list of stacks. */
  private stackMesh(stacks: Stack[], shadows = true) {
    const L = 1.22,
      H = 0.259,
      Wd = 0.244;
    let count = 0;
    for (const s of stacks) count += s.tiers * (s.twenty ? 2 : 1);
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(L, H, Wd), this.containerMats, count);
    const col = new THREE.Color();
    const scale = new THREE.Vector3();
    let k = 0;
    const put = (x: number, y: number, z: number, sx: number, c?: string) => {
      this.tmpM.compose(this.tmpV.set(x, y, z), this.tmpQ.identity(), scale.set(sx, 1, 1));
      mesh.setMatrixAt(k, this.tmpM);
      col.set(c ?? CONTAINER_COLORS[Math.floor(rand() * CONTAINER_COLORS.length)]);
      col.offsetHSL(0, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
      mesh.setColorAt(k, col);
      k++;
    };
    for (const st of stacks) {
      for (let t = 0; t < st.tiers; t++) {
        const y = st.y0 + H / 2 + t * (H + 0.004);
        if (st.twenty) {
          put(st.x - 0.31, y, st.z, 0.49, st.color);
          put(st.x + 0.31, y, st.z, 0.49, st.color);
        } else put(st.x, y, st.z, 1, st.color);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = mesh.receiveShadow = shadows;
    return mesh;
  }

  private containerField() {
    const stacks: Stack[] = [];
    const fill = (blocks: Block[], density: number, maxTier: number) => {
      for (const b of blocks) {
        const bays = Math.floor((b.x1 - b.x0) / 1.3);
        for (let i = 0; i < bays; i++) {
          if (rand() > density) continue;
          const twenty = !b.reefer && rand() < 0.3;
          for (let r = 0; r < 6; r++) {
            const tiers = Math.floor(rand() * (rand() < 0.15 ? 2 : maxTier));
            if (!tiers) continue;
            stacks.push({ x: b.x0 + 0.68 + i * 1.3, z: b.z0 + 0.27 + r * 0.26, y0: GROUND, tiers, twenty, color: b.reefer ? '#e9ecef' : undefined });
          }
        }
      }
    };
    fill(yardBlocks(), this.lite ? 0.55 : 1, 5.2);
    fill(neighbourBlocks(), this.lite ? 0.35 : 0.75, 4.6);
    return this.stackMesh(stacks);
  }

  /** Reefer racks: steel walkways over the plug-in rows of the reefer blocks. */
  private reeferRacks() {
    const P = new Parts();
    for (const b of yardBlocks().filter((b) => b.reefer)) {
      for (let x = b.x0 + 0.04; x <= b.x1; x += 2.6) {
        for (const z of [b.z0 - 0.02, b.z1 + 0.02]) P.box(0, 0.06, 1.6, 0.06, x, GROUND + 0.8, z);
        P.box(0, 0.08, 0.06, b.z1 - b.z0 + 0.1, x, GROUND + 1.6, (b.z0 + b.z1) / 2);
      }
      for (const y of [0.7, 1.15, 1.6]) P.box(1, b.x1 - b.x0, 0.03, 0.18, (b.x0 + b.x1) / 2, GROUND + y, (b.z0 + b.z1) / 2);
    }
    return P.mesh([std('#c8ccd2', { metalness: 0.4, roughness: 0.45 }), std('#e7cf7f', { roughness: 0.6 })]);
  }

  /** Yellow T-head bollards, cone fenders with frontal shields, safety ladders and lifebuoy stands. */
  private quayFurniture() {
    const g = new THREE.Group();
    // [x, z, yaw]: bollard spot on the quay edge; yaw turns the fender to face the water
    const spots: [number, number, number][] = [];
    for (let x = -37; x <= 41; x += 2) spots.push([x, 0.32, 0]);
    for (let z = 3; z <= 25; z += 2) spots.push([41.68, z, -Math.PI / 2]);
    for (let x = -124; x <= -44; x += 2.5) spots.push([x, 0.32, 0]);
    const bollardGeo = mergeGeometries([
      paint(new THREE.BoxGeometry(0.24, 0.03, 0.22).translate(0, 0.015, 0), '#2b2f36'),
      paint(new THREE.CylinderGeometry(0.06, 0.085, 0.12, 10).translate(0, 0.09, 0), '#e8b32a'),
      paint(new THREE.CylinderGeometry(0.11, 0.08, 0.045, 10).translate(0, 0.165, 0), '#f2be34'),
    ])!;
    const fenderGeo = mergeGeometries([
      paint(new THREE.CylinderGeometry(0.13, 0.18, 0.12, 8).rotateX(Math.PI / 2).translate(0, 0, -0.06), '#171a20'),
      paint(new THREE.BoxGeometry(0.62, 0.46, 0.07).translate(0, 0, -0.14), '#222831'),
      paint(new THREE.BoxGeometry(0.54, 0.38, 0.02).translate(0, 0, -0.18), '#101318'),
    ])!;
    const bollards = new THREE.InstancedMesh(bollardGeo, std('#ffffff', { vertexColors: true, roughness: 0.48, metalness: 0.35 }), spots.length);
    const fenders = new THREE.InstancedMesh(fenderGeo, std('#ffffff', { vertexColors: true, roughness: 0.85, metalness: 0.15 }), spots.length);
    const up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, z, yaw], i) => {
      this.tmpQ.setFromAxisAngle(up, yaw);
      this.tmpM.compose(this.tmpV.set(x, GROUND, z), this.tmpQ, this.tmpS);
      bollards.setMatrixAt(i, this.tmpM);
      // the fender sits on the quay wall, one step along the edge from its bollard
      if (yaw) this.tmpV.set(42, 0.22, z + 1);
      else this.tmpV.set(x + 1, 0.22, 0);
      this.tmpM.compose(this.tmpV, this.tmpQ, this.tmpS);
      fenders.setMatrixAt(i, this.tmpM);
    });
    bollards.castShadow = true;
    fenders.castShadow = true;
    g.add(bollards, fenders);

    // Quay-wall safety ladders and apron orange lifebuoy stands along HTIT berths
    const P = new Parts();
    // 0 safety yellow steel, 1 white stand, 2 safety orange lifebuoy
    for (let x = -34; x <= 38; x += 12) {
      for (const sx of [-0.08, 0.08]) P.box(0, 0.025, 0.65, 0.025, x + sx, 0.22, -0.04);
      for (let ry = 0.02; ry <= 0.48; ry += 0.12) P.box(0, 0.16, 0.02, 0.02, x, ry, -0.04);
      // lifebuoy stand near safety ladder
      P.cyl(1, 0.02, 0.36, x + 0.7, GROUND + 0.18, 0.62, 'y', 6);
      P.add(2, new THREE.TorusGeometry(0.11, 0.032, 6, 12).translate(x + 0.7, GROUND + 0.32, 0.62));
    }
    g.add(P.mesh([std('#f0b830', { roughness: 0.5, metalness: 0.3 }), std('#e8ebef'), std('#e85a20', { roughness: 0.45 })], false));
    return g;
  }

  /* ------------------------------------------------------------------ vessel, barge, tug */
  /** Container ship in local coordinates (centre at x = 0, quay side +z, bow +x) with its deck cargo. */
  private vessel(options: VesselOptions = {}) {
    const name = options.name ?? VESSEL.name;
    const scale = options.scale ?? 1;
    const g = new THREE.Group();
    g.scale.setScalar(scale);
    const len = 36.6,
      beam = 5.1,
      deckY = 2.4;
    const shape = new THREE.Shape();
    const x0 = -len / 2,
      x1 = len / 2,
      hb = beam / 2;
    // shoulders where the straight sides leave the body: raked bow (+x), rounded stern
    const bowShoulder = x1 - 4.8,
      sternShoulder = x0 + 1.4;
    shape.moveTo(sternShoulder, -hb);
    shape.lineTo(bowShoulder, -hb);
    shape.quadraticCurveTo(x1 - 1.0, -hb, x1, -hb * 0.38);
    shape.lineTo(x1 + 0.65, 0);
    shape.lineTo(x1, hb * 0.38);
    shape.quadraticCurveTo(x1 - 1.0, hb, bowShoulder, hb);
    shape.lineTo(sternShoulder, hb);
    shape.quadraticCurveTo(x0 - 0.25, hb, x0, hb * 0.6);
    shape.lineTo(x0, -hb * 0.6);
    shape.quadraticCurveTo(x0 - 0.25, -hb, sternShoulder, -hb);
    shape.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: deckY + 1.2, bevelEnabled: false });
    hullGeo.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, std(VESSEL.hull, { roughness: 0.52, metalness: 0.3 }));
    hull.position.y = -1.2;
    hull.castShadow = hull.receiveShadow = true;
    g.add(hull);
    // shallow overlays reuse the outline (never scaled in Y) so the raked bow stays undistorted
    const overlay = (depth: number, y: number, mat: THREE.Material) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      geo.scale(1.004, 1, 1.004);
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y;
      g.add(m);
      return m;
    };
    const redMat = std(VESSEL.waterline, { roughness: 0.68, metalness: 0.15 });
    overlay(0.7, -0.75, redMat); // narrow red anti-fouling strip breaking the waterline
    overlay(0.09, 0.075, std(VESSEL.boot, { roughness: 0.6 })); // thin white boot stripe
    // low-segment bulbous bow ellipsoid breaking the waterline at +x
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), redMat);
    bulb.scale.set(1.45, 0.58, 0.62);
    bulb.position.set(x1 + 0.3, -0.42, 0);
    g.add(bulb);
    // dark deck slab with a slightly larger beam over the parallel body
    const slabLen = bowShoulder - sternShoulder;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slabLen, 0.1, beam + 0.24), std(VESSEL.deck, { roughness: 0.7 }));
    slab.position.set((bowShoulder + sternShoulder) / 2, deckY + 0.03, 0);
    slab.castShadow = slab.receiveShadow = true;
    g.add(slab);
    // thin edge rails along both deck sides and the bow cheeks
    const railZ = (beam + 0.3) / 2;
    const HP = new Parts();
    for (const s of [-1, 1]) {
      HP.box(0, slabLen - 0.4, 0.06, 0.06, (bowShoulder + sternShoulder) / 2, deckY + 0.11, s * railZ);
      HP.beam(0, v3(bowShoulder - 0.4, deckY + 0.03, s * (railZ - 0.35)), v3(x1 - 0.9, deckY + 0.03, s * 0.55), 0.06);
    }
    g.add(HP.mesh([std(VESSEL.hullHighlight, { roughness: 0.5, metalness: 0.3 })]));
    // hull name plate + type line along both sides, name only on the small plates
    const hullMarkTex = multiLineTextTexture(name, VESSEL.type, 1536, 144, VESSEL.hull, '#f0f2f4');
    const plateMat = new THREE.MeshStandardMaterial({ map: hullMarkTex, roughness: 0.55, metalness: 0.2 });
    for (const s of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 0.98), plateMat);
      plate.position.set(4.5, 1.35, s * (hb + 0.015));
      if (s < 0) plate.rotation.y = Math.PI;
      g.add(plate);
    }
    const idTex = textTexture(name, 512, 64, VESSEL.hull, '#e6e9ee');
    const idMat = new THREE.MeshStandardMaterial({ map: idTex, roughness: 0.55, metalness: 0.2 });
    const sternPlate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), idMat); // on the aft bulwark face
    sternPlate.rotation.y = -Math.PI / 2;
    sternPlate.position.set(-18.005, deckY + 0.17, 0);
    g.add(sternPlate);
    const deckPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), idMat); // on the accommodation front
    deckPlate.rotation.y = Math.PI / 2;
    deckPlate.position.set(-9.815, deckY + 0.5, 0);
    g.add(deckPlate);

    // stepped accommodation block: lit window rows on the sides, pale warm grey roofs
    const accMats = (cols: number, rows: number) => {
      const t = windowTexture(cols, rows, '#e8ebef', '#36414f', 0.18);
      return new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.glow, emissive: '#ffd08a', emissiveIntensity: 0.65, roughness: 0.5 });
    };
    const accRoof = std('#cbc6ba');
    const accTier = (side: THREE.MeshStandardMaterial, w: number, h: number, d: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, accRoof, accRoof, side, side]);
      m.position.set(x, y, 0);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
    accTier(accMats(5, 6), 1.55, 2.75, 4.25, -10.6, deckY + 1.375); // main block, seated on the deck
    accTier(accMats(4, 3), 1.42, 1.15, 4.05, -10.45, deckY + 3.28); // upper tier

    // 0 white, 1 dark steel, 2 glass, 3 funnel, 4 lifeboat, 5 lashing grey, 6 hatch, 7 red light, 8 green light, 9 gold band, 10 white light
    const P = new Parts();
    P.box(0, 1.22, 0.5, 3.7, -10.35, deckY + 4.1, 0); // bridge tier (roof at deckY + 4.35)
    // glass band centered in the tier, clamped inside its 0.5 height so it ends 0.15 below the roof
    P.box(2, 1.26, 0.2, 3.74, -10.35, deckY + 4.1, 0);
    // bridge wings just inside the hull beam, with dodgers, struts and nav lights
    const wingZ = (beam - 0.2) / 2;
    P.box(0, 1.0, 0.07, beam - 0.2, -10.15, deckY + 3.92, 0); // bridge wings
    for (const s of [-1, 1]) {
      P.box(0, 0.85, 0.16, 0.05, -10.15, deckY + 3.98, s * wingZ); // wing dodgers
      P.beam(0, v3(-10.15, deckY + 3.35, s * 1.95), v3(-10.15, deckY + 3.9, s * (wingZ - 0.05)), 0.06);
      P.box(s < 0 ? 7 : 8, 0.09, 0.09, 0.09, -10.15, deckY + 4.45, s * wingZ); // port (red) / starboard (green) nav lights
    }
    // satcom radomes + taller lattice mast with two crossbars on the bridge roof
    for (const sz of [-1.35, 1.35]) {
      P.cyl(1, 0.04, 0.24, -10.55, deckY + 4.46, sz, 'y', 6);
      P.add(0, new THREE.SphereGeometry(0.18, 10, 8).translate(-10.55, deckY + 4.66, sz));
    }
    P.beam(1, v3(-10.45, deckY + 4.3, -0.25), v3(-10.75, deckY + 5.85, 0), 0.055);
    P.beam(1, v3(-10.45, deckY + 4.3, 0.25), v3(-10.75, deckY + 5.85, 0), 0.055);
    P.beam(1, v3(-10.95, deckY + 4.3, 0), v3(-10.75, deckY + 5.85, 0), 0.055);
    P.box(0, 1.5, 0.05, 0.05, -10.7, deckY + 5.0, 0); // lower yard crossbar
    P.box(0, 0.9, 0.05, 0.05, -10.73, deckY + 5.45, 0); // upper yard crossbar
    P.box(0, 0.08, 0.05, 1.15, -10.7, deckY + 5.7, 0); // primary X-band radar scanner
    P.box(0, 0.07, 0.045, 0.78, -10.7, deckY + 5.28, 0); // S-band scanner
    P.box(10, 0.09, 0.09, 0.09, -10.75, deckY + 5.9, 0); // white masthead light
    P.cyl(1, 0.015, 1.0, -9.95, deckY + 4.85, -0.9, 'y', 4); // antenna rods
    P.cyl(1, 0.015, 0.85, -9.95, deckY + 4.78, 0.9, 'y', 4);
    // external zig-zag companionway stairs on forward face of accommodation block
    for (let st = 0; st < 5; st++) {
      const y0 = deckY + 0.25 + st * 0.65;
      const zA = st % 2 === 0 ? -1.4 : 1.4;
      P.beam(0, v3(-9.72, y0, zA), v3(-9.72, y0 + 0.62, -zA * 0.2), 0.04, 0.08);
      P.box(0, 0.16, 0.04, 0.5, -9.72, y0 + 0.62, -zA * 0.2);
    }
    // two lifeboat/davit sets on the camera-visible water side, inside the cleared span
    // between cargo bays -12.3 and -8.4: boats span [-11.25,-10.35] and [-10.34,-9.44]
    for (const lx of [-10.8, -9.89]) {
      P.box(4, 0.9, 0.3, 0.32, lx, deckY + 1.1, -2.25); // free-fall/davit lifeboat
      P.box(1, 0.06, 0.6, 0.06, lx - 0.4, deckY + 1.3, -2.14); // davit posts rise out of the boat into the deckhouse wall
      P.box(1, 0.06, 0.6, 0.06, lx + 0.4, deckY + 1.3, -2.14);
    }
    // funnel aft of the bridge: pale body, one gold band, dark cap, twin exhausts, side louvers
    P.box(3, 1.15, 2.4, 1.55, -14.5, deckY + 1.29, 0);
    P.box(9, 1.18, 0.3, 1.58, -14.5, deckY + 1.42, 0);
    P.box(1, 1.18, 0.35, 1.58, -14.5, deckY + 2.32, 0);
    P.cyl(1, 0.14, 0.35, -14.55, deckY + 2.66, -0.32, 'y', 8);
    P.cyl(1, 0.14, 0.35, -14.55, deckY + 2.66, 0.32, 'y', 8);
    P.box(1, 0.5, 0.22, 0.04, -14.5, deckY + 0.75, 0.79); // side vent louvers
    P.box(1, 0.5, 0.22, 0.04, -14.5, deckY + 0.75, -0.79);
    P.cyl(1, 0.05, 2.05, 17.2, deckY + 1.0, 0, 'y', 6); // foremast
    P.box(0, 0.04, 0.04, 0.7, 17.2, deckY + 1.65, 0);
    P.box(7, 0.08, 0.08, 0.08, 17.2, deckY + 2.08, 0);
    // forecastle + poop deck bulwarks, anchor windlass & mooring winches
    P.box(1, 0.6, 0.35, 3.2, 16.9, deckY + 0.17, 0);
    P.box(1, 1.2, 0.35, 3.6, -17.4, deckY + 0.17, 0);
    for (const [wx, wz] of [[16.4, -0.7], [16.4, 0.7], [-17.4, -1.0], [-17.4, 1.0]]) {
      P.cyl(1, 0.14, 0.45, wx, deckY + 0.44, wz, 'z', 8);
    }
    // bow anchors in recessed hawsepipes on both cheeks
    for (const s of [-1, 1]) {
      P.box(1, 0.22, 0.32, 0.08, x1 - 2.35, deckY - 0.65, s * (hb * 0.76));
      P.box(1, 0.34, 0.12, 0.09, x1 - 2.35, deckY - 0.8, s * (hb * 0.76));
    }
    // sparse white rail posts with top rails along the bow and stern edges only
    for (const s of [-1, 1]) {
      for (const rx of [15.4, 16.0, 16.6]) P.box(0, 0.04, 0.85, 0.04, rx, deckY + 0.45, s * 1.4);
      P.box(0, 1.35, 0.03, 0.03, 16.0, deckY + 0.82, s * 1.4); // bow top rail
      for (const rx of [-16.4, -16.9, -17.4]) P.box(0, 0.04, 0.85, 0.04, rx, deckY + 0.45, s * 2.2);
      P.box(0, 1.35, 0.03, 0.03, -16.9, deckY + 0.82, s * 2.2); // stern top rail
    }
    // accommodation gangway sloping from quay-side hull down toward the apron
    P.beam(0, v3(-9.2, deckY + 0.02, hb + 0.05), v3(-7.6, GROUND + 0.05, hb + 0.62), 0.18, 0.06);
    P.beam(0, v3(-9.2, deckY + 0.18, hb + 0.05), v3(-7.6, GROUND + 0.22, hb + 0.62), 0.03, 0.03);

    const stacks: Stack[] = [];
    let bay = 0;
    const deckBays: number[] = [];
    // fixed bay spacing across the cargo hold: hatch covers seat the first tier, dark slot-6 hatches
    // read as shadowed lower rows while the randomized upper tiers stay bright
    const baySpacing = 1.28;
    const firstBay = -17.4;
    const lastBay = 16.0;
    for (let bx = firstBay; bx <= lastBay; bx += baySpacing, bay++) {
      if (bx > -12.0 && bx < -8.8) continue; // accommodation block: keep bridge sightlines clear
      if (bx > -15.7 && bx < -13.4) continue; // funnel clearance
      deckBays.push(bx);
      const fromBow = lastBay - bx;
      const taper = fromBow < 2.6 ? 5 : fromBow < 5.2 ? 2 : 0;
      P.box(6, 1.26, 0.08, (19 - 2 * taper) * 0.245 + 0.08, bx, deckY + 0.04, 0);
      const worked = bay % 7 === 3; // a few bays already discharged
      for (let r = taper; r < 19 - taper; r++) {
        const tiers = worked ? 1 + Math.floor(rand() * 2) : 4 + Math.floor(rand() * 4);
        stacks.push({ x: bx, z: -2.2 + r * 0.245, y0: deckY + 0.08, tiers, twenty: bay % 5 === 1 });
      }
    }
    // lashing bridges between neighbouring deck bays
    for (let i = 0; i < deckBays.length - 1; i++) {
      if (deckBays[i + 1] - deckBays[i] > 1.4 || lastBay - deckBays[i] < 5.2) continue;
      const lx = deckBays[i] + 0.64;
      for (const z of [-2.05, 0, 2.05]) P.box(5, 0.05, 0.62, 0.05, lx, deckY + 0.39, z);
      P.box(5, 0.05, 0.04, 4.2, lx, deckY + 0.7, 0);
      P.box(5, 0.05, 0.04, 4.2, lx, deckY + 0.36, 0);
    }
    g.add(
      P.mesh([
        std(C.white, { roughness: 0.45 }),
        std(C.dark, { roughness: 0.55, metalness: 0.35 }),
        std(C.glass, { roughness: 0.12, metalness: 0.4, emissive: '#ffcf7a', emissiveIntensity: 0.18 }),
        std(VESSEL.funnel, { roughness: 0.55 }),
        std('#ef7a1a', { roughness: 0.48 }),
        std('#9aa1ab', { roughness: 0.48, metalness: 0.35 }),
        std('#3d4752', { roughness: 0.7 }),
        new THREE.MeshBasicMaterial({ color: '#ff4a3a' }),
        new THREE.MeshBasicMaterial({ color: '#39e67c' }),
        std(VESSEL.funnelBand, { roughness: 0.5, metalness: 0.25 }),
        new THREE.MeshBasicMaterial({ color: '#fff6d8' }),
      ]),
    );
    g.add(this.stackMesh(stacks));
    return g;
  }

  /** Head, breast and spring lines from our vessel and barge to the bollards. */
  private mooringLines() {
    const P = new Parts();
    const ship = (x: number) => v3(x, 2.35, -0.25);
    const quay = (x: number) => v3(x, GROUND + 0.14, 0.32);
    for (const [sx, qx] of [
      [1.8, -3],
      [2.2, -1],
      [3.2, 5],
      [13, 9],
      [26, 30],
      [35.2, 37],
      [35.8, 39],
    ]) {
      const a = ship(sx),
        b = quay(qx);
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.18; // sag
      P.beam(0, a, mid, 0.025);
      P.beam(0, mid, b, 0.025);
    }
    // Feeder mooring lines
    const k = FEEDER.scale;
    for (const [sx, qx] of [
      [-36.2, -39],
      [-35.4, -37],
      [-28, -31],
      [-25, -21],
      [-18.2, -17],
      [-17.6, -15],
    ]) {
      const a = v3(sx, 2.35 * k, -0.25),
        b = quay(qx);
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.12;
      P.beam(0, a, mid, 0.022);
      P.beam(0, mid, b, 0.022);
    }
    // Barge mooring lines: barge hull side x = 42.4, bollards along the end face x = 41.68
    for (const [bz, qz] of [
      [9.4, 5],
      [9.8, 7],
      [16.2, 19],
      [16.6, 21],
    ]) {
      const a = v3(42.4, 0.68, bz),
        b = v3(41.68, GROUND + 0.14, qz);
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.1;
      P.beam(0, a, mid, 0.022);
      P.beam(0, mid, b, 0.022);
    }
    return P.mesh([std('#d9d2c0', { roughness: 0.9 })], false);
  }

  private barge() {
    const g = new THREE.Group();
    // Raked-bow steel barge hull
    const s = new THREE.Shape();
    s.moveTo(-4.3, -1.05);
    s.lineTo(3.7, -1.05);
    s.lineTo(4.65, -0.58);
    s.lineTo(4.65, 0.58);
    s.lineTo(3.7, 1.05);
    s.lineTo(-4.3, 1.05);
    s.lineTo(-4.65, 0.72);
    s.lineTo(-4.65, -0.72);
    s.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false });
    hullGeo.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, std('#2a3a46', { roughness: 0.68, metalness: 0.25 }));
    hull.position.y = -0.25;
    hull.castShadow = hull.receiveShadow = true;
    g.add(hull);
    const P = new Parts();
    // 0 rust/red trim, 1 white deckhouse, 2 glass, 3 dark rubber/steel, 4 red nav, 5 green nav
    // cargo coaming rim around container well
    P.box(0, 7.6, 0.18, 0.08, 0.25, 0.72, 0.98);
    P.box(0, 7.6, 0.18, 0.08, 0.25, 0.72, -0.98);
    P.box(0, 0.08, 0.18, 2.04, 4.02, 0.72, 0);
    // side rubber tyre fenders along hull
    for (let fx = -3.4; fx <= 3.4; fx += 1.15) {
      for (const fz of [-1.08, 1.08]) P.cyl(3, 0.11, 0.08, fx, 0.35, fz, 'z', 8);
    }
    // twin-deck stern wheelhouse with sloped sun visor, mast & nav lights
    P.box(1, 0.95, 0.52, 1.55, -4.02, 0.92, 0);
    P.box(1, 0.72, 0.44, 1.32, -4.02, 1.4, 0);
    P.box(2, 0.75, 0.18, 1.35, -4.02, 1.44, 0);
    P.box(0, 0.85, 0.06, 1.44, -3.96, 1.64, 0); // roof visor
    P.cyl(3, 0.028, 0.72, -4.18, 1.98, 0, 'y', 6); // mast
    P.box(3, 0.04, 0.035, 0.48, -4.18, 2.15, 0); // crossbar
    P.box(4, 0.06, 0.06, 0.06, -3.95, 1.68, -0.7);
    P.box(5, 0.06, 0.06, 0.06, -3.95, 1.68, 0.7);
    P.cyl(3, 0.065, 0.38, -4.38, 1.35, 0.42, 'y', 8); // exhaust pipe
    g.add(
      P.mesh([
        std('#9c3a2e', { roughness: 0.65 }),
        std(C.white, { roughness: 0.5 }),
        std(C.glass, { roughness: 0.15, metalness: 0.35, emissive: '#ffcf7a', emissiveIntensity: 0.15 }),
        std('#1d2026', { roughness: 0.85 }),
        new THREE.MeshBasicMaterial({ color: '#ff4a3a' }),
        new THREE.MeshBasicMaterial({ color: '#39e67c' }),
      ]),
    );
    const stacks: Stack[] = [];
    for (let i = 0; i < 6; i++) for (let r = 0; r < 7; r++) stacks.push({ x: -3.0 + i * 1.3, z: -0.75 + r * 0.25, y0: 0.65, tiers: 1 + (rand() < 0.7 ? 1 : 0) });
    g.add(this.stackMesh(stacks));
    g.rotation.y = Math.PI / 2; // local +x (bow) → world -z (to sea), local +z → world +x (off the quay)
    g.position.set(43.4, 0, 13);
    return g;
  }

  /** Two rail-mounted slewing portal cranes on the end-face apron of berth 4, serving the barge berth. */
  private bargeCranes() {
    const P = new Parts();
    // 0 crane yellow, 1 dark steel/cables, 2 white house, 3 glass, 4 navy accent
    const place = (cx: number, z0: number, yaw: number) => {
      const hx = 0.52,
        hz = 0.58,
        pTop = 2.2;
      // 4 portal legs + rail bogies + crossbeams
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          P.beam(0, v3(cx + sx * hx, GROUND + 0.2, z0 + sz * hz), v3(cx + sx * 0.34, GROUND + pTop, z0 + sz * 0.34), 0.14);
          P.box(0, 0.44, 0.16, 0.2, cx + sx * hx, GROUND + 0.18, z0 + sz * hz);
          for (const wx of [-0.13, 0.13]) P.cyl(1, 0.06, 0.09, cx + sx * hx + wx, GROUND + 0.06, z0 + sz * hz, 'z', 8);
        }
      P.box(0, 0.9, 0.24, 0.9, cx, GROUND + pTop, z0); // slewing plinth
      P.cyl(1, 0.36, 0.18, cx, GROUND + pTop + 0.2, z0, 'y', 12); // slew ring
      // helper to rotate upper crane superstructure around (cx, z0)
      const rot = (lx: number, ly: number, lz: number) => {
        const c = Math.cos(yaw),
          s = Math.sin(yaw);
        return v3(cx + lx * c + lz * s, GROUND + pTop + ly, z0 - lx * s + lz * c);
      };
      // slewing machinery house, counterweight, A-frame and operator cab
      P.beam(2, rot(0, 0.65, -0.55), rot(0, 0.65, 0.95), 0.86, 0.72);
      P.beam(4, rot(0, 1.04, -0.56), rot(0, 1.04, 0.96), 0.88, 0.1);
      P.beam(1, rot(0, 0.55, 0.98), rot(0, 0.55, 1.24), 0.82, 0.52); // counterweight
      P.beam(3, rot(0.32, 0.68, -0.78), rot(0.32, 0.68, -0.35), 0.32, 0.38); // glass cab
      // A-frame gantry
      for (const sx of [-0.28, 0.28]) {
        P.beam(0, rot(sx, 0.95, 0.55), rot(sx * 0.6, 2.35, 0.25), 0.1);
        P.beam(0, rot(sx, 0.95, -0.35), rot(sx * 0.6, 2.35, 0.25), 0.1);
      }
      // luffing lattice jib reaching over the barge (negative local z)
      const tip = rot(0, 4.05, -3.55);
      for (const sx of [-0.24, 0.24]) {
        P.beam(0, rot(sx, 0.95, -0.45), rot(sx * 0.75, 4.05, -3.55), 0.11);
        P.beam(1, rot(sx * 0.6, 2.35, 0.25), rot(sx * 0.75, 4.05, -3.55), 0.035); // forestay
      }
      // lattice cross-ties along jib
      for (let k = 1; k <= 5; k++) {
        const f = k / 6;
        const y = THREE.MathUtils.lerp(0.95, 4.05, f);
        const z = THREE.MathUtils.lerp(-0.45, -3.55, f);
        P.beam(0, rot(-0.22, y, z), rot(0.22, y, z), 0.055);
      }
      // hoist wire ropes + yellow spreader hovering over the barge deck
      const spY = 2.05;
      for (const sx of [-0.14, 0.14]) {
        const topPt = rot(sx, 4.0, -3.55);
        const botPt = v3(topPt.x, spY, topPt.z);
        P.beam(1, topPt, botPt, 0.022);
      }
      P.box(0, 1.15, 0.09, 0.26, tip.x, spY, tip.z);
      P.box(1, 0.42, 0.1, 0.18, tip.x, spY + 0.08, tip.z);
    };
    // yaw -π/2 turns the jib (local -z) toward +x, over the barge
    place(40, 10.6, -Math.PI / 2 + 0.14);
    place(40, 15.4, -Math.PI / 2 - 0.14);
    // every crane is yellow all over: house and accent share the structure colour
    const yellow = std(C.crane, { roughness: 0.48, metalness: 0.3 });
    return P.mesh([yellow, std('#2a2f36', { roughness: 0.65, metalness: 0.35 }), yellow, std(C.glass, { roughness: 0.14, metalness: 0.35 }), yellow]);
  }

  private tugboat() {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-1.5, -0.55);
    s.lineTo(0.7, -0.55);
    s.quadraticCurveTo(1.6, -0.45, 1.7, 0);
    s.quadraticCurveTo(1.6, 0.45, 0.7, 0.55);
    s.lineTo(-1.5, 0.55);
    s.quadraticCurveTo(-1.6, 0, -1.5, -0.55);
    const hg = new THREE.ExtrudeGeometry(s, { depth: 0.75, bevelEnabled: false });
    hg.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hg, std('#a8322a', { roughness: 0.55 }));
    hull.position.y = -0.35;
    g.add(hull);
    const P = new Parts();
    P.box(0, 1.3, 0.42, 0.8, 0.05, 0.6, 0);
    P.box(0, 0.75, 0.4, 0.74, 0.3, 1.0, 0);
    P.box(1, 0.77, 0.13, 0.76, 0.3, 1.05, 0);
    P.cyl(2, 0.03, 0.7, 0.05, 1.5, 0, 'y', 6);
    P.box(2, 0.05, 0.05, 0.5, 0.05, 1.7, 0);
    P.box(2, 2.4, 0.14, 1.16, -0.35, 0.33, 0); // fender band
    P.cyl(3, 0.09, 0.28, -0.35, 0.95, 0.22, 'y', 8); // funnels
    P.cyl(3, 0.09, 0.28, -0.35, 0.95, -0.22, 'y', 8);
    g.add(P.mesh([std('#f1f1ee'), std(C.glass, { roughness: 0.2, metalness: 0.3 }), std('#1a1d22', { roughness: 0.9 }), std('#e7cf7f')], false));
    // white water: wake behind, bow wave in front
    const foam = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: foamTexture(), transparent: true, opacity: 0.8, depthWrite: false }),
    );
    foam.scale.set(5, 1, 1.5);
    foam.position.set(-3.6, 0.03, 0);
    g.add(foam);
    return g;
  }

  /* ------------------------------------------------------------------ cranes */
  /** Ship-to-shore crane: portal with bogies and bracing, open stair tower, A-frame, lattice boom, stays, machinery house & floodlights. */
  private stsGeometry(raised: boolean) {
    const P = new Parts();
    const Y = 0,
      D = 1,
      Wt = 2,
      R = 3,
      L = 4;
    const sea = 1.1,
      land = 4.1,
      hx = 0.8,
      top = 7.5,
      boomY = 8.3;
    const X = new THREE.Vector3(1, 0, 0);
    // a point on the seaward boom, given as if the boom were lowered; rotated about the hinge when raised
    const bp = (x: number, dy: number, z: number) => {
      const p = v3(x, dy, z - sea);
      if (raised) p.applyAxisAngle(X, 1.25);
      return p.add(v3(0, boomY, sea));
    };
    for (const sx of [-1, 1])
      for (const z of [sea, land]) {
        P.beam(Y, v3(sx * hx, 0.82, z), v3(sx * hx, top, z), 0.26);
        P.box(Y, 1.12, 0.22, 0.34, sx * hx, 0.78, z); // equaliser beam
        P.box(D, 1.24, 0.08, 0.36, sx * hx, 0.65, z); // bogie bumper skirt
        for (const wx of [-0.36, -0.12, 0.12, 0.36]) P.cyl(D, 0.085, 0.14, sx * hx + wx, 0.585, z, 'z', 10);
      }
    // power cable reel drum on land-side bogie sill
    P.cyl(D, 0.26, 0.22, -hx - 0.25, 1.25, land + 0.18, 'z', 12);
    for (const z of [sea, land]) {
      P.box(Y, 2 * hx + 0.34, 0.42, 0.38, 0, top, z);
      P.box(Y, 2 * hx + 0.2, 0.26, 0.26, 0, 2.3, z);
      // downward LED apron floodlights under portal crossbeams
      for (const lx of [-0.55, 0.55]) P.box(L, 0.22, 0.05, 0.14, lx, 2.15, z);
    }
    for (const sx of [-1, 1]) {
      P.beam(Y, v3(sx * hx, top, sea), v3(sx * hx, top, land), 0.34);
      P.beam(Y, v3(sx * hx, 2.3, sea), v3(sx * hx, 2.3, land), 0.22);
      P.beam(Y, v3(sx * hx, 2.3, sea), v3(sx * hx, top - 0.2, land), 0.11);
      P.beam(Y, v3(sx * hx, 2.3, land), v3(sx * hx, top - 0.2, sea), 0.11);
    }
    // open-frame zig-zag stair tower with intermediate landings on the land-side leg
    const stX = hx + 0.38;
    for (const cx of [-0.2, 0.2])
      for (const cz of [-0.2, 0.2]) P.box(D, 0.035, top - 0.9, 0.035, stX + cx, top / 2 + 0.35, land + cz);
    for (let fl = 0; fl < 5; fl++) {
      const y0 = 1.0 + fl * 1.28;
      const y1 = y0 + 1.28;
      const dz = fl % 2 === 0 ? 0.18 : -0.18;
      P.box(D, 0.44, 0.035, 0.44, stX, y0, land);
      P.beam(D, v3(stX, y0, land - dz), v3(stX, y1, land + dz), 0.18, 0.04);
    }
    // A-frame and apex
    const apex = (sx: number) => v3(sx * 0.42, 11.9, 2.5);
    for (const sx of [-1, 1]) {
      P.beam(Y, v3(sx * hx, top + 0.2, sea), apex(sx), 0.22);
      P.beam(Y, v3(sx * hx, top + 0.2, land), apex(sx), 0.22);
    }
    P.box(Y, 1.1, 0.3, 0.34, 0, 11.95, 2.5);
    P.box(R, 0.12, 0.12, 0.12, 0, 12.17, 2.5);
    // backreach (fixed) and seaward boom girders + handrails + under-boom floodlights
    for (const sx of [-1, 1]) {
      P.beam(Y, v3(sx * 0.34, boomY, sea), v3(sx * 0.34, boomY, 9.2), 0.2, 0.6);
      P.beam(Y, bp(sx * 0.34, 0, sea), bp(sx * 0.34, 0, -7.9), 0.2, 0.6);
      // stays from the apex
      for (const z of [-1.6, -4.6, -7.6]) P.beam(D, apex(sx), bp(sx * 0.34, 0.3, z), 0.055);
      P.beam(D, apex(sx), v3(sx * 0.34, boomY + 0.3, 8.9), 0.07);
      // walkways + top safety handrail along the outside of the boom
      P.beam(D, bp(sx * 0.58, -0.2, sea), bp(sx * 0.58, -0.2, -7.6), 0.18, 0.03);
      P.beam(D, bp(sx * 0.66, 0.04, sea), bp(sx * 0.66, 0.04, -7.6), 0.025, 0.025);
    }
    // cross ties & downward floodlights under the boom
    for (let z = sea - 1; z > -7.9; z -= 1.35) P.beam(Y, bp(-0.34, -0.25, z), bp(0.34, -0.25, z), 0.08);
    for (const lz of [-2.2, -5.6]) {
      const lp = bp(0, -0.34, lz);
      P.box(L, 0.24, 0.05, 0.12, lp.x, lp.y, lp.z);
    }
    for (let z = sea + 1.5; z < 9.2; z += 1.5) P.beam(Y, v3(-0.34, boomY - 0.25, z), v3(0.34, boomY - 0.25, z), 0.08);
    P.beam(Y, bp(-0.42, 0, -7.95), bp(0.42, 0, -7.95), 0.4, 0.62); // boom head
    const tipLight = bp(0, 0.38, -7.9);
    P.box(R, 0.1, 0.1, 0.1, tipLight.x, tipLight.y, tipLight.z);
    // machinery house + maintenance monorail beam + ventilation louvers + electrical room
    P.box(Wt, 1.4, 1.05, 2.1, 0, boomY + 0.8, 7.6);
    P.box(Y, 1.42, 0.12, 2.12, 0, boomY + 1.36, 7.6);
    P.box(D, 1.44, 0.22, 1.3, 0, boomY + 0.9, 7.55); // side louver band
    P.box(Y, 0.14, 0.16, 1.2, 0, boomY + 1.25, 9.0); // rear maintenance monorail hoist
    P.box(Wt, 1.0, 0.7, 1.1, 0, top + 0.56, land - 0.7);
    return P.geometry();
  }

  private buildCranes() {
    const mats = [
      std(C.crane, { roughness: 0.46, metalness: 0.35 }),
      std('#2a2f36', { roughness: 0.68, metalness: 0.35 }),
      std(C.crane, { roughness: 0.5, metalness: 0.3 }), // machinery house: yellow like the rest of the crane
      new THREE.MeshBasicMaterial({ color: '#ff3b2f' }),
      new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffe2a0', emissiveIntensity: 1.2 }),
    ];
    const working = this.stsGeometry(false);
    const raised = this.stsGeometry(true);
    // every crane body is static: merged per material, the six HTIT cranes cost five draw calls
    const perMat: THREE.BufferGeometry[][] = mats.map(() => []);
    const make = (x: number, isRaised: boolean) => {
      const src = isRaised ? raised : working;
      src.groups.forEach((gr) => {
        const part = new THREE.BufferGeometry();
        for (const name of Object.keys(src.attributes)) part.setAttribute(name, src.attributes[name]);
        part.setIndex(Array.from(src.index!.array.slice(gr.start, gr.start + gr.count)));
        perMat[gr.materialIndex!].push(part.toNonIndexed().translate(x, 0, 0));
      });
    };
    const cabin = std(C.crane, { roughness: 0.45, metalness: 0.3 });
    const glass = std(C.glass, { roughness: 0.12, metalness: 0.4, emissive: '#ffd58a', emissiveIntensity: 0.12 });
    const dark = std('#2a2f36', { roughness: 0.65, metalness: 0.35 });
    const spreaderMat = std('#e8b22c', { roughness: 0.5, metalness: 0.25 });
    const lampMat = mats[4];
    // STS-01..06 run west → east with the yard, from block A (berth 3) to block B (berth 4)
    const xs = [-30, -24, 8, 15, 22, 29];
    // HTIT livery signboard on the seaward portal beam of each of the 6 HTIT cranes
    const brandGeo = new THREE.PlaneGeometry(1.75, 0.34);
    xs.forEach((x, i) => {
      const isParked = false;
      make(x, isParked);
      const labelTex = textTexture(`HTIT · STS-0${i + 1}`, 256, 48, C.night, C.sand);
      const sign = new THREE.Mesh(brandGeo, new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.5 }));
      sign.position.set(x, 7.5, 0.9);
      sign.rotation.y = Math.PI;
      this.scene.add(sign);
      if (isParked) return;
      const trolley = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.96), cabin);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.44), glass);
      cab.position.set(0.18, -0.37, -0.28);
      const cabLamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.12), lampMat);
      cabLamp.position.set(0.18, -0.57, -0.28);
      trolley.add(body, cab, cabLamp);
      // 4 corner hoist wire ropes
      const cables = new THREE.Group();
      for (const cx of [-0.28, 0.28])
        for (const cz of [-0.09, 0.09]) {
          const c = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1, 0.022), dark);
          c.position.set(cx, -0.5, cz);
          cables.add(c);
        }
      trolley.add(cables);
      // telescopic spreader with end twist-lock beams and corner flipper guides
      const spreader = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.26), spreaderMat);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.13, 0.22), dark);
      head.position.y = 0.1;
      spreader.add(frame, head);
      for (const sx of [-0.61, 0.61]) {
        const endBeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.29), dark);
        endBeam.position.set(sx, -0.01, 0);
        spreader.add(endBeam);
      }
      trolley.add(spreader);
      const cbox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.259, 0.244), this.containerMat.clone());
      (cbox.material as THREE.MeshStandardMaterial).color.set(CONTAINER_COLORS[i % CONTAINER_COLORS.length]);
      trolley.add(cbox);
      trolley.position.set(x, 7.85, 0);
      this.scene.add(trolley);
      // on the feeder the trolley stops over its narrower hull and lowers onto its shorter deck stack
      const onFeeder = x < 0;
      const k = FEEDER.scale;
      this.trolleys.push({
        group: trolley,
        phase: i * 1.37,
        spreader,
        box: cbox,
        cables,
        seaZ: onFeeder ? -0.1 - 2.55 * k : -4.2,
        seaDrop: onFeeder ? 2.3 + 4.5 * (1 - k) : 2.3,
      });
    });
    const slots = perMat.map((list, mi) => ({ list, mi })).filter((x) => x.list.length);
    const merged = mergeGeometries(
      slots.map((x) => mergeGeometries(x.list)!),
      true,
    )!;
    merged.groups.forEach((g, i) => (g.materialIndex = slots[i].mi));
    const cranes = new THREE.Mesh(merged, mats);
    cranes.castShadow = cranes.receiveShadow = true;
    this.scene.add(cranes);
  }

  /** Electric rubber-tyred gantry: legs on tyred bogies, bumper guards, ladder, girders, trolley with hoist, cab, cable reel & lights. */
  private rtgGeometry() {
    const P = new Parts();
    const W = 0,
      D = 1,
      G = 2,
      S = 3,
      N = 4,
      L = 5;
    const span = 2.35,
      h = 2.15,
      lx = 0.58;
    for (const x of [-lx, lx])
      for (const z of [-span / 2, span / 2]) {
        P.box(W, 0.13, h, 0.13, x, GROUND + 0.2 + h / 2, z);
        P.box(S, 0.42, 0.08, 0.18, x, GROUND + 0.22, z); // bogie housing + yellow bumper guard
        for (const wx of [-0.11, 0.11]) P.cyl(D, 0.1, 0.11, x + wx, GROUND + 0.1, z, 'z', 10);
      }
    for (const z of [-span / 2, span / 2]) {
      P.box(W, 1.48, 0.17, 0.2, 0, GROUND + 0.27, z); // sill beam
      P.beam(W, v3(-lx, GROUND + 0.4, z), v3(lx, GROUND + h - 0.2, z), 0.06); // side brace
    }
    // access ladder climbing one leg
    for (const lz of [-0.05, 0.05]) P.box(D, 0.02, h - 0.1, 0.02, lx + 0.1, GROUND + 0.25 + h / 2, span / 2 + lz);
    for (let ry = 0.45; ry < h + 0.1; ry += 0.24) P.box(D, 0.02, 0.02, 0.12, lx + 0.1, GROUND + ry, span / 2);
    // main girders with livery stripe, top safety rail & downward work lights
    for (const x of [-lx, lx]) {
      P.box(S, 0.2, 0.24, span + 0.28, x, GROUND + h + 0.25, 0);
      P.box(N, 0.21, 0.07, span + 0.24, x, GROUND + h + 0.25, 0);
      P.box(D, 0.02, 0.02, span + 0.24, x + (x > 0 ? 0.11 : -0.11), GROUND + h + 0.48, 0);
      P.box(L, 0.1, 0.03, 0.16, x, GROUND + h + 0.11, 0);
    }
    for (const z of [-span / 2, span / 2]) P.box(W, 1.36, 0.2, 0.16, 0, GROUND + h + 0.18, z);
    // trolley + 4-rope hoist
    P.box(W, 0.95, 0.3, 0.5, 0, GROUND + h + 0.53, 0.35);
    P.box(S, 0.97, 0.06, 0.52, 0, GROUND + h + 0.7, 0.35);
    for (const cx of [-0.28, 0.28])
      for (const cz of [-0.07, 0.07]) P.box(D, 0.02, 0.85, 0.02, cx, GROUND + h - 0.05, 0.35 + cz);
    P.box(S, 1.24, 0.07, 0.24, 0, GROUND + h - 0.5, 0.35); // spreader
    // cab hanging under the girder, e-house and cable reel on the sill
    P.box(G, 0.26, 0.26, 0.26, lx - 0.05, GROUND + h - 0.05, -0.45);
    P.box(W, 0.55, 0.42, 0.34, 0, GROUND + 0.6, span / 2);
    P.cyl(D, 0.2, 0.16, -0.32, GROUND + 0.58, span / 2 + 0.14, 'z', 14);
    return P.geometry();
  }

  private buildRTGs() {
    // yellow all over like the STS cranes; only tyres, glass and lamps keep their own colour
    const yellow = std(C.crane, { roughness: 0.46, metalness: 0.3 });
    const mats = [
      yellow,
      std('#1d2026', { roughness: 0.85 }),
      std(C.glass, { roughness: 0.14, metalness: 0.35 }),
      yellow,
      yellow,
      new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffe2a0', emissiveIntensity: 1.1 }),
    ];
    const blocks = yardBlocks();
    for (let i = 0; i < 24; i++) {
      const b = blocks[(i * 5) % blocks.length];
      const range = (b.x1 - b.x0) / 2 - 1.2;
      this.rtgData.push({ x0: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 + 0.1, range, phase: rand() * 6.28 });
    }
    // the neighbour's gantries stay parked
    neighbourBlocks()
      .filter((_, i) => i % 4 === 1)
      .forEach((b) => this.rtgData.push({ x0: b.x0 + 2 + rand() * (b.x1 - b.x0 - 4), z: (b.z0 + b.z1) / 2 + 0.1, range: 0, phase: 0 }));
    this.rtgs = new THREE.InstancedMesh(this.rtgGeometry(), mats, this.rtgData.length);
    this.rtgs.receiveShadow = true;
    this.rtgs.frustumCulled = false;
    this.updateRTGs(0);
    this.scene.add(this.rtgs);
  }

  private updateRTGs(t: number) {
    this.rtgData.forEach((r, i) => {
      const x = r.x0 + Math.sin(t * 0.05 + r.phase) * r.range;
      this.tmpV.set(x, 0, r.z);
      this.tmpM.compose(this.tmpV, this.tmpQ.identity(), this.tmpS);
      this.rtgs.setMatrixAt(i, this.tmpM);
    });
    this.rtgs.instanceMatrix.needsUpdate = true;
  }

  private buildTrucks() {
    // tractor + skeletal container chassis: vertex colours keep glass, chassis, lights and tyres distinct; instance colour tints the cab
    const parts = [
      paint(new THREE.BoxGeometry(0.38, 0.3, 0.26).translate(0.58, GROUND + 0.28, 0), '#ffffff'), // cab
      paint(new THREE.BoxGeometry(0.24, 0.06, 0.24).translate(0.54, GROUND + 0.45, 0), '#f2f4f7'), // roof fairing
      paint(new THREE.BoxGeometry(0.05, 0.05, 0.05).translate(0.58, GROUND + 0.49, 0), '#ffae1a'), // amber roof beacon
      paint(new THREE.BoxGeometry(0.03, 0.12, 0.22).translate(0.77, GROUND + 0.34, 0), '#1a2330'), // windshield
      paint(new THREE.BoxGeometry(0.2, 0.1, 0.264).translate(0.62, GROUND + 0.34, 0), '#1a2330'), // side windows
      paint(new THREE.BoxGeometry(0.04, 0.08, 0.24).translate(0.77, GROUND + 0.19, 0), '#20242b'), // grille & bumper
      paint(new THREE.BoxGeometry(0.03, 0.035, 0.05).translate(0.785, GROUND + 0.19, 0.09), '#fff6cc'), // headlights
      paint(new THREE.BoxGeometry(0.03, 0.035, 0.05).translate(0.785, GROUND + 0.19, -0.09), '#fff6cc'),
      paint(new THREE.BoxGeometry(1.58, 0.06, 0.18).translate(-0.12, GROUND + 0.125, 0), '#2b2f36'), // main chassis beam
      paint(new THREE.BoxGeometry(0.09, 0.05, 0.25).translate(0.42, GROUND + 0.155, 0), '#3b4049'), // front bolster
      paint(new THREE.BoxGeometry(0.09, 0.05, 0.25).translate(-0.82, GROUND + 0.155, 0), '#3b4049'), // rear twist-lock bolster
      paint(new THREE.BoxGeometry(0.03, 0.035, 0.05).translate(-0.91, GROUND + 0.13, 0.08), '#e63329'), // rear tail lights
      paint(new THREE.BoxGeometry(0.03, 0.035, 0.05).translate(-0.91, GROUND + 0.13, -0.08), '#e63329'),
      paint(new THREE.BoxGeometry(0.32, 0.04, 0.26).translate(-0.63, GROUND + 0.145, 0), '#20242b'), // tandem mudguard
      paint(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6).translate(0.37, GROUND + 0.33, 0.11), '#8c949e'), // exhaust stack
    ];
    for (const wx of [0.62, 0.34, -0.55, -0.73]) parts.push(paint(new THREE.CylinderGeometry(0.075, 0.075, 0.255, 10).rotateX(Math.PI / 2).translate(wx, GROUND + 0.075, 0), '#111214'));
    const tractor = mergeGeometries(parts)!;
    const n = this.lite ? 30 : 50;
    this.trucks = new THREE.InstancedMesh(tractor, std('#ffffff', { vertexColors: true, roughness: 0.52, metalness: 0.15 }), n);
    this.truckBoxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1.22, 0.259, 0.244).translate(-0.2, GROUND + 0.285, 0), this.containerMats, n);
    const col = new THREE.Color();
    // loops: under the cranes ↔ yard lanes ↔ gate ↔ barge berth
    const loops = [
      [
        [4, 2.6],
        [33, 2.6],
        [31, laneZ(0)],
        [2, laneZ(0)],
      ],
      [
        [-36, 2.6],
        [-17, 2.6],
        [-18, 9.2],
        [-34, 9.2],
      ],
      [
        [-20, 6.8],
        [32, 6.8],
        [33.5, laneZ(3)],
        [-18, laneZ(3)],
      ],
      // up the central spine and back along a yard lane on each side
      [
        [0.4, laneZ(1)],
        [0.4, laneZ(8)],
        [30, laneZ(8)],
        [30, laneZ(8) + 0.35],
        [-0.4, laneZ(8) + 0.35],
        [-0.4, laneZ(11)],
        [-30, laneZ(11)],
        [-30, laneZ(11) - 0.35],
        [-0.4, laneZ(11) - 0.35],
        [-0.4, laneZ(1)],
      ],
      [
        [mainLaneX(7), 71],
        [mainLaneX(7), 65],
        [mainLaneX(7), 55],
        [mainLaneX(7), laneZ(YARD.rows)],
        [mainLaneX(2), laneZ(YARD.rows)],
        [mainLaneX(2), 55],
        [mainLaneX(2), 65],
        [mainLaneX(2), 71],
      ],
      [
        [GATE2_X + 4.8, 75],
        [GATE2_X + 4.8, 65],
        [GATE2_X + 4.8, 55],
        [GATE2_X + 4.8, laneZ(YARD.rows)],
        [GATE2_X - 4.8, laneZ(YARD.rows)],
        [GATE2_X - 4.8, 55],
        [GATE2_X - 4.8, 65],
        [GATE2_X - 4.8, 75],
      ],
      [
        [40, 3],
        [40, 24],
        [38.4, 25],
        [37.2, 23.6],
        [37.2, 3.6],
        [38.4, 2.4],
      ],
    ];
    loops.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
        true,
        'catmullrom',
        0.1,
      );
      this.truckPaths.push({ curve, speed: 0.006 + rand() * 0.004 });
    });
    const cabs = ['#f0b23a', '#e8ebef', '#2f6e9e', '#b8432c', '#e8ebef'];
    for (let i = 0; i < n; i++) {
      this.trucks.setColorAt(i, col.set(cabs[i % cabs.length]));
      this.truckBoxes.setColorAt(i, col.set(CONTAINER_COLORS[(i * 7) % CONTAINER_COLORS.length]));
      this.truckLaden.push(i % 3 !== 1);
    }
    for (const m of [this.trucks, this.truckBoxes]) m.frustumCulled = false;
    this.updateTrucks(0);
    this.scene.add(this.trucks, this.truckBoxes);
  }

  private updateTrucks(t: number) {
    const n = this.trucks.count;
    const up = new THREE.Vector3(0, 1, 0);
    const tan = new THREE.Vector3();
    const per = Math.ceil(n / this.truckPaths.length);
    for (let i = 0; i < n; i++) {
      const path = this.truckPaths[i % this.truckPaths.length];
      const slot = Math.floor(i / this.truckPaths.length);
      const u = (((t * path.speed + slot / per) % 1) + 1) % 1;
      path.curve.getPointAt(u, this.tmpV);
      path.curve.getTangentAt(u, tan);
      this.tmpQ.setFromAxisAngle(up, Math.atan2(-tan.z, tan.x));
      this.tmpM.compose(this.tmpV, this.tmpQ, this.tmpS);
      this.trucks.setMatrixAt(i, this.tmpM);
      this.truckBoxes.setMatrixAt(i, this.truckLaden[i] ? this.tmpM : this.zero);
    }
    this.trucks.instanceMatrix.needsUpdate = true;
    this.truckBoxes.instanceMatrix.needsUpdate = true;
  }

  /** A smart gate of n lanes (`out` OUT lanes on the left, the rest IN) centred on x = 0; the caller moves the group to place it. */
  private gate(title: string, n: number, out = n / 2) {
    const pitch = 19.2 / n,
      half = out;
    const g = new THREE.Group();
    const P = new Parts();
    // 0 steel, 1 (unused), 2 (unused), 3 booth white, 4 glass, 5 red barrier, 6 camera dark, 7 soffit LED, 8 yellow bollard
    // safety median kerb dividing the OUT lanes (-x) from the IN lanes (+x)
    P.box(8, 0.24, 0.18, 6.2, -9.6 + half * pitch, GROUND + 0.09, 61);
    for (let i = 0; i <= n; i++) {
      const lx = -9.6 + i * pitch;
      const colH = WING.under(lx) - GROUND;
      P.box(0, 0.18, colH, 0.18, lx, GROUND + colH / 2, 59.2);
      P.box(0, 0.18, colH, 0.18, lx, GROUND + colH / 2, 62.8);
      if (i < n) {
        const isIn = i >= half;
        const bx = lx + 0.42;
        P.box(3, 0.5, 0.9, 0.9, bx, GROUND + 0.45, 61);
        P.box(4, 0.52, 0.3, 0.92, bx, GROUND + 0.72, 61);
        P.box(0, 0.16, 0.15, 3.6, bx, GROUND + 0.075, 61); // kerb island
        // yellow protective bollards at both ends of booth island
        for (const bz of [59.35, 62.65]) P.cyl(8, 0.04, 0.36, bx, GROUND + 0.25, bz, 'y', 6);
        // under-canopy LED soffit strip illuminating each lane
        P.box(7, 0.22, 0.04, 3.8, lx + pitch / 2, WING.under(lx + pitch / 2) - 0.04, 61);
        // red/white striped barrier arms: the outermost lane on each side stands by, the rest are open.
        // Each arm sits at the lane's exit: IN lanes on the terminal side (inner, -z), OUT lanes on the road side (outer, +z)
        const open = i >= 1 && i <= n - 2;
        const barZ = isIn ? 58.7 : 63.3;
        if (open) {
          P.beam(5, v3(lx + 0.32, GROUND + 0.75, barZ), v3(lx + 0.48, GROUND + 1.6, barZ), 0.06);
          P.beam(3, v3(lx + 0.48, GROUND + 1.6, barZ), v3(lx + 0.64, GROUND + 2.45, barZ), 0.06);
        } else {
          const seg = (pitch - 0.9) / 4; // the lowered arm spans its own lane only
          for (let s = 0; s < 4; s++) {
            P.box(s % 2 === 0 ? 5 : 3, seg, 0.06, 0.06, lx + 0.62 + seg / 2 + s * seg, GROUND + 0.75, barZ);
          }
        }
        P.box(3, 0.18, 0.62, 0.18, lx + 0.32, GROUND + 0.4, barZ);
        P.box(8, 0.12, 0.05, 0.12, lx + 0.32, GROUND + 0.73, barZ); // barrier beacon cap
        // OCR camera pods + scanner bar above each lane
        P.box(6, 0.22, 0.16, 0.24, lx + pitch / 2, GROUND + 2.55, 56.4);
        P.box(7, 0.38, 0.04, 0.08, lx + pitch / 2, GROUND + 2.45, 56.55);
      }
    }
    // Truss OCR portal in front of the canopy (double chord + diagonal web)
    for (const px of [-11.4, 11.4]) {
      P.box(0, 0.2, 2.95, 0.2, px, GROUND + 1.47, 56.4);
      P.box(6, 0.14, 0.4, 0.22, px + (px < 0 ? 0.2 : -0.2), GROUND + 1.4, 56.4); // side OCR scanner
    }
    P.box(0, 23.0, 0.14, 0.18, 0, GROUND + 2.95, 56.4);
    P.box(0, 23.0, 0.14, 0.18, 0, GROUND + 2.58, 56.4);
    for (let tx = -11.0; tx < 10.9; tx += 1.1) {
      P.beam(0, v3(tx, GROUND + 2.58, 56.4), v3(tx + 0.55, GROUND + 2.95, 56.4), 0.05);
      P.beam(0, v3(tx + 0.55, GROUND + 2.95, 56.4), v3(tx + 1.1, GROUND + 2.58, 56.4), 0.05);
    }
    g.add(
      P.mesh([
        std('#d9dde3', { roughness: 0.38, metalness: 0.45 }),
        std('#406ab3', { roughness: 0.48 }),
        new THREE.MeshStandardMaterial({ color: C.sand, emissive: C.sand, emissiveIntensity: 0.65 }),
        std('#f0f1ef', { roughness: 0.48 }),
        std(C.glass, { roughness: 0.12, metalness: 0.35, emissive: '#ffcf7a', emissiveIntensity: 0.18 }),
        std('#c8372b', { roughness: 0.48 }),
        std('#1d2026', { roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: '#f5fbff', emissive: '#d8eeff', emissiveIntensity: 1.3 }),
        std('#f0b830', { roughness: 0.48 }),
      ]),
    );
    // Gull-wing canopy, all white: low over the centre like a bird's body, each half sweeping up and
    // thinning toward its tip, the planform narrowing like a wing. A white light line runs under both long edges.
    const roof = new THREE.Mesh(
      wingSlab(WING.half, WING.under, (x) => WING.under(x) + WING.thick(x), (x) => WING.cz - WING.depth(x), (x) => WING.cz + WING.depth(x)),
      std('#f4f5f3', { roughness: 0.4, metalness: 0.08 }),
    );
    roof.castShadow = roof.receiveShadow = true;
    g.add(roof);
    const edgeGlow = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 0.8 });
    for (const side of [-1, 1]) {
      const inner = (x: number) => WING.cz + side * (WING.depth(x) - 0.16);
      const outer = (x: number) => WING.cz + side * (WING.depth(x) + 0.025);
      g.add(
        new THREE.Mesh(
          wingSlab(WING.half, (x) => WING.under(x) - 0.06, (x) => WING.under(x) + 0.02, side < 0 ? outer : inner, side < 0 ? inner : outer),
          edgeGlow,
        ),
      );
    }
    // the lane board hangs under the front edge on steel rods that lengthen toward the raised tips
    const hangers = new Parts();
    for (const hx of [-9.6, -4.8, 0, 4.8, 9.6]) {
      const top = WING.under(hx);
      const len = top - WING.ledTop;
      hangers.box(0, 0.07, len, 0.07, hx, WING.ledTop + len / 2, 63.5);
    }
    g.add(hangers.mesh([std('#d9dde3', { roughness: 0.38, metalness: 0.45 })]));
    // Overhead LED lane status fascia: OUT lanes (left) + IN lanes (right)
    const ledCv = document.createElement('canvas');
    ledCv.width = 1024;
    ledCv.height = 64;
    const lx2d = ledCv.getContext('2d')!;
    lx2d.fillStyle = '#0c1320';
    lx2d.fillRect(0, 0, 1024, 64);
    lx2d.fillStyle = '#e7cf7f';
    lx2d.fillRect((1024 * half) / n - 2, 6, 4, 52); // divider between OUT and IN
    lx2d.font = '800 30px "Big Shoulders Display", Impact, sans-serif';
    lx2d.textAlign = 'center';
    lx2d.textBaseline = 'middle';
    const slotW = 1024 / n;
    const fs = n > 8 ? 17 : n > 6 ? 24 : 30;
    lx2d.font = `800 ${fs}px "Big Shoulders Display", Impact, sans-serif`;
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * slotW;
      const isIn = i >= half;
      const open = i >= 1 && i <= n - 2;
      // left → right: OUT 01 … OUT `out`, then IN (n - out) … IN 01 (IN 01 is the outermost lane on the right)
      const label = isIn ? `IN ${String(n - i).padStart(2, '0')}` : `OUT ${String(i + 1).padStart(2, '0')}`;
      lx2d.fillStyle = '#182438';
      lx2d.fillRect(cx - slotW * 0.41, 8, slotW * 0.82, 48);
      lx2d.fillStyle = isIn ? '#e7cf7f' : '#c6d6ee';
      lx2d.fillText(label, cx - slotW * 0.11, 33);
      lx2d.fillStyle = open ? (isIn ? '#39e67c' : '#ffae38') : '#ff4d42';
      lx2d.fillText(open ? (isIn ? '▼' : '▲') : '✕', cx + slotW * 0.27, 33);
    }
    const ledTex = new THREE.CanvasTexture(ledCv);
    ledTex.colorSpace = THREE.SRGBColorSpace;
    ledTex.anisotropy = 4;
    const ledMat = new THREE.MeshStandardMaterial({ map: ledTex, emissiveMap: ledTex, emissive: '#ffffff', emissiveIntensity: 0.95, roughness: 0.4 });
    const ledBar = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 0.58), ledMat);
    ledBar.position.set(0, WING.ledTop - 0.29, 63.54);
    g.add(ledBar);
    // name board on the canopy
    const board = textTexture(title, 1024, 96, C.night, C.sand);
    const boardMat = new THREE.MeshStandardMaterial({ map: board, emissiveMap: board, emissive: '#ffffff', emissiveIntensity: 0.4, roughness: 0.55 });
    const navy = std(C.night);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.9, 0.12), [navy, navy, navy, navy, boardMat, boardMat]);
    // the name board stands on the low centre of the wing, between the raised halves
    sign.position.set(0, WING.under(0) + WING.thick(0) + 0.46, 63.1);
    sign.castShadow = true;
    g.add(sign);
    return g;
  }

  /** Land-side row behind berth 4 (office, L-shaped workers' house, technical house), substation & perimeter fence. */
  private buildings() {
    const g = new THREE.Group();
    // administration building
    const office = windowTexture(14, 5, '#e4e6e9', '#33404f', 0.22);
    const wall = new THREE.MeshStandardMaterial({ map: office.map, emissiveMap: office.glow, emissive: '#ffd08a', emissiveIntensity: 0.55, roughness: 0.42, metalness: 0.15 });
    const roof = std('#9aa1ab');
    const adm = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 4.4), [wall, wall, roof, roof, wall, wall]);
    adm.position.set(16, GROUND + 1.1, 62);
    adm.castShadow = adm.receiveShadow = true;
    g.add(adm);
    // illuminated HTIT rooftop sign on the admin building
    const roofSignTex = textTexture('HTIT', 256, 80, C.night, C.sand);
    const roofSignMat = new THREE.MeshStandardMaterial({ map: roofSignTex, emissiveMap: roofSignTex, emissive: '#ffffff', emissiveIntensity: 0.45, roughness: 0.5 });
    const navy = std(C.night);
    const roofSign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 0.1), [navy, navy, navy, navy, roofSignMat, roofSignMat]);
    roofSign.position.set(16, GROUND + 2.65, 59.95);
    g.add(roofSign);
    const P = new Parts();
    // 0 white, 1 glass, 2 blue roof/solar, 3 grey wall, 4 dark door/mullion, 5 plant grey, 6 red, 7 yellow safety
    // admin rooftop parapet + glass lobby vestibule with dark aluminium mullions + solar array
    P.box(0, 9.2, 0.16, 0.14, 16, GROUND + 2.26, 59.82);
    P.box(0, 9.2, 0.16, 0.14, 16, GROUND + 2.26, 64.18);
    P.box(1, 3, 0.9, 0.9, 16, GROUND + 0.45, 59.5); // glass lobby
    for (const mx of [14.9, 15.6, 16.4, 17.1]) P.box(4, 0.04, 0.92, 0.04, mx, GROUND + 0.45, 59.04);
    P.box(0, 3.6, 0.12, 1.35, 16, GROUND + 0.96, 59.45); // entrance awning
    P.box(5, 1.6, 0.4, 1.2, 13.8, GROUND + 2.4, 62.6); // rooftop HVAC plant
    P.box(5, 0.8, 0.3, 0.8, 18.4, GROUND + 2.35, 61.4);
    // rooftop solar panel banks
    for (let sx = 16.2; sx <= 19.2; sx += 1.0) P.box(2, 0.82, 0.05, 1.25, sx, GROUND + 2.3, 62.9);
    for (const [fi, fx] of [14.6, 16, 17.4].entries()) {
      P.cyl(0, 0.025, 1.8, fx, GROUND + 0.9, 58.6, 'y', 6); // flag poles
      P.box(fi === 1 ? 6 : 2, 0.44, 0.28, 0.02, fx + 0.23, GROUND + 1.62, 58.6);
    }
    // technical house: maintenance hall behind berth 4, bay doors facing the yard
    const tx = 34;
    P.box(3, 10, 1.6, 6, tx, GROUND + 0.8, 61.2);
    for (const dx of [-3, 0, 3]) {
      P.box(4, 2.2, 1.2, 0.05, tx + dx, GROUND + 0.6, 58.18);
      for (const bx of [-1.25, 1.25]) P.cyl(7, 0.04, 0.32, tx + dx + bx, GROUND + 0.16, 58.05, 'y', 6);
    }
    // substation + transformer cooling bays, in the strip between the main gate and Smart Gate 2
    P.box(3, 2.2, 1.0, 3, -15.3, GROUND + 0.5, 59.4);
    for (let i = 0; i < 4; i++) {
      P.box(5, 0.5, 0.6, 0.5, -15.3, GROUND + 0.3, 61.8 + i * 0.8);
      P.cyl(4, 0.04, 0.28, -15.3, GROUND + 0.74, 61.8 + i * 0.8, 'y', 6); // bushings
    }
    // terminal perimeter security fence along the landside boundary (leaving both gate plazas open)
    for (const [x0, x1] of [[-17.8, -12.5], [12.5, 41.5]] as const) {
      P.box(5, x1 - x0, 0.05, 0.04, (x0 + x1) / 2, GROUND + 0.52, 66.2);
      P.box(5, x1 - x0, 0.05, 0.04, (x0 + x1) / 2, GROUND + 0.24, 66.2);
      for (let fx = x0; fx <= x1; fx += 2.2) P.box(4, 0.04, 0.6, 0.04, fx, GROUND + 0.3, 66.2);
    }
    g.add(
      P.mesh([
        std('#e6e8eb', { roughness: 0.48 }),
        std(C.glass, { roughness: 0.1, metalness: 0.35, emissive: '#ffcf7a', emissiveIntensity: 0.18 }),
        std('#234a8a', { roughness: 0.32, metalness: 0.4 }),
        std('#c9cdd2', { roughness: 0.68 }),
        std('#2a2f36', { roughness: 0.75 }),
        std('#8a9099', { roughness: 0.48, metalness: 0.35 }),
        std('#d8322a', { roughness: 0.65 }),
        std('#f0b830', { roughness: 0.5 }),
      ]),
    );
    const gable = new THREE.Shape();
    gable.moveTo(-3.15, 0);
    gable.lineTo(0, 0.92);
    gable.lineTo(3.15, 0);
    gable.lineTo(-3.15, 0);
    const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: 10.4, bevelEnabled: false });
    roofGeo.rotateY(Math.PI / 2);
    const gableRoof = new THREE.Mesh(roofGeo, std('#406ab3', { roughness: 0.48, metalness: 0.35 }));
    gableRoof.position.set(tx - 5.2, GROUND + 1.6, 61.2);
    gableRoof.castShadow = gableRoof.receiveShadow = true;
    g.add(gableRoof);
    // workers' house: L-shaped three-storey block between the office and the technical house —
    // a long wing along the yard front, a short wing reaching back on the technical-house side,
    // so the right angle sits in the seaward corner of the footprint facing the yard gate
    const dorm = std('#d9d4c8', { roughness: 0.6 });
    const wing = (x0: number, x1: number, z0: number, z1: number, seed: number) => {
      const w = x1 - x0,
        d = z1 - z0,
        h = 1.35;
      const long = windowTexture(Math.round(w * 2), 3, '#e9e4d8', '#33404f', 0.3 + seed * 0.05);
      const short = windowTexture(Math.round(d * 2), 3, '#e9e4d8', '#33404f', 0.3 + seed * 0.05);
      const face = (t: typeof long) => new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.glow, emissive: '#ffd08a', emissiveIntensity: 0.5, roughness: 0.5 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [face(short), face(short), dorm, dorm, face(long), face(long)]);
      m.position.set((x0 + x1) / 2, GROUND + h / 2, (z0 + z1) / 2);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
    wing(22, 28, 58.4, 60.6, 0);
    wing(25.8, 28, 60.6, 64.6, 1);
    const W = new Parts();
    // 0 parapet, 1 roof plant, 2 entrance canopy
    W.box(0, 6.1, 0.12, 0.1, 25, GROUND + 1.41, 60.6);
    W.box(0, 6.1, 0.12, 0.1, 25, GROUND + 1.41, 58.4);
    W.box(0, 0.1, 0.12, 6.2, 28, GROUND + 1.41, 61.5);
    W.box(0, 0.1, 0.12, 4, 25.8, GROUND + 1.41, 62.6);
    W.box(0, 2.2, 0.12, 0.1, 26.9, GROUND + 1.41, 64.6);
    W.box(1, 1.2, 0.3, 0.8, 24, GROUND + 1.5, 59.5);
    W.box(1, 0.8, 0.3, 0.8, 26.9, GROUND + 1.5, 63);
    W.box(2, 1.6, 0.06, 0.8, 24.2, GROUND + 0.62, 61);
    g.add(W.mesh([std('#c4beb0', { roughness: 0.6 }), std('#8a9099', { roughness: 0.48, metalness: 0.35 }), std('#406ab3', { roughness: 0.48 })]));
    return g;
  }

  private trees() {
    const pts: THREE.Vector3[] = [];
    for (const [x0, x1] of [[-41.5, -39], [-14, -13], [13.5, 41.5]]) for (let x = x0; x < x1; x += 1.6) pts.push(v3(x + rand() * 0.4, GROUND, 67.2));
    for (let z = 74; z < 190; z += 3.2) for (const sx of [-1, 1]) pts.push(v3(sx * (6.4 + rand() * 0.6), 0.25, z));
    const scatter = this.lite ? 90 : 220;
    for (let i = 0; i < scatter; i++) {
      const x = -260 + rand() * 480,
        z = 80 + rand() * 150;
      if (Math.abs(x) < 9) continue;
      pts.push(v3(x, 0.25, z));
    }
    // Multi-part vertex-colored tree (tapered trunk + 3 overlapping canopy crowns) in one InstancedMesh
    const geo = mergeGeometries([
      paint(new THREE.CylinderGeometry(0.055, 0.09, 0.55, 6).toNonIndexed().translate(0, 0.275, 0), '#6d503a'),
      paint(new THREE.IcosahedronGeometry(0.46, 0).translate(0, 0.72, 0), '#567844'),
      paint(new THREE.IcosahedronGeometry(0.36, 0).translate(0.18, 0.94, 0.1), '#668a4f'),
      paint(new THREE.IcosahedronGeometry(0.34, 0).translate(-0.16, 0.88, -0.12), '#4c6d3c'),
    ])!;
    const im = new THREE.InstancedMesh(geo, std('#ffffff', { vertexColors: true, roughness: 0.92 }), pts.length);
    const col = new THREE.Color();
    const sc = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    pts.forEach((p, i) => {
      const s = 0.75 + rand() * 0.65;
      this.tmpQ.setFromAxisAngle(up, rand() * Math.PI * 2);
      this.tmpM.compose(p, this.tmpQ, sc.set(s, s * (0.9 + rand() * 0.35), s));
      im.setMatrixAt(i, this.tmpM);
      im.setColorAt(i, col.setHSL(0.28 + rand() * 0.05, 0.14, 0.82 + rand() * 0.2));
    });
    im.castShadow = im.receiveShadow = true;
    return im;
  }

  /** High-mast floodlights over both terminals. */
  private lights() {
    const pole = new THREE.CylinderGeometry(0.05, 0.08, 4.6, 8).translate(0, GROUND + 2.3, 0);
    const head = mergeGeometries([
      new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12).translate(0, GROUND + 4.62, 0),
      new THREE.BoxGeometry(0.36, 0.07, 0.09).translate(0, GROUND + 4.67, 0),
      new THREE.BoxGeometry(0.09, 0.07, 0.36).translate(0, GROUND + 4.67, 0),
    ])!;
    const spots: [number, number][] = [];
    for (let x = -34; x <= 38; x += 12.5) for (const z of [laneZ(0), laneZ(6), laneZ(12), 54]) spots.push([x, z]);
    for (let x = -118; x <= -50; x += 17) for (const z of [12, 32, 52]) spots.push([x, z]);
    const poles = new THREE.InstancedMesh(pole, std('#8a9099', { metalness: 0.3, roughness: 0.4 }), spots.length);
    const heads = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffe2a0', emissiveIntensity: 1.1 }), spots.length);
    spots.forEach(([x, z], k) => {
      this.tmpM.compose(this.tmpV.set(x, 0, z), this.tmpQ.identity(), this.tmpS);
      poles.setMatrixAt(k, this.tmpM);
      heads.setMatrixAt(k, this.tmpM);
    });
    poles.castShadow = true;
    const g = new THREE.Group();
    g.add(poles, heads);
    return g;
  }

  /* ------------------------------------------------------------------ measured markers + labels */
  private buildMarkers(labels: SceneLabels) {
    const mat = () => new THREE.MeshBasicMaterial({ color: C.sand, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const bar = (x0: number, x1: number, y: number, z: number) => {
      const m = mat();
      const g = new THREE.Group();
      const len = x1 - x0;
      const line = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.07), m);
      line.position.set((x0 + x1) / 2, y, z);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.2, 0.07), m);
      t1.position.set(x0, y, z);
      const t2 = t1.clone();
      t2.position.x = x1;
      g.add(line, t1, t2);
      this.scene.add(g);
      return [line, t1, t2];
    };
    const rect = (x0: number, z0: number, x1: number, z1: number, y: number) => {
      const m = mat();
      const meshes: THREE.Mesh[] = [];
      const seg = (len: number, x: number, z: number, rot: number) => {
        const s = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.12), m);
        s.position.set(x, y, z);
        s.rotation.y = rot;
        this.scene.add(s);
        meshes.push(s);
      };
      seg(x1 - x0, (x0 + x1) / 2, z0, 0);
      seg(x1 - x0, (x0 + x1) / 2, z1, 0);
      seg(z1 - z0, x0, (z0 + z1) / 2, Math.PI / 2);
      seg(z1 - z0, x1, (z0 + z1) / 2, Math.PI / 2);
      return meshes;
    };
    const label = (text: string, x: number, y: number, z: number) => {
      const el = document.createElement('div');
      el.className = 'scene-label';
      el.textContent = text;
      const o = new CSS2DObject(el);
      o.position.set(x, y, z);
      this.scene.add(o);
      return o;
    };
    this.markers.push({ key: 'quay', center: 1, mesh: bar(-37.5, 37.5, 1.2, -0.25), label: label(labels.quay, -31, 2.2, -0.25) });
    this.markers.push({ key: 'dwt', center: 1, mesh: [], label: label(labels.dwt, 13, 6.4, -2.6) });
    this.markers.push({ key: 'yard', center: 3, mesh: rect(-41.5, 0.3, 41.5, 67.5, 1.1), label: label(labels.yard, 4, 2.2, 30) });
    // the barge berth runs along the end face (z), so the bar is turned a quarter round about its midpoint
    const bargeBar = bar(-7.5, 7.5, 1.15, 0);
    bargeBar[0].parent!.rotation.y = Math.PI / 2;
    bargeBar[0].parent!.position.set(42.25, 0, 14);
    this.markers.push({ key: 'barge', center: 2, mesh: bargeBar, label: label(labels.barge, 42.25, 2, 14) });
    this.markers.push({ key: 'gate', center: 4, mesh: [], label: label(labels.gate, -8, 6.2, 61) });
  }

  private updateMarkers(p: number) {
    for (const m of this.markers) {
      const d = Math.abs(p * 4 - m.center);
      const o = THREE.MathUtils.clamp(1 - (d - 0.25) / 0.35, 0, 1) * (this.intro >= 1 ? 1 : 0);
      m.mesh.forEach((x) => ((x.material as THREE.MeshBasicMaterial).opacity = o * 0.95));
      m.label.element.style.opacity = String(o);
      m.label.visible = o > 0.01;
    }
  }

  /* ------------------------------------------------------------------ camera + loop */
  /** progress 0..1 → camera pose; the camera rests at each station for part of each segment. */
  private stationEase(p: number) {
    const n = this.poses.length - 1;
    const x = THREE.MathUtils.clamp(p, 0, 1) * n;
    const i = Math.min(Math.floor(x), n - 1);
    const f = x - i;
    const hold = 0.16;
    const g = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((f - hold) / (1 - 2 * hold), 0, 1), 0, 1);
    return (i + g) / n;
  }

  applyCamera(p: number) {
    const u = this.stationEase(p);
    const pos = this.posCurve.getPoint(u);
    const tgt = this.tgtCurve.getPoint(u);
    if (this.intro < 1) {
      const k = easeOutCubic(this.intro);
      pos.lerpVectors(this.introFrom.pos, pos, k);
      tgt.lerpVectors(this.introFrom.target, tgt, k);
    }
    // a little idle drift so the scene breathes even when not scrolling
    if (!this.still) {
      const t = this.timer.getElapsed();
      pos.x += Math.sin(t * 0.18) * 0.6;
      pos.y += Math.sin(t * 0.23) * 0.25;
    }
    this.camera.position.copy(pos);
    this.camera.lookAt(tgt);
    this.updateMarkers(p);
  }

  resize(draw = true) {
    const w = this.host.clientWidth,
      h = this.host.clientHeight;
    this.renderer.setSize(w, h, false);
    this.labelRenderer.setSize(w, h);
    this.camera.aspect = w / h;
    // keep the terminal in frame on tall (portrait) screens
    this.camera.fov = w / h < 0.8 ? 58 : w / h < 1.2 ? 48 : 38;
    this.camera.updateProjectionMatrix();
    if (draw && !this.running) this.render();
  }

  /** One frame. Called from the shared GSAP ticker so scroll, ScrollTrigger and the camera agree. */
  frame = (_time: number, deltaMs: number) => {
    if (!this.running) return;
    this.timer.update();
    const t = this.timer.getElapsed();
    const dt = Math.min(deltaMs, 100) / 1000;
    this.adaptResolution(deltaMs);
    // ease the camera toward the scroll position: wheel steps and touch flicks read as one glide
    this.progress += (this.target - this.progress) * (1 - Math.exp(-dt * 7));
    if (Math.abs(this.target - this.progress) < 1e-5) this.progress = this.target;
    this.waterMat.uniforms.uTime.value = t;
    this.trolleys.forEach((tr) => {
      // trolley shuttles between its ship bay (seaZ) and the truck lane under the portal (z 2.6);
      // the spreader drops onto the deck stack at sea and down to truck height on the apron
      const a = t * 0.35 + tr.phase;
      const s = Math.sin(a);
      tr.group.position.z = THREE.MathUtils.lerp(tr.seaZ, 2.6, (s + 1) / 2);
      const drop = Math.pow(Math.abs(s), 10) * (s > 0 ? 5.7 : tr.seaDrop);
      const cableLen = 1.0 + drop;
      tr.cables.scale.y = cableLen; // unit-length cables hang from y = 0 down to y = -1
      tr.spreader.position.y = -cableLen - 0.04;
      tr.box.position.y = -cableLen - 0.2;
      tr.box.visible = Math.cos(a) > 0; // laden while travelling ship → apron (discharge)
    });
    this.updateTrucks(t);
    this.updateRTGs(t);
    this.tugs.forEach((tg) => {
      tg.obj.position.y = Math.sin(t * 1.1 + tg.phase) * 0.06;
      tg.obj.rotation.z = Math.sin(t * 0.9 + tg.phase) * 0.025;
      tg.obj.position.x = tg.x0 + Math.sin(t * 0.05 + tg.phase) * tg.sway;
    });
    this.buoys.forEach((b) => {
      b.obj.position.y = Math.sin(t * 1.3 + b.phase) * 0.08 - 0.05;
      b.obj.rotation.x = Math.sin(t * 1.1 + b.phase) * 0.08;
      b.obj.rotation.z = Math.cos(t * 0.9 + b.phase) * 0.08;
    });
    this.applyCamera(this.progress);
    this.render();
  };

  /**
   * Lower the render resolution when frames run long (under ~42 fps), raise it again while frames hold
   * vsync. A level that had to be left is never retried, so the canvas does not flicker between two.
   * On a 1x screen there is nothing to lower: prMin is the native resolution.
   */
  private adaptResolution(deltaMs: number) {
    if (deltaMs <= 0 || deltaMs > 250) return; // tab switch or first frame
    this.frameAvg += (deltaMs - this.frameAvg) * 0.08;
    this.sinceAdapt += deltaMs;
    let next = this.pr;
    if (this.sinceAdapt > 1500 && this.frameAvg > 24 && this.pr > this.prMin) {
      next = Math.max(this.prMin, this.pr - 0.25);
      this.prCap = next;
    } else if (this.sinceAdapt > 4000 && this.frameAvg < 17.5) next = Math.min(this.prCap, this.pr + 0.25);
    if (next !== this.pr) {
      this.pr = next;
      this.sinceAdapt = 0;
      this.frameAvg = 16;
      this.renderer.setPixelRatio(next);
      this.renderer.setSize(this.host.clientWidth, this.host.clientHeight, false);
    } else if (this.sinceAdapt > 4000) this.sinceAdapt = 1000;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }

  start() {
    if (this.still) return;
    this.running = true;
  }

  stop() {
    this.running = false;
  }

  /** Scroll position 0..1. While running the camera eases toward it; otherwise it jumps there. */
  setProgress(p: number, immediate = false) {
    this.target = p;
    if (immediate || !this.running) {
      this.progress = p;
      this.applyCamera(p);
      this.render();
    }
  }
}

/* ------------------------------------------------------------------ helpers */
/**
 * The HTIT yard: two block lines of 14 — A1–A14 behind berth 3 (-x), B1–B14 behind berth 4 (+x) —
 * numbered from the quay inland, with a central spine lane (x ∈ [-1.5, 1.5]) up to the main gate.
 */
const YARD = { z0: 9, pitch: 3, depth: 1.8, rows: 14 };
/** Centre of the traffic lane in front of yard row k (k = rows is the lane behind the last row). */
const laneZ = (k: number) => YARD.z0 - (YARD.pitch - YARD.depth) / 2 + k * YARD.pitch;

/**
 * Smart gate canopy as a gull wing (gate-local x, centred on 0): soffit height, thickness and half-depth
 * at x. The soffit sits at 3.3 over the centre and rises 1.15 toward the 11.8-unit tips.
 */
const WING = {
  half: 11.8,
  cz: 61,
  ledTop: 3.22,
  under: (x: number) => 3.3 + 1.15 * Math.pow(Math.min(1, Math.abs(x) / 11.8), 2.3),
  thick: (x: number) => 0.36 - 0.22 * Math.pow(Math.min(1, Math.abs(x) / 11.8), 1.4),
  depth: (x: number) => 2.6 - 0.55 * Math.pow(Math.min(1, Math.abs(x) / 11.8), 2.5),
};

/**
 * A slab swept along x ∈ [-half, half]: bottom/top heights and back/front z are functions of x. Each face
 * is its own strip so the curve shades smoothly along x while the long edges stay crisp.
 */
function wingSlab(half: number, bottom: (x: number) => number, top: (x: number) => number, back: (x: number) => number, front: (x: number) => number, seg = 48) {
  const pos: number[] = [];
  const idx: number[] = [];
  // one strip = two rails of (seg + 1) points; quads wound counter-clockwise seen from outside
  const strip = (a: (x: number) => THREE.Vector3, b: (x: number) => THREE.Vector3) => {
    const base = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const x = -half + (2 * half * i) / seg;
      const pa = a(x),
        pb = b(x);
      pos.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    }
    for (let i = 0; i < seg; i++) {
      const r = base + i * 2;
      idx.push(r, r + 1, r + 3, r, r + 3, r + 2);
    }
  };
  const tb = (x: number) => v3(x, top(x), back(x)),
    tf = (x: number) => v3(x, top(x), front(x)),
    bb = (x: number) => v3(x, bottom(x), back(x)),
    bf = (x: number) => v3(x, bottom(x), front(x));
  strip(tb, tf); // top, facing +y
  strip(bf, bb); // soffit, facing -y
  strip(tf, bf); // front edge, facing +z
  strip(bb, tb); // back edge, facing -z
  // tip caps
  for (const [x, flip] of [
    [-half, false],
    [half, true],
  ] as const) {
    const base = pos.length / 3;
    for (const p of [bb(x), bf(x), tf(x), tb(x)]) pos.push(p.x, p.y, p.z);
    if (flip) idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function yardBlocks(): Block[] {
  const out: Block[] = [];
  const lines = [
    { name: 'A', x0: -37, x1: -1.5 },
    { name: 'B', x0: 1.5, x1: 36 },
  ];
  for (let row = 0; row < YARD.rows; row++) {
    const z0 = YARD.z0 + row * YARD.pitch;
    for (const l of lines)
      out.push({ x0: l.x0, x1: l.x1, z0, z1: z0 + YARD.depth, reefer: l.name === 'A' && row >= 11, name: `${l.name}${row + 1}` });
  }
  return out;
}

function neighbourBlocks(): Block[] {
  const out: Block[] = [];
  for (let z = 10; z < 50; z += 3.6)
    for (const [x0, x1] of [
      [-121, -99],
      [-96, -73],
      [-70, -46],
    ])
      out.push({ x0, x1, z0: z, z1: z + 1.95 });
  return out;
}

/** Facade with window rows; `glow` is black except for the lit windows (used as emissive map). */
function windowTexture(cols: number, rows: number, wall: string, glass: string, lit: number) {
  const r = mulberry32(cols * 31 + rows);
  const make = () => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    return cv;
  };
  const a = make(),
    b = make();
  const x = a.getContext('2d')!,
    y = b.getContext('2d')!;
  x.fillStyle = wall;
  x.fillRect(0, 0, 256, 256);
  y.fillStyle = '#000';
  y.fillRect(0, 0, 256, 256);
  const cw = 256 / cols,
    rh = 256 / rows;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const on = r() < lit;
      x.fillStyle = on ? '#ffd99a' : glass;
      const px = j * cw + cw * 0.14,
        py = i * rh + rh * 0.28;
      x.fillRect(px, py, cw * 0.72, rh * 0.46);
      if (on) {
        y.fillStyle = '#ffffff';
        y.fillRect(px, py, cw * 0.72, rh * 0.46);
      }
    }
  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: tex(a), glow: tex(b) };
}

function textTexture(text: string, w: number, h: number, bg: string, fg: string) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    x.fillStyle = fg;
    x.font = `800 ${Math.round(h * 0.7)}px "Big Shoulders Display", Impact, sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, w / 2, h * 0.54);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return tex;
}

/** Two-line livery plate: vessel name over a smaller type line, both centred. */
function multiLineTextTexture(name: string, type: string, w: number, h: number, bg: string, fg: string) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    x.fillStyle = fg;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `800 ${Math.round(h * 0.7)}px "Big Shoulders Display", Impact, sans-serif`;
    x.fillText(name, w / 2, h * 0.36);
    x.font = `700 ${Math.round(h * 0.28)}px "Big Shoulders Display", Impact, sans-serif`;
    x.fillText(type, w / 2, h * 0.8);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return tex;
}

function cloudTexture() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 96;
  const x = cv.getContext('2d')!;
  const r = mulberry32(11);
  for (let i = 0; i < 26; i++) {
    const cx = 40 + r() * 176,
      cy = 40 + r() * 26,
      rad = 14 + r() * 26;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 96);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Wake: bright at the stern (u = 1), fading out behind. */
function foamTexture() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 32;
  const x = cv.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,0.85)');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(0, 2);
  x.lineTo(128, 10);
  x.lineTo(128, 22);
  x.lineTo(0, 30);
  x.closePath();
  x.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Bakes a flat vertex colour into a geometry (for instanced meshes that need several colours). */
function paint(g: THREE.BufferGeometry, hex: string) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Give the browser a chance to paint and handle input between build slices. */
function yieldToMain() {
  const sched = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (sched?.yield) return sched.yield();
  return new Promise<void>((r) => setTimeout(r, 0));
}

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
