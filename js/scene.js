// Floating refractive water drop that follows the scroll.
// Vertex displacement (simplex noise + teardrop stretch) is injected into
// MeshPhysicalMaterial so we keep PBR transmission, IOR and dispersion.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const IS_MOBILE = matchMedia("(max-width: 820px)").matches;
const REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MAX_DPR = IS_MOBILE ? 1.5 : 2;
const DROP_DETAIL = IS_MOBILE ? 40 : 72;
const CAMERA_Z = 8;
const HUD_INTERVAL = 0.5;

// Viewport-relative anchors per section: x/y as fraction of visible size, s = scale.
const KEYFRAMES = {
  hero:       { x: 0.24, y: 0.02, s: 1.0 },
  stats:      { x: 0.30, y: 0.10, s: 0.7 },
  craft:      { x: 0.37, y: 0.12, s: 0.55 },
  work:       { x: 0.45, y: 0.3, s: 0.4 },
  studio:     { x: -0.39, y: 0.05, s: 0.6 },
  experience: { x: 0.31, y: 0.0, s: 0.65 },
  archive:    { x: -0.32, y: 0.06, s: 0.6 },
  tools:      { x: 0.0, y: 0.26, s: 0.45 },
  contact:    { x: 0.27, y: 0.0, s: 1.1 },
};

const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const DROP_GLSL = /* glsl */ `
uniform float uTime; uniform float uAmp; uniform float uStretch; uniform vec2 uLean;
${NOISE_GLSL}
vec3 dropShape(vec3 p){
  vec3 n = normalize(p);
  float d = snoise(n * 1.1 + vec3(0.0, uTime * 0.3, 0.0)) * 0.6
          + snoise(n * 2.2 - vec3(uTime * 0.18)) * 0.12;
  vec3 q = p + n * d * uAmp;
  q.y *= 1.0 + uStretch;
  float top = smoothstep(-0.2, 1.1, q.y);
  q.xz *= 1.0 - uStretch * top * 0.6;
  q.xz += uLean * top * 0.3;
  return q;
}`;

function injectDropShape(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${DROP_GLSL}`)
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
        vec3 nTan = normalize(cross(normal, abs(normal.y) < 0.99 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0)));
        vec3 nBit = normalize(cross(normal, nTan));
        vec3 dp0 = dropShape(position);
        vec3 dpT = dropShape(position + nTan * 0.01);
        vec3 dpB = dropShape(position + nBit * 0.01);
        vec3 objectNormal = normalize(cross(dpT - dp0, dpB - dp0));
        #ifdef USE_TANGENT
          vec3 objectTangent = nTan;
        #endif`
      )
      .replace("#include <begin_vertex>", "vec3 transformed = dropShape(position);");
  };
}

function createBackdrop(uniforms) {
  // Opaque plane behind everything so the transmission pass has something to refract.
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime; uniform float uScroll;
      float gridLine(vec2 p, float scale){ vec2 g = abs(fract(p * scale - 0.5) - 0.5) / fwidth(p * scale); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main(){
        vec2 p = vUv * vec2(1.6, 1.0) + vec2(0.0, uScroll * 0.25);
        vec3 col = vec3(0.027, 0.035, 0.051);
        float glow = smoothstep(0.9, 0.0, distance(vUv, vec2(0.72, 0.62)));
        col += vec3(0.05, 0.16, 0.22) * glow;
        col += vec3(0.08, 0.06, 0.02) * smoothstep(0.7, 0.0, distance(vUv, vec2(0.2, 0.2)));
        col += vec3(0.12, 0.42, 0.52) * gridLine(p, 9.0) * 0.18;
        col += vec3(0.20, 0.70, 0.85) * gridLine(p, 1.8) * 0.22;
        float band = smoothstep(0.02, 0.0, abs(fract(vUv.y * 1.3 - uTime * 0.04 + uScroll * 0.6) - 0.5));
        col += vec3(1.0, 0.7, 0.28) * band * 0.25;
        gl_FragColor = vec4(col, 1.0); // already authored in display (sRGB) space
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), material);
  mesh.position.z = -7;
  return mesh;
}

