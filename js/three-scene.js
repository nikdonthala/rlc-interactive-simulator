/**
 * Procedural Three.js scene: a 3D series RLC circuit built entirely from
 * generated geometry (no paid models, no external assets).
 *
 * Public interface
 *   const scene = createCircuitScene(container, options)
 *   scene.updateCircuitVisuals({ resistance, inductance, capacitance, frequency })
 *   scene.startCircuitAnimation() / stopCircuitAnimation() / resetCircuitAnimation()
 *   scene.dispose()
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const BAND_COLORS = [
  0x141414, // black
  0x6b4a2f, // brown
  0xd64545, // red
  0xe8752b, // orange
  0xe8c62b, // yellow
  0x3ba55d, // green
  0x3b6fd9, // blue
  0x8b5cf6, // violet
  0x8d8d8d, // grey
  0xf2f2f2, // white
];

const GOLD = 0xd8b25a;

/** Standard 4-band colour code for a resistor value in ohms. */
export function resistorBandColors(ohms) {
  const value = Math.max(10, Math.round(Number(ohms) || 100));
  const text = String(value);
  const d1 = Number(text[0]);
  const d2 = Number(text[1] ?? 0);
  const multiplier = Math.min(9, Math.max(0, text.length - 2));
  return [BAND_COLORS[d1], BAND_COLORS[d2], BAND_COLORS[multiplier], GOLD];
}

const LOOP_POINTS = [
  [-3.55, 0.62],
  [-3.55, 1.62],
  [-2.6, 1.62],
  [-2.6, 1.62],
  [-1.2, 1.62],
  [-0.62, 1.62],
  [0.95, 1.62],
  [3.45, 1.62],
  [3.45, 0.55],
  [3.45, -0.55],
  [3.45, -1.62],
  [-3.55, -1.62],
  [-3.55, -0.62],
];

/* --------------------------------------------------------------- helpers -- */

function wireBetween(a, b, radius = 0.05) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  const geometry = new THREE.CylinderGeometry(radius, radius, length, 10);
  geometry.translate(0, length / 2, 0);
  const mesh = new THREE.Mesh(geometry);
  mesh.position.copy(start);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

function roundedWire(points, material, radius = 0.05) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.02,
  );
  const geometry = new THREE.TubeGeometry(curve, points.length * 6, radius, 8, false);
  return new THREE.Mesh(geometry, material);
}

function hexToColor(hex) {
  return new THREE.Color(hex);
}

/* ----------------------------------------------------------- main factory -- */

