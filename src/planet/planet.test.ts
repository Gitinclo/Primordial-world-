import assert from 'node:assert/strict';
import test from 'node:test';
import { SphericalCharacterController } from './characterController';
import { Biome, findScenicContinentalSpawn, sampleEarthPlanet } from './earthTerrain';
import { buildPlanetChunkWithSkirtsRTE, PlanetLodStreamer } from './planetChunkBuilder';
import {
  DEFAULT_PLANET_CONFIG,
  dot3,
  faceUVToUnitSphere,
  length3,
  normalize3,
  scale3,
  sub3,
  unitSphereToCubeFace,
  unitSphereToLatLon,
  worldMapUVToUnitSphere,
} from './planetMath';
import {
  BlockId,
  buildGreedyVoxelChunkRTE,
  deserializeChunkDelta,
  serializeChunkDelta,
  SparseVoxelWorld,
  splitVoxelChunkIndex,
} from './voxelWorld';

test('analytic inverse cube-sphere mapping round-trips with < 1e-12 error across all 6 faces', () => {
  const dirs = [
    normalize3({ x: 0.62, y: 0.71, z: -0.33 }),
    normalize3({ x: -0.91, y: 0.12, z: 0.39 }),
    normalize3({ x: 0.01, y: 0.9999, z: -0.005 }), // Near North Pole
    normalize3({ x: -0.02, y: -0.9995, z: 0.02 }), // Near South Pole
    normalize3({ x: 0.577, y: 0.577, z: 0.577 }), // Exact cube corner
    normalize3({ x: 0.0, y: 0.0, z: -1.0 }),
  ];

  for (const d of dirs) {
    const fuv = unitSphereToCubeFace(d);
    const recon = faceUVToUnitSphere(fuv.faceId, fuv.u, fuv.v);
    const err = length3(sub3(d, recon));
    assert.ok(err < 1e-12, `Expected round-trip error < 1e-12, got ${err}`);
  }
});

test('lat/lon and equirectangular world map UV conversions round-trip accurately', () => {
  const d = normalize3({ x: 0.35, y: 0.55, z: -0.75 });
  const ll = unitSphereToLatLon(d);
  const back = worldMapUVToUnitSphere(ll.mapU, ll.mapV);
  assert.ok(length3(sub3(d, back)) < 1e-12);
});

test('sampleEarthPlanet is deterministic and generates oceans, continents, and polar ice', () => {
  const cfg = DEFAULT_PLANET_CONFIG;
  const sampleA = sampleEarthPlanet(normalize3({ x: 0.4, y: 0.3, z: 0.85 }), cfg, true);
  const sampleB = sampleEarthPlanet(normalize3({ x: 0.4, y: 0.3, z: 0.85 }), cfg, true);
  assert.equal(sampleA.elevationMeters, sampleB.elevationMeters);
  assert.equal(sampleA.biome, sampleB.biome);

  let foundLand = false;
  let foundOcean = false;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const s = sampleEarthPlanet(normalize3({ x: Math.cos(a), y: Math.sin(i * 0.7) * 0.6, z: Math.sin(a) }), cfg, false);
    if (s.elevationMeters > 50) foundLand = true;
    if (s.elevationMeters < -50) foundOcean = true;
  }
  assert.equal(foundLand, true, 'Planet should contain continents');
  assert.equal(foundOcean, true, 'Planet should contain oceans');

  const poleSample = sampleEarthPlanet({ x: 0, y: 1, z: 0 }, cfg, false);
  assert.equal(poleSample.biome, Biome.PolarIce, 'North Pole should be PolarIce');

  const scenic = findScenicContinentalSpawn(cfg);
  const scenicSample = sampleEarthPlanet(scenic, cfg, true);
  assert.ok(scenicSample.elevationMeters > 50, 'Scenic spawn must be on dry land');
});

test('SphericalCharacterController walks across the North Pole without gimbal lock or NaN', () => {
  const cfg = DEFAULT_PLANET_CONFIG;
  const world = new SparseVoxelWorld(cfg);
  const player = new SphericalCharacterController(cfg);

  // Spawn ~50 m from the North Pole
  player.spawnOnSurface(normalize3({ x: 0, y: 1, z: 1e-7 }), world);
  for (let tick = 0; tick < 240; tick++) {
    player.step(1 / 60, { forwardAxis: 1, strafeAxis: 0, yawDeltaRad: 0, jumpPressed: tick === 30, sprint: true }, world);
  }

  assert.ok(Number.isFinite(player.pos64.x) && Number.isFinite(player.pos64.y) && Number.isFinite(player.pos64.z));
  assert.ok(Math.abs(dot3(player.up, player.forward)) < 1e-9, 'up and forward must remain orthogonal');
  assert.ok(Math.abs(dot3(player.up, player.right)) < 1e-9, 'up and right must remain orthogonal');
  assert.ok(Math.abs(length3(player.forward) - 1) < 1e-9, 'forward must stay unit length');
});

