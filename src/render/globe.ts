import {
  AmbientLight,
  DirectionalLight,
  MathUtils,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { HistoricalPort } from '../data/ports';
import { geographicPosition } from './coordinates';
import { createPortLayer } from './port-layer';

const startingDistance = 3.2;
const minimumDistance = 1.22;
const maximumDistance = 6.4;
const assets = `${import.meta.env.BASE_URL}geography/`;

interface GlobeOptions {
  canvas: HTMLCanvasElement;
  viewport: HTMLElement;
  labels: HTMLElement;
  ports: readonly HistoricalPort[];
  selectedId: string;
  onSelect: (port: HistoricalPort) => void;
  onAvailability: (message?: string) => void;
}

export async function mountGlobe(options: GlobeOptions) {
  const { canvas, viewport, labels, ports, onSelect, onAvailability } = options;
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
  const textures = await Promise.allSettled([
    loader.loadAsync(`${assets}world-albedo.webp`),
    loader.loadAsync(`${assets}world-elevation.png`),
  ]);

  const [albedo, elevation] = textures;
  if (albedo?.status !== 'fulfilled' || elevation?.status !== 'fulfilled') {
    for (const result of textures) if (result.status === 'fulfilled') result.value.dispose();
    renderer.dispose();
    onAvailability('Die Kartendaten konnten nicht geladen werden. Die Hafenliste bleibt verfügbar.');
    return undefined;
  }

  albedo.value.colorSpace = SRGBColorSpace;
  albedo.value.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  albedo.value.wrapS = RepeatWrapping;
  elevation.value.wrapS = RepeatWrapping;

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.015, 20);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = minimumDistance;
  controls.maxDistance = maximumDistance;
  controls.rotateSpeed = 0.45;
  controls.zoomSpeed = 0.65;

  const earth = new Mesh(
    new SphereGeometry(1, 192, 96),
    new MeshPhongMaterial({
      map: albedo.value,
      displacementMap: elevation.value,
      displacementScale: 0.008,
      shininess: 12,
      specular: '#0a1215',
    }),
  );
  const sunlight = new DirectionalLight('#fff1d2', 1.1);
  scene.add(earth, new AmbientLight('#eff9ff', 1.2), sunlight);
  const markers = createPortLayer(ports, labels);
  scene.add(markers.group);

  let selectedId = options.selectedId;
  let active = true;
  let frame: number | undefined;
  let renderedWidth = 0;
  let renderedHeight = 0;
  let renderedPixelRatio = 0;

  function render(): void {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!active || !width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (width !== renderedWidth || height !== renderedHeight || pixelRatio !== renderedPixelRatio) {
      renderedWidth = width;
      renderedHeight = height;
      renderedPixelRatio = pixelRatio;
      camera.aspect = width / height;
      camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(19)) / Math.min(1, camera.aspect)));
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    }
    camera.updateMatrixWorld();
    sunlight.position.copy(camera.position).addScalar(0.9);
    markers.update(camera, width, height, selectedId);
    renderer.render(scene, camera);
  }

  function invalidate(): void {
    if (frame !== undefined || !active) return;
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      render();
    });
  }

  function reset(): void {
    camera.position.copy(geographicPosition(31, -23, startingDistance));
    controls.update();
    invalidate();
  }

  function zoom(factor: number): void {
    camera.position.setLength(MathUtils.clamp(camera.position.length() * factor, minimumDistance, maximumDistance));
    controls.update();
    invalidate();
  }

  function select(port: HistoricalPort, center = false): void {
    selectedId = port.id;
    if (center) {
      camera.position.copy(geographicPosition(port.latitude, port.longitude, Math.min(2.5, camera.position.length())));
      controls.update();
    }
    invalidate();
  }

  function pick(event: PointerEvent): HistoricalPort | undefined {
    const bounds = canvas.getBoundingClientRect();
    const ndc = new Vector2(
      2 * (event.clientX - bounds.left) / bounds.width - 1,
      1 - 2 * (event.clientY - bounds.top) / bounds.height,
    );
    return markers.pick(camera, ndc);
  }

  let press: { pointerId: number; x: number; y: number; moved: boolean } | undefined;
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) {
      press = undefined;
      return;
    }
    press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (press?.pointerId === event.pointerId) {
      press.moved ||= Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5;
    }
    if (event.pointerType === 'mouse') {
      canvas.style.cursor = press?.moved ? 'grabbing' : pick(event) ? 'pointer' : 'grab';
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (press?.pointerId === event.pointerId && !press.moved
        && Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 5) {
      const port = pick(event);
      if (port) onSelect(port);
    }
    press = undefined;
  });
  canvas.addEventListener('pointercancel', () => { press = undefined; });

  viewport.addEventListener('keydown', (event) => {
    if (event.target !== viewport) return;
    if (event.key === '+' || event.key === '=') zoom(0.82);
    else if (event.key === '-') zoom(1.22);
    else if (event.key === 'Home') reset();
    else {
      const changes: Record<string, [number, number]> = {
        ArrowLeft: [0, -8],
        ArrowRight: [0, 8],
        ArrowUp: [8, 0],
        ArrowDown: [-8, 0],
      };
      const change = changes[event.key];
      if (!change) return;
      const distance = camera.position.length();
      const latitude = MathUtils.radToDeg(Math.asin(camera.position.y / distance));
      const longitude = MathUtils.radToDeg(Math.atan2(-camera.position.z, camera.position.x));
      camera.position.copy(geographicPosition(MathUtils.clamp(latitude + change[0], -88, 88), longitude + change[1], distance));
      controls.update();
      invalidate();
    }
    event.preventDefault();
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

  controls.addEventListener('change', invalidate);
  new ResizeObserver(invalidate).observe(viewport);
  window.addEventListener('resize', invalidate);
  onAvailability();
  reset();

  return { select, zoom, reset };
}
