/* global document, window, AbortController, performance, requestAnimationFrame, cancelAnimationFrame, ResizeObserver, IntersectionObserver */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { adaptResult, METRICS } from './results.js';
import { makePack } from './pack.js';
import { makeXrayCar } from './car.js';

function node(name, className = '', value = '') {
  const element = document.createElement(name);
  element.className = className;
  element.textContent = value;
  return element;
}

function button(className, value) {
  const element = node('button', className, value);
  element.type = 'button';
  return element;
}

function disposeScene(scene) {
  const resources = new Set();
  scene.traverse(object => {
    if (object.geometry) resources.add(object.geometry);
    for (const material of [object.material].flat().filter(Boolean)) {
      if (material.map) resources.add(material.map);
      resources.add(material);
    }
    if (object.isInstancedMesh) resources.add(object);
  });
  resources.forEach(resource => resource.dispose());
}

function addStage(scene, renderer) {
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  const probe = generator.fromScene(environment, 0.055);
  scene.environment = probe.texture;
  scene.environmentIntensity = .73;
  environment.dispose();
  generator.dispose();

  scene.add(new THREE.HemisphereLight(0xd9f2ff, 0x364256, 2));
  for (const [color, intensity, position] of [
    [0xffffff, 3.2, [2, 8, 4]], [0x72b8ff, 2.0, [-7, 3, -5]], [0x5bd5ff, 1.2, [6, 3, -5]],
  ]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(...position);
    scene.add(light);
  }
  const grid = new THREE.GridHelper(36, 42, 0x31506a, 0x243c51);
  grid.position.y = -.035;
  grid.material.transparent = true;
  grid.material.opacity = .29;
  scene.add(grid);

  const surface = document.createElement('canvas');
  surface.width = surface.height = 128;
  const context = surface.getContext('2d');
  const shade = context.createRadialGradient(64, 64, 11, 64, 64, 63);
  shade.addColorStop(0, '#03060b');
  shade.addColorStop(.48, 'rgba(3, 6, 11, .78)');
  shade.addColorStop(1, 'rgba(3, 6, 11, 0)');
  context.fillStyle = shade;
  context.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 12),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(surface), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .012;
  scene.add(shadow);
  return probe;
}

