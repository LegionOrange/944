import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const TRIMS = [
  { id: "acid-green", name: "Acid Green", accent: "#4CC417", swatch: "#4CC417", paint: "#3dbe12",
    caliper: "#4CC417", lip: "#4CC417", cage: "#1a1c1a", wheel: "mesh", wing: "gt", hood: false,
    spec: { lack: "Acid Green", bromsok: "Acid Green", falgar: "Svart mesh, grön kant", bur: "Svart", aero: "Kolfiber GT-vinge, splitter" } },
  { id: "90s-motorsport", name: "90s Motorsport", accent: "#00B8A9", swatch: "motorsport", paint: "#00B8A9",
    caliper: "#F5D000", lip: "#F5D000", cage: "#F5D000", wheel: "mesh", wing: "gt", hood: false, livery: true,
    spec: { lack: "Teal / lila / gul", bromsok: "Racinggul", falgar: "Svart mesh, gul kant", bur: "Racinggul", aero: "Livery-vinge, gul splitter" } },
  { id: "guards-red", name: "Guards Red Clubsport", accent: "#C8102E", swatch: "#C8102E", paint: "#C8102E",
    caliper: "#E2C200", lip: "#1a1a1c", cage: "#1a1c1a", wheel: "six", wing: "gt", hood: true,
    spec: { lack: "Guards Red", bromsok: "Gul Clubsport", falgar: "Svart Clubsport", bur: "Svart", aero: "Kolfiberhuv, GT-vinge" } },
  { id: "chalk-carbon", name: "Chalk & Carbon", accent: "#D6D4CE", swatch: "#D6D4CE", paint: "#D6D4CE",
    caliper: "#2a2c30", lip: "#8a6840", cage: "#1a1c1a", wheel: "ten", wing: "gt", hood: true,
    spec: { lack: "Chalk", bromsok: "Mörk antracit", falgar: "Brons, 10 ekrar", bur: "Svart", aero: "Kolfiberhuv och vinge" } },
];
const ANGLES = ["front", "side", "rear"];
const DRIVE = "3,0 l turbo · 450 hk · 6-växlad transaxel · 0–100 km/h 3,6 s · 1 240 kg";
const PARTS = {
  wing: [["gt", "GT"], ["low", "Låg"], ["tail", "Ankstjärt"], ["none", "Ingen"]],
  wheel: [["mesh", "Mesh"], ["six", "6 ekrar"], ["ten", "10 ekrar"]],
  ride: [["high", "Hög"], ["std", "Standard"], ["low", "Låg"]],
  aero: [["clean", "Ren"], ["canard", "Canards"]],
};
const PRESET = {
  front: { pos: [-4.35, 1.08, 4.15], tgt: [-0.05, 0.52, -0.25] },
  side: { pos: [-0.05, 0.95, 6.55], tgt: [0.0, 0.5, -0.25] },
  rear: { pos: [4.55, 1.22, 4.55], tgt: [0.05, 0.72, -0.18] },
};

const state = {
  trim: 0, angle: "front", night: false, photo: false, spec: false, parts: false,
  wing: "gt", wheel: "mesh", ride: "std", aero: "clean", nightMix: 0,
};
const $ = (id) => document.getElementById(id);
const trim = () => TRIMS[state.trim];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function inkFor(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.55 ? "#0B0C0F" : "#ffffff";
}
function applyAccent() {
  const hex = trim().accent;
  const [r, g, b] = hexToRgb(hex);
  const root = document.documentElement;
  root.style.setProperty("--accent", hex);
  root.style.setProperty("--accent-ink", inkFor(hex));
  root.style.setProperty("--accent-dim", `rgba(${r},${g},${b},.20)`);
}

const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#0c0d10");
const camera = new THREE.PerspectiveCamera(32, 1, 0.08, 80);
camera.position.set(...PRESET.front.pos);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3.2;
controls.maxDistance = 12;
controls.minPolarAngle = 0.18;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(...PRESET.front.tgt);
controls.update();

const hemi = new THREE.HemisphereLight(0xf2f4f8, 0x3a3d42, 0.55);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffffff, 1.15);
key.position.set(2.2, 6.5, 3.4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xdde6ff, 0.35);
fill.position.set(-4, 3.2, 2);
scene.add(fill);

const carRoot = new THREE.Group();
carRoot.rotation.y = Math.PI;
scene.add(carRoot);
const bodyLift = new THREE.Group();
carRoot.add(bodyLift);

const mats = {};
const groups = {};
let envDay = null;
let envNight = null;
let ready = false;
let camAnim = null;

function weaveTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#1a1c1e";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const on = ((x + y) / 8) % 2 === 0;
      g.fillStyle = on ? "#2c3034" : "#121416";
      g.fillRect(x, y, 8, 8);
      g.fillStyle = on ? "#3a4046" : "#0c0d0f";
      g.fillRect(x + 1, y + 1, 3, 6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(18, 18);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function needleTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 256);
  for (let i = 0; i < 90; i++) {
    const x = 64 + (Math.random() - 0.5) * 18;
    const y = 20 + Math.random() * 220;
    const len = 18 + Math.random() * 28;
    const lean = (Math.random() - 0.5) * 0.7;
    g.strokeStyle = `rgba(${20 + Math.random() * 30},${70 + Math.random() * 50},${22 + Math.random() * 20},${0.75 + Math.random() * 0.25})`;
    g.lineWidth = 1.1 + Math.random();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.sin(lean) * len, y + Math.cos(lean) * len * 0.35);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function liveryTexture() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#00B8A9";
  g.fillRect(0, 0, 1024, 512);
  const shards = [
    ["#6C2BD9", [[0, 70], [250, 20], [310, 210], [40, 250]]],
    ["#111214", [[220, 0], [430, 0], [390, 150], [180, 170]]],
    ["#F5D000", [[0, 300], [280, 250], [320, 340], [0, 390]]],
    ["#6C2BD9", [[300, 180], [560, 120], [610, 280], [340, 330]]],
    ["#111214", [[520, 40], [760, 10], [800, 160], [540, 190]]],
    ["#F5D000", [[480, 340], [820, 300], [860, 390], [500, 430]]],
    ["#6C2BD9", [[740, 160], [1024, 110], [1024, 280], [780, 310]]],
    ["#111214", [[800, 0], [1024, 0], [1024, 120], [760, 140]]],
    ["#F5D000", [[860, 330], [1024, 300], [1024, 400], [820, 420]]],
    ["#111214", [[40, 400], [240, 370], [270, 470], [20, 500]]],
    ["#6C2BD9", [[600, 400], [860, 370], [900, 500], [620, 512]]],
  ];
  for (const [col, pts] of shards) {
    g.fillStyle = col;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#F5D000";
  g.fillRect(0, 448, 1024, 28);
  g.fillStyle = "#111214";
  g.fillRect(0, 476, 1024, 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

const weave = weaveTexture();
const livery = liveryTexture();

function paintMat() {
  return new THREE.MeshPhysicalMaterial({
    color: trim().paint, metalness: 0.08, roughness: 0.34,
    clearcoat: 1, clearcoatRoughness: 0.045, envMapIntensity: 1.15,
  });
}
function carbonMat() {
  return new THREE.MeshPhysicalMaterial({
    color: "#1a1c1e", map: weave, metalness: 0.15, roughness: 0.38,
    clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.9,
  });
}
function makeMats() {
  mats.paint = paintMat();
  mats.carbon = carbonMat();
  mats.glass = new THREE.MeshPhysicalMaterial({
    color: "#0c1012", metalness: 0, roughness: 0.04, transparent: true, opacity: 0.42,
    envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide,
  });
  mats.lens = new THREE.MeshPhysicalMaterial({
    color: "#15181c", metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.28,
    envMapIntensity: 1.6, depthWrite: false,
  });
  mats.rubber = new THREE.MeshStandardMaterial({ color: "#121314", roughness: 0.78, metalness: 0.02 });
  mats.satin = new THREE.MeshStandardMaterial({ color: "#16181a", roughness: 0.48, metalness: 0.12 });
  mats.trim = new THREE.MeshStandardMaterial({ color: "#0e1012", roughness: 0.55, metalness: 0.05 });
  mats.frit = new THREE.MeshStandardMaterial({ color: "#0a0b0c", roughness: 0.7 });
  mats.void = new THREE.MeshBasicMaterial({ color: "#050506" });
  mats.bowl = new THREE.MeshStandardMaterial({ color: "#1a1c1e", roughness: 0.35, metalness: 0.4 });
  mats.gloss = new THREE.MeshStandardMaterial({ color: "#101214", roughness: 0.22, metalness: 0.3 });
  mats.chrome = new THREE.MeshStandardMaterial({ color: "#d5d8dc", roughness: 0.12, metalness: 1 });
  mats.metal = new THREE.MeshStandardMaterial({ color: "#b7bcc2", roughness: 0.28, metalness: 0.92 });
  mats.mirror = new THREE.MeshStandardMaterial({ color: "#cfd6dc", roughness: 0.04, metalness: 1 });
  mats.fabric = new THREE.MeshStandardMaterial({ color: "#1a1c1e", roughness: 0.86 });
  mats.belt = new THREE.MeshStandardMaterial({ color: "#6a1218", roughness: 0.7 });
  mats.liner = new THREE.MeshStandardMaterial({ color: "#141618", roughness: 0.8 });
  mats.grille = new THREE.MeshStandardMaterial({ color: "#0c0d0e", roughness: 0.55, metalness: 0.2 });
  mats.gauge = new THREE.MeshStandardMaterial({ color: "#111315", roughness: 0.4 });
  mats.badge = new THREE.MeshStandardMaterial({ color: "#c8a24a", roughness: 0.28, metalness: 0.85 });
  mats.tire = new THREE.MeshStandardMaterial({ color: "#0d0e0f", roughness: 0.82 });
  mats.disc = new THREE.MeshStandardMaterial({ color: "#8d9298", roughness: 0.32, metalness: 0.85 });
  mats.spokes = new THREE.MeshStandardMaterial({ color: "#141618", roughness: 0.32, metalness: 0.55 });
  mats.barrel = new THREE.MeshStandardMaterial({ color: "#1a1c1e", roughness: 0.4, metalness: 0.6 });
  mats.rimlip = new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.22, metalness: 0.85 });
  mats.rimedge = new THREE.MeshStandardMaterial({ color: trim().lip, roughness: 0.28, metalness: 0.35 });
  mats.bolts = new THREE.MeshStandardMaterial({ color: "#9aa0a6", roughness: 0.3, metalness: 0.9 });
  mats.nut = new THREE.MeshStandardMaterial({ color: "#8e949a", roughness: 0.25, metalness: 0.9 });
  mats.caliper = new THREE.MeshStandardMaterial({ color: trim().caliper, roughness: 0.38, metalness: 0.25 });
  mats.cage = new THREE.MeshStandardMaterial({ color: trim().cage, roughness: 0.4, metalness: 0.2 });
  mats.led = new THREE.MeshStandardMaterial({ color: "#f4f7ff", emissive: "#dfe8ff", emissiveIntensity: 0.15, roughness: 0.3 });
  mats.drl = new THREE.MeshStandardMaterial({ color: "#f7fbff", emissive: "#eef4ff", emissiveIntensity: 0.2, roughness: 0.25 });
  mats.lenst = new THREE.MeshPhysicalMaterial({
    color: "#6a1014", emissive: "#3a0608", emissiveIntensity: 0.15, roughness: 0.18, metalness: 0.05,
    transparent: true, opacity: 0.92, clearcoat: 0.6,
  });
  mats.lensh = mats.lens;
}