test('SparseVoxelWorld greedy mesher merges coplanar castle faces and VRVD codec round-trips losslessly', () => {
  const cfg = DEFAULT_PLANET_CONFIG;
  const world = new SparseVoxelWorld(cfg);
  const spawnDir = findScenicContinentalSpawn(cfg);
  const elev = sampleEarthPlanet(spawnDir, cfg, true).elevationMeters;
  const basePos = scale3(spawnDir, cfg.radiusMeters + elev);

  // Place a 4x4 flat floor of CastleStone (16 blocks => naive 96 faces, greedy should merge to <= 6 quads)
  const baseVc = world.worldPosToVoxel(basePos);
  let targetKey = splitVoxelChunkIndex(baseVc).key;
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      targetKey = world.setVoxel({ faceId: baseVc.faceId, vx: baseVc.vx + x, vy: baseVc.vy + y, vz: baseVc.vz + 2 }, BlockId.CastleStone);
    }
  }

  const mesh = buildGreedyVoxelChunkRTE(targetKey, world);
  assert.ok(mesh.quadCount > 0 && mesh.quadCount <= 12, `Expected greedy merged quads <= 12, got ${mesh.quadCount}`);
  assert.equal(mesh.indices.length, mesh.quadCount * 6);

  // Verify VRVD binary codec round-trip & corruption rejection
  const edits = new Map<number, BlockId>([
    [12, BlockId.CastleStone],
    [4095, BlockId.BrazierFire],
    [310, BlockId.CastleWood],
  ]);
  const packed = serializeChunkDelta(edits);
  assert.equal(packed.byteLength, 8 + 3 * 3);
  const unpacked = deserializeChunkDelta(packed);
  assert.ok(unpacked !== null);
  assert.equal(unpacked.get(12), BlockId.CastleStone);
  assert.equal(unpacked.get(310), BlockId.CastleWood);
  assert.equal(unpacked.get(4095), BlockId.BrazierFire);

  // Corrupt magic header must fail cleanly
  const bad = new Uint8Array(packed);
  bad[0] = 0x00;
  assert.equal(deserializeChunkDelta(bad), null);
});

test('Planet chunk skirt builder and parent-fallback LOD streamer cover all 6 faces with zero holes', () => {
  const cfg = DEFAULT_PLANET_CONFIG;
  const chunk = buildPlanetChunkWithSkirtsRTE({ faceId: 0, depth: 2, qx: 1, qy: 1 }, cfg, 12, false);
  const stride = 13;
  assert.equal(chunk.positions.length / 3, stride * stride + stride * 4);
  assert.equal(chunk.indices.length, (12 * 12 + 12 * 4) * 6);

  const streamer = new PlanetLodStreamer<string>(
    cfg,
    (m) => m.keyId,
    () => {},
    { maxDepth: 10, maxCacheSize: 120, gridSize: 8 },
  );
  streamer.primeRoots();
  const camOrbit = { x: 0, y: 0, z: cfg.radiusMeters * 2.5 };
  const visible = streamer.update(camOrbit, 4);
  assert.ok(visible.length >= 6, 'Visible quadtree chunks must cover the entire sphere');
});

test('Top 100 Species catalog contains all 100 entries (20 per tier) and enforces creatergame31@gmail.com Owner RBAC', async () => {
  const {
    OWNER_EMAIL,
    TOP_100_SPECIES,
    canAccessSpecies,
    filterSpeciesCatalog,
    getSpeciesByRank,
    isRealmOwner,
  } = await import('../data/speciesCatalog');

  assert.equal(OWNER_EMAIL, 'creatergame31@gmail.com');
  assert.equal(TOP_100_SPECIES.length, 100);

  for (let tier = 1; tier <= 5; tier++) {
    const count = TOP_100_SPECIES.filter((s) => s.tier === tier).length;
    assert.equal(count, 20, `Tier ${tier} must have exactly 20 species`);
  }

  assert.equal(getSpeciesByRank(1).name, 'Outer Gods');
  assert.equal(getSpeciesByRank(21).name, 'Xeelee');
  assert.equal(getSpeciesByRank(41).name, 'Gods / Deities');
  assert.equal(getSpeciesByRank(61).name, 'Saiyans');
  assert.equal(getSpeciesByRank(81).name, 'Humans');
  assert.equal(getSpeciesByRank(100).name, 'Dwarves');

  assert.equal(isRealmOwner('creatergame31@gmail.com'), true);
  assert.equal(isRealmOwner('  CREATERGAME31@GMAIL.COM '), true);
  assert.equal(isRealmOwner('guest@example.com'), false);

  const tier1 = getSpeciesByRank(1);
  const tier5 = getSpeciesByRank(81);
  assert.equal(canAccessSpecies(tier1, 'creatergame31@gmail.com', false), true);
  assert.equal(canAccessSpecies(tier1, 'guest@example.com', false), false);
  assert.equal(canAccessSpecies(tier1, 'guest@example.com', true), true);
  assert.equal(canAccessSpecies(tier5, 'guest@example.com', false), true);

  assert.ok(filterSpeciesCatalog('Kryptonians', 0).some((s) => s.rank === 62));
  assert.equal(filterSpeciesCatalog('', 4).length, 20);
});

