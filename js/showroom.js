import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const TRIMS = [
  {
    id: "acid-green",
    name: "Acid Green",
    accent: "#4CC417",
    swatch: "#4CC417",
    paint: "#4CC417",
    metal: 0.22,
    lip: "#4CC417",
    caliper: "#4CC417",
    cage: "#4CC417",
    rim: "#141518",
    rimMetal: 0.72,
    rimRough: 0.34,
    carbonHood: false,
    carbonRoof: false,
    livery: false,
    wheel: "mesh",
    spec: {
      lack: "Acid Green",
      bromsok: "Acid Green",
      falgar: "Svart mesh, grön kant",
      bur: "Acid Green",
      aero: "Kolfiberhuv, GT-vinge",
    },
  },
  {
    id: "90s-motorsport",
    name: "90s Motorsport",
    accent: "#00B8A9",
    swatch: "motorsport",
    paint: "#00B8A9",
    metal: 0.18,
    lip: "#F5D000",
    caliper: "#F5D000",
    cage: "#F5D000",
    rim: "#121316",
    rimMetal: 0.7,
    rimRough: 0.32,
    carbonHood: false,
    carbonRoof: false,
    livery: true,
    wheel: "mesh",
    spec: {
      lack: "Teal / lila / gul",
      bromsok: "Racinggul",
      falgar: "Svart mesh, gul kant",
      bur: "Racinggul",
      aero: "Livery, gul splitterkant",
    },
  },
  {
    id: "guards-red",
    name: "Guards Red Clubsport",
    accent: "#C8102E",
    swatch: "#C8102E",
    paint: "#C8102E",
    metal: 0.28,
    lip: "#1a1b1e",
    caliper: "#F2C200",
    cage: "#16171a",
    rim: "#1a1b1f",
    rimMetal: 0.55,
    rimRough: 0.42,
    carbonHood: false,
    carbonRoof: false,
    livery: false,
    wheel: "mesh",
    spec: {
      lack: "Guards Red",
      bromsok: "Gul Clubsport",
      falgar: "Svart Clubsport",
      bur: "Svart",
      aero: "Kolfibervinge, splitter",
    },
  },
  {
    id: "chalk-carbon",
    name: "Chalk & Carbon",
    accent: "#D6D4CE",
    swatch: "#D6D4CE",
    paint: "#D6D4CE",
    metal: 0.08,
    lip: "#8a6244",
    caliper: "#2a2c30",
    cage: "#16171a",
    rim: "#8a6244",
    rimMetal: 0.88,
    rimRough: 0.28,
    carbonHood: true,
    carbonRoof: true,
    livery: false,
    wheel: "meister",
    spec: {
      lack: "Chalk",
      bromsok: "Mörk antracit",
      falgar: "Brons, 10 ekrar",
      bur: "Svart",
      aero: "Kolfiberhuv, tak och vinge",
    },
  },
];

const ANGLES = ["front", "side", "rear"];
const DRIVE = "3,0 l turbo · 450 hk · 6-växlad transaxel · 0–100 km/h 3,6 s · 1 240 kg";
const TAGS = ["FL", "FR", "RL", "RR"];
const PARTS = {
  wing: [
    { id: "swan", label: "Swan-neck" },
    { id: "ducktail", label: "Ducktail" },
    { id: "none", label: "Ingen" },
  ],
  wheel: [
    { id: "mesh", label: "Mesh" },
    { id: "bbs", label: "BBS E88" },
    { id: "fuchs", label: "Fuchs" },
    { id: "turbo", label: "Turbo" },
    { id: "meister", label: "Meister" },
  ],
  ride: [
    { id: "track", label: "Bana" },
    { id: "street", label: "Gata" },
    { id: "high", label: "Hög" },
  ],
  aero: [
    { id: "full", label: "Full aero" },
    { id: "clean", label: "Ren" },
  ],
};

const RIDE = { track: 0, street: 0.028, high: 0.055 };
const WHEEL_FILE = {
  bbs: "./mods/rim-bbs-e88.glb",
  fuchs: "./mods/rim-fuchs.glb",
  turbo: "./mods/rim-turbo-twist.glb",
  meister: "./mods/rim-work-meister.glb",
};

const $ = (id) => document.getElementById(id);
const IS_MOBILE = () => window.innerWidth < 900;
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  trim: 0,
  angle: "front",
  night: false,
  nightT: 0,
  photo: false,
  spec: false,
  parts: false,
  wing: "swan",
  wheel: "mesh",
  ride: "track",
  aero: "full",
  wheelOverride: false,
};

function trim() { return TRIMS[state.trim]; }

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function inkFor(hex) {
  const [r, g, b] = hexToRgb(hex);
  const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return l > 0.55 ? "#0B0C0F" : "#ffffff";
}
function applyAccent() {
  const hex = trim().accent;
  const [r, g, b] = hexToRgb(hex);
  const root = document.documentElement;
  root.style.setProperty("--accent", hex);
  root.style.setProperty("--accent-ink", inkFor(hex));
  root.style.setProperty("--accent-dim", `rgba(${r},${g},${b},.20)`);
}

/* ---------------- Renderer ---------------- */
const stage = $("stage");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", alpha: false });
} catch (err) {
  $("loadtxt").textContent = "WebGL stöds inte i denna webbläsare.";
  throw err;
}
const MAX_PR = IS_MOBILE() ? 1.25 : 1.75;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PR));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.86;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd5d2cc);
scene.fog = new THREE.Fog(0xd5d2cc, 26, 46);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.08, 80);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 2.4;
controls.maxDistance = 18;
controls.minPolarAngle = 0.18;
controls.maxPolarAngle = Math.PI * 0.485;
controls.enablePan = false;
controls.target.set(0.05, 0.52, 0.05);

const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();

/* ---------------- Procedural textures ---------------- */
function canvasTex(draw, w = 1024, h = 1024, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
}

function plasterTex() {
  return canvasTex((x, w, h) => {
    x.fillStyle = "#c5c2bb";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 168 + Math.random() * 36;
      x.fillStyle = `rgba(${v},${v - 2},${v - 6},${0.05 + Math.random() * 0.08})`;
      x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0.06)");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }, 512, 512);
}

function carbonTex() {
  return canvasTex((x, w, h) => {
    x.fillStyle = "#07080a";
    x.fillRect(0, 0, w, h);
    const s = 6;
    for (let y = 0; y < h; y += s) {
      for (let xx = 0; xx < w; xx += s) {
        const odd = ((xx / s) + (y / s)) % 2 === 0;
        x.fillStyle = odd ? "#1c2128" : "#050608";
        x.fillRect(xx, y, s, s);
        x.fillStyle = odd ? "rgba(210,220,230,0.18)" : "rgba(0,0,0,0.45)";
        x.fillRect(xx, y, s, 1);
        x.fillStyle = odd ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.2)";
        x.fillRect(xx, y, 1, s);
      }
    }
  }, 512, 512);
}

function flakeTex() {
  return canvasTex((x, w, h) => {
    x.fillStyle = "#808080";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const v = 90 + Math.random() * 140;
      x.fillStyle = `rgba(${v},${v},${v},${0.15 + Math.random() * 0.35})`;
      x.fillRect(Math.random() * w, Math.random() * h, 1, 1);
    }
  }, 256, 256, false);
}

