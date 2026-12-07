import { Color, IcosahedronGeometry, InstancedMesh, MeshPhongMaterial, Object3D, Vector3 } from 'three';
import type { Texture } from 'three';
import { geographicPosition } from './coordinates';
import { earthRadiusKm, wrapLongitude } from './map-view';
import type { GeoBounds } from './map-view';

const metresPerDegree = 111195;
const metresPerRadius = earthRadiusKm * 1000;
const limit = 1800;
const upright = new Vector3(0, 1, 0);

// Quantized geographic cells give repeatable, irregular groves when the map pans.
function hash(x: number, y: number, salt: number): number {
  let bits = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1274126177);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

function readTexture(texture: Texture): ImageData | undefined {
  const image = texture.image as HTMLImageElement | undefined;
  if (!image?.width) return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return undefined;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function sample(image: ImageData, u: number, v: number): number {
  const x = Math.min(image.width - 1, Math.max(0, Math.floor(u * image.width)));
  const y = Math.min(image.height - 1, Math.max(0, Math.floor(v * image.height)));
  return image.data[(y * image.width + x) * 4]! / 255;
}

export function createForest(elevation: Texture) {
  const canopy = new IcosahedronGeometry(1, 1);
  canopy.scale(0.78, 1, 0.79);
  canopy.translate(0, 0.87, 0);
  const mesh = new InstancedMesh(canopy, new MeshPhongMaterial({ color: '#ffffff', flatShading: true }), limit);
  mesh.frustumCulled = false;
  mesh.count = 0;
  let height: ImageData | undefined;
  let cover: ImageData | undefined;
  const object = new Object3D();
  const color = new Color();
  const dark = new Color('#243821');
  const light = new Color('#6c7546');

  function update(bounds: GeoBounds, mask: ImageData): void {
    mesh.count = 0;
    if (!cover) return;
    height ??= readTexture(elevation);
    const zone = Math.round(((bounds.south + bounds.north) * 0.5) / 4) * 4;
    const longitudeScale = metresPerDegree * Math.max(0.08, Math.cos(zone * Math.PI / 180));
    const area = (bounds.east - bounds.west) * longitudeScale * (bounds.north - bounds.south) * metresPerDegree;
    const spacing = Math.max(19, 2 ** Math.ceil(Math.log2(Math.sqrt(area / 1680))));
    const dx = spacing / longitudeScale;
    const dy = spacing / metresPerDegree;
    for (let j = Math.floor(bounds.south / dy); j <= Math.ceil(bounds.north / dy) && mesh.count < limit; j += 1) {
      for (let i = Math.floor(bounds.west / dx); i <= Math.ceil(bounds.east / dx) && mesh.count < limit; i += 1) {
        const latitude = (j + hash(i, j, 1) * 0.84) * dy;
        const longitude = (i + hash(i, j, 2) * 0.84) * dx;
        const uMask = (longitude - bounds.west) / (bounds.east - bounds.west);
        const vMask = (bounds.north - latitude) / (bounds.north - bounds.south);
        if (uMask < 0 || uMask > 1 || vMask < 0 || vMask > 1 || sample(mask, uMask, vMask) < 0.985) continue;
        const u = (wrapLongitude(longitude) + 180) / 360;
        const v = (90 - latitude) / 180;
        const woodland = sample(cover, u, v);
        const grove = hash(Math.floor(longitude * 285), Math.floor(latitude * 285), 3);
        const urbanAmsterdam = Math.abs(latitude - 52.3737) < 0.0025 && Math.abs(longitude - 4.8919) < 0.0040;
        if (urbanAmsterdam || grove * 0.26 + woodland * 0.92 < 0.27 || hash(i, j, 5) > 0.86) continue;

        const variation = hash(i, j, 7);
        const up = geographicPosition(latitude, longitude);
        const sampledHeight = height ? sample(height, u, v) * 8800 : 0;
        object.position.copy(up).multiplyScalar(1 + sampledHeight / metresPerRadius);
        object.quaternion.setFromUnitVectors(upright, up);
        object.rotateY(variation * Math.PI * 2);
        object.scale.set(3.0 + variation * 2.8, 3.8 + variation * 4.2, 2.8 + variation * 2.6)
          .multiplyScalar(1 / metresPerRadius);
        object.updateMatrix();
        mesh.setMatrixAt(mesh.count, object.matrix);
        mesh.setColorAt(mesh.count, color.copy(dark).lerp(light, 0.21 + variation * 0.63));
        mesh.count += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  return { mesh, update, setCover: (texture: Texture) => { cover = readTexture(texture); } };
}
