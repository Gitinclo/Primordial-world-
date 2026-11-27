import * as THREE from 'three';
import { sampleEarthPlanet } from '../planet/earthTerrain';
import {
  add3,
  cross3,
  normalize3,
  scale3,
  type PlanetConfig,
  type Vec3d,
} from '../planet/planetMath';

export interface LocalSurfacePatch {
  mesh: THREE.Mesh;
  origin64: Vec3d;
  centerDir: Vec3d;
}

/**
 * Generates a high-resolution (220 m × 220 m) curved walkable terrain patch directly under
 * the player in float64 RTE coordinates so landing anywhere on the 1,000,000 km sphere
 * provides instant rolling hills, valleys, and ground contact on frame 1.
 */
export function buildLocalSurfacePatch(
  centerDir: Vec3d,
  cfg: PlanetConfig,
  material: THREE.Material,
  gridSize = 56,
  halfExtentMeters = 120,
): LocalSurfacePatch {
  const up = normalize3(centerDir);
  const ref: Vec3d = Math.abs(up.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  // Right-handed tangent basis: east × north === up
  const east = normalize3(cross3(ref, up));
  const north = normalize3(cross3(up, east));

  const centerSample = sampleEarthPlanet(up, cfg, true);
  const origin64 = scale3(up, cfg.radiusMeters + centerSample.elevationMeters);

  const stride = gridSize + 1;
  const vertCount = stride * stride;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const colors = new Uint8Array(vertCount * 3);

  let vIdx = 0;
  for (let row = 0; row <= gridSize; row++) {
    const ty = (row / gridSize) * 2 - 1;
    const distNorth = ty * halfExtentMeters;
    for (let col = 0; col <= gridSize; col++) {
      const tx = (col / gridSize) * 2 - 1;
      const distEast = tx * halfExtentMeters;

      const probeWorld = add3(
        origin64,
        add3(scale3(east, distEast), scale3(north, distNorth)),
      );
      const dir = normalize3(probeWorld);
      const sample = sampleEarthPlanet(dir, cfg, true);
      const r = cfg.radiusMeters + sample.elevationMeters;

      const p3 = vIdx * 3;
      positions[p3] = dir.x * r - origin64.x;
      positions[p3 + 1] = dir.y * r - origin64.y;
      positions[p3 + 2] = dir.z * r - origin64.z;

      normals[p3] = dir.x;
      normals[p3 + 1] = dir.y;
      normals[p3 + 2] = dir.z;

      colors[p3] = sample.color[0];
      colors[p3 + 1] = sample.color[1];
      colors[p3 + 2] = sample.color[2];
      vIdx++;
    }
  }

  const indices = new Uint16Array(gridSize * gridSize * 6);
  let iPtr = 0;
  const nAcc = new Float32Array(vertCount * 3);

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const a = row * stride + col;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;

      // Outward CCW winding (east × north === up)
      indices[iPtr++] = a;
      indices[iPtr++] = b;
      indices[iPtr++] = d;
      indices[iPtr++] = a;
      indices[iPtr++] = d;
      indices[iPtr++] = c;

      const a3 = a * 3;
      const b3 = b * 3;
      const c3 = c * 3;
      const d3 = d * 3;

      const e1x = positions[b3] - positions[a3];
      const e1y = positions[b3 + 1] - positions[a3 + 1];
      const e1z = positions[b3 + 2] - positions[a3 + 2];
      const e2x = positions[d3] - positions[a3];
      const e2y = positions[d3 + 1] - positions[a3 + 1];
      const e2z = positions[d3 + 2] - positions[a3 + 2];
      const nx1 = e1y * e2z - e1z * e2y;
      const ny1 = e1z * e2x - e1x * e2z;
      const nz1 = e1x * e2y - e1y * e2x;

      nAcc[a3] += nx1;
      nAcc[a3 + 1] += ny1;
      nAcc[a3 + 2] += nz1;
      nAcc[b3] += nx1;
      nAcc[b3 + 1] += ny1;
      nAcc[b3 + 2] += nz1;
      nAcc[d3] += nx1;
      nAcc[d3 + 1] += ny1;
      nAcc[d3 + 2] += nz1;

      const e3x = positions[c3] - positions[a3];
      const e3y = positions[c3 + 1] - positions[a3 + 1];
      const e3z = positions[c3 + 2] - positions[a3 + 2];
      const nx2 = e2y * e3z - e2z * e3y;
      const ny2 = e2z * e3x - e2x * e3z;
      const nz2 = e2x * e3y - e2y * e3x;

      nAcc[a3] += nx2;
      nAcc[a3 + 1] += ny2;
      nAcc[a3 + 2] += nz2;
      nAcc[d3] += nx2;
      nAcc[d3 + 1] += ny2;
      nAcc[d3 + 2] += nz2;
      nAcc[c3] += nx2;
      nAcc[c3 + 1] += ny2;
      nAcc[c3 + 2] += nz2;
    }
  }

  for (let i = 0; i < vertCount; i++) {
    const p3 = i * 3;
    const len = Math.hypot(nAcc[p3], nAcc[p3 + 1], nAcc[p3 + 2]);
    if (len > 1e-6) {
      normals[p3] = nAcc[p3] / len;
      normals[p3 + 1] = nAcc[p3 + 1] / len;
      normals[p3 + 2] = nAcc[p3 + 2] / len;
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3, true));
  geom.setIndex(new THREE.BufferAttribute(indices, 1));

  const mesh = new THREE.Mesh(geom, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0;

  return { mesh, origin64, centerDir: up };
}

/**
 * Bakes a high-resolution equirectangular planetary albedo + elevation texture directly
 * from sampleEarthPlanet() so orbital space views look razor-sharp with zero blocky triangles.
 */
export function bakeOrbitalPlanetTexture(
  cfg: PlanetConfig,
  width = 1024,
  height = 512,
): { albedoTex: THREE.CanvasTexture; bumpTex: THREE.CanvasTexture } {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(width, height);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const mapV = (y + 0.5) / height;
    const lat = (0.5 - mapV) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let x = 0; x < width; x++) {
      const mapU = (x + 0.5) / width;
      const lon = mapU * Math.PI * 2 - Math.PI;
      const dir: Vec3d = {
        x: cosLat * Math.cos(lon),
        y: sinLat,
        z: cosLat * Math.sin(lon),
      };
      const sample = sampleEarthPlanet(dir, cfg, false);
      const idx = (y * width + x) * 4;

      cImg.data[idx] = sample.color[0];
      cImg.data[idx + 1] = sample.color[1];
      cImg.data[idx + 2] = sample.color[2];
      cImg.data[idx + 3] = 255;

      // Encode normalized land elevation & water mask in bump texture (0 = ocean, 128..255 = land/mountains)
      const hVal =
        sample.elevationMeters < 0
          ? 0
          : Math.min(255, Math.round(115 + (sample.elevationMeters / 7500) * 140));
      bImg.data[idx] = hVal;
      bImg.data[idx + 1] = hVal;
      bImg.data[idx + 2] = hVal;
      bImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const albedoTex = new THREE.CanvasTexture(colorCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.wrapS = THREE.RepeatWrapping;
  albedoTex.wrapT = THREE.ClampToEdgeWrapping;
  albedoTex.needsUpdate = true;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.ClampToEdgeWrapping;
  bumpTex.needsUpdate = true;

  return { albedoTex, bumpTex };
}
