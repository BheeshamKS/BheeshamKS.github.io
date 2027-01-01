import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { LOGOS, type LogoMark } from "./logos";
import { PALETTE, TOOLS } from "./tiles";

export interface ToolTilesSceneOptions {
  /** No motion at all: one still frame, re-drawn on resize. */
  reducedMotion: boolean;
  /** First frame is on the canvas (and the HTML labels are placed). */
  onReady?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export interface ToolTilesScene {
  /** True while the strip is on screen and the tab is visible. */
  setActive(active: boolean): void;
  /** Scroll progress through the strip, 0..1: small extra yaw on each tile. */
  setScroll(progress: number): void;
  dispose(): void;
}

const FOV = 27;
const LOGO_SIZE = 2.15;
const HERO_SIZE = 2.5;
const FLOOR_Y = -1.5;
const FLOOR_R = 1.45;
const RING_R = 1.26;
/** Label top edge in object-local space (below the floor disc) and its height. */
const LABEL_Y = -2.0;
const LABEL_H = 0.26;
const STACK_BELOW = 720;
const SHARDS = 10;
/** Rest yaws for the still frame and the poster, one per tool. */
const REST_YAW = [-0.22, -0.42, -0.34];

// ---------------------------------------------------------------------------
// Layout: staggered 2x2 on desktop, a tall stack on phones
// ---------------------------------------------------------------------------

interface Slot {
  x: number;
  y: number;
  size: number;
}

interface Plan {
  slots: Slot[];
  offsetX: number;
  offsetY: number;
  boxW: number;
  boxH: number;
}

const plans = new Map<boolean, Plan>();

function planFor(stack: boolean): Plan {
  const cached = plans.get(stack);
  if (cached) return cached;

  const size = (hero?: boolean) => (hero ? HERO_SIZE : LOGO_SIZE);
  const n = TOOLS.length;
  let slots: Slot[];
  if (stack) {
    // One big object per row, plenty of dark air in between (the gap after
    // each object leaves room for its label and the next halo ring).
    const pitch = 4.05;
    slots = TOOLS.map((t, i) => ({ x: 0, y: ((n - 1) / 2 - i) * pitch, size: size(t.hero) }));
  } else {
    // Wide staggered row: even spacing, each object on its own height so the
    // row zig-zags a little and never reads as a single bar.
    const pitch = 5.0;
    const lift = [-0.45, 0.65, -0.35];
    slots = TOOLS.map((t, i) => ({
      x: (i - (n - 1) / 2) * pitch,
      y: lift[i % lift.length]!,
      size: size(t.hero),
    }));
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const s of slots) {
    const half = Math.max(s.size / 2, FLOOR_R);
    minX = Math.min(minX, s.x - half);
    maxX = Math.max(maxX, s.x + half);
    minY = Math.min(minY, s.y + LABEL_Y - LABEL_H - 0.1);
    // Leave room for the halo ring and a little bob above the mark.
    maxY = Math.max(maxY, s.y + Math.max(s.size / 2, RING_R + 0.3));
  }

  const plan: Plan = {
    slots,
    offsetX: stack ? 0 : -(minX + maxX) / 2,
    offsetY: -(minY + maxY) / 2,
    boxW: stack ? 3.95 : maxX - minX + 0.3,
    boxH: stack ? 12.5 : maxY - minY + 0.22,
  };
  plans.set(stack, plan);
  return plan;
}

// ---------------------------------------------------------------------------
// Geometry, environment, textures
// ---------------------------------------------------------------------------

/** Extruded, deep-bevelled 3D mark from an SVG path, centred and scaled to `size`. */
function logoGeometry(mark: LogoMark, size: number): THREE.ExtrudeGeometry {
  // Flip Y inside the SVG (y-down to y-up) so the mark is not mirrored.
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${mark.w} ${mark.h}">` +
    `<path transform="matrix(1 0 0 -1 0 ${mark.h})" d="${mark.d}"/></svg>`;
  const data = new SVGLoader().parse(svg);
  const shapes: THREE.Shape[] = [];
  for (const path of data.paths) shapes.push(...path.toShapes());

  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.085,
    bevelSize: 0.07,
    bevelSegments: 6,
    curveSegments: 12,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const span = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y) || 1;
  const s = size / span;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
  geo.scale(s, s, s);
  return geo;
}

