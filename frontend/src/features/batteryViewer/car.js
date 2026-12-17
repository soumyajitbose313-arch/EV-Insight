import * as THREE from 'three';

// Stylized EV proportions: contextual geometry, not a vehicle-specific scan.
// Transparent surfaces never write depth, keeping the pack readable through them.
export function makeXrayCar() {
  const root = new THREE.Group();
  root.name = 'X-ray vehicle';
  const skin = new THREE.MeshStandardMaterial({ metalness: .55, roughness: .32, color: 0x87a7b9, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.MeshBasicMaterial({ color: 0x63bde8, transparent: true, opacity: .055, side: THREE.DoubleSide, depthWrite: false });
  const frame = new THREE.MeshStandardMaterial({ color: 0x6399b2, metalness: .65, roughness: .38, transparent: true, opacity: .32, depthWrite: false });
  const tire = new THREE.MeshStandardMaterial({ color: 0x223c50, metalness: .15, roughness: .8, transparent: true, opacity: .93, depthWrite: false });
  const rim = new THREE.MeshStandardMaterial({ color: 0x94c6da, metalness: .78, roughness: .28, transparent: true, opacity: .88, depthWrite: false });
  const line = new THREE.LineBasicMaterial({ color: 0x93d8f3, transparent: true, opacity: .28, depthWrite: false });
  const faint = new THREE.LineBasicMaterial({ color: 0x70bedf, transparent: true, opacity: .19, depthWrite: false });

  function curve(points, material = line, closed = false) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed, 'centripetal');
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.getPoints(points.length * 12)), material));
  }
  function bar(a, b, radius = .055, material = frame) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, start.distanceTo(end), 8), material);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
    root.add(mesh);
  }
  function surface(rows, material) {
    const positions = [], indices = [];
    rows.forEach(row => row.forEach(p => positions.push(...p)));
    const count = rows[0].length;
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < count - 1; j++) {
      const a = i * count + j, b = a + count;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    root.add(new THREE.Mesh(geometry, material));
  }

  // Cross-sections of the lower body: nose (+X), shoulders and rear deck.
  const sections = [
    [-9.25, 3.03, 3.40], [-8.35, 3.44, 3.85], [-6.2, 3.65, 4.05],
    [-4.7, 3.48, 3.98], [-2, 3.30, 3.85], [1.8, 3.21, 3.85],
    [4.7, 3.31, 3.99], [6.2, 3.34, 4.05], [8.3, 3.22, 3.85], [9.35, 2.94, 3.55],
  ];
  for (const side of [-1, 1]) {
    curve(sections.map(([x, y, z]) => [x, y, z * side]));
    curve([[-9.25, .98, side * 2.9], [-8.2, .65, side * 3.6], [-4.3, .55, side * 3.65],
      [4.3, .55, side * 3.65], [8.3, .65, side * 3.6], [9.35, .98, side * 2.9]], faint);
    // Side panels are cut around the wheel openings below.
    // Structural sills sit outside the battery tray.
    bar([-4.5, .40, side * 3.53], [4.6, .40, side * 3.53], .13);
    curve([[-7.8, 2.63, side * 3.6], [-5, 3.28, side * 3.4], [-3.4, 4.75, side * 2.91],
      [-1.8, 5.02, side * 2.86], [1.25, 4.94, side * 2.84], [3.2, 4.13, side * 3.15], [4.75, 2.72, side * 3.87]]);
    // A/B/C pillars and understated door seams.
    bar([.1, 2.81, side * 3.79], [.1, 4.96, side * 2.85], .055);
    curve([[-3.8, 4.45, side * 3.02], [-4.6, 2.91, side * 3.89], [-4.4, 1.05, side * 3.72]], faint);
    curve([[.1, 2.81, side * 3.79], [.2, 1.03, side * 3.67]], faint);
    curve([[3.2, 3.99, side * 3.17], [4.05, 2.76, side * 3.82], [3.9, 1.03, side * 3.7]], faint);
    for (const x of [-3.4, 2.75]) bar([x, 2.58, side * 3.8], [x + .47, 2.58, side * 3.8], .025, rim);

    for (const x of [-6.25, 6.25]) {
      const arch = [];
      for (let i = 0; i <= 32; i++) {
        const theta = Math.PI * i / 32;
        arch.push([x + 1.85 * Math.cos(theta), 1.47 + 1.85 * Math.sin(theta), side * 4.0]);
      }
      curve(arch);
      const wheel = new THREE.Group();
      wheel.position.set(x, 1.48, side * 4.02);
      root.add(wheel);
      // Torus axis is Z: the wheels run along the vehicle's X axis.
      const rubber = new THREE.Mesh(new THREE.TorusGeometry(1.17, .36, 20, 64), tire);
      rubber.scale.z = 1.45;
      wheel.add(rubber);
      for (const depth of [-.34, .34]) {
        const lip = new THREE.Mesh(new THREE.TorusGeometry(1.04, .045, 6, 48), rim);
        lip.position.z = depth;
        wheel.add(lip);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .75, 16), rim);
      hub.rotation.x = Math.PI / 2;
      wheel.add(hub);
      for (let i = 0; i < 5; i++) {
        const theta = i * Math.PI * 2 / 5;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(.76, .19, .10), rim);
        spoke.position.set(Math.cos(theta) * .65, Math.sin(theta) * .65, side * .36);
        spoke.rotation.z = theta + .12;
        wheel.add(spoke);
      }
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(.79, .79, .06, 32), frame);
      disc.rotation.x = Math.PI / 2;
      wheel.add(disc);
      bar([x, 1.48, side * 3.6], [x, .8, side * 2.9], .09);
      bar([x - .6, .65, side * 3.1], [x, 1.48, side * 3.9], .055);
    }
  }

  // Curved translucent roof and glazing; sparse perimeter lines avoid visual clutter.
  const roof = [[-3.4, 4.75, 2.91], [-2.5, 5, 2.88], [-.5, 5.07, 2.84], [1.25, 4.94, 2.84]];
  surface(roof.map(([x, y, z]) => [[x, y, -z], [x, y + .14, 0], [x, y, z]]), skin);
  for (const [x, y, z] of [roof[0], roof[3]]) curve([[x, y, -z], [x, y + .14, 0], [x, y, z]]);
  surface([[[-3.4, 4.75, -2.91], [-3.4, 4.89, 0], [-3.4, 4.75, 2.91]],
    [[-5.6, 3.01, -3.65], [-5.6, 3.2, 0], [-5.6, 3.01, 3.65]]], glass);
  surface([[[1.25, 4.94, -2.84], [1.25, 5.08, 0], [1.25, 4.94, 2.84]],
    [[4.75, 2.72, -3.87], [4.75, 2.96, 0], [4.75, 2.72, 3.87]]], glass);
  for (const section of [sections.slice(0, 3), sections.slice(6)]) {
    surface(section.map(([x, y, z]) => [[x, y, -z], [x, y + .19, 0], [x, y, z]]), skin);
  }
  for (const x of [-6.25, 6.25]) bar([x, 1.25, -3.8], [x, 1.25, 3.8], .085);
  for (const [x, y, z] of [sections[0], sections.at(-1)]) {
    curve([[x, y, -z], [x + Math.sign(x) * .15, y + .08, 0], [x, y, z]]);
    curve([[x, 1.05, -z], [x + Math.sign(x) * .12, .83, 0], [x, 1.05, z]], faint);
  }
  const headlight = new THREE.LineBasicMaterial({ color: 0xc6efff, transparent: true, opacity: .8, depthWrite: false });
  const taillight = new THREE.LineBasicMaterial({ color: 0xf6a17b, transparent: true, opacity: .5, depthWrite: false });
  for (const side of [-1, 1]) {
    curve([[8.18, 2.33, side * 3.53], [8.8, 2.12, side * 2.98], [9.02, 2.02, side * 1.91]], headlight);
    curve([[-8.4, 2.52, side * 3.5], [-9.07, 2.20, side * 2.75], [-9.25, 2.16, side * 1.93]], taillight);
    curve([[3.08, 3.25, side * 3.45], [3.2, 3.25, side * 4.25], [2.77, 3.22, side * 4.37], [2.61, 3.16, side * 3.89]], faint, true);
  }

  // Faceted coupe-SUV panels with actual wheel-opening contours.
  const cladding = new THREE.MeshStandardMaterial({color: 0x1d3446, metalness: .45, roughness: .46, transparent: true, opacity: .48, side: THREE.DoubleSide, depthWrite: false});
  const led = new THREE.MeshBasicMaterial({color: 0xd8f7ff});
  const rearLed = new THREE.MeshBasicMaterial({color: 0xf17859});
  function polygon(points, material) {
    const shape = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ShapeGeometry(shape);
    const pos = g.attributes.position;
    for (let i=0;i<pos.count;i++) pos.setZ(i, points[0][2]);
    g.computeVertexNormals();
    root.add(new THREE.Mesh(g, material));
  }
  for (const side of [-1,1]) {
    const z = side * 3.94;
    polygon([[-4.32,1.05,z],[-4.32,3.49,z],[-2,3.30,z],[1.8,3.21,z],[4.3,3.32,z],[4.3,1.05,z],[2.7,.75,z],[-3.4,.75,z]],skin);
    for (const x of [-6.25,6.25]) {
      const rows=[];
      for(let i=0;i<=24;i++) {
        const t=Math.PI*i/24;
        rows.push([[x+1.76*Math.cos(t),1.48+1.76*Math.sin(t),side*4.12], [x+1.98*Math.cos(t),1.48+1.98*Math.sin(t),side*4.06]]);
      }
      surface(rows,cladding);
    }
    polygon([[8.18,1.12,z],[9.35,1.35,z],[9.35,2.94,z],[8.3,3.22,z],[7.9,3.3,z],[8.18,2.4,z]],skin);
    polygon([[-8.18,1.12,z],[-9.25,1.35,z],[-9.25,3.03,z],[-8.35,3.44,z],[-7.9,3.5,z],[-8.18,2.4,z]],skin);
    // Deep sill, sharply raked C-pillar and rear quarter glass.
    polygon([[-4.3,.66,z],[-4.3,1.04,z],[4.3,1.04,z],[4.3,.66,z]],cladding);
    polygon([[-6.7,3.5,side*3.45],[-3.4,4.75,side*3.45],[-2.85,4.80,side*3.45],[-5.2,3.35,side*3.45]],skin);
    bar([.1,3.28,side*3.8],[.1,4.96,side*2.85],.095);
    // Angular C-signature lighting, a broad nose, and sculpted hood creases.
    for(const [a,b] of [ [[9.43,2.94,side*1.9],[9.43,2.94,side*3.2]], [[9.43,2.94,side*3.2],[9.43,1.91,side*3.2]], [[9.43,1.91,side*3.2],[9.43,1.91,side*2.75]] ]) bar(a,b,.033,led);
    for(const [a,b] of [ [[-9.35,3.02,side*.2],[-9.35,3.02,side*3.1]], [[-9.35,3.02,side*3.1],[-9.35,2.25,side*3.1]] ]) bar(a,b,.027,rearLed);
    curve([[4.7,3.44,side*2.15],[6.3,3.49,side*2.45],[8.6,3.17,side*2.65]],line);
    bar([-7.6,3.77,side*3.25],[-7.6,3.77,side*.1],.065,frame);
  }
  surface([[[9.36,1.2,-3.55],[9.56,1.4,0],[9.36,1.2,3.55]],[[9.36,2.94,-3.55],[9.56,2.99,0],[9.36,2.94,3.55]]],skin);
  surface([[[9.58,1.34,-2.6],[9.58,1.34,2.6]],[[9.58,1.78,-2.6],[9.58,1.78,2.6]]],cladding);
  surface([[[-9.26,1.25,-3.4],[-9.26,1.25,3.4]],[[-9.26,3.03,-3.4],[-9.26,3.03,3.4]]],skin);
  // Raise the cabin into SUV proportions while retaining the underfloor pack scale.
  root.traverse(object => {
    if (!object.geometry) return;
    const positions=object.geometry.attributes.position;
    if (!positions || object.position.lengthSq()>0) return;
    for(let i=0;i<positions.count;i++) {
      const y=positions.getY(i);
      if(y>3.6) positions.setY(i, y+(y-3.6)*.55);
    }
    positions.needsUpdate=true;
    object.geometry.computeBoundingSphere();
    object.geometry.computeVertexNormals();
  });
  return root;
}