export function createCircuitScene(container, { compact = false } = {}) {
  if (!container) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (error) {
    container.innerHTML =
      '<div class="canvas-fallback"><strong>3D view unavailable</strong><span>This browser or device does not support WebGL. All calculations and 2D charts still work normally.</span></div>';
    return {
      isSupported: false,
      updateCircuitVisuals() {},
      startCircuitAnimation() {},
      stopCircuitAnimation() {},
      resetCircuitAnimation() {},
      dispose() {},
    };
  }

  const props = {
    resistance: 100,
    inductance: 0.1,
    capacitance: 1e-4,
    frequency: 50,
  };

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D series RLC circuit');
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf4f1eb, 18, 34);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0.4, 3.4, 9.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 5.5;
  controls.maxDistance = 26;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 + 0.18;
  controls.autoRotate = true;
  controls.autoRotateSpeed = compact ? 0.85 : 0.6;
  controls.target.set(0, 0, 0);

  /* ------------------------------------------------------------- lighting -- */

  scene.add(new THREE.AmbientLight(0xfff6e8, 1.55));

  const key = new THREE.DirectionalLight(0xffffff, 2.35);
  key.position.set(4.5, 7, 5.5);
  scene.add(key);

  const mossLight = new THREE.PointLight(0x7ba05b, 15, 18, 2);
  mossLight.position.set(-5, 2.6, 3.2);
  scene.add(mossLight);

  const warmLight = new THREE.PointLight(0xf0dcb8, 13, 18, 2);
  warmLight.position.set(4.4, -2.4, 2.6);
  scene.add(warmLight);

  const rim = new THREE.DirectionalLight(0x2d5a4a, 0.85);
  rim.position.set(-3, -4, -5);
  scene.add(rim);

  /* ------------------------------------------------------------ materials -- */

  const wireMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d5a4a,
    metalness: 0.7,
    roughness: 0.38,
    emissive: hexToColor(0x1d5c46),
    emissiveIntensity: 0.22,
  });

  const copperMaterial = new THREE.MeshStandardMaterial({
    color: 0xb87333,
    metalness: 0.9,
    roughness: 0.3,
    emissive: hexToColor(0x3a1e0c),
    emissiveIntensity: 0.16,
  });

  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0xcfd3c9,
    metalness: 0.95,
    roughness: 0.3,
  });

  const circuit = new THREE.Group();
  circuit.name = 'RLCCircuit';
  circuit.rotation.x = -0.06;
  scene.add(circuit);

  /* ----------------------------------------------------------------- wires -- */

  const wire1 = new THREE.Group();
  wire1.name = 'Wire1';
  wire1.add(
    roundedWire(
      [
        [-3.55, 0.62],
        [-3.55, 1.62],
        [-2.6, 1.62],
      ],
      wireMaterial,
    ),
  );
  circuit.add(wire1);

  const wire2 = new THREE.Group();
  wire2.name = 'Wire2';
  wire2.add(
    roundedWire(
      [
        [-1.2, 1.62],
        [-0.62, 1.62],
      ],
      wireMaterial,
    ),
  );
  circuit.add(wire2);

  const wire3 = new THREE.Group();
  wire3.name = 'Wire3';
  wire3.add(
    roundedWire(
      [
        [0.95, 1.62],
        [3.45, 1.62],
        [3.45, 0.56],
      ],
      wireMaterial,
    ),
  );
  circuit.add(wire3);

  const wire4 = new THREE.Group();
  wire4.name = 'Wire4';
  wire4.add(
    roundedWire(
      [
        [3.45, -0.56],
        [3.45, -1.62],
        [-3.55, -1.62],
        [-3.55, -0.62],
      ],
      wireMaterial,
    ),
  );
  circuit.add(wire4);

  /* -------------------------------------------------------------- resistor -- */

  const resistor = new THREE.Group();
  resistor.name = 'Resistor';
  resistor.position.set(-1.9, 1.62, 0);

  const resistorBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 1.24, 28, 1),
    new THREE.MeshStandardMaterial({
      color: 0xf0e9d8,
      metalness: 0.2,
      roughness: 0.5,
    }),
  );
  resistorBody.rotation.z = Math.PI / 2;
  resistor.add(resistorBody);

  const bandMeshes = [];
  for (let i = 0; i < 4; i += 1) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.238, 0.238, 0.085, 28, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.2 }),
    );
    band.rotation.z = Math.PI / 2;
    band.position.x = -0.42 + i * 0.22;
    bandMeshes.push(band);
    resistor.add(band);
  }

  [-0.72, 0.72].forEach((x) => {
    const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 12), metalMaterial);
    terminal.rotation.z = Math.PI / 2;
    terminal.position.x = x;
    resistor.add(terminal);
  });

  circuit.add(resistor);

  /* -------------------------------------------------------------- inductor -- */

  const inductor = new THREE.Group();
  inductor.name = 'Inductor';
  inductor.position.set(0.16, 1.62, 0);
  circuit.add(inductor);

  let coilMesh = null;

  function buildCoil(turns) {
    if (coilMesh) {
      inductor.remove(coilMesh);
      coilMesh.geometry.dispose();
      coilMesh = null;
    }
    const length = 1.38;
    const radius = 0.33;
    const points = [];
    const steps = Math.max(48, turns * 18);
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const angle = t * turns * Math.PI * 2;
      points.push(
        new THREE.Vector3(-length / 2 + t * length, Math.cos(angle) * radius, Math.sin(angle) * radius),
      );
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geometry = new THREE.TubeGeometry(curve, steps, 0.055, 8, false);
    coilMesh = new THREE.Mesh(geometry, copperMaterial);
    coilMesh.name = 'InductorCoil';
    inductor.add(coilMesh);

    [-0.78, 0.78].forEach((x) => {
      const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10), metalMaterial);
      terminal.rotation.z = Math.PI / 2;
      terminal.position.x = x;
      inductor.add(terminal);
    });
  }

  buildCoil(8);

  /* ------------------------------------------------------------- capacitor -- */

  const capacitor = new THREE.Group();
  capacitor.name = 'Capacitor';
  capacitor.position.set(3.45, 0, 0);
  circuit.add(capacitor);

  const capBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.92, 26, 1),
    new THREE.MeshStandardMaterial({
      color: 0x14453a,
      metalness: 0.45,
      roughness: 0.4,
      emissive: hexToColor(0x0d4c3c),
      emissiveIntensity: 0.3,
    }),
  );
  capacitor.add(capBody);

  const capStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.335, 0.335, 0.12, 26, 1),
    new THREE.MeshStandardMaterial({
      color: 0x7ba05b,
      emissive: hexToColor(0x7ba05b),
      emissiveIntensity: 0.5,
      roughness: 0.35,
    }),
  );
  capStripe.position.y = 0.14;
  capacitor.add(capStripe);

  [-0.62, 0.62].forEach((y) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 26, 1), metalMaterial);
    cap.position.y = y;
    capacitor.add(cap);
  });

  /* ------------------------------------------------------------ AC source -- */

  const source = new THREE.Group();
  source.name = 'ACSource';
  source.position.set(-3.55, 0, 0);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.055, 12, 48),
    new THREE.MeshStandardMaterial({
      color: 0x2d5a4a,
      emissive: hexToColor(0x2d5a4a),
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.35,
    }),
  );
  source.add(ring);

  const sinePoints = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    sinePoints.push(new THREE.Vector3(-0.34 + t * 0.68, Math.sin(t * Math.PI * 2) * 0.17, 0.02));
  }
  const sineCurve = new THREE.CatmullRomCurve3(sinePoints);
  const sineLine = new THREE.Mesh(
    new THREE.TubeGeometry(sineCurve, 48, 0.018, 6, false),
    new THREE.MeshStandardMaterial({
      color: 0xe8f0df,
      emissive: hexToColor(0x7ba05b),
      emissiveIntensity: 0.65,
      roughness: 0.4,
    }),
  );
  source.add(sineLine);

  [-0.62, 0.62].forEach((y) => {
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), metalMaterial);
    lead.position.y = y;
    source.add(lead);
  });

  circuit.add(source);

  /* ------------------------------------------------------------- particles -- */

  const particleCount = compact ? 70 : 96;
  const particleGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const offsets = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i += 1) offsets[i] = i / particleCount;
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const particleMaterial = new THREE.PointsMaterial({
    color: 0x2d5a4a,
    size: compact ? 0.1 : 0.085,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.NormalBlending,
    sizeAttenuation: true,
  });

  const particles = new THREE.Points(particleGeometry, particleMaterial);
  particles.name = 'CurrentParticles';
  circuit.add(particles);

  const loopCurve = new THREE.CatmullRomCurve3(
    LOOP_POINTS.map((p) => new THREE.Vector3(p[0], p[1], 0)),
    true,
    'catmullrom',
    0.08,
  );

  /* ------------------------------------------------------------ animation -- */

  let running = true;
  let phase = 0;
  let lastTime = 0;
  let rafId = 0;
  let speed = 1.6;

  function applyParticles(activePhase) {
    const positionAttr = particleGeometry.getAttribute('position');
    const swing = 0.05 * Math.cos(activePhase);
    for (let i = 0; i < particleCount; i += 1) {
      const u = (offsets[i] + swing + 1) % 1;
      const point = loopCurve.getPointAt(u);
      positionAttr.setXYZ(i, point.x, point.y, point.z + 0.02);
    }
    positionAttr.needsUpdate = true;
  }

  function frame(time) {
    rafId = requestAnimationFrame(frame);
    const dt = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0;
    lastTime = time;

    if (running) phase += dt * speed;

    const pulse = Math.abs(Math.sin(phase));
    wireMaterial.emissiveIntensity = 0.16 + pulse * 0.26;
    ring.material.emissiveIntensity = 0.3 + pulse * 0.5;
    sineLine.material.emissiveIntensity = 0.4 + pulse * 0.7;
    capStripe.material.emissiveIntensity = 0.3 + pulse * 0.5;
    copperMaterial.emissiveIntensity = 0.1 + pulse * 0.16;
    particleMaterial.opacity = 0.45 + pulse * 0.4;

    applyParticles(phase);
    controls.update();
    renderer.render(scene, camera);
  }

  /*
   * The circuit is about 9 units wide and 4 units tall, so a narrow panel has a
   * smaller horizontal field of view and would crop the outer components.
   * Fit the camera distance to both axes instead of using one fixed distance.
   */
  const HOME_DIR = new THREE.Vector3(0.4, 3.4, 9.6).normalize();
  const HOME_DISTANCE = 10.1;

  function fitCamera(width, height) {
    const aspect = Math.max(0.5, width / Math.max(1, height));
    const halfV = Math.tan((camera.fov * Math.PI) / 360);
    const halfH = halfV * aspect;
    const distance = Math.max(
      4.85 / (halfH * 0.84),
      2.05 / (halfV * 0.86),
      HOME_DISTANCE,
    );
    camera.position.copy(HOME_DIR).multiplyScalar(distance);
    controls.target.set(0, 0, 0);
    camera.lookAt(0, 0, 0);
    controls.update();
  }

  function resize() {
    const width = container.clientWidth || 320;
    const height = container.clientHeight || 260;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    fitCamera(width, height);
  }

  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  if (resizeObserver) resizeObserver.observe(container);
  window.addEventListener('resize', resize);

  resize();
  const startedAt = performance.now();
  lastTime = 0;
  rafId = requestAnimationFrame(frame);
  applyParticles(0);

  /* ---------------------------------------------------------- public API -- */

  function updateCircuitVisuals({ resistance, inductance, capacitance, frequency } = {}) {
    if (Number.isFinite(resistance) && resistance > 0) props.resistance = resistance;
    if (Number.isFinite(inductance) && inductance > 0) props.inductance = inductance;
    if (Number.isFinite(capacitance) && capacitance > 0) props.capacitance = capacitance;
    if (Number.isFinite(frequency) && frequency > 0) props.frequency = frequency;

    const bands = resistorBandColors(props.resistance);
    bandMeshes.forEach((band, index) => {
      band.material.color.setHex(bands[index]);
    });

    const turns = Math.max(3, Math.min(12, Math.round(3 + (props.inductance * 1000) / 1000) * 9));
    const coilTurns = Math.max(3, Math.min(12, Math.round(3 + ((props.inductance * 1000) / 1000) * 9)));
    if (!coilMesh || coilMesh.userData.turns !== coilTurns) {
      buildCoil(coilTurns);
      if (coilMesh) coilMesh.userData.turns = coilTurns;
    }

    const microFarads = props.capacitance * 1e6;
    const heightScale = 0.75 + Math.min(1.1, Math.log10(Math.max(1, microFarads)) / 4);
    capacitor.scale.set(0.9 + (heightScale - 0.75) * 0.25, heightScale, 0.9 + (heightScale - 0.75) * 0.25);

    speed = Math.max(0.4, Math.min(4.2, (props.frequency / 50) * 1.6));

    return { ...props, turns };
  }

  function startCircuitAnimation() {
    running = true;
  }

  function stopCircuitAnimation() {
    running = false;
  }

  function resetCircuitAnimation() {
    phase = 0;
    applyParticles(0);
  }

  function dispose() {
    cancelAnimationFrame(rafId);
    if (resizeObserver) resizeObserver.disconnect();
    window.removeEventListener('resize', resize);
    controls.dispose();

    scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose());
        else object.material.dispose();
      }
    });
    particleGeometry.dispose();
    particleMaterial.dispose();
    scene.clear();
    renderer.dispose();
    if (renderer.forceContextLoss) renderer.forceContextLoss();
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
  }

  updateCircuitVisuals(props);

  return {
    isSupported: true,
    updateCircuitVisuals,
    startCircuitAnimation,
    stopCircuitAnimation,
    resetCircuitAnimation,
    dispose,
    startedAt,
    getProps: () => ({ ...props }),
  };
}
