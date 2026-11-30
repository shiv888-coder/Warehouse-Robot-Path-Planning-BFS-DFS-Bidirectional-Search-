import * as THREE from 'three';
import { isRestrictedBayCell } from '../algorithms/warehouseZones';
import { CELL_SIZE, RACK_HEIGHT, cellHash, gridToWorld } from './coordinates';
import type { WarehouseTextures } from './textures';

export interface RackSystem {
  group: THREE.Group;
  rebuild: (grid: boolean[][]) => void;
  dispose: () => void;
}

const SHELF_LEVELS = [0.22, 1.65, 3.08];
const BOX_TINTS = [
  new THREE.Color('#ffffff'),
  new THREE.Color('#f5e6d3'),
  new THREE.Color('#e6d2ba'),
  new THREE.Color('#d8e2ec'),
  new THREE.Color('#cbd5e1'),
];
const TOTE_TINTS = [
  new THREE.Color('#2563eb'),
  new THREE.Color('#0284c7'),
  new THREE.Color('#334155'),
  new THREE.Color('#0f766e'),
];

/**
 * Instanced 3D Industrial Pallet Racking & Restricted Safety Barrier Builder.
 * Converts every obstacle cell in the 2D search grid into a realistic 3-tier metal
 * storage rack stocked with wooden pallets, corrugated shipping boxes, and industrial totes.
 */
