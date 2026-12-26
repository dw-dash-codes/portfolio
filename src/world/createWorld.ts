import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createCity, FOG, pathX, STEP, type Uniforms } from "./city";
import { buildShape, createRandom, type ShapeName } from "./shapes";
import { readStages, sampleStages, type Stage } from "./stages";

const FOV = 50;
/** Long enough for the home page; project pages use the start of it. */
const CITY_STOPS = 20;
const MORPH_SECONDS = 1.1;
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = THREE.MathUtils.lerp;

interface Pose {
  position: THREE.Vector3;
  yaw: number;
  pitch: number;
}

/** Resting camera pose for a stop. `hold` is a slow push-in while it is read. */
function stopPose(index: number, hold: number): Pose {
  const z = 8 - index * STEP - hold * 2.6;
  return {
    position: new THREE.Vector3(pathX(z), index === 0 ? 0 : 1.6 + Math.sin(index * 2.1) * 2.4, z),
    yaw: index === 0 ? 0 : Math.sin(index * 1.7) * 0.24,
    pitch: index === 0 ? 0.03 : Math.sin(index * 2.9) * 0.07,
  };
}

function travelPose(index: number, t: number): Pose {
  const a = stopPose(index, 1);
  const b = stopPose(index + 1, 0);
  const e = smooth(t);
  const z = lerp(a.position.z, b.position.z, e);
  const arc = Math.sin(Math.PI * e);
  return {
    position: new THREE.Vector3(pathX(z), lerp(a.position.y, b.position.y, e) + arc * 1.8, z),
    yaw: lerp(a.yaw, b.yaw, e) + arc * (index % 2 ? 0.2 : -0.2),
    pitch: lerp(a.pitch, b.pitch, e) - arc * 0.1,
  };
}

export interface World {
  /** Settles once the shaders are compiled and the first image is drawn. */
  ready: Promise<void>;
  /** Call after a route change, once the new page is in the DOM. */
  refresh(): void;
  /** Where the voxel form sits on screen right now, in CSS pixels. */
  locate(): { x: number; y: number; unit: number };
  dispose(): void;
}

