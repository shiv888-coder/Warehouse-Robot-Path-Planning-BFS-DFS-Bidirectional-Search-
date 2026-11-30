import * as THREE from 'three';
import type { Position } from '../algorithms/types';
import { CELL_SIZE, gridToWorld } from './coordinates';
import type { WarehouseTextures } from './textures';

export interface WarehouseEnvironment {
  group: THREE.Group;
  floorHitMesh: THREE.Mesh;
  updateStations: (start: Position, goal: Position, isGoalReached: boolean) => void;
  updateGoalPulse: (elapsed: number, isGoalReached: boolean) => void;
  updateTheme: (isDark: boolean, floorColor: THREE.CanvasTexture) => void;
  dispose: () => void;
}

/**
 * Builds the architectural 3D industrial warehouse hall:
 *  - Large concrete floor slab aligned strictly to the 25x15 search grid
 *  - North back wall with structural steel columns, loading dock roll-up doors,
 *    overhead steel truss beams, warm LED high-bay lamps, and hanging Zone A/B/C signage
 *  - Dedicated 3D Start Charging Dock Station & Target Pick Shelf Destination Arch
 * Note: South/front faces stay cleanly open toward the isometric camera so nothing occludes the view.
 */
export function createWarehouseEnvironment(
  rows: number,
  cols: number,
  textures: WarehouseTextures,
  isDarkTheme: boolean,
  castShadows: boolean
): WarehouseEnvironment {
  const group = new THREE.Group();
  group.name = 'Warehouse_Environment';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const floorW = cols * CELL_SIZE; // 50m
  const floorD = rows * CELL_SIZE; // 30m

  // 1. Extended Exterior Concrete Apron Foundation (prevents floating void feel)
  const apronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDarkTheme ? 0x0f172a : 0x94a3b8,
      roughness: 0.92,
      metalness: 0.08,
    })
  );
  const apron = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(floorW + 10, 0.5, floorD + 10)),
    apronMat
  );
  apron.position.set(0, -0.26, 0);
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Playable Painted Industrial Concrete Warehouse Floor (exact 25x15 grid mapping)
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.floorColor,
      bumpMap: textures.floorBump,
      bumpScale: 0.03,
      roughness: 0.72,
      metalness: 0.12,
    })
  );
  const floorHitMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW, floorD)),
    floorMat
  );
  floorHitMesh.rotation.x = -Math.PI / 2;
  floorHitMesh.position.y = 0.0;
  floorHitMesh.receiveShadow = true;
  floorHitMesh.name = 'Warehouse_Floor_RayTarget';
  group.add(floorHitMesh);

  // 3. Industrial Architectural Back Wall (North -Z) & Low Curb Perimeter
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDarkTheme ? 0x1e293b : 0xcbd5e1,
      roughness: 0.82,
      metalness: 0.15,
    })
  );
  const steelFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.68,
    })
  );
  const dockDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.55,
      metalness: 0.48,
    })
  );
  const safetyOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.4,
      metalness: 0.25,
    })
  );
  const highBayLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfffbeb,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  const wallHeight = 7.4;
  const northZ = -floorD / 2 - 0.55;

  // Main North insulated warehouse cladding wall
  const northWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(floorW + 2.2, wallHeight, 0.5)),
    wallMat
  );
  northWall.position.set(0, wallHeight * 0.5, northZ);
  northWall.receiveShadow = true;
  group.add(northWall);

  // Orange safety kick-rail along base of North wall
  const northStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(floorW + 2.0, 0.32, 0.56)),
    safetyOrangeMat
  );
  northStripe.position.set(0, 0.18, northZ);
  group.add(northStripe);

  // Low concrete curb rail along West, East, and South edges (keeps isometric view open)
  const curbH = 0.34;
  const westCurb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, curbH, floorD + 1.2)),
    steelFrameMat
  );
  westCurb.position.set(-floorW / 2 - 0.55, curbH * 0.5, 0);
  group.add(westCurb);

  const eastCurb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, curbH, floorD + 1.2)),
    steelFrameMat
  );
  eastCurb.position.set(floorW / 2 + 0.55, curbH * 0.5, 0);
  group.add(eastCurb);

  // Structural Steel I-Beam Columns along North wall + Overhead Gantry Beam
  const colGeo = trackGeo(new THREE.BoxGeometry(0.48, wallHeight + 0.4, 0.58));
  for (let x = -floorW / 2; x <= floorW / 2; x += 10) {
    const col = new THREE.Mesh(colGeo, steelFrameMat);
    col.position.set(x, (wallHeight + 0.4) * 0.5, northZ + 0.18);
    col.castShadow = castShadows;
    group.add(col);
  }

  // Overhead horizontal steel header truss along the north wall
  const headerBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(floorW + 2.4, 0.45, 0.65)),
    steelFrameMat
  );
  headerBeam.position.set(0, wallHeight + 0.1, northZ + 0.35);
  group.add(headerBeam);

  // Overhead Industrial LED High-Bay Light Fixtures along the north truss
  const lampHousingGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.16, 0.7));
  const lampGlowGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.06, 0.52));
  for (let x = -floorW * 0.38; x <= floorW * 0.38; x += floorW * 0.19) {
    const housing = new THREE.Mesh(lampHousingGeo, steelFrameMat);
    housing.position.set(x, wallHeight - 0.1, northZ + 1.2);
    group.add(housing);

    const glow = new THREE.Mesh(lampGlowGeo, highBayLampMat);
    glow.position.set(x, wallHeight - 0.18, northZ + 1.2);
    group.add(glow);
  }

  // 4. Industrial Roll-Up Loading & Unloading Dock Doors along West & East Wall Sections
  const dockWallPanelGeo = trackGeo(new THREE.BoxGeometry(0.42, 4.4, 11.4));
  const dockDoorGeo = trackGeo(new THREE.BoxGeometry(0.48, 3.3, 3.2));
  const dockFrameGeo = trackGeo(new THREE.BoxGeometry(0.56, 3.55, 3.5));

  // West Inbound Loading Dock Wall Section (aligned with Loading Area Bay W)
  const westDockBack = new THREE.Mesh(dockWallPanelGeo, wallMat);
  westDockBack.position.set(-floorW / 2 - 0.62, 2.2, 0);
  westDockBack.receiveShadow = true;
  group.add(westDockBack);

  for (const dz of [-3.4, 3.4]) {
    const frame = new THREE.Mesh(dockFrameGeo, safetyOrangeMat);
    frame.position.set(-floorW / 2 - 0.58, 1.78, dz);
    group.add(frame);

    const door = new THREE.Mesh(dockDoorGeo, dockDoorMat);
    door.position.set(-floorW / 2 - 0.55, 1.65, dz);
    group.add(door);
  }

  // East Outbound Unloading Dock Wall Section (aligned with Unloading Area Bay E)
  const eastDockBack = new THREE.Mesh(dockWallPanelGeo, wallMat);
  eastDockBack.position.set(floorW / 2 + 0.62, 2.2, 0);
  eastDockBack.receiveShadow = true;
  group.add(eastDockBack);

  const skyAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.4,
      metalness: 0.25,
    })
  );
  for (const dz of [-3.4, 3.4]) {
    const frame = new THREE.Mesh(dockFrameGeo, skyAccentMat);
    frame.position.set(floorW / 2 + 0.58, 1.78, dz);
    group.add(frame);

    const door = new THREE.Mesh(dockDoorGeo, dockDoorMat);
    door.position.set(floorW / 2 + 0.55, 1.65, dz);
    group.add(door);
  }

  // 5. Overhead Hanging Warehouse Zone A / B / C Industrial Signage Plaques
  const zoneCentersX = [
    -floorW / 2 + 4 * CELL_SIZE, // Zone A (cols 0..7)
    -floorW / 2 + 12.5 * CELL_SIZE, // Zone B (cols 8..16)
    -floorW / 2 + 21 * CELL_SIZE, // Zone C (cols 17..24)
  ];
  const signGeo = trackGeo(new THREE.BoxGeometry(6.8, 2.1, 0.14));
  const hangerGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8));

  textures.zoneSigns.forEach((signTex, idx) => {
    const signFaceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: signTex,
        roughness: 0.42,
        metalness: 0.15,
      })
    );
    const signBackMat = steelFrameMat;
    const signMesh = new THREE.Mesh(signGeo, [
      signBackMat,
      signBackMat,
      signBackMat,
      signBackMat,
      signFaceMat,
      signBackMat,
    ]);
    signMesh.position.set(zoneCentersX[idx], wallHeight - 1.55, northZ + 0.62);
    group.add(signMesh);

    for (const hx of [-2.4, 2.4]) {
      const rod = new THREE.Mesh(hangerGeo, steelFrameMat);
      rod.position.set(zoneCentersX[idx] + hx, wallHeight - 0.15, northZ + 0.62);
      group.add(rod);
    }
  });

  // 6. Dedicated 3D Start Charging Dock Station (moves dynamically if user relocates Start Dock)
  const startStationGroup = new THREE.Group();
  startStationGroup.name = 'Start_Dock_Station';

  const startPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      roughness: 0.4,
      metalness: 0.2,
    })
  );
  const startPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CELL_SIZE * 0.92, 0.05, CELL_SIZE * 0.92)),
    startPadMat
  );
  startPad.position.y = 0.025;
  startPad.receiveShadow = true;
  startStationGroup.add(startPad);

  // Charging dock tower on the west side of the start cell
  const chargerPost = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 1.35, 0.65)),
    steelFrameMat
  );
  chargerPost.position.set(-CELL_SIZE * 0.44, 0.68, 0);
  chargerPost.castShadow = castShadows;
  startStationGroup.add(chargerPost);

  const chargerLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.46)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      })
    )
  );
  chargerLed.position.set(-CELL_SIZE * 0.43, 1.18, 0);
  startStationGroup.add(chargerLed);
  group.add(startStationGroup);

  // 7. Dedicated 3D Destination Target Shelf Bay (crimson arch + pick beacon; turns emerald on arrival)
  const goalStationGroup = new THREE.Group();
  goalStationGroup.name = 'Target_Shelf_Station';

  const goalPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  const goalPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CELL_SIZE * 0.92, 0.055, CELL_SIZE * 0.92)),
    goalPadMat
  );
  goalPad.position.y = 0.028;
  goalPad.receiveShadow = true;
  goalStationGroup.add(goalPad);

  // Overhead Pick Gate Arch Frame (leaves center completely open so AGV drives right in!)
  const archPostGeo = trackGeo(new THREE.BoxGeometry(0.14, 2.55, 0.14));
  for (const zSign of [-1, 1]) {
    const p = new THREE.Mesh(archPostGeo, steelFrameMat);
    p.position.set(CELL_SIZE * 0.42, 1.275, zSign * CELL_SIZE * 0.42);
    p.castShadow = castShadows;
    goalStationGroup.add(p);
  }
  const archHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.24, CELL_SIZE * 0.98)),
    goalPadMat
  );
  archHeader.position.set(CELL_SIZE * 0.42, 2.58, 0);
  archHeader.castShadow = castShadows;
  goalStationGroup.add(archHeader);

  // Elevated destination target halo ring (highly legible from isometric angle)
  const goalRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const goalRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.72, 0.92, 32)),
    goalRingMat
  );
  goalRing.rotation.x = -Math.PI / 2;
  goalRing.position.y = 0.08;
  goalStationGroup.add(goalRing);

  group.add(goalStationGroup);

  const updateStations = (
    start: Position,
    goal: Position,
    isGoalReached: boolean
  ) => {
    const sw = gridToWorld(start, rows, cols, 0);
    startStationGroup.position.set(sw.x, 0, sw.z);

    const gw = gridToWorld(goal, rows, cols, 0);
    goalStationGroup.position.set(gw.x, 0, gw.z);

    const goalColor = isGoalReached ? 0x22c55e : 0xef4444;
    const goalEmissive = isGoalReached ? 0x16a34a : 0xdc2626;
    const ringColor = isGoalReached ? 0x4ade80 : 0xf87171;
    goalPadMat.color.setHex(goalColor);
    goalPadMat.emissive.setHex(goalEmissive);
    goalRingMat.color.setHex(ringColor);
  };

  const updateGoalPulse = (elapsed: number, isGoalReached: boolean) => {
    const wave = 0.5 + 0.5 * Math.sin(elapsed * (isGoalReached ? 4.5 : 2.6));
    const scale = 0.96 + wave * 0.14;
    goalRing.scale.set(scale, scale, 1);
    goalRingMat.opacity = 0.42 + wave * 0.36;
  };

  const updateTheme = (isDark: boolean, floorColor: THREE.CanvasTexture) => {
    floorMat.map = floorColor;
    floorMat.needsUpdate = true;
    apronMat.color.setHex(isDark ? 0x0f172a : 0x94a3b8);
    wallMat.color.setHex(isDark ? 0x1e293b : 0xcbd5e1);
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    group,
    floorHitMesh,
    updateStations,
    updateGoalPulse,
    updateTheme,
    dispose,
  };
}
