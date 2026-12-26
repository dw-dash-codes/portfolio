import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createRandom } from "./shapes";

export const FLOOR = -7;
export const STEP = 13;

/** The corridor the camera flies down. Towers are planted clear of it. */
export const pathX = (z: number) => Math.sin(z * 0.045) * 6;

export type Uniforms = Record<string, THREE.IUniform>;

/** Fog doubles as the sky: both are a function of screen height. */
export const FOG = /* glsl */ `
  uniform vec2 uRes;
  uniform vec3 uFogLow;
  uniform vec3 uFogMid;
  uniform vec3 uFogTop;
  vec3 skyColor() {
    float y = gl_FragCoord.y / uRes.y;
    float x = gl_FragCoord.x / uRes.x - 0.5;
    vec3 c = mix(uFogLow, uFogMid, smoothstep(0.12, 0.55, y));
    c = mix(c, uFogTop, smoothstep(0.55, 1.05, y));
    return mix(c, uFogLow, smoothstep(0.25, 0.75, abs(x)) * 0.45);
  }
  vec3 applyFog(vec3 c, float d) {
    return mix(c, skyColor(), 1.0 - exp(-pow(d * 0.021, 1.7)));
  }
`;

const OUTPUT = /* glsl */ `#include <colorspace_fragment>`;

function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.deleteAttribute("uv");
  g.translate(x, y, z);
  return g;
}

/** A flat strip on a tower face. `t` runs along the path so light can travel. */
function strip(
  a: [number, number],
  b: [number, number],
  width: number,
  t0: number,
  t1: number,
  place: THREE.Matrix4
) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * width * 0.5;
  const ny = (dx / len) * width * 0.5;
  const ex = (dx / len) * width * 0.4;
  const ey = (dy / len) * width * 0.4;
  const p = [
    [a[0] + nx - ex, a[1] + ny - ey],
    [a[0] - nx - ex, a[1] - ny - ey],
    [b[0] - nx + ex, b[1] - ny + ey],
    [b[0] + nx + ex, b[1] + ny + ey],
  ];
  const order = [0, 1, 2, 0, 2, 3];
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(order.flatMap((i) => [p[i][0], p[i][1], 0]), 3)
  );
  const ts = [t0, t0, t1, t1];
  g.setAttribute("aT", new THREE.Float32BufferAttribute(order.map((i) => ts[i]), 1));
  g.applyMatrix4(place);
  return g;
}

