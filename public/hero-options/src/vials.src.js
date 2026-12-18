// Two real 3D vials (BPC-157 + GHK-Cu) for the hero preview.
// Built from the vial photo's proportions (body radius = 1 unit); the label is drawn as artwork that wraps the
// whole glass, so the sides and back exist when it turns. Drag to spin. Pauses off screen; still under reduced motion.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const PRODUCTS = [
  { name: "BPC-157", mg: "10 MG", lot: "BPC0005", ink: "#005645", pill: "#20E2D5", pillInk: "#0B3F3A", powder: "#ECEDEC", powderRough: 0.95 },
  { name: "GHK-Cu", mg: "50 MG", lot: "GHK0008", ink: "#093E3A", pill: "#11E0D1", pillInk: "#004F4F", powder: "#0A1FC4", powderRough: 0.85 },
];
const FONT = "ZXJakarta";

// ---------- label artwork (wraps 360°; u = 0.5 faces the camera) ----------
function seeded(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function drawLabel(p, idx) {
  const W = 2400, H = 857;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const STRIPE = [1450, 1745];

  // paper: white, turning mint toward the stripe and the bottom, as on the printed label
  g.fillStyle = "#F5F6F6"; g.fillRect(0, 0, W, H);
  let gr = g.createLinearGradient(0.30 * W, 0, 0.60 * W, H);
  gr.addColorStop(0, "rgba(175,248,235,0)"); gr.addColorStop(0.55, "rgba(190,246,236,.35)"); gr.addColorStop(1, "rgba(160,246,231,.95)");
  g.fillStyle = gr; g.fillRect(0.25 * W, 0, STRIPE[0] - 0.25 * W, H);
  gr = g.createLinearGradient(STRIPE[1], 0, 0.95 * W, 0);
  gr.addColorStop(0, "rgba(175,248,235,.75)"); gr.addColorStop(1, "rgba(175,248,235,0)");
  g.fillStyle = gr; g.fillRect(STRIPE[1], 0, W - STRIPE[1], H);

  // speckles: dots and short dashes in teal and aqua
  const r = seeded(7 + idx * 13);
  for (let i = 0; i < 1100; i++) {
    const x = r() * W, y = r() * H;
    if (x > STRIPE[0] - 6 && x < STRIPE[1] + 6) continue;
    g.fillStyle = r() < 0.7 ? `rgba(14,127,122,${0.25 + r() * 0.35})` : `rgba(32,226,213,${0.4 + r() * 0.4})`;
    if (r() < 0.82) { g.beginPath(); g.arc(x, y, 1.6 + r() * 2.6, 0, Math.PI * 2); g.fill(); }
    else { g.save(); g.translate(x, y); g.rotate(r() * Math.PI); g.fillRect(-6, -1.4, 12, 2.8); g.restore(); }
  }

  // product name: fit to the photo's width (u .317 to .578)
  const nameX = 760, nameW = 630;
  let size = 158;
  g.font = `800 ${size}px ${FONT}, system-ui, sans-serif`;
  const w0 = g.measureText(p.name).width; size = Math.min(170, size * nameW / w0);
  g.font = `800 ${size}px ${FONT}, system-ui, sans-serif`;
  g.fillStyle = p.ink; g.textBaseline = "alphabetic"; g.fillText(p.name, nameX, 384);

  // strength pill
  g.fillStyle = p.pill; g.beginPath(); g.roundRect(752, 420, 350, 110, 55); g.fill();
  g.fillStyle = p.pillInk; g.font = `700 64px ${FONT}, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(p.mg, 752 + 175, 478); g.textAlign = "left"; g.textBaseline = "alphabetic";

  // research use only
  g.fillStyle = "#0B3F3A"; g.font = `700 38px ${FONT}, system-ui, sans-serif`;
  g.letterSpacing = "3px"; g.fillText("RESEARCH USE ONLY", 756, 792); g.letterSpacing = "0px";

  // teal band with the wordmark, reading bottom to top
  g.fillStyle = "#006A5E"; g.fillRect(STRIPE[0], 0, STRIPE[1] - STRIPE[0], H);
  g.save();
  const base = (STRIPE[0] + STRIPE[1]) / 2 + 58;
  g.translate(base, H - 52); g.rotate(-Math.PI / 2);
  g.fillStyle = "#FFFFFF";
  let zs = 172; g.font = `800 ${zs}px ${FONT}, system-ui, sans-serif`;
  const zw = g.measureText("Zythex").width; zs = zs * 560 / zw; g.font = `800 ${zs}px ${FONT}, system-ui, sans-serif`;
  g.fillText("Zythex", 0, 0);
  const after = g.measureText("Zythex").width + 22;
  g.font = `700 50px ${FONT}, system-ui, sans-serif`; g.letterSpacing = "10px"; g.fillText("LABS", after, -4); g.letterSpacing = "0px";
  g.restore();

  // back panel: lot and handling copy
  g.fillStyle = "#0B3F3A";
  const bx = 150;
  g.font = `800 64px ${FONT}, system-ui, sans-serif`; g.fillText(p.name, bx, 230);
  g.font = `600 38px ${FONT}, system-ui, sans-serif`; g.fillStyle = "rgba(11,63,58,.8)";
  [`Lot ${p.lot}`, `${p.mg.toLowerCase()} · lyophilised powder`, "For laboratory research use only.", "Not for human or veterinary use.", "zythexlabs.com"]
    .forEach((t, i) => g.fillText(t, bx, 320 + i * 62));
  g.fillStyle = "rgba(11,63,58,.25)"; g.fillRect(bx, 270, 470, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(11,42,44,.55)"); gr.addColorStop(0.45, "rgba(11,42,44,.22)"); gr.addColorStop(1, "rgba(11,42,44,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- vial model ----------
const GLASS_V = `varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const GLASS_F = `uniform float uK; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  float rim = pow(1.0 - abs(dot(n, normalize(vV))), 2.2);
  float s1 = smoothstep(-0.70, -0.60, n.x) * (1.0 - smoothstep(-0.52, -0.42, n.x));
  float s2 = smoothstep(0.66, 0.74, n.x) * (1.0 - smoothstep(0.80, 0.86, n.x));
  float a = (0.035 + rim * 0.5 + s1 * 0.6 + s2 * 0.3) * uK;
  vec3 c = mix(vec3(0.80, 0.93, 0.91), vec3(1.0), clamp(rim + s1 + s2, 0.0, 1.0));
  gl_FragColor = vec4(c, clamp(a, 0.0, 0.85));
}`;
function glassMaterial(side, k) {
  return new THREE.ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS_F, uniforms: { uK: { value: k } }, transparent: true, depthWrite: false, side });
}
let powderTex;
function powderTexture() {
  if (powderTex) return powderTex;
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d"); g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, 512, 256);
  const r = seeded(99);
  for (let i = 0; i < 9000; i++) { const v = 200 + Math.floor(r() * 55); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 512, r() * 256, 1 + r() * 3, 1 + r() * 2); }
  powderTex = new THREE.CanvasTexture(c); powderTex.wrapS = powderTex.wrapT = THREE.RepeatWrapping; powderTex.colorSpace = THREE.SRGBColorSpace;
  return powderTex;
}

