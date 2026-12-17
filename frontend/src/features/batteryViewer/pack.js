import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Illustrative, platform-neutral pack. All modules share the same treatment.
export function makePack() {
  const root = new THREE.Group();
  const materials = {
    dark: new THREE.MeshStandardMaterial({ color: 0x1c2939, metalness: .58, roughness: .46 }),
    black: new THREE.MeshStandardMaterial({ color: 0x121824, metalness: .22, roughness: .59 }),
    alloy: new THREE.MeshStandardMaterial({ color: 0x8599af, metalness: .78, roughness: .28 }),
    edge: new THREE.MeshStandardMaterial({ color: 0xb5c7d8, metalness: .71, roughness: .24 }),
    module: new THREE.MeshStandardMaterial({ color: 0x2a86a1, metalness: .65, roughness: .3 }),
    lid: new THREE.MeshStandardMaterial({ color: 0x6098ac, metalness: .72, roughness: .3 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xf36629, metalness: .27, roughness: .32 }),
    aqua: new THREE.MeshStandardMaterial({ color: 0x237b9a, emissive: 0x028cad, emissiveIntensity: .25, metalness: .49, roughness: .3 }),
    board: new THREE.MeshStandardMaterial({ color: 0x244e50, metalness: .22, roughness: .53 }),
  };
  const subdivisions = new Map();
  const batches = new Map();
  const transform = new THREE.Object3D();

  function repeat(geometry, material, x, y, z, rotation = 0) {
    const key = geometry.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key, { geometry, material, matrices: [] });
    transform.position.set(x, y, z);
    transform.rotation.set(0, rotation, 0);
    transform.updateMatrix();
    batches.get(key).matrices.push(transform.matrix.clone());
  }

  function block(w, h, d, radius, material, x, y, z, rotation = 0) {
    const dimensions = [w, h, d, radius].join('/');
    if (!subdivisions.has(dimensions)) {
      subdivisions.set(dimensions, radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d));
    }
    repeat(subdivisions.get(dimensions), materials[material], x, y, z, rotation);
  }

  const bolt = new THREE.CylinderGeometry(.077, .083, .06, 6);
  const washer = new THREE.CylinderGeometry(.108, .108, .023, 12);
  const socket = new THREE.CylinderGeometry(.036, .036, .008, 6);
  function fastener(x, y, z) {
    repeat(washer, materials.dark, x, y + .012, z);
    repeat(bolt, materials.alloy, x, y + .05, z, .25);
    repeat(socket, materials.dark, x, y + .082, z, .25);
  }

  // Layered enclosure, frame rails and mounting ears.
  block(10.82, .22, 6.26, .13, 'alloy', 0, .19, 0);
  block(10.68, .18, 6.11, .08, 'dark', 0, .37, 0);
  block(10.13, .19, 5.66, .10, 'black', 0, .50, 0);
  for (const side of [-1, 1]) {
    const z = 2.96 * side;
    block(10.58, .35, .23, .06, 'alloy', 0, .58, z);
    block(10.10, .047, .18, .02, 'edge', 0, .779, z);
    block(10.39, .054, .044, .012, 'dark', 0, .48, 3.093 * side);
    block(5.95, .34, .29, .067, 'alloy', 5.22 * side, .59, 0, Math.PI / 2);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) {
      block(.86, .17, .50, .09, 'alloy', x, .25, side * 3.21);
      fastener(x, .335, side * 3.33);
    }
    for (let i = -5; i <= 5; i++) fastener(i * .94, .80, z);
  }
  for (const x of [-5.22, 5.22]) {
    for (const z of [-2.34, -1.18, 0, 1.18, 2.34]) fastener(x, .76, z);
  }

  // Ten prismatic modules with ribbed lids, terminals and restraint brackets.
  for (const z of [-1.31, 1.31]) {
    for (const x of [-3.81, -2.25, -.69, .87, 2.43]) {
      block(1.41, .13, 2.23, .042, 'dark', x, .61, z);
      block(1.33, .64, 2.12, .054, 'module', x, .98, z);
      block(1.28, .082, 2.07, .035, 'lid', x, 1.327, z);
      block(1.11, .052, 1.75, .021, 'alloy', x, 1.39, z);
      for (let rib = -5; rib <= 5; rib++) block(1.08, .025, .044, .009, 'edge', x, 1.424, z + rib * .144);
      for (const a of [-1, 1]) {
        block(.19, .625, 1.97, .022, 'dark', x + a * .62, .993, z);
        block(1.29, .112, .19, .024, 'alloy', x, 1.354, z + a * .95);
        fastener(x + .49, 1.414, z + a * .95);
      }
      block(.5, .024, .16, .008, 'black', x - .15, 1.442, z + .57);
      for (const terminal of [-.27, .27]) {
        const tipZ = z - Math.sign(z) * .94;
        block(.20, .12, .23, .024, 'black', x + terminal, 1.44, tipZ);
        block(.13, .065, .16, .02, terminal < 0 ? 'alloy' : 'copper', x + terminal, 1.52, tipZ);
      }
    }
  }

  // Cooling rails, a service bay and the orange high voltage harness.
  for (const z of [-2.57, 2.57]) {
    block(8.02, .20, .33, .064, 'dark', -.65, .67, z);
    block(7.91, .059, .169, .028, 'aqua', -.65, .793, z);
    for (let n = 0; n < 13; n++) block(.035, .053, .19, .01, 'edge', -4.27 + n * .595, .824, z);
  }
  block(1.73, .16, 4.94, .08, 'dark', 4.19, .62, 0);
  block(1.59, .67, 1.96, .10, 'dark', 4.12, 1.00, -1.36);
  block(1.54, .102, 1.89, .041, 'alloy', 4.12, 1.378, -1.36);
  for (let n = 0; n < 9; n++) block(.053, .096, 1.62, .018, 'edge', 3.53 + n * .15, 1.466, -1.36);
  block(1.51, .38, 1.89, .054, 'black', 4.13, .879, 1.37);
  block(1.38, .06, 1.74, .03, 'board', 4.13, 1.10, 1.37);
  for (const x of [3.76, 4.26, 4.65]) {
    for (const z of [.92, 1.41, 1.89]) block(.22, .08, .27, .018, 'black', x, 1.17, z);
  }
  for (const z of [-.88, -.36, .27]) {
    block(.31, .27, .32, .055, 'black', 4.98, 1.02, z);
    block(.22, .184, .25, .04, 'copper', 5.18, 1.02, z);
  }

  function cable(points, radius = .048) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), false, 'centripetal');
    const geometry = new THREE.TubeGeometry(curve, points.length * 7, radius, 9, false);
    root.add(new THREE.Mesh(geometry, materials.copper));
  }
  for (const sign of [-1, 1]) {
    cable([[-4.55, .86, sign * .14], [-4.12, 1.09, sign * .14], [1.85, 1.09, sign * .14],
      [3.43, 1.08, sign * .14], [3.72, 1.03, sign * .45], [4.79, 1.03, sign * .45]], .078);
    for (const x of [-3.81, -2.25, -.69, .87, 2.43]) {
      cable([[x + .27, 1.57, sign * .37], [x + .27, 1.52, sign * .26],
        [x + .34, 1.28, sign * .18], [x + .40, 1.09, sign * .14]], .043);
      block(.12, .10, .21, .018, 'black', x - .08, 1.09, sign * .14);
    }
  }

  for (const { geometry, material, matrices } of batches.values()) {
    const instances = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, index) => instances.setMatrixAt(index, matrix));
    instances.computeBoundingSphere();
    root.add(instances);
  }

  // These are pack-level status bars, separate from the identical physical modules.
  function statusBar(y, color) {
    const geometry = new THREE.BoxGeometry(1, .042, .034);
    const track = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0x122434 }));
    const fill = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
    track.position.set(-1.8, y, 3.086);
    track.scale.x = 5.4;
    fill.position.z = 3.112;
    fill.position.y = y;
    root.add(track, fill);
    return { update(value) {
      const length = value === null ? 0 : Math.min(100, Math.max(0, value)) * .054;
      fill.visible = length > 0;
      fill.scale.x = Math.max(length, .00001);
      fill.position.x = -4.5 + length / 2;
    } };
  }
  const health = statusBar(.65, 0x61dfff);
  const charge = statusBar(.55, 0x3ca4fe);
  return { root, update(soh, soc) { health.update(soh); charge.update(soc); } };
}