function dequantize(geo) {
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(geo.attributes)) {
    const attr = geo.attributes[name];
    const arr = new Float32Array(attr.count * attr.itemSize);
    for (let i = 0; i < attr.count; i++) {
      for (let k = 0; k < attr.itemSize; k++) arr[i * attr.itemSize + k] = attr.getComponent(i, k);
    }
    g.setAttribute(name, new THREE.BufferAttribute(arr, attr.itemSize, false));
  }
  if (geo.index) g.setIndex(Array.from(geo.index.array));
  return g;
}
function mirrorGeometry(geo) {
  const g = geo.clone();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i));
  const n = g.attributes.normal;
  if (n) for (let i = 0; i < n.count; i++) n.setZ(i, -n.getZ(i));
  if (g.index) {
    const idx = g.index;
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, b);
    }
    idx.needsUpdate = true;
  }
  p.needsUpdate = true;
  if (n) n.needsUpdate = true;
  g.computeBoundingSphere();
  return g;
}

function applyAo(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = "attribute float _ao;\nvarying float vAo;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvAo = _ao;"
    );
    shader.fragmentShader = "varying float vAo;\n" + shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight *= mix(0.28, 1.0, clamp(vAo, 0.0, 1.0));\n#include <opaque_fragment>"
    );
  };
  material.customProgramCacheKey = () => "ao";
}

function addMesh(parent, geo, mat, mirror) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = true;
  parent.add(mesh);
  if (mirror) {
    const m2 = new THREE.Mesh(mirrorGeometry(geo), mat);
    parent.add(m2);
  }
  return mesh;
}

function materialFor(kind) {
  if (kind === "paint") return mats.paint;
  if (kind === "carbon") return mats.carbon;
  return mats[kind] || mats.satin;
}

