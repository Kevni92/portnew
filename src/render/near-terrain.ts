import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshPhongMaterial, PlaneGeometry, Vector3 } from 'three';
import type { Texture } from 'three';
import { paintCoast } from './coast-detail';
import { geographicPosition } from './coordinates';
import type { GeoBounds } from './map-view';

const segments = 72;
const maskResolution = 1024;
const heightScale = 0.00138;

export function createNearTerrain(albedo: Texture, elevation: Texture, landMask: Texture) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = maskResolution;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Die Küstenmaske konnte nicht gezeichnet werden');

  const coastTexture = new CanvasTexture(canvas);
  const coastReady = { value: 0 };
  let atlas: DataView | undefined;
  const material = new MeshPhongMaterial({
    map: albedo,
    displacementMap: elevation,
    displacementScale: heightScale,
    bumpMap: elevation,
    bumpScale: 0.0007,
    shininess: 12,
    specular: '#131b1c',
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.nearCoast = { value: coastTexture };
    shader.uniforms.coastReady = coastReady;
    shader.uniforms.overviewLand = { value: landMask };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 coastUv;\nvarying vec2 vCoast;\nvarying vec3 vTerrainPoint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoast = coastUv;\nvTerrainPoint = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D nearCoast;
uniform float coastReady;
uniform sampler2D overviewLand;
varying vec2 vCoast;
varying vec3 vTerrainPoint;

float terrainHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float terrainNoise(vec3 point) {
  vec3 cell = floor(point);
  vec3 f = fract(point);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(terrainHash(cell), terrainHash(cell + vec3(1,0,0)), f.x),
        mix(terrainHash(cell + vec3(0,1,0)), terrainHash(cell + vec3(1,1,0)), f.x), f.y),
    mix(mix(terrainHash(cell + vec3(0,0,1)), terrainHash(cell + vec3(1,0,1)), f.x),
        mix(terrainHash(cell + vec3(0,1,1)), terrainHash(cell + vec3(1,1,1)), f.x), f.y), f.z);
}
float terrainGrain(float scale) {
  vec3 point = vTerrainPoint * scale;
  float footprint = max(length(dFdx(point)), length(dFdy(point)));
  return (terrainNoise(point) - 0.5) * (1.0 - smoothstep(0.25, 0.75, footprint));
}
`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float previousLand = texture2D(overviewLand, vMapUv).r;
float coast = smoothstep(0.28, 0.72, texture2D(nearCoast, vCoast).r);
float land = mix(previousLand, coast, coastReady);
vec3 water = mix(vec3(0.008, 0.037, 0.055), diffuseColor.rgb, 1.0 - previousLand);
vec3 ground = mix(vec3(0.109, 0.146, 0.073), diffuseColor.rgb, previousLand);
float broadGrain = terrainGrain(18000.0);
float fineGrain = terrainGrain(148000.0);
float surfaceGrain = terrainGrain(860000.0);
vec2 shoreStep = vec2(0.013, 0.0);
float coastSpread = max(max(texture2D(nearCoast, vCoast + shoreStep.xy).r,
                            texture2D(nearCoast, vCoast - shoreStep.xy).r),
                        max(texture2D(nearCoast, vCoast + shoreStep.yx).r,
                            texture2D(nearCoast, vCoast - shoreStep.yx).r));
water = mix(water, vec3(0.027, 0.115, 0.122), max(0.0, coastSpread - land) * 0.28 * coastReady);
water *= 1.0 + broadGrain * 0.15 + fineGrain * 0.19 + surfaceGrain * 0.11;
ground *= 1.0 + broadGrain * 0.32 + fineGrain * 0.26;
diffuseColor.rgb = mix(water, ground, land);
`);
  };

  const grid = new PlaneGeometry(1, 1, segments, segments);
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const point = new Vector3();

  function update(bounds: GeoBounds): void {
    if (atlas && context) {
      paintCoast(atlas, context, bounds);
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

  function setCoast(data: DataView): void {
    atlas = data;
    coastReady.value = 1;
  }

  return { mesh, update, setCoast };
}
