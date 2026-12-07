import { BufferAttribute, BufferGeometry, Texture, Mesh, MeshPhongMaterial, PlaneGeometry } from 'three';
import { LatestJob } from './latest-job';
import type { MaskRequest, MaskResponse } from './terrain-mask-worker';
import { applySurfaceLook } from './surface-look';
import type { SurfaceClock, SurfaceTextures } from './surface-look';
import { wrapLongitude } from './map-view';
import type { GeoBounds } from './map-view';

const segments = 112;
const heightScale = 0.00138;

export function createNearTerrain(albedo: Texture, elevation: Texture, landMask: Texture, clock: SurfaceClock, textures: SurfaceTextures, assets: string, onReady: (ok: boolean) => void) {
  const coastTexture = new Texture();
  const coastReady = { value: 0 };
  const worker = new Worker(new URL('./terrain-mask-worker.ts', import.meta.url), { type: 'module' });
  let lastBitmap: ImageBitmap | undefined;
  let latestId = 0;
  let available = false;
  let displayedBounds: GeoBounds | undefined;
  let activeBounds: GeoBounds | undefined;
  const jobs = new LatestJob<MaskRequest>((job) => { activeBounds = job.bounds; worker.postMessage(job); });
  const material = new MeshPhongMaterial({
    map: albedo,
    displacementMap: elevation,
    displacementScale: heightScale,
    shininess: 12,
    specular: '#131b1c',
  });
  const distanceReady = { value: 0 };
  const texelMeters = { value: 1000 };
  applySurfaceLook(material, landMask, clock, textures, { texture: coastTexture, ready: coastReady, distanceReady, texelMeters });

  const grid = new PlaneGeometry(1, 1, segments, segments);
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.frustumCulled = false;
  mesh.visible = false;

  function update(bounds: GeoBounds, spanKm: number): void {
    performance.mark('portnew:terrain-request', { detail: { id: latestId + 1 } });
    jobs.request({ id: ++latestId, bounds, spanKm, assets: new URL(assets, document.baseURI).href });
  }

  function updateGeometry(bounds: GeoBounds): void {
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
      const phi = latitude * Math.PI / 180;
      const lambda = longitude * Math.PI / 180;
      const horizontal = Math.cos(phi);
      positions[i * 3] = normals[i * 3] = horizontal * Math.cos(lambda);
      positions[i * 3 + 1] = normals[i * 3 + 1] = Math.sin(phi);
      positions[i * 3 + 2] = normals[i * 3 + 2] = -horizontal * Math.sin(lambda);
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

  worker.onmessage = (event: MessageEvent<MaskResponse>) => {
    const result = event.data;
    if ('bitmap' in result) {
      {
        lastBitmap?.close();
        lastBitmap = result.bitmap;
        coastTexture.image = result.bitmap;
        coastTexture.needsUpdate = true;
        coastReady.value = 1;
        distanceReady.value = Number(result.distanceReady);
        texelMeters.value = result.texelMeters;
        displayedBounds = activeBounds!;
        updateGeometry(displayedBounds);
        available = true;
        performance.mark('portnew:terrain-ready', { detail: { id: result.id } });
        onReady(true);
      }
    } else if (result.id === latestId) onReady(false);
    jobs.complete();
  };
  worker.onerror = () => { onReady(false); worker.terminate(); };
  return { mesh, update: (bounds: GeoBounds, spanKm: number) => {
    update(bounds, spanKm);
  }, ready: (latitude: number, longitude: number) => {
    if (!available || !displayedBounds) return false;
    const center = (displayedBounds.west + displayedBounds.east) / 2;
    const lon = center + wrapLongitude(longitude - center);
    return latitude >= displayedBounds.south && latitude <= displayedBounds.north
      && lon >= displayedBounds.west && lon <= displayedBounds.east;
  } };
}