function liveryTex() {
  return canvasTex((x, w, h) => {
    x.fillStyle = "#00B8A9";
    x.fillRect(0, 0, w, h);
    const poly = (col, pts) => {
      x.fillStyle = col;
      x.beginPath();
      pts.forEach(([u, v], i) => {
        const px = u * w, py = (1 - v) * h;
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      });
      x.closePath();
      x.fill();
    };
    // Front of the car is the right edge. Teal field, purple shards, yellow/black sweep.
    poly("#6C2BD9", [[0.00, 0.42], [0.18, 0.58], [0.10, 0.86], [0.00, 0.74]]);
    poly("#111318", [[0.04, 0.18], [0.28, 0.34], [0.22, 0.52], [0.00, 0.40]]);
    poly("#6C2BD9", [[0.16, 0.62], [0.40, 0.78], [0.34, 0.96], [0.12, 0.84]]);
    poly("#111318", [[0.30, 0.22], [0.52, 0.08], [0.58, 0.28], [0.36, 0.40]]);
    poly("#6C2BD9", [[0.42, 0.48], [0.66, 0.62], [0.60, 0.84], [0.38, 0.70]]);
    poly("#111318", [[0.58, 0.16], [0.82, 0.30], [0.74, 0.50], [0.52, 0.36]]);
    poly("#6C2BD9", [[0.70, 0.55], [0.96, 0.42], [1.00, 0.68], [0.76, 0.78]]);
    poly("#111318", [[0.78, 0.78], [1.00, 0.70], [1.00, 0.96], [0.72, 0.98]]);
    poly("#6C2BD9", [[0.84, 0.08], [1.00, 0.02], [1.00, 0.28], [0.80, 0.24]]);
    const sweep = (color, width, pts) => {
      x.strokeStyle = color;
      x.lineWidth = width;
      x.lineJoin = "round";
      x.lineCap = "round";
      x.beginPath();
      pts.forEach(([u, v], i) => {
        const px = u * w, py = (1 - v) * h;
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      });
      x.stroke();
    };
    sweep("#111318", 54, [[0.00, 0.34], [0.22, 0.40], [0.48, 0.52], [0.74, 0.46], [1.00, 0.58]]);
    sweep("#F5D000", 28, [[0.00, 0.40], [0.24, 0.46], [0.50, 0.58], [0.76, 0.52], [1.00, 0.64]]);
    sweep("#111318", 10, [[0.00, 0.46], [0.26, 0.52], [0.52, 0.64], [0.78, 0.58], [1.00, 0.70]]);
    poly("#F5D000", [[0.62, 0.08], [0.92, 0.16], [0.86, 0.28], [0.58, 0.20]]);
    x.fillStyle = "#111318";
    x.fillRect(0, h * 0.915, w, h * 0.085);
    x.fillStyle = "#F5D000";
    x.fillRect(0, h * 0.888, w, h * 0.028);
  }, 2048, 1024);
}

function glowTex(inner, mid) {
  return canvasTex((x) => {
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, inner);
    g.addColorStop(0.35, mid);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }, 128, 128);
}

function contactTex() {
  return canvasTex((x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.save();
    x.translate(w / 2, h / 2);
    x.scale(1, 0.52);
    const g = x.createRadialGradient(0, 0, 40, 0, 0, 230);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(0.55, "rgba(0,0,0,0.28)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.beginPath(); x.arc(0, 0, 230, 0, Math.PI * 2); x.fill();
    x.restore();
    const wheels = [[0.72, 0.28], [0.72, 0.72], [0.28, 0.27], [0.28, 0.73]];
    for (const [u, v] of wheels) {
      const cx = u * w, cy = v * h;
      const tg = x.createRadialGradient(cx, cy, 2, cx, cy, 34);
      tg.addColorStop(0, "rgba(0,0,0,0.78)");
      tg.addColorStop(0.55, "rgba(0,0,0,0.38)");
      tg.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = tg;
      x.beginPath(); x.arc(cx, cy, 34, 0, Math.PI * 2); x.fill();
    }
  }, 512, 256);
}

function brushedTex() {
  return canvasTex((x, w, h) => {
    x.fillStyle = "#b7bcc2";
    x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const v = 170 + ((y * 17) % 40);
      x.fillStyle = `rgba(${v},${v + 2},${v + 6},0.35)`;
      x.fillRect(0, y, w, 1);
    }
  }, 512, 256);
}

const plaster = plasterTex();
const carbonMap = carbonTex();
const flakeMap = flakeTex();
const liveryMap = liveryTex();
const whiteGlow = glowTex("rgba(235,245,255,0.95)", "rgba(180,210,255,0.28)");
const redGlow = glowTex("rgba(255,50,60,0.95)", "rgba(255,20,30,0.28)");
const warmGlow = glowTex("rgba(255,214,140,0.9)", "rgba(255,160,70,0.25)");
const contactMap = contactTex();
const brushed = brushedTex();

const texLoader = new THREE.TextureLoader();
function loadTile(path, srgb, rx, ry) {
  const t = texLoader.load(path);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

/* ---------------- Studio environment ---------------- */
function octagonShape(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function buildEnvScene(night) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(night ? 0x12100e : 0x8e8c87);
  const addPlane = (w, h, color, intensity, pos, rot) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    s.add(m);
  };
  const addOct = (r, color, intensity, pos, rot) => {
    const m = new THREE.Mesh(
      new THREE.ShapeGeometry(octagonShape(r)),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    s.add(m);
  };
  const wallI = night ? 0.28 : 1.15;
  addPlane(18, 8, 0xe7e4de, wallI, [0, 2.4, -8], [0, 0, 0]);
  addPlane(18, 8, 0xdedbd4, wallI * 0.92, [0, 2.4, 8], [0, Math.PI, 0]);
  addPlane(18, 8, 0xe2dfd8, wallI * 0.95, [-8, 2.4, 0], [0, Math.PI / 2, 0]);
  addPlane(18, 8, 0xe2dfd8, wallI * 0.95, [8, 2.4, 0], [0, -Math.PI / 2, 0]);
  addPlane(20, 20, night ? 0x2a241c : 0xb7b3ac, night ? 0.22 : 0.7, [0, -0.2, 0], [-Math.PI / 2, 0, 0]);
  addPlane(20, 20, night ? 0x1c1916 : 0xf4f2ee, night ? 0.18 : 1.35, [0, 6.2, 0], [Math.PI / 2, 0, 0]);
  const boxI = night ? 3.2 : 28;
  addOct(1.85, 0xffffff, boxI, [-1.8, 5.5, 1.6], [Math.PI / 2, 0, 0.15]);
  addOct(1.55, 0xf7fbff, boxI * 0.9, [1.6, 5.45, -0.4], [Math.PI / 2, 0, -0.2]);
  addPlane(3.4, 1.15, 0xffffff, boxI * 0.72, [0.2, 5.6, 0.4], [Math.PI / 2, 0, 0]);
  addPlane(2.8, 1.6, 0xffffff, boxI * 0.8, [-4.8, 3.5, 1.6], [0, Math.PI / 2.3, 0]);
  addPlane(2.4, 1.3, 0xfff6ea, night ? 4.2 : 6.5, [3.8, 2.8, -4.0], [0, -0.7, 0]);
  if (night) addPlane(3.4, 2.6, 0xffb15a, 5.4, [3.6, 1.9, -4.4], [0, -0.55, 0]);
  return s;
}

let envDay = null;
let envNight = null;
function rebuildEnv() {
  try {
    envDay = pmrem.fromScene(buildEnvScene(false), 0.02).texture;
    envNight = pmrem.fromScene(buildEnvScene(true), 0.03).texture;
  } catch (err) {
    console.warn("PMREM fallback", err);
    envDay = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    envNight = envDay;
  }
  scene.environment = envDay;
  scene.environmentIntensity = 0.98;
}
rebuildEnv();

/* ---------------- Room ---------------- */
const GW = 13.6, GD = 12.2, GH = 4.35;
const plasterMat = new THREE.MeshStandardMaterial({
  map: plaster, color: 0xe8e5de, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.42,
});
const floorAlbedo = loadTile("./assets/pbr/floor_diffuse.jpg", true, 5.5, 5.0);
const floorRough = loadTile("./assets/pbr/floor_roughness.jpg", false, 5.5, 5.0);
const floorNormal = loadTile("./assets/pbr/floor_normal.jpg", false, 5.5, 5.0);
const floorAO = loadTile("./assets/pbr/floor_ao.jpg", false, 5.5, 5.0);

const floorMat = new THREE.MeshStandardMaterial({
  map: floorAlbedo,
  roughnessMap: floorRough,
  normalMap: floorNormal,
  normalScale: new THREE.Vector2(0.35, 0.35),
  aoMap: floorAO,
  color: 0xd8d4cc,
  roughness: 0.18,
  metalness: 0.12,
  envMapIntensity: 1.05,
});
floorAO.channel = 0;

const floor = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.geometry.setAttribute("uv1", floor.geometry.attributes.uv.clone());
scene.add(floor);

const gl = renderer.getContext();
const dbg = gl.getExtension("WEBGL_debug_renderer_info");
const gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software/i.test(gpuName);

let reflector = null;
if (!IS_MOBILE()) {
  const refl = SOFTWARE ? 512 : 1024;
  reflector = new Reflector(new THREE.PlaneGeometry(GW, GD), {
    clipBias: 0.003,
    textureWidth: refl,
    textureHeight: refl,
    color: 0xc4c0b8,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = 0.001;
  scene.add(reflector);
  floor.material = floorMat.clone();
  floor.material.transparent = true;
  floor.material.opacity = 0.62;
  floor.material.depthWrite = true;
  floor.position.y = 0.004;
}

const contact = new THREE.Mesh(
  new THREE.PlaneGeometry(5.5, 2.9),
  new THREE.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false, opacity: 0.9 })
);
contact.rotation.x = -Math.PI / 2;
contact.position.y = 0.012;
contact.renderOrder = 2;
scene.add(contact);

function addWall(w, h, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plasterMat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
addWall(GW, GH, 0, GH / 2, -GD / 2, 0);
addWall(GW, GH, 0, GH / 2, GD / 2, Math.PI);
addWall(GD, GH, -GW / 2, GH / 2, 0, Math.PI / 2);
addWall(GD, GH, GW / 2, GH / 2, 0, -Math.PI / 2);
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD), new THREE.MeshStandardMaterial({
  color: 0xe4e1da, roughness: 0.94, metalness: 0, envMapIntensity: 0.3,
}));
ceil.rotation.x = Math.PI / 2;
ceil.position.y = GH;
scene.add(ceil);