function createGizmo() {
  // Transform-gizmo rings: a nod to the DCC/engine viewport.
  const group = new THREE.Group();
  const curve = new THREE.EllipseCurve(0, 0, 1.4, 1.4, 0, Math.PI * 2);
  const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(128));
  const axes = [
    { color: 0x5a2230, rot: [0, Math.PI / 2, 0] },
    { color: 0x1f5434, rot: [Math.PI / 2, 0, 0] },
    { color: 0x1e3f62, rot: [0, 0, 0] },
  ];
  for (const a of axes) {
    const line = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: a.color }));
    line.rotation.set(...a.rot);
    group.add(line);
  }
  return group;
}

function createBubbles(count) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 22;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0x9feeff, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false });
  return new THREE.Points(geo, mat);
}

function createDropMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xeafcff,
    transmission: 1,
    thickness: 1.4,
    roughness: 0.03,
    ior: 1.333,
    dispersion: 0.35,
    attenuationColor: new THREE.Color(0x57e3ff),
    attenuationDistance: 3.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    iridescence: 0.25,
    envMapIntensity: 1.25,
    specularIntensity: 1,
  });
}

function buildAnchors() {
  return [...document.querySelectorAll("[data-drop]")]
    .map((el) => ({ el, key: el.dataset.drop }))
    .filter((a) => KEYFRAMES[a.key]);
}

function sampleKeyframe(anchors, scrollY, vh) {
  const probe = scrollY + vh * 0.5;
  let i = 0;
  while (i < anchors.length - 1 && anchors[i + 1].el.offsetTop <= probe) i++;
  const a = anchors[i];
  const b = anchors[Math.min(i + 1, anchors.length - 1)];
  const start = a.el.offsetTop;
  const end = Math.max(b.el.offsetTop, start + 1);
  const t = a === b ? 0 : THREE.MathUtils.smoothstep(probe, start + (end - start) * 0.35, end);
  const ka = KEYFRAMES[a.key];
  const kb = KEYFRAMES[b.key];
  return {
    x: THREE.MathUtils.lerp(ka.x, kb.x, t),
    y: THREE.MathUtils.lerp(ka.y, kb.y, t),
    s: THREE.MathUtils.lerp(ka.s, kb.s, t),
  };
}

