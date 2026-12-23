import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { V, path, length, frame } from "./track.js";

const $ = (id) => document.getElementById(id);
const pi = Math.PI;

// Scene, camera and renderer
const scene = new T.Scene();
scene.background = new T.Color();
scene.fog = new T.Fog(0, 90, 290);
const camera = new T.PerspectiveCamera(45, 1, 0.1, 600);
const renderer = new T.WebGLRenderer({ canvas: $("scene"), antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 25;
controls.maxDistance = 170;
controls.maxPolarAngle = pi / 2 - 0.06;

const ambient = new T.AmbientLight(0xffffff, 1.4);
const sun = new T.DirectionalLight(0xffffff, 3);
sun.position.set(-55, 85, 45);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.12;
Object.assign(sun.shadow.camera, {
  left: -90, right: 90, top: 80, bottom: -80, near: 1, far: 240,
});
scene.add(ambient, sun);

// Materials and shared geometry
const paint = (color, flatShading = false) =>
  new T.MeshStandardMaterial({ color, flatShading, roughness: 0.75 });
const red = paint(0xff2440),
  navy = paint(0x172544),
  blue = paint(0x0e5580),
  yellow = paint(0xffb51a),
  white = paint(0xfff3df),
  skin = paint(0xf2b184),
  sand = paint(0xffcb8c),
  bark = paint(0x70492f),
  cloud = paint(0xfff4e2),
  hill = paint(0x3f9a72, true),
  greens = [paint(0x0f7259, true), paint(0x1d8b60, true), paint(0x35a65c, true)],
  glow = new T.MeshBasicMaterial({ color: 0xfff09a });
const box = new T.BoxGeometry(1, 1, 1),
  tube = new T.CylinderGeometry(1, 1, 1, 12),
  cone = new T.ConeGeometry(1, 1, 9),
  ball = new T.SphereGeometry(1, 12, 9),
  rock = new T.IcosahedronGeometry(1, 2);

// Creates a mesh inside a parent, or queues a copy to be drawn by instancing.
const batches = new Map();
const none = new T.Quaternion();
function part(geometry, material, position, scale, parent, q = none) {
  if (parent) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.scale.copy(scale);
    mesh.quaternion.copy(q);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const key = geometry.uuid + material.uuid;
  if (!batches.has(key)) batches.set(key, { geometry, material, list: [] });
  batches.get(key).list.push(new T.Matrix4().compose(position, q, scale));
}

// Fits a cylinder between two points.
function pole(a, b, radius, material, parent) {
  const d = b.clone().sub(a);
  part(
    tube,
    material,
    a.clone().add(b).multiplyScalar(0.5),
    V(radius, d.length(), radius),
    parent,
    new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
  );
}

// A repeatable random sequence keeps the park the same on every visit.
let seed = 468;
function random(min = 0, max = 1) {
  seed = (seed * 16807) % 2147483647;
  return min + (seed / 2147483647) * (max - min);
}

// Ground with a grass texture drawn on a 2D canvas
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 256;
const pen = canvas.getContext("2d");
pen.fillStyle = "#79c257";
pen.fillRect(0, 0, 256, 256);
for (let i = 0; i < 2600; i++) {
  pen.fillStyle = ["#6fb850", "#83cc5f", "#68ae4b"][i % 3];
  pen.fillRect(random(0, 256), random(0, 256), 2, random(3, 8));
}
const grass = new T.CanvasTexture(canvas);
grass.wrapS = grass.wrapT = T.RepeatWrapping;
grass.repeat.set(45, 45);
grass.colorSpace = T.SRGBColorSpace;
grass.anisotropy = 8;
const ground = new T.Mesh(
  new T.CircleGeometry(300, 64),
  new T.MeshStandardMaterial({ map: grass, roughness: 1 }),
);
ground.rotation.x = -pi / 2;
ground.receiveShadow = true;
scene.add(ground);

// Paths: [centre x, centre z, width, depth]
const paths = [
  [0, 30, 170, 6],
  [0, -8, 130, 6],
  [-36, 12, 6, 90],
  [34, 22, 7, 110],
  [-1, 11, 6, 38],
];
paths.forEach(([x, z, w, d], i) =>
  part(box, sand, V(x, 0.03 + i * 0.008, z), V(w, 0.05, d)),
);

// Rails, cross ties and supports
const near = [];
for (const offset of [-0.88, 0.88]) {
  const rail = [];
  for (let i = 0; i < 700; i++) {
    const { p, side } = frame(i / 700);
    rail.push(p.addScaledVector(side, offset));
  }
  const mesh = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(rail, true), 1400, 0.17, 8, true),
    red,
  );
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
for (let i = 0; i < 360; i++) {
  const { p, up, q } = frame(i / 360);
  near.push(p);
  part(box, red, p.clone().addScaledVector(up, -0.12), V(0.3, 0.2, 2), null, q);
}
for (let i = 0; i < 72; i++) {
  const { p, inside } = frame(i / 72);
  if (inside) continue;
  pole(V(p.x, 0, p.z), V(p.x, p.y - 0.2, p.z), 0.24, blue);
  part(tube, navy, V(p.x, 0.3, p.z), V(0.7, 0.6, 0.7));
}

// Striped tents
const stripes = new T.ConeGeometry(1, 1, 16, 1).toNonIndexed();
const shades = [];
for (let i = 0; i < stripes.attributes.position.count; i++) {
  const c = new T.Color(Math.floor(i / 3) % 2 ? 0xfff3df : 0xff2440);
  shades.push(c.r, c.g, c.b);
}
stripes.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
stripes.computeVertexNormals();
const canopy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
const tents = [[-23, -1], [-12, -1], [11, -1], [22, 0]];
for (const [x, z] of tents) {
  part(tube, white, V(x, 1.7, z), V(3.6, 3.4, 3.6));
  part(stripes, canopy, V(x, 5.6, z), V(4.7, 4.6, 4.7));
  part(ball, yellow, V(x, 8, z), V(0.3, 0.3, 0.3));
}

// Ferris wheel
const ferris = new T.Group();
ferris.position.set(42, 19, -50);
scene.add(ferris);
for (const z of [-1.2, 1.2]) {
  const ring = new T.Mesh(new T.TorusGeometry(16, 0.28, 8, 64), yellow);
  ring.position.z = z;
  ring.castShadow = true;
  ferris.add(ring);
}
for (let i = 0; i < 24; i++) {
  const a = (i / 24) * 2 * pi,
    x = 16 * Math.cos(a),
    y = 16 * Math.sin(a);
  pole(V(0, 0, 0), V(x, y, 0), 0.06, white, ferris);
  part(ball, glow, V(x, y, 1.5), V(0.4, 0.4, 0.4), ferris);
  if (i % 2 === 0)
    part(box, [red, yellow, blue][(i / 2) % 3], V(x * 1.06, y * 1.06, 0), V(3, 2.1, 2.6), ferris);
}
part(ball, navy, V(0, 0, 0), V(1, 1, 2.6), ferris);
for (const z of [-2.6, 2.6])
  for (const x of [-8, 8]) pole(V(42, 19, -50 + z), V(42 + x, 0, -50 + z), 0.45, navy);

// Lamps along the paths
const onPath = (x, z, gap) =>
  paths.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 + gap && Math.abs(z - b) < d / 2 + gap);