/** One server tower: stacked blocks, rack fins, circuit traces and status LEDs. */
function buildTower(seed: number) {
  const random = createRandom(seed);
  const w = 3.4 + random() * 1.8;
  const d = 3.4 + random() * 1.6;
  const h = 22 + random() * 14;
  const solid: THREE.BufferGeometry[] = [];
  const light: THREE.BufferGeometry[] = [];

  solid.push(box(w * 0.86, h, d * 0.86, 0, h / 2, 0));
  let y = 0;
  while (y < h - 2) {
    const block = 2.2 + random() * 5;
    const top = Math.min(h, y + block);
    solid.push(box(w, top - y - 0.22, d, 0, (y + top) / 2, 0));
    y = top;
  }
  solid.push(box(w * 0.55, 3 + random() * 3, d * 0.55, w * 0.14, h + 1.4, 0));
  for (let i = 0; i < 9; i++) {
    const side = random() > 0.5 ? 1 : -1;
    const fy = 1 + random() * (h - 3);
    solid.push(box(w * (0.2 + random() * 0.35), 0.24, d + 0.5, side * w * 0.36, fy, 0));
  }

  const faces = [
    { angle: 0, half: d / 2, width: w },
    { angle: Math.PI / 2, half: w / 2, width: d },
    { angle: Math.PI, half: d / 2, width: w },
    { angle: -Math.PI / 2, half: w / 2, width: d },
  ];
  for (const face of faces) {
    const place = new THREE.Matrix4()
      .makeRotationY(face.angle)
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, face.half + 0.03));
    const limit = face.width * 0.4;

    // Circuit trace: climb, jog at 45 degrees, climb.
    for (let n = 0; n < 2; n++) {
      let x = (n === 0 ? -1 : 1) * face.width * (0.12 + random() * 0.22);
      let ty = random() * 3;
      let t = random() * 10;
      const stop = h * (0.55 + random() * 0.4);
      while (ty < stop) {
        const rise = 1.5 + random() * 4;
        light.push(strip([x, ty], [x, ty + rise], 0.075, t, t + rise, place));
        ty += rise;
        t += rise;
        const jog = Math.max(-limit, Math.min(limit, x + (random() - 0.5) * 2.4)) - x;
        const run = Math.abs(jog);
        light.push(strip([x, ty], [x + jog, ty + run], 0.075, t, t + run * 1.41, place));
        x += jog;
        ty += run;
        t += run * 1.41;
      }
      light.push(strip([x - 0.13, ty], [x + 0.13, ty], 0.26, t, t, place));
    }

    // Status LEDs. A negative t tells the shader to blink instead of travel.
    for (let bank = 0; bank < 3; bank++) {
      const bx = (random() - 0.5) * face.width * 0.5;
      const by = 3 + random() * (h - 8);
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 3; c++) {
          if (random() < 0.3) continue;
          const lx = bx + c * 0.24;
          const ly = by + r * 0.3;
          const id = -1 - random() * 40;
          light.push(strip([lx, ly], [lx + 0.1, ly], 0.07, id, id, place));
        }
    }
  }
  return { solid: mergeGeometries(solid)!, light: mergeGeometries(light)! };
}