/** Code-built photo studio: bright panels in a dark room, baked with PMREM. */
function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x040507);

  const panel = (color: number, power: number, w: number, h: number, pos: [number, number, number]) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(power),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };

  panel(0xfff0d8, 9, 9, 7, [-7, 6, 6]); // warm key softbox, upper left front
  panel(0xffffff, 11, 14, 1.1, [0, 7, -1]); // long top strip: the sweep highlight
  panel(0x4f6bff, 10, 2.4, 8, [7, 1, -3]); // cobalt strip on the right
  panel(0x8fb0ff, 2, 6, 3, [-4, -5, 4]); // cool bounce from below
  panel(0xffd7ad, 6, 1.6, 1.6, [-6, 2, -6]); // warm kicker, back left
  panel(0xffffff, 4, 1.2, 5, [5, 3, 5]); // narrow front kicker

  const rt = pmrem.fromScene(env, 0.035);
  env.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();
  return rt;
}

/** White radial glow (tinted by the material colour). */
function glowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,0.85)");
  g.addColorStop(0.3, "rgba(255,255,255,0.3)");
  g.addColorStop(0.65, "rgba(255,255,255,0.07)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export async function createToolTilesScene(host: HTMLElement, options: ToolTilesSceneOptions): Promise<ToolTilesScene> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;

  const canvas = renderer.domElement;
  canvas.className = "tt__media tt__canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 90);
  camera.position.set(0, 0, 12);

  // Reflections come from the code-built studio. Two lights add crisp edges.
  const envRT = studioEnvironment(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1;

  const key = new THREE.DirectionalLight(0xfff2e2, 3.0);
  key.position.set(-4, 6, 6);
  const rim = new THREE.DirectionalLight(PALETTE.cobalt, 2.6);
  rim.position.set(5, 2, -5);
  const fill = new THREE.DirectionalLight(0xffffff, 0.3);
  fill.position.set(0, -4, 5);
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x08090c, 0.3), key, rim, fill);

  // Shared geometry.
  const geos = {
    floor: new THREE.CircleGeometry(FLOOR_R, 64),
    trackA: new THREE.TorusGeometry(1.02, 0.011, 8, 96),
    trackB: new THREE.TorusGeometry(1.3, 0.007, 8, 96),
    haloA: new THREE.TorusGeometry(RING_R, 0.02, 14, 160),
    haloB: new THREE.TorusGeometry(RING_R + 0.16, 0.009, 10, 160),
    dot: new THREE.SphereGeometry(0.055, 20, 14),
    glow: new THREE.PlaneGeometry(1, 1),
    shard: new THREE.OctahedronGeometry(1, 0),
  };

  // Shared materials.
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2efe9,
    metalness: 1,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.bone,
    metalness: 0.22,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.3,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: PALETTE.floor,
    metalness: 0.92,
    roughness: 0.24,
    envMapIntensity: 0.9,
  });
  const trackMat = new THREE.MeshStandardMaterial({ color: PALETTE.track, metalness: 0.8, roughness: 0.3 });
  const haloBoneMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.bone,
    metalness: 1,
    roughness: 0.16,
    envMapIntensity: 1.2,
  });
  const glowTex = glowTexture();

  const world = new THREE.Group();
  scene.add(world);

  const labelEls = new Map<string, HTMLElement>();
  host.querySelectorAll<HTMLElement>("[data-tile]").forEach((el) => {
    const id = el.dataset.tile;
    if (id) labelEls.set(id, el);
  });

  interface Obj {
    root: THREE.Group;
    floor: THREE.Group;
    glow: THREE.Mesh;
    pool: THREE.Mesh;
    float: THREE.Group;
    spinner: THREE.Group;
    orbitA: THREE.Group;
    orbitB: THREE.Group;
    shards: THREE.InstancedMesh;
    slot: Slot;
    phase: number;
    delay: number;
    restYaw: number;
    p: number; // intro spring position, 0..1
    v: number; // intro spring velocity
    anchor: THREE.Vector3;
    label: HTMLElement | undefined;
  }

  const objects: Obj[] = TOOLS.map((tool, i) => {
    const accent = new THREE.Color(tool.accent);
    const root = new THREE.Group();

    // --- floor: dark mirror, two thin tracks, its own pool of light ---
    const floor = new THREE.Group();
    floor.position.y = FLOOR_Y;
    const disc = new THREE.Mesh(geos.floor, floorMat);
    disc.rotation.x = -Math.PI / 2;
    floor.add(disc);
    const trackA = new THREE.Mesh(geos.trackA, trackMat);
    trackA.rotation.x = Math.PI / 2;
    trackA.position.y = 0.012;
    const trackB = new THREE.Mesh(geos.trackB, trackMat);
    trackB.rotation.x = Math.PI / 2;
    trackB.position.y = 0.012;
    floor.add(trackA, trackB);

    const poolMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: accent,
      transparent: true,
      opacity: tool.hero ? 0.5 : 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const pool = new THREE.Mesh(geos.glow, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.022;
    pool.scale.setScalar(3.1);
    floor.add(pool);
    root.add(floor);

    // --- halo glow behind the mark ---
    const glow = new THREE.Mesh(
      geos.glow,
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: accent,
        transparent: true,
        opacity: tool.hero ? 0.6 : 0.46,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    glow.scale.setScalar(tool.hero ? 4.4 : 3.8);
    glow.position.set(0, 0.15, -1.2);
    root.add(glow);

    // --- the floating group: logo, halo rings, chrome shards ---
    const float = new THREE.Group();
    float.position.y = 0.2;

    const spinner = new THREE.Group();
    const logo = new THREE.Mesh(logoGeometry(LOGOS[tool.logo], tool.hero ? HERO_SIZE : LOGO_SIZE), [
      faceMat,
      new THREE.MeshPhysicalMaterial({
        color: accent,
        metalness: 0.9,
        roughness: 0.2,
        clearcoat: 0.6,
        clearcoatRoughness: 0.15,
        envMapIntensity: 1.2,
      }),
    ]);
    spinner.add(logo);

    const accentMetal = new THREE.MeshStandardMaterial({
      color: accent,
      metalness: 0.7,
      roughness: 0.2,
      emissive: accent,
      emissiveIntensity: 0.4,
    });
    const orbitA = new THREE.Group();
    orbitA.rotation.set(1.12, 0.4, 0.35);
    orbitA.add(new THREE.Mesh(geos.haloA, haloBoneMat));
    const dot = new THREE.Mesh(geos.dot, accentMetal);
    dot.position.set(RING_R, 0, 0);
    orbitA.add(dot);
    const orbitB = new THREE.Group();
    orbitB.rotation.set(0.45, -0.3, -0.65);
    orbitB.add(new THREE.Mesh(geos.haloB, accentMetal));

    const shards = new THREE.InstancedMesh(geos.shard, chromeMat, SHARDS);
    shards.frustumCulled = false;

    float.add(spinner, orbitA, orbitB, shards);
    root.add(float);

    world.add(root);
    return {
      root,
      floor,
      glow,
      pool,
      float,
      spinner,
      orbitA,
      orbitB,
      shards,
      slot: { x: 0, y: 0, size: LOGO_SIZE },
      phase: i * 1.7 + 0.4,
      delay: i * 0.11,
      restYaw: REST_YAW[i % REST_YAW.length]!,
      p: 0,
      v: 0,
      anchor: new THREE.Vector3(),
      label: labelEls.get(tool.id),
    };
  });

  // Mutable loop state.
  let disposed = false;
  let active = false;
  let contextLost = false;
  let running = false;
  let firstFrame = true;
  let last = 0;
  let time = 0;
  let introTime = 0;
  let introStarted = false;
  let tiltX = 0;
  let tiltY = 0;
  let tiltVX = 0;
  let tiltVY = 0;
  let targetX = 0;
  let targetY = 0;
  let scrollTarget = 0;
  let scrollPos = 0;
  let viewW = 1;
  let viewH = 1;
  const projected = new THREE.Vector3();
  const dummy = new THREE.Object3D();

  const applyLayout = (stack: boolean) => {
    const plan = planFor(stack);
    for (const obj of objects) {
      const slot = plan.slots[objects.indexOf(obj)]!;
      obj.slot = slot;
      obj.root.position.set(slot.x + plan.offsetX, slot.y + plan.offsetY, 0);
      obj.anchor.set(slot.x + plan.offsetX, slot.y + plan.offsetY + LABEL_Y, 0);
    }
  };

  const placeLabels = () => {
    world.updateMatrixWorld();
    for (const obj of objects) {
      if (!obj.label) continue;
      projected.copy(obj.anchor);
      world.localToWorld(projected);
      projected.project(camera);
      const x = Math.round((projected.x * 0.5 + 0.5) * viewW * 10) / 10;
      const y = Math.round((-projected.y * 0.5 + 0.5) * viewH * 10) / 10;
      obj.label.style.transform = `translate(-50%, 0) translate(${x}px, ${y}px)`;
    }
  };

  const placeShards = (obj: Obj, index: number, t: number, p: number) => {
    const orbit = p;
    for (let k = 0; k < SHARDS; k++) {
      const seed = index * 3.1 + k * 2.399;
      const dir = k % 2 === 0 ? 1 : -1;
      const angle = seed + t * (0.24 + (k % 4) * 0.05) * dir;
      const radius = RING_R + 0.28 + (k % 3) * 0.16 + orbit * 0.2;
      const y = 0.25 + Math.sin(seed * 1.7) * 1.15 + Math.sin(t * 0.5 + k * 1.3) * 0.12;
      const size = (0.055 + (k % 4) * 0.024) * (0.4 + 0.6 * orbit);
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius * 0.75 - 0.25);
      dummy.rotation.set(t * (0.5 + (k % 3) * 0.17) + k, t * 0.4 + seed, k * 0.9);
      dummy.scale.set(size * 0.75, size * (1.25 + (k % 3) * 0.25), size * 0.75);
      dummy.updateMatrix();
      obj.shards.setMatrixAt(k, dummy.matrix);
    }
    obj.shards.instanceMatrix.needsUpdate = true;
  };

  const pose = (t: number, animate: boolean, dt: number) => {
    // Pointer spring: the whole field leans with weight.
    if (animate) {
      scrollPos += (scrollTarget - scrollPos) * Math.min(1, dt * 6);
      const ks = 55;
      const ds = 11;
      tiltVX += ((targetX - tiltX) * ks - tiltVX * ds) * dt;
      tiltVY += ((targetY - tiltY) * ks - tiltVY * ds) * dt;
      tiltX += tiltVX * dt;
      tiltY += tiltVY * dt;
    } else {
      tiltX = 0;
      tiltY = 0;
    }
    world.rotation.set(tiltX, tiltY, 0);

    objects.forEach((obj, i) => {
      // Entrance spring: the mark swings in from the side, rings and shards
      // grow into place, staggered object by object.
      if (animate) {
        const goal = introStarted && introTime > obj.delay ? 1 : 0;
        obj.v += ((goal - obj.p) * 110 - obj.v * 15) * dt;
        obj.p = clamp(obj.p + obj.v * dt, 0, 1.18);
      } else {
        obj.p = 1;
      }
      const p = clamp(obj.p, 0, 1.1);
      const settle = 1 - p; // 1 before entry, 0 once landed

      const bob = animate ? Math.sin(t * 0.62 + obj.phase) * 0.07 : 0;
      obj.float.position.y = 0.2 + bob - settle * 0.5;
      obj.float.rotation.y = -settle * 0.8;
      const scale = 0.8 + 0.2 * p;
      obj.float.scale.setScalar(scale);

      if (animate) {
        // Small extra yaw from scroll position through the strip (kept in
        // the base pose so the still frame and poster stay unchanged).
        const yawScroll = (scrollPos - 0.5) * (2.1 + i * 0.25);
        obj.spinner.rotation.set(
          Math.sin(t * 0.31 + obj.phase) * 0.13,
          obj.restYaw + Math.sin(t * (0.3 + i * 0.03) + obj.phase) * 0.85 - settle * 2.1 + yawScroll,
          Math.sin(t * 0.43 + obj.phase * 1.3) * 0.05,
        );
        obj.orbitA.rotation.y = 0.4 + t * 0.3;
        obj.orbitB.rotation.y = -0.3 - t * 0.21;
      } else {
        obj.spinner.rotation.set(0.1, obj.restYaw, 0.03);
        obj.orbitA.rotation.y = 0.4;
        obj.orbitB.rotation.y = -0.3;
      }

      // Rings and shards arrive slightly after the mark itself.
      const rings = clamp((p - 0.25) / 0.75, 0, 1);
      obj.orbitA.scale.setScalar(0.35 + 0.65 * rings);
      obj.orbitB.scale.setScalar(0.2 + 0.8 * rings);
      placeShards(obj, i, animate ? t : 0, rings);

      obj.glow.scale.setScalar((obj.slot.size > 2.3 ? 4.4 : 3.8) * (0.6 + 0.4 * p));
    });
  };

  const renderFrame = () => {
    renderer.render(scene, camera);
    placeLabels();
    if (!canvas.classList.contains("tt__canvas--on")) canvas.classList.add("tt__canvas--on");
    host.classList.add("tt--live");
    if (firstFrame) {
      firstFrame = false;
      options.onReady?.();
    }
  };

  const renderStill = () => {
    if (disposed || contextLost) return;
    for (const obj of objects) {
      obj.p = 1;
      obj.v = 0;
    }
    pose(0, false, 0);
    renderFrame();
  };

  const tick = (now: number) => {
    if (disposed || contextLost) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    time += dt;
    if (introStarted) introTime += dt;
    pose(time, true, dt);
    renderFrame();
  };

  const start = () => {
    if (running || disposed || contextLost || options.reducedMotion) return;
    running = true;
    last = performance.now();
    renderer.setAnimationLoop(tick);
  };

  const stop = () => {
    if (!running) return;
    running = false;
    renderer.setAnimationLoop(null);
  };

  const setActive = (on: boolean) => {
    active = on;
    if (on) {
      if (options.reducedMotion) renderStill();
      else start();
    } else {
      stop();
    }
  };

  let stack = false;
  const applySize = () => {
    viewW = host.clientWidth;
    viewH = host.clientHeight;
    if (viewW < 2 || viewH < 2) return;
    const aspect = viewW / viewH;
    stack = viewW <= STACK_BELOW;
    const plan = planFor(stack);

    renderer.setSize(viewW, viewH, false);
    camera.aspect = aspect;
    applyLayout(stack);

    // Fit the whole field: the tighter of width and height wins.
    const fitH = Math.max(plan.boxH, plan.boxW / aspect);
    camera.position.set(0, 0, fitH / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))));
    camera.updateProjectionMatrix();

    if (options.reducedMotion && active) renderStill();
  };

  const resize = new ResizeObserver(applySize);
  resize.observe(host);
  applySize();

  // Pointer tilt: the field leans toward the pointer on a soft spring.
  const onPointerMove = (e: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    const px = clamp((e.clientX - (rect.left + rect.width / 2)) / (window.innerWidth * 0.5), -1, 1);
    const py = clamp((e.clientY - (rect.top + rect.height / 2)) / (window.innerHeight * 0.5), -1, 1);
    targetY = -px * 0.16;
    targetX = -py * 0.09;
  };
  const onPointerAway = () => {
    targetX = 0;
    targetY = 0;
  };
  if (!options.reducedMotion) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerAway);
    document.documentElement.addEventListener("pointerleave", onPointerAway);
  }

  const onLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    stop();
    canvas.classList.remove("tt__canvas--on");
    host.classList.remove("tt--live");
    options.onContextLost?.();
  };
  const onRestored = () => {
    contextLost = false;
    if (active) {
      if (options.reducedMotion) renderStill();
      else start();
    }
    options.onContextRestored?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stop();
    resize.disconnect();
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("blur", onPointerAway);
    document.documentElement.removeEventListener("pointerleave", onPointerAway);
    host.classList.remove("tt--live");

    const seenGeo = new Set<THREE.BufferGeometry>();
    const seenMat = new Set<THREE.Material>();
    const dropMat = (m: THREE.Material) => {
      if (seenMat.has(m)) return;
      seenMat.add(m);
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      m.dispose();
    };
    world.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (!seenGeo.has(mesh.geometry)) {
        mesh.geometry.dispose();
        seenGeo.add(mesh.geometry);
      }
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) dropMat(m);
    });
    for (const g of Object.values(geos)) g.dispose();
    glowTex.dispose();
    envRT.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };

  return {
    setActive: (on: boolean) => {
      // The entrance plays once, the first time the field comes into view.
      if (on && !introStarted) introStarted = true;
      setActive(on);
    },
    setScroll: (progress: number) => {
      scrollTarget = clamp(progress, 0, 1);
      if (!running) scrollPos = scrollTarget;
    },
    dispose,
  };
}
