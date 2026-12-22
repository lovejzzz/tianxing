"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const INTRO_MS = 3600;
const BASE_FOV = 30;
const CAMERA_Z = 13.263;
// One world unit is 110.44 CSS pixels, so the body always lines up with the 432x776 DOM product.
const PHONE_WIDTH = 3.91;
const PHONE_HEIGHT = 7.02;
const BAND_DEPTH = 0.62; // 9.3mm at true iPhone 4 proportions
// The aperture is measured at the glass plane, not at the phone origin. These
// dimensions project to the DOM screen's exact 386 x 601 CSS-pixel rectangle.
const SCREEN_WIDTH = 3.41485;
const SCREEN_HEIGHT = 5.3169;
const GLASS_WIDTH = 3.8;
const GLASS_HEIGHT = 6.91;
const GLASS_RADIUS = 0.46;
const GLASS_Z = BAND_DEPTH / 2 - 0.01; // both glass plates sit just inside the steel chamfer
// Keep the live DOM display on the same physical plane as the cover glass.
// The small offset avoids z-fighting without turning the display into a second,
// visibly displaced plane during the three-quarter view.
const SCREEN_COMPOSITE_Z = GLASS_Z + 0.004;
const FUJI_CASE_ART = "/media/cases/red-fuji-case.jpg";

function smoothstep5(value: number) {
  return value * value * value * (value * (value * 6 - 15) + 10);
}

type PhonePose = {
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  x: number;
  y: number;
  z: number;
  scale: number;
};

// One continuous take, ad style: the phone drifts in showing its glass back,
// sweeps through the steel-band profile, and decelerates into a dead-on hero
// frame with zero velocity — no bounce, no cut.
function poseAt(progress: number): PhonePose {
  const eased = smoothstep5(progress);
  const lift = Math.sin(eased * Math.PI);
  return {
    rotateY: THREE.MathUtils.lerp(Math.PI * 0.93, 0, eased),
    rotateX: THREE.MathUtils.lerp(-0.095, 0, eased),
    rotateZ: THREE.MathUtils.lerp(0.024, 0, eased),
    x: THREE.MathUtils.lerp(-0.52, 0, eased),
    y: THREE.MathUtils.lerp(-0.16, 0, eased) + lift * 0.05,
    z: THREE.MathUtils.lerp(-1.15, 0, eased),
    scale: THREE.MathUtils.lerp(0.9, 1, eased),
  };
}

function traceRoundedRect<T extends THREE.Path>(path: T, width: number, height: number, radius: number): T {
  return traceRoundedRectAt(path, 0, 0, width, height, radius);
}

function traceRoundedRectAt<T extends THREE.Path>(
  path: T,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  radius: number,
): T {
  const x = width / 2;
  const y = height / 2;
  path.moveTo(centerX - x + radius, centerY - y);
  path.lineTo(centerX + x - radius, centerY - y);
  path.absarc(centerX + x - radius, centerY - y + radius, radius, -Math.PI / 2, 0, false);
  path.lineTo(centerX + x, centerY + y - radius);
  path.absarc(centerX + x - radius, centerY + y - radius, radius, 0, Math.PI / 2, false);
  path.lineTo(centerX - x + radius, centerY + y);
  path.absarc(centerX - x + radius, centerY + y - radius, radius, Math.PI / 2, Math.PI, false);
  path.lineTo(centerX - x, centerY - y + radius);
  path.absarc(centerX - x + radius, centerY - y + radius, radius, Math.PI, Math.PI * 1.5, false);
  path.closePath();
  return path;
}

function roundedFrameGeometry(outerWidth: number, outerHeight: number, outerRadius: number, wall: number, depth: number) {
  const shape = traceRoundedRect(new THREE.Shape(), outerWidth, outerHeight, outerRadius);
  shape.holes.push(traceRoundedRect(new THREE.Path(), outerWidth - wall * 2, outerHeight - wall * 2, Math.max(0.012, outerRadius - wall)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 });
}

type ProfilePoint = {
  /** Distance inward from the outermost face of the band. */
  inset: number;
  z: number;
  /** Direction the surface faces: 0 is straight out, 90 is toward the front glass. */
  tilt: number;
};

const BAND_HALF_WIDTH = PHONE_WIDTH / 2 + 0.018;
const BAND_HALF_HEIGHT = PHONE_HEIGHT / 2 + 0.018;
const BAND_CORNER = 0.543;
const BAND_HALF_DEPTH = 0.332;

// The wall is brushed. It is flat to the eye, but its normals carry a few
// degrees of crown so a reflection rolls across it instead of filling it with
// one even grey, which is what made the band read as painted plastic.
const BAND_WALL: ProfilePoint[] = [-1, -0.6, 0, 0.6, 1].map((t) => ({ inset: 0, z: t * 0.272, tilt: t * 5 }));

// The edge is polished: a crisp diamond-cut chamfer with a hairline radius on
// each side, then the narrow lip that meets the glass. The radii are what
// catch the bright pinstripes along a real cut edge.
const BAND_EDGE: ProfilePoint[] = [
  { inset: 0, z: 0.272, tilt: 5 },
  { inset: 0.0015, z: 0.2765, tilt: 24 },
  { inset: 0.005, z: 0.281, tilt: 45 },
  { inset: 0.045, z: 0.321, tilt: 45 },
  { inset: 0.0505, z: 0.3275, tilt: 66 },
  { inset: 0.057, z: BAND_HALF_DEPTH, tilt: 88 },
  { inset: 0.096, z: BAND_HALF_DEPTH, tilt: 92 },
];