function buildCar(gltf) {
  makeMats();
  Object.values(mats).forEach((m) => { if (m && m.isMaterial) applyAo(m); });
  const byName = {};
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isMesh) byName[o.name] = o; });
  const ensure = (name) => {
    if (!groups[name]) {
      groups[name] = new THREE.Group();
      bodyLift.add(groups[name]);
    }
    return groups[name];
  };
  for (const [name, mesh] of Object.entries(byName)) {
    const [group, kind, half] = name.split("|");
    const parent = group === "hub" || group.startsWith("w_") ? carRoot : ensure(group);
    const target = group === "hub" || group.startsWith("w_") ? (() => {
      if (!groups[group]) { groups[group] = new THREE.Group(); carRoot.add(groups[group]); }
      return groups[group];
    })() : parent;
    const geo = dequantize(mesh.geometry);
    geo.applyMatrix4(mesh.matrixWorld);
    addMesh(target, geo, materialFor(kind), half === "h");
  }
  applyParts();
  applyTrim(false);
}

function applyParts() {
  const ride = { high: 0.028, std: 0, low: -0.032 }[state.ride];
  bodyLift.position.y = ride;
  const show = (name, on) => { if (groups[name]) groups[name].visible = on; };
  show("wgt", state.wing === "gt");
  show("wcs", state.wing === "low");
  show("wdt", state.wing === "tail");
  show("can", state.aero === "canard");
  show("w_mesh", state.wheel === "mesh");
  show("w_six", state.wheel === "six");
  show("w_ten", state.wheel === "ten");
}

