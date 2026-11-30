import * as THREE from 'three';
import type { CardinalDirection, FrontierSide, Position } from '../algorithms/types';
import { CELL_SIZE, gridToWorld, headingToYawRadians } from './coordinates';

export interface PathOverlay3D {
  group: THREE.Group;
  updateSearchState: (
    rows: number,
    cols: number,
    visitedMap: ReadonlyMap<string, FrontierSide>,
    pathDirections: ReadonlyMap<string, CardinalDirection>
  ) => void;
  setHoverCell: (pos: Position | null, rows: number, cols: number, modeColorHex: number) => void;
  dispose: () => void;
}

/**
 * Renders live 3D floor overlays for search algorithm exploration and final AGV path:
 *  - Forward explored frontier cells: glowing sapphire-blue translucent floor tiles
 *  - Backward Bidirectional frontier cells: glowing cyan-teal floor tiles
 *  - Final calculated navigation route: bright safety-amber 3D raised route tiles
 *    with directional chevrons pointing step-by-step from Start to Target Shelf
 *  - Interactive floor hover highlight frame for 3D rack/station editing
 */
export function createPathOverlay3D(maxCells: number): PathOverlay3D {
  const group = new THREE.Group();
  group.name = 'Search_Path_Overlay_3D';

  const tileGeo = new THREE.BoxGeometry(CELL_SIZE * 0.84, 0.032, CELL_SIZE * 0.84);
  const pathTileGeo = new THREE.BoxGeometry(CELL_SIZE * 0.78, 0.052, CELL_SIZE * 0.78);

  // Crisp 3D directional arrow pointing along local +X
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(0.36, 0);
  chevronShape.lineTo(-0.18, 0.3);
  chevronShape.lineTo(-0.04, 0);
  chevronShape.lineTo(-0.18, -0.3);
  chevronShape.closePath();
  const chevronGeo = new THREE.ExtrudeGeometry(chevronShape, {
    depth: 0.04,
    bevelEnabled: false,
  });
  chevronGeo.rotateX(-Math.PI / 2);

  const visitedForwardMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.56,
    roughness: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const visitedBackwardMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.52,
    transparent: true,
    opacity: 0.62,
    roughness: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const pathTileMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.15,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const chevronMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    metalness: 0.2,
  });

  const forwardMesh = new THREE.InstancedMesh(tileGeo, visitedForwardMat, maxCells);
  const backwardMesh = new THREE.InstancedMesh(tileGeo, visitedBackwardMat, maxCells);
  const pathMesh = new THREE.InstancedMesh(pathTileGeo, pathTileMat, maxCells);
  const chevronMesh = new THREE.InstancedMesh(chevronGeo, chevronMat, maxCells);

  for (const m of [forwardMesh, backwardMesh, pathMesh, chevronMesh]) {
    m.count = 0;
    m.frustumCulled = false;
    group.add(m);
  }

  // Interactive 3D Floor Hover Cursor Ring (for placing racks or relocating dock/shelf)
  const hoverGeo = new THREE.EdgesGeometry(
    new THREE.BoxGeometry(CELL_SIZE * 0.94, 0.12, CELL_SIZE * 0.94)
  );
  const hoverMat = new THREE.LineBasicMaterial({ color: 0xf97316 });
  const hoverCursor = new THREE.LineSegments(hoverGeo, hoverMat);
  hoverCursor.visible = false;
  group.add(hoverCursor);

  const dummy = new THREE.Object3D();

  const updateSearchState = (
    rows: number,
    cols: number,
    visitedMap: ReadonlyMap<string, FrontierSide>,
    pathDirections: ReadonlyMap<string, CardinalDirection>
  ) => {
    let fIdx = 0;
    let bIdx = 0;
    let pIdx = 0;

    visitedMap.forEach((side, key) => {
      // Skip cells already covered by the elevated golden route
      if (pathDirections.has(key)) return;
      const comma = key.indexOf(',');
      const row = Number(key.slice(0, comma));
      const col = Number(key.slice(comma + 1));
      const w = gridToWorld({ row, col }, rows, cols, 0.024);

      dummy.position.set(w.x, w.y, w.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();

      if (side === 'backward') {
        if (bIdx < maxCells) backwardMesh.setMatrixAt(bIdx++, dummy.matrix);
      } else {
        if (fIdx < maxCells) forwardMesh.setMatrixAt(fIdx++, dummy.matrix);
      }
    });

    pathDirections.forEach((dir, key) => {
      if (pIdx >= maxCells) return;
      const comma = key.indexOf(',');
      const row = Number(key.slice(0, comma));
      const col = Number(key.slice(comma + 1));
      const w = gridToWorld({ row, col }, rows, cols, 0.044);

      dummy.position.set(w.x, w.y, w.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pathMesh.setMatrixAt(pIdx, dummy.matrix);

      dummy.position.set(w.x, 0.072, w.z);
      dummy.rotation.set(0, headingToYawRadians(dir), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chevronMesh.setMatrixAt(pIdx, dummy.matrix);

      pIdx++;
    });

    forwardMesh.count = fIdx;
    backwardMesh.count = bIdx;
    pathMesh.count = pIdx;
    chevronMesh.count = pIdx;

    forwardMesh.instanceMatrix.needsUpdate = true;
    backwardMesh.instanceMatrix.needsUpdate = true;
    pathMesh.instanceMatrix.needsUpdate = true;
    chevronMesh.instanceMatrix.needsUpdate = true;
  };

  const setHoverCell = (
    pos: Position | null,
    rows: number,
    cols: number,
    modeColorHex: number
  ) => {
    if (!pos) {
      hoverCursor.visible = false;
      return;
    }
    const w = gridToWorld(pos, rows, cols, 0.08);
    hoverCursor.position.set(w.x, w.y, w.z);
    hoverMat.color.setHex(modeColorHex);
    hoverCursor.visible = true;
  };

  const dispose = () => {
    tileGeo.dispose();
    pathTileGeo.dispose();
    chevronGeo.dispose();
    hoverGeo.dispose();
    visitedForwardMat.dispose();
    visitedBackwardMat.dispose();
    pathTileMat.dispose();
    chevronMat.dispose();
    hoverMat.dispose();
    forwardMesh.dispose();
    backwardMesh.dispose();
    pathMesh.dispose();
    chevronMesh.dispose();
  };

  return {
    group,
    updateSearchState,
    setHoverCell,
    dispose,
  };
}
