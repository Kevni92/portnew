import {
  BoxGeometry,
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  Object3D,
  Shape,
  ShapeGeometry,
} from 'three';
import { locateInMeters } from './local-frame';

const roofColors = ['#763b2c', '#91543c', '#a46343', '#453836', '#6e4638'];
const facadeColors = ['#7b573e', '#a36e4d', '#a79879', '#9c835f', '#694839'];

export function createAmsterdamScene(): Group {
  const group = new Group();
  locateInMeters(group, 52.3737, 4.8919);
  group.visible = false;

  const outline = new Shape();
  outline.moveTo(-162, -97);
  outline.lineTo(-96, -144);
  outline.lineTo(72, -140);
  outline.lineTo(164, -87);
  outline.lineTo(148, 112);
  outline.lineTo(74, 164);
  outline.lineTo(-148, 126);
  outline.closePath();
  const paving = new MeshPhongMaterial({ color: '#6f6859', transparent: true, depthWrite: false });
  paving.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDistrict;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDistrict = position.xy;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDistrict;')
      .replace('#include <opaque_fragment>', `
        vec2 districtEdge = abs(vDistrict) / vec2(160.0, 150.0);
        float fringe = max(districtEdge.x, districtEdge.y)
          + 0.027 * sin(vDistrict.x * 0.17) * cos(vDistrict.y * 0.19);
        diffuseColor.a *= 1.0 - smoothstep(0.63, 0.98, fringe);
        #include <opaque_fragment>
      `);
  };
  const paved = new Mesh(new ShapeGeometry(outline), paving);
  paved.rotation.x = -Math.PI / 2;
  paved.position.y = 0.7;
  group.add(paved);

  const canal = new Mesh(new BoxGeometry(301, 0.25, 16), new MeshPhongMaterial({ color: '#132c44' }));
  canal.position.set(1, 0.85, 0);
  group.add(canal);
  for (const z of [-10.5, 10.5]) {
    const quay = new Mesh(new BoxGeometry(294, 1.05, 4.5), new MeshPhongMaterial({ color: '#a5977d' }));
    quay.position.set(1, 1.12, z);
    group.add(quay);
  }

  const facade = new MeshPhongMaterial();
  const roof = new MeshPhongMaterial({ flatShading: true });
  const gable = new Shape();
  gable.moveTo(-1, -0.07);
  gable.lineTo(1, -0.07);
  gable.lineTo(0, 1);
  gable.closePath();
  const roofsGeometry = new ExtrudeGeometry(gable, { depth: 2, bevelEnabled: false });
  roofsGeometry.translate(0, 0, -1);
  const positionsByRow = [-106, -69, -27, 24, 62, 103];
  const houses = new InstancedMesh(new BoxGeometry(1, 1, 1), facade, 126);
  const tiles = new InstancedMesh(roofsGeometry, roof, houses.count);
  const chimneys = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshPhongMaterial({ color: '#79543f' }), houses.count);
  const shadows = new InstancedMesh(new BoxGeometry(1, 0.1, 1),
    new MeshBasicMaterial({ color: '#27291e', transparent: true, opacity: 0.28, depthWrite: false }), houses.count);
  const transform = new Object3D();
  const color = new Color();
  let index = 0;
  for (const [row, z] of positionsByRow.entries()) {
    for (let column = 0; column < 21; column += 1) {
      const variation = ((column * 113 + row * 173 + column * row * 19) % 103) / 103;
      const x = (column - 10) * (row === 0 || row === 5 ? 12 : 14) + (row % 2) * 5 + variation * 2;
      if (column === 10 || (Math.abs(z) > 90 && Math.abs(x) > 108) || variation < 0.09) continue;
      const width = 6.5 + variation * 4.3;
      const height = 6.8 + variation * 6.6;
      const depth = 11 + variation * 4.7;
      const curve = Math.sin(column * 0.34 + row) * 3.4;
      transform.position.set(x, 0.8 + height / 2, z + curve);
      transform.scale.set(width, height, depth);
      transform.updateMatrix();
      houses.setMatrixAt(index, transform.matrix);
      houses.setColorAt(index, color.set(facadeColors[(column + row * 2) % facadeColors.length]!));

      transform.position.y = 0.8 + height;
      transform.scale.set(width * 0.55, 3.4 + variation * 1.2, depth * 0.53);
      transform.updateMatrix();
      tiles.setMatrixAt(index, transform.matrix);
      tiles.setColorAt(index, color.set(roofColors[(column * 3 + row) % roofColors.length]!));

      transform.position.set(x + width * 0.21, height + 3.1, z + curve - depth * 0.19);
      transform.scale.set(0.9, 3, 1.1);
      transform.updateMatrix();
      chimneys.setMatrixAt(index, transform.matrix);
      transform.position.set(x - 2.8, 0.85, z + curve + 2.3);
      transform.scale.set(width + 2.8, 1, depth + 2.4);
      transform.updateMatrix();
      shadows.setMatrixAt(index, transform.matrix);
      index += 1;
    }
  }
  houses.count = tiles.count = chimneys.count = shadows.count = index;
  group.add(houses, tiles, chimneys, shadows);

  const bridgeMaterial = new MeshPhongMaterial({ color: '#91806c' });
  for (const x of [-84, 0, 94]) {
    const bridge = new Mesh(new BoxGeometry(5.5, 1.5, 20), bridgeMaterial);
    bridge.position.set(x, 1.8, 0);
    group.add(bridge);
  }
  return group;
}