const plaque = new THREE.Mesh(
  new THREE.BoxGeometry(1.85, 0.72, 0.035),
  new THREE.MeshPhysicalMaterial({
    map: brushed, color: 0xd5d8dc, metalness: 0.92, roughness: 0.28,
    clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 1.4,
  })
);
plaque.position.set(-GW / 2 + 0.05, 2.48, 1.15);
plaque.rotation.y = Math.PI / 2;
scene.add(plaque);

function addSeam(w, h, x, y, z, ry) {
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x9a9790, roughness: 0.86, metalness: 0.02 })
  );
  seam.position.set(x, y, z);
  seam.rotation.y = ry;
  scene.add(seam);
}
addSeam(0.018, GH, -GW / 2 + 0.02, GH / 2, -1.4, 0);
addSeam(0.018, GH, -GW / 2 + 0.02, GH / 2, 3.4, 0);
addSeam(GW * 0.92, 0.016, 0, 1.15, -GD / 2 + 0.02, 0);

/* Softboxes */
const softboxes = [];
function makeSoftbox(kind, pos, rot, scale = 1) {
  const g = new THREE.Group();
  const emit = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
  const frame = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.55, metalness: 0.2 });
  let face;
  if (kind === "oct") {
    face = new THREE.Mesh(new THREE.ShapeGeometry(octagonShape(0.92 * scale)), emit);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.92 * scale, 1.08 * scale, 8), frame);
    rim.rotation.z = Math.PI / 8;
    rim.position.z = -0.03;
    g.add(rim);
  } else {
    face = new THREE.Mesh(new THREE.PlaneGeometry(1.7 * scale, 1.05 * scale), emit);
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(1.88 * scale, 1.22 * scale), frame);
    rim.position.z = -0.03;
    g.add(rim);
  }
  face.position.z = 0.02;
  g.add(face);
  g.position.set(...pos);
  g.lookAt(0, 0.7, 0);
  g.rotateY(Math.PI);
  scene.add(g);
  softboxes.push({ group: g, face, emit });
  return g;
}
makeSoftbox("oct", [-2.6, 3.85, 3.3], null, 1.55);
makeSoftbox("oct", [1.8, 3.95, 3.5], null, 1.35);
makeSoftbox("rect", [-5.4, 3.05, 1.2], null, 1.25);
makeSoftbox("oct", [3.4, 3.7, -2.4], null, 1.15);

const areaKey = new THREE.RectAreaLight(0xffffff, 14, 3.4, 2.3);
areaKey.position.set(-1.8, 3.95, 1.8);
areaKey.lookAt(0, 0.55, 0);
scene.add(areaKey);
const areaFill = new THREE.RectAreaLight(0xf7f9ff, 8.5, 2.8, 1.8);
areaFill.position.set(1.6, 3.9, 0.2);
areaFill.lookAt(0, 0.55, 0);
scene.add(areaFill);
const areaSide = new THREE.RectAreaLight(0xffffff, 6.4, 2.6, 1.6);
areaSide.position.set(-4.8, 2.9, 0.8);
areaSide.lookAt(0, 0.6, 0);
scene.add(areaSide);

const hemi = new THREE.HemisphereLight(0xfffaf4, 0xb0aca4, 0.62);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff8f0, 1.55);
key.position.set(3.4, 6.2, 3.6);
key.castShadow = true;
const shadowSize = SOFTWARE || IS_MOBILE() ? 1024 : 2048;
key.shadow.mapSize.set(shadowSize, shadowSize);
key.shadow.camera.near = 1;
key.shadow.camera.far = 18;
key.shadow.camera.left = -6;
key.shadow.camera.right = 6;
key.shadow.camera.top = 6;
key.shadow.camera.bottom = -6;
key.shadow.bias = -0.00025;
key.shadow.normalBias = 0.03;
scene.add(key);
const fill = new THREE.DirectionalLight(0xe8eef8, 0.32);
fill.position.set(-3.5, 3.2, -2.4);
scene.add(fill);

/* Workshop props matching the concept: printer, spool, counter */
function buildWorkshop() {
  const g = new THREE.Group();
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.08, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.55, metalness: 0.15 })
  );
  counter.position.set(0, 0.92, 0);
  counter.castShadow = true; counter.receiveShadow = true;
  g.add(counter);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.5, metalness: 0.3 });
  for (const x of [-1.15, 1.15]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.06), legMat);
    leg.position.set(x, 0.46, 0.22);
    g.add(leg);
  }
  const printer = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.40), new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.45, metalness: 0.25 }));
  body.position.y = 0.23;
  printer.add(body);
  const windowP = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.02), new THREE.MeshPhysicalMaterial({ color: 0x89a0b0, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1 }));
  windowP.position.set(0, 0.24, 0.21);
  printer.add(windowP);
  printer.position.set(-0.7, 0.96, 0);
  g.add(printer);
  const spool = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.5 }));
  core.rotation.z = Math.PI / 2;
  spool.add(core);
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 10, 24), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.7 }));
  filament.rotation.y = Math.PI / 2;
  spool.add(filament);
  spool.position.set(0.15, 1.12, 0.02);
  g.add(spool);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.7, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.85 })
  );
  board.position.set(0.85, 1.55, -0.28);
  g.add(board);
  g.position.set(-3.15, 0, 3.55);
  g.rotation.y = Math.PI;
  scene.add(g);
}
buildWorkshop();