function applyTrim(resetParts) {
  const t = trim();
  if (resetParts) {
    state.wheel = t.wheel;
    state.wing = t.wing;
    state.aero = "clean";
  }
  mats.paint.color.set(t.paint);
  mats.paint.map = t.livery ? livery : null;
  mats.paint.needsUpdate = true;
  mats.caliper.color.set(t.caliper);
  mats.rimedge.color.set(t.lip);
  mats.cage.color.set(t.cage);
  mats.carbon.color.set(t.livery ? "#00B8A9" : "#1a1c1e");
  if (groups.body) {
    groups.body.traverse((o) => {
      if (!o.isMesh) return;
      if (t.hood && o.material === mats.paint) {
        // hood and roof swap happens in the shader mask below
      }
    });
  }
  mats.paint.onBeforeCompile = (shader) => {
    shader.uniforms.uHood = { value: t.hood ? 1 : 0 };
    shader.uniforms.uWeave = { value: weave };
    shader.vertexShader = "attribute float _ao;\nvarying float vAo;\nvarying vec3 vPos;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvAo = _ao;\nvPos = position;"
    );
    shader.fragmentShader = "uniform float uHood;\nuniform sampler2D uWeave;\nvarying float vAo;\nvarying vec3 vPos;\n" + shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      float hood = step(0.15, vPos.x) * step(vPos.x, 1.55) * step(0.62, vPos.y) * (1.0 - step(0.42, abs(vPos.z)));
      float roof = step(-1.15, vPos.x) * step(vPos.x, 0.15) * step(1.05, vPos.y);
      float carbonMask = uHood * max(hood, roof);
      vec3 weaveCol = texture2D(uWeave, vPos.xz * 7.0).rgb;
      diffuseColor.rgb = mix(diffuseColor.rgb, weaveCol, carbonMask);`
    ).replace(
      "#include <opaque_fragment>",
      "outgoingLight *= mix(0.28, 1.0, clamp(vAo, 0.0, 1.0));\n#include <opaque_fragment>"
    );
  };
  mats.paint.customProgramCacheKey = () => "paint" + (t.hood ? "h" : "") + (t.livery ? "l" : "");
  mats.paint.needsUpdate = true;
  applyParts();
}

function buildTree(bulbs, origin) {
  const tree = new THREE.Group();
  tree.position.set(origin[0], 0, origin[2]);
  const needle = needleTexture();
  const card = new THREE.PlaneGeometry(0.16, 0.34);
  const foliage = new THREE.MeshStandardMaterial({
    map: needle, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide,
    roughness: 0.9, color: "#163818",
  });
  const count = 2800;
  const inst = new THREE.InstancedMesh(card, foliage, count);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (let i = 0; i < count; i++) {
    const k = Math.pow(Math.random(), 0.62);
    const y = 0.38 + (1 - k) * 1.9;
    const R = (0.74 * Math.pow(1 - (y - 0.36) / 1.94, 0.92) + 0.03) * (0.35 + Math.random() * 0.62);
    const a = Math.random() * Math.PI * 2;
    dummy.position.set(Math.cos(a) * R, y, Math.sin(a) * R);
    dummy.rotation.set(-0.4 + Math.random() * 0.5, a, (Math.random() - 0.5) * 0.6);
    dummy.scale.setScalar(0.75 + Math.random() * 0.55);
    dummy.updateMatrix();
    inst.setMatrixAt(n++, dummy.matrix);
  }
  tree.add(inst);
  const bulbGeo = new THREE.SphereGeometry(0.018, 8, 6);
  const bulbMat = new THREE.MeshStandardMaterial({ color: "#ffd7a1", emissive: "#ffb15a", emissiveIntensity: 1.4, roughness: 0.35 });
  const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbs.length);
  bulbs.forEach((p, i) => {
    dummy.position.set(p[0] - origin[0], p[1], p[2] - origin[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bulbMesh.setMatrixAt(i, dummy.matrix);
  });
  tree.add(bulbMesh);
  const ornGeo = new THREE.SphereGeometry(0.035, 10, 8);
  const red = new THREE.MeshStandardMaterial({ color: "#b1121a", roughness: 0.25, metalness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: "#d4a017", roughness: 0.22, metalness: 0.7 });
  for (let i = 0; i < 28; i++) {
    const y = 0.55 + Math.random() * 1.5;
    const R = (0.7 * Math.pow(1 - (y - 0.36) / 1.94, 0.9)) * 0.92;
    const a = Math.random() * Math.PI * 2;
    const m = new THREE.Mesh(ornGeo, i % 2 ? red : gold);
    m.position.set(Math.cos(a) * R, y, Math.sin(a) * R);
    tree.add(m);
  }
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshStandardMaterial({ color: "#ffe7a0", emissive: "#ffcc66", emissiveIntensity: 2.2, roughness: 0.3 })
  );
  star.position.set(0, 2.38, 0);
  star.scale.set(1, 1.35, 1);
  tree.add(star);
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.16, 20),
    new THREE.MeshStandardMaterial({ color: "#8e1218", roughness: 0.45 })
  );
  base.position.y = 0.08;
  tree.add(base);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: "#3a2818", roughness: 0.8 })
  );
  trunk.position.y = 0.28;
  tree.add(trunk);
  scene.add(tree);
  return { bulbMat, star };
}

const ROOM_ALBEDO = {
  floor: [0.42, 0.425, 0.43], ceil: [0.18, 0.18, 0.19], wall: [0.66, 0.665, 0.675], wall_gap: [0.08, 0.08, 0.085],
  door: [0.30, 0.305, 0.31], door_gap: [0.06, 0.06, 0.065], conc: [0.40, 0.40, 0.41], alc: [0.74, 0.74, 0.745], alc_gap: [0.08, 0.08, 0.085],
  plaque: [0.62, 0.63, 0.64], steel: [0.45, 0.46, 0.48], blackm: [0.04, 0.04, 0.045], plastic: [0.05, 0.05, 0.055], white: [0.7, 0.71, 0.72],
  screen: [0.04, 0.05, 0.07], filament: [0.04, 0.04, 0.045], wood: [0.28, 0.18, 0.11], board: [0.08, 0.08, 0.085], blue: [0.08, 0.22, 0.55], red: [0.45, 0.06, 0.07],
};
const LM_SCALE = 3.2;

function loadLightTex(url) {
  const t = new THREE.TextureLoader().load(url);
  t.flipY = true;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
async function loadVertexLight(url) {
  const buf = await fetch(url).then((r) => r.arrayBuffer());
  const bytes = new Uint8Array(buf);
  const nl = bytes.indexOf(10);
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, nl)));
  let off = nl + 1;
  while (off % 4) off++;
  const floats = new Float32Array(buf, off);
  const out = {};
  let o = 0;
  for (const [name, count] of Object.entries(meta)) {
    out[name] = floats.subarray(o, o + count * 6);
    o += count * 6;
  }
  return out;
}
function litMaterial(albedo, map) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(albedo[0], albedo[1], albedo[2]), map });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uScale = { value: LM_SCALE };
    shader.fragmentShader = "uniform float uScale;\n" + shader.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\ndiffuseColor.rgb *= uScale;"
    );
  };
  return mat;
}

function paintVertices(geo, packed, alb) {
  const pos = geo.attributes.position;
  const rgb = new Float32Array(pos.count * 3);
  const n = packed.length / 6;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let best = 0, bd = 1e9;
    for (let k = 0; k < n; k++) {
      const dx = packed[k * 6] - x, dy = packed[k * 6 + 1] - y, dz = packed[k * 6 + 2] - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bd) { bd = d; best = k; }
    }
    rgb[i * 3] = packed[best * 6 + 3] * alb[0] * LM_SCALE;
    rgb[i * 3 + 1] = packed[best * 6 + 4] * alb[1] * LM_SCALE;
    rgb[i * 3 + 2] = packed[best * 6 + 5] * alb[2] * LM_SCALE;
  }
  return rgb;
}
let lmDay, lmNight, vxDay, vxNight;
function buildRoom(gltf) {
  const root = new THREE.Group();
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const kind = o.name.split("|")[1] || o.name;
    const alb = ROOM_ALBEDO[kind] || ROOM_ALBEDO[kind.split("_")[0]] || [0.4, 0.4, 0.4];
    if (kind.startsWith("emit_")) {
      o.material = new THREE.MeshBasicMaterial({ color: kind.includes("cove") ? "#ffe2b0" : "#f7f9fc" });
      o.userData.lamp = kind;
    } else if (o.name.startsWith("lm|") && lmDay) {
      const uv = o.geometry.attributes.uv;
      if (uv && uv.normalized) {
        const arr = new Float32Array(uv.count * 2);
        for (let i = 0; i < uv.count; i++) { arr[i * 2] = uv.getX(i); arr[i * 2 + 1] = uv.getY(i); }
        o.geometry.setAttribute("uv", new THREE.BufferAttribute(arr, 2));
      }
      o.material = litMaterial(alb, lmDay);
      o.userData.lit = true;
    } else if (vxDay && vxDay[o.name]) {
      const geo = dequantize(o.geometry);
      geo.applyMatrix4(o.matrixWorld);
      o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
      const rgb = paintVertices(geo, vxDay[o.name], alb);
      geo.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
      o.geometry = geo;
      o.material = new THREE.MeshBasicMaterial({ vertexColors: true });
      o.userData.vx = o.name;
      o.userData.alb = alb;
    } else {
      o.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(alb[0], alb[1], alb[2]), roughness: 0.8 });
    }
    o.userData.kind = kind;
  });
  root.add(gltf.scene);
  scene.add(root);
  return root;
}
let roomNightSide = null;
function applyRoomNight(mix) {
  if (!roomRoot || !lmDay || !lmNight) return;
  const night = mix > 0.5;
  if (roomNightSide === night) return;
  roomNightSide = night;
  roomRoot.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.lit) o.material.map = night ? lmNight : lmDay;
    if (o.userData.vx && vxNight && vxNight[o.userData.vx]) {
      const src = night ? vxNight[o.userData.vx] : vxDay[o.userData.vx];
      o.geometry.setAttribute("color", new THREE.BufferAttribute(paintVertices(o.geometry, src, o.userData.alb), 3));
    }
  });
}

function buildFloor() {
  const geo = new THREE.PlaneGeometry(24, 28);
  const reflector = new Reflector(geo, {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x9aa0a4,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = 0.0;
  scene.add(reflector);

  const loader = new THREE.TextureLoader();
  const diff = loader.load("./assets/pbr/floor_diffuse.jpg");
  diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
  diff.repeat.set(8, 10);
  diff.colorSpace = THREE.SRGBColorSpace;
  const rough = loader.load("./assets/pbr/floor_roughness.jpg");
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(8, 10);
  const overlay = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 28),
    new THREE.MeshStandardMaterial({
      map: diff, roughnessMap: rough, roughness: 0.42, metalness: 0.08,
      transparent: true, opacity: 0.62, depthWrite: false,
    })
  );
  overlay.rotation.x = -Math.PI / 2;
  overlay.position.y = 0.004;
  scene.add(overlay);

  const shadow = loader.load("./assets/tex/floor-shadow.png");
  shadow.colorSpace = THREE.NoColorSpace;
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 4.8),
    new THREE.MeshBasicMaterial({
      map: shadow, transparent: true, opacity: 0.72, depthWrite: false, color: "#000000",
    })
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.008;
  shade.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D(map, vMapUv);
        diffuseColor.a *= (1.0 - sampledDiffuseColor.r);
        diffuseColor.rgb = vec3(0.0);
      #endif`
    );
  };
  carRoot.add(shade);
  shade.rotation.z = 0;
  // shadow texture is in car design space; parent is carRoot so it yaws with the car.
  // PlaneGeometry lies in XY; after rotation.x the local Y becomes -Z. Map covers design x and |y|.
  return reflector;
}

