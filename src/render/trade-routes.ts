import { BufferAttribute, BufferGeometry, Color, Group, Line, ShaderMaterial, Vector3 } from 'three';
import type { Texture } from 'three';
import { historicalTradeRoutes } from '../data/historical-trade-routes';
import type { HistoricalTradeRoute } from '../data/historical-trade-routes';
import { geographicPosition } from './coordinates';

const samplesPerLeg = 36;
const lineOffset = 0.00001;

function routeGeometry(stops: HistoricalTradeRoute['stops']): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  for (let leg = 0; leg < stops.length - 1; leg += 1) {
    const from = stops[leg]!;
    const to = stops[leg + 1]!;
    const start = geographicPosition(from.latitude, from.longitude);
    const end = geographicPosition(to.latitude, to.longitude);
    for (let step = leg === 0 ? 0 : 1; step <= samplesPerLeg; step += 1) {
      const point = new Vector3().copy(start).lerp(end, step / samplesPerLeg).normalize();
      positions.push(point.x, point.y, point.z);
      normals.push(point.x, point.y, point.z);
      const latitude = Math.asin(point.y) * 180 / Math.PI;
      const longitude = Math.atan2(-point.z, point.x) * 180 / Math.PI;
      uvs.push((longitude + 180) / 360, (latitude + 90) / 180);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  return geometry;
}

function createMaterial(elevationMap: Texture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      elevationMap: { value: elevationMap },
      heightScale: { value: 0.007 },
      lineOffset: { value: lineOffset },
      routeColor: { value: new Color('#d3ad68') },
      opacity: { value: 0.58 },
    },
    vertexShader: `
      uniform sampler2D elevationMap;
      uniform float heightScale;
      uniform float lineOffset;
      void main() {
        float height = texture2D(elevationMap, uv).r * heightScale + lineOffset;
        vec3 surfacePosition = position + normalize(normal) * height;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(surfacePosition, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 routeColor;
      uniform float opacity;
      void main() {
        gl_FragColor = vec4(routeColor, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

export interface TradeRouteLayer {
  group: Group;
  setDetailView(detail: boolean): void;
}

/** Draws source-linked schematic roads on the same height raster as the globe. */
export function createTradeRoutes(
  elevationMap: Texture,
  routes: readonly HistoricalTradeRoute[] = historicalTradeRoutes,
): TradeRouteLayer {
  const group = new Group();
  group.name = 'historical-trade-routes';
  const material = createMaterial(elevationMap);
  for (const route of routes) {
    const line = new Line(routeGeometry(route.stops), material);
    line.name = route.id;
    line.renderOrder = 2;
    group.add(line);
  }
  group.visible = false;
  return {
    group,
    setDetailView(detail: boolean): void {
      material.uniforms.heightScale!.value = detail ? 0.00138 : 0.007;
    },
  };
}