/* Christmas tree */
let treeFairy = null, treeStarHalo = null, treePoint = null, treeGroup = null;
function makeBough(radius, height, segs, seed) {
  const geo = new THREE.ConeGeometry(radius, height, segs, 4, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r < 0.01) continue;
    const ang = Math.atan2(vz, vx);
    const t = 1 - (vy + height * 0.5) / height;
    const lobe = 0.62 + 0.38 * Math.pow(Math.abs(Math.cos(ang * 7.0 + seed * 1.9)), 0.55);
    const ripple = 0.82 + 0.22 * Math.sin(ang * 17 + seed * 4.3 + t * 6);
    const jag = 0.9 + 0.12 * Math.sin(i * 12.9898 + seed * 78.233);
    const scale = (0.22 + 0.78 * t) * lobe * ripple * jag;
    const droop = -0.12 * (1 - t) * radius * (0.45 + 0.55 * lobe);
    pos.setXYZ(i, vx * scale, vy + droop, vz * scale);
  }
  geo.computeVertexNormals();
  return geo;
}
function buildChristmasTree(tx, tz) {
  const tg = new THREE.Group();
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.74, 0.03, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.96 })
  );
  skirt.position.y = 0.015; skirt.receiveShadow = true; tg.add(skirt);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.26, 16), new THREE.MeshStandardMaterial({ color: 0x5c1414, roughness: 0.55, metalness: 0.3 }));
  stand.position.y = 0.13; stand.castShadow = true; tg.add(stand);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0x362214, roughness: 0.95 }));
  trunk.position.y = 0.8; tg.add(trunk);
  const pine = [
    new THREE.MeshStandardMaterial({ color: 0x062010, roughness: 0.94, side: THREE.DoubleSide, envMapIntensity: 0.12 }),
    new THREE.MeshStandardMaterial({ color: 0x0a3018, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.14 }),
    new THREE.MeshStandardMaterial({ color: 0x0e3c1e, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.16 }),
  ];
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 2.28, 14),
    new THREE.MeshStandardMaterial({ color: 0x0a2414, roughness: 0.94 })
  );
  core.scale.set(0.72, 1, 0.72);
  core.position.y = 1.42;
  tg.add(core);
  const tiers = [
    [1.18, 0.72, 0.62, 28], [1.08, 0.66, 0.88, 26], [0.98, 0.62, 1.12, 26],
    [0.88, 0.58, 1.36, 24], [0.78, 0.54, 1.58, 22], [0.68, 0.5, 1.8, 22],
    [0.56, 0.46, 2.0, 20], [0.44, 0.42, 2.18, 18], [0.32, 0.38, 2.36, 16],
    [0.2, 0.34, 2.52, 14], [0.1, 0.28, 2.66, 12],
  ];
  tiers.forEach(([r, h, y, segs], idx) => {
    const m = new THREE.Mesh(makeBough(r, h, segs, idx * 1.7), pine[idx % 3]);
    m.position.y = y; m.rotation.y = idx * 0.67; m.castShadow = true; tg.add(m);
    const sub = new THREE.Mesh(makeBough(r * 0.9, h * 0.82, segs, idx * 2.4 + 3), pine[(idx + 1) % 3]);
    sub.position.y = y + 0.12; sub.rotation.y = idx * 0.67 + 0.38; sub.castShadow = true; tg.add(sub);
    if (idx < 7) {
      const inner = new THREE.Mesh(makeBough(r * 0.72, h * 0.7, Math.max(12, segs - 4), idx * 3.1 + 1.4), pine[(idx + 2) % 3]);
      inner.position.y = y + 0.2; inner.rotation.y = idx * 0.41 + 0.9; tg.add(inner);
    }
  });
  const bulbGeo = new THREE.SphereGeometry(0.018, 8, 6);
  const dummy = new THREE.Object3D();
  const positions = [];
  for (let i = 0; i < 140; i++) {
    const t = i / 139;
    const y = 0.52 + t * 2.1;
    const ang = t * Math.PI * 22;
    const rad = (1 - t * 0.84) * 1.02;
    positions.push([Math.cos(ang) * rad, y, Math.sin(ang) * rad]);
  }
  treeFairy = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }), positions.length);
  positions.forEach(([x, y, z], i) => { dummy.position.set(x, y, z); dummy.updateMatrix(); treeFairy.setMatrixAt(i, dummy.matrix); });
  tg.add(treeFairy);
  const baubleGeo = new THREE.SphereGeometry(0.042, 12, 10);
  const baubles = [0xb8141c, 0xdcb45a, 0xd0d4da, 0xb8141c, 0xc9a24a];
  for (let i = 0; i < 36; i++) {
    const t = 0.06 + (i / 35) * 0.78;
    const y = 0.58 + t * 1.95;
    const ang = i * 2.399;
    const rad = (1 - t * 0.8) * 0.96;
    const orb = new THREE.Mesh(baubleGeo, new THREE.MeshStandardMaterial({ color: baubles[i % 5], metalness: 0.88, roughness: 0.14, envMapIntensity: 1.7 }));
    orb.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    tg.add(orb);
  }
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe484, toneMapped: false });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), starMat);
  star.scale.set(1, 1.35, 0.28); star.position.y = 2.82; tg.add(star);
  const star2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat);
  star2.rotation.z = Math.PI / 4; star2.scale.set(1, 1, 0.28); star2.position.y = 2.82; tg.add(star2);
  treeStarHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: warmGlow, color: 0xffd268, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.9, depthWrite: false }));
  treeStarHalo.scale.set(0.95, 0.95, 1); treeStarHalo.position.y = 2.82; tg.add(treeStarHalo);
  treePoint = new THREE.PointLight(0xffb15a, 3.4, 8.5, 1.5);
  treePoint.position.set(0.2, 1.7, 0.3);
  tg.add(treePoint);
  tg.position.set(tx, 0, tz);
  tg.scale.setScalar(0.86);
  scene.add(tg);
  treeGroup = tg;
}
buildChristmasTree(-4.55, -1.15);

/* ---------------- Car materials & parts ---------------- */
const nodes = {};
const mats = {};
const rideGrp = new THREE.Group();
scene.add(rideGrp);
const car = new THREE.Group();
rideGrp.add(car);

const lipMeshes = [];
const customWheelRoots = { bbs: {}, fuchs: {}, turbo: {}, meister: {} };
const rimCache = {};
let canards = null;
let headGlow = null;
let tailGlow = null;
let beamL = null, beamR = null;
let headSpotL = null, headSpotR = null;

function makePaintMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: trim().paint,
    metalness: trim().metal,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.022,
    envMapIntensity: 1.7,
    side: THREE.DoubleSide,
  });
    m.userData.shader = null;
  m.userData.uUseLivery = 0;
  m.userData.uCarbonHood = 1;
  m.userData.uCarbonRoof = 0;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCarbonMap = { value: carbonMap };
    shader.uniforms.uLiveryMap = { value: liveryMap };
    shader.uniforms.uUseLivery = { value: m.userData.uUseLivery };
    shader.uniforms.uCarbonHood = { value: m.userData.uCarbonHood };
    shader.uniforms.uCarbonRoof = { value: m.userData.uCarbonRoof };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocalPos;\nvarying vec3 vLocalN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocalPos = position;\nvLocalN = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vLocalPos;
        varying vec3 vLocalN;
        uniform sampler2D uCarbonMap;
        uniform sampler2D uLiveryMap;
        uniform float uUseLivery;
        uniform float uCarbonHood;
        uniform float uCarbonRoof;
      `)
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec3 nL = normalize(vLocalN);
        // Body geometry is Z-up in local space; the root matrix converts it to Y-up.
        vec2 uvSide = vec2((vLocalPos.x + 2.25) / 4.5, clamp((vLocalPos.z - 0.08) / 1.22, 0.0, 1.0));
        vec2 uvTop = vec2((vLocalPos.x + 2.25) / 4.5, clamp((vLocalPos.y + 0.95) / 1.9, 0.0, 1.0));
        vec2 uvL = abs(nL.z) > 0.55 ? uvTop : uvSide;
        if (uUseLivery > 0.5) {
          vec3 liv = texture2D(uLiveryMap, uvL).rgb;
          diffuseColor.rgb = liv;
        }
        float hood = step(0.55, vLocalPos.x) * step(0.62, vLocalPos.z) * step(vLocalPos.z, 0.98) * step(abs(vLocalPos.y), 0.78) * step(0.35, nL.z);
        float roof = step(1.02, vLocalPos.z) * step(vLocalPos.x, 0.42) * step(-1.45, vLocalPos.x) * step(0.45, nL.z);
        float carbonMask = max(hood * uCarbonHood, roof * uCarbonRoof);
        if (carbonMask > 0.5) {
          vec3 carb = texture2D(uCarbonMap, uvL * 14.0).rgb;
          diffuseColor.rgb = carb;
        }
      `);
    m.userData.shader = shader;
  };
  m.customProgramCacheKey = () => "paint-livery-carbon-v2";
  return m;
}