const headL = new THREE.SpotLight(0xf2f6ff, 0, 14, 0.42, 0.45, 1.2);
const headR = headL.clone();
scene.add(headL, headL.target, headR, headR.target);
const beamMat = new THREE.MeshBasicMaterial({
  color: "#e7f0ff", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
});
function makeBeam() {
  const g = new THREE.ConeGeometry(0.55, 3.4, 20, 1, true);
  g.translate(0, -1.7, 0);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, beamMat);
  m.visible = false;
  carRoot.add(m);
  return m;
}
const beamL = makeBeam();
const beamR = makeBeam();
beamL.position.set(1.85, 0.58, -0.55);
beamR.position.set(1.85, 0.58, 0.55);

let treeBits = null;
let roomRoot = null;

function setNightVisual(mix) {
  state.nightMix = mix;
  const day = 1 - mix;
  hemi.intensity = 0.55 * day + 0.32 * mix;
  key.intensity = 1.15 * day + 0.42 * mix;
  fill.intensity = 0.35 * day + 0.16 * mix;
  renderer.toneMappingExposure = 1.02 * day + 0.96 * mix;
  mats.led.emissiveIntensity = 0.15 + mix * 4.2;
  mats.drl.emissiveIntensity = 0.2 + mix * 3.6;
  mats.lenst.emissiveIntensity = 0.15 + mix * 2.4;
  headL.intensity = mix * 8;
  headR.intensity = mix * 8;
  beamMat.opacity = 0;
  beamL.visible = beamR.visible = false;
  if (treeBits) {
    treeBits.bulbMat.emissiveIntensity = 1.2 + mix * 2.4;
    treeBits.star.material.emissiveIntensity = 1.6 + mix * 2.2;
  }
  if (roomRoot) {
    roomRoot.traverse((o) => {
      if (!o.isMesh || !o.userData.lamp) return;
      const cove = o.userData.lamp.includes("cove");
      const c = cove ? new THREE.Color("#ffd7a0") : new THREE.Color("#f4f7fb");
      o.material.color.copy(c).multiplyScalar(cove ? 0.7 + mix * 0.8 : 1.15 * day + 0.18 * mix);
    });
  }
  if (envDay && envNight) scene.environment = mix > 0.5 ? envNight : envDay;
  applyRoomNight(mix);
  bloom.strength = 0.04 + mix * 0.42;
  bloom.threshold = 0.82 - mix * 0.28;
}

