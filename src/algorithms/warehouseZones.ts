import type { CardinalDirection, Position } from './types';

export interface WarehouseZoneDef {
  id: 'A' | 'B' | 'C';
  name: string;
  subtitle: string;
  startCol: number;
  endCol: number; // inclusive
}

/**
 * Splits a warehouse grid into three column-mapped operational zones:
 * Zone A (Inbound & West Racks), Zone B (Central Storage), Zone C (Outbound & Dispatch).
 */
export function getWarehouseZones(cols: number): WarehouseZoneDef[] {
  const aEnd = Math.max(0, Math.floor(cols / 3) - 1);
  const bEnd = Math.max(aEnd + 1, Math.floor((cols * 2) / 3));
  return [
    {
      id: 'A',
      name: 'Zone A',
      subtitle: 'Inbound & West Racks',
      startCol: 0,
      endCol: aEnd,
    },
    {
      id: 'B',
      name: 'Zone B',
      subtitle: 'Central Storage',
      startCol: aEnd + 1,
      endCol: bEnd,
    },
    {
      id: 'C',
      name: 'Zone C',
      subtitle: 'Outbound & Dispatch',
      startCol: bEnd + 1,
      endCol: Math.max(bEnd + 1, cols - 1),
    },
  ];
}

export function getZoneForCol(col: number, cols: number): WarehouseZoneDef {
  const zones = getWarehouseZones(cols);
  return (
    zones.find((z) => col >= z.startCol && col <= z.endCol) ??
    zones[zones.length - 1]
  );
}

/**
 * Loading Area bay on the west dock (walkable floor marking unless an obstacle is placed).
 */
export function isLoadingZoneCell(row: number, col: number, rows: number): boolean {
  const minRow = Math.max(0, Math.floor(rows / 2) - 2);
  const maxRow = Math.min(rows - 1, Math.floor(rows / 2) + 2);
  return col >= 0 && col <= 3 && row >= minRow && row <= maxRow;
}

/**
 * Unloading Area bay on the east dock (walkable floor marking unless an obstacle is placed).
 */
export function isUnloadingZoneCell(
  row: number,
  col: number,
  rows: number,
  cols: number
): boolean {
  const minRow = Math.max(0, Math.floor(rows / 2) - 2);
  const maxRow = Math.min(rows - 1, Math.floor(rows / 2) + 2);
  return col >= cols - 4 && col <= cols - 1 && row >= minRow && row <= maxRow;
}

/**
 * Identifies the central safety/restricted structural pillar cells in the default warehouse layout.
 */
export function isRestrictedBayCell(row: number, col: number): boolean {
  return col === 12 && row >= 6 && row <= 8;
}

/**
 * Generates an industrial rack section label for obstacle cells aligned to real grid coordinates.
 */
export function getRackSectionCode(
  row: number,
  col: number,
  cols: number
): string {
  const zone = getZoneForCol(col, cols);
  return `${zone.id}${row + 1}`;
}

/**
 * Computes exact cardinal heading between two adjacent grid positions.
 */
export function getCardinalDirection(
  from: Position,
  to: Position
): CardinalDirection {
  const dRow = to.row - from.row;
  const dCol = to.col - from.col;
  if (dRow < 0) return 'N';
  if (dRow > 0) return 'S';
  if (dCol < 0) return 'W';
  return 'E';
}

export function directionToDegrees(dir: CardinalDirection): number {
  switch (dir) {
    case 'N':
      return -90;
    case 'E':
      return 0;
    case 'S':
      return 90;
    case 'W':
      return 180;
  }
}

/**
 * Formats 0-based grid coordinates into industrial 1-based bay coordinates (e.g., R08 · C03).
 */
export function formatGridCoord(pos: Position): string {
  const r = String(pos.row + 1).padStart(2, '0');
  const c = String(pos.col + 1).padStart(2, '0');
  return `R${r} · C${c}`;
}