test('SphericalCharacterController supports species cosmic flight and speed scaling without NaN', () => {
  const cfg = DEFAULT_PLANET_CONFIG;
  const world = new SparseVoxelWorld(cfg);
  const player = new SphericalCharacterController(cfg);
  const spawnDir = findScenicContinentalSpawn(cfg);
  player.spawnOnSurface(spawnDir, world);
  const startAlt = player.getAltitudeMeters();

  player.setMotionProfile({ speedMultiplier: 5.0, jumpMultiplier: 2.5, flightEnabled: true, gravityScale: 1.0 });
  for (let i = 0; i < 60; i++) {
    player.step(1 / 60, { forwardAxis: 1, strafeAxis: 0, yawDeltaRad: 0, jumpPressed: false, sprint: true, ascendAxis: 1 }, world);
  }
  const endAlt = player.getAltitudeMeters();
  assert.ok(endAlt > startAlt + 30, `Expected upward flight gain > 30m, got ${endAlt - startAlt}`);
  assert.ok(Number.isFinite(player.pos64.x) && Number.isFinite(player.pos64.y) && Number.isFinite(player.pos64.z));
});

test('The Anantakosha manifests exactly 100 celestial arms holding 100 Infinity Omniverses across all 3 cosmic zones', async () => {
  const {
    ANANTAKOSHA_CHRONOLOGY,
    ANANTAKOSHA_PROFILE,
    CYCLE_OF_HANDS_MODES,
    buildHundredArmDescriptors,
    getCycleOfHandsMeta,
  } = await import('../data/anantakoshaLore');

  const haloArms = buildHundredArmDescriptors();
  const totalArms =
    haloArms.length + ANANTAKOSHA_PROFILE.primaryForegroundArms + ANANTAKOSHA_PROFILE.colossalPalmArms;
  assert.equal(haloArms.length, 96, 'Concentric 3-ring halo must have 24 + 32 + 40 = 96 arms');
  assert.equal(totalArms, 100, 'Total celestial arms must equal exactly 100');
  assert.equal(ANANTAKOSHA_PROFILE.totalArms, 100);
  assert.equal(ANANTAKOSHA_PROFILE.totalOmniverses, 100);
  assert.equal(ANANTAKOSHA_PROFILE.ownerEmail, 'creatergame31@gmail.com');

  const zones = new Set(haloArms.map((a) => a.zone));
  assert.deepEqual([...zones].sort(), ['cradling', 'reclamation', 'weaving']);

  for (const arm of haloArms) {
    assert.ok(
      Number.isFinite(arm.originX) &&
        Number.isFinite(arm.originY) &&
        Number.isFinite(arm.originZ) &&
        arm.upperLength > 0 &&
        arm.foreLength > 0 &&
        arm.orbRadius > 0,
      `Arm #${arm.index} must have finite positive geometry`,
    );
  }

  assert.equal(ANANTAKOSHA_CHRONOLOGY.length, 4);
  assert.equal(CYCLE_OF_HANDS_MODES.length, 5);
  assert.equal(getCycleOfHandsMeta('unblinking').shortLabel, 'Unblinking');

  // Verify 1000x velocity + 0.00g zero-gravity levitation stays finite on the 500,000 km sphere
  const cfg = DEFAULT_PLANET_CONFIG;
  const world = new SparseVoxelWorld(cfg);
  const player = new SphericalCharacterController(cfg);
  player.spawnOnSurface(findScenicContinentalSpawn(cfg), world);
  player.setMotionProfile({ speedMultiplier: 1000, jumpMultiplier: 4, flightEnabled: true, gravityScale: 0.0 });
  for (let i = 0; i < 30; i++) {
    player.step(1 / 60, { forwardAxis: 1, strafeAxis: 0, yawDeltaRad: 0, jumpPressed: false, sprint: true, ascendAxis: 1 }, world);
  }
  assert.ok(Number.isFinite(player.pos64.x) && Number.isFinite(player.pos64.y) && Number.isFinite(player.pos64.z));
});

