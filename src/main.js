import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import "./styles.css";

const canvas = document.querySelector("#scene");
const buttons = [...document.querySelectorAll("[data-mood]")];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let activeMood = "twilight";

const moods = {
  twilight: {
    skyTop: "#18233a",
    skyBottom: "#f0a56b",
    fog: "#27314a",
    sun: "#ffd28a",
    ambient: "#97a7d8",
    lantern: "#ffb15f",
    intensity: 2.6,
  },
  dawn: {
    skyTop: "#86b7cf",
    skyBottom: "#ffe4a7",
    fog: "#bad4d2",
    sun: "#fff1ba",
    ambient: "#c7e1ff",
    lantern: "#ffcf7d",
    intensity: 1.75,
  },
  night: {
    skyTop: "#070c18",
    skyBottom: "#1d2b48",
    fog: "#10192d",
    sun: "#7fa7ff",
    ambient: "#5c75b5",
    lantern: "#ff9352",
    intensity: 3.7,
  },
};

const palette = {
  gardenDark: "#243d2d",
  gardenMid: "#396f45",
  gardenLight: "#5da05b",
  soil: "#8b6f46",
  stone: "#9ca3af",
  stoneDark: "#64748b",
  pagodaRed: "#a82f32",
  pagodaDark: "#542229",
  pagodaTrim: "#f2d28b",
  roof: "#1e293b",
  roofLight: "#334155",
  wood: "#7c4a2d",
  bamboo: "#5f9a46",
  bambooLight: "#9fd46c",
  blossom: "#ff9eb8",
  blossomLight: "#ffd1dd",
  water: "#2b7c9b",
  waterDeep: "#164e63",
  koi: "#f97316",
};

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(moods.twilight.fog, 42, 108);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(27, 16, 35);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 20;
controls.maxDistance = 62;
controls.maxPolarAngle = Math.PI * 0.47;
controls.target.set(0, 3.35, 0);
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.28;

const timer = new THREE.Timer();
timer.connect(document);
const animated = {
  lanterns: [],
  koi: [],
  petals: [],
  clouds: [],
  waterTiles: [],
};

const materials = new Map();

function mat(name, color, options = {}) {
  const key = `${name}-${color}-${JSON.stringify(options)}`;
  if (!materials.has(key)) {
    materials.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.72,
        metalness: 0.02,
        ...options,
      }),
    );
  }
  return materials.get(key);
}