export function createCity(stops: number, lite: boolean, shared: Uniforms) {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const random = createRandom(2026);
  const variants = lite ? 3 : 5;
  const near = 26;
  const far = -(stops * STEP + 70);

  const towerMaterial = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorld;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec4 w = m * vec4(position, 1.0);
        vWorld = w.xyz;
        vNormalW = normalize(mat3(m) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      uniform vec3 uGlow;
      varying vec3 vNormalW;
      varying vec3 vWorld;
      ${FOG}
      void main() {
        vec3 n = normalize(vNormalW);
        float key = max(dot(n, normalize(vec3(0.55, 0.45, 0.7))), 0.0);
        float rim = max(dot(n, normalize(vec3(-0.8, 0.1, 0.3))), 0.0);
        vec3 c = vec3(0.006, 0.007, 0.005) + uAccent * (key * 0.05 + rim * 0.012);
        c *= mix(0.18, 1.3, smoothstep(-6.0, 18.0, vWorld.y));
        // The emblem lights the towers it flies past.
        vec3 toGlow = uGlow - vWorld;
        float gd = length(toGlow);
        c += uAccent * max(dot(n, toGlow / gd), 0.0) * 0.42 / (1.0 + gd * gd * 0.1);
        gl_FragColor = vec4(applyFog(c, distance(cameraPosition, vWorld)), 1.0);
        ${OUTPUT}
      }`,
  });

  const lightMaterial = new THREE.ShaderMaterial({
    uniforms: shared,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aT;
      varying float vT;
      varying vec3 vWorld;
      varying float vSeed;
      void main() {
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vT = aT;
        vSeed = fract(instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.13);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      uniform float uTime;
      varying float vT;
      varying vec3 vWorld;
      varying float vSeed;
      ${FOG}
      void main() {
        float glow;
        if (vT < 0.0) {
          glow = 0.25 + 1.1 * step(0.35, fract(sin(floor(uTime * 1.5 + vT) + vT * 91.7 + vSeed * 50.0) * 43.7));
        } else {
          float head = fract(vT * 0.055 - uTime * 0.16 + vSeed);
          glow = 0.42 + 2.6 * pow(head, 14.0);
        }
        vec3 c = uAccent * glow;
        gl_FragColor = vec4(applyFog(c, distance(cameraPosition, vWorld)), 1.0);
        ${OUTPUT}
      }`,
  });
  disposables.push(towerMaterial, lightMaterial);

  const slots: THREE.Matrix4[][] = Array.from({ length: variants }, () => []);
  const plant = (x: number, z: number) => {
    const s = 0.85 + random() * 0.5;
    const turn = Math.floor(random() * 4) * (Math.PI / 2) + (random() - 0.5) * 0.35;
    slots[Math.floor(random() * variants)].push(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, FLOOR - random() * 3, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn),
        new THREE.Vector3(s, s, s)
      )
    );
  };
  for (let z = near; z > far; z -= lite ? 9 : 6.5) {
    for (const side of [-1, 1]) {
      plant(pathX(z) + side * (12 + random() * 5), z + random() * 3);
      if (random() > 0.25) plant(pathX(z) + side * (23 + random() * 18), z + random() * 6);
    }
  }

  slots.forEach((matrices, i) => {
    if (!matrices.length) return;
    const tower = buildTower(100 + i * 17);
    for (const [geometry, material] of [
      [tower.solid, towerMaterial],
      [tower.light, lightMaterial],
    ] as const) {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((m, n) => mesh.setMatrixAt(n, m));
      // Instances span the whole city, so per-mesh culling never helps.
      mesh.frustumCulled = false;
      group.add(mesh);
      disposables.push(geometry, mesh);
    }
  });

  // Floor: a circuit grid that fades with distance.
  const floorGeometry = new THREE.PlaneGeometry(260, near - far + 140).rotateX(-Math.PI / 2);
  const floorMaterial = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      uniform vec3 uGlow;
      varying vec3 vWorld;
      ${FOG}
      float grid(vec2 p, float width) {
        vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        return 1.0 - min(min(g.x, g.y) / width, 1.0);
      }
      void main() {
        float d = distance(cameraPosition, vWorld);
        float fade = exp(-d * 0.035);
        vec3 c = vec3(0.004, 0.005, 0.003);
        c += uAccent * grid(vWorld.xz * 0.35, 1.2) * 0.09 * fade;
        vec2 toGlow = vWorld.xz - uGlow.xz;
        c += uAccent * 0.22 * exp(-dot(toGlow, toGlow) * 0.035);
        gl_FragColor = vec4(applyFog(c, d), 1.0);
        ${OUTPUT}
      }`,
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.position.set(0, FLOOR, (near + far) / 2);
  group.add(floor);
  disposables.push(floorGeometry, floorMaterial);

  // Dust in the air.
  const dustCount = lite ? 260 : 800;
  const dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const z = near + random() * (far - near);
    dust.set([pathX(z) + (random() - 0.5) * 34, FLOOR + random() * 20, z], i * 3);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustMaterial = new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uRes;
      varying float vFade;
      varying float vTone;
      void main() {
        vec3 p = position;
        float s = fract(p.x * 12.7 + p.z * 3.1);
        p.x += sin(uTime * 0.25 + s * 40.0) * 0.7;
        p.y += sin(uTime * 0.18 + s * 90.0) * 0.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vFade = smoothstep(42.0, 8.0, -mv.z) * smoothstep(0.6, 2.0, -mv.z);
        vTone = s;
        gl_PointSize = clamp((0.04 + s * 0.06) * uRes.y / -mv.z, 1.0, 14.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      varying float vFade;
      varying float vTone;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        vec3 c = mix(uAccent, vec3(0.9), step(0.7, vTone));
        gl_FragColor = vec4(c, a * a * vFade * 0.75);
        ${OUTPUT}
      }`,
  });
  const points = new THREE.Points(dustGeometry, dustMaterial);
  points.frustumCulled = false;
  group.add(points);
  disposables.push(dustGeometry, dustMaterial);

  return { group, dispose: () => disposables.forEach((item) => item.dispose()) };
}
