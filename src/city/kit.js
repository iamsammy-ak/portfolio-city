// The construction kit. Districts describe what they contain (buildings, street
// lights, trees, props) and the kit turns the whole city into a handful of draw
// calls: one instanced mesh for every building, one per repeated prop, and one
// merged mesh per shared material for everything else.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { glowTexture } from './text.js'

export const COLORS = {
  sky: 0x03050c,
  haze: 0x0f1a33,
  ground: 0x070a12,
  amber: 0xffb347,
  cyan: 0x35e0ff,
}

function shared() {
  const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra })
  const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra })
  return {
    asphalt: lambert(0x10141f, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    paving: lambert(0x1a2134, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }),
    lawn: lambert(0x0e2a24, { polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 }),
    plaza: lambert(0x222a40, { polygonOffset: true, polygonOffsetFactor: 0.5, polygonOffsetUnits: 0.5 }),
    concrete: lambert(0x232b42),
    stone: lambert(0x39425c),
    dark: lambert(0x0d111d),
    steel: lambert(0x333d55),
    gold: new THREE.MeshPhongMaterial({ color: 0xe0a53a, emissive: 0x6b4208, shininess: 90, specular: 0xfff0c0 }),
    silver: new THREE.MeshPhongMaterial({ color: 0xb9c4d6, emissive: 0x2a3344, shininess: 90, specular: 0xffffff }),
    amber: basic(COLORS.amber),
    cyan: basic(COLORS.cyan),
    warm: basic(0xffe2b0),
    dimWarm: basic(0x8a6a3c),
    line: basic(0x9aa3b5, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    lineCyan: basic(0x1f8ea3, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  }
}

// One shader lights every building. Windows are generated from the size of each
// instance, so a single unit box can become a low hall or a 100 m tower without
// stretching anything.
function buildingMaterial() {
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uWallA: { value: new THREE.Color(0x0a0e1a) },
        uWallB: { value: new THREE.Color(0x161d31) },
        uWarm: { value: new THREE.Color(0xffc670) },
        uCool: { value: new THREE.Color(0x8fe6ff) },
        uGlass: { value: new THREE.Color(0x0c1626) },
        uStreet: { value: new THREE.Color(0x3a2a14) },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute vec4 aParams;
      varying vec3 vLocal;
      flat varying vec3 vSize;
      varying vec3 vNrm;
      flat varying vec4 vParams;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec3 scale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vLocal = position * scale;
        vSize = scale;
        vNrm = normal;
        vParams = aParams;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uWallA;
      uniform vec3 uWallB;
      uniform vec3 uWarm;
      uniform vec3 uCool;
      uniform vec3 uGlass;
      uniform vec3 uStreet;
      varying vec3 vLocal;
      flat varying vec3 vSize;
      varying vec3 vNrm;
      flat varying vec4 vParams;
      #include <common>
      #include <fog_pars_fragment>

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        float seed = vParams.x;
        float style = vParams.y;
        float litRatio = vParams.z;
        float tint = vParams.w;
        vec3 wall = mix(uWallA, uWallB, hash(vec2(seed, 1.7)));

        // Wall coordinates and their screen-space derivatives are computed for every
        // fragment, outside any branch, so the derivatives are always defined.
        bool sideX = abs(vNrm.x) > 0.5;
        float face = sideX ? (vNrm.x > 0.0 ? 1.0 : 2.0) : (vNrm.z > 0.0 ? 3.0 : 4.0);
        float width = sideX ? vSize.z : vSize.x;
        float u = (sideX ? vLocal.z : vLocal.x) + width * 0.5;
        float v = vLocal.y;
        vec2 cell = style < 0.5 ? vec2(3.0, 3.4) : (style < 1.5 ? vec2(5.0, 3.6) : vec2(2.4, 4.4));
        vec2 margin = style < 0.5 ? vec2(0.24, 0.27) : (style < 1.5 ? vec2(0.03, 0.3) : vec2(0.2, 0.08));
        float columns = max(1.0, floor(width / cell.x + 0.01));
        vec2 g = vec2(u / (width / columns), v / cell.y);
        vec2 fw = vec2(length(vec2(dFdx(g.x), dFdy(g.x))), length(vec2(dFdx(g.y), dFdy(g.y))));
        vec2 id = floor(g);
        vec2 f = fract(g);

        float mx = smoothstep(margin.x - fw.x, margin.x + fw.x, f.x) * (1.0 - smoothstep(1.0 - margin.x - fw.x, 1.0 - margin.x + fw.x, f.x));
        float my = smoothstep(margin.y - fw.y, margin.y + fw.y, f.y) * (1.0 - smoothstep(1.0 - margin.y - fw.y, 1.0 - margin.y + fw.y, f.y));
        float mask = mx * my;

        float rnd = hash(id + vec2(seed * 13.1 + face * 7.3, seed * 3.7));
        float rowRnd = hash(vec2(id.y * 1.7 + face, seed * 5.1));
        float colRnd = hash(vec2(id.x * 2.3 + face, seed));
        float pick = style > 0.5 && style < 1.5 ? mix(rnd, rowRnd, 0.65) : (style > 1.5 ? mix(rnd, colRnd, 0.55) : rnd);
        float lit = step(1.0 - litRatio, pick);
        float bright = 0.35 + 0.65 * hash(id * 1.31 + seed);
        float coolChance = tint < 0.5 ? 0.1 : (tint < 1.5 ? 0.5 : 0.92);
        vec3 lightCol = mix(uWarm, uCool, step(1.0 - coolChance, hash(id * 2.7 + seed + 3.0)));

        // No windows on the ground floor, on the parapet or on blank (style 3) boxes.
        float usable = step(1.0, id.y) * step(v, vSize.y - 1.0) * step(style, 2.5);
        mask *= usable;

        // Far away the grid is finer than a pixel: fade to its average so it does not shimmer.
        float blur = smoothstep(0.25, 0.7, max(fw.x, fw.y));
        float coverage = (1.0 - 2.0 * margin.x) * (1.0 - 2.0 * margin.y);
        vec3 sharp = mix(wall, mix(uGlass, lightCol * bright, lit), mask);
        vec3 soft = mix(wall, mix(uGlass, mix(uWarm, uCool, coolChance) * 0.62, litRatio), coverage * usable);
        vec3 side = mix(sharp, soft, blur);
        side *= 0.82 + 0.18 * dot(vNrm, normalize(vec3(-0.45, 0.0, 0.6)));
        // Street light spilling on to the lowest floors.
        side += uStreet * exp(-v * 0.22) * 0.55;

        vec2 edge = vSize.xz * 0.5 - abs(vLocal.xz);
        float rim = 1.0 - smoothstep(0.5, 0.9, min(edge.x, edge.y));
        vec3 top = wall * (0.55 + 0.5 * rim);

        vec3 col = vNrm.y > 0.5 ? top : (vNrm.y < -0.5 ? wall * 0.4 : side);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

export function createKit(scene) {
  const mats = shared()
  const buildings = []
  const colliders = []
  const batches = new Map()
  const lamps = []
  const trees = []
  const pools = []
  const halos = []
  const reserved = []
  const cleared = []
  const clearedRects = []
  const dummy = new THREE.Object3D()
  let seedCounter = 1

  // Small deterministic generator so the city is identical on every visit.
  let rngState = 20261203
  const rand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0
    return rngState / 4294967296
  }

  const kit = {
    mats,
    rand,
    colliders,
    reserved,

    /** A lit box building. Style 0 grid windows, 1 office bands, 2 tower strips, 3 blank. */
    building({ x, z, w, d, h, y = 0, style = 0, lit = 0.42, tint = 0, collide = true, seed }) {
      buildings.push({ x, y, z, w, d, h, style, lit, tint, seed: seed ?? (seedCounter++ * 0.6180339) % 1 })
      if (collide && y < 2) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 })
    },

    collider(minX, maxX, minZ, maxZ) {
      colliders.push({ minX, maxX, minZ, maxZ })
    },

    /** Keep filler buildings out of a rectangle. */
    reserve(minX, maxX, minZ, maxZ) {
      reserved.push({ minX, maxX, minZ, maxZ })
    },

    isReserved(minX, maxX, minZ, maxZ) {
      for (const r of reserved) {
        if (minX < r.maxX && maxX > r.minX && minZ < r.maxZ && maxZ > r.minZ) return true
      }
      return false
    },

    /** Add any geometry to the merged mesh of a shared material. */
    geo(mat, geometry, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
      dummy.position.set(x, y, z)
      dummy.rotation.set(rx, ry, rz, 'YXZ')
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      let g = geometry.index ? geometry.toNonIndexed() : geometry
      g.applyMatrix4(dummy.matrix)
      for (const name of Object.keys(g.attributes)) {
        if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name)
      }
      if (!batches.has(mat)) batches.set(mat, [])
      batches.get(mat).push(g)
    },

    box(mat, w, h, d, x, y, z, ry = 0) {
      kit.geo(mat, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry)
    },

    cyl(mat, rTop, rBottom, h, x, y, z, segments = 10) {
      kit.geo(mat, new THREE.CylinderGeometry(rTop, rBottom, h, segments), x, y + h / 2, z)
    },

    /** A flat rectangle on the ground; `heading` is the direction its length runs. */
    flat(mat, w, len, x, z, heading = 0, y) {
      if (y === undefined) {
        y = mat === mats.paving ? 0.02 : mat === mats.lawn ? 0.03 : mat === mats.asphalt ? 0.04 : mat === mats.plaza ? 0.05 : 0.06
      }
      const g = new THREE.PlaneGeometry(w, len)
      g.rotateX(-Math.PI / 2)
      kit.geo(mat, g, x, y, z, -heading)
    },

    /** A street light. `toward` is the compass heading from the pole to the road. */
    lamp(x, z, toward, color = 'amber', height = 8) {
      lamps.push({ x, z, toward, color, height })
    },

    tree(x, z, size = 1) {
      trees.push({ x, z, size: size * (0.85 + rand() * 0.4), rot: rand() * 6.28 })
    },

    /** A pool of light on the ground. */
    pool(x, z, radius, color = COLORS.amber, strength = 1) {
      pools.push({ x, z, radius, color, strength })
    },

    halo(x, y, z, size, color = COLORS.amber) {
      halos.push({ x, y, z, size, color })
    },

    add(object) {
      scene.add(object)
      return object
    },

    /** Keep street lights and trees out of a circle, e.g. where a camera stands. */
    clear(x, z, radius) {
      cleared.push({ x, z, radius })
    },

    clearRect(minX, maxX, minZ, maxZ) {
      clearedRects.push({ minX, maxX, minZ, maxZ })
    },

    finish() {
      const isCleared = o =>
        cleared.some(c => Math.hypot(o.x - c.x, o.z - c.z) < c.radius) || clearedRects.some(r => o.x > r.minX && o.x < r.maxX && o.z > r.minZ && o.z < r.maxZ)
      for (const list of [lamps, trees]) {
        for (let i = list.length - 1; i >= 0; i--) if (isCleared(list[i])) list.splice(i, 1)
      }

      // Buildings
      const boxGeo = new THREE.BoxGeometry(1, 1, 1)
      boxGeo.translate(0, 0.5, 0)
      const params = new Float32Array(buildings.length * 4)
      const mesh = new THREE.InstancedMesh(boxGeo, buildingMaterial(), buildings.length)
      buildings.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(b.w, b.h, b.d)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        params.set([b.seed, b.style, b.lit, b.tint], i * 4)
      })
      boxGeo.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4))
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      scene.add(mesh)

      // Merged static geometry, one mesh per material
      for (const [mat, list] of batches) {
        const merged = mergeGeometries(list, false)
        const m = new THREE.Mesh(merged, mat)
        m.matrixAutoUpdate = false
        m.frustumCulled = false
        scene.add(m)
        list.forEach(g => g.dispose())
      }

      const glow = glowTexture(128)
      const color = new THREE.Color()

      // Street lights: pole, arm and head as three instanced meshes
      if (lamps.length) {
        const pole = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 1, 0.24), mats.steel, lamps.length)
        const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 2.6), mats.steel, lamps.length)
        const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.14, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), lamps.length)
        lamps.forEach((l, i) => {
          const dx = Math.sin(l.toward)
          const dz = -Math.cos(l.toward)
          dummy.scale.set(1, l.height, 1)
          dummy.rotation.set(0, 0, 0)
          dummy.position.set(l.x, l.height / 2, l.z)
          dummy.updateMatrix()
          pole.setMatrixAt(i, dummy.matrix)
          dummy.scale.set(1, 1, 1)
          dummy.rotation.set(0, -l.toward, 0)
          dummy.position.set(l.x + dx * 1.2, l.height - 0.1, l.z + dz * 1.2)
          dummy.updateMatrix()
          arm.setMatrixAt(i, dummy.matrix)
          dummy.position.set(l.x + dx * 2.3, l.height - 0.2, l.z + dz * 2.3)
          dummy.updateMatrix()
          head.setMatrixAt(i, dummy.matrix)
          const c = l.color === 'cyan' ? 0xbff4ff : 0xffe0a8
          head.setColorAt(i, color.setHex(c))
          pools.push({ x: l.x + dx * 3.2, z: l.z + dz * 3.2, radius: 9, color: l.color === 'cyan' ? 0x2a9db5 : 0xc98a3a, strength: 1 })
          halos.push({ x: l.x + dx * 2.3, y: l.height - 0.25, z: l.z + dz * 2.3, size: 3.2, color: l.color === 'cyan' ? COLORS.cyan : COLORS.amber })
        })
        for (const m of [pole, arm, head]) {
          m.frustumCulled = false
          m.matrixAutoUpdate = false
          scene.add(m)
        }
      }

      // Trees
      if (trees.length) {
        const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1, 5), new THREE.MeshLambertMaterial({ color: 0x2a2018 }), trees.length)
        const crownGeo = new THREE.IcosahedronGeometry(1, 0)
        const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), trees.length)
        trees.forEach((t, i) => {
          const s = t.size
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(s, 2.6 * s, s)
          dummy.position.set(t.x, 1.3 * s, t.z)
          dummy.updateMatrix()
          trunk.setMatrixAt(i, dummy.matrix)
          dummy.rotation.set(0.2, t.rot, 0.1)
          dummy.scale.set(1.9 * s, 2.3 * s, 1.9 * s)
          dummy.position.set(t.x, 4.1 * s, t.z)
          dummy.updateMatrix()
          crown.setMatrixAt(i, dummy.matrix)
          crown.setColorAt(i, color.setHSL(0.44 + rand() * 0.05, 0.42, 0.13 + rand() * 0.05))
        })
        for (const m of [trunk, crown]) {
          m.frustumCulled = false
          m.matrixAutoUpdate = false
          scene.add(m)
        }
      }

      // Pools of light on the ground
      if (pools.length) {
        const g = new THREE.PlaneGeometry(1, 1)
        g.rotateX(-Math.PI / 2)
        const m = new THREE.InstancedMesh(
          g,
          new THREE.MeshBasicMaterial({
            map: glow,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
            fog: false,
            polygonOffset: true,
            polygonOffsetFactor: -3,
            polygonOffsetUnits: -3,
          }),
          pools.length,
        )
        pools.forEach((p, i) => {
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(p.radius * 2, 1, p.radius * 2)
          dummy.position.set(p.x, 0.07, p.z)
          dummy.updateMatrix()
          m.setMatrixAt(i, dummy.matrix)
          m.setColorAt(i, color.setHex(p.color).multiplyScalar(0.55 * p.strength))
        })
        m.frustumCulled = false
        m.matrixAutoUpdate = false
        m.renderOrder = 1
        scene.add(m)
      }

      // Halos around lamps and neon, drawn as one cloud of points
      if (halos.length) {
        const pos = new Float32Array(halos.length * 3)
        const col = new Float32Array(halos.length * 3)
        const size = new Float32Array(halos.length)
        halos.forEach((h, i) => {
          pos.set([h.x, h.y, h.z], i * 3)
          color.setHex(h.color)
          col.set([color.r, color.g, color.b], i * 3)
          size[i] = h.size
        })
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
        g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
        g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
        const mat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { uMap: { value: glow }, uScale: { value: 600 } },
          vertexShader: /* glsl */ `
            attribute float aSize;
            attribute vec3 aColor;
            uniform float uScale;
            varying vec3 vColor;
            varying float vFade;
            void main() {
              vColor = aColor;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_Position = projectionMatrix * mv;
              float dist = -mv.z;
              gl_PointSize = clamp(aSize * uScale / dist, 1.5, 90.0);
              vFade = clamp(1.0 - dist / 900.0, 0.15, 1.0);
            }
          `,
          fragmentShader: /* glsl */ `
            uniform sampler2D uMap;
            varying vec3 vColor;
            varying float vFade;
            void main() {
              float a = texture2D(uMap, gl_PointCoord).a;
              gl_FragColor = vec4(vColor * a * 0.55 * vFade, 1.0);
            }
          `,
        })
        const points = new THREE.Points(g, mat)
        points.frustumCulled = false
        points.renderOrder = 3
        scene.add(points)
        kit.haloMaterial = mat
      }

      return { buildings: buildings.length, lamps: lamps.length, trees: trees.length }
    },
  }

  return kit
}