function lathe(pts, seg = 96) { return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); }

function buildVial(p, idx, maxAniso) {
  const vial = new THREE.Group();

  const profile = [[0, 0.02], [0.9, 0], [0.985, 0.05], [1, 0.14], [1, 3.02], [0.975, 3.15], [0.86, 3.29], [0.73, 3.39], [0.705, 3.47], [0.705, 3.72]];
  const back = new THREE.Mesh(lathe(profile), glassMaterial(THREE.BackSide, 0.5));
  back.renderOrder = 1; vial.add(back);
  const glass = glassMaterial(THREE.FrontSide, 1);
  const body = new THREE.Mesh(lathe(profile), glass);
  body.renderOrder = 3;
  vial.add(body);
  // thick glass base and a bright rim at the shoulder catch the light like real glass
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.98, 0.16, 96), new THREE.MeshPhysicalMaterial({ color: "#DDEFEC", transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false }));
  base.position.y = 0.09; base.renderOrder = 2; vial.add(base);

  // powder cake
  const powder = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.6, 96), new THREE.MeshStandardMaterial({ color: p.powder, roughness: p.powderRough, map: powderTexture(), bumpMap: powderTexture(), bumpScale: 0.6 }));
  powder.position.y = 0.47; vial.add(powder);

  // label wrapped all the way round
  const map = drawLabel(p, idx); map.anisotropy = maxAniso;
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(1.012, 1.012, 2.27, 160, 1, true, Math.PI, Math.PI * 2),
    new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.25 })
  );
  label.position.y = 0.73 + 1.135; vial.add(label);

  // rubber stopper seen through the neck
  const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 64), new THREE.MeshStandardMaterial({ color: "#2E3335", roughness: 0.55 }));
  stopper.position.y = 3.46; vial.add(stopper);

  // aluminium crimp
  const metal = new THREE.MeshStandardMaterial({ color: "#C9CDCD", metalness: 1, roughness: 0.28, envMapIntensity: 1.2 });
  const crimp = new THREE.Mesh(lathe([[0.66, 3.66], [0.86, 3.66], [0.885, 3.7], [0.885, 4.14], [0.87, 4.18], [0.5, 4.18]]), metal);
  vial.add(crimp);

  // teal flip-off cap, rounded top edge
  const cap = new THREE.Mesh(
    lathe([[0, 4.14], [0.915, 4.14], [0.93, 4.18], [0.93, 4.5], [0.915, 4.56], [0.87, 4.59], [0.4, 4.6], [0, 4.6]]),
    new THREE.MeshPhysicalMaterial({ color: "#007C76", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 })
  );
  vial.add(cap);

  vial.position.y = -2.3; // centre the 4.71-unit vial on its pivot
  const pivot = new THREE.Group(); pivot.add(vial);
  return pivot;
}

