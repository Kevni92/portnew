import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  Vector3,
} from 'three';
import { locateInMeters } from './local-frame';

const shipLocation = { latitude: 52.46, longitude: 4.5686 };
export const previewLocation = { latitude: 52.46, longitude: 4.5700, spanKm: 0.45 };

function yardBetween(from: Vector3, to: Vector3, radius: number, material: MeshPhongMaterial) {
  const direction = to.clone().sub(from);
  const spar = new Mesh(new CylinderGeometry(radius * 0.65, radius, direction.length(), 8), material);
  spar.position.copy(from).lerp(to, 0.5);
  spar.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize());
  return spar;
}

export function createShipPreview() {
  const vessel = new Group();
  const rig = new Group();
  vessel.add(rig);
  const hullMaterial = new MeshPhongMaterial({ color: '#39231a', flatShading: true });
  const stripeMaterial = new MeshPhongMaterial({ color: '#a96e38', flatShading: true });
  const deckMaterial = new MeshPhongMaterial({ color: '#b88a59' });
  const trimMaterial = new MeshPhongMaterial({ color: '#503829' });
  const sailMaterial = new MeshPhongMaterial({ color: '#ecd9aa', emissive: '#35291c', side: DoubleSide });
  const shadow = new Mesh(new CircleGeometry(1, 24), new MeshBasicMaterial({ color: '#040e1a', transparent: true, opacity: 0.36, depthWrite: false }));
  shadow.rotateX(-Math.PI / 2);
  shadow.position.set(1.7, 0.3, -0.5);
  shadow.scale.set(5.2, 13.5, 1);
  vessel.add(shadow);

  const hullOutline = [
    [-2.4, 7], [-3.6, 4.8], [-3.8, 1.2], [-3.55, -4], [-2.8, -8.3], [-1.4, -11.2], [0, -14],
    [1.4, -11.2], [2.8, -8.3], [3.55, -4], [3.8, 1.2], [3.6, 4.8], [2.4, 7], [2.1, 11], [-2.1, 11],
  ] as const;
  const rings = [
    { y: -1.6, x: 0.58, z: 0.82 },
    { y: 0.35, x: 0.98, z: 0.95 },
    { y: 1.35, x: 1.04, z: 0.99 },
    { y: 1.72, x: 1.04, z: 1 },
    { y: 2.45, x: 0.97, z: 1 },
  ];
  const vertices: number[] = [];
  const faces: number[] = [];
  const hull = new BufferGeometry();
  for (const { y, x: width, z: length } of rings) {
    for (const [x, z] of hullOutline) vertices.push(x * width, y + Math.max(0, z - 6) * 0.12, z * length);
  }
  const stride = hullOutline.length;
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    const start = faces.length;
    for (let i = 0; i < stride; i += 1) {
      const a = ring * stride + i;
      const b = ring * stride + (i + 1) % stride;
      faces.push(a + stride, b + stride, a, b + stride, b, a);
    }
    hull.addGroup(start, faces.length - start, ring === 2 ? 1 : 0);
  }
  const center = vertices.length / 3;
  vertices.push(0, 2.45, 0);
  const deckStart = faces.length;
  const deck = (rings.length - 1) * stride;
  for (let i = 0; i < stride; i += 1) faces.push(center, deck + (i + 1) % stride, deck + i);
  hull.addGroup(deckStart, faces.length - deckStart, 2);
  hull.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
  hull.setIndex(faces);
  hull.computeVertexNormals();
  rig.add(new Mesh(hull, [hullMaterial, stripeMaterial, deckMaterial]));

  const quarterdeck = new Mesh(new BoxGeometry(4.2, 1.75, 4.8), trimMaterial);
  quarterdeck.position.set(0, 3.32, 7.7);
  rig.add(quarterdeck);
  const cabinRoof = new Mesh(new BoxGeometry(4.38, 0.35, 4.95), deckMaterial);
  cabinRoof.position.copy(quarterdeck.position).y = 4.25;
  rig.add(cabinRoof);
  for (const x of [-1.32, 0, 1.32]) {
    const pane = new Mesh(new BoxGeometry(0.66, 0.53, 0.07), stripeMaterial);
    pane.position.set(x, 3.61, 10.12);
    rig.add(pane);
  }
  for (const z of [-5, -2.35, 3.0]) {
    const hatch = new Mesh(new BoxGeometry(2.4, 0.28, 1.25), trimMaterial);
    hatch.position.set(0, 2.53, z);
    rig.add(hatch);
  }
  rig.add(yardBetween(new Vector3(0, 2.4, -10), new Vector3(0, 5.3, -17.5), 0.27, deckMaterial));

  const sailMeshes: Mesh[] = [];
  const stays: number[] = [];
  for (const mast of [{ z: -6, height: 14.5, width: 7 }, { z: 0, height: 18, width: 8.6 }, { z: 6, height: 12, width: 5.1 }]) {
    const spar = new Mesh(new CylinderGeometry(0.17, 0.33, mast.height, 8), deckMaterial);
    spar.position.set(0, mast.height / 2 + 2.4, mast.z);
    rig.add(spar);
    for (const [level, size] of [[mast.height - 2, 1], [mast.height + 0.76, 0.61]] as const) {
      const width = mast.width * size;
      const yard = new Mesh(new BoxGeometry(width + 0.45, 0.24, 0.24), trimMaterial);
      yard.position.set(0, level, mast.z - 0.19);
      rig.add(yard);

      const points: number[] = [];
      const faces: number[] = [];
      const cuts = 8;
      for (let row = 0; row <= cuts; row += 1) {
        const v = row / cuts;
        for (let column = 0; column <= cuts; column += 1) {
          const u = column / cuts;
          const curve = Math.sin(Math.PI * u);
          points.push((u - 0.5) * width * (1 - 0.10 * v), -v * width * 0.42 - curve * v * 0.4,
            -0.18 - curve * Math.sin(v * 2.3) * width * 0.22);
          if (column < cuts && row < cuts) {
            const a = row * (cuts + 1) + column;
            faces.push(a, a + 1, a + cuts + 1, a + 1, a + cuts + 2, a + cuts + 1);
          }
        }
      }
      const sail = new BufferGeometry();
      sail.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
      sail.setIndex(faces);
      sail.computeVertexNormals();
      const mesh = new Mesh(sail, sailMaterial);
      mesh.position.copy(yard.position);
      sailMeshes.push(mesh);
      rig.add(mesh);
    }
    for (const side of [-1, 1]) stays.push(0, mast.height * 0.72, mast.z, side * 3.0, 2.65, mast.z + 1.7);
    stays.push(0, mast.height + 0.8, mast.z, 0, 4.55, mast.z - 7);
  }
  const rope = new BufferGeometry();
  rope.setAttribute('position', new BufferAttribute(new Float32Array(stays), 3));
  rig.add(new LineSegments(rope, new LineBasicMaterial({ color: '#8a7561', transparent: true, opacity: 0.54 })));

  locateInMeters(vessel, shipLocation.latitude, shipLocation.longitude);
  vessel.rotateY(-0.88);
  vessel.visible = false;

  function animate(seconds: number): void {
    rig.position.y = Math.sin(seconds * 1.45) * 0.23;
    rig.rotation.set(Math.sin(seconds * 1.12) * 0.018, 0, Math.sin(seconds * 1.41 + 0.8) * 0.044);
    for (const [index, sail] of sailMeshes.entries()) sail.rotation.z = Math.sin(seconds * 1.7 + index * 0.6) * 0.026;
  }

  return { mesh: vessel, animate };
}
