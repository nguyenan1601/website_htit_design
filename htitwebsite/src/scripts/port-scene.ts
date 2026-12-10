/**
 * HTIT terminal — procedural Three.js scene for the home hero.
 * Scale: 1 unit = 10 m. Quay edge on z = 0, sea is z < 0, terminal land z > 0, ground top at y = 0.5.
 * Plan as the layout drawing reads (land at the top, sea at the bottom — the view from the sea), left → right = +x → -x:
 *   barge berth 150 m -> along the end face x = 42, z ∈ [2, 26]  (Xà Lan, beside berth 4)
 *   berth 4           -> x ∈ [0, 37.5]    (MSC KALINA, the only vessel alongside)
 *   berth 3           -> x ∈ [-37.5, 0]   (a small ZIM feeder worked by the other two cranes)
 *   land-side row     -> technical house, workers' house (L), office, Smart Gate A (x = 0, 12 lanes: 4 out + 8 in), Smart Gate B (x = -30, 6 lanes, at the far west corner of the land side)
 *   47 ha             -> yard + apron behind the quay; blocks A1–A14 (berth 3 side) and B1–B14 (berth 4 side)
 *   6 STS cranes, 24 E-RTG, 50 terminal trucks — the real equipment list.
 * The neighbouring terminal (berths 1 & 2) sits beyond berth 3, west of x = -42, for context, drawn with less detail.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export type Pose = { pos: THREE.Vector3; target: THREE.Vector3 };
export type SceneLabelSpec = string | { k: string; v: string };
export type SceneLabels = Record<'quay' | 'dwt' | 'yard' | 'barge' | 'gate', SceneLabelSpec>;
export type ShiftMode = 'day' | 'night';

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
  hull: '#171b24',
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
/** X positions of the 6 active HTIT STS cranes (STS-01..02 at berth 3, STS-03..06 at berth 4). */
const STS_XS = [-30, -24, 8, 15, 22, 29] as const;
const CONTAINER_COLORS = ['#b8432c', '#c96b2c', '#2f6e9e', '#d9a43a', '#e5e2da', '#3e7f6a', '#7a2f2a', '#5b6f8c', '#9c9a92', '#1f4f7a'];
/** The MSC vessel carries warm and neutral boxes only — no green or blue containers. */
const VESSEL_CONTAINER_COLORS = ['#c09a43', '#d0aa4e', '#87372f', '#b88335', '#ddd8ca', '#69322e', '#c09a43'];
const ZIM_CONTAINER_COLORS = ['#71352f', '#8d4437', '#71352f', '#334d63', '#49647a', '#d8d7ce', '#d8d7ce', '#2b638b'];
const SUN_DIR = new THREE.Vector3(-80, 45, -60).normalize();
/** The painted sky; the water samples the same gradient along its reflected rays. */
// Crisp late-morning sky (default day shift) & deep HTIT Night Harbour (24/7 night shift)
const SKY = {
  top: '#1f56b0',
  mid: '#629ee6',
  horizon: '#f0e5cd',
  haze: '#c5daf0',
  sun: new THREE.Vector3(-0.8, 0.14, -0.58).normalize(),
};
const SKY_NIGHT = {
  top: '#020b1f',
  mid: '#05193d',
  horizon: '#122f5e',
  haze: '#071b3e',
};
const WATER_PAL = {
  day: {
    deep: new THREE.Color('#0a3750'),
    body: new THREE.Color('#216b87'),
    scatter: new THREE.Color('#379d9f'),
    sun: new THREE.Color('#ffd49a'),
  },
  night: {
    deep: new THREE.Color('#020c1c'),
    body: new THREE.Color('#061d38'),
    scatter: new THREE.Color('#133a5c'),
    sun: new THREE.Color('#b6d0f5'),
  },
};
const LIGHT_PAL = {
  day: {
    hemiSky: new THREE.Color('#dce9fc'),
    hemiGround: new THREE.Color('#4f5966'),
    sun: new THREE.Color('#ffe0ad'),
    fill: new THREE.Color('#afc7ee'),
    haze: new THREE.Color(SKY.haze),
    skyTop: new THREE.Color(SKY.top),
    skyMid: new THREE.Color(SKY.mid),
    skyHor: new THREE.Color(SKY.horizon),
  },
  night: {
    hemiSky: new THREE.Color('#2e5394'),
    hemiGround: new THREE.Color('#0e1c32'),
    sun: new THREE.Color('#b8d2fa'),
    fill: new THREE.Color('#e7cf7f'),
    haze: new THREE.Color(SKY_NIGHT.haze),
    skyTop: new THREE.Color(SKY_NIGHT.top),
    skyMid: new THREE.Color(SKY_NIGHT.mid),
    skyHor: new THREE.Color(SKY_NIGHT.horizon),
  },
};
const GROUND = 0.5;

const rand = mulberry32(20250405); // first vessel call is the main MSC KALINA
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Stack = {
  x: number;
  z: number;
  y0: number;
  tiers: number;
  /** Bottom tiers fully enclosed on all 4 sides + top; skipped to avoid drawing invisible interior boxes. */
  minTier?: number;
  twenty?: boolean;
  color?: string;
};
type Block = {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  reefer?: boolean;
  name?: string;
};
type VesselOptions = {
  name?: string;
  scale?: number;
  palette?: readonly string[];
  zim?: boolean;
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
    const mergedBySlot = keys.map((k) => {
      const list = this.lists.get(k)!;
      const m = mergeGeometries(list)!;
      for (const g of list) g.dispose();
      return m;
    });
    const all = mergeGeometries(mergedBySlot, true)!;
    for (const m of mergedBySlot) m.dispose();
    all.groups.forEach((g, i) => (g.materialIndex = keys[i]));
    this.lists.clear();
    return all;
  }
  mesh(materials: THREE.Material[], shadows = true) {
    const m = new THREE.Mesh(this.geometry(), materials);
    m.castShadow = m.receiveShadow = shadows;
    return m;
  }
}

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
/** Lightweight matte material (no GGX specular/PMREM lookup) for distant or purely matte surfaces. */
const lam = (color: string, o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...o });