// ---------- mount ----------
export async function mount(host, { fontUrl } = {}) {
  try {
    const f = new FontFace(FONT, `url(${fontUrl})`, { weight: "200 800" });
    document.fonts.add(await f.load());
  } catch { /* system font fallback */ }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { host.classList.add("no-gl"); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab;opacity:0;transition:opacity .6s ease";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  const key = new THREE.DirectionalLight("#ffffff", 1.6); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight("#CFF5EE", 1.2); rim.position.set(4, 3, -4); scene.add(rim);
  scene.add(new THREE.AmbientLight("#ffffff", 0.35));

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const shadowTex = shadowTexture();
  const slots = [
    { x: -1.05, z: 0.55, s: 1, phase: 0.3, speed: 0.32, bob: 0 },
    { x: 1.15, z: -0.6, s: 0.92, phase: -0.15, speed: 0.27, bob: 2.1 },
  ];
  const vials = PRODUCTS.map((p, i) => {
    const v = buildVial(p, i, aniso), sl = slots[i];
    v.position.set(sl.x, 0, sl.z); v.scale.setScalar(sl.s); v.rotation.y = sl.phase;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(sl.x, -2.38 * sl.s, sl.z); scene.add(sh);
    scene.add(v);
    return { v, sh, sl, spin: 0 };
  });

  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep both vials in frame: width ~4.6 units, height ~6 units
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const dH = 3.75 / Math.tan(fov / 2), dW = 2.75 / (Math.tan(fov / 2) * camera.aspect);
    camera.position.set(0, 0.55, Math.max(dH, dW));
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
  };
  fit();
  new ResizeObserver(fit).observe(host);

  // drag to spin (horizontal); vertical swipes still scroll the page
  let drag = null;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, t: performance.now() }; el.style.cursor = "grabbing"; });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX;
    vials.forEach((o) => { o.v.rotation.y += dx * 0.012; o.spin = dx * 0.6; });
  });
  addEventListener("pointerup", () => { drag = null; el.style.cursor = "grab"; });
  addEventListener("pointercancel", () => { drag = null; });

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true, raf = 0, last = performance.now(), t = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const still = reduce.matches;
    if (!still) t += dt;
    vials.forEach((o) => {
      if (!still && !drag) o.v.rotation.y += dt * o.sl.speed + o.spin * dt;
      o.spin *= 0.92;
      const b = still ? 0 : Math.sin(t * 0.95 + o.sl.bob);
      o.v.position.y = b * 0.09;
      o.sh.material.opacity = 0.85 - b * 0.12; o.sh.scale.setScalar(1 - b * 0.05);
    });
    renderer.render(scene, camera);
    raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  const kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
  document.addEventListener("visibilitychange", kick);
  renderer.render(scene, camera);
  requestAnimationFrame(() => (el.style.opacity = "1"));
  kick();
}