function generateSideUVs(mesh) {
  const geo = mesh.geometry;
  if (geo.attributes.uv) return;
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ny = nrm ? Math.abs(nrm.getY(i)) : 1;
    const nz = nrm ? Math.abs(nrm.getZ(i)) : 0;
    if (ny >= nz) {
      uv[i * 2] = (x + 2.25) / 4.5;
      uv[i * 2 + 1] = (z + 0.05) / 1.45;
    } else {
      uv[i * 2] = (x + 2.25) / 4.5;
      uv[i * 2 + 1] = (y + 1.0) / 2.0;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function setChildMat(name, mat) {
  if (!nodes[name]) return;
  nodes[name].traverse((o) => { if (o.isMesh) o.material = mat; });
}

function addLip(pivot, outSign, color) {
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(0.228, 0.012, 10, 40),
    new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.22, envMapIntensity: 1.5 })
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = outSign * 0.112;
  pivot.add(lip);
  lipMeshes.push(lip);
  return lip;
}

function buildCanards() {
  const g = new THREE.Group();
  const mat = mats.carbon;
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.16), mat);
    c.position.set(1.78, 0.28, s * 0.86);
    c.rotation.z = -0.18;
    c.rotation.y = s * 0.35;
    c.castShadow = true;
    g.add(c);
  }
  car.add(g);
  canards = g;
}

function applyPaintShader() {
  if (!mats.paint) return;
  mats.paint.userData.uUseLivery = trim().livery ? 1 : 0;
  mats.paint.userData.uCarbonHood = trim().carbonHood ? 1 : 0;
  mats.paint.userData.uCarbonRoof = trim().carbonRoof ? 1 : 0;
  const sh = mats.paint.userData.shader;
  if (!sh) return;
  sh.uniforms.uUseLivery.value = mats.paint.userData.uUseLivery;
  sh.uniforms.uCarbonHood.value = mats.paint.userData.uCarbonHood;
  sh.uniforms.uCarbonRoof.value = mats.paint.userData.uCarbonRoof;
}

function applyTrimMaterials() {
  const t = trim();
  if (!mats.paint) return;
  mats.paint.color.set(t.paint);
  mats.paint.metalness = t.livery ? 0.12 : t.metal;
  mats.paint.roughness = t.livery ? 0.2 : 0.13;
  mats.paint.clearcoat = 1;
  mats.paint.clearcoatRoughness = 0.02;
  mats.paint.envMapIntensity = t.livery ? 1.45 : 1.85;
  mats.paint.transparent = false;
  mats.paint.opacity = 1;
  mats.paint.depthWrite = true;
  mats.paint.map = null;
  mats.paint.needsUpdate = true;
  applyPaintShader();
  mats.rim.color.set(t.rim);
  mats.rim.metalness = t.rimMetal;
  mats.rim.roughness = t.rimRough;
  mats.caliper.color.set(t.caliper);
  mats.cage.color.set(t.cage);
  lipMeshes.forEach((lip) => lip.material.color.set(t.lip));
  if (mats.splitterAccent) mats.splitterAccent.color.set(t.livery ? t.lip : 0x111214);
}

function applyWing() {
  if (nodes.Rear_Wing) nodes.Rear_Wing.visible = state.wing === "swan";
  if (nodes.Ducktail_Mesh) nodes.Ducktail_Mesh.visible = state.wing === "ducktail";
}
function applyAero() {
  const full = state.aero === "full";
  if (nodes.Front_Splitter) nodes.Front_Splitter.visible = full;
  if (nodes.Rear_Diffuser) nodes.Rear_Diffuser.visible = full;
  if (canards) canards.visible = full;
}
function applyRide(immediate = false) {
  const target = RIDE[state.ride] ?? 0;
  if (immediate) rideGrp.position.y = target;
  rideGrp.userData.targetY = target;
}

function showWheelStyle(style) {
  for (const tag of TAGS) {
    const rim = nodes["Wheel_" + tag + "_Rim"];
    if (rim) rim.visible = style === "mesh";
    for (const key of Object.keys(customWheelRoots)) {
      const grp = customWheelRoots[key][tag];
      if (grp) grp.visible = style === key;
    }
    lipMeshes.forEach((lip) => { lip.visible = style === "mesh"; });
  }
}

function fitRimClone(src, tag) {
  const clone = src.clone(true);
  const pivot = nodes["Wheel_" + tag];
  const isRight = tag === "FR" || tag === "RR";
  const holder = new THREE.Group();
  holder.add(clone);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  box.getSize(size);
  const diam = Math.max(size.x, size.z, size.y);
  const target = tag.startsWith("R") ? 0.47 : 0.46;
  if (diam > 0.001) clone.scale.multiplyScalar(target / diam);
  const box2 = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  box2.getCenter(center);
  clone.position.sub(center);
  if (isRight) holder.rotation.z = Math.PI;
  holder.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.material = mats.rim;
    }
  });
  pivot.add(holder);
  return holder;
}

function ensureWheelStyle(style) {
  if (style === "mesh") { showWheelStyle(style); return; }
  if (rimCache[style]) { showWheelStyle(style); return; }
  new GLTFLoader().load(WHEEL_FILE[style], (gltf) => {
    rimCache[style] = gltf.scene;
    for (const tag of TAGS) customWheelRoots[style][tag] = fitRimClone(gltf.scene, tag);
    if (state.wheel === style) showWheelStyle(style);
  }, undefined, (err) => console.warn("Rim load failed", style, err));
}

function applyLights(nightAmt) {
  const on = nightAmt;
  if (mats.head) {
    mats.head.emissive.set(0xeaf4ff);
    mats.head.emissiveIntensity = 0.55 + on * 4.6;
  }
  if (mats.lightsMain) {
    mats.lightsMain.emissive.set(0xeaf4ff);
    mats.lightsMain.emissiveIntensity = 0.04 + on * 1.6;
  }
  if (mats.tail) {
    mats.tail.emissive.set(0xff1a22);
    mats.tail.emissiveIntensity = 0.1 + on * 2.8;
  }
  if (headGlow) headGlow.children.forEach((s) => { s.material.opacity = 0.02 + on * 0.9; });
  if (tailGlow) tailGlow.children.forEach((s) => { s.material.opacity = 0.04 + on * 0.7; });
  if (beamL) { beamL.visible = false; beamL.material.opacity = 0; }
  if (beamR) { beamR.visible = false; beamR.material.opacity = 0; }
  if (headSpotL) headSpotL.intensity = on * 4.2;
  if (headSpotR) headSpotR.intensity = on * 4.2;
}

const dayBg = new THREE.Color(0xd5d2cc);
const nightBg = new THREE.Color(0x1a1612);
const dayWall = new THREE.Color(0xe6e3dc);
const nightWall = new THREE.Color(0x4a453e);
const dayFloor = new THREE.Color(0xb7b3ac);
const nightFloor = new THREE.Color(0x3a342c);

