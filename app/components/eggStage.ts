"use client";

import * as THREE from "three";
import type { DragonKind, DragonPattern } from "../eggTimer";

/**
 * The egg, the dragon, and the light on them.
 *
 * The egg is a wind-up kitchen timer. The top half turns on the bottom half, a
 * scale printed on the glaze passes a mark, and the seam between the halves is
 * where it opens. The dragon is modelled in production/dragon/build.mjs.
 */

export type DragonLook = { kind: DragonKind; pattern: DragonPattern; seed: number };
export type StageRegion = "egg" | "nose" | "head" | "body" | null;

type Palette = { skin: string; belly: string; wing: string; horn: string; iris: string; light: string; hornPart: string; hornScale: [number, number, number]; spikes: boolean };
export const PALETTES: Record<DragonKind, Palette> = {
  moss: { skin: "#64833a", belly: "#e6d9a2", wing: "#bd7434", horn: "#e9dcb8", iris: "#d9a441", light: "#c8d77a", hornPart: "hornNub", hornScale: [1.15, 1.1, 1.15], spikes: false },
  ember: { skin: "#c04524", belly: "#f6cb86", wing: "#e58a2a", horn: "#4a2c2a", iris: "#f4b53d", light: "#ff9a4d", hornPart: "hornSwept", hornScale: [1, 1, 1], spikes: true },
  moon: { skin: "#6a6db0", belly: "#e3dcef", wing: "#b48cc6", horn: "#e6dfd2", iris: "#7cc7d6", light: "#b9b6ff", hornPart: "hornRam", hornScale: [1, 1, 1], spikes: false },
  storm: { skin: "#1f6d7a", belly: "#cfe3d2", wing: "#dcb23e", horn: "#e8edea", iris: "#ffd95c", light: "#7fe0e6", hornPart: "hornSwept", hornScale: [0.9, 1.35, 0.72], spikes: true },
  crystal: { skin: "#c9a6d6", belly: "#fbeeda", wing: "#7cc4cf", horn: "#f3d58a", iris: "#b06fd0", light: "#ffe2f6", hornPart: "hornAntler", hornScale: [1, 1, 1], spikes: false },
};

const TAU = Math.PI * 2;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, value: number) => { const t = clamp((value - a) / (b - a)); return t * t * (3 - 2 * t); };

/** A damped spring, stepped in fixed slices so it feels the same at any refresh rate. */
class Spring {
  velocity = 0;
  target: number;
  constructor(public value: number, private stiffness = 170, private damping = 18) { this.target = value; }
  step(dt: number) {
    for (let left = dt; left > 0; left -= 1 / 120) {
      const slice = Math.min(left, 1 / 120);
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * slice;
      this.value += this.velocity * slice;
    }
    return this.value;
  }
  snap(value: number) { this.value = value; this.target = value; this.velocity = 0; }
}

// ---------------------------------------------------------------- the egg

const TOP_HEIGHT = 1.46;
const LOWER_DEPTH = 1.12;
const FOOT = -1.0;
const eggRadius = (y: number) => y >= 0
  ? Math.pow(Math.max(0, 1 - Math.pow(y / TOP_HEIGHT, 2.12)), 0.56)
  : Math.sqrt(Math.max(0, 1 - (y / LOWER_DEPTH) ** 2));

function topGeometry() {
  const points: THREE.Vector2[] = [new THREE.Vector2(0.9, 0.05), new THREE.Vector2(0.9, 0.018), new THREE.Vector2(0.965, 0.014), new THREE.Vector2(0.988, 0.022)];
  for (let index = 1; index <= 56; index += 1) {
    const y = TOP_HEIGHT * Math.sin((index / 56) * Math.PI / 2);
    if (y > 0.035) points.push(new THREE.Vector2(index === 56 ? 0 : eggRadius(y), y));
  }
  return new THREE.LatheGeometry(points, 96);
}

function bottomGeometry() {
  const points: THREE.Vector2[] = [new THREE.Vector2(0, FOOT), new THREE.Vector2(eggRadius(FOOT) - 0.05, FOOT)];
  for (let index = 0; index <= 34; index += 1) { const y = mix(FOOT + 0.015, -0.03, index / 34); points.push(new THREE.Vector2(eggRadius(y), y)); }
  points.push(new THREE.Vector2(0.99, -0.014), new THREE.Vector2(0.965, -0.004), new THREE.Vector2(0.925, -0.004), new THREE.Vector2(0.9, -0.016));
  for (let index = 1; index <= 24; index += 1) { const angle = (index / 24) * Math.PI / 2; points.push(new THREE.Vector2(0.895 * Math.cos(angle), -0.03 - 0.86 * Math.sin(angle))); }
  return new THREE.LatheGeometry(points, 96);
}