const nearTrack = (x, z, gap) => near.some((p) => Math.hypot(p.x - x, p.z - z) < gap);
for (const [x, z, w, d] of paths) {
  const across = w > d;
  for (let s = -Math.max(w, d) / 2 + 6; s < Math.max(w, d) / 2; s += 14) {
    const a = across ? x + s : x + w / 2 + 0.8,
      b = across ? z + d / 2 + 0.8 : z + s;
    if (nearTrack(a, b, 2.5) || onPath(a, b, 0.3)) continue;
    pole(V(a, 0, b), V(a, 3.6, b), 0.09, navy);
    part(ball, glow, V(a, 3.9, b), V(0.45, 0.45, 0.45));
  }
}

// Trees, hills and clouds
for (let count = 0, tries = 0; count < 330 && tries < 5000; tries++) {
  const a = random(0, 2 * pi),
    r = 145 * Math.sqrt(random(0.02, 1)),
    x = r * Math.cos(a),
    z = r * Math.sin(a),
    s = random(0.7, 1.5);
  const blocked =
    onPath(x, z, 3) ||
    nearTrack(x, z, 5) ||
    (Math.abs(x) < 50 && z > -30 && z < 20) ||
    Math.hypot(x - 42, z + 50) < 17 ||
    (Math.abs(x) < 26 && z > 62);
  if (blocked) continue;
  part(tube, bark, V(x, 0.7 * s, z), V(0.35 * s, 1.4 * s, 0.35 * s));
  part(cone, greens[count % 3], V(x, 4.2 * s, z), V(2.4 * s, 6.4 * s, 2.4 * s));
  count++;
}
for (let i = 0; i < 20; i++) {
  const a = (i / 20) * 2 * pi + random(-0.1, 0.1),
    r = random(185, 215);
  part(rock, hill, V(r * Math.cos(a), -6, r * Math.sin(a)), V(random(34, 50), random(34, 58), random(34, 50)));
}
for (let i = 0; i < 22; i++) {
  const a = random(0, 2 * pi),
    r = random(100, 190),
    y = random(38, 62);
  for (let j = 0; j < 5; j++)
    part(
      ball,
      cloud,
      V(r * Math.cos(a) + (j - 2) * 5, y + random(-1, 1.5), r * Math.sin(a) + random(-2, 2)),
      V(random(4.5, 6.5), random(2.6, 4), random(3.5, 5)),
    );
}

// Draws every queued batch with one InstancedMesh.
for (const { geometry, material, list } of batches.values()) {
  const mesh = new T.InstancedMesh(geometry, material, list.length);
  list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  const sky = material === cloud || material === hill || material === glow;
  mesh.castShadow = !sky && material !== sand;
  mesh.receiveShadow = !sky;
  scene.add(mesh);
}