function applyStudioLighting(t) {
  const day = 1 - t;
  renderer.toneMappingExposure = 0.86 * day + 0.9 * t;
  scene.background.copy(dayBg).lerp(nightBg, t);
  scene.fog.color.copy(scene.background);
  scene.environment = t > 0.5 ? envNight : envDay;
  scene.environmentIntensity = 0.98 * day + 0.52 * t;
  hemi.intensity = 0.46 * day + 0.2 * t;
  hemi.color.set(t > 0.35 ? 0xffd2a0 : 0xfffaf4);
  key.intensity = 1.55 * day + 0.42 * t;
  key.color.set(t > 0.35 ? 0xffc48a : 0xfff8f0);
  fill.intensity = 0.48 * day + 0.16 * t;
  areaKey.intensity = 14 * day + 2.4 * t;
  areaFill.intensity = 8.5 * day + 1.5 * t;
  areaSide.intensity = 6.4 * day + 1.1 * t;
  softboxes.forEach((s) => {
    const glow = 0.35 + day * 1.15;
    s.emit.color.setRGB(glow, glow, glow * 0.98);
  });
  if (treePoint) treePoint.intensity = 1.8 + t * 7.2;
  if (treeFairy) treeFairy.material.color.setRGB(1, 0.78 + t * 0.08, 0.38);
  plasterMat.color.copy(dayWall).lerp(nightWall, t * 0.88);
  if (reflector) reflector.material.uniforms.color.value.copy(dayFloor).lerp(nightFloor, t);
  applyLights(t);
}

/* Load car */
const loader = new GLTFLoader();
loader.load("./porsche-944-v3.glb", (gltf) => {
  const root = gltf.scene;
  car.add(root);
  root.traverse((o) => {
    if (o.name) nodes[o.name] = o;
    if (o.isMesh) {
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  mats.paint = makePaintMaterial();
  ["Body_Shell", "Body_Widebody_Flares"].forEach((n) => {
    const o = nodes[n];
    if (o && o.isMesh) {
      generateSideUVs(o);
      o.material = mats.paint;
    }
  });

  mats.trim = new THREE.MeshStandardMaterial({ color: 0x111317, metalness: 0.18, roughness: 0.58, side: THREE.DoubleSide });
  setChildMat("Body_Trim_Black", mats.trim);
  setChildMat("Body_Aero_Trim", mats.trim);

  mats.carbon = new THREE.MeshPhysicalMaterial({
    map: carbonMap, color: 0x121418, metalness: 0.48, roughness: 0.26,
    clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.45, side: THREE.DoubleSide,
  });
  if (nodes.Ducktail_Mesh) {
    nodes.Ducktail_Mesh.traverse((o) => {
      if (o.isMesh) { generateSideUVs(o); o.material = mats.paint; }
    });
  }
  ["Rear_Wing", "Front_Splitter", "Rear_Diffuser", "Hood_Vents"].forEach((n) => {
    if (!nodes[n]) return;
    nodes[n].traverse((o) => {
      if (o.isMesh) { generateSideUVs(o); o.material = mats.carbon; }
    });
  });

  mats.glass = new THREE.MeshPhysicalMaterial({
    color: 0x101820, metalness: 0.16, roughness: 0.05, clearcoat: 1,
    transparent: true, opacity: 0.5, envMapIntensity: 1.15, side: THREE.DoubleSide, depthWrite: false,
  });
  setChildMat("Glass_Windows", mats.glass);

  mats.head = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff, emissive: 0xdcecff, emissiveIntensity: 0.85,
    roughness: 0.08, metalness: 0.12, side: THREE.DoubleSide,
  });
  setChildMat("Body_Headlight_LED", mats.head);
  mats.drl = mats.head;

  mats.tail = new THREE.MeshStandardMaterial({
    color: 0x6a1014, emissive: 0xff1a22, emissiveIntensity: 0.1,
    roughness: 0.2, metalness: 0.2, side: THREE.DoubleSide,
  });

  for (const n of ["SF_Lights_Main", "SF_Lights_Covers", "SF_Badges_Crest", "SF_Badges_Decals",
    "SF_Interior_Cabin", "SF_Interior_Dash", "SF_Interior_Mirror", "SF_EngineBay",
    "SF_Exhaust_Shadow", "SF_Exhaust_Tip", "SF_Exhaust_Pipe", "SF_Exhaust_Welds"]) {
    if (!nodes[n]) continue;
    nodes[n].traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material;
      m.side = THREE.DoubleSide;
      if (n === "SF_Badges_Crest" || n === "SF_Badges_Decals") {
        m.transparent = true; m.alphaTest = 0.25;
      } else if (n === "SF_Lights_Covers") {
        m.transparent = true; m.opacity = 0.55; m.roughness = 0.08; m.depthWrite = false;
      } else if (n === "SF_Lights_Main") {
        m.roughness = 0.12; m.metalness = 0.18; m.envMapIntensity = 1.5;
        m.emissive = new THREE.Color(0xdcecff);
        m.emissiveIntensity = 0.15;
        mats.lightsMain = m;
      } else if (n.startsWith("SF_Interior")) {
        m.transparent = false;
        m.opacity = 1;
        m.roughness = 0.72;
        m.metalness = 0.06;
        m.depthWrite = true;
      }
      m.needsUpdate = true;
    });
  }
  if (nodes.SF_Lights_Covers) {
    nodes.SF_Lights_Covers.traverse((o) => {
      if (!o.isMesh) return;
      const cover = o.material;
      cover.transparent = true;
      cover.opacity = 0.72;
      cover.roughness = 0.08;
      cover.metalness = 0.05;
      cover.emissive = new THREE.Color(0xff2430);
      cover.emissiveIntensity = 0.12;
      cover.depthWrite = false;
      mats.tail = cover;
    });
  }

  mats.rim = new THREE.MeshStandardMaterial({ color: 0x191a1e, metalness: 0.7, roughness: 0.34, envMapIntensity: 1.55 });
  mats.tire = new THREE.MeshStandardMaterial({ color: 0x111214, metalness: 0.0, roughness: 0.9 });
  mats.caliper = new THREE.MeshStandardMaterial({ color: 0x4CC417, metalness: 0.35, roughness: 0.3, envMapIntensity: 1.3 });
  mats.disc = new THREE.MeshStandardMaterial({ color: 0xc0c5cc, metalness: 0.96, roughness: 0.24, envMapIntensity: 1.45 });
  mats.cage = new THREE.MeshStandardMaterial({ color: 0x4CC417, metalness: 0.35, roughness: 0.32, envMapIntensity: 1.3 });
  setChildMat("Interior_RollCage", mats.cage);
  setChildMat("Interior_Floor_Tunnel", new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.92 }));
  if (nodes.SF_EngineBay) nodes.SF_EngineBay.visible = false;
  if (nodes.SF_Lights_Main) nodes.SF_Lights_Main.visible = true;
  setChildMat("Drivetrain_Engine_Transaxle", new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 0.88, roughness: 0.34 }));
  setChildMat("Suspension_Front", new THREE.MeshStandardMaterial({ color: 0xb6bcc6, metalness: 0.88, roughness: 0.32 }));
  setChildMat("Suspension_Rear", new THREE.MeshStandardMaterial({ color: 0xb6bcc6, metalness: 0.88, roughness: 0.32 }));
  setChildMat("Side_Exit_Exhaust", new THREE.MeshStandardMaterial({ color: 0xc2b8ae, metalness: 0.9, roughness: 0.25 }));

  for (const tag of TAGS) {
    setChildMat("Wheel_" + tag + "_Rim", mats.rim);
    setChildMat("Wheel_" + tag + "_Tire", mats.tire);
    setChildMat("Brake_" + tag + "_Caliper", mats.caliper);
    setChildMat("Brake_" + tag + "_Disc", mats.disc);
    const pivot = nodes["Wheel_" + tag];
    if (pivot) addLip(pivot, (tag === "FL" || tag === "RL") ? -1 : 1, trim().lip);
  }

  headGlow = new THREE.Group();
  tailGlow = new THREE.Group();
  car.add(headGlow, tailGlow);
  for (const z of [-0.58, 0.58]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: whiteGlow, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.04, depthWrite: false }));
    sp.scale.set(0.55, 0.32, 1);
    sp.position.set(1.96, 0.6, z);
    headGlow.add(sp);
  }
  for (const z of [-0.62, 0.62]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: redGlow, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.04, depthWrite: false }));
    sp.scale.set(0.62, 0.28, 1);
    sp.position.set(-2.14, 0.68, z);
    tailGlow.add(sp);
  }

  const coneMat = () => new THREE.MeshBasicMaterial({
    color: 0xdcecff, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  beamL = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 18, 1, true), coneMat());
  beamR = beamL.clone();
  beamL.rotation.z = -Math.PI / 2;
  beamR.rotation.z = -Math.PI / 2;
  beamL.position.set(2.55, 0.52, -0.5);
  beamR.position.set(2.55, 0.52, 0.5);
  beamL.visible = false;
  beamR.visible = false;
  car.add(beamL, beamR);

  headSpotL = new THREE.SpotLight(0xeaf4ff, 0, 9, 0.42, 0.45, 1.2);
  headSpotR = new THREE.SpotLight(0xeaf4ff, 0, 9, 0.42, 0.45, 1.2);
  headSpotL.position.set(1.95, 0.6, -0.56);
  headSpotR.position.set(1.95, 0.6, 0.56);
  headSpotL.target.position.set(6.5, 0.1, -0.7);
  headSpotR.target.position.set(6.5, 0.1, 0.7);
  car.add(headSpotL, headSpotR, headSpotL.target, headSpotR.target);

  buildCanards();
  applyTrimMaterials();
  applyWing();
  applyAero();
  applyRide(true);
  ensureWheelStyle(state.wheel);
  applyStudioLighting(0);

  $("bar").style.width = "100%";
  $("loadtxt").textContent = "Klar";
  setTimeout(() => $("load").classList.add("done"), 180);
  window.__SHOWROOM_READY = true;
}, (e) => {
  if (e.total) $("bar").style.width = Math.max(8, Math.round((e.loaded / e.total) * 100)) + "%";
}, (err) => {
  $("loadtxt").textContent = "Kunde inte ladda 3D-modellen.";
  console.error("LOADERR", err);
});

