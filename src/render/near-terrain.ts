import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshPhongMaterial, PlaneGeometry, Vector3 } from 'three';
import type { Texture } from 'three';
import { paintCoast } from './coast-detail';
import type { CoastLayers } from './coast-detail';
import { paintRivers } from './river-overlay';
import type { RiverLine } from './river-overlay';
import { encodeShoreDistance } from './shore-distance';
import { applySurfaceLook } from './surface-look';
import type { SurfaceClock, SurfaceTextures } from './surface-look';
import { geographicPosition } from './coordinates';
import type { GeoBounds } from './map-view';

const segments = 112;
const maskResolution = 2048;
const heightScale = 0.00138;

export function createNearTerrain(albedo: Texture, elevation: Texture, landMask: Texture, clock: SurfaceClock, textures: SurfaceTextures) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = maskResolution;
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!context) throw new Error('Die Küstenmaske konnte nicht gezeichnet werden');

  const coastTexture = new CanvasTexture(canvas);
  const coastReady = { value: 0 };
  let coastWorkspace: Float32Array | undefined;
  const material = new MeshPhongMaterial({
    map: albedo,
    displacementMap: elevation,
    displacementScale: heightScale,
    shininess: 12,
    specular: '#131b1c',
  });
  const distanceReady = { value: 0 };
  applySurfaceLook(material, landMask, clock, textures, { texture: coastTexture, ready: coastReady, distanceReady });

  const grid = new PlaneGeometry(1, 1, segments, segments);
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const point = new Vector3();

  let sampledMask: ImageData | undefined;

  function update(bounds: GeoBounds, spanKm: number, layers: CoastLayers, rivers: readonly RiverLine[]): void {
    coastReady.value = Number(!!layers.base);
    distanceReady.value = 0;
    sampledMask = undefined;
    if (layers.base && context) {
      paintCoast(layers, context, bounds, spanKm);
      paintRivers(rivers, context, bounds, spanKm);
      const westEast = Math.cos((bounds.north + bounds.south) * Math.PI / 360);
      const dx = (bounds.east - bounds.west) * 111195 * Math.max(0.01, westEast) / maskResolution;
      const dy = (bounds.north - bounds.south) * 111195 / maskResolution;
      distanceReady.value = Number(Math.max(dx, dy) < 38);
      if (distanceReady.value) {
        const image = context.getImageData(0, 0, maskResolution, maskResolution);
        coastWorkspace ??= new Float32Array(maskResolution * maskResolution);
        encodeShoreDistance(image.data, maskResolution, maskResolution, dx, dy, coastWorkspace);
        context.putImageData(image, 0, 0);
        sampledMask = image;
      }
      coastTexture.needsUpdate = true;
    }

    const geometry = new BufferGeometry();
    const coastUv = grid.getAttribute('uv');
    const positions = new Float32Array(coastUv.count * 3);
    const normals = new Float32Array(coastUv.count * 3);
    const globeUvs = new Float32Array(coastUv.count * 2);
    for (let i = 0; i < coastUv.count; i += 1) {
      const x = coastUv.getX(i);
      const y = coastUv.getY(i);
      const longitude = bounds.west + x * (bounds.east - bounds.west);
      const latitude = bounds.south + y * (bounds.north - bounds.south);
      point.copy(geographicPosition(latitude, longitude));
      point.toArray(normals, i * 3);
      point.toArray(positions, i * 3);
      globeUvs[i * 2] = (longitude + 180) / 360;
      globeUvs[i * 2 + 1] = (latitude + 90) / 180;
    }
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new BufferAttribute(globeUvs, 2));
    geometry.setAttribute('coastUv', coastUv);
    geometry.setIndex(grid.index);
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }

  function sampleMask(): ImageData | undefined {
    return coastReady.value ? (sampledMask ??= context?.getImageData(0, 0, maskResolution, maskResolution)) : undefined;
  }

  return { mesh, update, sampleMask };
}