function placeHeadlights() {
  const nose = new THREE.Vector3(1.9, 0.58, 0);
  carRoot.localToWorld(nose);
  const aim = new THREE.Vector3(6.5, 0.05, 0);
  carRoot.localToWorld(aim);
  headL.position.copy(nose).add(new THREE.Vector3(0, 0, -0.45).applyQuaternion(carRoot.quaternion));
  headR.position.copy(nose).add(new THREE.Vector3(0, 0, 0.45).applyQuaternion(carRoot.quaternion));
  headL.target.position.copy(aim);
  headR.target.position.copy(aim);
}

function captureEnv(night) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const hidden = [];
  carRoot.traverse((o) => { if (o.visible) { hidden.push(o); o.visible = false; } });
  carRoot.visible = false;
  const prev = state.nightMix;
  setNightVisual(night ? 1 : 0);
  const rt = pmrem.fromScene(scene, 0.04, 0.1, 60);
  carRoot.visible = true;
  hidden.forEach((o) => { o.visible = true; });
  applyParts();
  setNightVisual(prev);
  pmrem.dispose();
  return rt.texture;
}

const composerTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, composerTarget);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.04, 0.4, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function framedPreset(angle) {
  const mobile = window.innerWidth < 900;
  const p = PRESET[angle] || PRESET.front;
  const pos = p.pos.slice();
  const tgt = p.tgt.slice();
  if (mobile) {
    pos[0] *= 1.42;
    pos[2] *= 1.28;
    pos[1] += 0.28;
    tgt[1] += 0.04;
  }
  return { pos, tgt };
}
function applyPresetNow(angle) {
  const framed = framedPreset(angle);
  camera.position.set(...framed.pos);
  controls.target.set(...framed.tgt);
  controls.update();
}
function resize() {
  const stage = $("stage");
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloom.setSize(w, h);
  camera.aspect = w / Math.max(h, 1);
  camera.fov = w < 700 ? 42 : 32;
  camera.updateProjectionMatrix();
  if (!camAnim && state.angle) applyPresetNow(state.angle);
}
window.addEventListener("resize", resize);

function animateCamera(angle) {
  const framed = framedPreset(angle);
  const pos = framed.pos;
  const tgt = framed.tgt;
  camAnim = {
    start: performance.now(),
    fromP: camera.position.clone(),
    fromT: controls.target.clone(),
    toP: new THREE.Vector3(...pos),
    toT: new THREE.Vector3(...tgt),
  };
}

let last = performance.now();
let nightFrom = 0;
let nightTo = 0;
let nightStarted = 0;
function frame(now) {
  last = now;
  const want = state.night ? 1 : 0;
  if (want !== nightTo) {
    nightFrom = state.nightMix;
    nightTo = want;
    nightStarted = now;
  }
  if (Math.abs(state.nightMix - nightTo) > 0.001) {
    const u = Math.min(1, (now - nightStarted) / 1150);
    const k = u * u * (3 - 2 * u);
    setNightVisual(nightFrom + (nightTo - nightFrom) * k);
  }
  if (camAnim) {
    const u = Math.min(1, (now - camAnim.start) / 850);
    const k = 1 - Math.pow(1 - u, 3);
    camera.position.lerpVectors(camAnim.fromP, camAnim.toP, k);
    controls.target.lerpVectors(camAnim.fromT, camAnim.toT, k);
    if (u >= 1) camAnim = null;
  }
  controls.update();
  placeHeadlights();
  composer.render();
  requestAnimationFrame(frame);
}