export class PortScene {
  renderer: THREE.WebGLRenderer;
  labelRenderer: CSS2DRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  timer = new THREE.Timer();
  poses: Pose[];
  private posCurve: THREE.CatmullRomCurve3;
  private tgtCurve: THREE.CatmullRomCurve3;
  private skyMat!: THREE.ShaderMaterial;
  private waterMat!: THREE.ShaderMaterial;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private fogExp!: THREE.FogExp2;
  private nightGlows: {
    mat: THREE.MeshStandardMaterial;
    day: number;
    night: number;
  }[] = [];
  private beaconMat = new THREE.MeshBasicMaterial({ color: '#ff3b2f' });
  private beaconColor = new THREE.Color();
  private floodPoints: THREE.Points | null = null;
  private floodMat: THREE.PointsMaterial | null = null;
  /** night-only pinpoint lights (quay lamps, bridge, crane beacons, far shore): opacity peak per layer */
  private nightPoints: {
    pts: THREE.Points;
    mat: THREE.PointsMaterial;
    peak: number;
  }[] = [];
  private localLights: { light: THREE.PointLight; night: number }[] = [];
  private stsFloodPoints: THREE.Points | null = null;
  private stsFloodMat: THREE.PointsMaterial | null = null;
  private craneDynPoints: THREE.Points | null = null;
  private craneDynMat: THREE.PointsMaterial | null = null;
  private craneDynPos: Float32Array | null = null;
  private craneCorePoints: THREE.Points | null = null;
  private craneCoreMat: THREE.PointsMaterial | null = null;
  private craneCorePos: Float32Array | null = null;
  private craneCoreDynOffset = 0;
  private stsPools: THREE.Mesh | null = null;
  private stsPoolMat: THREE.MeshBasicMaterial | null = null;
  private rtgPools: THREE.InstancedMesh | null = null;
  private rtgPoolMat: THREE.MeshBasicMaterial | null = null;
  private stsBeams: THREE.Mesh | null = null;
  private stsBeamMat: THREE.ShaderMaterial | null = null;
  private rtgBeams: THREE.InstancedMesh | null = null;
  private rtgBeamMat: THREE.ShaderMaterial | null = null;
  private cloudMat: THREE.MeshBasicMaterial | null = null;
  private cloudGroup: THREE.Group | null = null;
  private radars: THREE.Object3D[] = [];
  private containerMat!: THREE.MeshStandardMaterial;
  private neighbourContainerMat!: THREE.MeshLambertMaterial;
  private containerGeo5!: THREE.BufferGeometry;
  private containerGeo6!: THREE.BufferGeometry;
  private trolleyBodies: THREE.InstancedMesh | null = null;
  private trolleyCables: THREE.InstancedMesh | null = null;
  private trolleySpreaders: THREE.InstancedMesh | null = null;
  private trolleyBoxes: THREE.InstancedMesh | null = null;
  private trolleys: {
    x: number;
    z: number;
    phase: number;
    seaZ: number;
    seaDrop: number;
  }[] = [];
  private trucks!: THREE.InstancedMesh;
  private truckBoxes!: THREE.InstancedMesh;
  private truckLaden: boolean[] = [];
  private truckPaths: { lut: Float32Array; samples: number; speed: number }[] = [];
  private rtgs!: THREE.InstancedMesh;
  private rtgData: { x0: number; z: number; range: number; phase: number }[] = [];
  private activeRtgCount = 0;
  private tugs: {
    obj: THREE.Group;
    x0: number;
    sway: number;
    phase: number;
  }[] = [];
  private buoyCans: THREE.InstancedMesh | null = null;
  private buoyCones: THREE.InstancedMesh | null = null;
  private buoyData: {
    x: number;
    z: number;
    side: 0 | 1;
    idx: number;
    phase: number;
  }[] = [];
  private markers: {
    mesh: THREE.Mesh[];
    label: CSS2DObject;
    key: keyof SceneLabels;
    center: number;
    lastO: number;
    lastVis: boolean;
  }[] = [];
  private nightBuffersDirty = false;
  private anyLabelVisible = false;
  private running = false;
  private lite: boolean;
  private still: boolean;
  private labels: SceneLabels;
  /** scroll progress the camera is easing toward; `progress` is where it is now */
  private target = 0;
  progress = 0;
  intro = 1;
  /** 24/7 lighting shift: 0 = crisp day, 1 = night harbour floodlights */
  private shiftMix = 0;
  private shiftTarget = 0;
  /** subtle desktop pointer parallax (-1..1), smoothly damped in applyCamera */
  private ptrTargetX = 0;
  private ptrTargetY = 0;
  private ptrX = 0;
  private ptrY = 0;
  /** adaptive resolution: frame-time average and the pixel-ratio bounds it moves between */
  private frameAvg = 16;
  private sinceAdapt = 0;
  private pr: number;
  private prMax: number;
  private prMin: number;
  /** Highest ratio we may climb back to: lowered for good once a step down was needed. */
  private prCap: number;
  private introFrom: Pose;
  private readonly up = new THREE.Vector3(0, 1, 0);
  private tmpM = new THREE.Matrix4();
  private tmpQ = new THREE.Quaternion();
  private tmpE = new THREE.Euler();
  private tmpV = new THREE.Vector3();
  private tmpTan = new THREE.Vector3();
  private tmpCamPos = new THREE.Vector3();
  private tmpCamTgt = new THREE.Vector3();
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
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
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
      {
        pos: new THREE.Vector3(-55, 12, -60),
        target: new THREE.Vector3(30, 1, 12),
      },
      {
        pos: new THREE.Vector3(-24, 6.5, -17),
        target: new THREE.Vector3(20, 4, 0),
      },
      // held out over the water and a little high, so the run along berth 4 clears the STS booms and the
      // ship's deck stacks by ~4.7 units (checked by sampling the curve)
      {
        pos: new THREE.Vector3(64, 12, -18),
        target: new THREE.Vector3(45, 1.5, 15),
      },
      {
        pos: new THREE.Vector3(14, 40, 4),
        target: new THREE.Vector3(2, 0, 30),
      },
      {
        pos: new THREE.Vector3(16, 7.5, 86),
        target: new THREE.Vector3(0, 2.5, 60),
      },
    ];
    this.introFrom = {
      pos: new THREE.Vector3(-120, 30, -130),
      target: new THREE.Vector3(-10, 4, 10),
    };
    this.posCurve = new THREE.CatmullRomCurve3(
      this.poses.map((p) => p.pos),
      false,
      'centripetal',
    );
    this.tgtCurve = new THREE.CatmullRomCurve3(
      this.poses.map((p) => p.target),
      false,
      'centripetal',
    );
  }

  /**
   * Builds the world in slices, yielding to the main thread between them so the page stays
   * responsive, then compiles every shader in parallel before the first visible frame.
   */
  async init() {
    // Wait briefly for display webfonts before painting the ground canvas once (avoids a full 2nd repaint long task).
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise<void>((r) => setTimeout(r, 320))]);
    }
    for (const step of this.buildSteps()) {
      step();
      await yieldToMain();
    }
    this.resize(false);
    this.applyShift(this.shiftMix);
    this.applyCamera(this.target);
    // Compile shaders in parallel before the first visible draw.
    await this.renderer.compileAsync(this.scene, this.camera);
    await yieldToMain();
    if (!this.lite) {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.render();
  }

  /* ------------------------------------------------------------------ world */
  private buildSteps(): (() => void)[] {
    const s = this.scene;
    return [
      () => this.buildBase(),
      () => s.add(this.water()),
      () => s.add(this.terminalGround()),
      () => s.add(this.neighbourGround()),
      () => {
        s.add(this.hinterland());
        s.add(this.bridge());
        s.add(this.hills());
        this.cloudGroup = this.clouds();
        s.add(this.cloudGroup);
        s.add(this.distantShips());
        s.add(this.channelBuoys());
      },
      () => s.add(this.containerField()),
      () => {
        s.add(this.reeferRacks());
        s.add(this.quayFurniture());
      },
      () => {
        // the one large vessel in the scene: MSC KALINA alongside berth 4, bow toward the barge berth
        const ship = this.vessel({ name: VESSEL.name, palette: VESSEL_CONTAINER_COLORS });
        ship.position.set(19, 0, -2.65);
        s.add(ship);
      },
      () => {
        const feeder = this.vessel({ name: FEEDER.name, scale: FEEDER.scale, palette: ZIM_CONTAINER_COLORS, zim: true });
        feeder.position.set(FEEDER.x, 0, -0.1 - 2.55 * FEEDER.scale);
        s.add(feeder);
        s.add(this.mooringLines());
      },
      () => {
        s.add(this.barge());
        s.add(this.bargeCranes());
      },
      () => this.buildCranes(),
      () => {
        this.buildRTGs();
        this.buildTrucks();
      },
      () => {
        s.add(this.gate('HTIT SMART GATE A', MAIN_GATE.lanes, MAIN_GATE.out));
        const gate2 = this.gate('HTIT SMART GATE B', GATE2_LANES);
        gate2.position.x = GATE2_X;
        s.add(gate2);
      },
      () => {
        s.add(this.buildings());
        s.add(this.trees());
        s.add(this.lights());
        this.buildTugs();
        this.buildMarkers(this.labels);
      },
    ];
  }

  private registerGlow(mat: THREE.MeshStandardMaterial, day: number, night: number) {
    mat.emissiveIntensity = day;
    this.nightGlows.push({ mat, day, night });
    return mat;
  }

  private buildBase() {
    const s = this.scene;
    const fogColor = new THREE.Color(SKY.haze);
    this.fogExp = new THREE.FogExp2(fogColor, 0.0038);
    s.fog = this.fogExp;
    s.background = fogColor;

    const skyMesh = this.sky();
    s.add(skyMesh);
    // Bake a sky-to-sea reflection cubemap once so steel, glass and hulls pick up real Fresnel light.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    const envGeo = new THREE.SphereGeometry(40, 20, 10);
    envScene.add(new THREE.Mesh(envGeo, skyMesh.material));
    s.environment = pmrem.fromScene(envScene, 0.04).texture;
    s.environmentIntensity = this.lite ? 0.55 : 0.85;
    envGeo.dispose();
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight('#dce9fc', '#4f5966', 1.65);
    s.add(this.hemiLight);
    const sun = new THREE.DirectionalLight('#ffe0ad', 3.25);
    const focus = v3(-8, 0, 26);
    sun.position.copy(focus).addScaledVector(SUN_DIR, 200);
    sun.target.position.copy(focus);
    if (!this.lite) {
      sun.castShadow = true;
      // 2048px with a tightened frustum over HTIT gives crisp shadows with 4x less texel fill than 4096px.
      const size = Math.min(2048, this.renderer.capabilities.maxTextureSize);
      sun.shadow.mapSize.set(size, size);
      const cam = sun.shadow.camera;
      cam.left = -78;
      cam.right = 68;
      cam.top = 72;
      cam.bottom = -46;
      cam.near = 60;
      cam.far = 380;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.03;
    }
    this.sunLight = sun;
    s.add(sun, sun.target);
    this.fillLight = new THREE.DirectionalLight('#afc7ee', 1.0);
    this.fillLight.position.set(60, 30, 80);
    s.add(this.fillLight);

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
        uNight: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 haze; uniform vec3 sunDir; uniform float uNight;
        varying vec3 vDir;
        float shash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        void main() {
          float h = vDir.y;
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
          col = mix(col, top, smoothstep(0.18, 0.75, h));
          // warm glow toward the low sun in day; cool lunar halo in night shift
          float d = max(dot(sunDir, vDir), 0.0);
          vec3 haloA = mix(vec3(1.0, 0.78, 0.5), vec3(0.35, 0.52, 0.85), uNight);
          vec3 haloB = mix(vec3(1.0, 0.85, 0.62), vec3(0.65, 0.78, 1.0), uNight);
          vec3 discC = mix(vec3(1.0, 0.93, 0.8), vec3(0.88, 0.93, 1.0), uNight);
          col += haloA * pow(d, 12.0) * mix(0.35, 0.14, uNight);
          col += haloB * pow(d, 180.0) * mix(0.58, 0.22, uNight);
          col += discC * smoothstep(0.9993, 0.9997, d) * mix(1.35, 0.8, uNight);
          // faint warm sand sky-glow over the active 24/7 port horizon at night
          float portDir = max(dot(normalize(vec3(0.0, 0.0, 1.0)), normalize(vec3(vDir.x, 0.0, vDir.z))), 0.0);
          col += vec3(0.9, 0.76, 0.45) * uNight * pow(portDir, 2.2) * exp(-max(h, 0.0) * 14.0) * 0.11;
          // crisp pinpoint starfield in night shift (circular sub-cell dots, never blocky squares)
          if (uNight > 0.02 && h > 0.08) {
            vec2 suv = vec2(atan(vDir.z, vDir.x) * 95.0, h * 175.0);
            vec2 sid = floor(suv);
            vec2 sgv = fract(suv) - 0.5;
            float st = shash(sid);
            vec2 j = vec2(shash(sid + 17.3), shash(sid + 41.9)) - 0.5;
            float dStar = length(sgv - j * 0.55);
            float dotStar = smoothstep(0.12, 0.02, dStar);
            float pick = step(0.986, st) * smoothstep(0.08, 0.36, h);
            col += vec3(0.88, 0.93, 1.0) * dotStar * pick * uNight * (0.4 + 0.6 * fract(st * 97.0));
          }
          col = mix(haze, col, smoothstep(-0.02, 0.06, h));
          col = mix(col, mix(vec3(0.08, 0.16, 0.24), vec3(0.015, 0.04, 0.09), uNight), smoothstep(-0.03, -0.35, h));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.skyMat = mat;
    const sky = new THREE.Mesh(geo, mat);
    // Draw sky last among opaque meshes so hardware Early-Z skips pixels covered by land, water, ships and cranes
    sky.renderOrder = 20;
    return sky;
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
    const seg = this.lite ? 64 : 96;
    const geo = new THREE.PlaneGeometry(1800, 1800, seg, seg);
    geo.rotateX(-Math.PI / 2);
    // Precompute the 12-wave directional dispersion constants once on CPU instead of running sin/cos/sqrt per pixel
    const waveA: THREE.Vector4[] = [];
    const waveB: THREE.Vector4[] = [];
    let wl = 6.0;
    let amp = 0.03;
    const wind = 1.12;
    for (let i = 0; i < 12; i++) {
      const ang = wind + 1.25 * Math.sin(i * 2.39996 + 0.7);
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      const k = (Math.PI * 2) / wl;
      const w = Math.sqrt(0.98 * k);
      waveA.push(new THREE.Vector4(dx * k, dz * k, w, i * 1.618));
      waveB.push(new THREE.Vector4(dx * amp * k, dz * amp * k, wl * 0.5, 0));
      wl *= 0.73;
      amp *= 0.7;
    }
    this.waterMat = new THREE.ShaderMaterial({
      fog: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uNight: { value: 0 },
          uDeep: { value: WATER_PAL.day.deep.clone() },
          uBody: { value: WATER_PAL.day.body.clone() },
          uScatter: { value: WATER_PAL.day.scatter.clone() },
          uSkyTop: { value: new THREE.Color(SKY.top) },
          uSkyMid: { value: new THREE.Color(SKY.mid) },
          uHorizon: { value: new THREE.Color(SKY.horizon) },
          uHaze: { value: new THREE.Color(SKY.haze) },
          uSkySun: { value: SKY.sun.clone() },
          uSun: { value: WATER_PAL.day.sun.clone() },
          uSunDir: { value: SUN_DIR.clone() },
          uDetail: { value: this.lite ? 8 : 12 },
          uWaveA: { value: waveA },
          uWaveB: { value: waveB },
        },
      ]),
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWorld;
        #include <fog_pars_vertex>
        // long swell only: 300–550 m crests rolling in from the open sea (−z)
        float swell(vec2 p) {
          float h = 0.0;
          const vec2 d1 = vec2(0.33035, 0.94386);
          const vec2 d2 = vec2(-0.44721, 0.89443);
          const vec2 d3 = vec2(0.83205, 0.55470);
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
        uniform float uTime; uniform float uDetail; uniform float uNight;
        uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uScatter;
        uniform vec3 uSkyTop; uniform vec3 uSkyMid; uniform vec3 uHorizon; uniform vec3 uHaze; uniform vec3 uSkySun;
        uniform vec3 uSun; uniform vec3 uSunDir;
        uniform vec4 uWaveA[12]; uniform vec4 uWaveB[12];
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
          // slow gust patches (cat's paws): the long waves and the short chop breathe independently
          float gustL = 0.55 + 0.9 * vnoise(p * 0.011 + vec2(uTime * 0.01, -uTime * 0.006));
          float gustS = 0.35 + 1.3 * vnoise(p * 0.035 + vec2(-uTime * 0.02, uTime * 0.015) + 13.0);
          for (int i = 0; i < 12; i++) {
            if (float(i) >= uDetail) break;
            vec4 wb = uWaveB[i];
            // wavelengths decrease monotonically: once sub-pixel, every shorter wave is also 0
            float keep = clamp(wb.z / footprint - 1.0, 0.0, 1.0);
            if (keep <= 0.0) break;
            vec4 wa = uWaveA[i];
            float ph = dot(wa.xy, p) - wa.z * uTime + wa.w;
            float kg = keep * (i < 4 ? gustL : gustS);
            g += wb.xy * (kg * cos(ph));
            crest += kg * sin(ph) * 0.12;
          }
          // a little non-periodic ripple on top so no two patches repeat
          float keepN = clamp(0.4 / footprint - 1.0, 0.0, 1.0);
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

          // sun / moon path: a tight glitter close by that broadens into a soft path with distance
          vec3 hv = normalize(uSunDir + v);
          float nh = max(dot(n, hv), 0.0);
          float shine = mix(1400.0, 90.0, smoothstep(0.04, 2.0, footprint));
          col += uSun * pow(nh, shine) * mix(5.0, 1.2, smoothstep(0.04, 2.0, footprint)) * mix(1.0, 0.42, uNight);

          // night shift: focused warm sand floodlight pools hugging berths 3-4 and the barge quay
          if (uNight > 0.01) {
            float quayX = smoothstep(-40.0, -30.0, vWorld.x) * smoothstep(42.0, 32.0, vWorld.x);
            float quayDist = exp(-max(0.0, -vWorld.z) * 0.125) * step(vWorld.z, 0.2);
            float mastPulse = 0.45 + 0.55 * cos((vWorld.x + n.x * 4.5) * 0.52);
            float ripple = smoothstep(0.15, 0.95, 0.48 + n.z * 8.5 + sin(vWorld.z * 1.6 + uTime * 1.1) * 0.14);
            float bargeGlow = exp(-max(0.0, vWorld.x - 42.0) * 0.14) * step(41.8, vWorld.x) * smoothstep(1.0, 6.0, vWorld.z) * smoothstep(28.0, 20.0, vWorld.z);
            float sheen = (quayX * quayDist * mastPulse + bargeGlow * 0.8) * (0.25 + 0.75 * ripple);
            col += vec3(0.91, 0.78, 0.46) * sheen * uNight * 0.38;
          }

          // foam: broken white water along the quay wall, the barge berth and the hulls (only evaluate fbm inside foam band)
          float band = smoothstep(-0.9, -0.02, vWorld.z) * step(-126.0, vWorld.x) * step(vWorld.x, 42.0);
          band = max(band, smoothstep(-0.9, -0.02, 42.0 - vWorld.x) * step(0.0, vWorld.z) * step(vWorld.z, 68.0));
          float shipEdge = smoothstep(0.9, 0.0, abs(vWorld.z + 5.25)) * step(0.5, vWorld.x) * step(vWorld.x, 37.5);
          shipEdge = max(shipEdge, smoothstep(0.6, 0.0, abs(vWorld.z + 2.95)) * step(-37.3, vWorld.x) * step(vWorld.x, -16.7));
          float bargeEdge = smoothstep(0.65, 0.0, abs(vWorld.x - 44.75)) * step(8.4, vWorld.z) * step(vWorld.z, 17.6);
          float mask = max(band, max(shipEdge, bargeEdge) * 0.75);
          if (mask > 0.001) {
            float lace = fbm(p * vec2(1.7, 2.6) + vec2(uTime * 0.11, -uTime * 0.07) + g * 3.0);
            float foam = mask * smoothstep(0.42, 0.72, lace + mask * 0.18);
            vec3 foamCol = mix(vec3(0.82, 0.87, 0.9), vec3(0.28, 0.36, 0.44), uNight);
            col = mix(col, foamCol, foam * 0.55);
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, this.waterMat);
    m.position.y = -0.05;
    // Render water after opaque terrain, ships and gates so Early-Z rejects occluded sea fragments
    m.renderOrder = 10;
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
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), lam('#7a7e84'));
    slab.position.set((xmin + xmax) / 2, H / 2 - 0.2, (zmin + zmax) / 2);
    slab.receiveShadow = true;
    g.add(slab);

    const cw = this.lite ? 1400 : Math.min(2560, this.renderer.capabilities.maxTextureSize);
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
      // asphalt wear: patches and tyre streaks (fewer ops on lite)
      const specks = this.lite ? 900 : 1600;
      for (let i = 0; i < specks; i++) {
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
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    // init() already waited briefly for webfonts; avoid redrawing the whole ground canvas a 2nd time
    if (document.fonts && !document.fonts.check('800 32px "Big Shoulders Display"')) {
      document.fonts.ready.then(() => {
        const X = (v: number) => ((v - xmin) / W) * cw;
        const Z = (v: number) => ((v - zmin) / D) * ch;
        const S = cw / W;
        x.fillStyle = C.apron;
        for (const cx of [18.75, -18.75]) x.fillRect(X(cx - 2.2), Z(4.3), 4.4 * S, 3.5 * S);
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
        tex.needsUpdate = true;
      });
    }
    // Matte concrete/asphalt surface (roughness 0.92, metalness 0): Lambert keeps full 2560px texture,
    // crisp shadows & night floodlight pools while skipping costly per-pixel GGX/PMREM specular evaluation.
    const top = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      lam('#ffffff', { map: tex }),
    );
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
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.7, zmax), lam('#7a7e84'));
    slab.position.set((xmin + xmax) / 2, 0.15, zmax / 2);
    slab.receiveShadow = true;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, zmax), lam('#ffffff', { map: tex }));
    top.rotation.x = -Math.PI / 2;
    top.position.set((xmin + xmax) / 2, 0.501, zmax / 2);
    top.receiveShadow = true;
    g.add(slab, top);
    return g;
  }

  private hinterland() {
    const g = new THREE.Group();
    const land = new THREE.Mesh(new THREE.PlaneGeometry(700, 320), lam(C.land));
    land.rotation.x = -Math.PI / 2;
    land.position.set(-40, 0.25, 68 + 160);
    land.receiveShadow = true;
    g.add(land);
    const roadParts = [
      new THREE.PlaneGeometry(10, 240).rotateX(-Math.PI / 2).translate(0, 0.3, 68 + 120),
      new THREE.PlaneGeometry(10, 8.5).rotateX(-Math.PI / 2).translate(GATE2_X, 0.3, 68 + 4.25),
      new THREE.PlaneGeometry(420, 3.5).rotateX(-Math.PI / 2).translate(-40, 0.29, 76),
    ];
    const roads = new THREE.Mesh(mergeGeometries(roadParts)!, lam('#3a3f46'));
    for (const p of roadParts) p.dispose();
    roads.receiveShadow = true;
    g.add(roads);
    // logistics park: industrial depots with roof fascia & clerestory trim (single InstancedMesh draw call)
    const n = this.lite ? 18 : 40;
    const depotGeo = mergeGeometries([
      paint(new THREE.BoxGeometry(1, 0.88, 1).translate(0, 0.44, 0), '#f2f4f7'),
      paint(new THREE.BoxGeometry(1.03, 0.14, 1.03).translate(0, 0.93, 0), '#566478'),
      paint(new THREE.BoxGeometry(0.92, 0.08, 0.6).translate(0, 1.03, 0), '#7a8799'),
    ])!;
    const im = new THREE.InstancedMesh(depotGeo, lam('#ffffff', { vertexColors: true }), n);
    const col = new THREE.Color();
    const sc = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      let bx = -220 + rand() * 380;
      if (Math.abs(bx) < 12) bx += 24;
      const bz = 84 + rand() * 120;
      const w = 6 + rand() * 12,
        d = 4 + rand() * 8,
        h = 0.85 + rand() * 1.85;
      this.tmpM.compose(this.tmpV.set(bx, 0.25, bz), this.tmpQ.identity(), sc.set(w, h, d));
      im.setMatrixAt(i, this.tmpM);
      im.setColorAt(i, col.set(['#c9cdd3', '#aeb5bf', '#d4cec0', '#8d9aab'][i % 4]));
    }
    im.castShadow = false;
    im.receiveShadow = true;
    g.add(im);
    return g;
  }

  /** Tân Vũ – Lạch Huyện sea bridge, far in the haze. */
  private bridge() {
    const g = new THREE.Group();
    const mat = lam('#8d96a3');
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
      this.tmpV
        .copy(a)
        .lerp(b, i / (n - 1))
        .setY(1.6);
      this.tmpM.compose(this.tmpV, deck.quaternion, this.tmpS);
      piers.setMatrixAt(i, this.tmpM);
    }
    g.add(piers);
    // lamp posts along the deck
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1, 0.08), mat, Math.floor(n / 2));
    for (let i = 0; i < lamps.count; i++) {
      this.tmpV
        .copy(a)
        .lerp(b, (i * 2 + 1) / (n - 1))
        .setY(3.95);
      this.tmpM.compose(this.tmpV, deck.quaternion, this.tmpS);
      lamps.setMatrixAt(i, this.tmpM);
    }
    g.add(lamps);
    return g;
  }

  /** Cát Hải / Cát Bà karst silhouettes on the horizon (merged into 1 draw call). */
  private hills() {
    const mat = lam('#2c3a40');
    const spots = [
      [150, -190, 30, 9],
      [190, -170, 18, 13],
      [230, -210, 34, 8],
      [110, -230, 26, 11],
      [270, -140, 24, 7],
      [320, -260, 40, 14],
      [60, -300, 22, 9],
    ];
    const geos: THREE.BufferGeometry[] = [];
    for (const [x, z, r, h] of spots) {
      const geo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const k = 0.88 + rand() * 0.24;
        pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * (0.8 + rand() * 0.4), pos.getZ(i) * k);
      }
      geo.scale(r, h, r * 0.8).translate(x, -1, z);
      geo.computeVertexNormals();
      geos.push(geo);
    }
    const merged = mergeGeometries(geos)!;
    for (const g of geos) g.dispose();
    return new THREE.Mesh(merged, mat);
  }

  private clouds() {
    const tex = cloudTexture();
    const g = new THREE.Group();
    const n = this.lite ? 8 : 16;
    this.cloudMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
    });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), this.cloudMat, n);
    im.frustumCulled = false;
    const col = new THREE.Color();
    const sc = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const dayOp = 0.28 + rand() * 0.34;
      const lum = (0.82 + rand() * 0.14) * (dayOp / 0.45);
      col.setHSL(0.08, 0.36, Math.min(1, lum));
      const ang = rand() * Math.PI * 2;
      const r = 420 + rand() * 260;
      const y = 60 + rand() * 110;
      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r;
      // Tangent to the sky ring so every cloud faces inward toward the terminal (1 draw call vs 16 Sprites)
      this.tmpQ.setFromAxisAngle(this.up, Math.atan2(-px, -pz));
      this.tmpM.compose(this.tmpV.set(px, y, pz), this.tmpQ, sc.set(160 + rand() * 160, 34 + rand() * 30, 1));
      im.setMatrixAt(i, this.tmpM);
      im.setColorAt(i, col);
    }
    g.add(im);
    return g;
  }

  /** Ships waiting in the outer anchorage, mostly haze (merged into 1 grouped mesh). */
  private distantShips() {
    const P = new Parts();
    const q = new THREE.Quaternion();
    const m = new THREE.Matrix4();
    const addBox = (mi: number, w: number, h: number, d: number, lx: number, ly: number, lz: number, sx: number, sz: number, rot: number) => {
      const geo = new THREE.BoxGeometry(w, h, d).translate(lx, ly, lz);
      q.setFromAxisAngle(this.up, rot);
      m.compose(this.tmpV.set(sx, 0, sz), q, this.tmpS);
      geo.applyMatrix4(m);
      P.add(mi, geo);
    };
    for (const [x, z, len, rot] of [
      [70, -200, 30, 0.2],
      [-30, -270, 34, -0.1],
      [190, -110, 26, 0.6],
      [-170, -230, 28, 0.35],
      [260, -260, 32, -0.25],
    ]) {
      addBox(0, len, 1.6, len * 0.15, 0, 0.6, 0, x, z, rot);
      addBox(1, len * 0.62, 1.4, len * 0.14, len * 0.12, 2.1, 0, x, z, rot);
      addBox(2, len * 0.05, 2.6, len * 0.13, -len * 0.3, 2.7, 0, x, z, rot);
    }
    return P.mesh([lam('#2a313c'), lam('#59626f'), lam('#cfd4da')], false);
  }

  /** Lateral marks along the approach channel: red to port, green to starboard (2 InstancedMeshes). */
  private channelBuoys() {
    const g = new THREE.Group();
    const redParts = new Parts();
    redParts.cyl(0, 0.32, 0.7, 0, 0.25, 0, 'y', 10, 0.28);
    redParts.cyl(0, 0.03, 0.6, 0, 0.85, 0, 'y', 6);
    redParts.box(1, 0.09, 0.09, 0.09, 0, 1.18, 0);
    const greenParts = new Parts();
    greenParts.cyl(0, 0.32, 0.5, 0, 0.15, 0, 'y', 10, 0.28);
    greenParts.add(0, new THREE.ConeGeometry(0.22, 0.6, 10).translate(0, 0.7, 0));
    greenParts.box(1, 0.09, 0.09, 0.09, 0, 1.04, 0);

    const redLamp = this.registerGlow(
      new THREE.MeshStandardMaterial({
        color: '#ff6458',
        emissive: '#ff3b2f',
        roughness: 0.3,
      }),
      0.6,
      3.2,
    );
    const greenLamp = this.registerGlow(
      new THREE.MeshStandardMaterial({
        color: '#63f098',
        emissive: '#2de370',
        roughness: 0.3,
      }),
      0.6,
      3.2,
    );
    this.buoyCans = new THREE.InstancedMesh(redParts.geometry(), [std('#c23a2b', { roughness: 0.5 }), redLamp], 5);
    this.buoyCones = new THREE.InstancedMesh(greenParts.geometry(), [std('#2f8a4e', { roughness: 0.5 }), greenLamp], 5);
    this.buoyCans.frustumCulled = false;
    this.buoyCones.frustumCulled = false;

    for (let i = 0; i < 5; i++) {
      this.buoyData.push({
        x: -90 + i * 38,
        z: -24,
        side: 0,
        idx: i,
        phase: rand() * 6.28,
      });
      this.buoyData.push({
        x: -90 + i * 38,
        z: -46,
        side: 1,
        idx: i,
        phase: rand() * 6.28,
      });
    }
    this.updateBuoys(0);
    g.add(this.buoyCans, this.buoyCones);
    return g;
  }

  private updateBuoys(t: number) {
    if (!this.buoyCans || !this.buoyCones) return;
    for (const b of this.buoyData) {
      const y = Math.sin(t * 1.3 + b.phase) * 0.08 - 0.05;
      this.tmpE.set(Math.sin(t * 1.1 + b.phase) * 0.08, 0, Math.cos(t * 0.9 + b.phase) * 0.08);
      this.tmpQ.setFromEuler(this.tmpE);
      this.tmpM.compose(this.tmpV.set(b.x, y, b.z), this.tmpQ, this.tmpS);
      if (b.side === 0) this.buoyCans.setMatrixAt(b.idx, this.tmpM);
      else this.buoyCones.setMatrixAt(b.idx, this.tmpM);
    }
    this.buoyCans.instanceMatrix.needsUpdate = true;
    this.buoyCones.instanceMatrix.needsUpdate = true;
  }

  /* ------------------------------------------------------------------ containers */
  private buildContainerMaterials() {
    // Pack corrugated sides (top half, v ∈ [0.51, 0.99]) and short-end cargo doors (bottom half, v ∈ [0.01, 0.49])
    // into one 256×128 atlas so every instanced container field draws in 1 call instead of 6 face-group calls.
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
    const atlasMap = makeTex(256, 128, (x) => {
      // Top half (y = 0..63 → WebGL v ∈ [0.5, 1.0]): corrugated steel ribs, corner castings, rails & stencil marks
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 256, 64);
      for (let i = 8; i < 248; i += 6) {
        x.fillStyle = 'rgba(0,0,0,0.18)';
        x.fillRect(i, 5, 2.2, 54);
        x.fillStyle = 'rgba(255,255,255,0.22)';
        x.fillRect(i + 2.6, 5, 1.5, 54);
      }
      x.fillStyle = 'rgba(0,0,0,0.32)';
      x.fillRect(0, 0, 256, 5);
      x.fillRect(0, 59, 256, 5);
      x.fillRect(0, 0, 7, 64);
      x.fillRect(249, 0, 7, 64);
      x.fillStyle = 'rgba(0,0,0,0.5)';
      for (const [cx, cy] of [
        [0, 0],
        [248, 0],
        [0, 56],
        [248, 56],
      ])
        x.fillRect(cx, cy, 8, 8);
      x.fillStyle = 'rgba(255,255,255,0.58)';
      x.fillRect(22, 18, 66, 9);
      x.fillRect(22, 31, 40, 4);
      x.fillRect(204, 12, 34, 4);
      x.fillRect(204, 19, 24, 3);
      x.fillRect(204, 25, 28, 3);

      // Bottom half (y = 64..127 → WebGL v ∈ [0.0, 0.5]): short-end double cargo doors & 4 vertical locking bars
      x.save();
      x.translate(0, 64);
      x.scale(4, 1);
      x.fillStyle = '#f2f2f2';
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = 'rgba(0,0,0,0.34)';
      x.fillRect(0, 0, 64, 5);
      x.fillRect(0, 59, 64, 5);
      x.fillRect(0, 0, 5, 64);
      x.fillRect(59, 0, 5, 64);
      x.fillStyle = 'rgba(0,0,0,0.55)';
      x.fillRect(31, 5, 2, 54);
      x.fillStyle = 'rgba(0,0,0,0.14)';
      for (let py = 12; py < 56; py += 9) x.fillRect(6, py, 52, 2);
      for (const lx of [14, 24, 38, 48]) {
        x.fillStyle = '#cfd4dc';
        x.fillRect(lx, 5, 2.2, 54);
        x.fillStyle = 'rgba(0,0,0,0.4)';
        x.fillRect(lx + 2.2, 5, 1.2, 54);
        x.fillRect(lx - 1, 36, 4, 3);
      }
      x.restore();
    });
    // Albedo atlas already bakes crisp corrugated rib shadows & door hardware; skipping per-pixel dFdx/dFdy
    // bumpMap avoids 3x extra anisotropic texture taps across ~198k sub-pixel container triangles.
    this.containerMat = new THREE.MeshStandardMaterial({
      map: atlasMap,
      roughness: 0.67,
      metalness: 0.23,
    });
    this.neighbourContainerMat = lam('#ffffff', { map: atlasMap });
    // Build shared atlas-mapped box geometries: 5-face (drops invisible -y bottom face) for stacked/truck boxes,
    // and 6-face for the 6 suspended STS trolley containers.
    const makeBox = (dropBottom: boolean) => {
      const g = new THREE.BoxGeometry(1.22, 0.259, 0.244);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let face = 0; face < 6; face++) {
        const isEnd = face < 2; // +x, -x short cargo-door ends
        const vMin = isEnd ? 0.015 : 0.515;
        const vMax = isEnd ? 0.485 : 0.985;
        for (let k = 0; k < 4; k++) {
          const idx = face * 4 + k;
          uv.setY(idx, vMin + uv.getY(idx) * (vMax - vMin));
        }
      }
      if (dropBottom && g.index) {
        // Face 3 (-y) occupies indices 18..23 in BoxGeometry
        const src = g.index.array;
        const kept = new Uint16Array(30);
        kept.set(src.subarray(0, 18), 0);
        kept.set(src.subarray(24, 36), 18);
        g.setIndex(new THREE.BufferAttribute(kept, 1));
      }
      g.clearGroups();
      return g;
    };
    this.containerGeo5 = makeBox(true);
    this.containerGeo6 = makeBox(false);
  }

  /** Instanced 40' boxes (or pairs of 20' boxes) for a list of stacks. */
  private stackMesh(
    stacks: Stack[],
    shadows = true,
    palette: readonly string[] = CONTAINER_COLORS,
    mat: THREE.Material = this.containerMat,
    receiveShadow = true,
  ) {
    const H = 0.259;
    let count = 0;
    for (const s of stacks) count += Math.max(0, s.tiers - (s.minTier ?? 0)) * (s.twenty ? 2 : 1);
    const mesh = new THREE.InstancedMesh(this.containerGeo5, mat, count);
    const col = new THREE.Color();
    const scale = new THREE.Vector3();
    let k = 0;
    const put = (x: number, y: number, z: number, sx: number, c?: string) => {
      this.tmpM.compose(this.tmpV.set(x, y, z), this.tmpQ.identity(), scale.set(sx, 1, 1));
      mesh.setMatrixAt(k, this.tmpM);
      col.set(c ?? palette[Math.floor(rand() * palette.length)]);
      col.offsetHSL(0, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
      mesh.setColorAt(k, col);
      k++;
    };
    for (const st of stacks) {
      const t0 = st.minTier ?? 0;
      for (let t = t0; t < st.tiers; t++) {
        const y = st.y0 + H / 2 + t * (H + 0.004);
        if (st.twenty) {
          put(st.x - 0.31, y, st.z, 0.49, st.color);
          put(st.x + 0.31, y, st.z, 0.49, st.color);
        } else put(st.x, y, st.z, 1, st.color);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = shadows;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }

  private containerField() {
    const fill = (blocks: Block[], density: number, maxTier: number) => {
      const stacks: Stack[] = [];
      for (const b of blocks) {
        const bays = Math.floor((b.x1 - b.x0) / 1.3);
        const grid: number[][] = Array.from({ length: bays }, () => new Array<number>(6).fill(0));
        const twentyFlag: boolean[] = new Array<boolean>(bays).fill(false);
        for (let i = 0; i < bays; i++) {
          if (rand() > density) continue;
          twentyFlag[i] = !b.reefer && rand() < 0.3;
          for (let r = 0; r < 6; r++) {
            grid[i][r] = Math.floor(rand() * (rand() < 0.15 ? 2 : maxTier));
          }
        }
        for (let i = 0; i < bays; i++) {
          for (let r = 0; r < 6; r++) {
            const tiers = grid[i][r];
            if (!tiers) continue;
            // Strict interior occlusion: only skip bottom tiers enclosed on all 4 sides + top (with 1-tier margin across X bay gap).
            const left = i > 0 ? grid[i - 1][r] - 1 : 0;
            const right = i + 1 < bays ? grid[i + 1][r] - 1 : 0;
            const front = r > 0 ? grid[i][r - 1] : 0;
            const back = r < 5 ? grid[i][r + 1] : 0;
            const minTier = Math.max(0, Math.min(tiers - 1, left, right, front, back));
            stacks.push({
              x: b.x0 + 0.68 + i * 1.3,
              z: b.z0 + 0.27 + r * 0.26,
              y0: GROUND,
              tiers,
              minTier,
              twenty: twentyFlag[i],
              color: b.reefer ? '#e9ecef' : undefined,
            });
          }
        }
      }
      return stacks;
    };
    // Split HTIT yard and neighbour yard so frustum culling skips off-screen neighbour blocks,
    // and distant neighbour boxes skip expensive per-pixel PBR/shadow sampling outside the HTIT shadow frustum
    const g = new THREE.Group();
    g.add(this.stackMesh(fill(yardBlocks(), this.lite ? 0.55 : 1, 5.2), true, CONTAINER_COLORS, this.containerMat, true));
    g.add(this.stackMesh(fill(neighbourBlocks(), this.lite ? 0.35 : 0.75, 4.6), false, CONTAINER_COLORS, this.neighbourContainerMat, false));
    return g;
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
    const zim = options.zim ?? false;
    const hullColor = zim ? '#111d31' : VESSEL.hull;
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
    const hullGeo = new THREE.ExtrudeGeometry(shape, {
      depth: deckY + 1.2,
      bevelEnabled: false,
    });
    hullGeo.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, std(hullColor, { roughness: 0.52, metalness: 0.3 }));
    hull.position.y = -1.2;
    hull.castShadow = hull.receiveShadow = true;
    g.add(hull);
    // shallow overlays reuse the outline (never scaled in Y) so the raked bow stays undistorted
    const overlay = (depth: number, y: number, mat: THREE.Material) => {
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
      });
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
    // Large painted shipping-line marks; vessel names stay on the small identification plates.
    const hullMarkTex = hullLiveryTexture(zim, hullColor);
    const plateMat = new THREE.MeshStandardMaterial({
      map: hullMarkTex,
      roughness: 0.55,
      metalness: 0.2,
    });
    const hullPlates: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) {
      const pg = new THREE.PlaneGeometry(12.4, 1.34);
      if (s < 0) pg.rotateY(Math.PI);
      pg.translate(zim ? 3.3 : 4.5, 1.35, s * (hb + 0.015));
      hullPlates.push(pg);
    }
    g.add(new THREE.Mesh(mergeGeometries(hullPlates)!, plateMat));
    for (const p of hullPlates) p.dispose();

    const idTex = textTexture(name, 512, 64, hullColor, '#e6e9ee');
    const idMat = new THREE.MeshStandardMaterial({
      map: idTex,
      roughness: 0.55,
      metalness: 0.2,
    });
    const idPlanes: THREE.BufferGeometry[] = [];
    if (!zim) {
      for (const s of [-1, 1]) {
        const bg = new THREE.PlaneGeometry(3.5, 0.5);
        if (s < 0) bg.rotateY(Math.PI);
        bg.translate(11.5, 1.75, s * (hb + 0.02));
        idPlanes.push(bg);
      }
    }
    idPlanes.push(new THREE.PlaneGeometry(2.4, 0.3).rotateY(-Math.PI / 2).translate(-18.005, deckY + 0.17, 0));
    idPlanes.push(new THREE.PlaneGeometry(1.2, 0.3).rotateY(Math.PI / 2).translate(-9.815, deckY + 0.5, 0));
    g.add(new THREE.Mesh(mergeGeometries(idPlanes)!, idMat));
    for (const p of idPlanes) p.dispose();

    // stepped accommodation block: lit window rows on the sides, pale warm grey roofs (3 draw calls instead of 12)
    const accMats = (cols: number, rows: number) => {
      const t = windowTexture(cols, rows, '#e8ebef', '#36414f', 0.24);
      return this.registerGlow(
        new THREE.MeshStandardMaterial({
          map: t.map,
          emissiveMap: t.glow,
          emissive: '#ffd08a',
          roughness: 0.5,
        }),
        0.55,
        2.15,
      );
    };
    const accRoof = std('#cbc6ba');
    const accTier = (side: THREE.MeshStandardMaterial, w: number, h: number, d: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), side);
      m.position.set(x, y, 0);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      const rf = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), accRoof);
      rf.position.set(x, y + h / 2 + 0.005, 0);
      rf.receiveShadow = true;
      g.add(rf);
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
    P.box(0, 0.07, 0.045, 0.78, -10.7, deckY + 5.28, 0); // S-band scanner
    P.box(10, 0.09, 0.09, 0.09, -10.75, deckY + 5.9, 0); // white masthead light
    // rotating X-band radar scanner atop the bridge mast
    const xRadar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 1.2), std(C.white, { roughness: 0.4 }));
    xRadar.position.set(-10.7, deckY + 5.7, 0);
    g.add(xRadar);
    this.radars.push(xRadar);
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
    for (const [wx, wz] of [
      [16.4, -0.7],
      [16.4, 0.7],
      [-17.4, -1.0],
      [-17.4, 1.0],
    ]) {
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
    const bayGrids: { bx: number; twenty: boolean; color?: string; rows: number[] }[] = [];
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
      const rows = new Array<number>(19).fill(0);
      for (let r = taper; r < 19 - taper; r++) {
        rows[r] = worked ? 1 + Math.floor(rand() * 2) : 4 + Math.floor(rand() * 4);
      }
      bayGrids.push({ bx, twenty: bay % 5 === 1, color: zim && bx > 12 ? '#e0ad28' : undefined, rows });
    }
    // Strict interior occlusion culling on ship deck stacks (skips ~50% buried interior boxes with zero visual difference)
    for (let bi = 0; bi < bayGrids.length; bi++) {
      const bg = bayGrids[bi];
      const hasLeft = bi > 0 && bg.bx - bayGrids[bi - 1].bx < 1.4;
      const hasRight = bi + 1 < bayGrids.length && bayGrids[bi + 1].bx - bg.bx < 1.4;
      for (let r = 0; r < 19; r++) {
        const tiers = bg.rows[r];
        if (!tiers) continue;
        const left = hasLeft ? bayGrids[bi - 1].rows[r] - 1 : 0;
        const right = hasRight ? bayGrids[bi + 1].rows[r] - 1 : 0;
        const front = r > 0 ? bg.rows[r - 1] : 0;
        const back = r < 18 ? bg.rows[r + 1] : 0;
        const minTier = Math.max(0, Math.min(tiers - 1, left, right, front, back));
        stacks.push({
          x: bg.bx,
          z: -2.2 + r * 0.245,
          y0: deckY + 0.08,
          tiers,
          minTier,
          twenty: bg.twenty,
          color: bg.color,
        });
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
        this.registerGlow(
          std(C.glass, {
            roughness: 0.12,
            metalness: 0.4,
            emissive: '#ffcf7a',
          }),
          0.18,
          1.25,
        ),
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
    g.add(this.stackMesh(stacks, true, options.palette));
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
    return P.mesh([lam('#d9d2c0')], false);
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
    const hullGeo = new THREE.ExtrudeGeometry(s, {
      depth: 0.9,
      bevelEnabled: false,
    });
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
        std(C.glass, {
          roughness: 0.15,
          metalness: 0.35,
          emissive: '#ffcf7a',
          emissiveIntensity: 0.15,
        }),
        std('#1d2026', { roughness: 0.85 }),
        new THREE.MeshBasicMaterial({ color: '#ff4a3a' }),
        new THREE.MeshBasicMaterial({ color: '#39e67c' }),
      ]),
    );
    const stacks: Stack[] = [];
    for (let i = 0; i < 6; i++)
      for (let r = 0; r < 7; r++)
        stacks.push({
          x: -3.0 + i * 1.3,
          z: -0.75 + r * 0.25,
          y0: 0.65,
          tiers: 1 + (rand() < 0.7 ? 1 : 0),
        });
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
      // slewing machinery house, counterweight, A-frame and operator cab (0=yellow, 1=dark, 2=glass)
      P.beam(0, rot(0, 0.65, -0.55), rot(0, 0.65, 0.95), 0.86, 0.72);
      P.beam(0, rot(0, 1.04, -0.56), rot(0, 1.04, 0.96), 0.88, 0.1);
      P.beam(1, rot(0, 0.55, 0.98), rot(0, 0.55, 1.24), 0.82, 0.52); // counterweight
      P.beam(2, rot(0.32, 0.68, -0.78), rot(0.32, 0.68, -0.35), 0.32, 0.38); // glass cab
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
    // every crane is yellow all over: house and accent share slot 0 (3 draw calls instead of 5)
    const yellow = std(C.crane, { roughness: 0.48, metalness: 0.3 });
    return P.mesh([yellow, std('#2a2f36', { roughness: 0.65, metalness: 0.35 }), std(C.glass, { roughness: 0.14, metalness: 0.35 })]);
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
    const hg = new THREE.ExtrudeGeometry(s, {
      depth: 0.75,
      bevelEnabled: false,
    });
    hg.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hg, std('#9c2e26', { roughness: 0.52, metalness: 0.18 }));
    hull.position.y = -0.35;
    g.add(hull);
    // 0 white, 1 glass, 2 dark rubber/steel, 3 sand funnel, 4 safety orange lifebuoy, 5 lamp
    const P = new Parts();
    // navy upper bulwark band + dark bow deck plate
    P.box(2, 2.75, 0.1, 1.06, -0.05, 0.42, 0);
    // lower deckhouse & recessed wheelhouse with sloped sun visor
    P.box(0, 1.38, 0.44, 0.84, 0.04, 0.62, 0);
    P.box(2, 0.22, 0.3, 0.04, -0.32, 0.56, 0.43); // side cabin door
    P.box(2, 0.22, 0.3, 0.04, -0.32, 0.56, -0.43);
    P.box(0, 0.78, 0.42, 0.74, 0.28, 1.03, 0); // wheelhouse
    P.box(1, 0.81, 0.17, 0.77, 0.28, 1.07, 0); // panoramic bridge windows
    P.box(0, 0.92, 0.06, 0.84, 0.31, 1.26, 0); // overhanging brow visor
    // tapered radar mast + twin cross-arms + radome + masthead light
    P.cyl(0, 0.04, 0.68, 0.12, 1.6, 0, 'y', 8, 0.022);
    P.box(2, 0.04, 0.035, 0.54, 0.12, 1.74, 0);
    P.box(0, 0.06, 0.04, 0.38, 0.12, 1.88, 0); // radar scanner
    P.box(5, 0.07, 0.07, 0.07, 0.12, 1.98, 0); // masthead beacon
    // heavy cylindrical bow & side rubber fender band + tyre fenders
    P.box(2, 2.55, 0.15, 1.18, -0.28, 0.33, 0);
    P.cyl(2, 0.14, 0.68, 1.56, 0.3, 0, 'z', 8); // cylindrical bow pushing fender
    for (const tx of [-0.9, -0.25, 0.4, 0.95]) {
      for (const sz of [-0.6, 0.6]) P.cyl(2, 0.1, 0.07, tx, 0.22, sz, 'z', 8);
    }
    // twin sand funnels with dark exhaust caps + stern towing winch
    for (const fz of [-0.23, 0.23]) {
      P.cyl(3, 0.09, 0.34, -0.36, 0.98, fz, 'y', 8);
      P.cyl(2, 0.095, 0.07, -0.36, 1.17, fz, 'y', 8);
    }
    P.cyl(2, 0.12, 0.38, -1.02, 0.52, 0, 'z', 8); // aft towing winch
    // safety orange lifebuoys on both flanks
    for (const sz of [-0.44, 0.44]) {
      P.add(4, new THREE.TorusGeometry(0.075, 0.022, 6, 10).translate(0.28, 0.68, sz));
    }
    const tugGlass = this.registerGlow(std(C.glass, { roughness: 0.15, metalness: 0.35, emissive: '#ffd28a' }), 0.16, 1.6);
    const tugLamp = this.registerGlow(new THREE.MeshStandardMaterial({ color: '#fff5dc', emissive: '#ffe099' }), 0.7, 3.0);
    g.add(
      P.mesh(
        [std('#f1f1ee', { roughness: 0.46 }), tugGlass, std('#1c2026', { roughness: 0.85 }), std(C.sand, { roughness: 0.45 }), std('#e85a20', { roughness: 0.45 }), tugLamp],
        false,
      ),
    );
    // white water: wake behind stern
    const foam = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: foamTexture(),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    foam.scale.set(5.2, 1, 1.45);
    foam.position.set(-3.7, 0.03, 0);
    g.add(foam);
    return g;
  }

  /* ------------------------------------------------------------------ cranes */
  /** Ship-to-shore crane: portal with bogies and bracing, open stair tower, A-frame, lattice boom, stays, machinery house & floodlights. */
  private stsGeometry(raised: boolean) {
    const P = new Parts();
    const Y = 0,
      D = 1,
      Wt = 0,
      R = 2,
      L = 3;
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
        // bogie / sill wheel-warning & travel lamps
        P.box(L, 0.14, 0.07, 0.14, sx * (hx + 0.36), 0.92, z);
      }
    // power cable reel drum on land-side bogie sill
    P.cyl(D, 0.26, 0.22, -hx - 0.25, 1.25, land + 0.18, 'z', 12);
    for (const z of [sea, land]) {
      P.box(Y, 2 * hx + 0.34, 0.42, 0.38, 0, top, z);
      P.box(Y, 2 * hx + 0.2, 0.26, 0.26, 0, 2.3, z);
      // downward LED apron & portal floodlights under upper and lower crossbeams
      for (const lx of [-0.6, 0, 0.6]) P.box(L, 0.28, 0.09, 0.18, lx, 2.13, z);
      for (const lx of [-0.62, 0, 0.62]) P.box(L, 0.28, 0.09, 0.18, lx, 7.22, z);
    }
    // twin sign-wash overhang lamps above the seaward HTIT · STS-0X nameplate
    for (const lx of [-0.55, 0.55]) P.box(L, 0.28, 0.06, 0.14, lx, 7.75, 0.86);
    for (const sx of [-1, 1]) {
      P.beam(Y, v3(sx * hx, top, sea), v3(sx * hx, top, land), 0.34);
      P.beam(Y, v3(sx * hx, 2.3, sea), v3(sx * hx, 2.3, land), 0.22);
      P.beam(Y, v3(sx * hx, 2.3, sea), v3(sx * hx, top - 0.2, land), 0.11);
      P.beam(Y, v3(sx * hx, 2.3, land), v3(sx * hx, top - 0.2, sea), 0.11);
      // side tie-beam & mid-leg inward bay floodlights
      P.box(L, 0.18, 0.09, 0.34, sx * hx, 2.14, (sea + land) / 2);
      for (const z of [sea, land]) P.box(L, 0.12, 0.12, 0.22, sx * (hx - 0.16), 4.9, z);
    }
    // open-frame zig-zag stair tower with intermediate landings on the land-side leg
    const stX = hx + 0.38;
    for (const cx of [-0.2, 0.2]) for (const cz of [-0.2, 0.2]) P.box(D, 0.035, top - 0.9, 0.035, stX + cx, top / 2 + 0.35, land + cz);
    for (let fl = 0; fl < 5; fl++) {
      const y0 = 1.0 + fl * 1.28;
      const y1 = y0 + 1.28;
      const dz = fl % 2 === 0 ? 0.18 : -0.18;
      P.box(D, 0.44, 0.035, 0.44, stX, y0, land);
      P.beam(D, v3(stX, y0, land - dz), v3(stX, y1, land + dz), 0.18, 0.04);
      if (fl >= 1) P.box(L, 0.06, 0.12, 0.2, stX + 0.21, y0 + 0.45, land);
    }
    // A-frame and apex
    const apex = (sx: number) => v3(sx * 0.42, 11.9, 2.5);
    for (const sx of [-1, 1]) {
      P.beam(Y, v3(sx * hx, top + 0.2, sea), apex(sx), 0.22);
      P.beam(Y, v3(sx * hx, top + 0.2, land), apex(sx), 0.22);
    }
    P.box(Y, 1.1, 0.3, 0.34, 0, 11.95, 2.5);
    P.box(R, 0.15, 0.15, 0.15, 0, 12.18, 2.5);
    for (const sx of [-1, 1]) P.box(L, 0.2, 0.08, 0.18, sx * 0.34, 11.77, 2.5);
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
    // cross ties & downward floodlights along seaward boom and backreach
    for (let z = sea - 1; z > -7.9; z -= 1.35) P.beam(Y, bp(-0.34, -0.25, z), bp(0.34, -0.25, z), 0.08);
    for (const lz of [-0.6, -2.5, -4.4, -6.2, -7.5]) {
      for (const sx of [-1, 1]) {
        const lp = bp(sx * 0.44, -0.34, lz);
        P.box(L, 0.18, 0.1, 0.28, lp.x, lp.y, lp.z);
      }
    }
    const headLp = bp(0, -0.34, -7.85);
    P.box(L, 0.56, 0.11, 0.2, headLp.x, headLp.y, headLp.z);
    for (let z = sea + 1.5; z < 9.2; z += 1.5) P.beam(Y, v3(-0.34, boomY - 0.25, z), v3(0.34, boomY - 0.25, z), 0.08);
    for (const lz of [2.6, 5.2, 6.8, 8.8]) {
      for (const sx of [-1, 1]) P.box(L, 0.18, 0.1, 0.28, sx * 0.44, boomY - 0.34, lz);
    }
    P.box(L, 0.56, 0.1, 0.18, 0, boomY - 0.34, 9.1);
    P.beam(Y, bp(-0.42, 0, -7.95), bp(0.42, 0, -7.95), 0.4, 0.62); // boom head
    const tipLight = bp(0, 0.4, -7.9);
    P.box(R, 0.13, 0.13, 0.13, tipLight.x, tipLight.y, tipLight.z);
    // machinery house + maintenance monorail beam + ventilation louvers + electrical room + service lights
    P.box(Wt, 1.4, 1.05, 2.1, 0, boomY + 0.8, 7.6);
    P.box(Y, 1.42, 0.12, 2.12, 0, boomY + 1.36, 7.6);
    P.box(D, 1.44, 0.22, 1.3, 0, boomY + 0.9, 7.55); // side louver band
    P.box(Y, 0.14, 0.16, 1.2, 0, boomY + 1.25, 9.0); // rear maintenance monorail hoist
    P.box(Wt, 1.0, 0.7, 1.1, 0, top + 0.56, land - 0.7);
    for (const sx of [-1, 1]) P.box(L, 0.06, 0.08, 1.55, sx * 0.73, boomY + 1.24, 7.6);
    for (const sx of [-1, 1]) for (const bz of [6.52, 8.68]) P.box(L, 0.26, 0.09, 0.06, sx * 0.42, boomY + 1.18, bz);
    P.box(R, 0.11, 0.11, 0.11, 0, boomY + 1.48, 8.55);
    for (const sx of [-1, 1]) P.box(L, 0.05, 0.07, 0.65, sx * 0.53, top + 0.8, land - 0.7);
    return P.geometry();
  }

  private buildCranes() {
    const lampMat = this.registerGlow(new THREE.MeshStandardMaterial({ color: '#fff8e6', emissive: '#ffe6a8' }), 1.6, 5.2);
    const craneOrange = this.registerGlow(std(C.crane, { roughness: 0.45, metalness: 0.3, emissive: '#ff9a26' }), 0.06, 0.28);
    const mats = [craneOrange, std('#2a2f36', { roughness: 0.68, metalness: 0.35 }), this.beaconMat, lampMat];
    // All 6 STS cranes are active: build working geometry once (no unused raised boom allocation).
    const working = this.stsGeometry(false);
    const perMat: THREE.BufferGeometry[][] = mats.map(() => []);
    const addCraneAt = (x: number) => {
      working.groups.forEach((gr) => {
        const part = new THREE.BufferGeometry();
        for (const name of Object.keys(working.attributes)) part.setAttribute(name, working.attributes[name]);
        part.setIndex(Array.from(working.index!.array.slice(gr.start, gr.start + gr.count)));
        const nonIdx = part.toNonIndexed().translate(x, 0, 0);
        part.dispose();
        perMat[gr.materialIndex!].push(nonIdx);
      });
    };

    const cabin = craneOrange;
    const glass = this.registerGlow(std(C.glass, { roughness: 0.12, metalness: 0.4, emissive: '#ffd58a' }), 0.25, 2.6);
    const dark = std('#2a2f36', { roughness: 0.65, metalness: 0.35 });
    const spreaderMat = this.registerGlow(std('#e8b22c', { roughness: 0.48, metalness: 0.25, emissive: '#e8a820' }), 0.04, 0.26);

    // Instanced geometries shared across all 6 trolleys (8 draw calls total vs 48 individual meshes)
    const bodyP = new Parts();
    bodyP.box(0, 0.84, 0.34, 0.96, 0, 0, 0);
    bodyP.box(1, 0.44, 0.38, 0.44, 0.18, -0.37, -0.28);
    bodyP.box(2, 0.28, 0.07, 0.22, 0.18, -0.58, -0.28);
    bodyP.box(2, 0.22, 0.08, 0.28, -0.34, -0.2, -0.25);
    bodyP.box(2, 0.22, 0.08, 0.28, -0.34, -0.2, 0.25);
    bodyP.box(2, 0.22, 0.08, 0.28, 0.34, -0.2, 0.25);
    const trolleyBodyGeo = bodyP.geometry();
    const trolleyBodyMats = [cabin, glass, lampMat];

    const cableP = new Parts();
    for (const cx of [-0.28, 0.28]) for (const cz of [-0.09, 0.09]) cableP.box(0, 0.022, 1, 0.022, cx, -0.5, cz);
    const cablesGeo = cableP.geometry();

    const spP = new Parts();
    spP.box(0, 1.26, 0.08, 0.26, 0, 0, 0);
    spP.box(1, 0.54, 0.13, 0.22, 0, 0.1, 0);
    for (const sx of [-0.61, 0.61]) spP.box(1, 0.08, 0.11, 0.29, sx, -0.01, 0);
    for (const sx of [-0.46, 0.46]) spP.box(2, 0.16, 0.04, 0.28, sx, -0.04, 0);
    const spreaderGeo = spP.geometry();
    const spreaderMats = [spreaderMat, dark, lampMat];

    const nSts = STS_XS.length;
    this.trolleyBodies = new THREE.InstancedMesh(trolleyBodyGeo, trolleyBodyMats, nSts);
    this.trolleyCables = new THREE.InstancedMesh(cablesGeo, dark, nSts);
    this.trolleySpreaders = new THREE.InstancedMesh(spreaderGeo, spreaderMats, nSts);
    this.trolleyBoxes = new THREE.InstancedMesh(this.containerGeo6, this.containerMat, nSts);
    for (const m of [this.trolleyBodies, this.trolleyCables, this.trolleySpreaders, this.trolleyBoxes]) {
      m.frustumCulled = false;
      this.scene.add(m);
    }

    // Pack all 6 STS-01..06 nameplates into 1 single texture atlas + 1 merged mesh (saves 5 draw calls + 5 textures)
    const signCv = document.createElement('canvas');
    signCv.width = 256;
    signCv.height = 48 * nSts;
    const sx2d = signCv.getContext('2d')!;
    const signTex = new THREE.CanvasTexture(signCv);
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = 4;
    const drawSigns = () => {
      sx2d.fillStyle = C.night;
      sx2d.fillRect(0, 0, signCv.width, signCv.height);
      sx2d.fillStyle = C.sand;
      sx2d.font = '800 34px "Big Shoulders Display", Impact, sans-serif';
      sx2d.textAlign = 'center';
      sx2d.textBaseline = 'middle';
      for (let i = 0; i < nSts; i++) sx2d.fillText(`HTIT · STS-0${i + 1}`, 128, i * 48 + 26);
      signTex.needsUpdate = true;
    };
    drawSigns();
    if (document.fonts && !document.fonts.check('800 34px "Big Shoulders Display"')) document.fonts.ready.then(drawSigns);
    const signMat = this.registerGlow(
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: '#ffffff',
        roughness: 0.5,
      }),
      0.28,
      2.0,
    );
    const signGeos: THREE.BufferGeometry[] = [];
    const col = new THREE.Color();

    // STS-01..06 run west → east with the yard, from block A (berth 3) to block B (berth 4)
    STS_XS.forEach((x, i) => {
      addCraneAt(x);
      const sg = new THREE.PlaneGeometry(1.75, 0.34);
      const uv = sg.attributes.uv as THREE.BufferAttribute;
      const vTop = 1 - i / nSts;
      const vBot = 1 - (i + 1) / nSts;
      for (let k = 0; k < uv.count; k++) uv.setY(k, vBot + uv.getY(k) * (vTop - vBot));
      sg.rotateY(Math.PI).translate(x, 7.5, 0.9);
      signGeos.push(sg);

      this.trolleyBoxes!.setColorAt(i, col.set(CONTAINER_COLORS[i % CONTAINER_COLORS.length]));

      const onFeeder = x < 0;
      const k = FEEDER.scale;
      this.trolleys.push({
        x,
        z: 0,
        phase: i * 1.37,
        seaZ: onFeeder ? -0.1 - 2.55 * k : -4.2,
        seaDrop: onFeeder ? 2.3 + 4.5 * (1 - k) : 2.3,
      });
    });
    const signMesh = new THREE.Mesh(mergeGeometries(signGeos)!, signMat);
    for (const sg of signGeos) sg.dispose();
    this.scene.add(signMesh);

    working.dispose();
    const slots = perMat.map((list, mi) => ({ list, mi })).filter((x) => x.list.length);
    const mergedSlots = slots.map((x) => {
      const m = mergeGeometries(x.list)!;
      for (const g of x.list) g.dispose();
      return m;
    });
    const merged = mergeGeometries(mergedSlots, true)!;
    for (const m of mergedSlots) m.dispose();
    merged.groups.forEach((g, i) => (g.materialIndex = slots[i].mi));
    const cranes = new THREE.Mesh(merged, mats);
    cranes.castShadow = cranes.receiveShadow = true;
    this.scene.add(cranes);
    this.updateTrolleys(0);
  }

  private updateTrolleys(t: number) {
    if (!this.trolleyBodies || !this.trolleyCables || !this.trolleySpreaders || !this.trolleyBoxes) return;
    const idQ = this.tmpQ.identity();
    for (let i = 0; i < this.trolleys.length; i++) {
      const tr = this.trolleys[i];
      const a = t * 0.35 + tr.phase;
      const s = Math.sin(a);
      const z = THREE.MathUtils.lerp(tr.seaZ, 2.6, (s + 1) / 2);
      tr.z = z;
      const drop = Math.pow(Math.abs(s), 10) * (s > 0 ? 5.7 : tr.seaDrop);
      const cableLen = 1.0 + drop;
      this.tmpM.makeTranslation(tr.x, 7.85, z);
      this.trolleyBodies.setMatrixAt(i, this.tmpM);
      this.tmpM.compose(this.tmpV.set(tr.x, 7.85, z), idQ, this.tmpS.set(1, cableLen, 1));
      this.trolleyCables.setMatrixAt(i, this.tmpM);
      this.tmpS.set(1, 1, 1);
      this.tmpM.makeTranslation(tr.x, 7.85 - cableLen - 0.04, z);
      this.trolleySpreaders.setMatrixAt(i, this.tmpM);
      if (Math.cos(a) > 0) {
        this.tmpM.makeTranslation(tr.x, 7.85 - cableLen - 0.2, z);
        this.trolleyBoxes.setMatrixAt(i, this.tmpM);
      } else {
        this.trolleyBoxes.setMatrixAt(i, this.zero);
      }
    }
    this.trolleyBodies.instanceMatrix.needsUpdate = true;
    this.trolleyCables.instanceMatrix.needsUpdate = true;
    this.trolleySpreaders.instanceMatrix.needsUpdate = true;
    this.trolleyBoxes.instanceMatrix.needsUpdate = true;
  }

  /** Electric rubber-tyred gantry: legs on tyred bogies, bumper guards, ladder, girders, trolley with hoist, cab, cable reel & lights. */
  private rtgGeometry() {
    const P = new Parts();
    const W = 0,
      D = 1,
      G = 2,
      S = 0,
      N = 0,
      L = 3;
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
    // main girders with livery stripe, top safety rail & outboard/corner LED floodlights
    for (const x of [-lx, lx]) {
      const sx = x > 0 ? 1 : -1;
      P.box(S, 0.2, 0.24, span + 0.28, x, GROUND + h + 0.25, 0);
      P.box(N, 0.21, 0.07, span + 0.24, x, GROUND + h + 0.25, 0);
      P.box(D, 0.02, 0.02, span + 0.24, x + (x > 0 ? 0.11 : -0.11), GROUND + h + 0.48, 0);
      for (const lz of [-0.45, 0.45]) P.box(L, 0.12, 0.09, 0.26, sx * 0.69, GROUND + h + 0.14, lz);
      for (const sz of [-1, 1]) {
        P.box(L, 0.13, 0.1, 0.22, sx * 0.72, GROUND + h + 0.24, sz * (span / 2 - 0.05));
        P.box(L, 0.09, 0.08, 0.09, sx * 0.62, GROUND + h + 0.4, sz * (span / 2 + 0.04));
      }
    }
    for (const z of [-span / 2, span / 2]) {
      const sz = z > 0 ? 1 : -1;
      P.box(W, 1.36, 0.2, 0.16, 0, GROUND + h + 0.18, z);
      P.box(L, 0.84, 0.08, 0.06, 0, GROUND + h + 0.2, sz * (span / 2 + 0.09));
    }
    // trolley + 4-rope hoist + trolley worklight bars
    P.box(W, 0.95, 0.3, 0.5, 0, GROUND + h + 0.53, 0.35);
    P.box(S, 0.97, 0.06, 0.52, 0, GROUND + h + 0.7, 0.35);
    for (const dz of [-0.26, 0.26]) P.box(L, 0.48, 0.07, 0.07, 0, GROUND + h + 0.36, 0.35 + dz);
    for (const cx of [-0.28, 0.28]) for (const cz of [-0.07, 0.07]) P.box(D, 0.02, 0.85, 0.02, cx, GROUND + h - 0.05, 0.35 + cz);
    P.box(S, 1.24, 0.07, 0.24, 0, GROUND + h - 0.5, 0.35); // spreader
    // cab hanging under the girder + under-cab worklight, e-house, cable reel & bogie runway lamps
    P.box(G, 0.26, 0.26, 0.26, lx - 0.05, GROUND + h - 0.05, -0.45);
    P.box(L, 0.2, 0.06, 0.2, lx - 0.05, GROUND + h - 0.2, -0.45);
    P.box(W, 0.55, 0.42, 0.34, 0, GROUND + 0.6, span / 2);
    P.cyl(D, 0.2, 0.16, -0.32, GROUND + 0.58, span / 2 + 0.14, 'z', 14);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) P.box(L, 0.12, 0.07, 0.18, sx * 0.72, GROUND + 0.36, sz * (span / 2));
    }
    return P.geometry();
  }

  private buildRTGs() {
    // yellow all over like the STS cranes; only tyres, glass and lamps keep their own colour
    const yellow = this.registerGlow(std(C.crane, { roughness: 0.44, metalness: 0.28, emissive: '#ff9a26' }), 0.06, 0.28);
    const rtgLamp = this.registerGlow(new THREE.MeshStandardMaterial({ color: '#fff8e6', emissive: '#ffe6a8' }), 1.6, 5.4);
    const rtgGlass = this.registerGlow(std(C.glass, { roughness: 0.12, metalness: 0.35, emissive: '#ffd58a' }), 0.25, 2.6);
    const mats = [yellow, std('#1d2026', { roughness: 0.85 }), rtgGlass, rtgLamp];
    const blocks = yardBlocks();
    for (let i = 0; i < 24; i++) {
      const b = blocks[(i * 5) % blocks.length];
      const range = (b.x1 - b.x0) / 2 - 1.2;
      this.rtgData.push({
        x0: (b.x0 + b.x1) / 2,
        z: (b.z0 + b.z1) / 2 + 0.1,
        range,
        phase: rand() * 6.28,
      });
    }
    this.activeRtgCount = this.rtgData.length;
    // the neighbour's gantries stay parked (positioned once at init)
    neighbourBlocks()
      .filter((_, i) => i % 4 === 1)
      .forEach((b) =>
        this.rtgData.push({
          x0: b.x0 + 2 + rand() * (b.x1 - b.x0 - 4),
          z: (b.z0 + b.z1) / 2 + 0.1,
          range: 0,
          phase: 0,
        }),
      );
    this.rtgs = new THREE.InstancedMesh(this.rtgGeometry(), mats, this.rtgData.length);
    this.rtgs.receiveShadow = true;
    this.rtgs.frustumCulled = false;
    this.updateRTGs(0, true);
    this.scene.add(this.rtgs);
  }

  private updateRTGs(t: number, includeParked = false) {
    const limit = includeParked ? this.rtgData.length : this.activeRtgCount;
    const syncPools = Boolean(this.rtgPools && (includeParked || this.nightBuffersDirty || this.rtgPools.visible));
    const syncBeams = Boolean(this.rtgBeams && (includeParked || this.nightBuffersDirty || this.rtgBeams.visible));
    const syncDyn = Boolean(this.craneDynPos && this.craneDynPoints && (includeParked || this.nightBuffersDirty || this.craneDynPoints.visible));
    const syncCore = Boolean(this.craneCorePos && this.craneCorePoints && (includeParked || this.nightBuffersDirty || this.craneCorePoints.visible));
    const dyn = this.craneDynPos;
    const core = this.craneCorePos;
    const dynBase = this.trolleys.length;
    const coreBase = this.craneCoreDynOffset + this.trolleys.length;
    const rtgArr = this.rtgs.instanceMatrix.array as Float32Array;
    const poolArr = syncPools ? (this.rtgPools!.instanceMatrix.array as Float32Array) : null;
    const beamArr = syncBeams ? (this.rtgBeams!.instanceMatrix.array as Float32Array) : null;
    for (let i = 0; i < limit; i++) {
      const r = this.rtgData[i];
      const x = r.x0 + Math.sin(t * 0.05 + r.phase) * r.range;
      const off = i * 16;
      if (includeParked) {
        this.tmpM.makeTranslation(x, 0, r.z);
        this.rtgs.setMatrixAt(i, this.tmpM);
      } else {
        // Pure translation update directly into the pre-initialized identity matrix slots
        rtgArr[off + 12] = x;
        rtgArr[off + 14] = r.z;
      }
      if (i < this.activeRtgCount) {
        if (poolArr) {
          if (includeParked || poolArr[off] === 0) {
            this.tmpM.makeTranslation(x, 0, r.z);
            this.rtgPools!.setMatrixAt(i, this.tmpM);
          } else {
            poolArr[off + 12] = x;
            poolArr[off + 14] = r.z;
          }
        }
        if (beamArr) {
          if (includeParked || beamArr[off] === 0) {
            this.tmpM.makeTranslation(x, 0, r.z);
            this.rtgBeams!.setMatrixAt(i, this.tmpM);
          } else {
            beamArr[off + 12] = x;
            beamArr[off + 14] = r.z;
          }
        }
        if (syncDyn && dyn) {
          const v = (dynBase + i * 2) * 3;
          dyn[v] = x;
          dyn[v + 1] = 3.02;
          dyn[v + 2] = r.z - 0.85;
          dyn[v + 3] = x;
          dyn[v + 4] = 3.02;
          dyn[v + 5] = r.z + 0.85;
        }
        if (syncCore && core) {
          const c = (coreBase + i * 5) * 3;
          core[c] = x - 0.72;
          core[c + 1] = 2.94;
          core[c + 2] = r.z - 1.12;
          core[c + 3] = x + 0.72;
          core[c + 4] = 2.94;
          core[c + 5] = r.z - 1.12;
          core[c + 6] = x - 0.72;
          core[c + 7] = 2.94;
          core[c + 8] = r.z + 1.12;
          core[c + 9] = x + 0.72;
          core[c + 10] = 2.94;
          core[c + 11] = r.z + 1.12;
          core[c + 12] = x;
          core[c + 13] = 3.16;
          core[c + 14] = r.z + 0.35;
        }
      }
    }
    this.rtgs.instanceMatrix.needsUpdate = true;
    if (syncPools) this.rtgPools!.instanceMatrix.needsUpdate = true;
    if (syncBeams) this.rtgBeams!.instanceMatrix.needsUpdate = true;
    if (syncDyn) this.craneDynPoints!.geometry.attributes.position.needsUpdate = true;
    if (syncCore) this.craneCorePoints!.geometry.attributes.position.needsUpdate = true;
    this.nightBuffersDirty = false;
  }

  private syncTrolleyLights() {
    const dyn = this.craneDynPos;
    const core = this.craneCorePos;
    const coreBase = this.craneCoreDynOffset;
    const syncDyn = Boolean(dyn && this.craneDynPoints?.visible);
    const syncCore = Boolean(core && this.craneCorePoints?.visible);
    if (!syncDyn && !syncCore) return;
    for (let i = 0; i < this.trolleys.length; i++) {
      const tr = this.trolleys[i];
      if (syncDyn) {
        const v = i * 3;
        dyn![v] = tr.x;
        dyn![v + 1] = 7.35;
        dyn![v + 2] = tr.z;
      }
      if (syncCore) {
        const c = (coreBase + i) * 3;
        core![c] = tr.x;
        core![c + 1] = 7.28;
        core![c + 2] = tr.z - 0.25;
      }
    }
    if (syncDyn) this.craneDynPoints!.geometry.attributes.position.needsUpdate = true;
    if (syncCore) this.craneCorePoints!.geometry.attributes.position.needsUpdate = true;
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
    for (const wx of [0.62, 0.34, -0.55, -0.73])
      parts.push(paint(new THREE.CylinderGeometry(0.075, 0.075, 0.255, 10).rotateX(Math.PI / 2).translate(wx, GROUND + 0.075, 0), '#111214'));
    const tractor = mergeGeometries(parts)!;
    const n = this.lite ? 30 : 50;
    this.trucks = new THREE.InstancedMesh(tractor, std('#ffffff', { vertexColors: true, roughness: 0.52, metalness: 0.15 }), n);
    const truckBoxGeo = this.containerGeo5.clone().translate(-0.2, GROUND + 0.285, 0);
    this.truckBoxes = new THREE.InstancedMesh(truckBoxGeo, this.containerMat, n);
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
    const LUT_N = 256;
    loops.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
        true,
        'catmullrom',
        0.1,
      );
      // Pre-sample arc-length parameterized (x, z, cosYaw, sinYaw) once at init so updateTrucks runs in O(1)
      // without 100 binary searches + 150 spline evaluations per frame.
      const lut = new Float32Array(LUT_N * 4);
      for (let s = 0; s < LUT_N; s++) {
        const u = s / LUT_N;
        curve.getPointAt(u, this.tmpV);
        curve.getTangentAt(u, this.tmpTan);
        const yaw = Math.atan2(-this.tmpTan.z, this.tmpTan.x);
        const o = s * 4;
        lut[o] = this.tmpV.x;
        lut[o + 1] = this.tmpV.z;
        lut[o + 2] = Math.cos(yaw);
        lut[o + 3] = Math.sin(yaw);
      }
      this.truckPaths.push({ lut, samples: LUT_N, speed: 0.006 + rand() * 0.004 });
    });
    const cabs = ['#f0b23a', '#e8ebef', '#2f6e9e', '#b8432c', '#e8ebef'];
    for (let i = 0; i < n; i++) {
      this.trucks.setColorAt(i, col.set(cabs[i % cabs.length]));
      this.truckBoxes.setColorAt(i, col.set(CONTAINER_COLORS[(i * 7) % CONTAINER_COLORS.length]));
      this.truckLaden.push(i % 3 !== 1);
      // Initialize identity matrix slots once so updateTrucks only writes rotation/translation entries
      this.tmpM.identity();
      this.trucks.setMatrixAt(i, this.tmpM);
      this.truckBoxes.setMatrixAt(i, this.truckLaden[i] ? this.tmpM : this.zero);
    }
    for (const m of [this.trucks, this.truckBoxes]) m.frustumCulled = false;
    this.updateTrucks(0);
    this.scene.add(this.trucks, this.truckBoxes);
  }

  private updateTrucks(t: number) {
    const n = this.trucks.count;
    const pLen = this.truckPaths.length;
    const per = Math.ceil(n / pLen);
    const tArr = this.trucks.instanceMatrix.array as Float32Array;
    const bArr = this.truckBoxes.instanceMatrix.array as Float32Array;
    for (let i = 0; i < n; i++) {
      const path = this.truckPaths[i % pLen];
      const slot = Math.floor(i / pLen);
      const u = (((t * path.speed + slot / per) % 1) + 1) % 1;
      const f = u * path.samples;
      const i0 = f | 0;
      const frac = f - i0;
      const o0 = (i0 % path.samples) * 4;
      const o1 = ((i0 + 1) % path.samples) * 4;
      const lut = path.lut;
      const x = lut[o0] + (lut[o1] - lut[o0]) * frac;
      const z = lut[o0 + 1] + (lut[o1 + 1] - lut[o0 + 1]) * frac;
      let c = lut[o0 + 2] + (lut[o1 + 2] - lut[o0 + 2]) * frac;
      let s = lut[o0 + 3] + (lut[o1 + 3] - lut[o0 + 3]) * frac;
      const invLen = 1 / (Math.hypot(c, s) || 1);
      c *= invLen;
      s *= invLen;
      // Column-major Y-rotation + translation matrix directly in Float32Array
      const off = i * 16;
      tArr[off] = c;
      tArr[off + 2] = -s;
      tArr[off + 8] = s;
      tArr[off + 10] = c;
      tArr[off + 12] = x;
      tArr[off + 14] = z;
      if (this.truckLaden[i]) {
        bArr[off] = c;
        bArr[off + 2] = -s;
        bArr[off + 8] = s;
        bArr[off + 10] = c;
        bArr[off + 12] = x;
        bArr[off + 14] = z;
      }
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
    // the OUT lanes stand forward toward the road (+z), the IN lanes set back toward the terminal (-z)
    const med = -9.6 + half * pitch;
    const dzAt = (x: number) => (x < med ? GATE_STAGGER.out : GATE_STAGGER.in);
    // 0 steel, 1 (unused), 2 (unused), 3 booth white, 4 glass, 5 red barrier, 6 camera dark, 7 soffit LED, 8 yellow bollard
    // safety median kerb dividing the OUT lanes (-x) from the IN lanes (+x)
    P.box(8, 0.24, 0.18, 6.2 + GATE_STAGGER.out - GATE_STAGGER.in, med, GROUND + 0.09, 61 + (GATE_STAGGER.out + GATE_STAGGER.in) / 2);
    for (let i = 0; i <= n; i++) {
      const lx = -9.6 + i * pitch;
      const colH = WING.under(lx) - GROUND;
      // a column on the median carries both blocks' plates
      const colDz = i === half ? [GATE_STAGGER.out, GATE_STAGGER.in] : [i < half ? GATE_STAGGER.out : GATE_STAGGER.in];
      for (const cdz of colDz) {
        P.box(0, 0.18, colH, 0.18, lx, GROUND + colH / 2, 59.2 + cdz);
        P.box(0, 0.18, colH, 0.18, lx, GROUND + colH / 2, 62.8 + cdz);
      }
      if (i < n) {
        const isIn = i >= half;
        const dz = isIn ? GATE_STAGGER.in : GATE_STAGGER.out;
        const bx = lx + 0.42;
        P.box(3, 0.5, 0.9, 0.9, bx, GROUND + 0.45, 61 + dz);
        P.box(4, 0.52, 0.3, 0.92, bx, GROUND + 0.72, 61 + dz);
        P.box(0, 0.16, 0.15, 3.6, bx, GROUND + 0.075, 61 + dz); // kerb island
        // yellow protective bollards at both ends of booth island
        for (const bz of [59.35, 62.65]) P.cyl(8, 0.04, 0.36, bx, GROUND + 0.25, bz + dz, 'y', 6);
        // under-canopy LED soffit strip illuminating each lane
        P.box(7, 0.22, 0.04, 3.8, lx + pitch / 2, WING.under(lx + pitch / 2) - 0.04, 61 + dz);
        // red/white striped barrier arms: the outermost lane on each side stands by, the rest are open.
        // Each arm sits at the lane's exit: IN lanes on the terminal side (inner, -z), OUT lanes on the road side (outer, +z)
        const open = i >= 1 && i <= n - 2;
        const barZ = (isIn ? 58.7 : 63.3) + dz;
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
    // the lane board hangs under the front edge on steel rods that lengthen toward the raised tips;
    // name-board masts stand off the OCR portal truss — both share slot 0 steel in P
    for (const hx of [-9.6, (-9.6 + med) / 2, med - 0.3, med + 0.3, (med + 9.6) / 2, 9.6]) {
      const top = WING.under(hx);
      const len = top - WING.ledTop;
      P.box(0, 0.07, len, 0.07, hx, WING.ledTop + len / 2, 63.5 + dzAt(hx));
    }
    const signY = 3.3 + 1.6 + WING.thick + 0.75;
    for (const mx of [-4.2, 4.2]) P.box(0, 0.14, signY - (GROUND + 3.02), 0.14, mx, (signY + GROUND + 3.02) / 2, 56.4);
    g.add(
      P.mesh([
        std('#d9dde3', { roughness: 0.38, metalness: 0.45 }),
        std('#406ab3', { roughness: 0.48 }),
        new THREE.MeshStandardMaterial({
          color: C.sand,
          emissive: C.sand,
          emissiveIntensity: 0.65,
        }),
        std('#f0f1ef', { roughness: 0.48 }),
        std(C.glass, {
          roughness: 0.12,
          metalness: 0.35,
          emissive: '#ffcf7a',
          emissiveIntensity: 0.18,
        }),
        std('#c8372b', { roughness: 0.48 }),
        std('#1d2026', { roughness: 0.7 }),
        this.registerGlow(
          new THREE.MeshStandardMaterial({
            color: '#f5fbff',
            emissive: '#d8eeff',
          }),
          1.1,
          2.9,
        ),
        std('#f0b830', { roughness: 0.48 }),
      ]),
    );
    // Folded-plate canopy, all white: merge all plates into 1 mesh and all edge glows into 1 mesh (2 draw calls vs ~68 per gate)
    const roofMat = std('#f4f5f3', { roughness: 0.4, metalness: 0.08 });
    const edgeGlow = this.registerGlow(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eef6ff' }), 0.65, 2.2);
    const roofGeos: THREE.BufferGeometry[] = [];
    const edgeGeos: THREE.BufferGeometry[] = [];
    for (const stroke of roofStrokes()) {
      for (let i = 0; i < stroke.length - 1; i++) {
        const [x0, ya] = stroke[i];
        const [x1, yb] = stroke[i + 1];
        const yAt = (x: number) => ya + ((yb - ya) * (x - x0)) / (x1 - x0);
        // a plate that crosses the median is cut there: each half rides with its own block of lanes
        const spans =
          x0 < med && x1 > med
            ? [
                [x0, med],
                [med, x1],
              ]
            : [[x0, x1]];
        for (const [xa, xb] of spans) {
          const dz = dzAt((xa + xb) / 2);
          const back = WING.cz - WING.depth + dz,
            front = WING.cz + WING.depth + dz;
          roofGeos.push(
            spanSlab(
              xa,
              xb,
              yAt,
              (x) => yAt(x) + WING.thick,
              () => back,
              () => front,
              1,
            ),
          );
          for (const side of [-1, 1]) {
            const inner = WING.cz + dz + side * (WING.depth - 0.16);
            const outer = WING.cz + dz + side * (WING.depth + 0.025);
            edgeGeos.push(
              spanSlab(
                xa,
                xb,
                (x) => yAt(x) - 0.06,
                (x) => yAt(x) + 0.02,
                () => (side < 0 ? outer : inner),
                () => (side < 0 ? inner : outer),
                1,
              ),
            );
          }
        }
      }
    }
    const roofMesh = new THREE.Mesh(mergeGeometries(roofGeos)!, roofMat);
    for (const rg of roofGeos) rg.dispose();
    roofMesh.castShadow = roofMesh.receiveShadow = true;
    const edgeMesh = new THREE.Mesh(mergeGeometries(edgeGeos)!, edgeGlow);
    for (const eg of edgeGeos) eg.dispose();
    g.add(roofMesh, edgeMesh);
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
    const ledMat = this.registerGlow(
      new THREE.MeshStandardMaterial({
        map: ledTex,
        emissiveMap: ledTex,
        emissive: '#ffffff',
        roughness: 0.4,
      }),
      0.95,
      1.85,
    );
    // the fascia breaks at the median: merge both staggered halves into 1 mesh
    const ledGeos: THREE.BufferGeometry[] = [];
    for (const [xa, xb] of [
      [-9.6, med],
      [med, 9.6],
    ]) {
      if (xb - xa < 0.01) continue;
      const geo = new THREE.PlaneGeometry(xb - xa, 0.58);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setX(k, (xa + 9.6 + uv.getX(k) * (xb - xa)) / 19.2);
      geo.translate((xa + xb) / 2, WING.ledTop - 0.29, 63.54 + dzAt((xa + xb) / 2));
      ledGeos.push(geo);
    }
    if (ledGeos.length) {
      g.add(new THREE.Mesh(mergeGeometries(ledGeos)!, ledMat));
      for (const lg of ledGeos) lg.dispose();
    }
    // name board on the canopy: solid navy frame + front/back lit plates (2 draw calls instead of 6)
    const board = textTexture(title, 1024, 96, C.night, C.sand);
    const boardMat = this.registerGlow(
      new THREE.MeshStandardMaterial({
        map: board,
        emissiveMap: board,
        emissive: '#ffffff',
        roughness: 0.55,
      }),
      0.4,
      1.45,
    );
    const signBox = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.9, 0.12), std(C.night));
    signBox.position.set(0, signY, 56.4);
    signBox.castShadow = true;
    const boardFaceGeos = [
      new THREE.PlaneGeometry(10.4, 0.9).translate(0, signY, 56.462),
      new THREE.PlaneGeometry(10.4, 0.9).rotateY(Math.PI).translate(0, signY, 56.338),
    ];
    const signFaces = new THREE.Mesh(mergeGeometries(boardFaceGeos)!, boardMat);
    for (const bg of boardFaceGeos) bg.dispose();
    g.add(signBox, signFaces);
    return g;
  }

  /** Land-side row behind berth 4 (office, L-shaped workers' house, technical house), substation & perimeter fence. */
  private buildings() {
    const g = new THREE.Group();
    // administration building
    const office = windowTexture(14, 5, '#e4e6e9', '#33404f', 0.28);
    const wall = this.registerGlow(
      new THREE.MeshStandardMaterial({
        map: office.map,
        emissiveMap: office.glow,
        emissive: '#ffd08a',
        roughness: 0.42,
        metalness: 0.15,
      }),
      0.45,
      2.0,
    );
    const roof = std('#9aa1ab');
    const adm = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 4.4), wall);
    adm.position.set(16, GROUND + 1.1, 62);
    adm.castShadow = adm.receiveShadow = true;
    const admRoof = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.4).rotateX(-Math.PI / 2), roof);
    admRoof.position.set(16, GROUND + 2.205, 62);
    admRoof.receiveShadow = true;
    g.add(adm, admRoof);
    // illuminated HTIT rooftop sign on the admin building (2 draw calls instead of 6)
    const roofSignTex = textTexture('HTIT', 256, 80, C.night, C.sand);
    const roofSignMat = this.registerGlow(
      new THREE.MeshStandardMaterial({
        map: roofSignTex,
        emissiveMap: roofSignTex,
        emissive: '#ffffff',
        roughness: 0.5,
      }),
      0.45,
      1.6,
    );
    const roofSignBox = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 0.1), std(C.night));
    roofSignBox.position.set(16, GROUND + 2.65, 59.95);
    const rsGeos = [
      new THREE.PlaneGeometry(2.8, 0.65).translate(16, GROUND + 2.65, 60.002),
      new THREE.PlaneGeometry(2.8, 0.65).rotateY(Math.PI).translate(16, GROUND + 2.65, 59.898),
    ];
    const roofSignFaces = new THREE.Mesh(mergeGeometries(rsGeos)!, roofSignMat);
    for (const rg of rsGeos) rg.dispose();
    g.add(roofSignBox, roofSignFaces);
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
    for (const [x0, x1] of [
      [-17.8, -12.5],
      [12.5, 41.5],
    ] as const) {
      P.box(5, x1 - x0, 0.05, 0.04, (x0 + x1) / 2, GROUND + 0.52, 66.2);
      P.box(5, x1 - x0, 0.05, 0.04, (x0 + x1) / 2, GROUND + 0.24, 66.2);
      for (let fx = x0; fx <= x1; fx += 2.2) P.box(4, 0.04, 0.6, 0.04, fx, GROUND + 0.3, 66.2);
    }
    g.add(
      P.mesh([
        std('#e6e8eb', { roughness: 0.48 }),
        std(C.glass, {
          roughness: 0.1,
          metalness: 0.35,
          emissive: '#ffcf7a',
          emissiveIntensity: 0.18,
        }),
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
    const roofGeo = new THREE.ExtrudeGeometry(gable, {
      depth: 10.4,
      bevelEnabled: false,
    });
    roofGeo.rotateY(Math.PI / 2);
    const gableRoof = new THREE.Mesh(roofGeo, std('#406ab3', { roughness: 0.48, metalness: 0.35 }));
    gableRoof.position.set(tx - 5.2, GROUND + 1.6, 61.2);
    gableRoof.castShadow = gableRoof.receiveShadow = true;
    g.add(gableRoof);
    // workers' house: L-shaped three-storey block between the office and the technical house —
    // a long wing along the yard front, a short wing reaching back on the technical-house side,
    // so the right angle sits in the seaward corner of the footprint facing the yard gate
    const dorm = std('#d9d4c8', { roughness: 0.6 });
    const dormWin = windowTexture(10, 3, '#e9e4d8', '#33404f', 0.32);
    const dormWall = this.registerGlow(
      new THREE.MeshStandardMaterial({
        map: dormWin.map,
        emissiveMap: dormWin.glow,
        emissive: '#ffd08a',
        roughness: 0.5,
      }),
      0.42,
      1.85,
    );
    const wing = (x0: number, x1: number, z0: number, z1: number) => {
      const w = x1 - x0,
        d = z1 - z0,
        h = 1.35;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dormWall);
      m.position.set((x0 + x1) / 2, GROUND + h / 2, (z0 + z1) / 2);
      m.castShadow = m.receiveShadow = true;
      const rf = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), dorm);
      rf.position.set((x0 + x1) / 2, GROUND + h + 0.005, (z0 + z1) / 2);
      rf.receiveShadow = true;
      g.add(m, rf);
    };
    wing(22, 28, 58.4, 60.6);
    wing(25.8, 28, 60.6, 64.6);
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
    for (const [x0, x1] of [
      [-41.5, -39],
      [-14, -13],
      [13.5, 41.5],
    ])
      for (let x = x0; x < x1; x += 1.6) pts.push(v3(x + rand() * 0.4, GROUND, 67.2));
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
    const im = new THREE.InstancedMesh(geo, lam('#ffffff', { vertexColors: true }), pts.length);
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
    im.castShadow = false;
    im.receiveShadow = true;
    return im;
  }

  /** High-mast floodlights over both terminals + dedicated STS & eRTG lighting layers. */
  private lights() {
    const glowTex = glowDotTexture();
    const pole = new THREE.CylinderGeometry(0.05, 0.08, 4.6, 8).translate(0, GROUND + 2.3, 0);
    const head = mergeGeometries([
      new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12).translate(0, GROUND + 4.62, 0),
      new THREE.BoxGeometry(0.36, 0.07, 0.09).translate(0, GROUND + 4.67, 0),
      new THREE.BoxGeometry(0.09, 0.07, 0.36).translate(0, GROUND + 4.67, 0),
    ])!;
    const spots: [number, number][] = [];
    for (let x = -36; x <= 40; x += 8.5) for (const z of [laneZ(0), laneZ(4), laneZ(8), laneZ(12), 54]) spots.push([x, z]);
    for (let x = -118; x <= -50; x += 11) for (const z of [8, 22, 36, 52]) spots.push([x, z]);
    const poles = new THREE.InstancedMesh(pole, std('#8a9099', { metalness: 0.3, roughness: 0.4 }), spots.length);
    const headMat = this.registerGlow(new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffe2a0' }), 0.9, 3.8);
    const heads = new THREE.InstancedMesh(head, headMat, spots.length);
    const haloPos = new Float32Array(spots.length * 3);
    spots.forEach(([x, z], k) => {
      this.tmpM.compose(this.tmpV.set(x, 0, z), this.tmpQ.identity(), this.tmpS);
      poles.setMatrixAt(k, this.tmpM);
      heads.setMatrixAt(k, this.tmpM);
      haloPos[k * 3] = x;
      haloPos[k * 3 + 1] = GROUND + 4.72;
      haloPos[k * 3 + 2] = z;
    });
    const haloGeo = new THREE.BufferGeometry();
    haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
    this.floodMat = new THREE.PointsMaterial({
      map: glowTex,
      color: '#f5dc93',
      size: this.lite ? 6.8 : 8.2,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.floodPoints = new THREE.Points(haloGeo, this.floodMat);
    this.floodPoints.visible = false;
    this.floodPoints.frustumCulled = false;

    const makePointLayer = (pos: Float32Array, color: string, size: number, opacity: number, visible = false) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        map: glowTex,
        color,
        size,
        sizeAttenuation: true,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const pts = new THREE.Points(geo, mat);
      pts.visible = visible;
      pts.frustumCulled = false;
      return { pts, mat };
    };

    // 1. Dedicated static STS floodlight halos (12 per STS = 72 points)
    const stsHaloPts: number[] = [];
    for (const cx of STS_XS) {
      for (const z of [-1.2, -3.5, -5.8, -7.5]) stsHaloPts.push(cx, 7.95, z);
      for (const z of [5.4, 8.2]) stsHaloPts.push(cx, 7.95, z);
      for (const z of [1.1, 4.1]) stsHaloPts.push(cx, 7.25, z);
      for (const z of [1.1, 4.1]) stsHaloPts.push(cx, 2.15, z);
      stsHaloPts.push(cx, 9.25, 7.6);
      stsHaloPts.push(cx, 11.75, 2.5);
    }
    ({ pts: this.stsFloodPoints, mat: this.stsFloodMat } = makePointLayer(
      new Float32Array(stsHaloPts),
      '#ffe5a3',
      this.lite ? 5.6 : 6.8,
      0,
    ));

    // 2. Dynamic moving halos (6 STS trolleys + 24 active eRTG twin bridge halos)
    const dynCount = this.trolleys.length + this.activeRtgCount * 2;
    this.craneDynPos = new Float32Array(dynCount * 3);
    ({ pts: this.craneDynPoints, mat: this.craneDynMat } = makePointLayer(
      this.craneDynPos,
      '#ffebb5',
      this.lite ? 3.9 : 4.8,
      0,
    ));

    // 3. Crisp LED fixture-core pinpoint layer (static STS pins + dynamic STS trolley & eRTG pins)
    const staticCorePts: number[] = [];
    for (const cx of STS_XS) {
      for (const lz of [-0.6, -2.5, -4.4, -6.2, -7.5]) for (const sx of [-0.44, 0.44]) staticCorePts.push(cx + sx, 7.96, lz);
      for (const lz of [2.6, 5.2, 6.8, 8.8]) for (const sx of [-0.44, 0.44]) staticCorePts.push(cx + sx, 7.96, lz);
      for (const z of [1.1, 4.1]) for (const lx of [-0.6, 0.6]) for (const y of [7.22, 2.13]) staticCorePts.push(cx + lx, y, z);
      for (const sx of [-0.75, 0.75]) staticCorePts.push(cx + sx, 9.54, 7.6);
      for (const sx of [-0.34, 0.34]) staticCorePts.push(cx + sx, 11.77, 2.5);
      for (let fl = 1; fl <= 4; fl++) staticCorePts.push(cx + 1.4, 1.45 + fl * 1.28, 4.1);
    }
    this.craneCoreDynOffset = staticCorePts.length / 3;
    const coreTotal = this.craneCoreDynOffset + this.trolleys.length + this.activeRtgCount * 5;
    this.craneCorePos = new Float32Array(coreTotal * 3);
    this.craneCorePos.set(staticCorePts);
    ({ pts: this.craneCorePoints, mat: this.craneCoreMat } = makePointLayer(
      this.craneCorePos,
      '#fff8e2',
      this.lite ? 1.4 : 1.75,
      0.18,
      true,
    ));

    // 4. Soft ground / lane light pools under STS cranes and active eRTGs
    const stsPoolParts: THREE.BufferGeometry[] = [];
    for (const cx of STS_XS) {
      stsPoolParts.push(new THREE.PlaneGeometry(4.8, 6.2).rotateX(-Math.PI / 2).translate(cx, GROUND + 0.035, 2.6));
      stsPoolParts.push(new THREE.PlaneGeometry(4.2, 4.6).rotateX(-Math.PI / 2).translate(cx, GROUND + 0.035, 7.2));
    }
    const stsPoolGeo = mergeGeometries(stsPoolParts)!;
    for (const p of stsPoolParts) p.dispose();
    this.stsPoolMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: '#ffe094',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.stsPools = new THREE.Mesh(stsPoolGeo, this.stsPoolMat);
    this.stsPools.visible = false;
    this.stsPools.frustumCulled = false;

    const rtgPoolGeo = new THREE.PlaneGeometry(3.5, 4.5).rotateX(-Math.PI / 2).translate(0, GROUND + 0.035, 0);
    this.rtgPoolMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: '#ffdf91',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.rtgPools = new THREE.InstancedMesh(rtgPoolGeo, this.rtgPoolMat, this.activeRtgCount);
    this.rtgPools.visible = false;
    this.rtgPools.frustumCulled = false;

    // 5. Soft Fresnel-faded volumetric downward light cones for STS and eRTG floodlights
    const stsBeamParts: THREE.BufferGeometry[] = [];
    for (const cx of STS_XS) {
      if (cx > 0) {
        stsBeamParts.push(new THREE.CylinderGeometry(0.26, 2.05, 5.76, 14, 1, true).translate(cx, 5.08, -4.8));
        stsBeamParts.push(new THREE.CylinderGeometry(0.26, 2.05, 5.76, 14, 1, true).translate(cx, 5.08, -1.6));
      } else {
        stsBeamParts.push(new THREE.CylinderGeometry(0.26, 1.95, 6.56, 14, 1, true).translate(cx, 4.68, -3.2));
        stsBeamParts.push(new THREE.CylinderGeometry(0.26, 1.95, 6.56, 14, 1, true).translate(cx, 4.68, -1.0));
      }
      stsBeamParts.push(new THREE.CylinderGeometry(0.42, 2.35, 6.68, 14, 1, true).translate(cx, 3.88, 2.6));
      stsBeamParts.push(new THREE.CylinderGeometry(0.34, 2.25, 7.42, 14, 1, true).translate(cx, 4.25, 7.0));
    }
    const stsBeamGeo = mergeGeometries(stsBeamParts)!;
    for (const b of stsBeamParts) b.dispose();
    this.stsBeamMat = createBeamMaterial('#ffe4a0');
    this.stsBeams = new THREE.Mesh(stsBeamGeo, this.stsBeamMat);
    this.stsBeams.visible = false;
    this.stsBeams.frustumCulled = false;

    const rtgBeamGeo = new THREE.CylinderGeometry(0.65, 1.55, 2.25, 10, 1, true).translate(0, GROUND + 1.18, 0);
    this.rtgBeamMat = createBeamMaterial('#ffe4a0');
    this.rtgBeams = new THREE.InstancedMesh(rtgBeamGeo, this.rtgBeamMat, this.activeRtgCount);
    this.rtgBeams.visible = false;
    this.rtgBeams.frustumCulled = false;

    poles.castShadow = true;
    const g = new THREE.Group();
    g.add(
      poles,
      heads,
      this.floodPoints,
      this.stsFloodPoints,
      this.craneDynPoints,
      this.craneCorePoints,
      this.stsPools,
      this.rtgPools,
      this.stsBeams,
      this.rtgBeams,
      ...this.nightSparkles(glowTex),
    );
    // 6. Real warm local PointLights on desktop: 3 wider lights cover berths + yard at <half the per-pixel PBR loop cost of 7
    if (!this.lite) {
      const specs: [number, number, number, number, number][] = [
        [16, 10.5, 4, 46, 18],
        [-22, 10.5, 16, 48, 17],
        [12, 10.5, 38, 54, 18],
      ];
      for (const [x, y, z, dist, night] of specs) {
        const light = new THREE.PointLight('#ffe2a0', 0, dist, 1.1);
        light.position.set(x, y, z);
        this.localLights.push({ light, night });
        g.add(light);
      }
    }
    this.syncTrolleyLights();
    this.updateRTGs(0, false);
    return g;
  }

  /**
   * Night-shift pinpoint lights, two Points draw calls: the near layer strings warm lamps along both
   * quay edges, the barge berth, the landside fence and the sea bridge, with red beacons on the STS
   * apexes, boom tips and machinery houses; the far layer scatters town and shore lights along Cát Hải.
   */
  private nightSparkles(glowTex: THREE.Texture) {
    const rnd = mulberry32(4117);
    const near: number[] = [];
    const nearCol: number[] = [];
    const warm = new THREE.Color('#ffd98a');
    const led = new THREE.Color('#eaf3ff');
    const red = new THREE.Color('#ff4a3a');
    const put = (arr: number[], col: number[], x: number, y: number, z: number, c: THREE.Color) => {
      arr.push(x, y, z);
      col.push(c.r, c.g, c.b);
    };
    // quay edge lamps along berths 1-4 and the barge berth face
    for (let x = -120; x <= 42; x += 3.2) put(near, nearCol, x, GROUND + 1.25, 0.9, x > -42 ? warm : led);
    for (let z = 2; z <= 27; z += 3.2) put(near, nearCol, 42.6, GROUND + 1.25, z, warm);
    // landside perimeter and the gate plaza
    for (let x = -40; x <= 41; x += 3.6) put(near, nearCol, x, GROUND + 1.0, 66.6, led);
    // sea bridge deck lamps (matching the lamp posts drawn by the bridge)
    const a = new THREE.Vector3(-300, 0, 10);
    const b = new THREE.Vector3(-95, 0, -175);
    for (let t = 0.02; t <= 1; t += 0.035) {
      this.tmpV.copy(a).lerp(b, t);
      put(near, nearCol, this.tmpV.x, 4.55, this.tmpV.z, warm);
    }
    // red aviation beacons atop STS apexes, seaward boom tips and machinery-house rears
    for (const cx of STS_XS) {
      put(near, nearCol, cx, 12.22, 2.5, red);
      put(near, nearCol, cx, 8.72, -7.9, red);
      put(near, nearCol, cx, 9.8, 8.55, red);
    }

    const far: number[] = [];
    const farCol: number[] = [];
    const shore = [new THREE.Color('#ffcf7a'), new THREE.Color('#ffe2a8'), new THREE.Color('#dfeaff')];
    const hills: [number, number, number][] = [
      [150, -190, 30],
      [190, -170, 18],
      [230, -210, 34],
      [110, -230, 26],
      [270, -140, 24],
      [320, -260, 40],
      [60, -300, 22],
    ];
    for (const [hx, hz, r] of hills) {
      const n = Math.round(r * (this.lite ? 0.6 : 1.1));
      for (let i = 0; i < n; i++) {
        const ang = rnd() * Math.PI * 2;
        const rr = r * (0.9 + rnd() * 0.45);
        put(far, farCol, hx + Math.cos(ang) * rr, 0.5 + rnd() * 1.6, hz + Math.sin(ang) * rr, shore[Math.floor(rnd() * 3)]);
      }
    }
    // a thin string of coast-road lights between the islands
    for (let i = 0; i < (this.lite ? 40 : 80); i++) {
      const t = rnd();
      put(far, farCol, THREE.MathUtils.lerp(40, 360, t), 0.6 + rnd() * 0.6, THREE.MathUtils.lerp(-120, -280, t) + (rnd() - 0.5) * 30, shore[Math.floor(rnd() * 3)]);
    }

    const layer = (pos: number[], col: number[], size: number, peak: number) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        map: glowTex,
        vertexColors: true,
        size,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const pts = new THREE.Points(geo, mat);
      pts.visible = false;
      pts.frustumCulled = false;
      this.nightPoints.push({ pts, mat, peak });
      return pts;
    };
    return [layer(near, nearCol, this.lite ? 1.6 : 2.0, 0.95), layer(far, farCol, this.lite ? 3.2 : 4.0, 0.85)];
  }

  /* ------------------------------------------------------------------ measured markers + labels */
  private buildMarkers(labels: SceneLabels) {
    const mat = () =>
      new THREE.MeshBasicMaterial({
        color: C.sand,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      });
    const bar = (x0: number, x1: number, y: number, z: number) => {
      const m = mat();
      const len = x1 - x0;
      const parts = [
        new THREE.BoxGeometry(len, 0.07, 0.07).translate((x0 + x1) / 2, y, z),
        new THREE.BoxGeometry(0.07, 1.2, 0.07).translate(x0, y, z),
        new THREE.BoxGeometry(0.07, 1.2, 0.07).translate(x1, y, z),
      ];
      const mesh = new THREE.Mesh(mergeGeometries(parts)!, m);
      for (const p of parts) p.dispose();
      const g = new THREE.Group();
      g.add(mesh);
      this.scene.add(g);
      return [mesh];
    };
    const rect = (x0: number, z0: number, x1: number, z1: number, y: number) => {
      const m = mat();
      const parts = [
        new THREE.BoxGeometry(x1 - x0, 0.12, 0.12).translate((x0 + x1) / 2, y, z0),
        new THREE.BoxGeometry(x1 - x0, 0.12, 0.12).translate((x0 + x1) / 2, y, z1),
        new THREE.BoxGeometry(0.12, 0.12, z1 - z0).translate(x0, y, (z0 + z1) / 2),
        new THREE.BoxGeometry(0.12, 0.12, z1 - z0).translate(x1, y, (z0 + z1) / 2),
      ];
      const mesh = new THREE.Mesh(mergeGeometries(parts)!, m);
      for (const p of parts) p.dispose();
      this.scene.add(mesh);
      return [mesh];
    };
    const label = (spec: SceneLabelSpec, x: number, y: number, z: number) => {
      const el = document.createElement('div');
      el.className = 'scene-label';
      if (typeof spec === 'string') {
        const strong = document.createElement('strong');
        strong.className = 'scene-label__v';
        strong.textContent = spec;
        el.append(strong);
      } else {
        const kEl = document.createElement('span');
        kEl.className = 'scene-label__k';
        kEl.textContent = spec.k;
        const vEl = document.createElement('strong');
        vEl.className = 'scene-label__v';
        vEl.textContent = spec.v;
        el.append(kEl, vEl);
      }
      const o = new CSS2DObject(el);
      o.position.set(x, y, z);
      this.scene.add(o);
      return o;
    };
    // Station 1 (Quay): keep 750 m well clear of the right-side HUD and lift 165,000 DWT above the boom wires
    this.markers.push({
      key: 'quay',
      center: 1,
      mesh: bar(-37.5, 37.5, 1.2, -0.25),
      label: label(labels.quay, 1.8, 1.9, 0.2),
      lastO: -1,
      lastVis: false,
    });
    this.markers.push({
      key: 'dwt',
      center: 1,
      mesh: [],
      label: label(labels.dwt, 14, 10.6, -2.8),
      lastO: -1,
      lastVis: false,
    });
    this.markers.push({
      key: 'yard',
      center: 3,
      mesh: rect(-41.5, 0.3, 41.5, 67.5, 1.1),
      label: label(labels.yard, 4, 2.6, 30),
      lastO: -1,
      lastVis: false,
    });
    // the barge berth runs along the end face (z), so the bar is turned a quarter round about its midpoint
    const bargeBar = bar(-7.5, 7.5, 1.15, 0);
    bargeBar[0].parent!.rotation.y = Math.PI / 2;
    bargeBar[0].parent!.position.set(42.25, 0, 14);
    this.markers.push({
      key: 'barge',
      center: 2,
      mesh: bargeBar,
      label: label(labels.barge, 42.25, 2.7, 14),
      lastO: -1,
      lastVis: false,
    });
    this.markers.push({
      key: 'gate',
      center: 4,
      mesh: [],
      label: label(labels.gate, -7.5, 6.4, 61),
      lastO: -1,
      lastVis: false,
    });
  }

  private updateMarkers(p: number) {
    let any = false;
    const introReady = this.intro >= 1 ? 1 : 0;
    for (const m of this.markers) {
      const d = Math.abs(p * 4 - m.center);
      const o = THREE.MathUtils.clamp(1 - (d - 0.25) / 0.35, 0, 1) * introReady;
      const show = o > 0.01;
      if (show) any = true;
      // Only mutate DOM style & material opacity when changed (avoids 60Hz RecalcStyle across CSS2D overlays)
      if (Math.abs(o - m.lastO) > 0.002 || show !== m.lastVis) {
        m.lastO = o;
        m.lastVis = show;
        for (let i = 0; i < m.mesh.length; i++) {
          const x = m.mesh[i];
          x.visible = show;
          (x.material as THREE.MeshBasicMaterial).opacity = o * 0.95;
        }
        m.label.element.style.opacity = o < 0.002 ? '0' : o > 0.998 ? '1' : o.toFixed(3);
        m.label.visible = show;
      }
    }
    this.anyLabelVisible = any;
  }

  /** Switch 24/7 lighting between crisp day shift and floodlit night harbour. */
  setShift(mode: ShiftMode, immediate = false) {
    this.shiftTarget = mode === 'night' ? 1 : 0;
    if (immediate || this.still || !this.running) {
      this.shiftMix = this.shiftTarget;
      this.applyShift(this.shiftMix);
      if (this.skyMat) this.render();
    }
  }

  /** Subtle desktop pointer parallax (-1..1). */
  setPointer(nx: number, ny: number) {
    this.ptrTargetX = THREE.MathUtils.clamp(nx, -1, 1);
    this.ptrTargetY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  private applyShift(k: number) {
    if (!this.skyMat || !this.waterMat || !this.fogExp) return;
    const d = LIGHT_PAL.day;
    const n = LIGHT_PAL.night;
    this.fogExp.color.copy(d.haze).lerp(n.haze, k);
    this.fogExp.density = THREE.MathUtils.lerp(0.0038, 0.0032, k);
    (this.scene.background as THREE.Color).copy(this.fogExp.color);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(this.lite ? 0.55 : 0.85, 0.22, k);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.2, 1.15, k);

    this.hemiLight.color.copy(d.hemiSky).lerp(n.hemiSky, k);
    this.hemiLight.groundColor.copy(d.hemiGround).lerp(n.hemiGround, k);
    this.hemiLight.intensity = THREE.MathUtils.lerp(1.65, 0.72, k);
    this.sunLight.color.copy(d.sun).lerp(n.sun, k);
    this.sunLight.intensity = THREE.MathUtils.lerp(3.25, 0.95, k);
    this.fillLight.color.copy(d.fill).lerp(n.fill, k);
    this.fillLight.intensity = THREE.MathUtils.lerp(1.0, 0.48, k);

    const su = this.skyMat.uniforms;
    su.top.value.copy(d.skyTop).lerp(n.skyTop, k);
    su.mid.value.copy(d.skyMid).lerp(n.skyMid, k);
    su.horizon.value.copy(d.skyHor).lerp(n.skyHor, k);
    su.haze.value.copy(this.fogExp.color);
    su.uNight.value = k;

    const wu = this.waterMat.uniforms;
    wu.uDeep.value.copy(WATER_PAL.day.deep).lerp(WATER_PAL.night.deep, k);
    wu.uBody.value.copy(WATER_PAL.day.body).lerp(WATER_PAL.night.body, k);
    wu.uScatter.value.copy(WATER_PAL.day.scatter).lerp(WATER_PAL.night.scatter, k);
    wu.uSun.value.copy(WATER_PAL.day.sun).lerp(WATER_PAL.night.sun, k);
    wu.uSkyTop.value.copy(su.top.value);
    wu.uSkyMid.value.copy(su.mid.value);
    wu.uHorizon.value.copy(su.horizon.value);
    wu.uHaze.value.copy(this.fogExp.color);
    wu.uNight.value = k;

    for (const item of this.nightGlows) {
      item.mat.emissiveIntensity = THREE.MathUtils.lerp(item.day, item.night, k);
    }
    for (const { light, night } of this.localLights) light.intensity = night * k;
    const k2 = k * k;
    const kHalo = Math.pow(k, 1.5);
    if (this.floodMat && this.floodPoints) {
      const op = k2 * 0.8;
      this.floodMat.opacity = op;
      this.floodPoints.visible = op > 0.01;
    }
    if (this.stsFloodMat && this.stsFloodPoints) {
      const op = kHalo * 0.78;
      this.stsFloodMat.opacity = op;
      this.stsFloodPoints.visible = op > 0.01;
    }
    if (this.craneDynMat && this.craneDynPoints) {
      const op = kHalo * 0.76;
      const wasOff = !this.craneDynPoints.visible;
      this.craneDynMat.opacity = op;
      this.craneDynPoints.visible = op > 0.01;
      if (wasOff && this.craneDynPoints.visible) this.nightBuffersDirty = true;
    }
    if (this.craneCoreMat && this.craneCorePoints) {
      const op = THREE.MathUtils.lerp(0.18, 0.98, k);
      this.craneCoreMat.opacity = op;
      this.craneCorePoints.visible = op > 0.01;
    }
    if (this.stsPoolMat && this.stsPools) {
      const op = k2 * 0.48;
      this.stsPoolMat.opacity = op;
      this.stsPools.visible = op > 0.01;
    }
    if (this.rtgPoolMat && this.rtgPools) {
      const op = k2 * 0.44;
      const wasOff = !this.rtgPools.visible;
      this.rtgPoolMat.opacity = op;
      this.rtgPools.visible = op > 0.01;
      if (wasOff && this.rtgPools.visible) this.nightBuffersDirty = true;
    }
    if (this.stsBeamMat && this.stsBeams) {
      const op = k2 * 0.2;
      this.stsBeamMat.uniforms.uOpacity.value = op;
      this.stsBeams.visible = op > 0.004;
    }
    if (this.rtgBeamMat && this.rtgBeams) {
      const op = k2 * 0.16;
      const wasOff = !this.rtgBeams.visible;
      this.rtgBeamMat.uniforms.uOpacity.value = op;
      this.rtgBeams.visible = op > 0.004;
      if (wasOff && this.rtgBeams.visible) this.nightBuffersDirty = true;
    }
    if (this.nightBuffersDirty && this.rtgs) {
      this.syncTrolleyLights();
      this.updateRTGs(this.timer.getElapsed(), false);
    }
    for (const l of this.nightPoints) {
      const op = k2 * l.peak;
      l.mat.opacity = op;
      l.pts.visible = op > 0.01;
    }
    if (this.cloudMat) {
      this.cloudMat.opacity = 0.45 * THREE.MathUtils.lerp(1, 0.14, k);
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
    const pos = this.posCurve.getPoint(u, this.tmpCamPos);
    const tgt = this.tgtCurve.getPoint(u, this.tmpCamTgt);
    if (this.intro < 1) {
      const k = easeOutCubic(this.intro);
      pos.lerpVectors(this.introFrom.pos, pos, k);
      tgt.lerpVectors(this.introFrom.target, tgt, k);
    }
    // subtle idle drift + damped desktop pointer parallax so the terminal breathes
    if (!this.still) {
      const t = this.timer.getElapsed();
      pos.x += Math.sin(t * 0.18) * 0.55 + this.ptrX * 1.15;
      pos.y += Math.sin(t * 0.23) * 0.22 - this.ptrY * 0.35;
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
    // ease camera progress, pointer parallax and day/night lighting shift smoothly
    const ease = 1 - Math.exp(-dt * 7);
    this.progress += (this.target - this.progress) * ease;
    if (Math.abs(this.target - this.progress) < 1e-5) this.progress = this.target;

    const ptrEase = 1 - Math.exp(-dt * 3.8);
    this.ptrX += (this.ptrTargetX - this.ptrX) * ptrEase;
    this.ptrY += (this.ptrTargetY - this.ptrY) * ptrEase;

    if (Math.abs(this.shiftTarget - this.shiftMix) > 1e-4) {
      this.shiftMix += (this.shiftTarget - this.shiftMix) * (1 - Math.exp(-dt * 3.6));
      if (Math.abs(this.shiftTarget - this.shiftMix) <= 1e-4) this.shiftMix = this.shiftTarget;
      this.applyShift(this.shiftMix);
    }

    // pulsing red aviation obstruction beacons atop STS crane apexes & boom tips
    const pulse = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.8), 2.5);
    const bright = THREE.MathUtils.lerp(0.9, 1.5, this.shiftMix) * pulse;
    this.beaconColor.setRGB(Math.min(1, 0.95 * bright + 0.25), 0.16 * bright, 0.12 * bright);
    this.beaconMat.color.copy(this.beaconColor);

    // rotating ship X-band radar scanners & slow high-altitude cloud drift
    for (let i = 0; i < this.radars.length; i++) this.radars[i].rotation.y = t * (1.8 + i * 0.45);
    if (this.cloudGroup) this.cloudGroup.rotation.y = t * 0.0022;

    this.waterMat.uniforms.uTime.value = t;
    this.updateTrolleys(t);
    this.syncTrolleyLights();
    this.updateTrucks(t);
    this.updateRTGs(t);
    this.tugs.forEach((tg) => {
      tg.obj.position.y = Math.sin(t * 1.1 + tg.phase) * 0.06;
      tg.obj.rotation.z = Math.sin(t * 0.9 + tg.phase) * 0.025;
      tg.obj.position.x = tg.x0 + Math.sin(t * 0.05 + tg.phase) * tg.sway;
    });
    this.updateBuoys(t);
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
    // Only step down when sustained fps drops below ~35 fps (never on brief startup/scroll spikes)
    if (this.sinceAdapt > 3000 && this.frameAvg > 28 && this.pr > this.prMin) {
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
    if (this.anyLabelVisible) this.labelRenderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.labelRenderer.domElement.remove();
    this.renderer.dispose();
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

/** How far the OUT lanes stand forward toward the road (+z) and the IN lanes sit back (-z). */
const GATE_STAGGER = { out: 1.1, in: -1.1 };

/** Smart gate canopy (gate-local x, centred on 0): plate depth either side of cz, thickness, LED fascia height. */
const WING = {
  half: 11.8,
  cz: 61,
  ledTop: 3.22,
  thick: 0.22,
  depth: 2.6,
  /** underside of the lowest plate over x: where columns, hangers and soffit lights meet the roof */
  under: (x: number) => {
    let y = Infinity;
    for (const st of roofStrokes())
      for (let i = 0; i < st.length - 1; i++) {
        const [xa, ya] = st[i];
        const [xb, yb] = st[i + 1];
        if (x >= Math.min(xa, xb) && x <= Math.max(xa, xb)) y = Math.min(y, ya + ((yb - ya) * (x - xa)) / (xb - xa || 1));
      }
    return Number.isFinite(y) ? y : 3.3;
  },
};

/**
 * The smart-gate roof profile as folded strokes, in gate-local x and underside height: x runs over
 * [-half, half] and height from 3.3 (lowest fold) up 1.6. Each stroke is one folded plate, its points in
 * increasing x; neighbouring plates overlap where one folds up under the next.
 */
let roofCache: [number, number][][] | null = null;
function roofStrokes() {
  if (roofCache) return roofCache;
  const P = (X: number, H: number): [number, number] => [X * WING.half, 3.3 + H * 1.6];
  // the roof is mirror-symmetric about the gate's centre line: a ridge on the centre, a plate sloping down
  // to each side and folding up, then an outer plate on each side that dips and curves up to its tip.
  // The right half is drawn; the left half is its mirror image.
  const curve: [number, number][] = [];
  for (let k = 1; k <= 8; k++) {
    const t = k / 8;
    curve.push(P(0.5 + 0.5 * t, 0.79 * (1 - (1 - t) * (1 - t))));
  }
  const right: [number, number][][] = [
    [P(0, 0.77), P(0.51, 0.04), P(0.55, 0.58)],
    [P(0.46, 0.17), P(0.5, 0), ...curve],
  ];
  const mirror = (st: [number, number][]) => st.map(([x, y]) => [-x, y] as [number, number]).reverse();
  roofCache = [...right.map(mirror).reverse(), ...right];
  return roofCache;
}

/**
 * A slab swept along x ∈ [x0, x1]: bottom/top heights and back/front z are functions of x. Each face
 * is its own strip so the curve shades smoothly along x while the long edges stay crisp.
 */
function spanSlab(x0: number, x1: number, bottom: (x: number) => number, top: (x: number) => number, back: (x: number) => number, front: (x: number) => number, seg = 48) {
  const pos: number[] = [];
  const idx: number[] = [];
  // one strip = two rails of (seg + 1) points; quads wound counter-clockwise seen from outside
  const strip = (a: (x: number) => THREE.Vector3, b: (x: number) => THREE.Vector3) => {
    const base = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const x = x0 + ((x1 - x0) * i) / seg;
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
    [x0, false],
    [x1, true],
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
      out.push({
        x0: l.x0,
        x1: l.x1,
        z0,
        z1: z0 + YARD.depth,
        reefer: l.name === 'A' && row >= 11,
        name: `${l.name}${row + 1}`,
      });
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
  if (document.fonts && !document.fonts.check(`800 ${Math.round(h * 0.7)}px "Big Shoulders Display"`)) {
    document.fonts.ready.then(draw);
  }
  return tex;
}

/** Painted MSC / ZIM LNG hull livery, kept on canvas so the ships need no external image assets. */
function hullLiveryTexture(zim: boolean, bg: string) {
  const w = 1536,
    h = 192;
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
    x.textBaseline = 'middle';
    if (zim) {
      const green = '#76b82a';
      x.textAlign = 'left';
      x.font = `900 ${Math.round(h * 0.74)}px "Arial Black", Arial, sans-serif`;
      x.fillStyle = '#f4f4f0';
      x.fillText('ZIM', 62, h * 0.52);
      const end = 62 + x.measureText('ZIM').width;
      x.fillStyle = green;
      x.fillText('LNG', end, h * 0.52);
      x.font = '600 22px Arial, sans-serif';
      x.fillStyle = '#e4e6e2';
      x.fillText('Powered by The', 1080, 145);
      x.font = 'italic 900 88px Arial, sans-serif';
      x.fillStyle = green;
      const zw = x.measureText('Z').width;
      x.fillText('Z', 1310, 108);
      x.font = 'italic 700 25px Arial, sans-serif';
      x.fillText('Factor', 1310 + zw + 8, 142);
    } else {
      x.fillStyle = '#f5f4ee';
      x.textAlign = 'center';
      x.font = `900 ${Math.round(h * 0.88)}px "Arial Black", Arial, sans-serif`;
      x.fillText('M S C', w / 2, h * 0.53);
    }
    tex.needsUpdate = true;
  };
  draw();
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

/** Soft radial halo sprite texture for night-shift high-mast floodlights (1 Points draw call). */
function glowDotTexture() {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const x = cv.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 246, 214, 0.96)');
  g.addColorStop(0.32, 'rgba(241, 217, 146, 0.48)');
  g.addColorStop(0.68, 'rgba(231, 207, 127, 0.12)');
  g.addColorStop(1, 'rgba(231, 207, 127, 0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft Fresnel-faded volumetric downward light cone material for night-shift crane floodlights. */
function createBeamMaterial(colorHex: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 localPos = vec4(position, 1.0);
        vec3 localNormal = normal;
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
          localNormal = mat3(instanceMatrix) * localNormal;
        #endif
        vec4 world = modelMatrix * localPos;
        vWorldPos = world.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * localNormal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 toCam = cameraPosition - vWorldPos;
        float dist = length(toCam);
        vec3 viewDir = toCam / max(dist, 1e-4);
        float edge = pow(abs(dot(normalize(vWorldNormal), viewDir)), 1.65);
        float vFade = smoothstep(0.0, 0.58, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        float topBoost = 0.65 + 0.55 * vUv.y;
        float distFade = exp(-dist * 0.0042);
        float a = edge * vFade * topBoost * distFade * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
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
