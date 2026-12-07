import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  Vector3,
} from 'three';
import { geographicPosition } from './coordinates';
import { earthRadiusKm } from './map-view';

const shipLocation = { latitude: 52.46, longitude: 4.5686 };
export const previewLocation = { latitude: 52.46, longitude: 4.5700, spanKm: 0.55 };

export function createShipPreview(): Group {
  const vessel = new Group();
  const hullMaterial = new MeshPhongMaterial({ color: '#562e1f', flatShading: true });
  const deckMaterial = new MeshPhongMaterial({ color: '#ac7647' });
  const sailMaterial = new MeshPhongMaterial({ color: '#fff2ce', emissive: '#473b2b', side: DoubleSide });
  const shadow = new Mesh(new CircleGeometry(1, 24), new MeshBasicMaterial({ color: '#06171d', transparent: true, opacity: 0.3, depthWrite: false }));
  shadow.rotateX(-Math.PI / 2);
  shadow.position.set(1.7, 0.3, -0.5);
  shadow.scale.set(5.2, 13.5, 1);
  vessel.add(shadow);
  const hullOutline = [
    [-2.4, 7], [-3.8, 3], [-3.5, -4], [-2.3, -9], [0, -14],
    [2.3, -9], [3.5, -4], [3.8, 3], [2.4, 7], [1.8, 11], [-1.8, 11],
  ] as const;

  const vertices: number[] = [];
  const faces: number[] = [];
  for (const [x, z] of hullOutline) vertices.push(x, 2, z, x * 0.63, -1.6, z * 0.82);
  vertices.push(0, 2, 0);
  const center = vertices.length / 3 - 1;
  for (let i = 0; i < hullOutline.length; i += 1) {
    const next = (i + 1) % hullOutline.length;
    const a = i * 2;
    const b = next * 2;
    faces.push(a, b, a + 1, b, b + 1, a + 1, center, b, a);
  }
  const hull = new BufferGeometry();
  hull.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
  hull.setIndex(faces);
  hull.computeVertexNormals();
  for (let i = 0; i < hullOutline.length; i += 1) hull.addGroup(i * 9 + 6, 3, 1);
  for (let i = 0; i < hullOutline.length; i += 1) hull.addGroup(i * 9, 6, 0);
  vessel.add(new Mesh(hull, [hullMaterial, deckMaterial]));

  const quarterdeck = new Mesh(new BoxGeometry(4.7, 1.8, 5), deckMaterial);
  quarterdeck.position.set(0, 2.8, 6.7);
  vessel.add(quarterdeck);

  for (const mast of [{ z: -6, height: 13, width: 7 }, { z: 0, height: 17, width: 9 }, { z: 6, height: 10, width: 5 }]) {
    const spar = new Mesh(new CylinderGeometry(0.19, 0.36, mast.height, 7), deckMaterial);
    spar.position.set(0, mast.height / 2 + 2, mast.z);
    const yard = new Mesh(new BoxGeometry(mast.width + 0.5, 0.28, 0.28), deckMaterial);
    yard.position.set(0, mast.height + 0.8, mast.z);

    const sail = new BufferGeometry();
    sail.setAttribute('position', new BufferAttribute(new Float32Array([
      -mast.width / 2, mast.height, mast.z,
      0, mast.height, mast.z - 1,
      mast.width / 2, mast.height, mast.z,
      -mast.width * 0.45, mast.height * 0.56, mast.z - 0.5,
      0, mast.height * 0.51, mast.z - 2.2,
      mast.width * 0.45, mast.height * 0.56, mast.z - 0.5,
    ]), 3));
    sail.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5]);
    sail.computeVertexNormals();
    vessel.add(spar, yard, new Mesh(sail, sailMaterial));
  }

  const { latitude, longitude } = shipLocation;
  const up = geographicPosition(latitude, longitude);
  const north = geographicPosition(latitude + 90, longitude);
  const east = new Vector3().crossVectors(north, up);
  vessel.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(east, up, north.negate()));
  vessel.rotateY(-0.88);
  vessel.position.copy(up);
  vessel.scale.setScalar(1 / (earthRadiusKm * 1000));
  vessel.visible = false;
  return vessel;
}