/* ---------------- Camera presets & framing ---------------- */
function viewPose(name) {
  const portrait = window.innerWidth < window.innerHeight;
  if (name === "side") {
    if (portrait) return { pos: [0.15, 1.55, -7.4], tgt: [0.0, 0.5, 0.0] };
    if (state.parts) return { pos: [0.02, 1.02, -6.15], tgt: [-0.28, 0.72, 0.0] };
    return { pos: [0.04, 0.92, -5.15], tgt: [0.0, 0.5, 0.0] };
  }
  if (name === "rear") {
    if (portrait) return { pos: [-6.3, 1.7, -5.5], tgt: [-0.05, 0.5, 0.0] };
    if (state.parts) return { pos: [-4.85, 1.16, -4.25], tgt: [0.7, 0.92, 0.35] };
    return { pos: [-4.15, 1.05, -3.35], tgt: [0.22, 0.5, 0.12] };
  }
  if (portrait) return { pos: [7.5, 1.72, -6.35], tgt: [0.08, 0.5, 0.0] };
  if (state.parts) return { pos: [4.85, 1.18, -3.75], tgt: [-0.72, 0.82, -0.22] };
  return { pos: [4.05, 0.98, -3.05], tgt: [-0.12, 0.5, 0.02] };
}

let camAnim = null;
function goView(name, instant = false) {
  state.angle = name;
  const v = viewPose(name);
  if (instant || REDUCED) {
    camera.position.set(...v.pos);
    controls.target.set(...v.tgt);
    controls.update();
    camAnim = null;
  } else {
    camAnim = {
      p0: camera.position.clone(),
      t0: controls.target.clone(),
      p1: new THREE.Vector3(...v.pos),
      t1: new THREE.Vector3(...v.tgt),
      s: performance.now(),
    };
  }
  document.querySelectorAll("[data-angle]").forEach((btn) => btn.classList.toggle("on", btn.dataset.angle === name));
}
controls.addEventListener("start", () => { camAnim = null; });
goView("front", true);

function applyViewOffset() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.fov = IS_MOBILE() ? 46 : 36;
  if (IS_MOBILE()) {
    const top = 86;
    const bottom = h * 0.42;
    const visH = Math.max(180, h - top - bottom);
    camera.setViewOffset(w, h, 0, top - (h - visH) * 0.08, w, h);
  } else {
    camera.setViewOffset(w, h + 40, 0, 18, w, h);
  }
  camera.updateProjectionMatrix();
}

/* ---------------- HUD ---------------- */
function specCards(target) {
  const s = trim().spec;
  const rows = [["Lack", s.lack], ["Bromsok", s.bromsok], ["Fälgar", s.falgar], ["Störtbur", s.bur], ["Aero", s.aero]];
  target.innerHTML = rows.map(([k, v]) => `<div class="spec-card"><span>${k}</span><b>${v}</b></div>`).join("");
}

function partsMarkup() {
  const row = (key, label) => `
    <div class="part-row">
      <span class="part-label">${label}</span>
      <div class="part-opts" data-part="${key}">
        ${PARTS[key].map((p) => `<button class="part-opt${state[key] === p.id ? " on" : ""}" type="button" data-part="${key}" data-v="${p.id}">${p.label}</button>`).join("")}
      </div>
    </div>`;
  return row("wing", "Bakvinge") + row("wheel", "Fälgar") + row("ride", "Höjd") + row("aero", "Aero");
}

function syncChrome() {
  applyAccent();
  $("trim-name").textContent = trim().name;
  $("m-trim").textContent = trim().name;
  $("spec-trim").textContent = trim().name;
  $("m-spec-trim").textContent = trim().name;
  specCards($("spec-grid"));
  specCards($("m-spec-grid"));
  $("spec-drive").textContent = DRIVE;
  $("m-spec-drive").textContent = DRIVE;
  $("parts-body").innerHTML = partsMarkup();
  $("m-parts-body").innerHTML = partsMarkup();
  document.querySelectorAll("[data-angle]").forEach((btn) => btn.classList.toggle("on", btn.dataset.angle === state.angle));
  document.querySelectorAll(".swatch").forEach((btn) => {
    const on = Number(btn.dataset.index) === state.trim;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-selected", on ? "true" : "false");
  });
  $("night-btn").classList.toggle("on", state.night);
  $("m-night").classList.toggle("on", state.night);
  $("night-btn").setAttribute("aria-pressed", state.night ? "true" : "false");
  $("m-night").setAttribute("aria-pressed", state.night ? "true" : "false");
}

function setTrim(index) {
  if (index === state.trim) return;
  state.trim = index;
  if (!state.wheelOverride) state.wheel = trim().wheel;
  applyTrimMaterials();
  ensureWheelStyle(state.wheel);
  syncChrome();
}

function setNight(on) {
  state.night = on;
  syncChrome();
}
function setPhoto(on) {
  state.photo = on;
  document.body.classList.toggle("photo", on);
  $("photo-btn").classList.toggle("on", on);
  $("photo-btn").setAttribute("aria-pressed", on ? "true" : "false");
  if (on) { setSpec(false); setParts(false); }
}
function setSpec(on) {
  state.spec = on;
  if (on) setParts(false);
  const spec = $("spec");
  spec.hidden = !on;
  spec.classList.toggle("open", on);
  $("spec-btn").classList.toggle("on", on);
  $("spec-btn").setAttribute("aria-expanded", on ? "true" : "false");
  $("m-spec").classList.toggle("on", on);
  $("m-spec-sheet").classList.toggle("open", on);
  $("mobile").classList.toggle("spec-open", on);
}
function setParts(on) {
  state.parts = on;
  if (on) setSpec(false);
  const parts = $("parts");
  parts.hidden = !on;
  parts.classList.toggle("open", on);
  $("parts-btn").classList.toggle("on", on);
  $("parts-btn").setAttribute("aria-expanded", on ? "true" : "false");
  $("m-parts").classList.toggle("on", on);
  $("m-parts-sheet").classList.toggle("open", on);
  $("mobile").classList.toggle("parts-open", on);
  if (!IS_MOBILE()) goView(state.angle);
}