export function mountBatteryViewer(container, { result, context, autoRotate = true } = {}) {
  const root = node('section', 'evb');
  root.setAttribute('aria-label', 'Battery pack result viewer');
  const view = node('div', 'evb-view');
  const canvasHost = node('div', 'evb-canvas');
  const overlay = node('div', 'evb-overlay');
  const head = node('div', 'evb-view-head');
  const mode = node('span', 'evb-mode');
  const scope = node('span', 'evb-scope');
  head.append(mode, scope);
  const controlsBar = node('div', 'evb-toolbar');
  const interaction = node('span', 'evb-help', 'Drag to rotate · Scroll to zoom · Right-drag to pan');
  const rotate = button('evb-control', 'Pause rotation');
  const reset = button('evb-control', 'Reset view');
  const carToggle = button('evb-control', 'Battery close-up');
  carToggle.setAttribute('aria-label', 'Switch to battery close-up');
  controlsBar.append(interaction, carToggle, rotate, reset);
  view.append(canvasHost, overlay, head, controlsBar);

  const panel = node('aside', 'evb-panel');
  const title = node('h2', '', 'Pack readout');
  const list = node('div', 'evb-metrics');
  const detail = node('div', 'evb-detail');
  detail.setAttribute('aria-live', 'polite');
  const warnings = node('ul', 'evb-warnings');
  panel.append(title, list, detail, warnings);
  root.append(view, panel);
  container.append(root);

  const abort = new AbortController();
  const signal = abort.signal;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let spinning = autoRotate && !motion?.matches;
  let mouseBusy = false;
  let pinsBusy = false;
  let resumeAt = 0;
  let selected = 'soh';
  let data = adaptResult(result, context);
  let animation = 0;
  let lastTime = 0;
  let active = true;
  let inViewport = true;
  let needsRender = true;
  let controls;
  let renderer;
  let scene;
  let camera;
  let probe;
  let pack;
  let car;
  let showCar = true;
  let outline;
  let resize;
  let intersection;
  let width = 0;
  let height = 0;
  const parts = new Map();

  for (const definition of METRICS) {
    const line = node('span', 'evb-leader');
    const pin = button('evb-pin', definition.pin);
    pin.setAttribute('aria-label', 'Inspect ' + definition.label);
    const item = button('evb-metric');
    const label = node('span', '', definition.label);
    const value = node('strong');
    item.append(label, value);
    pin.addEventListener('click', () => select(definition.id), { signal });
    item.addEventListener('click', () => select(definition.id), { signal });
    overlay.append(line, pin);
    list.append(item);
    parts.set(definition.id, { pin, line, item, value, anchor: new THREE.Vector3(...definition.anchor) });
  }

  function redrawReadout() {
    const field = data.fields[selected];
    mode.textContent = data.mode;
    scope.textContent = data.scope + (data.version ? ' · v' + data.version : '');
    for (const [id, part] of parts) {
      const current = id === selected;
      part.value.textContent = data.fields[id].value;
      part.pin.setAttribute('aria-pressed', String(current));
      part.item.setAttribute('aria-pressed', String(current));
    }
    const next = [
      node('span', 'evb-origin', field.source),
      node('h3', '', field.value),
      node('p', '', field.description),
    ];
    if (field.fill !== undefined && field.fill !== null) {
      const meter = node('div', 'evb-meter');
      const fill = node('span');
      fill.style.width = Math.min(100, Math.max(0, field.fill)) + '%';
      meter.setAttribute('aria-hidden', 'true');
      meter.append(fill);
      next.push(meter);
    }
    for (const [term, amount] of field.facts ?? []) {
      const item = node('div', 'evb-fact');
      item.append(node('span', '', term), node('strong', '', amount));
      next.push(item);
    }
    detail.replaceChildren(...next);
    warnings.replaceChildren(...Array.from(new Set(data.warnings)).map(text => node('li', '', text)));
    warnings.hidden = !data.warnings.length;
    pack?.update(data.soh, data.soc);
    needsRender = true;
  }

  function positionOutline() {
    if (!outline) return;
    const info = METRICS.find(metric => metric.id === selected);
    outline.position.set(...info.center);
    outline.scale.set(...info.size);
  }

  function select(id) {
    if (!active || !parts.has(id)) return;
    selected = id;
    resumeAt = performance.now() + 4200;
    positionOutline();
    redrawReadout();
  }

  function syncRotationButton() {
    rotate.textContent = spinning ? 'Pause rotation' : 'Start rotation';
  }

  function positionPins() {
    // Stable screen-space slots: never sort labels by their rotating anchors.
    const slots = { soh: [0, 0], capacity: [1, 0], soc: [0, 1], temperature: [0, 2], range: [1, 2] };
    const inset = width < 475 ? 44 : 62;
    const top = 112;
    const span = Math.max(100, height - top - 115);
    for (const [id, part] of parts) {
      const [side, row] = slots[id];
      const labelX = side ? width - inset : inset;
      const labelY = top + span * row / 2;
      part.pin.hidden = false;
      part.pin.style.transform = 'translate(' + labelX + 'px,' + labelY + 'px) translate(-50%, -50%)';
      const projected = part.anchor.clone().project(camera);
      const visible = projected.z > -1 && projected.z < 1 && Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1;
      // Only the selected connector is drawn, preventing crossing leader lines.
      // Keep the label usable even when zoom or pan moves its anchor offscreen.
      part.line.hidden = id !== selected || !visible;
      const x = (projected.x + 1) * width / 2;
      const y = (1 - projected.y) * height / 2;
      const dx = labelX - x;
      const dy = labelY - y;
      part.line.style.width = Math.hypot(dx, dy) + 'px';
      part.line.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + Math.atan2(dy, dx) + 'rad)';
    }
  }

  function resetCamera() {
    const factor = Math.max(1, 1.05 / camera.aspect);
    if (showCar) {
      camera.position.set(15.6 * factor, 12.9 * factor, 18.5 * factor);
      controls.target.set(0, 1.55, 0);
    } else {
      camera.position.set(8.42 * factor, 7.16 * factor, 9.95 * factor);
      controls.target.set(-.15, .61, 0);
    }
    controls.update(0);
    resumeAt = performance.now() + 1500;
    needsRender = true;
  }

  function frame(time) {
    if (!active) return;
    animation = requestAnimationFrame(frame);
    const delta = lastTime ? Math.min(.05, (time - lastTime) / 1000) : 0;
    lastTime = time;
    if (!inViewport || document.hidden || !width || !height) return;
    controls.autoRotate = spinning && !mouseBusy && !pinsBusy && time >= resumeAt;
    const moved = controls.update(delta);
    if (moved || needsRender) {
      renderer.render(scene, camera);
      positionPins();
      needsRender = false;
    }
  }

  redrawReadout();
  syncRotationButton();
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute('aria-label', 'Interactive battery pack. Arrow keys rotate, plus or minus zoom.');
    canvasHost.append(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = .085;
    controls.minDistance = 7.9;
    controls.maxDistance = 65;
    controls.minPolarAngle = Math.PI * .11;
    controls.maxPolarAngle = Math.PI * .49;
    controls.autoRotateSpeed = .82;
    controls.rotateSpeed = .64;
    controls.zoomSpeed = .83;
    controls.panSpeed = .58;
    controls.maxTargetRadius = 4.3;
    probe = addStage(scene, renderer);
    pack = makePack();
    scene.add(pack.root);
    car = makeXrayCar();
    scene.add(car);
    const outlineBox = new THREE.BoxGeometry(1, 1, 1);
    const outlineEdges = new THREE.EdgesGeometry(outlineBox);
    outlineBox.dispose();
    outline = new THREE.LineSegments(
      outlineEdges,
      new THREE.LineBasicMaterial({ color: 0x65dfff, transparent: true, opacity: .55, depthTest: false }),
    );
    scene.add(outline);
    positionOutline();
    pack.update(data.soh, data.soc);
    const size = () => {
      const first = !width || !height;
      width = canvasHost.clientWidth;
      height = canvasHost.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      if (first) resetCamera();
      needsRender = true;
    };
    size();
    resize = new ResizeObserver(size);
    resize.observe(canvasHost);
    intersection = new IntersectionObserver(entries => { inViewport = entries[0].isIntersecting; });
    intersection.observe(view);

    const engage = () => { mouseBusy = true; };
    const release = () => { mouseBusy = false; resumeAt = performance.now() + 3400; };
    controls.addEventListener('start', engage);
    controls.addEventListener('end', release);
    for (const { pin } of parts.values()) {
      pin.addEventListener('pointerenter', () => { pinsBusy = true; }, { signal });
      pin.addEventListener('pointerleave', () => { pinsBusy = false; }, { signal });
    }
    motion?.addEventListener('change', event => {
      if (event.matches) { spinning = false; syncRotationButton(); }
    }, { signal });
    rotate.addEventListener('click', () => {
      spinning = !spinning;
      if (spinning) resumeAt = 0;
      syncRotationButton();
    }, { signal });
    reset.addEventListener('click', resetCamera, { signal });
    carToggle.addEventListener('click', () => {
      showCar = !showCar;
      car.visible = showCar;
      carToggle.textContent = showCar ? 'Battery close-up' : 'Show X-ray car';
      carToggle.setAttribute('aria-label', showCar ? 'Switch to battery close-up' : 'Show X-ray car');
      resetCamera();
    }, { signal });
    renderer.domElement.addEventListener('keydown', event => {
      const allowed = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=','-'];
      if (!allowed.includes(event.key)) return;
      event.preventDefault();
      const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if (event.key === 'ArrowLeft') orbit.theta -= .17;
      if (event.key === 'ArrowRight') orbit.theta += .17;
      if (event.key === 'ArrowUp') orbit.phi -= .13;
      if (event.key === 'ArrowDown') orbit.phi += .13;
      if (event.key === '+' || event.key === '=') orbit.radius *= .88;
      if (event.key === '-') orbit.radius *= 1.13;
      camera.position.setFromSpherical(orbit).add(controls.target);
      controls.update(0);
      release();
    }, { signal });
    renderer.domElement.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      root.dataset.renderState = 'paused';
      interaction.textContent = '3D paused while graphics recover. Results are still available.';
    }, { signal });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      root.dataset.renderState = 'ready';
      interaction.textContent = 'Drag to rotate · Scroll to zoom · Right-drag to pan';
      needsRender = true;
    }, { signal });
    root.dataset.renderState = 'ready';
    animation = requestAnimationFrame(frame);
  } catch {
    controls?.dispose();
    if (scene) disposeScene(scene);
    probe?.dispose();
    renderer?.dispose();
    scene = probe = renderer = controls = pack = outline = null;
    root.dataset.renderState = 'fallback';
    canvasHost.replaceChildren(node('p', 'evb-fallback', '3D is unavailable on this device. Select a result in Pack readout.'));
    overlay.hidden = true;
    rotate.hidden = reset.hidden = carToggle.hidden = interaction.hidden = true;
  }

  return {
    setResult(nextResult, nextContext = {}) {
      if (!active) return;
      data = adaptResult(nextResult, nextContext);
      redrawReadout();
    },
    select,
    dispose() {
      if (!active) return;
      active = false;
      abort.abort();
      cancelAnimationFrame(animation);
      resize?.disconnect();
      intersection?.disconnect();
      controls?.dispose();
      if (scene) disposeScene(scene);
      probe?.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      root.remove();
    },
  };
}