// Five cars, each a group of body, seats, passengers and wheels.
// Local axes: x forward, y up, z to the side.
const cars = [];
const wheels = [];
for (let i = 0; i < 5; i++) {
  const car = new T.Group();
  const body = i ? yellow : red;
  part(box, navy, V(0, 0.42, 0), V(2.8, 0.2, 1.5), car);
  part(box, body, V(0, 0.75, 0), V(3, 0.55, 1.9), car);
  part(box, body, V(1.35, 1.1, 0), V(0.35, 0.4, 1.9), car);
  if (!i) part(ball, red, V(1.5, 0.75, 0), V(0.75, 0.42, 0.93), car);
  for (const z of [-0.47, 0.47]) {
    part(box, navy, V(-0.75, 1.55, z), V(0.28, 1.3, 0.84), car);
    part(box, navy, V(-0.25, 1.08, z), V(0.9, 0.2, 0.84), car);
    part(box, blue, V(-0.3, 1.5, z), V(0.45, 0.75, 0.6), car);
    part(ball, skin, V(-0.3, 2.15, z), V(0.29, 0.33, 0.29), car);
    part(ball, navy, V(-0.33, 2.32, z), V(0.33, 0.22, 0.33), car);
  }
  for (const x of [-1, 1])
    for (const z of [-0.88, 0.88]) {
      const wheel = part(tube, navy, V(x, 0.4, z), V(0.24, 0.2, 0.24), car);
      wheel.rotation.x = pi / 2;
      part(box, white, V(0, 0, 0), V(1.5, 1.04, 0.3), wheel);
      wheels.push(wheel);
    }
  scene.add(car);
  cars.push(car);
}

// Ride state and interface
let running = false,
  distance = 0,
  velocity = 0,
  view = "overview",
  night = false;
const clock = new T.Clock();

function setStatus(text) {
  $("status").textContent = text;
}

// Restores the park view.
function overview() {
  camera.up.set(0, 1, 0);
  camera.position.set(0, 46, 98);
  controls.target.set(0, 9, -6);
  controls.update();
}

function setView(next) {
  view = next;
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === view));
  controls.enabled = view === "overview";
  camera.fov = view === "first" ? 70 : view === "follow" ? 55 : 45;
  camera.updateProjectionMatrix();
  if (view === "overview") overview();
}

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.setSize(innerWidth, innerHeight, false);
}

function lighting() {
  const sky = night ? 0x101c4a : 0x78ccff;
  scene.background.set(sky);
  scene.fog.color.set(sky);
  ambient.intensity = night ? 0.7 : 1.4;
  sun.color.set(night ? 0x7f9dff : 0xfff4e0);
  sun.intensity = night ? 0.8 : 3;
  $("light").textContent = night ? "☾ Night ↔" : "☀ Day ↔";
  $("light").setAttribute("aria-pressed", night);
}

$("start").onclick = () => {
  running = true;
  setStatus("Running");
};
$("pause").onclick = () => {
  if (!running) return;
  running = false;
  setStatus("Paused");
};
$("reset").onclick = () => {
  running = false;
  distance = velocity = 0;
  setStatus("Ready");
};
$("speed").oninput = () => {
  $("multiplier").textContent = Number($("speed").value).toFixed(2) + "×";
};
$("light").onclick = () => {
  night = !night;
  lighting();
};
document
  .querySelectorAll("[data-view]")
  .forEach((b) => (b.onclick = () => setView(b.dataset.view)));
addEventListener("resize", resize);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.06, clock.getDelta());
  if (running) {
    const height = frame(distance / length).p.y;
    const target =
      Math.sqrt(100 + 19.62 * Math.max(0, 33 - height)) * $("speed").value;
    velocity += (target - velocity) * (1 - Math.exp(-5 * dt));
    distance += velocity * dt;
  }
  cars.forEach((car, i) => {
    const { p, q } = frame((distance - i * 3.45) / length);
    car.position.copy(p);
    car.quaternion.copy(q);
  });
  wheels.forEach((w) => (w.rotation.y = -distance / 0.24));
  $("kmh").textContent = running ? Math.round(velocity * 3.6) : 0;

  if (view === "overview") controls.update();
  else if (view === "follow") {
    const back = frame((distance - 21) / length),
      rear = frame((distance - 10) / length);
    camera.position.copy(back.p).addScaledVector(back.up, 6);
    camera.up.copy(back.up);
    camera.lookAt(rear.p.addScaledVector(rear.up, 1));
  } else {
    const { p, f, up } = frame(distance / length);
    camera.position.copy(p).addScaledVector(up, 2.2).addScaledVector(f, 0.5);
    camera.up.copy(up);
    camera.lookAt(camera.position.clone().add(f));
  }
  renderer.render(scene, camera);
}

resize();
lighting();
setView("overview");
animate();