function setPart(key, value) {
  state[key] = value;
  if (key === "wheel") { state.wheelOverride = true; ensureWheelStyle(value); }
  if (key === "wing") applyWing();
  if (key === "aero") applyAero();
  if (key === "ride") applyRide();
  syncChrome();
}

function cycle(dir) {
  const i = ANGLES.indexOf(state.angle);
  goView(ANGLES[(i + dir + ANGLES.length) % ANGLES.length]);
}

function makeSwatch(t, i) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "swatch" + (t.swatch === "motorsport" ? " motorsport" : "");
  btn.dataset.index = String(i);
  btn.setAttribute("role", "option");
  btn.setAttribute("aria-label", t.name);
  btn.title = t.name;
  if (t.swatch !== "motorsport") btn.style.background = t.swatch;
  btn.addEventListener("click", () => setTrim(i));
  return btn;
}
TRIMS.forEach((t, i) => {
  $("swatches").appendChild(makeSwatch(t, i));
  $("m-swatches").appendChild(makeSwatch(t, i));
});

document.querySelectorAll("[data-angle]").forEach((btn) => btn.addEventListener("click", () => goView(btn.dataset.angle)));
$("night-btn").addEventListener("click", () => setNight(!state.night));
$("m-night").addEventListener("click", () => setNight(!state.night));
$("photo-btn").addEventListener("click", () => setPhoto(true));
$("photo-catch").addEventListener("click", () => setPhoto(false));
$("spec-btn").addEventListener("click", () => setSpec(!state.spec));
$("m-spec").addEventListener("click", () => setSpec(!state.spec));
$("spec-close").addEventListener("click", () => setSpec(false));
$("m-spec-back").addEventListener("click", () => setSpec(false));
$("parts-btn").addEventListener("click", () => setParts(!state.parts));
$("m-parts").addEventListener("click", () => setParts(!state.parts));
$("parts-close").addEventListener("click", () => setParts(false));
$("m-parts-back").addEventListener("click", () => setParts(false));
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".part-opt");
  if (!btn) return;
  setPart(btn.dataset.part, btn.dataset.v);
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (state.parts) setParts(false);
    else if (state.spec) setSpec(false);
    else if (state.photo) setPhoto(false);
    return;
  }
  if (state.photo) return;
  if (e.key === "ArrowRight") { e.preventDefault(); cycle(1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); cycle(-1); }
});

syncChrome();

/* ---------------- Post & loop ---------------- */
let composer = null, bloom = null;
function setupComposer() {
  const w = window.innerWidth, h = window.innerHeight;
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: SOFTWARE || IS_MOBILE() ? 0 : Math.min(4, renderer.capabilities.maxSamples || 0),
  });
  composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloomScale = SOFTWARE ? 0.5 : 1;
  bloom = new UnrealBloomPass(new THREE.Vector2(w * bloomScale, h * bloomScale), 0.16, 0.48, 0.78);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
}
try {
  setupComposer();
} catch (err) { console.warn("PostFX disabled", err); composer = null; }

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const pr = Math.min(window.devicePixelRatio || 1, IS_MOBILE() ? 1.35 : 1.75);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  applyViewOffset();
  if (composer) {
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
  }
  if (!camAnim) goView(state.angle, true);
}
window.addEventListener("resize", resize);
applyViewOffset();

const clock = new THREE.Clock();
let fpsEma = 60;
function animate() {
  requestAnimationFrame(animate);
  try {
  const dt = Math.min(0.05, clock.getDelta());
  fpsEma = fpsEma * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
  if (fpsEma < 28 && renderer.getPixelRatio() > 1) {
    renderer.setPixelRatio(1);
    if (composer) composer.setPixelRatio(1);
  }

  const nightTarget = state.night ? 1 : 0;
  if (SOFTWARE) state.nightT = nightTarget;
  else {
    const nightStep = Math.min(1, Math.max(dt, 0.016) * 4.5);
    state.nightT += (nightTarget - state.nightT) * nightStep;
    if (Math.abs(nightTarget - state.nightT) < 0.01) state.nightT = nightTarget;
  }
  applyStudioLighting(state.nightT);
  if (bloom) {
    bloom.strength = 0.08 + state.nightT * 0.28;
    bloom.threshold = 0.9 - state.nightT * 0.12;
  }

  const rideTarget = rideGrp.userData.targetY ?? 0;
  rideGrp.position.y += (rideTarget - rideGrp.position.y) * Math.min(1, dt * 5);

  if (camAnim) {
    const t = Math.min(1, (performance.now() - camAnim.s) / 900);
    const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    camera.position.lerpVectors(camAnim.p0, camAnim.p1, k);
    controls.target.lerpVectors(camAnim.t0, camAnim.t1, k);
    if (t >= 1) camAnim = null;
  }
  controls.update();

  const tt = clock.elapsedTime;
  if (treeStarHalo) treeStarHalo.material.opacity = 0.7 + 0.15 * Math.sin(tt * 1.8);
  if (treePoint) treePoint.intensity = (1.8 + state.nightT * 7.2) + 0.35 * Math.sin(tt * 1.5);

  if (composer) composer.render();
  else renderer.render(scene, camera);
  } catch (err) {
    console.error("FRAME", err);
  }
}
animate();

window.__showroom = {
  setTrim, setNight, goView, setPart, setPhoto, setParts, setSpec,
  getState: () => ({ ...state, trim: trim().id }),
  debug: () => {
    const body = nodes.Body_Shell;
    let mesh = null;
    if (body) body.traverse((o) => { if (!mesh && o.isMesh && o.material === mats.paint) mesh = o; });
    if (!mesh && body) mesh = body.isMesh ? body : body.children.find((c) => c.isMesh);
    const mat = mesh && mesh.material;
    const box = new THREE.Box3().setFromObject(car);
    const head = nodes.Body_Headlight_LED;
    const hp = new THREE.Vector3();
    if (head) head.getWorldPosition(hp);
    return {
      nightT: state.nightT,
      cam: camera.position.toArray(),
      tgt: controls.target.toArray(),
      carBox: { min: box.min.toArray(), max: box.max.toArray() },
      head: hp.toArray(),
      bodyMat: mat && {
        type: mat.type,
        transparent: mat.transparent,
        opacity: mat.opacity,
        depthWrite: mat.depthWrite,
        color: mat.color && mat.color.getHexString(),
        side: mat.side,
      },
      bg: scene.background.getHexString(),
      exposure: renderer.toneMappingExposure,
    };
  },
  inspect: () => {
    const rows = [];
    car.traverse((o) => {
      if (!o.isMesh) return;
      const matsArr = Array.isArray(o.material) ? o.material : [o.material];
      const box = new THREE.Box3().setFromObject(o);
      rows.push({
        name: o.name,
        parent: o.parent && o.parent.name,
        visible: o.visible,
        parentVisible: o.parent ? o.parent.visible : true,
        type: matsArr[0] && matsArr[0].type,
        color: matsArr[0] && matsArr[0].color && matsArr[0].color.getHexString(),
        transparent: matsArr[0] && matsArr[0].transparent,
        opacity: matsArr[0] && matsArr[0].opacity,
        min: box.min.toArray().map((n) => +n.toFixed(3)),
        max: box.max.toArray().map((n) => +n.toFixed(3)),
      });
    });
    return rows;
  },
};