/** Minute marks for the glaze, drawn once and wrapped round the seam. */
function scaleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 4096; canvas.height = 256;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.textAlign = "center";
  pen.textBaseline = "alphabetic";
  pen.font = '500 104px "Helvetica Neue", Helvetica, Arial, sans-serif';
  for (let minute = 0; minute <= 60; minute += 1) {
    const x = (minute / 60) * 4096, five = minute % 5 === 0;
    pen.fillRect(x - (five ? 5 : 2.5), five ? 176 : 204, five ? 10 : 5, five ? 80 : 52);
    if (five) pen.fillText(String(minute % 60), x, 146);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

const NOISE = /* glsl */`
float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float speck(vec3 p,float size){vec3 i=floor(p),f=fract(p);float d=9.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);float r=hash3(i+g);
    vec3 o=vec3(hash3(i+g+7.),hash3(i+g+19.),hash3(i+g+31.));d=min(d,length(g+o-f)-size*r*r);}
  return d;}
`;

type Uniforms = Record<string, { value: unknown }>;
function patch(material: THREE.MeshPhysicalMaterial, uniforms: Uniforms, head: string, color: string, glow: string, vertexHead = "", vertexBody = "") {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vAt;\n${vertexHead}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvAt=position;\n${vertexBody}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vAt;\n${head}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${color}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${glow}`);
  };
  material.customProgramCacheKey = () => head + color + glow;
  return material;
}

// ---------------------------------------------------------------- the dragon

type DragonParts = Record<string, THREE.BufferGeometry>;
let dragonParts: Promise<DragonParts> | null = null;

function loadDragon(base: string) {
  dragonParts ??= fetch(`${base}/media/dragon/dragon.bin`).then(async (response) => {
    if (!response.ok) throw new Error(`dragon ${response.status}`);
    const buffer = await response.arrayBuffer();
    const length = new DataView(buffer).getUint32(0, true);
    const table = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))) as Record<string, { count: number; indices: number; position: number; normal: number; index: number }>;
    const start = 4 + length;
    return Object.fromEntries(Object.entries(table).map(([name, part]) => {
      const geometry = new THREE.BufferGeometry();
      const packed = new THREE.InterleavedBuffer(new Int16Array(buffer, start + part.position, part.count * 4), 4);
      geometry.setAttribute("position", new THREE.InterleavedBufferAttribute(packed, 3, 0, true));
      geometry.setAttribute("mask", new THREE.InterleavedBufferAttribute(packed, 1, 3, true));
      geometry.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buffer, start + part.normal, part.count * 4), 4), 3, 0, true));
      geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, start + part.index, part.indices), 1));
      return [name, geometry];
    }));
  }).catch((error) => { dragonParts = null; throw error; });
  return dragonParts;
}

function skinMaterial(shared: Uniforms, face = 0) {
  const uniforms: Uniforms = { uFace: { value: face }, uSkin: { value: new THREE.Color() }, uBelly: { value: new THREE.Color() }, ...shared };
  const material = new THREE.MeshPhysicalMaterial({ roughness: 0.52, clearcoat: 0.22, clearcoatRoughness: 0.42, envMapIntensity: 0.75 });
  patch(material, uniforms,
    `varying float vMask;uniform vec3 uSkin,uBelly,uLight;uniform float uPattern,uGlow,uFace;${NOISE}`,
    // Positions are stored at half size, so the pattern reads vAt * 2.
    `vec3 at=vAt*2.;vec3 coat=uSkin;vec3 deep=uSkin*uSkin*.75+uSkin*.12;
     float mark=0.;
     if(uPattern<.5)mark=smoothstep(.35,.62,sin(at.y*15.+abs(at.x)*7.+at.z*6.))*smoothstep(.2,-.12,at.z);
     else if(uPattern<1.5)mark=smoothstep(.04,-.03,speck(at*5.6,.5))*smoothstep(.62,.3,at.z)*1.15;
     else if(uPattern<2.5)mark=smoothstep(.1,.62,at.y-at.z*.35);
     coat=mix(coat,deep,min(mark,1.)*.72);
     float ink=0.;
     if(uFace>.5&&at.z>.3){
       // A small smile with a dip in the middle, and two nostrils.
       float mx=abs(at.x),bow=-.262-.03*cos(mx*11.)+1.5*pow(max(0.,mx-.1),2.);
       float line=length(vec2((at.y-bow)*.9,max(0.,mx-.225)))-mix(.0125,.007,smoothstep(.1,.24,mx));
       float nostril=length(vec2(mx-.105,at.y+.066+(mx-.105)*.3)/vec2(.026,.017))*.02-.02;
       float d=min(line,nostril),w=max(fwidth(d),.004);
       ink=smoothstep(w,-w*.4,d);
       diffuseColor.a=1.;
     }
     diffuseColor.rgb=mix(mix(coat,uBelly,vMask),uSkin*uSkin*.12+vec3(.012,.006,.006),ink*.92);`,
    `float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);
     totalEmissiveRadiance+=mix(diffuseColor.rgb,uLight,.35)*edge*.3;
     if(uPattern>2.5){float spot=smoothstep(.05,-.04,speck(vAt*11.,.36))*(1.-vMask);totalEmissiveRadiance+=uLight*spot*(.35+uGlow*.4);}`,
    "attribute float mask;varying float vMask;", "vMask=mask;");
  return { material, uniforms: uniforms as { uSkin: { value: THREE.Color }; uBelly: { value: THREE.Color } } };
}

function eyeMaterial() {
  const uniforms = { uIris: { value: new THREE.Color() }, uLid: { value: new THREE.Color() }, uLook: { value: new THREE.Vector2() }, uUpper: { value: 1 }, uLower: { value: 0 }, uJoy: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.6 });
  patch(material, uniforms,
    "uniform vec3 uIris,uLid;uniform vec2 uLook;uniform float uUpper,uLower,uJoy;",
    `vec3 dir=normalize(vAt);vec3 gaze=normalize(vec3(uLook,1.));float off=acos(clamp(dot(dir,gaze),-1.,1.));
     float up=dot(dir-gaze*dot(dir,gaze),vec3(0.,1.,0.));
     vec3 iris=mix(uIris*1.25,uIris*.32,smoothstep(-.6,.35,up));
     vec3 eye=mix(vec3(.93,.9,.84),iris,smoothstep(1.3,1.24,off));
     eye=mix(eye,uIris*.12,smoothstep(1.,1.22,off)*smoothstep(1.31,1.22,off));
     eye=mix(eye,vec3(.018,.014,.016),smoothstep(.8,.68,off));
     // Both lids travel to one line: an arch when it is happy, a bowl when it sleeps.
     float seam=mix(-.42+dir.x*dir.x*.5,.24-dir.x*dir.x*.95,uJoy);
     float upper=mix(seam,1.05-dir.x*dir.x*.18,uUpper);
     float lower=mix(-1.1,seam,uLower);
     float lid=max(smoothstep(-.02,.02,dir.y-upper),smoothstep(.02,-.02,dir.y-lower));
     float shut=smoothstep(.12,.0,uUpper);
     float lash=smoothstep(.075,.045,abs(dir.y-seam))*smoothstep(.86,.78,abs(dir.x))*shut;
     float crease=max(smoothstep(.1,.0,abs(dir.y-upper)),smoothstep(.1,.0,abs(dir.y-lower)))*lid;
     diffuseColor.rgb=mix(mix(eye,uLid*(1.-crease*.45*(1.-shut)),lid),uLid*uLid*.1+vec3(.012,.006,.006),lash);
     roughnessFactor=mix(roughnessFactor,.55,lid);`,
    `float shine=smoothstep(.22,.17,length(dir.xy-vec2(-.28,.4)))+.55*smoothstep(.09,.05,length(dir.xy-vec2(.3,-.28)));
     totalEmissiveRadiance+=vec3(1.,.98,.94)*shine*(1.-lid)*.9+eye*(1.-lid)*.12;`);
  // Lids are skin, so they must not keep the wet clear coat.
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-lid;");
  };
  return { material, uniforms };
}

class Dragon {
  root = new THREE.Group();
  head = new THREE.Group();
  body = new THREE.Group();
  private arms: THREE.Group[] = [];
  private wings: THREE.Group[] = [];
  private eyes: THREE.Mesh[] = [];
  private tail = new THREE.Group();
  private horns: THREE.Mesh[] = [];
  private spikes: THREE.Mesh[] = [];
  private shared: Uniforms = { uLight: { value: new THREE.Color() }, uPattern: { value: 0 }, uGlow: { value: 0 } };
  private skin = skinMaterial(this.shared);
  private face = skinMaterial(this.shared, 1);
  private wing = skinMaterial(this.shared);
  private horn = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  private eye = eyeMaterial();
  private eyeGeometry = new THREE.SphereGeometry(1, 40, 28);
  // Poses. `lean` is how far the head follows a hand, `joy` closes the eyes.
  yaw = new Spring(0, 90, 15); pitch = new Spring(0, 90, 15); roll = new Spring(0, 70, 9);
  hop = new Spring(0, 260, 13); squash = new Spring(0, 300, 14); flap = new Spring(0, 120, 9);
  joy = new Spring(0, 120, 20); sleep = new Spring(0, 14, 8); scrunch = new Spring(0, 260, 20);
  private blinkAt = 1.5; private blink = 0; private gaze = new THREE.Vector2();

  constructor(private parts: DragonParts) {
    const add = (name: string, material: THREE.Material, parent: THREE.Object3D, mirror = false) => {
      const mesh = new THREE.Mesh(parts[name], material);
      mesh.scale.set(mirror ? -2 : 2, 2, 2);
      mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    add("body", this.skin.material, this.body);
    add("head", this.face.material, this.head);
    this.head.position.set(0, 0.52, 0.06);
    for (const side of [1, -1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.25, 0.02, 0.5);
      add("arm", this.skin.material, arm, side < 0);
      const wing = new THREE.Group();
      wing.position.set(side * 0.2, 0.0, -0.3);
      add("wing", this.wing.material, wing, side < 0);
      const eye = new THREE.Mesh(this.eyeGeometry, this.eye.material);
      eye.scale.set(0.186, 0.216, 0.14);
      eye.position.set(side * 0.272, 0.075, 0.41);
      eye.rotation.y = side * 0.24;
      const horn = add("hornNub", this.horn, this.head, side < 0);
      horn.position.set(side * 0.27, 0.5, -0.06);
      this.head.add(eye);
      this.eyes.push(eye);
      this.arms.push(arm); this.wings.push(wing); this.horns.push(horn);
      this.body.add(arm, wing);
    }
    add("tail", this.wing.material, this.tail);
    this.tail.position.set(0.2, -0.15, -0.35);
    this.body.add(this.tail);
    [[0.6, 0.02, -0.1], [0.55, -0.24, 0.35], [0.36, -0.44, 0.75]].forEach(([y, z, tilt], index) => {
      const spike = add("spike", this.horn, this.head);
      spike.position.set(0, y - 0.02, z);
      spike.rotation.x = -tilt;
      spike.scale.multiplyScalar(1 - index * 0.14);
      this.spikes.push(spike);
    });
    this.root.add(this.body, this.head);
  }

  dress({ kind, pattern, seed }: DragonLook) {
    const palette = PALETTES[kind];
    // Siblings differ a little: a few degrees of hue, never another species.
    const shift = ((seed % 19) - 9) / 360 * 0.9;
    const tint = (hex: string, target: THREE.Color) => target.set(hex).offsetHSL(shift, 0, ((seed % 7) - 3) * 0.006);
    tint(palette.skin, this.skin.uniforms.uSkin.value);
    tint(palette.belly, this.skin.uniforms.uBelly.value);
    this.face.uniforms.uSkin.value.copy(this.skin.uniforms.uSkin.value);
    this.face.uniforms.uBelly.value.copy(this.skin.uniforms.uBelly.value);
    this.wing.uniforms.uSkin.value.copy(this.skin.uniforms.uSkin.value);
    tint(palette.wing, this.wing.uniforms.uBelly.value);
    this.horn.color.set(palette.horn);
    this.eye.uniforms.uIris.value.set(palette.iris);
    this.eye.uniforms.uLid.value.copy(this.skin.uniforms.uSkin.value).multiplyScalar(0.94);
    (this.shared.uLight.value as THREE.Color).set(palette.light);
    this.shared.uPattern.value = ["stripe", "speckle", "crest", "glow"].indexOf(pattern);
    this.horns.forEach((horn, index) => {
      horn.geometry = this.parts[palette.hornPart];
      horn.scale.set((index ? -2 : 2) * palette.hornScale[0], 2 * palette.hornScale[1], 2 * palette.hornScale[2]);
      horn.position.set((index ? -1 : 1) * (kind === "moon" ? 0.43 : 0.27), kind === "moon" ? 0.25 : 0.49, kind === "moon" ? 0.1 : -0.08);
      horn.rotation.set(0, kind === "moon" ? (index ? 1 : -1) * 0.95 : 0, (index ? 1 : -1) * (kind === "moon" ? 0.05 : 0.22));
    });
    this.spikes.forEach((spike) => { spike.visible = palette.spikes; });
  }

  /** Curled up small, for the shadow inside the shell. */
  curl(time: number) {
    const beat = Math.sin(time * 2.1);
    this.body.position.set(0, 0, 0); this.body.scale.setScalar(1); this.head.scale.setScalar(1);
    this.head.rotation.set(0.42 + Math.sin(time * 0.9) * 0.06, 0, 0);
    this.head.position.set(0, 0.4, 0.2);
    this.wings.forEach((wing, index) => { const side = index ? -1 : 1; wing.rotation.set(0, side * (1.25 + beat * 0.07), side * 0.35); });
    this.arms.forEach((arm) => { arm.position.y = -0.12; arm.scale.setScalar(1); });
    this.tail.rotation.set(0.15, 1.35, 0.05 + Math.sin(time * 1.3) * 0.12);
  }

  /** `low` is how far the dragon has sunk into the shell; the paws and belly must stay inside it. */
  update(dt: number, time: number, look: THREE.Vector2, still: boolean, low = 0) {
    const sleep = this.sleep.step(dt), joy = this.joy.step(dt), hop = this.hop.step(dt), squash = this.squash.step(dt), scrunch = this.scrunch.step(dt), flap = this.flap.step(dt);
    const breath = still ? 0 : Math.sin(time * mix(2.1, 1.15, sleep));
    this.yaw.target = mix(look.x * 0.5, 0.18, sleep);
    this.pitch.target = mix(-look.y * 0.3, 0.42, sleep) + scrunch * -0.22;
    const sway = still ? 0 : Math.sin(time * 0.8) * 0.03;
    this.head.rotation.set(this.pitch.step(dt) + breath * 0.012, this.yaw.step(dt), this.roll.step(dt) + sway + sleep * 0.1);
    this.head.position.set(0, 0.52 + hop * 0.5 + breath * 0.012 - sleep * 0.13 - squash * 0.05, 0.06 + sleep * 0.05);
    this.head.scale.set(1 + squash * 0.07, 1 - squash * 0.09, 1 + squash * 0.05);
    this.body.position.y = hop * 0.35 + low;
    const tuck = smooth(0.04, 0.24, low);
    this.body.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.016);
    this.arms.forEach((arm, index) => {
      const side = index ? -1 : 1;
      arm.position.set(side * mix(0.25, 0.16, tuck), 0.03 - hop * 0.35 - tuck * 0.22, mix(0.5, 0.2, tuck));
      arm.rotation.set(0, side * 0.12, side * -0.04);
      arm.scale.set(1.12, 1.12, 1.2);
    });
    this.wings.forEach((wing, index) => {
      const side = index ? -1 : 1;
      const beat = flap * Math.sin(time * 26) * 0.34;
      wing.scale.setScalar(mix(1, 0.66, tuck));
      wing.rotation.set(-0.12, side * (0.3 + sleep * 0.25 - beat), side * (0.12 - sleep * 0.35 + (still ? 0 : Math.sin(time * 1.4 + 0.5) * 0.035) + beat * 0.6));
    });
    this.tail.rotation.set(0, 0.35 + (still ? 0 : Math.sin(time * mix(1.7, 0.7, sleep)) * 0.16) + joy * Math.sin(time * 9) * 0.22, 0.12);

    if (!still && time > this.blinkAt) { this.blink = 1; this.blinkAt = time + 1.8 + Math.random() * 3.6; }
    this.blink = Math.max(0, this.blink - dt * 7);
    const shut = Math.sin(Math.min(1, this.blink) * Math.PI);
    this.gaze.lerp(look, 1 - Math.exp(-dt * 14));
    this.eye.uniforms.uLook.value.set(this.gaze.x * 0.3, this.gaze.y * 0.24 - sleep * 0.1);
    const wince = smooth(0, 0.8, scrunch), happy = smooth(0.1, 0.85, joy), closed = clamp(Math.max(shut, smooth(0.1, 0.95, sleep), happy, wince));
    this.eye.uniforms.uJoy.value = Math.max(happy, wince * 0.6);
    this.eye.uniforms.uUpper.value = 0.88 * (1 - closed);
    this.eye.uniforms.uLower.value = closed;
    // A closed eye sits back in its socket instead of bulging.
    this.eyes.forEach((eye) => { eye.scale.z = mix(0.14, 0.1, closed); eye.position.z = mix(0.41, 0.395, closed); });
    this.shared.uGlow.value = 0.5 + 0.5 * Math.sin(time * 1.6);
  }

  dispose() {
    [this.skin.material, this.face.material, this.wing.material, this.horn, this.eye.material].forEach((material) => material.dispose());
    this.eyeGeometry.dispose();
  }
}

// ---------------------------------------------------------------- small things in the air

function moteTexture(draw: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff"; pen.translate(32, 32);
  draw(pen);
  return new THREE.CanvasTexture(canvas);
}

const MOTES = {
  heart: (pen: CanvasRenderingContext2D) => { pen.beginPath(); pen.moveTo(0, 22); pen.bezierCurveTo(-34, -2, -20, -28, 0, -11); pen.bezierCurveTo(20, -28, 34, -2, 0, 22); pen.fill(); },
  leaf: (pen: CanvasRenderingContext2D) => { pen.beginPath(); pen.moveTo(-24, 14); pen.quadraticCurveTo(-14, -24, 24, -18); pen.quadraticCurveTo(18, 20, -24, 14); pen.fill(); },
  dot: (pen: CanvasRenderingContext2D) => { const glow = pen.createRadialGradient(0, 0, 0, 0, 0, 28); glow.addColorStop(0, "#fff"); glow.addColorStop(0.35, "rgba(255,255,255,.9)"); glow.addColorStop(1, "rgba(255,255,255,0)"); pen.fillStyle = glow; pen.fillRect(-32, -32, 64, 64); },
  bolt: (pen: CanvasRenderingContext2D) => { pen.beginPath(); [[6, -28], [-16, 4], [-2, 4], [-8, 28], [16, -6], [2, -6]].forEach(([x, y]) => pen.lineTo(x, y)); pen.fill(); },
  star: (pen: CanvasRenderingContext2D) => { pen.beginPath(); for (let index = 0; index < 8; index += 1) { const reach = index % 2 ? 7 : 28; pen.lineTo(Math.sin(index * Math.PI / 4) * reach, -Math.cos(index * Math.PI / 4) * reach); } pen.fill(); },
};
type MoteKind = keyof typeof MOTES;
const SNEEZE: Record<DragonKind, MoteKind> = { moss: "leaf", ember: "dot", moon: "star", storm: "bolt", crystal: "star" };
type Mote = { sprite: THREE.Sprite; velocity: THREE.Vector3; age: number; life: number; size: number; spin: number; lift: number };

// ---------------------------------------------------------------- the stage

export type EggStage = ReturnType<typeof createEggStage>;

export function createEggStage(canvas: HTMLCanvasElement, base: string, still: boolean, onReady: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const owned: Array<{ dispose: () => void }> = [];
  const own = <T extends { dispose: () => void }>(item: T) => { owned.push(item); return item; };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);

  // One window to the left, a warm bounce from the table, a thin cool rim.
  const sky = new Float32Array(64 * 32 * 4);
  for (let y = 0; y < 32; y += 1) for (let x = 0; x < 64; x += 1) {
    const u = x / 64, v = y / 32, at = (y * 64 + x) * 4;
    const window = smooth(0.13, 0.05, Math.abs(u - 0.62)) * smooth(0.2, 0.1, Math.abs(v - 0.72)) * 9;
    const strip = smooth(0.05, 0.02, Math.abs(u - 0.02)) * smooth(0.3, 0.2, Math.abs(v - 0.6)) * 3;
    const lift = mix(0.1, 0.42, smooth(0.35, 0.95, v)), bounce = smooth(0.45, 0.1, v) * 0.2;
    sky[at] = lift + window + strip * 0.8 + bounce * 1.3; sky[at + 1] = lift * 0.95 + window * 0.95 + strip * 0.9 + bounce; sky[at + 2] = lift * 0.9 + window * 0.86 + strip * 1.05 + bounce * 0.7; sky[at + 3] = 1;
  }
  const skyTexture = new THREE.DataTexture(sky, 64, 32, THREE.RGBAFormat, THREE.FloatType);
  skyTexture.mapping = THREE.EquirectangularReflectionMapping;
  skyTexture.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = own(pmrem.fromEquirectangular(skyTexture));
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose(); skyTexture.dispose();

  const key = new THREE.DirectionalLight("#fff1dc", 2.25);
  key.position.set(-2.6, 4.6, 3.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2, near: 1, far: 12 });
  key.shadow.radius = 8; key.shadow.normalBias = 0.03; key.shadow.intensity = 0.72;
  const rim = new THREE.DirectionalLight("#bcd0ff", 1.1);
  rim.position.set(3.4, 2.2, -3.2);
  scene.add(key, rim);

  const table = new THREE.Mesh(own(new THREE.PlaneGeometry(14, 14)), own(new THREE.ShadowMaterial({ opacity: 0.3 })));
  table.rotation.x = -Math.PI / 2; table.position.y = FOOT - 0.002; table.receiveShadow = true;
  const contactTexture = own(moteTexture((pen) => { const soft = pen.createRadialGradient(0, 0, 8, 0, 0, 31); soft.addColorStop(0, "rgba(255,255,255,1)"); soft.addColorStop(0.45, "rgba(255,255,255,.55)"); soft.addColorStop(1, "rgba(255,255,255,0)"); pen.fillStyle = soft; pen.fillRect(-32, -32, 64, 64); }));
  const contact = new THREE.Mesh(own(new THREE.PlaneGeometry(2.5, 2.5)), own(new THREE.MeshBasicMaterial({ map: contactTexture, color: "#120b06", transparent: true, opacity: 0.8, depthWrite: false })));
  contact.rotation.x = -Math.PI / 2; contact.position.y = FOOT + 0.001;
  scene.add(table, contact);

  // The shadow of whoever is inside, drawn small and read back through the shell.
  const shade = own(new THREE.WebGLRenderTarget(256, 256));
  const shell: Uniforms = {
    uCandle: { value: 0 }, uWarm: { value: 0 }, uLight: { value: new THREE.Color("#ffb36b") }, uSpeck: { value: new THREE.Color("#9a6a48") },
    uShade: { value: shade.texture }, uView: { value: new THREE.Vector2(1, 1) }, uInside: { value: 0 },
  };
  const glaze = own(patch(new THREE.MeshPhysicalMaterial({ color: "#e9dac1", roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), shell,
    `uniform float uCandle,uWarm,uInside;uniform vec3 uLight,uSpeck;uniform sampler2D uShade;uniform vec2 uView;${NOISE}`,
    `float fleck=smoothstep(.02,-.035,speck(vAt*vec3(4.6,4.,4.6),.36))*.8+smoothstep(.02,-.04,speck(vAt*11.,.36))*.5;
     fleck*=smoothstep(.98,1.,length(vAt.xz)/max(.001,length(vAt.xz)));
     if(gl_FrontFacing||true)diffuseColor.rgb=mix(diffuseColor.rgb,uSpeck,clamp(fleck,0.,1.)*.85*smoothstep(.3,.42,abs(vAt.y-.02)));
     roughnessFactor+=fleck*.12;
     diffuseColor.rgb*=1.-min(1.,uCandle)*.9;`,
    `float facing=saturate(dot(normal,normalize(vViewPosition)));
     vec2 at=gl_FragCoord.xy/uView;float dark=0.;
     float turn=hash3(vec3(gl_FragCoord.xy,1.))*6.283,sum=0.;
     for(int i=0;i<28;i++){float q=(float(i)+.5)/28.,a=float(i)*2.399+turn,r=.02*sqrt(q),w=exp(-q*1.6);dark+=w*texture2D(uShade,at+vec2(cos(a),sin(a)*uView.x/uView.y)*r).r;sum+=w;}
     dark=smoothstep(.12,.95,dark/sum)*uInside;
     // A shell lit from behind: hot in the middle, blood orange at the edge.
     float lit=pow(facing,1.5)*smoothstep(-1.25,.1,vAt.y);
     vec3 through=mix(vec3(.62,.075,.012),mix(vec3(1.,.36,.07),uLight,.22),lit)*(.3+1.05*lit);
     totalEmissiveRadiance+=through*(uCandle*1.05+uWarm*.55)*mix(vec3(1.),vec3(.2,.085,.05),dark);`));

  const egg = new THREE.Group();
  const top = new THREE.Group();
  const topShell = new THREE.Mesh(own(topGeometry()), glaze);
  const bottomShell = new THREE.Mesh(own(bottomGeometry()), glaze);
  const scale = own(scaleTexture());
  const bandPoints = Array.from({ length: 9 }, (_, index) => { const y = 0.035 + (index / 8) * 0.36; return new THREE.Vector2(eggRadius(y) + 0.0035, y); });
  const band = new THREE.Mesh(own(new THREE.LatheGeometry(bandPoints, 96)), own(new THREE.MeshPhysicalMaterial({ color: "#4a3427", alphaMap: null, map: null, transparent: true, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25, depthWrite: false })));
  // The ink is the alpha of the drawing, so its colour stays in the material.
  (band.material as THREE.MeshPhysicalMaterial).map = scale;
  const collar = new THREE.Mesh(own(new THREE.CylinderGeometry(0.955, 0.955, 0.05, 96, 1, true)), own(new THREE.MeshStandardMaterial({ color: "#b98d4f", metalness: 1, roughness: 0.34, side: THREE.DoubleSide })));
  const markShape = new THREE.Shape([new THREE.Vector2(-0.05, -0.105), new THREE.Vector2(0.05, -0.105), new THREE.Vector2(0, 0)]);
  const mark = new THREE.Mesh(own(new THREE.ExtrudeGeometry(markShape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 3 })), own(new THREE.MeshPhysicalMaterial({ color: "#c8452f", roughness: 0.35, clearcoat: 0.6 })));
  mark.position.set(0, -0.045, 0.992); mark.rotation.x = 0.04;
  [topShell, bottomShell, collar].forEach((mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; });
  top.add(topShell, band);
  egg.add(top, bottomShell, collar, mark);
  scene.add(egg);

  // -------------------------------------------------------------- state
  let dragon: Dragon | null = null;
  let look: DragonLook = { kind: "moss", pattern: "stripe", seed: 9 };
  let mode: "egg" | "hatching" | "out" = "egg";
  let running = false, progress = 0, hatchTime = 0, disposed = false, time = 0, last = 0, frame = 0, lastTouch = 0, nextStir = 4, pokes = 0;
  let onKnock: (() => void) | null = null;
  let onHatched: (() => void) | null = null;
  let onBeat: ((beat: "peek" | "pop") => void) | null = null;
  const beats = new Set<string>();
  const minutes = new Spring(5, 210, 24);
  const candle = new Spring(0, 60, 14);
  const rock = new Spring(0, 260, 7), tip = new Spring(0, 260, 7), press = new Spring(0, 380, 20), rise = new Spring(0, 90, 11);
  const entry = new Spring(still ? 1 : 0, 60, 11); entry.target = 1;
  const pointer = new THREE.Vector2(), gaze = new THREE.Vector2(), idle = new THREE.Vector2();
  let watching = false, glanceAt = 2;
  const knocks: number[] = [];
  const motes: Mote[] = [];
  const textures = new Map<MoteKind, THREE.Texture>();
  const probe = new THREE.Vector3();
  const flat = own(new THREE.MeshBasicMaterial({ color: "#fff" }));
  const inside = new THREE.Scene();
  inside.background = new THREE.Color("#000");
  const nursery = new THREE.Group();
  inside.add(nursery);

  loadDragon(base).then((parts) => {
    if (disposed) return;
    dragon = new Dragon(parts);
    dragon.dress(look);
    scene.add(dragon.root);
    onReady();
  }).catch(() => { if (!disposed) onReady(); /* Without the dragon the egg is still a timer. */ });

  const burst = (kind: MoteKind, count: number, from: THREE.Vector3, color: string, spread: number, lift: number) => {
    if (still) return;
    if (!textures.has(kind)) textures.set(kind, own(moteTexture(MOTES[kind])));
    for (let index = 0; index < count && motes.length < 60; index += 1) {
      const material = new THREE.SpriteMaterial({ map: textures.get(kind), color: new THREE.Color(color).offsetHSL((Math.random() - 0.5) * 0.05, 0, (Math.random() - 0.5) * 0.14), transparent: true, depthWrite: false, rotation: kind === "heart" ? (Math.random() - 0.5) * 0.5 : Math.random() * TAU });
      const sprite = new THREE.Sprite(material);
      sprite.position.copy(from);
      const velocity = new THREE.Vector3((Math.random() - 0.5) * spread, lift * (0.4 + Math.random() * 0.8), spread * 0.5 * Math.random());
      motes.push({ sprite, velocity, age: 0, life: 0.9 + Math.random() * 0.7, size: 0.09 + Math.random() * 0.1, spin: kind === "heart" ? 0 : (Math.random() - 0.5) * 5, lift: kind === "leaf" ? -0.9 : 0.15 });
      scene.add(sprite);
    }
  };

  const nose = () => probe.set(0, -0.08, 0.66).applyMatrix4(dragon!.head.matrixWorld);
  const crown = () => probe.set(0, 0.6, 0.2).applyMatrix4(dragon!.head.matrixWorld);

  function hatchFrame(dt: number) {
    hatchTime += dt;
    const beat = (name: "peek" | "pop") => { if (!beats.has(name)) { beats.add(name); onBeat?.(name); } };
    // Three rocks, a lid lifted just far enough to look out, then the pop.
    if (hatchTime < 0.95) { rock.target = Math.sin(hatchTime * 20) * 0.075 * smooth(0, 0.5, hatchTime); rise.target = -0.75; candle.target = 0.75; }
    else if (hatchTime < 2.3) { beat("peek"); rock.target = 0; candle.target = 0; rise.target = -0.33; }
    else { beat("pop"); rise.target = 0; }
    const lifted = smooth(0.95, 1.3, hatchTime) * 0.5, gone = Math.max(0, hatchTime - 2.3);
    const ride = hatchTime > 0.95 && hatchTime < 2.3 && !still ? Math.sin(hatchTime * 7) * 0.02 : 0;
    top.position.set(gone * 1.1, lifted + ride + gone * 5.4 - gone * gone * 2.2, -gone * 1.2);
    top.rotation.x = -gone * 2.1; top.rotation.z = lifted * 0.14 - gone * 2.6;
    top.visible = gone < 1.1;
    if (gone > 0 && gone - dt <= 0 && dragon) {
      dragon.flap.velocity = 16; dragon.squash.velocity = -6;
      burst(SNEEZE[look.kind], 22, crown(), PALETTES[look.kind].light, 3.4, 2.6);
    }
    if (hatchTime > 3.1) { mode = "out"; lastTouch = time; onHatched?.(); }
  }

  function render(now: number) {
    frame = requestAnimationFrame(render);
    const dt = Math.min(0.15, last ? (now - last) / 1000 : 0.016);
    last = now; time += dt;
    const turned = minutes.step(dt);
    if (mode !== "hatching") { top.rotation.set(0, -turned / 60 * TAU, 0); } else top.rotation.y = -turned / 60 * TAU;

    while (knocks.length && knocks[0] <= time) { knocks.shift(); rock.velocity += (Math.random() < 0.5 ? -1 : 1) * 1.5; tip.velocity -= 0.8; onKnock?.(); }
    if (running && !still && time > nextStir) { rock.velocity += (Math.random() - 0.5) * (0.5 + progress * 1.6); nextStir = time + mix(7, 1.6, progress) * (0.6 + Math.random() * 0.8); }
    if (mode === "hatching") hatchFrame(dt);

    const swing = rock.step(dt), nod = tip.step(dt), squeeze = press.step(dt), shown = entry.step(dt);
    egg.rotation.set(nod * 0.6, 0, swing);
    egg.position.set(-swing * 0.75, 0, 0);
    egg.scale.set(1 + squeeze * 0.02, 1 - squeeze * 0.03, 1 + squeeze * 0.02);
    const pop = mix(0.9, 1, shown);
    scene.scale.setScalar(pop);
    contact.position.x = -swing * 0.15;

    const candling = clamp(candle.step(dt), 0, 1.2);
    shell.uCandle.value = candling;
    shell.uWarm.value = running ? progress * (still ? 0.5 : 0.42 + 0.18 * Math.sin(time * mix(1.6, 4.4, progress))) : 0;
    key.intensity = mix(2.25, 0.7, candling); scene.environmentIntensity = mix(0.62, 0.2, candling);

    // With nobody to watch, it looks around for itself.
    if (!watching && !still && time > glanceAt) { idle.set((Math.random() - 0.5) * 1.3, (Math.random() - 0.4) * 0.6); if (Math.random() < 0.45) idle.set(0, 0); glanceAt = time + 1.4 + Math.random() * 2.6; }
    gaze.lerp(watching ? pointer : idle, 1 - Math.exp(-dt * 9));
    if (dragon) {
      const looksInside = mode === "egg" && (candling > 0.01 || running);
      if (looksInside) {
        dragon.root.visible = true;
        dragon.curl(still ? 0 : time);
        dragon.root.position.set(0, 0, 0); dragon.root.rotation.set(0, 0, 0); dragon.root.scale.setScalar(1);
        nursery.scale.setScalar(mix(0.34, 0.84, Math.pow(progress, 0.7)));
        nursery.rotation.set(0, 1.2 + Math.sin(time * 0.35) * 0.3, 0.15 + swing * 1.5);
        nursery.position.set(0, mix(-0.3, 0.12, progress), 0);
        nursery.add(dragon.root);
        inside.overrideMaterial = flat;
        renderer.setRenderTarget(shade); renderer.render(inside, camera); renderer.setRenderTarget(null);
        scene.add(dragon.root);
        shell.uInside.value = 1;
      } else shell.uInside.value = 0;
      dragon.root.visible = mode !== "egg";
      if (mode !== "egg") {
        if (mode === "out" && !still) dragon.sleep.target = time - lastTouch > 24 ? 1 : 0;
        const height = rise.step(dt);
        dragon.update(dt, time, gaze, still, Math.max(0, -height));
        dragon.root.position.set(egg.position.x, height, 0);
        dragon.root.visible = mode === "out" || hatchTime > 0.93;
        dragon.root.rotation.z = swing;
        if (dragon.sleep.value > 0.8 && Math.random() < dt * 0.5) burst("dot", 1, nose(), PALETTES[look.kind].light, 0.2, 0.4);
      }
    }
    for (let index = motes.length - 1; index >= 0; index -= 1) {
      const mote = motes[index];
      mote.age += dt;
      if (mote.age > mote.life) { scene.remove(mote.sprite); mote.sprite.material.dispose(); motes.splice(index, 1); continue; }
      mote.velocity.multiplyScalar(Math.exp(-dt * 2.4)); mote.velocity.y += mote.lift * dt;
      mote.sprite.position.addScaledVector(mote.velocity, dt);
      mote.sprite.material.rotation += mote.spin * dt;
      const life = mote.age / mote.life;
      mote.sprite.scale.setScalar(mote.size * smooth(0, 0.15, life) * mix(1, 0.6, life));
      mote.sprite.material.opacity = 1 - smooth(0.6, 1, life);
    }
    renderer.render(scene, camera);
  }

  const awake = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else if (!frame && !disposed) { last = 0; frame = requestAnimationFrame(render); } };
  document.addEventListener("visibilitychange", awake);

  return {
    listen(handlers: { knock: () => void; beat: (beat: "peek" | "pop") => void; hatched: () => void }) { onKnock = handlers.knock; onBeat = handlers.beat; onHatched = handlers.hatched; },
    start() { awake(); },
    /** `above` and `below` are the strips the words and buttons need, in CSS pixels. */
    resize(width: number, height: number, above: number, below: number) {
      renderer.setSize(width, height, false);
      const room = Math.max(120, height - above - below);
      camera.aspect = width / height;
      // Fit the egg by height on a short screen, by width on a tall one.
      const reach = Math.max(1.4, 1.36 / (width / room)) * (height / room);
      const distance = reach / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.set(0, 0.24 + distance * 0.2, distance * 0.98);
      camera.lookAt(0, 0.24, 0);
      camera.setViewOffset(width, height, 0, -(above - below) / 2, width, height);
      const ratio = renderer.getPixelRatio();
      (shell.uView.value as THREE.Vector2).set(width * ratio, height * ratio);
    },
    /** The egg's radius in CSS pixels, so a drag moves the shell under the finger. */
    radius() {
      const near = new THREE.Vector3(1, 0, 0).project(camera);
      return near.x * canvas.clientWidth / 2;
    },
    /** Speckles tell you what the egg could hold before it is even started. */
    setMinutes(value: number, instantly = false) {
      if (instantly || still) minutes.snap(value); else minutes.target = value;
      (shell.uSpeck.value as THREE.Color).set(value >= 45 ? "#c39a3f" : value >= 15 ? "#4d6d86" : "#a06a48");
    },
    setRunning(next: boolean) { running = next; },
    setProgress(next: number) { progress = next; },
    setLook(next: DragonLook) { look = next; dragon?.dress(next); (shell.uLight.value as THREE.Color).set(PALETTES[next.kind].light); },
    shut() { mode = "egg"; top.visible = true; top.position.set(0, 0, 0); rise.snap(-0.75); candle.target = 0; rock.target = 0; beats.clear(); if (!still) { press.velocity = 9; tip.velocity = -1.2; } },
    hatch() {
      if (mode !== "egg") return;
      beats.clear(); running = false; mode = "hatching"; hatchTime = still ? 2.95 : 0; rise.snap(still ? 0 : -0.75); rise.target = 0; knocks.length = 0;
    },
    showDragon() { mode = "out"; hatchTime = 9; top.visible = false; candle.snap(0); rock.target = 0; lastTouch = time; if (still) rise.snap(0); else { rise.snap(-0.5); rise.target = 0; } if (dragon) dragon.flap.velocity = 12; },
    candle(on: boolean) { candle.target = on ? 1 : 0; },
    press(on: boolean) { press.target = on ? 1 : 0; },
    /** Knock, and after a beat it knocks back the same number of times. */
    knock() {
      tip.velocity += 1.1; pokes += 1; knocks.length = 0;
      for (let index = 0; index < Math.min(pokes, 5); index += 1) knocks.push(time + 0.7 + index * 0.24);
      window.setTimeout(() => { if (knocks.length === 0) pokes = 0; }, 1000 + pokes * 240);
    },
    look(x: number, y: number) {
      if (dragon && mode === "out") { probe.set(0, 0.1, 0.3).applyMatrix4(dragon.root.matrixWorld).setY(0.6).project(camera); pointer.set(clamp((x - probe.x) * 1.3, -1, 1), clamp((y - probe.y) * 1.3, -1, 1)); }
      watching = true;
    },
    lookAway() { watching = false; idle.set(0, 0); glanceAt = time + 1; },
    /** A small twist back and forth: it turns. */
    nudge() { if (!still) { minutes.velocity = 46; tip.velocity += 0.5; } },
    touch() { lastTouch = time; },
    region(x: number, y: number): StageRegion {
      const unit = new THREE.Vector3(1, 0, 0).project(camera).x;
      const away = (point: THREE.Vector3) => { point.project(camera); return Math.hypot(x - point.x, (y - point.y) / camera.aspect) / unit; };
      if (mode === "out" && dragon) {
        if (away(nose()) < 0.2) return "nose";
        if (away(probe.set(0, 0.1, 0.2).applyMatrix4(dragon.head.matrixWorld)) < 0.78) return "head";
      }
      if (away(probe.set(0, mode === "egg" ? 0.2 : -0.35, 0)) < (mode === "egg" ? 1.3 : 1.05)) return mode === "egg" ? "egg" : "body";
      return null;
    },
    pet(strength: number) {
      if (!dragon) return;
      lastTouch = time;
      dragon.joy.target = 1; dragon.roll.target = clamp(strength, -0.28, 0.28); dragon.squash.target = 0.55;
    },
    unpet() { if (!dragon) return; dragon.joy.target = 0; dragon.roll.target = 0; dragon.squash.target = 0; },
    love() { if (dragon) burst("heart", 3, crown(), "#f2788a", 0.9, 1.3); },
    sneeze() {
      if (!dragon) return;
      lastTouch = time;
      const from = dragon;
      from.scrunch.target = 1; from.pitch.velocity -= 2.4;
      window.setTimeout(() => {
        if (disposed) return;
        from.scrunch.target = 0; from.pitch.velocity += 7; from.hop.velocity += 1.6; from.flap.velocity = 14;
        burst(SNEEZE[look.kind], 14, nose(), PALETTES[look.kind].light, 2.2, 0.9);
      }, 420);
    },
    giggle() { if (!dragon) return; lastTouch = time; dragon.hop.velocity += 2.4; dragon.roll.velocity += (Math.random() < 0.5 ? -1 : 1) * 4; dragon.flap.velocity = 13; dragon.joy.value = 1; },
    /** A portrait for the nest, on a clear background. */
    portrait(portraitLook: DragonLook, size: number) {
      if (!dragon) return null;
      const kept = look, ratio = renderer.getPixelRatio(), viewport = renderer.getSize(new THREE.Vector2());
      const hidden = [egg, table, contact].map((item) => [item, item.visible] as const);
      const state = { visible: dragon.root.visible, position: dragon.root.position.clone(), joy: dragon.joy.value };
      hidden.forEach(([item]) => { item.visible = false; });
      motes.forEach((mote) => { mote.sprite.visible = false; });
      dragon.dress(portraitLook); dragon.root.visible = true; dragon.root.position.set(0, 0, 0); dragon.root.rotation.z = 0;
      const pose = new THREE.Vector2(((portraitLook.seed % 5) - 2) * 0.22, 0.1);
      dragon.yaw.snap(pose.x * 0.5); dragon.pitch.snap(-0.03); dragon.update(0.0001, 0.3, pose, true);
      const lens = new THREE.PerspectiveCamera(20, 1, 0.1, 40);
      lens.position.set(0, 1.05, 7); lens.lookAt(0, 0.58, 0);
      renderer.setPixelRatio(1); renderer.setSize(size, size, false);
      key.intensity = 2.25; scene.environmentIntensity = 0.62; scene.scale.setScalar(1);
      renderer.render(scene, lens);
      const picture = document.createElement("canvas");
      picture.width = picture.height = size;
      picture.getContext("2d")!.drawImage(canvas, 0, 0);
      hidden.forEach(([item, visible]) => { item.visible = visible; });
      motes.forEach((mote) => { mote.sprite.visible = true; });
      dragon.dress(kept); dragon.root.visible = state.visible; dragon.root.position.copy(state.position);
      renderer.setPixelRatio(ratio); renderer.setSize(viewport.x, viewport.y, false);
      renderer.render(scene, camera);
      return picture.toDataURL("image/webp", 0.9);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", awake);
      motes.forEach((mote) => mote.sprite.material.dispose());
      dragon?.dispose();
      owned.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