function cube({
  parent = scene,
  size = [1, 1, 1],
  position = [0, 0, 0],
  color = "#ffffff",
  material,
  cast = true,
  receive = true,
}) {
  const geometry = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const mesh = new THREE.Mesh(geometry, material ?? mat(color, color));
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function cylinder({
  parent = scene,
  radius = 1,
  depth = 1,
  position = [0, 0, 0],
  color = "#ffffff",
  sides = 8,
  material,
  cast = true,
  receive = true,
}) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, sides);
  const mesh = new THREE.Mesh(geometry, material ?? mat(color, color));
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(110, 32, 16),
  new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(moods.twilight.skyTop) },
      bottomColor: { value: new THREE.Color(moods.twilight.skyBottom) },
      resolution: {
        value: new THREE.Vector2(
          window.innerWidth * Math.min(window.devicePixelRatio, 2),
          window.innerHeight * Math.min(window.devicePixelRatio, 2),
        ),
      },
    },
    vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec2 resolution;

      void main() {
        float h = gl_FragCoord.y / resolution.y;
        float mixValue = smoothstep(0.18, 0.86, h);
        gl_FragColor = vec4(mix(bottomColor, topColor, mixValue), 1.0);
      }
    `,
    side: THREE.BackSide,
  }),
);
scene.add(sky);

const hemi = new THREE.HemisphereLight(moods.twilight.ambient, "#23301f", 1.7);
scene.add(hemi);

const sun = new THREE.DirectionalLight(moods.twilight.sun, 4);
sun.position.set(-18, 34, 22);
sun.castShadow = true;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 90;
sun.shadow.camera.left = -38;
sun.shadow.camera.right = 38;
sun.shadow.camera.top = 38;
sun.shadow.camera.bottom = -38;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const groundGroup = new THREE.Group();
scene.add(groundGroup);

cube({
  parent: groundGroup,
  size: [46, 2, 46],
  position: [0, -1.4, 0],
  color: palette.soil,
  receive: true,
});

for (let x = -22; x <= 22; x += 2) {
  for (let z = -22; z <= 22; z += 2) {
    const distance = Math.hypot(x * 0.82, z);
    const isPond = x < -7 && x > -20 && z > -7 && z < 10 && distance < 23;
    const isPath = Math.abs(x - z * 0.24) < 2.2 && z > -22 && z < 5;
    const height = isPath ? 0.18 : 0.34 + Math.sin(x * 0.4 + z) * 0.03;
    const color = isPath
      ? palette.stone
      : distance > 28
        ? palette.gardenDark
        : Math.random() > 0.68
          ? palette.gardenLight
          : palette.gardenMid;
    if (!isPond) {
      cube({
        parent: groundGroup,
        size: [1.92, height, 1.92],
        position: [x, height / 2 - 0.28, z],
        color,
        cast: false,
        receive: true,
      });
    }
  }
}

function makePond() {
  const group = new THREE.Group();
  group.position.set(-12, 0.05, 2);
  scene.add(group);

  const waterMat = mat("water", palette.water, {
    color: palette.water,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity: 0.8,
    emissive: palette.waterDeep,
    emissiveIntensity: 0.13,
  });

  for (let x = -5; x <= 5; x += 1.05) {
    for (let z = -6; z <= 6; z += 1.05) {
      const d = Math.hypot(x / 5.2, z / 6.2);
      if (d < 1.05) {
        const tile = cube({
          parent: group,
          size: [1, 0.12, 1],
          position: [x, 0, z],
          material: waterMat,
          cast: false,
          receive: true,
        });
        tile.userData.waveOffset = Math.random() * Math.PI * 2;
        animated.waterTiles.push(tile);
      } else if (d < 1.22) {
        cube({
          parent: group,
          size: [0.96, 0.22, 0.96],
          position: [x, 0.05, z],
          color: Math.random() > 0.45 ? palette.stone : palette.stoneDark,
          cast: false,
          receive: true,
        });
      }
    }
  }

  for (let i = 0; i < 6; i += 1) {
    const koi = new THREE.Group();
    const angle = (i / 6) * Math.PI * 2;
    const radius = 2.4 + Math.random() * 2.6;
    koi.userData = {
      angle,
      radius,
      speed: 0.32 + Math.random() * 0.2,
      height: 0.28 + Math.random() * 0.08,
    };
    cube({
      parent: koi,
      size: [0.42, 0.12, 0.72],
      position: [0, 0, 0],
      color: i % 2 ? "#fff7ed" : palette.koi,
      cast: false,
      receive: false,
    });
    cube({
      parent: koi,
      size: [0.24, 0.1, 0.22],
      position: [0, 0, -0.45],
      color: i % 2 ? palette.koi : "#fff7ed",
      cast: false,
      receive: false,
    });
    group.add(koi);
    animated.koi.push(koi);
  }

  return group;
}

makePond();

function makeBridge() {
  const bridge = new THREE.Group();
  bridge.position.set(-8.8, 1.02, -3.6);
  bridge.rotation.y = -0.28;
  scene.add(bridge);

  for (let i = -3; i <= 3; i += 1) {
    cube({
      parent: bridge,
      size: [1, 0.28 + (3 - Math.abs(i)) * 0.12, 2.8],
      position: [i * 0.9, 0.08 + (3 - Math.abs(i)) * 0.08, 0],
      color: palette.wood,
    });
  }

  [-1.75, 1.75].forEach((z) => {
    cube({ parent: bridge, size: [7, 0.24, 0.24], position: [0, 1.1, z], color: palette.pagodaRed });
    for (let x = -3; x <= 3; x += 1.5) {
      cube({ parent: bridge, size: [0.22, 1.1, 0.22], position: [x, 0.54, z], color: palette.pagodaDark });
    }
  });
}

makeBridge();

function makePagoda() {
  const pagoda = new THREE.Group();
  pagoda.position.set(4, 0, 1);
  scene.add(pagoda);
  const windowMat = mat("pagoda-window", "#ffd979", {
    color: "#ffd979",
    emissive: "#ff8a36",
    emissiveIntensity: 1.55,
    roughness: 0.38,
  });

  const tiers = [
    { y: 1.2, body: [5.3, 2.2, 5.3], roof: [7.2, 0.7, 7.2] },
    { y: 3.75, body: [4.2, 1.7, 4.2], roof: [6.1, 0.62, 6.1] },
    { y: 5.78, body: [3.25, 1.35, 3.25], roof: [5, 0.54, 5] },
    { y: 7.43, body: [2.35, 1.08, 2.35], roof: [3.9, 0.48, 3.9] },
  ];

  tiers.forEach((tier, index) => {
    cube({
      parent: pagoda,
      size: tier.body,
      position: [0, tier.y, 0],
      color: index % 2 ? palette.pagodaDark : palette.pagodaRed,
    });
    cube({
      parent: pagoda,
      size: [tier.body[0] + 0.35, 0.18, tier.body[2] + 0.35],
      position: [0, tier.y + tier.body[1] / 2 + 0.16, 0],
      color: palette.pagodaTrim,
    });
    const paneY = tier.y + tier.body[1] * 0.08;
    const frontZ = -tier.body[2] / 2 - 0.04;
    const sideX = tier.body[0] / 2 + 0.04;
    [-0.7, 0.7].forEach((x) => {
      cube({
        parent: pagoda,
        size: [0.48, 0.58, 0.08],
        position: [x, paneY, frontZ],
        material: windowMat,
      });
    });
    [-0.55, 0.55].forEach((z) => {
      cube({
        parent: pagoda,
        size: [0.08, 0.5, 0.44],
        position: [sideX, paneY, z],
        material: windowMat,
      });
    });
    cube({
      parent: pagoda,
      size: tier.roof,
      position: [0, tier.y + tier.body[1] / 2 + 0.58, 0],
      color: palette.roof,
    });
    cube({
      parent: pagoda,
      size: [tier.roof[0] - 1.1, 0.44, tier.roof[2] - 1.1],
      position: [0, tier.y + tier.body[1] / 2 + 0.98, 0],
      color: palette.roofLight,
    });
    const edge = tier.roof[0] / 2 + 0.28;
    [
      [edge, 0, 0],
      [-edge, 0, 0],
      [0, 0, edge],
      [0, 0, -edge],
    ].forEach(([x, y, z]) => {
      cube({
        parent: pagoda,
        size: x ? [0.72, 0.28, tier.roof[2]] : [tier.roof[0], 0.28, 0.72],
        position: [x, tier.y + tier.body[1] / 2 + 0.34 + y, z],
        color: palette.roof,
      });
    });
  });

  cube({ parent: pagoda, size: [1.1, 1.6, 1.1], position: [0, 8.98, 0], color: palette.pagodaTrim });
  cylinder({ parent: pagoda, radius: 0.44, depth: 0.8, position: [0, 10.08, 0], color: palette.pagodaRed, sides: 4 });
  cube({ parent: pagoda, size: [1.2, 0.42, 0.36], position: [0, 10.7, 0], color: palette.pagodaTrim });
  cube({ parent: pagoda, size: [0.36, 0.42, 1.2], position: [0, 10.7, 0], color: palette.pagodaTrim });

  const postPositions = [
    [-2.15, 1.65, -2.15],
    [2.15, 1.65, -2.15],
    [-2.15, 1.65, 2.15],
    [2.15, 1.65, 2.15],
  ];
  postPositions.forEach((position) => {
    cube({ parent: pagoda, size: [0.32, 3.15, 0.32], position, color: palette.pagodaTrim });
  });

  cube({ parent: pagoda, size: [1.7, 1.15, 0.22], position: [0, 0.88, -2.68], color: "#241516" });
  cube({ parent: pagoda, size: [1.9, 0.24, 0.28], position: [0, 2.07, -2.7], color: palette.pagodaTrim });
}

makePagoda();

function makeTree(x, z, scale = 1, blossom = true) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  scene.add(tree);
  cube({ parent: tree, size: [0.55 * scale, 2.4 * scale, 0.55 * scale], position: [0, 1.1 * scale, 0], color: palette.wood });
  const colors = blossom ? [palette.blossom, palette.blossomLight, "#ef789b"] : [palette.gardenDark, palette.gardenMid, palette.gardenLight];
  const clumps = [
    [0, 2.9, 0],
    [-0.85, 2.55, 0.3],
    [0.8, 2.5, -0.18],
    [0.18, 3.35, 0.72],
    [-0.28, 3.55, -0.6],
  ];
  clumps.forEach(([cx, cy, cz], index) => {
    cube({
      parent: tree,
      size: [1.35 * scale, 1.05 * scale, 1.35 * scale],
      position: [cx * scale, cy * scale, cz * scale],
      color: colors[index % colors.length],
    });
  });

  if (blossom) {
    for (let i = 0; i < 9; i += 1) {
      const petal = cube({
        parent: tree,
        size: [0.18, 0.12, 0.18],
        position: [
          (Math.random() - 0.5) * 4.6 * scale,
          3.2 * scale + Math.random() * 1.2,
          (Math.random() - 0.5) * 4.6 * scale,
        ],
        color: i % 2 ? palette.blossomLight : palette.blossom,
        cast: false,
        receive: false,
      });
      petal.userData.baseY = petal.position.y;
      petal.userData.speed = 0.45 + Math.random() * 0.45;
      petal.userData.offset = Math.random() * Math.PI * 2;
      animated.petals.push(petal);
    }
  }
}

[
  [-17, -13, 1.05, true],
  [-16, 14, 1.22, true],
  [-4, 15, 1.05, true],
  [12, 13, 1, true],
  [16, -8, 0.9, false],
  [-20, 4, 0.82, false],
  [20, 5, 0.88, false],
].forEach(([x, z, scale, blossom]) => makeTree(x, z, scale, blossom));

function makeBambooCluster(x, z, count = 7) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  for (let i = 0; i < count; i += 1) {
    const bx = (Math.random() - 0.5) * 3;
    const bz = (Math.random() - 0.5) * 3;
    const height = 3 + Math.random() * 2.2;
    cube({
      parent: group,
      size: [0.22, height, 0.22],
      position: [bx, height / 2, bz],
      color: i % 2 ? palette.bamboo : palette.bambooLight,
    });
    for (let j = 0; j < 3; j += 1) {
      cube({
        parent: group,
        size: [0.74, 0.12, 0.28],
        position: [bx + (Math.random() - 0.5) * 0.7, height * (0.52 + j * 0.14), bz],
        color: palette.bambooLight,
      }).rotation.y = Math.random() * Math.PI;
    }
  }
}

makeBambooCluster(15, -15, 10);
makeBambooCluster(-3, -18, 8);
makeBambooCluster(19, 13, 8);

function makeLantern(x, z) {
  const lantern = new THREE.Group();
  lantern.position.set(x, 0, z);
  scene.add(lantern);
  cube({ parent: lantern, size: [0.5, 1.7, 0.5], position: [0, 0.85, 0], color: palette.stoneDark });
  cube({ parent: lantern, size: [1.1, 0.32, 1.1], position: [0, 1.88, 0], color: palette.stone });
  cube({ parent: lantern, size: [0.76, 0.72, 0.76], position: [0, 2.24, 0], color: "#ffe2a8" });
  cube({ parent: lantern, size: [1.2, 0.34, 1.2], position: [0, 2.78, 0], color: palette.stoneDark });

  const light = new THREE.PointLight(moods.twilight.lantern, moods.twilight.intensity, 12, 1.8);
  light.position.set(0, 2.24, 0);
  lantern.add(light);
  animated.lanterns.push({ light, body: lantern.children[2], offset: Math.random() * Math.PI * 2 });
}

[
  [-2, -8],
  [0, -3],
  [3, -1],
  [8, 5],
  [-15, -7],
  [-8, 10],
].forEach(([x, z]) => makeLantern(x, z));

function makeSteppingStones() {
  const stones = [
    [-7, -15],
    [-5.5, -12.5],
    [-4, -10],
    [-2.5, -7.8],
    [-1, -5.6],
    [0.7, -3.2],
    [2.2, -1.4],
  ];
  stones.forEach(([x, z], index) => {
    cube({
      size: [1.4 + Math.sin(index) * 0.22, 0.24, 1.1 + Math.cos(index) * 0.18],
      position: [x, 0.22, z],
      color: index % 2 ? palette.stone : "#cbd5e1",
      cast: false,
      receive: true,
    }).rotation.y = index * 0.38;
  });
}

makeSteppingStones();

function makeCloud(x, y, z, scale = 1) {
  const cloud = new THREE.Group();
  cloud.position.set(x, y, z);
  cloud.userData.speed = 0.6 + Math.random() * 0.3;
  scene.add(cloud);
  [
    [0, 0, 0, 2.2],
    [1.2, 0.2, 0.1, 1.7],
    [-1.2, 0.1, -0.1, 1.45],
    [0.3, 0.35, -0.6, 1.35],
  ].forEach(([cx, cy, cz, s]) => {
    cube({
      parent: cloud,
      size: [s * scale, 0.54 * scale, s * 0.68 * scale],
      position: [cx * scale, cy * scale, cz * scale],
      color: "#f7e6cf",
      cast: false,
      receive: false,
    });
  });
  animated.clouds.push(cloud);
}

makeCloud(-19, 17, -18, 1);
makeCloud(15, 19, -24, 1.25);
makeCloud(3, 21, -30, 0.82);

function setMood(name) {
  activeMood = name;
  const mood = moods[name];
  scene.fog.color.set(mood.fog);
  sky.material.uniforms.topColor.value.set(mood.skyTop);
  sky.material.uniforms.bottomColor.value.set(mood.skyBottom);
  hemi.color.set(mood.ambient);
  sun.color.set(mood.sun);
  animated.lanterns.forEach(({ light }) => {
    light.color.set(mood.lantern);
    light.intensity = mood.intensity;
  });
  buttons.forEach((button) => {
    const isActive = button.dataset.mood === name;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

buttons.forEach((button) => {
  button.addEventListener("click", () => setMood(button.dataset.mood));
});

function animate(timestamp) {
  timer.update(timestamp);
  const elapsed = timer.getElapsed();
  const delta = timer.getDelta();

  controls.update();

  if (reduceMotion) {
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
    return;
  }

  animated.lanterns.forEach(({ light, body, offset }) => {
    const pulse = 1 + Math.sin(elapsed * 2.1 + offset) * 0.13;
    light.intensity = moods[activeMood].intensity * pulse;
    body.scale.setScalar(1 + Math.sin(elapsed * 2.1 + offset) * 0.035);
  });

  animated.koi.forEach((koi) => {
    koi.userData.angle += delta * koi.userData.speed;
    koi.position.set(
      Math.cos(koi.userData.angle) * koi.userData.radius,
      koi.userData.height + Math.sin(elapsed * 2 + koi.userData.angle) * 0.035,
      Math.sin(koi.userData.angle) * koi.userData.radius * 0.72,
    );
    koi.rotation.y = -koi.userData.angle + Math.PI * 0.5;
  });

  animated.petals.forEach((petal) => {
    petal.position.y = petal.userData.baseY + Math.sin(elapsed * petal.userData.speed + petal.userData.offset) * 0.28;
    petal.position.x += Math.sin(elapsed + petal.userData.offset) * 0.0009;
    petal.rotation.y += delta * 0.8;
  });

  animated.waterTiles.forEach((tile) => {
    tile.position.y = Math.sin(elapsed * 1.8 + tile.userData.waveOffset) * 0.035;
  });

  animated.clouds.forEach((cloud) => {
    cloud.position.x += delta * cloud.userData.speed;
    if (cloud.position.x > 28) cloud.position.x = -28;
  });

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  sky.material.uniforms.resolution.value.set(
    width * renderer.getPixelRatio(),
    height * renderer.getPixelRatio(),
  );
}

window.addEventListener("resize", resize);
animate();
