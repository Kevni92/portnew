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
import { createAmsterdamScene } from './amsterdam-scene';
import { detailFiles, loadCoastAtlas } from './coast-detail';
import type { CoastAtlas, CoastLayers } from './coast-detail';
import { facesCamera, geographicPosition } from './coordinates';
import { createForest } from './forest-detail';
import { bindMapInput } from './map-input';
import {
  cameraFrame, detailBounds, overviewSpanKm, panView, terrainSpanKm, zoomSpan,
} from './map-view';
import type { GeoBounds, MapView } from './map-view';
import { createNearTerrain } from './near-terrain';
import { createPortLayer } from './port-layer';
import { loadRivers } from './river-overlay';
import type { RiverLine } from './river-overlay';
import { createShipPreview, previewLocation } from './ship-preview';
import { createAtmosphere, paintSpace } from './space';
import { applySurfaceLook } from './surface-look';
import type { SurfaceClock, SurfaceTextures } from './surface-look';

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
  const skyCanvas = viewport.querySelector<HTMLCanvasElement>('#world-sky');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock: SurfaceClock = { seconds: { value: 0 }, span: { value: overviewSpanKm } };
  const atmosphere = createAtmosphere();
  const surface: SurfaceTextures = {
    waveSlopes: { value: landMask.value },
    woodCover: { value: landMask.value },
    iberiaColor: { value: landMask.value },
    iberiaReady: { value: 0 },
    waveReady: { value: 0 },
    coverReady: { value: 0 },
  };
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
  applySurfaceLook(earth.material, landMask.value, clock, surface);
  const terrain = createNearTerrain(albedo.value, elevation.value, landMask.value, clock, surface);
  const sunlight = new DirectionalLight('#fff1d2', 1.22);
  sunlight.position.set(1.7, 2.8, 1.5);
  const markers = createPortLayer(ports, labels, onSelect);
  const ship = createShipPreview();
  const town = createAmsterdamScene();
  const forest = createForest(elevation.value);
  scene.add(earth, terrain.mesh, atmosphere, markers.group, ship.mesh, town, forest.mesh,
    new AmbientLight('#e7efff', 1.06), sunlight);

  let selectedId = options.selectedId;
  let view = overview;
  let active = true;
  let frame: number | undefined;
  let animationTimer: number | undefined;
  let previousTime: number | undefined;
  let viewDirty = true;
  let renderedWidth = 0;
  let renderedHeight = 0;
  let renderedPixelRatio = 0;
  let bounds: GeoBounds | undefined;
  let coastState: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  const high = new Map<number, CoastAtlas>();
  const full = new Map<'hudson' | 'europe', CoastAtlas>();
  const coastLayers: CoastLayers = { high, full };
  const coastlineRequests = new Set<string>();
  let rivers: readonly RiverLine[] = [];
  let layerZoomKey = '';
  let detailLoaded = false;
  let foliageRequested = false;
  let wavesRequested = false;
  let riversRequested = false;
  let iberiaRequested = false;

  function requestDetails(): void {
    if (!detailLoaded && view.spanKm < 4900 && renderer.capabilities.maxTextureSize >= 8192) {
      detailLoaded = true;
      void loader.loadAsync(`${assets}world-regional-color.webp`).then((texture) => {
        configureColor(texture);
        earth.material.map = texture;
        terrain.mesh.material.map = texture;
        invalidate();
      }).catch(() => { /* The base color still covers the same area. */ });
    }
    if (coastState === 'idle' && view.spanKm < 3600) {
      coastState = 'loading';
      void loadCoastAtlas(`${assets}world-coast.pnc`).then((atlas) => {
        coastLayers.base = atlas;
        coastState = 'ready';
        bounds = undefined;
        invalidate();
      }).catch(() => {
        coastState = 'failed';
        invalidate();
      });
    }
    if (!iberiaRequested && view.spanKm < 3000 && view.latitude >= 23 && view.latitude <= 53
      && view.longitude >= -21 && view.longitude <= 21) {
      iberiaRequested = true;
      void loader.loadAsync(`${assets}iberia-regional.webp`).then((texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
        surface.iberiaColor.value = texture;
        surface.iberiaReady.value = 1;
        invalidate();
      }).catch(() => { /* The global imagery covers the same area. */ });
    }
    if (!riversRequested && view.spanKm < 2600) {
      riversRequested = true;
      void loadRivers(`${assets}rivers.pnr`).then((data) => {
        rivers = data;
        bounds = undefined;
        invalidate();
      }).catch(() => { /* The coastline remains available while the river layer is unavailable. */ });
    }
    if (!foliageRequested && view.spanKm < 3400) {
      foliageRequested = true;
      void loader.loadAsync(`${assets}world-woodland.webp`).then((texture) => {
        texture.wrapS = RepeatWrapping;
        surface.woodCover.value = texture;
        surface.coverReady.value = 1;
        forest.setCover(texture);
        bounds = undefined;
        invalidate();
      }).catch(() => { /* Surface shades are still present in the base map. */ });
    }
    if (!wavesRequested && view.spanKm < 225) {
      wavesRequested = true;
      void loader.loadAsync(`${assets}wave-slopes.png`).then((texture) => {
        texture.wrapS = texture.wrapT = RepeatWrapping;
        surface.waveSlopes.value = texture;
        surface.waveReady.value = 1;
        invalidate();
      }).catch(() => { /* The ocean palette also works without wave maps. */ });
    }
  }

  function requestCoastDetail(name: string, receive: (atlas: CoastAtlas) => void): void {
    if (coastlineRequests.has(name)) return;
    coastlineRequests.add(name);
    void loadCoastAtlas(`${assets}${name}.pnc`).then((atlas) => {
      receive(atlas);
      bounds = undefined;
      invalidate();
    }).catch(() => { /* Keep the coarser tile for this area on a failed request. */ });
  }

  function updateView(): void {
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
      if (skyCanvas) paintSpace(skyCanvas, width, height, pixelRatio);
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
      const files = detailFiles(nextBounds, view.spanKm);
      for (const id of files.high) requestCoastDetail(`shore-${id}`, (atlas) => { high.set(id, atlas); });
      for (const id of files.full) requestCoastDetail(`shore-full-${id}`, (atlas) => { full.set(id, atlas); });
      const nextZoomKey = [2100, 1000, 650, 420, 140, 7].map((limit) => Number(view.spanKm <= limit)).join('');
      if (nextBounds !== bounds || nextZoomKey !== layerZoomKey) {
        terrain.update(nextBounds, view.spanKm, coastLayers, rivers);
        if (view.spanKm <= 7 && surface.coverReady.value) {
          const mask = terrain.sampleMask();
          if (mask) forest.update(nextBounds, mask);
          else forest.mesh.count = 0;
        }
        bounds = nextBounds;
        layerZoomKey = nextZoomKey;
      }
    }

    function inFrame(position: typeof town.position, margin = 1): boolean {
      const projected = position.clone().project(camera);
      return facesCamera(position, camera.position) && Math.abs(projected.x) <= margin
        && Math.abs(projected.y) <= margin && projected.z >= -1 && projected.z <= 1;
    }

    ship.mesh.visible = view.spanKm <= 55 && inFrame(ship.mesh.position);
    town.visible = view.spanKm <= 7 && inFrame(town.position, 2.8);
    forest.mesh.visible = view.spanKm <= 7;
    atmosphere.visible = view.spanKm >= 3700;
    atmosphere.material.uniforms.strength!.value = Math.min(1, (view.spanKm - 3700) / 2800);
    clock.span.value = view.spanKm;
    markers.update(camera, width, height, selectedId, view.spanKm);
    const coastMessage = coastState === 'loading' ? 'Küstendetails werden geladen.'
      : coastState === 'failed' ? 'Die detaillierte Küstenlinie konnte nicht geladen werden.'
        : undefined;
    onView(view.spanKm, ship.mesh.visible, terrain.mesh.visible ? coastMessage : undefined);
  }

  function shouldAnimate(): boolean {
    return view.spanKm < 190 && !reducedMotion.matches && !document.hidden;
  }

  function draw(timestamp: number): void {
    frame = undefined;
    if (!active || document.hidden) return;
    if (viewDirty) {
      viewDirty = false;
      updateView();
    }
    const animate = shouldAnimate();
    if (animate && previousTime !== undefined) {
      clock.seconds.value += Math.min(0.06, (timestamp - previousTime) / 1000);
    }
    previousTime = animate ? timestamp : undefined;
    if (ship.mesh.visible) ship.animate(clock.seconds.value);
    renderer.render(scene, camera);
    if (animate) animationTimer = window.setTimeout(queueFrame, Math.max(0, 29 - (performance.now() - timestamp)));
  }

  function queueFrame(): void {
    if (animationTimer !== undefined) window.clearTimeout(animationTimer);
    animationTimer = undefined;
    if (frame === undefined && active && !document.hidden) frame = window.requestAnimationFrame(draw);
  }

  function invalidate(): void {
    viewDirty = true;
    queueFrame();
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

  document.addEventListener('visibilitychange', () => {
    previousTime = undefined;
    queueFrame();
  });
  reducedMotion.addEventListener('change', () => {
    previousTime = undefined;
    queueFrame();
  });
  new ResizeObserver(invalidate).observe(viewport);
  window.addEventListener('resize', invalidate);
  onAvailability();
  invalidate();
  return { select, zoom, reset, showShip };
}