export function createWorld(canvas: HTMLCanvasElement, options: { still: boolean }): World {
  const coarse = window.matchMedia("(max-width: 1023px), (pointer: coarse)").matches;
  const lite = coarse || (navigator.hardwareConcurrency ?? 8) <= 4;
  const count = lite ? 700 : 1250;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: lite,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 160);
  camera.rotation.order = "YXZ";

  const shared: Uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uAccent: { value: new THREE.Color("#d4ff3f") },
    uInk: { value: new THREE.Color("#f2f2f0") },
    uGlow: { value: new THREE.Vector3() },
    uFogLow: { value: new THREE.Color("#0c0c0c") },
    uFogMid: { value: new THREE.Color("#262f10") },
    uFogTop: { value: new THREE.Color("#13170c") },
  };

  let stages = readStages(window.innerHeight);
  const city = createCity(CITY_STOPS, lite, shared);
  scene.add(city.group);

  // Sky, drawn as a full-screen triangle behind everything.
  const skyGeometry = new THREE.BufferGeometry();
  skyGeometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: shared,
    depthTest: false,
    depthWrite: false,
    vertexShader: `void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    // three only expands #include at the start of a line.
    fragmentShader: `${FOG}
      void main() {
        gl_FragColor = vec4(skyColor(), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  // Voxels: one instanced mesh that morphs between shapes on the GPU.
  const cache = new Map<ShapeName, Float32Array>();
  const shapeOf = (name: ShapeName) => {
    let data = cache.get(name);
    if (!data) cache.set(name, (data = buildShape(name, count)));
    return data;
  };
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const voxelGeometry = new THREE.InstancedBufferGeometry();
  voxelGeometry.index = cube.index;
  voxelGeometry.setAttribute("position", cube.getAttribute("position"));
  voxelGeometry.setAttribute("normal", cube.getAttribute("normal"));
  voxelGeometry.instanceCount = count;
  const from = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  const to = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  const random = createRandom(5);
  const seeds = new Float32Array(count * 4).map(() => random());
  voxelGeometry.setAttribute("aFrom", from);
  voxelGeometry.setAttribute("aTo", to);
  voxelGeometry.setAttribute("aRand", new THREE.InstancedBufferAttribute(seeds, 4));

  const voxelUniforms: Uniforms = {
    ...shared,
    uMix: { value: 0 },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
  };
  const voxelMaterial = new THREE.ShaderMaterial({
    uniforms: voxelUniforms,
    vertexShader: /* glsl */ `
      attribute vec4 aFrom;
      attribute vec4 aTo;
      attribute vec4 aRand;
      uniform float uMix;
      uniform float uTime;
      uniform vec3 uPointer;
      varying vec3 vNormalW;
      varying vec3 vWorld;
      varying float vTone;
      varying float vHeat;
      mat3 spin(vec3 axis, float a) {
        float s = sin(a), c = cos(a), o = 1.0 - c;
        return mat3(
          o*axis.x*axis.x+c, o*axis.x*axis.y+axis.z*s, o*axis.x*axis.z-axis.y*s,
          o*axis.x*axis.y-axis.z*s, o*axis.y*axis.y+c, o*axis.y*axis.z+axis.x*s,
          o*axis.x*axis.z+axis.y*s, o*axis.y*axis.z-axis.x*s, o*axis.z*axis.z+c);
      }
      void main() {
        float t = clamp(uMix * 1.5 - aRand.x * 0.5, 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        float loose = sin(t * 3.14159);
        vec3 p = mix(aFrom.xyz, aTo.xyz, t);
        p += (aRand.yzw - 0.5) * loose * 2.6;
        p += sin(uTime * 0.9 + aRand.yzw * 6.283) * 0.014;

        vec2 away = p.xy - uPointer.xy;
        float dist = length(away);
        float push = smoothstep(0.75, 0.0, dist);
        p.xy += away / max(dist, 0.001) * push * 0.34;
        p.z += (aRand.w - 0.3) * push * 1.1;

        mat3 r = spin(normalize(aRand.yzw - 0.5 + 0.001), loose * 5.0 + push * 2.4 + (aRand.y - 0.5) * 0.22);
        float size = 0.088 * (0.78 + aRand.z * 0.4);
        vec4 w = modelMatrix * vec4(p + r * position * size, 1.0);
        vWorld = w.xyz;
        vNormalW = normalize(mat3(modelMatrix) * r * normal);
        vTone = mix(aFrom.w, aTo.w, t);
        float wave = sin(p.x * 2.1 + uTime * 0.7) * sin(p.y * 2.6 - uTime * 0.5 + 1.3);
        vHeat = smoothstep(0.45, 1.0, wave) * 0.7 + push * 0.8 + loose * 0.35 + step(0.95, aRand.x) * 0.7;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      uniform vec3 uInk;
      varying vec3 vNormalW;
      varying vec3 vWorld;
      varying float vTone;
      varying float vHeat;
      ${FOG}
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(cameraPosition - vWorld);
        float key = max(dot(n, normalize(vec3(0.5, 0.7, 0.6))), 0.0);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 2.0);
        vec3 base = mix(uInk, uAccent, vTone);
        vec3 c = base * (0.16 + key * 0.62 + fres * 0.2);
        c += base * vHeat * mix(0.22, 1.0, vTone);
        gl_FragColor = vec4(applyFog(c, distance(cameraPosition, vWorld) * 0.7), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const voxels = new THREE.Mesh(voxelGeometry, voxelMaterial);
  voxels.frustumCulled = false;
  scene.add(voxels);

  // Bloom is the first thing dropped when a device cannot keep up.
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  if (!lite) {
    composer = new EffectComposer(renderer);
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.72);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  /**
   * Compiles every shader in the background. Left to the first render, the
   * driver would block the page for hundreds of milliseconds.
   */
  const warmUp = async () => {
    const jobs: Promise<unknown>[] = [];
    if (composer && bloom) {
      // Programs depend on the target they draw into, so compile against it.
      renderer.setRenderTarget(composer.renderTarget1);
      const quads = new THREE.Scene();
      const effects = [
        bloom.materialHighPassFilter,
        ...bloom.separableBlurMaterials,
        bloom.compositeMaterial,
        bloom.blendMaterial,
      ];
      effects.forEach((material) => quads.add(new THREE.Mesh(skyGeometry, material)));
      jobs.push(renderer.compileAsync(scene, camera), renderer.compileAsync(quads, camera));
      renderer.setRenderTarget(null);
    } else {
      jobs.push(renderer.compileAsync(scene, camera));
    }
    await Promise.all(jobs);
  };
  let ratio = Math.min(window.devicePixelRatio || 1, 1.5);

  const resize = () => {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer?.setPixelRatio(ratio);
    composer?.setSize(width, height);
    renderer.getDrawingBufferSize(shared.uRes.value);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const measure = () => {
    const next = readStages(window.innerHeight);
    if (next.length) stages = next;
  };

  const shown = { a: "" as ShapeName | "", b: "" as ShapeName | "" };
  const showShapes = (a: ShapeName, b: ShapeName) => {
    if (shown.a !== a) {
      (from.array as Float32Array).set(shapeOf(a));
      from.needsUpdate = true;
      shown.a = a;
    }
    if (shown.b !== b) {
      (to.array as Float32Array).set(shapeOf(b));
      to.needsUpdate = true;
      shown.b = b;
    }
  };

  // Between stages the morph follows the scroll. While resting on one, a page
  // can change data-shape (a hovered service, a slider) and it plays on a clock.
  const morph = { settled: "" as ShapeName | "", target: "" as ShapeName | "", t: 0 };
  const morphAtRest = (wanted: ShapeName, dt: number) => {
    if (!morph.settled) morph.settled = wanted;
    if (!morph.target && wanted !== morph.settled) {
      morph.target = wanted;
      morph.t = 0;
    }
    if (morph.target) {
      // Hurry through if the reader has already moved on to another shape.
      morph.t += (dt / MORPH_SECONDS) * (morph.target === wanted ? 1 : 2.5);
      if (morph.t >= 1) {
        morph.settled = morph.target;
        morph.target = "";
      }
    }
    showShapes(morph.settled, morph.target || morph.settled);
    voxelUniforms.uMix.value = morph.target ? morph.t : 0;
  };

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  /** Where the emblem rests for a stop: beside the text, whatever the aspect. */
  const restingPlace = (index: number, stage: Stage, out: THREE.Vector3) => {
    const pose = stopPose(index, 0.5);
    euler.set(pose.pitch, pose.yaw, 0);
    forward.set(0, 0, -1).applyEuler(euler);
    right.set(1, 0, 0).applyEuler(euler);
    up.set(0, 1, 0).applyEuler(euler);
    const distance = 8.2;
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * distance;
    const halfWidth = Math.min(halfHeight * camera.aspect, halfHeight * 1.9);
    const narrow = camera.aspect < 1;
    return out
      .copy(pose.position)
      .addScaledVector(forward, distance)
      .addScaledVector(right, narrow ? 0 : stage.side * halfWidth * 0.5)
      .addScaledVector(up, (narrow ? Math.max(stage.lift, 0.25) : stage.lift) * halfHeight);
  };

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, active: false };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
    pointer.active = true;
  };
  const onLeave = () => (pointer.active = false);

  const placeA = new THREE.Vector3();
  const placeB = new THREE.Vector3();
  const plane = new THREE.Plane();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  let scroll = window.scrollY;

  const update = (time: number, dt: number) => {
    // Lenis already eases the page; this only takes the edge off keyboard jumps.
    // Real jumps (a route change, a deep link) cut straight to the destination.
    const jumped = Math.abs(window.scrollY - scroll) > window.innerHeight * 2.5;
    if (options.still) scroll = 0;
    else scroll = jumped ? window.scrollY : THREE.MathUtils.damp(scroll, window.scrollY, 9, dt);
    if (!stages.length) return;
    const s = sampleStages(stages, scroll);
    const a = stages[s.index];
    const b = stages[s.next];
    const travelling = s.next !== s.index;
    const pose = travelling ? travelPose(s.index, s.travel) : stopPose(s.index, s.hold);
    const e = smooth(s.travel);

    pointer.sx = THREE.MathUtils.damp(pointer.sx, pointer.active ? pointer.x : 0, 3.5, dt);
    pointer.sy = THREE.MathUtils.damp(pointer.sy, pointer.active ? pointer.y : 0, 3.5, dt);
    camera.position.copy(pose.position);
    camera.position.x += pointer.sx * 0.45;
    camera.position.y += pointer.sy * 0.25;
    camera.rotation.set(pose.pitch + pointer.sy * 0.018, pose.yaw - pointer.sx * 0.03, 0);
    camera.updateMatrixWorld();

    const live = (stage: Stage) => (stage.el.dataset.shape as ShapeName) ?? stage.shape;
    if (travelling) {
      showShapes(live(a), live(b));
      voxelUniforms.uMix.value = s.travel;
      morph.settled = s.travel > 0.5 ? live(b) : live(a);
      morph.target = "";
    } else {
      morphAtRest(live(a), dt);
    }
    restingPlace(s.index, a, placeA);
    if (travelling) placeA.lerp(restingPlace(s.next, b, placeB), e);
    voxels.position.copy(placeA);
    const narrow = camera.aspect < 1 ? 0.62 : 1;
    voxels.scale.setScalar(lerp(a.scale, b.scale, e) * narrow);
    voxels.rotation.set(
      -pointer.sy * 0.16 + 0.06,
      pose.yaw + Math.sin(time * 0.35) * 0.26 + pointer.sx * 0.35,
      0
    );
    voxels.updateMatrixWorld();

    if (pointer.active) {
      ndc.set(pointer.x, pointer.y);
      ray.setFromCamera(ndc, camera);
      camera.getWorldDirection(forward);
      plane.setFromNormalAndCoplanarPoint(forward, voxels.position);
      if (ray.ray.intersectPlane(plane, hit)) {
        voxelUniforms.uPointer.value.copy(voxels.worldToLocal(hit));
      }
    } else {
      voxelUniforms.uPointer.value.set(99, 99, 0);
    }

    shared.uGlow.value.copy(voxels.position);
    shared.uTime.value = time;
    canvas.style.opacity = String(lerp(a.dim, b.dim, e));
  };

  const render = () => (composer ? composer.render() : renderer.render(scene, camera));

  // Step quality down if frames stay slow, never back up, so it cannot flicker.
  let slow = 0;
  const watchFrameRate = (dt: number) => {
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 2);
    if (slow < 50) return;
    slow = 0;
    if (ratio > 1) {
      ratio = 1;
    } else if (composer) {
      bloom?.dispose();
      composer.dispose();
      composer = null;
      bloom = null;
    } else if (ratio > 0.75) {
      ratio = 0.75;
    } else {
      return;
    }
    resize();
  };

  let frame = 0;
  let last = performance.now();
  let time = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(raw, 0.05);
    time += dt;
    update(time, dt);
    render();
    // Long gaps are tab switches, not slow frames.
    if (raw < 0.25) watchFrameRate(raw);
  };

  let warm = false;
  let disposed = false;
  const refresh = () => {
    resize();
    measure();
    if (options.still && warm) {
      update(0, 1);
      render();
    }
  };
  const observer = new ResizeObserver(measure);
  observer.observe(document.body);
  window.addEventListener("resize", refresh);
  refresh();

  // With reduced motion the scene holds one frame and only dims behind text.
  const dimOnly = () => {
    if (!stages.length) return;
    const s = sampleStages(stages, window.scrollY);
    canvas.style.opacity = String(lerp(stages[s.index].dim, stages[s.next].dim, s.travel));
  };
  if (options.still) {
    window.addEventListener("scroll", dimOnly, { passive: true });
  } else {
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
  }

  const ready = warmUp()
    .catch(() => undefined) // Then the first render compiles whatever is missing.
    .then(
      () =>
        new Promise<void>((resolve) => {
          if (disposed) return;
          warm = true;
          update(0, options.still ? 1 : 0);
          render();
          last = performance.now();
          if (!options.still) frame = requestAnimationFrame(loop);
          requestAnimationFrame(() => resolve());
        })
    );

  return {
    ready,
    refresh() {
      stages = readStages(window.innerHeight);
      scroll = window.scrollY;
      morph.settled = "";
      morph.target = "";
      if (!options.still || !warm) return;
      update(0, 1);
      render();
      dimOnly();
    },
    locate() {
      const { innerWidth: w, innerHeight: h } = window;
      const depth = voxels.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const spot = voxels.position.clone().project(camera);
      return {
        x: ((spot.x + 1) / 2) * w,
        y: ((1 - spot.y) / 2) * h,
        unit: ((h / 2) * voxels.scale.x) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * -depth),
      };
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", dimOnly);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      city.dispose();
      [skyGeometry, skyMaterial, cube, voxelGeometry, voxelMaterial].forEach((d) => d.dispose());
      bloom?.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}