// Sweeps a cross-section around the phone's rounded rectangle with exact
// normals, tangents that follow the brushing, and UVs measured along the band.
// ExtrudeGeometry gave none of these: its facets were flat-shaded and its
// "brushing" pointed a different way on every face. The surface stops at the
// lip, so nothing faces the transparent display aperture.
function bandGeometry(profile: ProfilePoint[]) {
  const outline: Array<{ x: number; y: number; nx: number; ny: number; along: number }> = [];
  const cornerX = BAND_HALF_WIDTH - BAND_CORNER;
  const cornerY = BAND_HALF_HEIGHT - BAND_CORNER;
  const steps = 48;
  let along = 0;
  ([[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]] as const).forEach(([sideX, sideY, from]) => {
    for (let step = 0; step <= steps; step += 1) {
      const angle = THREE.MathUtils.degToRad(from + (step / steps) * 90);
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      const x = sideX * cornerX + nx * BAND_CORNER;
      const y = sideY * cornerY + ny * BAND_CORNER;
      const previous = outline.at(-1);
      if (previous) along += Math.hypot(x - previous.x, y - previous.y);
      outline.push({ x, y, nx, ny, along });
    }
  });
  const first = outline[0];
  const last = outline[outline.length - 1];
  outline.push({ ...first, along: along + Math.hypot(first.x - last.x, first.y - last.y) });

  const positions: number[] = [];
  const normals: number[] = [];
  const tangents: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  outline.forEach((point) => {
    profile.forEach(({ inset, z, tilt }) => {
      const angle = THREE.MathUtils.degToRad(tilt);
      positions.push(point.x - point.nx * inset, point.y - point.ny * inset, z);
      normals.push(point.nx * Math.cos(angle), point.ny * Math.cos(angle), Math.sin(angle));
      tangents.push(-point.ny, point.nx, 0, 1);
      uvs.push(point.along, z / (BAND_HALF_DEPTH * 2) + 0.5);
    });
  });
  const row = profile.length;
  for (let column = 0; column < outline.length - 1; column += 1) {
    for (let index = 0; index < row - 1; index += 1) {
      const a = column * row + index;
      indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("tangent", new THREE.Float32BufferAttribute(tangents, 4));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

// The turned body of a volume key: a straight side wall and a small, softened
// shoulder. Its flat face is a separate disc, which carries the engraving.
function machinedButtonGeometry(radius: number, depth: number) {
  const top = depth / 2;
  const profile = [
    [radius, -top], [radius, top - 0.022], [radius - 0.002, top - 0.014], [radius - 0.007, top - 0.006], [radius - 0.014, top - 0.0015], [radius - 0.022, top],
  ];
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 96);
}

// Seeded, so every visit sees the same phone with the same wear.
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

type SteelTextures = { tint: THREE.CanvasTexture; roughness: THREE.CanvasTexture };

// This phone has been carried for years. The brushing is still there, but it is
// faint; over it lie dull patches where a hand rests, and a few hairline
// scratches that ignore the grain. Colour barely changes. Most of the wear is
// in the roughness, which is where real wear shows.
function createWornSteelTextures(): SteelTextures | null {
  const width = 1024;
  const height = 256;
  const make = (base: string) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = base;
      context.fillRect(0, 0, width, height);
    }
    return context;
  };
  const tint = make("#dadada");
  const rough = make("#d2d2d2");
  if (!tint || !rough) return null;
  const random = seededRandom(0x4a11);
  // Everything is drawn at both ends of the strip, so it tiles without a seam.
  const tiled = (draw: (offset: number) => void) => [-width, 0, width].forEach(draw);

  for (let streak = 0; streak < 5200; streak += 1) {
    const length = 60 + random() * 420;
    const x = random() * width;
    const y = random() * height;
    const alpha = 0.012 + random() * 0.034;
    const thickness = 0.4 + random() * 0.7;
    const light = random() > 0.5;
    tiled((offset) => {
      tint.fillStyle = light ? `rgba(255,255,255,${alpha})` : `rgba(96,98,102,${alpha})`;
      tint.fillRect(x + offset, y, length, thickness);
      rough.fillStyle = light ? `rgba(255,255,255,${alpha * 1.6})` : `rgba(90,90,90,${alpha * 1.6})`;
      rough.fillRect(x + offset, y, length, thickness);
    });
  }
  for (let patch = 0; patch < 46; patch += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = 40 + random() * 130;
    const dull = random() > 0.4;
    const alpha = 0.06 + random() * 0.12;
    tiled((offset) => {
      const fade = rough.createRadialGradient(x + offset, y, 0, x + offset, y, radius);
      fade.addColorStop(0, dull ? `rgba(255,255,255,${alpha})` : `rgba(120,120,120,${alpha})`);
      fade.addColorStop(1, dull ? "rgba(255,255,255,0)" : "rgba(120,120,120,0)");
      rough.fillStyle = fade;
      rough.fillRect(x + offset - radius, y - radius, radius * 2, radius * 2);
    });
  }
  for (let scratch = 0; scratch < 64; scratch += 1) {
    const x = random() * width;
    const y = random() * height;
    const angle = (random() - 0.5) * 1.5;
    const length = 8 + random() * random() * 90;
    const alpha = 0.06 + random() * 0.16;
    tiled((offset) => {
      [tint, rough].forEach((context, layer) => {
        context.strokeStyle = layer === 0 ? `rgba(255,255,255,${alpha})` : `rgba(60,60,60,${alpha})`;
        context.lineWidth = 0.5 + (scratch % 3) * 0.2;
        context.beginPath();
        context.moveTo(x + offset, y);
        context.lineTo(x + offset + Math.cos(angle) * length, y + Math.sin(angle) * length);
        context.stroke();
      });
    });
  }
  const finish = (context: CanvasRenderingContext2D) => {
    const texture = new THREE.CanvasTexture(context.canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(0.34, 1);
    texture.anisotropy = 8;
    return texture;
  };
  return { tint: finish(tint), roughness: finish(rough) };
}

type KeyTextures = { tint: THREE.CanvasTexture; relief: THREE.CanvasTexture };

// The face of a volume key. The plus or minus is a shallow groove in the same
// steel, so it is only a little darker than the face, with a lit lower lip.
// Painting it black made it look like a printed icon.
function createKeyFaceTextures(isUp: boolean): KeyTextures | null {
  const size = 384;
  const middle = size / 2;
  const make = (base: string) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = base;
      context.fillRect(0, 0, size, size);
    }
    return context;
  };
  const tint = make("#d6d6d6");
  const relief = make("#ffffff");
  if (!tint || !relief) return null;
  const random = seededRandom(isUp ? 0x71c3 : 0x2b9d);
  // Bead-blasted grain, then the darker rim where grime collects.
  for (let grain = 0; grain < 9000; grain += 1) {
    tint.fillStyle = random() > 0.5 ? `rgba(255,255,255,${random() * 0.07})` : `rgba(80,82,86,${random() * 0.07})`;
    tint.fillRect(random() * size, random() * size, 1 + random(), 1 + random());
  }
  const rim = tint.createRadialGradient(middle, middle, middle * 0.62, middle, middle, middle);
  rim.addColorStop(0, "rgba(70,72,76,0)");
  rim.addColorStop(1, "rgba(70,72,76,0.24)");
  tint.fillStyle = rim;
  tint.fillRect(0, 0, size, size);
  for (let scratch = 0; scratch < 16; scratch += 1) {
    const x = random() * size;
    const y = random() * size;
    const angle = random() * Math.PI;
    const length = 14 + random() * 60;
    tint.strokeStyle = `rgba(255,255,255,${0.06 + random() * 0.14})`;
    tint.lineWidth = 0.7;
    tint.beginPath();
    tint.moveTo(x, y);
    tint.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    tint.stroke();
  }
  const groove = (context: CanvasRenderingContext2D, color: string, thickness: number, shift = 0) => {
    const reach = size * 0.17;
    context.strokeStyle = color;
    context.lineWidth = thickness;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(middle - reach, middle + shift);
    context.lineTo(middle + reach, middle + shift);
    if (isUp) {
      context.moveTo(middle, middle - reach + shift);
      context.lineTo(middle, middle + reach + shift);
    }
    context.stroke();
  };
  groove(tint, "rgba(255,255,255,0.5)", 17, 2.5);
  groove(tint, "#7b7e82", 16);
  groove(tint, "#8d9094", 9, 2);
  relief.filter = "blur(2px)";
  groove(relief, "#555", 16);
  return { tint: new THREE.CanvasTexture(tint.canvas), relief: new THREE.CanvasTexture(relief.canvas) };
}