export function createRackSystem(
  textures: WarehouseTextures,
  castShadows: boolean
): RackSystem {
  const group = new THREE.Group();
  group.name = 'Warehouse_Racks';

  // Shared geometries (allocated once, reused across all grid edits)
  const postGeo = new THREE.BoxGeometry(0.11, RACK_HEIGHT, 0.11);
  const beamXGeo = new THREE.BoxGeometry(CELL_SIZE * 0.88, 0.11, 0.08);
  const beamZGeo = new THREE.BoxGeometry(0.08, 0.11, CELL_SIZE * 0.88);
  const deckGeo = new THREE.BoxGeometry(CELL_SIZE * 0.84, 0.05, CELL_SIZE * 0.84);
  const palletGeo = new THREE.BoxGeometry(CELL_SIZE * 0.72, 0.14, CELL_SIZE * 0.72);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const toteGeo = new THREE.BoxGeometry(0.68, 0.42, 0.56);

  // Restricted safety barrier geometry (central hazard bay)
  const hazardBlockGeo = new THREE.BoxGeometry(CELL_SIZE * 0.84, 1.05, CELL_SIZE * 0.84);
  const bollardGeo = new THREE.CylinderGeometry(0.1, 0.11, 1.35, 12);

  // Shared industrial PBR materials
  const uprightMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f, // Industrial rack upright steel blue
    roughness: 0.36,
    metalness: 0.72,
  });
  const beamOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c, // Safety-orange steel crossbeams
    roughness: 0.38,
    metalness: 0.34,
  });
  const deckSteelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.52,
    metalness: 0.62,
  });
  const palletMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.palletColor,
    roughness: 0.86,
    metalness: 0.04,
  });
  const cardboardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cardboardColor,
    roughness: 0.84,
    metalness: 0.03,
  });
  const toteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.12,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.hazardColor,
    roughness: 0.62,
    metalness: 0.18,
  });
  const bollardMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.35,
  });

  const dummy = new THREE.Object3D();
  let activeMeshes: THREE.InstancedMesh[] = [];

  const clearActive = () => {
    for (const mesh of activeMeshes) {
      group.remove(mesh);
      mesh.dispose();
    }
    activeMeshes = [];
  };

  const rebuild = (grid: boolean[][]) => {
    clearActive();

    const rows = grid.length;
    const cols = rows > 0 ? grid[0].length : 0;
    if (rows === 0 || cols === 0) return;

    const rackCells: { row: number; col: number }[] = [];
    const restrictedCells: { row: number; col: number }[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!grid[r][c]) continue;
        if (isRestrictedBayCell(r, c)) {
          restrictedCells.push({ row: r, col: c });
        } else {
          rackCells.push({ row: r, col: c });
        }
      }
    }

    const rackCount = rackCells.length;
    if (rackCount > 0) {
      // 4 upright corner posts per rack
      const postsMesh = new THREE.InstancedMesh(postGeo, uprightMat, rackCount * 4);
      // 2 X-beams per shelf * 3 shelves = 6 beams per rack
      const beamsXMesh = new THREE.InstancedMesh(beamXGeo, beamOrangeMat, rackCount * SHELF_LEVELS.length * 2);
      // 2 Z-beams per shelf * 3 shelves = 6 beams per rack
      const beamsZMesh = new THREE.InstancedMesh(beamZGeo, beamOrangeMat, rackCount * SHELF_LEVELS.length * 2);
      // 3 shelf decks per rack
      const decksMesh = new THREE.InstancedMesh(deckGeo, deckSteelMat, rackCount * SHELF_LEVELS.length);
      // Up to 3 pallets per rack
      const palletsMesh = new THREE.InstancedMesh(palletGeo, palletMat, rackCount * SHELF_LEVELS.length);
      // Up to 6 shipping boxes per rack (2 per shelf level max)
      const boxesMesh = new THREE.InstancedMesh(boxGeo, cardboardMat, rackCount * SHELF_LEVELS.length * 2);
      // Up to 2 plastic totes per rack
      const totesMesh = new THREE.InstancedMesh(toteGeo, toteMat, rackCount * SHELF_LEVELS.length);

      let postIdx = 0;
      let bxIdx = 0;
      let bzIdx = 0;
      let deckIdx = 0;
      let palletIdx = 0;
      let boxIdx = 0;
      let toteIdx = 0;

      const cornerOff = CELL_SIZE * 0.42;

      for (const cell of rackCells) {
        const w = gridToWorld(cell, rows, cols, 0);

        // 1. Upright steel columns
        const corners: [number, number][] = [
          [-cornerOff, -cornerOff],
          [cornerOff, -cornerOff],
          [-cornerOff, cornerOff],
          [cornerOff, cornerOff],
        ];
        for (const [cx, cz] of corners) {
          dummy.position.set(w.x + cx, RACK_HEIGHT * 0.5, w.z + cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          postsMesh.setMatrixAt(postIdx++, dummy.matrix);
        }

        // 2. Three shelf tiers with orange crossbeams, steel decks, wooden pallets, and cargo boxes/totes
        for (let level = 0; level < SHELF_LEVELS.length; level++) {
          const sy = SHELF_LEVELS[level];

          // Front & back orange horizontal beams (X axis)
          for (const zSign of [-1, 1]) {
            dummy.position.set(w.x, sy, w.z + zSign * cornerOff);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            beamsXMesh.setMatrixAt(bxIdx++, dummy.matrix);
          }

          // Left & right orange side beams (Z axis)
          for (const xSign of [-1, 1]) {
            dummy.position.set(w.x + xSign * cornerOff, sy, w.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            beamsZMesh.setMatrixAt(bzIdx++, dummy.matrix);
          }

          // Wire/steel shelf deck
          dummy.position.set(w.x, sy + 0.03, w.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          decksMesh.setMatrixAt(deckIdx++, dummy.matrix);

          // Deterministic occupancy (86% stocked so racks look genuinely full & varied)
          const occ = cellHash(cell.row, cell.col, level * 17 + 3);
          if (occ < 0.14) continue;

          // Wooden pallet sitting cleanly on the steel deck
          const palletY = sy + 0.055 + 0.07;
          dummy.position.set(w.x, palletY, w.z);
          dummy.rotation.set(0, (cellHash(cell.row, cell.col, level + 41) - 0.5) * 0.06, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          palletsMesh.setMatrixAt(palletIdx++, dummy.matrix);

          const cargoTopBase = palletY + 0.07;
          const cargoStyle = cellHash(cell.row, cell.col, level * 31 + 11);

          if (cargoStyle < 0.24) {
            // Industrial blue/slate logistics storage tote
            dummy.position.set(
              w.x + (cellHash(cell.row, cell.col, level + 7) - 0.5) * 0.28,
              cargoTopBase + 0.21,
              w.z + (cellHash(cell.row, cell.col, level + 9) - 0.5) * 0.22
            );
            dummy.rotation.set(0, (cellHash(cell.row, cell.col, level + 13) - 0.5) * 0.18, 0);
            dummy.scale.set(1.25, 1.15, 1.2);
            dummy.updateMatrix();
            totesMesh.setMatrixAt(toteIdx, dummy.matrix);
            const tint = TOTE_TINTS[Math.floor(cellHash(cell.row, cell.col, level + 51) * TOTE_TINTS.length)];
            totesMesh.setColorAt(toteIdx, tint);
            toteIdx++;
          } else if (cargoStyle < 0.62) {
            // Single large shipping crate / carton stack on pallet
            const bw = 0.88 + cellHash(cell.row, cell.col, level + 61) * 0.36;
            const bh = 0.62 + cellHash(cell.row, cell.col, level + 71) * 0.42;
            const bd = 0.84 + cellHash(cell.row, cell.col, level + 81) * 0.38;
            dummy.position.set(w.x, cargoTopBase + bh * 0.5, w.z);
            dummy.rotation.set(0, (cellHash(cell.row, cell.col, level + 91) - 0.5) * 0.12, 0);
            dummy.scale.set(bw, bh, bd);
            dummy.updateMatrix();
            boxesMesh.setMatrixAt(boxIdx, dummy.matrix);
            const tint = BOX_TINTS[Math.floor(cellHash(cell.row, cell.col, level + 101) * BOX_TINTS.length)];
            boxesMesh.setColorAt(boxIdx, tint);
            boxIdx++;
          } else {
            // Side-by-side paired shipping boxes
            for (const pairSide of [-1, 1]) {
              const bw = 0.52 + cellHash(cell.row, cell.col, level * 5 + pairSide + 21) * 0.16;
              const bh = 0.54 + cellHash(cell.row, cell.col, level * 5 + pairSide + 31) * 0.44;
              const bd = 0.62 + cellHash(cell.row, cell.col, level * 5 + pairSide + 41) * 0.28;
              dummy.position.set(
                w.x + pairSide * 0.34,
                cargoTopBase + bh * 0.5,
                w.z + (cellHash(cell.row, cell.col, level * 3 + pairSide + 5) - 0.5) * 0.16
              );
              dummy.rotation.set(0, (cellHash(cell.row, cell.col, level + pairSide + 19) - 0.5) * 0.14, 0);
              dummy.scale.set(bw, bh, bd);
              dummy.updateMatrix();
              boxesMesh.setMatrixAt(boxIdx, dummy.matrix);
              const tint = BOX_TINTS[Math.floor(cellHash(cell.row, cell.col, level * 7 + pairSide + 111) * BOX_TINTS.length)];
              boxesMesh.setColorAt(boxIdx, tint);
              boxIdx++;
            }
          }
        }
      }

      postsMesh.count = postIdx;
      beamsXMesh.count = bxIdx;
      beamsZMesh.count = bzIdx;
      decksMesh.count = deckIdx;
      palletsMesh.count = palletIdx;
      boxesMesh.count = boxIdx;
      totesMesh.count = toteIdx;

      const allRackMeshes = [
        postsMesh,
        beamsXMesh,
        beamsZMesh,
        decksMesh,
        palletsMesh,
        boxesMesh,
        totesMesh,
      ];

      for (const m of allRackMeshes) {
        if (m.count === 0) {
          m.dispose();
          continue;
        }
        m.castShadow = castShadows;
        m.receiveShadow = true;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.computeBoundingSphere();
        group.add(m);
        activeMeshes.push(m);
      }
    }

    // 3. Central Restricted Safety Hazard Bay (industrial striped barrier blocks + corner bollards)
    const restCount = restrictedCells.length;
    if (restCount > 0) {
      const hazardMesh = new THREE.InstancedMesh(hazardBlockGeo, hazardMat, restCount);
      const bollardsMesh = new THREE.InstancedMesh(bollardGeo, bollardMat, restCount * 4);

      let hIdx = 0;
      let bIdx = 0;
      const bOff = CELL_SIZE * 0.41;

      for (const cell of restrictedCells) {
        const w = gridToWorld(cell, rows, cols, 0);
        dummy.position.set(w.x, 0.525, w.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        hazardMesh.setMatrixAt(hIdx++, dummy.matrix);

        for (const [bx, bz] of [
          [-bOff, -bOff],
          [bOff, -bOff],
          [-bOff, bOff],
          [bOff, bOff],
        ]) {
          dummy.position.set(w.x + bx, 0.675, w.z + bz);
          dummy.updateMatrix();
          bollardsMesh.setMatrixAt(bIdx++, dummy.matrix);
        }
      }

      for (const m of [hazardMesh, bollardsMesh]) {
        m.castShadow = castShadows;
        m.receiveShadow = true;
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
        group.add(m);
        activeMeshes.push(m);
      }
    }
  };

  const dispose = () => {
    clearActive();
    postGeo.dispose();
    beamXGeo.dispose();
    beamZGeo.dispose();
    deckGeo.dispose();
    palletGeo.dispose();
    boxGeo.dispose();
    toteGeo.dispose();
    hazardBlockGeo.dispose();
    bollardGeo.dispose();

    uprightMat.dispose();
    beamOrangeMat.dispose();
    deckSteelMat.dispose();
    palletMat.dispose();
    cardboardMat.dispose();
    toteMat.dispose();
    hazardMat.dispose();
    bollardMat.dispose();
  };

  return { group, rebuild, dispose };
}
