import {
  AmbientLight,
  DirectionalLight,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from 'three';
import type { Texture } from 'three';
import type { HistoricalPort } from '../data/ports';
import { loadCoastAtlas } from './coast-detail';
import { facesCamera, geographicPosition } from './coordinates';
import { bindMapInput } from './map-input';
import {
  cameraFrame, detailBounds, overviewSpanKm, panView, terrainSpanKm, zoomSpan,
} from './map-view';
import type { GeoBounds, MapView } from './map-view';
import { createNearTerrain } from './near-terrain';
import { createPortLayer } from './port-layer';
import { createShipPreview, previewLocation } from './ship-preview';

const assets = `${import.meta.env.BASE_URL}geography/`;
const overview: MapView = { latitude: 31, longitude: -23, spanKm: overviewSpanKm };

interface GlobeOptions {
  canvas: HTMLCanvasElement;
  viewport: HTMLElement;
  labels: HTMLElement;
  ports: readonly HistoricalPort[];
  selectedId: string;
  onSelect: (port: HistoricalPort) => void;
  onAvailability: (message?: string) => void;
  onView: (spanKm: number, previewVisible: boolean, detailMessage?: string) => void;
}

export async function mountGlobe(options: GlobeOptions) {
  const { canvas, viewport, labels, ports, onSelect, onAvailability, onView } = options;
  let renderer: WebGLRenderer;
  try {
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) throw new Error('WebGL 2 unavailable');
    renderer = new WebGLRenderer({ canvas, context });
  } catch {
    onAvailability('Für die 3D-Karte wird WebGL 2 benötigt. Die Hafenliste bleibt verfügbar.');
    return undefined;
  }

  const loader = new TextureLoader();
  const results = await Promise.allSettled([
    loader.loadAsync(`${assets}world-albedo.webp`),
    loader.loadAsync(`${assets}world-elevation.png`),
    loader.loadAsync(`${assets}world-landmask.png`),
  ]);

  const [albedo, elevation, landMask] = results;
  if (albedo?.status !== 'fulfilled' || elevation?.status !== 'fulfilled' || landMask?.status !== 'fulfilled') {
    for (const result of results) if (result.status === 'fulfilled') result.value.dispose();
    renderer.dispose();
    onAvailability('Die Kartendaten konnten nicht geladen werden. Die Hafenliste bleibt verfügbar.');
    return undefined;
  }

  function configureColor(texture: Texture): void {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    texture.wrapS = RepeatWrapping;
  }
  configureColor(albedo.value);
  elevation.value.wrapS = RepeatWrapping;
  landMask.value.wrapS = RepeatWrapping;

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.015, 20);
  const earth = new Mesh(
    new SphereGeometry(1, 192, 96),
    new MeshPhongMaterial({
      map: albedo.value,
      displacementMap: elevation.value,
      displacementScale: 0.007,
      shininess: 12,
      specular: '#0a1215',
    }),
  );
  const terrain = createNearTerrain(albedo.value, elevation.value, landMask.value);
  const sunlight = new DirectionalLight('#fff1d2', 1.22);
  sunlight.position.set(1.7, 2.8, 1.5);
  const markers = createPortLayer(ports, labels, onSelect);
  const ship = createShipPreview();
  scene.add(earth, terrain.mesh, markers.group, ship, new AmbientLight('#eff9ff', 1.12), sunlight);

  let selectedId = options.selectedId;
  let view = overview;
  let active = true;
  let frame: number | undefined;
  let renderedWidth = 0;
  let renderedHeight = 0;
  let renderedPixelRatio = 0;
  let bounds: GeoBounds | undefined;
  let coastState: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  let detailLoaded = false;

  function requestDetails(): void {
    if (!detailLoaded && view.spanKm < 3800 && renderer.capabilities.maxTextureSize >= 8192) {
      detailLoaded = true;
      void loader.loadAsync(`${assets}world-albedo-detail.webp`).then((texture) => {
        configureColor(texture);
        earth.material.map = texture;
        terrain.mesh.material.map = texture;
        invalidate();
      }).catch(() => { /* The base color still covers the same area. */ });
    }
    if (coastState === 'idle' && view.spanKm < 1400) {
      coastState = 'loading';
      void loadCoastAtlas(`${assets}world-coast.pnc`).then((atlas) => {
        terrain.setCoast(atlas);
        coastState = 'ready';
        bounds = undefined;
        invalidate();
      }).catch(() => {
        coastState = 'failed';
        invalidate();
      });
    }
  }

  function render(): void {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!active || !width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (width !== renderedWidth || height !== renderedHeight || pixelRatio !== renderedPixelRatio) {
      renderedWidth = width;
      renderedHeight = height;
      renderedPixelRatio = pixelRatio;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    }

    const { altitude, tilt, aspect, fov } = cameraFrame(view.spanKm, width, height);
    const focus = geographicPosition(view.latitude, view.longitude);
    const north = geographicPosition(view.latitude + 90, view.longitude);
    camera.position.copy(focus).multiplyScalar(1 + altitude)
      .addScaledVector(north, -altitude * Math.tan(tilt));
    camera.lookAt(focus);
    camera.aspect = aspect;
    camera.fov = fov;
    camera.near = Math.max(0.0005, altitude / 4);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    requestDetails();
    terrain.mesh.visible = view.spanKm <= terrainSpanKm;
    earth.visible = !terrain.mesh.visible;
    if (terrain.mesh.visible) {
      const nextBounds = detailBounds(view, width, height, bounds);
      if (nextBounds !== bounds) {
        terrain.update(nextBounds);
        bounds = nextBounds;
      }
    }

    const localShip = ship.position.clone().project(camera);
    ship.visible = view.spanKm <= 55 && facesCamera(ship.position, camera.position)
      && Math.abs(localShip.x) <= 1 && Math.abs(localShip.y) <= 1
      && localShip.z >= -1 && localShip.z <= 1;
    markers.update(camera, width, height, selectedId, view.spanKm);
    renderer.render(scene, camera);
    const coastMessage = coastState === 'loading' ? 'Küstendetails werden geladen.'
      : coastState === 'failed' ? 'Die detaillierte Küstenlinie konnte nicht geladen werden.'
        : undefined;
    onView(view.spanKm, ship.visible, terrain.mesh.visible ? coastMessage : undefined);
  }

  function invalidate(): void {
    if (frame !== undefined || !active) return;
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      render();
    });
  }

  function reset(): void {
    view = overview;
    invalidate();
  }

  function zoom(factor: number): void {
    view = { ...view, spanKm: zoomSpan(view.spanKm, factor) };
    invalidate();
  }

  function select(port: HistoricalPort, spanKm?: number): void {
    selectedId = port.id;
    if (spanKm !== undefined) view = { latitude: port.latitude, longitude: port.longitude, spanKm };
    invalidate();
  }

  function showShip(): void {
    view = previewLocation;
    invalidate();
  }

  bindMapInput(canvas, viewport, {
    pan: (x, y) => {
      view = panView(view, x, y, Math.min(viewport.clientWidth, viewport.clientHeight));
      invalidate();
    },
    zoom,
    reset,
    pick: (event) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      const port = markers.pick(camera, event.clientX - rect.left, event.clientY - rect.top,
        rect.width, rect.height, event.pointerType === 'touch' ? 23 : 13);
      if (port && event.type === 'pointerup') onSelect(port);
      return port !== undefined;
    },
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    active = false;
    onAvailability('Die 3D-Verbindung wurde unterbrochen. Die Hafenliste bleibt verfügbar.');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    active = true;
    onAvailability();
    invalidate();
  });

  new ResizeObserver(invalidate).observe(viewport);
  window.addEventListener('resize', invalidate);
  onAvailability();
  invalidate();
  return { select, zoom, reset, showShip };
}
