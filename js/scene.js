import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

function makeGlowTexture(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeCloud(opts) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(opts.n * 3);
  const col = new Float32Array(opts.n * 3);
  const spd = new Float32Array(opts.n);
  const c = new THREE.Color();
  for (let i = 0; i < opts.n; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * opts.rangeX;
    pos[i * 3 + 1] = (Math.random() * 2 - 1) * opts.rangeY;
    pos[i * 3 + 2] = opts.z[0] + Math.random() * (opts.z[1] - opts.z[0]);
    const pc = opts.palette[Math.floor(Math.random() * opts.palette.length)];
    c.set(pc);
    if (opts.shade) c.multiplyScalar(0.6 + Math.random() * 0.55);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    spd[i] = opts.speed + Math.random() * opts.speedJitter;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: opts.size,
    map: opts.glow,
    vertexColors: true,
    transparent: true,
    opacity: opts.opacity,
    blending: opts.blending || THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: opts.fog !== false
  });
  const pts = new THREE.Points(g, mat);
  pts.userData.speeds = spd;
  pts.userData.rangeY = opts.rangeY;
  return pts;
}

export function createScene(girlElement) {
  const stageEl = document.getElementById('three');

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  stageEl.appendChild(renderer.domElement);

  const cssRenderer = new CSS3DRenderer();
  cssRenderer.setSize(window.innerWidth, window.innerHeight);
  document.getElementById('dom3').appendChild(cssRenderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07040d);
  scene.fog = new THREE.FogExp2(0x07040d, 0.00055);

  const cssScene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 5000);
  camera.position.set(0, 0, 0);
  camera.rotation.order = 'YXZ';
  camera.lookAt(0, 0, -300);

  const glow = makeGlowTexture(64);

  const ringGroup = new THREE.Group();
  scene.add(ringGroup);

  const ringPalette = [0xff5b62, 0xff8f5d, 0x8b6bff];
  ringPalette.forEach((color, index) => {
    const geom = new THREE.TorusGeometry(180 + index * 70, 5 + index * 1.2, 16, 90);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.16 + index * 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(geom, mat);
    ring.position.set(0, 0, -500);
    ring.rotation.x = index % 2 === 0 ? Math.PI / 2 : Math.PI / 3;
    ring.userData.baseOpacity = mat.opacity;
    ringGroup.add(ring);
  });

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(140, 18, 160, 18),
    new THREE.MeshBasicMaterial({
      color: 0xff8ca7,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  knot.position.set(0, 0, -520);
  ringGroup.add(knot);

  const aura = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow, color: 0xff2545, transparent: true, opacity: 0.65,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  aura.position.set(0, -6, -700);
  aura.scale.set(950, 950, 1);
  scene.add(aura);

  const moon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow, color: 0x4a1040, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  moon.position.set(-420, 380, -2300);
  moon.scale.set(1700, 1700, 1);
  scene.add(moon);

  const violet = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow, color: 0x33207a, transparent: true, opacity: 0.78,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  violet.position.set(520, -260, -1900);
  violet.scale.set(1300, 1300, 1);
  scene.add(violet);

  const embers = makeCloud({
    n: 260,
    rangeX: 660, rangeY: 520,
    z: [-880, -60],
    size: 2.6, opacity: 0.9,
    speed: 0.8, speedJitter: 1.6,
    glow: glow,
    palette: [0xff5340, 0xff8a4d, 0xffc27a, 0xff3d66]
  });
  const dust = makeCloud({
    n: 360,
    rangeX: 950, rangeY: 620,
    z: [-2600, -420],
    size: 3.6, opacity: 0.32,
    speed: 0.18, speedJitter: 0.4,
    glow: glow,
    blending: THREE.NormalBlending,
    palette: [0x6a76b8, 0x8a7aa8, 0x5a6890]
  });
  const near = makeCloud({
    n: 70,
    rangeX: 620, rangeY: 460,
    z: [30, 260],
    size: 0.55, opacity: 0.55,
    speed: 1.4, speedJitter: 2.2,
    glow: glow,
    palette: [0xffae7a, 0xffabda, 0xff5468, 0xffe0c0]
  });
  scene.add(embers, dust, near);

  const girlObj = new CSS3DObject(girlElement);
  girlObj.position.set(0, 0, -600);
  cssScene.add(girlObj);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.15, 0.6, 0.14
  ));
  composer.addPass(new OutputPass());
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(window.innerWidth, window.innerHeight);

  let auraTarget = 0.45;
  let pulse = 0;

  const input = { mx: 0, my: 0, dolly: 0 };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    cssRenderer.setSize(w, h);
    composer.setSize(w, h);
  }

  function heartPulse() {
    auraTarget = 0.95;
    pulse = 1;
  }

  function render(dt, t) {
    const p = input.dolly;
    const swing = t * 0.05;

    const targetRX = -input.my * 0.22 + Math.sin(swing) * 0.09;
    const targetRY = input.mx * 0.34 + Math.cos(swing * 0.71) * 0.12 + Math.sin(t * 0.018) * 0.09;
    camera.rotation.x += (targetRX - camera.rotation.x) * Math.min(1, dt * 4);
    camera.rotation.y += (targetRY - camera.rotation.y) * Math.min(1, dt * 4);

    const dz = -180 * p;
    camera.position.z += (dz - camera.position.z) * Math.min(1, dt * 1.2);
    camera.position.x += Math.sin(t * 0.7) * dt * 14;
    camera.position.y += Math.cos(t * 0.5) * dt * 8;

    auraTarget = Math.max(0.4, auraTarget - dt * 0.8);
    pulse = Math.max(0, pulse - dt * 2.6);
    const aScale = 1 + pulse * 0.36 + Math.sin(t * 8) * 0.07 * pulse;
    aura.scale.set(950 * aScale * (0.9 + 0.2 * aScale), 950 * aScale, 1);
    aura.material.opacity += (auraTarget - aura.material.opacity) * Math.min(1, dt * 4.8);

    ringGroup.rotation.y += dt * 0.16;
    ringGroup.rotation.x = Math.sin(t * 0.4) * 0.12 + input.my * 0.06;
    ringGroup.children.forEach((child, index) => {
      const base = child.userData.baseOpacity || 0.14;
      child.scale.setScalar(1 + pulse * 0.08 + index * 0.02);
      child.rotation.z += dt * (index % 2 === 0 ? 0.22 : -0.16);
      if (child.material) {
        child.material.opacity = base + pulse * 0.16 + Math.sin(t * 3 + index) * 0.02;
      }
    });

    for (const cloud of [embers, dust, near]) {
      const g = cloud.geometry;
      const pos = g.attributes.position.array;
      const spd = cloud.userData.speeds;
      for (let i = 0; i < spd.length; i++) {
        pos[i * 3 + 1] += dt * spd[i];
        if (pos[i * 3 + 1] > cloud.userData.rangeY) pos[i * 3 + 1] = -cloud.userData.rangeY;
      }
      g.attributes.position.needsUpdate = true;
    }

    girlObj.rotation.y = Math.sin(t * 0.6) * 0.13 + input.mx * 0.16;
    girlObj.rotation.x = -input.my * 0.08 + Math.cos(t * 0.45) * 0.05;

    renderer.render(scene, camera);
    composer.render();
    cssRenderer.render(cssScene, camera);
  }

  window.addEventListener('resize', resize);

  return { resize, render, heartPulse, input, renderer };
}