// A soft contact shadow for parts that stand on the band.
function createContactTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const fade = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(0,0,0,0.75)");
  fade.addColorStop(0.74, "rgba(0,0,0,0.6)");
  fade.addColorStop(0.86, "rgba(0,0,0,0.2)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = fade;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

// A minimal virtual studio: long gradient softboxes on a near-black dome.
// PMREM turns the emissive planes into the elegant streak reflections that
// read as product-spot lighting on the steel chamfers and the glass.
function createStudioEnvironment(): { studio: THREE.Scene; dispose: () => void } {
  const studio = new THREE.Scene();
  const owned: Array<{ dispose: () => void }> = [];

  // Softboxes have straight edges with a short falloff. The old round glows
  // turned every reflection into the same vague blur.
  let glow: THREE.Texture | null = null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#000";
    context.fillRect(0, 0, 128, 128);
    context.filter = "blur(7px)";
    context.fillStyle = "#fff";
    context.fillRect(15, 15, 98, 98);
    glow = new THREE.CanvasTexture(canvas);
    owned.push(glow);
  }

  // Metal is only as good as what it reflects: a nearly black room, so that
  // the lamps have something to stand out against.
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: 0x14171b, side: THREE.BackSide }));
  studio.add(dome);
  owned.push(dome.geometry, dome.material);

  // Lamps are placed by where they appear from the phone: degrees around it
  // (0 is behind the camera, negative is the viewer's left), degrees up, and
  // the width and height they cover. `roll` leans them, so reflections cross
  // the band at a slant rather than as level stripes.
  const softbox = (azimuth: number, elevation: number, wide: number, tall: number, color: number, intensity: number, roll = 0) => {
    const distance = 12;
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, map: glow ?? undefined, blending: THREE.AdditiveBlending, depthWrite: false });
    material.color.multiplyScalar(intensity);
    const size = (degrees: number) => 2 * distance * Math.tan(THREE.MathUtils.degToRad(Math.min(150, degrees)) / 2);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(size(wide), size(tall)), material);
    const around = THREE.MathUtils.degToRad(azimuth);
    const up = THREE.MathUtils.degToRad(elevation);
    panel.position.set(Math.sin(around) * Math.cos(up) * distance, Math.sin(up) * distance, Math.cos(around) * Math.cos(up) * distance);
    panel.lookAt(0, 0, 0);
    panel.rotateZ(THREE.MathUtils.degToRad(roll));
    studio.add(panel);
    owned.push(panel.geometry, material);
  };
  softbox(-80, 26, 40, 66, 0xffffff, 1.65, 8);    // tall key on the left: the long bright side of the band
  softbox(-28, 30, 58, 26, 0xf6f9ff, 1.7, -14);   // overhead bank behind the camera: upper half of the wall
  softbox(24, -34, 70, 22, 0xffe6d2, 0.75, 10);   // warm floor bounce
  softbox(76, 18, 20, 74, 0xdcebff, 1.25, -6);    // narrower strip on the right: the pinstripe on the far edge
  softbox(150, 12, 44, 80, 0xbcd6ff, 1.5);        // cool wash from behind
  softbox(-20, 80, 80, 44, 0xffffff, 1.3);        // top light for the upper chamfer
  softbox(10, -80, 70, 40, 0xe9eef5, 0.55);       // and a trace of the table on the lower one

  return {
    studio,
    dispose: () => owned.forEach((resource) => resource.dispose()),
  };
}

function createSpeakerMeshTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 40;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#08090b";
  context.fillRect(0, 0, 160, 40);
  context.fillStyle = "#1c1f22";
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 19; column += 1) {
      context.beginPath();
      context.arc(8 + column * 8 + (row % 2) * 4, 10 + row * 10, 2.1, 0, Math.PI * 2);
      context.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBackMarkTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = '500 55px "Helvetica Neue", Helvetica, Arial, sans-serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "rgba(204, 210, 215, 0.72)";
  context.fillText("TIAN", canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function Phone3DIntro({ productRef }: { productRef: RefObject<HTMLDivElement | null> }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const product = productRef.current;
    const stage = host?.parentElement;
    if (!host || !product || !stage) return;

    const params = new URLSearchParams(window.location.search);
    const showFujiCase = params.get("case") !== "bare";
    const inspectionValue = params.get("introFrame");
    const requestedInspection = process.env.NODE_ENV === "production" || inspectionValue === null ? null : Number(inspectionValue);
    const inspectionMs = requestedInspection !== null && Number.isFinite(requestedInspection)
      ? Math.max(0, Math.min(INTRO_MS, requestedInspection))
      : null;
    const introRequestedForDocument = document.documentElement.dataset.phoneIntro === "pending";
    if (window.matchMedia("(max-width: 560px), (prefers-reduced-motion: reduce)").matches || (!introRequestedForDocument && inspectionMs === null)) {
      document.documentElement.classList.remove("phone-intro-pending");
      return;
    }
    // Consume the request once per document. A hard refresh creates a new
    // document and requests the intro again; client-side project navigation
    // reuses this document, so returning to Fun does not replay it.
    delete document.documentElement.dataset.phoneIntro;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      document.documentElement.classList.remove("phone-intro-pending");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // A neutral studio environment gives the steel and glass their Apple-spot reflections.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const { studio, dispose: disposeStudio } = createStudioEnvironment();
    const environment = pmrem.fromScene(studio, 0.008, 0.1, 100, { size: 512 });
    disposeStudio();
    scene.environment = environment.texture;

    const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 100);
    camera.position.set(0, 0, CAMERA_Z);

    const phone = new THREE.Group();
    scene.add(phone);

    const ownedTextures: THREE.Texture[] = [];
    let modelActive = true;
    let caseTextureReady = !showFujiCase;
    let startIntro: (() => void) | null = null;

    // One worn alloy, three finishes. The wall is a dull satin with a trace of
    // its brushing left. The cut edges have lost their mirror polish and now
    // only glint. The keys are the most matte part, rubbed by years of thumbs.
    const worn = createWornSteelTextures();
    if (worn) ownedTextures.push(worn.tint, worn.roughness);
    const steel = new THREE.MeshPhysicalMaterial({
      color: 0xb9bcc0,
      map: worn?.tint,
      metalness: 1,
      roughness: 0.66,
      roughnessMap: worn?.roughness,
      anisotropy: 0.38,
      anisotropyRotation: Math.PI / 2,
      dithering: true,
    });
    const cutSteel = new THREE.MeshStandardMaterial({ color: 0xbcbfc3, map: worn?.tint, metalness: 1, roughness: 0.42, roughnessMap: worn?.roughness, dithering: true });
    const keySteel = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.52, dithering: true });

    // The iPhone 4 rear is not a luminous black panel. It is a chemically
    // strengthened cover glass over an opaque black print/substrate. Keep the
    // body colour in an unlit backing layer, then let this very thin dielectric
    // coat carry only the moving studio reflection.
    const backSubstrate = new THREE.MeshBasicMaterial({ color: 0x010203 });
    const backCoverGlass = new THREE.MeshPhysicalMaterial({
      color: 0x010203,
      metalness: 0,
      roughness: 0.1,
      ior: 1.52,
      reflectivity: 0.5,
      specularIntensity: 0.82,
      specularColor: new THREE.Color(0xdce5ec),
      clearcoat: 1,
      clearcoatRoughness: 0.07,
      envMapIntensity: 0.64,
    });
    // The front bezel stays optically black in both the static Next build and
    // the live Vite build. Highlights belong to the clear screen layer and the
    // stainless rim; letting PMREM light this broad face made it read as gray.
    const frontGlass = new THREE.MeshBasicMaterial({ color: 0x010203 });
    const matteBlack = new THREE.MeshStandardMaterial({ color: 0x040506, metalness: 0.1, roughness: 0.42 });
    const glassEdge = new THREE.MeshStandardMaterial({ color: 0x05070a, metalness: 0.1, roughness: 0.6 });
    const breakPlastic = new THREE.MeshStandardMaterial({ color: 0x141619, metalness: 0.05, roughness: 0.52 });
    const lensGlass = new THREE.MeshPhysicalMaterial({ color: 0x0a1420, metalness: 0.2, roughness: 0.06, clearcoat: 1 });
    // The rear camera is a recessed optical assembly, not a polished plastic
    // button. Separate the deep well, satin anodized bezel and coated glass so
    // highlights broaden and fall off instead of clipping to a bright ring.
    const rearCameraWell = new THREE.MeshStandardMaterial({
      color: 0x050607,
      metalness: 0.12,
      roughness: 0.74,
      envMapIntensity: 0.2,
    });
    const rearCameraBezel = new THREE.MeshPhysicalMaterial({
      color: 0x111416,
      metalness: 0.72,
      roughness: 0.48,
      clearcoat: 0.08,
      clearcoatRoughness: 0.68,
      envMapIntensity: 0.34,
    });
    const rearLensGlass = new THREE.MeshPhysicalMaterial({
      color: 0x071018,
      metalness: 0,
      roughness: 0.25,
      ior: 1.52,
      specularIntensity: 0.46,
      specularColor: new THREE.Color(0x73808b),
      clearcoat: 0.3,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.26,
    });
    const rearLensCore = new THREE.MeshPhysicalMaterial({
      color: 0x010407,
      metalness: 0.04,
      roughness: 0.36,
      clearcoat: 0.16,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.18,
    });

    // --- Stainless band -----------------------------------------------------
    // Brushed wall, with a polished chamfer and lip on either side of it. The
    // rear edge is the front one mirrored through the middle of the band.
    phone.add(new THREE.Mesh(bandGeometry(BAND_WALL), steel));
    phone.add(new THREE.Mesh(bandGeometry(BAND_EDGE), cutSteel));
    phone.add(new THREE.Mesh(bandGeometry(BAND_EDGE.map(({ inset, z, tilt }) => ({ inset, z: -z, tilt: -tilt })).reverse()), cutSteel));

    // Antenna break lines, GSM layout: one up top, two low on the sides.
    const breakTop = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.13, 0.55, 2, 0.012), breakPlastic);
    breakTop.position.set(-0.6, PHONE_HEIGHT / 2 - 0.055, 0);
    phone.add(breakTop);
    let farSideAntennaGap: THREE.Mesh | null = null;
    [-1, 1].forEach((side) => {
      const gap = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.04, 0.55, 2, 0.012), breakPlastic);
      gap.position.set(side * (PHONE_WIDTH / 2 - 0.06), -2.66, 0);
      if (side > 0) farSideAntennaGap = gap;
      phone.add(gap);
    });

    // --- Front glass --------------------------------------------------------
    // A zero-depth rounded glass face masks the live Retina display. The phone
    // plane beneath it now carries the same wallpaper for the full animation,
    // so oblique views never expose a differently lit internal surface.
    const faceShape = traceRoundedRect(new THREE.Shape(), GLASS_WIDTH, GLASS_HEIGHT, GLASS_RADIUS);
    faceShape.holes.push(traceRoundedRect(new THREE.Path(), SCREEN_WIDTH, SCREEN_HEIGHT, 0.05));
    const frontGlassGeometry = new THREE.ShapeGeometry(faceShape, 52);
    const frontGlassMesh = new THREE.Mesh(frontGlassGeometry, frontGlass);
    frontGlassMesh.position.z = GLASS_Z;
    phone.add(frontGlassMesh);
    // The aperture remains physically empty. The synchronized live DOM screen
    // sits beneath this WebGL glass for the entire front-facing half of the
    // turn, so the wallpaper, icons, shadows, typography and final resting
    // frame are literally the same pixels. There is no texture swap to hide.

    // Earpiece slot with its metal mesh, and the front camera beside it.
    const earpiece = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.09, 0.016, 3, 0.04), matteBlack);
    earpiece.position.set(0, 3.07, GLASS_Z + 0.003);
    phone.add(earpiece);
    const speakerMeshTexture = createSpeakerMeshTexture();
    if (speakerMeshTexture) {
      ownedTextures.push(speakerMeshTexture);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 0.06),
        new THREE.MeshStandardMaterial({ map: speakerMeshTexture, metalness: 0.4, roughness: 0.5 }),
      );
      mesh.position.set(0, 3.07, GLASS_Z + 0.012);
      phone.add(mesh);
    }
    const frontCamera = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 32), matteBlack);
    frontCamera.rotation.x = Math.PI / 2;
    frontCamera.position.set(-0.58, 3.07, GLASS_Z + 0.004);
    phone.add(frontCamera);
    const frontPupil = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 24), lensGlass);
    frontPupil.rotation.x = Math.PI / 2;
    frontPupil.position.set(-0.58, 3.07, GLASS_Z + 0.008);
    phone.add(frontPupil);

    // Home button: seam ring, glossy cap, and the rounded-square glyph. Keep
    // the three pieces in one group so the live click target can give the 3D
    // hardware a tiny, physical travel instead of only animating an invisible
    // DOM button behind the WebGL phone.
    const homeButtonGroup = new THREE.Group();
    phone.add(homeButtonGroup);
    // The Home key must read from the very first rendered frame. Unlit dark
    // materials keep its resting contrast independent of PMREM readiness and
    // the studio-light angle, so clicking cannot make it suddenly "appear".
    const homeSeamMaterial = new THREE.MeshBasicMaterial({ color: 0x24272a });
    const homeCapMaterial = new THREE.MeshBasicMaterial({ color: 0x070809 });
    const homeGlyphMaterial = new THREE.MeshBasicMaterial({ color: 0x45494d });
    const homeSeam = new THREE.Mesh(new THREE.TorusGeometry(0.223, 0.007, 12, 48), homeSeamMaterial);
    homeSeam.position.set(0, -3.06, GLASS_Z + 0.001);
    homeButtonGroup.add(homeSeam);
    const homeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.018, 48), homeCapMaterial);
    homeCap.rotation.x = Math.PI / 2;
    homeCap.position.set(0, -3.06, GLASS_Z + 0.002);
    homeButtonGroup.add(homeCap);
    const homeGlyph = new THREE.Mesh(roundedFrameGeometry(0.165, 0.165, 0.05, 0.017, 0.008), homeGlyphMaterial);
    homeGlyph.position.set(0, -3.06, GLASS_Z + 0.012);
    homeButtonGroup.add(homeGlyph);

    // --- Back glass ---------------------------------------------------------
    // Culled whenever the front faces the viewer so the aperture stays a real
    // window onto the DOM; it only exists during the back half of the turn.
    const rearGroup = new THREE.Group();
    rearGroup.rotation.y = Math.PI;
    phone.add(rearGroup);

    const backShape = traceRoundedRect(new THREE.Shape(), GLASS_WIDTH, GLASS_HEIGHT, GLASS_RADIUS);
    const backGlassGeometry = new THREE.ExtrudeGeometry(backShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 64,
    });
    backGlassGeometry.translate(0, 0, GLASS_Z - 0.045);
    rearGroup.add(new THREE.Mesh(backGlassGeometry, [backSubstrate, glassEdge]));

    // A separate surface sheet is deliberate: the black beneath it never
    // brightens with the lamps, while the cover glass catches a restrained
    // Fresnel-like highlight at grazing angles. That optical separation is
    // what makes the rear read as coated glass rather than a second display.
    const backCoverGeometry = new THREE.ShapeGeometry(backShape, 64);
    const backCover = new THREE.Mesh(backCoverGeometry, backCoverGlass);
    backCover.position.z = GLASS_Z + 0.002;
    backCover.renderOrder = 2;
    rearGroup.add(backCover);

    // A slim, frosted snap case printed with the user's Red Fuji reference.
    // It lives with the rear assembly, so its apparent thickness collapses to
    // a hairline at profile and is fully hidden once the phone faces front.
    const caseWidth = GLASS_WIDTH + 0.13;
    const caseHeight = GLASS_HEIGHT + 0.13;
    const caseShape = traceRoundedRect(new THREE.Shape(), caseWidth, caseHeight, GLASS_RADIUS + 0.055);
    // A true rounded rectangle follows the case's corner language while
    // leaving a deliberate bridge around the camera and flash assembly.
    const cameraCutout = traceRoundedRectAt(new THREE.Path(), -1.225, 2.95, 0.73, 0.47, 0.115);
    caseShape.holes.push(cameraCutout);

    const markCaseTextureReady = () => {
      caseTextureReady = true;
      if (modelActive) startIntro?.();
    };
    const caseTexture = new THREE.TextureLoader().load(
      FUJI_CASE_ART,
      markCaseTextureReady,
      undefined,
      markCaseTextureReady,
    );
    caseTexture.colorSpace = THREE.SRGBColorSpace;
    caseTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    // ShapeGeometry UVs use model units; normalize the bundled portrait texture.
    caseTexture.repeat.set(1 / caseWidth, 1 / caseHeight);
    caseTexture.offset.set(0.5, 0.5);
    ownedTextures.push(caseTexture);

    const caseArtMaterial = new THREE.MeshPhysicalMaterial({
      map: caseTexture,
      color: 0xf1f4f5,
      metalness: 0,
      roughness: 0.58,
      clearcoat: 0.12,
      clearcoatRoughness: 0.72,
      envMapIntensity: 0.2,
    });
    // Plain alpha rather than physical transmission: any transmissive material
    // makes three.js render the whole scene a second time into a mipmapped
    // target on every frame the back is visible. At 0.1 the refraction was
    // invisible, but that extra pass was the heaviest cost of the turn.
    const frostedCaseMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xd9e2e6,
      metalness: 0,
      roughness: 0.5,
      ior: 1.46,
      transparent: true,
      opacity: 0.72,
      clearcoat: 0.18,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.32,
    });
    const casePanelGeometry = new THREE.ExtrudeGeometry(caseShape, {
      depth: 0.027,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.018,
      bevelSegments: 5,
      curveSegments: 64,
    });
    casePanelGeometry.translate(0, 0, GLASS_Z + 0.016);
    const casePanel = new THREE.Mesh(casePanelGeometry, [caseArtMaterial, frostedCaseMaterial]);
    casePanel.renderOrder = 5;
    casePanel.visible = showFujiCase;
    rearGroup.add(casePanel);

    const caseRimShape = traceRoundedRect(new THREE.Shape(), caseWidth + 0.085, caseHeight + 0.085, GLASS_RADIUS + 0.095);
    caseRimShape.holes.push(traceRoundedRect(new THREE.Path(), caseWidth - 0.035, caseHeight - 0.035, GLASS_RADIUS + 0.035));
    const caseRimGeometry = new THREE.ExtrudeGeometry(caseRimShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 6,
      curveSegments: 64,
    });
    caseRimGeometry.translate(0, 0, GLASS_Z - 0.006);
    const caseRim = new THREE.Mesh(caseRimGeometry, frostedCaseMaterial);
    caseRim.renderOrder = 6;
    caseRim.visible = showFujiCase;
    rearGroup.add(caseRim);

    // Camera at the top-left of the back, LED flash beside it.
    const cameraBase = new THREE.Mesh(new THREE.CylinderGeometry(0.176, 0.176, 0.014, 64), rearCameraWell);
    cameraBase.rotation.x = Math.PI / 2;
    cameraBase.position.set(-1.39, 2.95, GLASS_Z + 0.004);
    rearGroup.add(cameraBase);
    const cameraBezel = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.018, 16, 72), rearCameraBezel);
    cameraBezel.position.set(-1.39, 2.95, GLASS_Z + 0.014);
    rearGroup.add(cameraBezel);
    const cameraLens = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.016, 64), rearLensGlass);
    cameraLens.rotation.x = Math.PI / 2;
    cameraLens.position.set(-1.39, 2.95, GLASS_Z + 0.012);
    rearGroup.add(cameraLens);
    const cameraPupil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.047, 0.047, 0.014, 48),
      rearLensCore,
    );
    cameraPupil.rotation.x = Math.PI / 2;
    cameraPupil.position.set(-1.39, 2.95, GLASS_Z + 0.017);
    rearGroup.add(cameraPupil);
    const flash = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.012, 32),
      new THREE.MeshStandardMaterial({
        color: 0xd8d3bd,
        emissive: 0x252319,
        emissiveIntensity: 0.18,
        metalness: 0.02,
        roughness: 0.54,
        envMapIntensity: 0.28,
      }),
    );
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-1.06, 2.95, GLASS_Z + 0.005);
    rearGroup.add(flash);

    // A restrained personal mark in place of borrowed Apple branding. It only
    // catches the light on the back turn and disappears into the black glass.
    const backMarkTexture = createBackMarkTexture();
    if (backMarkTexture) {
      ownedTextures.push(backMarkTexture);
      const backMark = new THREE.Mesh(
        new THREE.PlaneGeometry(0.94, 0.35),
        new THREE.MeshStandardMaterial({
          map: backMarkTexture,
          color: 0xd4d9dc,
          metalness: 0.8,
          roughness: 0.3,
          envMapIntensity: 0.85,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
      );
      backMark.position.set(0, -0.15, GLASS_Z + 0.008);
      rearGroup.add(backMark);
    }

    // --- Band furniture -----------------------------------------------------
    // Left edge: mute switch above two round volume keys. Each stands in a
    // hairline gap with a soft contact shadow around it, so it sits in the wall.
    const recessMaterial = new THREE.MeshBasicMaterial({ color: 0x141618 });
    const contactTexture = createContactTexture();
    if (contactTexture) ownedTextures.push(contactTexture);
    const contactMaterial = new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false, opacity: contactTexture ? 0.8 : 0 });
    const wallX = -BAND_HALF_WIDTH;
    const onWall = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number, lift: number) => {
      const part = new THREE.Mesh(geometry, material);
      part.rotation.y = -Math.PI / 2;
      part.position.set(wallX - lift, y, 0.01);
      phone.add(part);
    };
    onWall(new THREE.PlaneGeometry(0.22, 0.4), contactMaterial, 2.38, 0.001);
    onWall(new THREE.ShapeGeometry(traceRoundedRect(new THREE.Shape(), 0.138, 0.28, 0.044), 12), recessMaterial, 2.39, 0.002);
    const mute = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.264, 0.122, 6, 0.036), keySteel);
    mute.position.set(wallX + 0.006, 2.39, 0.01);
    phone.add(mute);
    const keyDepth = 0.1;
    const keyLift = keyDepth / 2 - 0.002;
    ([[1.64, true], [1.09, false]] as const).forEach(([y, isUp]) => {
      onWall(new THREE.PlaneGeometry(0.5, 0.5), contactMaterial, y - 0.008, 0.001);
      onWall(new THREE.CircleGeometry(0.1965, 72), recessMaterial, y, 0.002);
      const body = new THREE.Mesh(machinedButtonGeometry(0.19, keyDepth), keySteel);
      body.rotation.z = Math.PI / 2;
      body.position.set(wallX + 0.002, y, 0.01);
      phone.add(body);
      const face = createKeyFaceTextures(isUp);
      if (face) ownedTextures.push(face.tint, face.relief);
      const faceSteel = new THREE.MeshStandardMaterial({ color: 0xd0d3d7, map: face?.tint, bumpMap: face?.relief, bumpScale: 1.4, metalness: 1, roughness: 0.74, dithering: true });
      onWall(new THREE.CircleGeometry(0.168, 72), faceSteel, y, keyLift);
    });

    // Top edge: headphone jack, noise mic, and the sleep/wake button.
    const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 40), matteBlack);
    jack.position.set(-1.28, PHONE_HEIGHT / 2 + 0.002, 0);
    phone.add(jack);
    const topMic = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 24), matteBlack);
    topMic.position.set(-0.94, PHONE_HEIGHT / 2 + 0.002, 0);
    phone.add(topMic);
    const power = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.11, 0.21, 6, 0.052), keySteel);
    power.position.set(1.1, PHONE_HEIGHT / 2 + 0.032, 0.01);
    phone.add(power);

    // Bottom edge: 30-pin dock, pentalobe screws, speaker and mic grilles.
    const dock = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.05, 0.24, 2, 0.02), matteBlack);
    dock.position.set(0, -(PHONE_HEIGHT / 2 - 0.01), 0);
    phone.add(dock);
    [-0.75, 0.75].forEach((x) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.014, 20), keySteel);
      screw.position.set(x, -(PHONE_HEIGHT / 2 + 0.003), 0);
      phone.add(screw);
    });
    [-1, 1].forEach((side) => {
      for (let hole = 0; hole < 6; hole += 1) {
        const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.012, 16), matteBlack);
        grille.position.set(side * (0.93 + hole * 0.076), -(PHONE_HEIGHT / 2 + 0.002), 0);
        phone.add(grille);
      }
    });

    // Right edge: the micro-SIM tray seam.
    const simSeam = new THREE.Mesh(roundedFrameGeometry(0.115, 1, 0.055, 0.015, 0.006), new THREE.MeshStandardMaterial({ color: 0x54585c, metalness: 0.8, roughness: 0.4 }));
    simSeam.rotation.y = Math.PI / 2;
    simSeam.position.set(PHONE_WIDTH / 2 - 0.004, 0.75, 0.02);
    phone.add(simSeam);

    // --- Studio lighting ----------------------------------------------------
    // The environment does the heavy lifting; direct lights only shape form.
    scene.add(new THREE.HemisphereLight(0xd6e6f2, 0x0a0c0e, 0.17));
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.92);
    keyLight.position.set(-4.5, 6, 7.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xbcd8ff, 0.95);
    rimLight.position.set(-5.5, 1.5, -6);
    scene.add(rimLight);
    const warmFill = new THREE.PointLight(0xffe4d4, 2.35, 18, 2);
    warmFill.position.set(4, -4.5, 4.5);
    scene.add(warmFill);

    let currentPose = poseAt(0);
    let pixelsPerUnit = 1;
    const domScreen = product.querySelector<HTMLElement>(":scope > .phone");
    let domScreenFacing: boolean | null = null;
    const applyPose = (pose: PhonePose) => {
      phone.rotation.set(pose.rotateX, pose.rotateY, pose.rotateZ, "XYZ");
      phone.position.set(pose.x, pose.y, pose.z);
      phone.scale.setScalar(pose.scale);
      const facingFront = Math.cos(pose.rotateY) >= 0;
      rearGroup.visible = !facingFront;
      // The DOM screen is drawn (and rasterized) throughout, nearly
      // transparent while the back faces the camera, and switches on in the
      // same frame the rear glass is culled. Only write on change: an inline
      // style write still invalidates style.
      if (domScreen && facingFront !== domScreenFacing) {
        domScreenFacing = facingFront;
        domScreen.style.opacity = facingFront ? "" : "0.001";
      }
      // The turn presents the left button rail. The far-side SIM seam is
      // physically hidden by the handset; without a solid display slab it can
      // otherwise project through the transparent screen aperture.
      simSeam.visible = pose.rotateY < 0.12;
      // The lower antenna break on that same far rail needs the same culling.
      // Otherwise its depth projects through the live DOM screen as a short
      // black line near the lower-right corner during the oblique turn.
      if (farSideAntennaGap) farSideAntennaGap.visible = pose.rotateY < 0.12;

      // CSS pixel space points y down, which mirrors rotations about X and Z.
      const x = pose.x * pixelsPerUnit;
      const y = -pose.y * pixelsPerUnit;
      const z = pose.z * pixelsPerUnit;
      const screenDepth = SCREEN_COMPOSITE_Z * pixelsPerUnit;
      const depthCompensation = 1 - SCREEN_COMPOSITE_Z / CAMERA_Z;
      product.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateX(${-pose.rotateX}rad) rotateY(${pose.rotateY}rad) rotateZ(${-pose.rotateZ}rad) scale(${pose.scale}) translateZ(${screenDepth}px) scale(${depthCompensation})`;
      product.style.visibility = "visible";
    };

    const resize = () => {
      const hostWidth = host.clientWidth || 500;
      const hostHeight = host.clientHeight || 785;
      const stageHeight = stage.clientHeight || 785;
      renderer.setSize(hostWidth, hostHeight, false);
      camera.aspect = hostWidth / hostHeight;
      const perspective = stageHeight / (2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)));
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(hostHeight / (2 * perspective)));
      camera.updateProjectionMatrix();
      pixelsPerUnit = perspective / CAMERA_Z;
      stage.style.setProperty("--phone-perspective", `${perspective}px`);
      applyPose(currentPose);
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    let frame = 0;
    let revealFrame = 0;
    let homeButtonFrame = 0;
    let startedAt = 0;
    let introStarted = false;
    const render = (now: number) => {
      const progress = inspectionMs === null
        ? Math.min(1, (now - startedAt) / INTRO_MS)
        : inspectionMs / INTRO_MS;
      const eased = smoothstep5(progress);
      // The environment slides against the turn so one long highlight travels
      // down the band and across the glass — the classic product-spot sweep.
      scene.environmentRotation.y = THREE.MathUtils.lerp(0.9, -0.35, eased);
      keyLight.position.x = THREE.MathUtils.lerp(-6.4, -4.2, eased);
      // Let the hero frame settle into true black glass. The key is strongest
      // across the turn, then slips off-axis instead of flattening the face.
      keyLight.intensity = THREE.MathUtils.lerp(0.92, 0.44, eased);
      warmFill.intensity = THREE.MathUtils.lerp(2.35, 1.08, eased);
      currentPose = poseAt(progress);
      applyPose(currentPose);
      renderer.render(scene, camera);
      if (inspectionMs !== null && progress < 1) return;
      if (progress < 1) frame = window.requestAnimationFrame(render);
      else {
        // Keep the screen at the same physical glass depth after handoff; a
        // transform reset here caused a subtle final-frame size jump.
        applyPose(poseAt(1));
        renderer.render(scene, camera);
        document.documentElement.classList.add("phone-3d-complete");
      }
    };

    // The key travels well under a pixel, so in-between frames cannot be seen.
    // Easing it used to redraw the whole handset a dozen times per press, in
    // the very frames where the screen starts its own Home animation.
    const onHomeButton = (event: Event) => {
      const pressed = Boolean((event as CustomEvent<{ pressed?: boolean }>).detail?.pressed);
      const homeButtonDepth = pressed ? 1 : 0;
      window.cancelAnimationFrame(homeButtonFrame);
      homeButtonFrame = window.requestAnimationFrame(() => {
        // Move only along the phone's depth axis: scaling the group pulled its
        // off-centre parts toward the origin and read as the key jumping up.
        homeButtonGroup.position.z = -0.0065 * homeButtonDepth;
        renderer.render(scene, camera);
      });
    };
    window.addEventListener("tian:home-button", onHomeButton);
    startIntro = () => {
      if (!modelActive || introStarted || !caseTextureReady) return;
      introStarted = true;
      resize();
      // Keep the pre-paint guard for one more browser frame after switching to
      // the 3D composition. Removing it in the same task as `phone-3d-ready`
      // let Chrome occasionally submit the old, flat Fun desktop for a single
      // frame before the WebGL layer was composited. Render the exact opening
      // pose again inside rAF, then reveal the already-settled 3D frame.
      document.documentElement.classList.add("phone-3d-ready");
      document.documentElement.classList.remove("phone-3d-complete");
      revealFrame = window.requestAnimationFrame(() => {
        if (!modelActive) return;
        currentPose = poseAt(0);
        scene.environmentRotation.y = 0.9;
        keyLight.position.x = -6.4;
        keyLight.intensity = 0.92;
        warmFill.intensity = 2.35;
        applyPose(currentPose);
        renderer.render(scene, camera);
        startedAt = performance.now();
        document.documentElement.classList.remove("phone-intro-pending");
        frame = window.requestAnimationFrame(render);
      });
    };
    startIntro();

    return () => {
      modelActive = false;
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(revealFrame);
      window.cancelAnimationFrame(homeButtonFrame);
      window.removeEventListener("tian:home-button", onHomeButton);
      observer.disconnect();
      product.style.removeProperty("transform");
      product.style.removeProperty("visibility");
      domScreen?.style.removeProperty("opacity");
      stage.style.removeProperty("--phone-perspective");
      document.documentElement.classList.remove("phone-3d-ready");
      document.documentElement.classList.remove("phone-3d-complete");
      document.documentElement.classList.remove("phone-intro-pending");
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      });
      ownedTextures.forEach((texture) => texture.dispose());
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [productRef]);

  return <div ref={hostRef} className="phone-3d-intro" aria-hidden="true" />;
}