function init() {
  const canvas = document.getElementById("gl");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_DPR));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = CAMERA_Z;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  const rim = new THREE.PointLight(0x57e3ff, 30, 20);
  rim.position.set(-4, -2, 2);
  scene.add(key, rim);

  const shared = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uAmp: { value: 0.18 },
    uStretch: { value: 0 },
    uLean: { value: new THREE.Vector2() },
  };

  scene.add(createBackdrop(shared));
  const bubbles = createBubbles(IS_MOBILE ? 180 : 420);
  scene.add(bubbles);

  const rig = new THREE.Group();
  scene.add(rig);

  const dropGeo = new THREE.IcosahedronGeometry(1, DROP_DETAIL);
  const dropMat = createDropMaterial();
  injectDropShape(dropMat, shared);
  const drop = new THREE.Mesh(dropGeo, dropMat);
  rig.add(drop);

  const wireMat = new THREE.MeshBasicMaterial({ color: 0x57e3ff, wireframe: true, transparent: true, opacity: 0.35 });
  injectDropShape(wireMat, shared);
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.002, Math.round(DROP_DETAIL / 4)), wireMat);
  wire.visible = false;
  rig.add(wire);

  const gizmo = createGizmo();
  rig.add(gizmo);

  const satMat = createDropMaterial();
  satMat.thickness = 0.4;
  const satellites = Array.from({ length: IS_MOBILE ? 3 : 5 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 12), satMat);
    m.userData = { r: 1.9 + i * 0.35, speed: 0.25 + i * 0.07, phase: i * 1.7, size: 0.07 + (i % 3) * 0.045 };
    m.scale.setScalar(m.userData.size);
    rig.add(m);
    return m;
  });

  // ---- State ----
  let anchors = buildAnchors();
  const pointer = new THREE.Vector2();
  const target = { x: 0, y: 0, s: 1 };
  const current = { x: 0, y: 0, s: 1, vel: 0 };
  let lastScroll = window.scrollY;
  let wireOn = false;

  const visibleSize = () => {
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * CAMERA_Z;
    return { w: h * camera.aspect, h };
  };

  const setWire = (on) => {
    wireOn = on;
    wire.visible = on;
    gizmo.visible = !on;
    dropMat.opacity = 1;
    drop.visible = true;
    dropMat.transmission = on ? 0.6 : 1;
    const btn = document.getElementById("hud-wire");
    if (btn) btn.setAttribute("aria-pressed", String(on));
  };
  document.getElementById("hud-wire")?.addEventListener("click", () => setWire(!wireOn));
  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "w" && !e.ctrlKey && !e.metaKey && !/input|textarea/i.test(e.target.tagName)) setWire(!wireOn);
  });

  window.addEventListener("pointermove", (e) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  }, { passive: true });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    anchors = buildAnchors();
  });
  window.addEventListener("load", () => { anchors = buildAnchors(); });

  // ---- HUD ----
  const hud = { fps: document.getElementById("hud-fps"), tris: document.getElementById("hud-tris"), calls: document.getElementById("hud-calls") };
  let hudTimer = 0;
  let frames = 0;

  const clock = new THREE.Clock();
  const motion = REDUCED_MOTION ? 0.25 : 1;

  function frame() {
    if (document.hidden) { requestAnimationFrame(frame); clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Scroll velocity drives wobble + teardrop stretch.
    const sy = window.scrollY;
    const rawVel = (sy - lastScroll) / Math.max(dt, 1e-3);
    lastScroll = sy;
    current.vel = THREE.MathUtils.damp(current.vel, rawVel, 6, dt);
    const speed = Math.min(Math.abs(current.vel) / 2500, 1);

    const k = sampleKeyframe(anchors, sy, window.innerHeight);
    const narrow = camera.aspect < 0.85;
    // Phones: park the drop low in a corner so it never sits on body text.
    target.x = narrow ? Math.sign(k.x || 1) * 0.3 : k.x;
    target.y = narrow ? -0.33 : k.y;
    target.s = narrow ? k.s * 0.55 : k.s;

    const damping = 3.2;
    current.x = THREE.MathUtils.damp(current.x, target.x, damping, dt);
    current.y = THREE.MathUtils.damp(current.y, target.y, damping, dt);
    current.s = THREE.MathUtils.damp(current.s, target.s, damping, dt);

    const vis = visibleSize();
    const bob = Math.sin(t * 0.9) * 0.08 * motion;
    rig.position.set(current.x * vis.w + pointer.x * 0.15, current.y * vis.h + bob + pointer.y * 0.1, 0);
    rig.scale.setScalar(current.s);

    shared.uTime.value = t * motion;
    shared.uScroll.value = sy / Math.max(document.body.scrollHeight - window.innerHeight, 1);
    shared.uAmp.value = THREE.MathUtils.damp(shared.uAmp.value, (0.11 + speed * 0.2) * (REDUCED_MOTION ? 0.5 : 1), 4, dt);
    shared.uStretch.value = THREE.MathUtils.damp(shared.uStretch.value, speed * 0.45 * motion, 5, dt);
    shared.uLean.value.lerp(new THREE.Vector2(pointer.x * 0.6, 0), 0.05);

    drop.rotation.y += dt * 0.15 * motion + current.vel * 0.00002;
    wire.rotation.copy(drop.rotation);
    gizmo.rotation.set(t * 0.1 * motion, t * 0.15 * motion, 0);

    for (const m of satellites) {
      const u = m.userData;
      const a = t * u.speed * motion + u.phase;
      m.position.set(Math.cos(a) * u.r, Math.sin(a * 1.3) * 0.6 + Math.sin(t + u.phase) * 0.1, Math.sin(a) * u.r * 0.5);
    }

    bubbles.position.y = ((t * 0.08 * motion) % 2) - shared.uScroll.value * 3;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.25, 2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.y * 0.15, 2, dt);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);

    frames++;
    hudTimer += dt;
    if (hudTimer >= HUD_INTERVAL && hud.fps) {
      hud.fps.textContent = Math.round(frames / hudTimer);
      hud.tris.textContent = (renderer.info.render.triangles / 1000).toFixed(1) + "k";
      hud.calls.textContent = renderer.info.render.calls;
      frames = 0;
      hudTimer = 0;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

try {
  init();
} catch (err) {
  console.error("WebGL scene failed to start:", err);
  document.documentElement.classList.add("no-webgl");
  document.querySelector(".hud")?.remove();
}