async function boot3d() {
  resize();
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const [car, room, bulbData, dayVx, nightVx] = await Promise.all([
    loader.loadAsync("./assets/models/lars-944.glb"),
    loader.loadAsync("./assets/models/studio.glb"),
    fetch("./assets/tex/bulbs.json").then((r) => r.json()),
    loadVertexLight("./assets/tex/vx-day.bin"),
    loadVertexLight("./assets/tex/vx-night.bin"),
  ]);
  lmDay = loadLightTex("./assets/tex/lm-day.png");
  lmNight = loadLightTex("./assets/tex/lm-night.png");
  vxDay = dayVx;
  vxNight = nightVx;
  roomRoot = buildRoom(room);
  buildFloor();
  buildCar(car);
  treeBits = buildTree(bulbData.bulbs, bulbData.tree);
  scene.environment = null;
  try {
    envDay = captureEnv(false);
    envNight = captureEnv(true);
    scene.environment = envDay;
    scene.environmentIntensity = 1;
  } catch (err) {
    console.warn(err);
  }
  setNightVisual(0);
  applyPresetNow(state.angle || "front");
  $("load").classList.add("gone");
  ready = true;
  requestAnimationFrame(frame);
}

function specCards(target) {
  const s = trim().spec;
  const rows = [["Lack", s.lack], ["Bromsok", s.bromsok], ["Fälgar", s.falgar], ["Störtbur", s.bur], ["Aero", s.aero]];
  target.innerHTML = rows.map(([k, v]) => `<div class="spec-card"><span>${k}</span><b>${v}</b></div>`).join("");
}
function partsMarkup() {
  const rows = [
    ["Bakvinge", "wing", PARTS.wing, state.wing],
    ["Fälgar", "wheel", PARTS.wheel, state.wheel],
    ["Markfrigång", "ride", PARTS.ride, state.ride],
    ["Aero", "aero", PARTS.aero, state.aero],
  ];
  return rows.map(([label, key, opts, cur]) => `<div class="part-row"><p>${label}</p><div class="part-opts">${opts.map(([id, name]) => `<button type="button" data-part="${key}" data-value="${id}" class="${id === cur ? "on" : ""}">${name}</button>`).join("")}</div></div>`).join("");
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
    btn.classList.toggle("on", Number(btn.dataset.index) === state.trim);
    btn.setAttribute("aria-selected", Number(btn.dataset.index) === state.trim ? "true" : "false");
  });
  $("night-btn").classList.toggle("on", state.night);
  $("m-night").classList.toggle("on", state.night);
  $("night-btn").setAttribute("aria-pressed", state.night ? "true" : "false");
  $("m-night").setAttribute("aria-pressed", state.night ? "true" : "false");
}
function setAngle(angle) {
  if (!ANGLES.includes(angle)) return;
  state.angle = angle;
  animateCamera(angle);
  syncChrome();
}
function setTrim(index) {
  state.trim = index;
  applyTrim(true);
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
}
function cycle(dir) {
  const i = ANGLES.indexOf(state.angle);
  setAngle(ANGLES[(i + dir + ANGLES.length) % ANGLES.length]);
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
  const name = document.createElement("span");
  name.className = "swatch-name";
  name.textContent = t.name;
  btn.appendChild(name);
  btn.addEventListener("click", () => setTrim(i));
  return btn;
}
function bind() {
  TRIMS.forEach((t, i) => {
    $("swatches").appendChild(makeSwatch(t, i));
    $("m-swatches").appendChild(makeSwatch(t, i));
  });
  document.querySelectorAll("[data-angle]").forEach((btn) => btn.addEventListener("click", () => setAngle(btn.dataset.angle)));
  $("night-btn").addEventListener("click", () => setNight(!state.night));
  $("m-night").addEventListener("click", () => setNight(!state.night));
  $("photo-btn").addEventListener("click", () => setPhoto(true));
  $("m-photo").addEventListener("click", () => setPhoto(true));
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
    const btn = e.target.closest("[data-part]");
    if (!btn) return;
    state[btn.dataset.part] = btn.dataset.value;
    applyParts();
    syncChrome();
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
  controls.addEventListener("start", () => { camAnim = null; state.angle = ""; syncChrome(); });
}
bind();
applyAccent();
syncChrome();
boot3d().catch((err) => {
  console.error(err);
  $("load").textContent = "Kunde inte starta studion";
});