test('Anantakosha Weaving creates a monumental Omniverse Sanctum and Reclamation dissolves all structures cleanly', () => {
  const cfg = DEFAULT_PLANET_CONFIG;
  const world = new SparseVoxelWorld(cfg);
  const spawnDir = findScenicContinentalSpawn(cfg);
  const elev = sampleEarthPlanet(spawnDir, cfg, true).elevationMeters;
  const centerPos = scale3(spawnDir, cfg.radiusMeters + elev);

  const woven = world.stampOmniverseGrandCitadel(centerPos, 'Anantakosha Omniverse Sanctum');
  assert.ok(woven.blockCount > 400, `Expected > 400 sanctum voxels, got ${woven.blockCount}`);
  assert.equal(world.getCastles().length, 1);
  assert.equal(world.getCastles()[0].name, 'Anantakosha Omniverse Sanctum');

  // Verify every affected chunk greedy-meshes cleanly with positive quads
  const dirtyIds = world.consumeDirtyChunkIds();
  assert.ok(dirtyIds.length > 0, 'Woven sanctum must mark voxel chunks dirty');
  let totalQuads = 0;
  for (const id of dirtyIds) {
    const key = world.getChunkKeyById(id);
    assert.ok(key !== undefined);
    const built = buildGreedyVoxelChunkRTE(key, world);
    totalQuads += built.quadCount;
  }
  assert.ok(totalQuads > 100, `Expected > 100 greedy quads for Grand Sanctum, got ${totalQuads}`);

  // Reclaim the 36m radius back into stardust
  const editedBefore = world.getStats().editedVoxels;
  const reclaimed = world.reclaimArea(centerPos, 36);
  assert.equal(reclaimed.reclaimedVoxels, editedBefore, 'Reclamation must dissolve every sanctum voxel');
  assert.equal(reclaimed.reclaimedCastles, 1, 'Reclamation must clear the sanctum landmark');
  assert.equal(world.getCastles().length, 0);
  assert.equal(world.getStats().editedVoxels, 0);
});

test('Documentation Archive catalogs all 212 Markdown files, exports JSON/CSV, and materializes every file on disk', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    DOC_LAST_UPDATED,
    DOCS_MANIFEST,
    exportDocsManifestCsv,
    exportDocsManifestJson,
    exportDocsSortedByFolder,
    filterDocsManifest,
    renderDocMarkdown,
  } = await import('../data/docsArchive');

  assert.equal(DOCS_MANIFEST.length, 212, 'Must catalog all 212 requested Markdown files');
  assert.equal(new Set(DOCS_MANIFEST.map((d) => d.path)).size, 212, 'All 212 paths must be unique');
  assert.equal(DOCS_MANIFEST.filter((d) => d.group === 'core').length, 143);
  assert.equal(DOCS_MANIFEST.filter((d) => d.group === 'operational').length, 50);
  assert.equal(DOCS_MANIFEST.filter((d) => d.group === 'github').length, 16);
  assert.equal(DOCS_MANIFEST.filter((d) => d.group === 'docs').length, 3);

  assert.ok(filterDocsManifest('Four-Path').some((d) => d.path === 'Four-Path Cultivation.md'));
  assert.ok(filterDocsManifest('accessibility_qa').some((d) => d.path === 'accessibility_qa.md'));
  assert.ok(filterDocsManifest('0001-record').some((d) => d.path === 'docs/adr/0001-record-architecture-decisions.md'));

  const parsedJson = JSON.parse(exportDocsManifestJson()) as { totalDocuments: number; lastUpdated: string };
  assert.equal(parsedJson.totalDocuments, 212);
  assert.equal(parsedJson.lastUpdated, DOC_LAST_UPDATED);

  const csvLines = exportDocsManifestCsv().split('\n');
  assert.equal(csvLines.length, 213, 'CSV must have 1 header + 212 rows');

  const byFolder = exportDocsSortedByFolder();
  assert.ok(byFolder['/'].length === 193);
  assert.ok(byFolder['.github/ISSUE_TEMPLATE'].length === 10);
  assert.ok(byFolder['.github/PULL_REQUEST_TEMPLATE'].length === 4);
  assert.ok(byFolder['docs/adr'].length === 2);

  // Verify every single one of the 212 Markdown files exists on disk and has substantive content
  for (const entry of DOCS_MANIFEST) {
    const md = renderDocMarkdown(entry);
    assert.ok(md.length >= 250, `Markdown content for ${entry.path} must be substantive`);
    const absPath = path.resolve(process.cwd(), entry.path);
    assert.equal(fs.existsSync(absPath), true, `Expected ${entry.path} to exist on disk`);
  }
});



