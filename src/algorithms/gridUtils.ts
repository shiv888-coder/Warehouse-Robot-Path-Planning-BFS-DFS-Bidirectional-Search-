import type { Position } from './types';

export const DEFAULT_ROWS = 15;
export const DEFAULT_COLS = 25;

export const DEFAULT_START: Position = { row: 7, col: 2 };
export const DEFAULT_GOAL: Position = { row: 7, col: 22 };

// 4-directional orthogonal movement: Up, Right, Down, Left
export const DIRECTIONS: readonly Position[] = [
  { row: -1, col: 0 },
  { row: 0, col: 1 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
] as const;

export function posKey(pos: Position): string {
  return `${pos.row},${pos.col}`;
}

export function isSamePos(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export function isInBounds(pos: Position, rows: number, cols: number): boolean {
  return pos.row >= 0 && pos.row < rows && pos.col >= 0 && pos.col < cols;
}

export function createEmptyGrid(rows: number, cols: number): boolean[][] {
  return Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
}

export function cloneGrid(grid: boolean[][]): boolean[][] {
  return grid.map((row) => [...row]);
}

/**
 * Generates a realistic warehouse shelving rack layout with main aisles and cross-passages.
 * Never places obstacles on start or goal cells.
 */
export function createWarehousePresetGrid(
  rows: number = DEFAULT_ROWS,
  cols: number = DEFAULT_COLS,
  start: Position = DEFAULT_START,
  goal: Position = DEFAULT_GOAL
): boolean[][] {
  const grid = createEmptyGrid(rows, cols);

  // Structured storage rack columns with cross-aisle breaks
  const rackCols = [5, 6, 9, 10, 14, 15, 18, 19];
  for (const c of rackCols) {
    if (c >= cols) continue;
    for (let r = 1; r < rows - 1; r++) {
      // Leave cross-aisles at specific rows so multiple routes exist
      if (c === 5 || c === 6) {
        if (r === 4 || r === 10) continue;
      } else if (c === 9 || c === 10) {
        if (r === 2 || r === 7 || r === 12) continue;
      } else if (c === 14 || c === 15) {
        if (r === 5 || r === 11) continue;
      } else if (c === 18 || c === 19) {
        if (r === 3 || r === 8 || r === 13) continue;
      }
      grid[r][c] = true;
    }
  }

  // Add a central sorting pillar obstacle
  if (rows > 8 && cols > 12) {
    grid[6][12] = true;
    grid[7][12] = true;
    grid[8][12] = true;
  }

  // Strictly guarantee start and goal cells are unobstructed
  if (isInBounds(start, rows, cols)) {
    grid[start.row][start.col] = false;
  }
  if (isInBounds(goal, rows, cols)) {
    grid[goal.row][goal.col] = false;
  }

  return grid;
}

/**
 * Generates random obstacles on the grid at the requested density (0 to 1).
 * Never overwrites the start or goal positions.
 */
export function generateRandomObstacles(
  rows: number,
  cols: number,
  start: Position,
  goal: Position,
  density: number = 0.28,
  rng: () => number = Math.random
): boolean[][] {
  const clampedDensity = Math.max(0, Math.min(0.65, density));
  const grid = createEmptyGrid(rows, cols);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r === start.row && c === start.col) || (r === goal.row && c === goal.col)) {
        continue;
      }
      if (rng() < clampedDensity) {
        grid[r][c] = true;
      }
    }
  }

  return grid;
}

/**
 * Safely sets or toggles an obstacle without ever overwriting start or goal.
 */
export function setObstacleAt(
  grid: boolean[][],
  pos: Position,
  start: Position,
  goal: Position,
  value?: boolean
): boolean[][] {
  if (isSamePos(pos, start) || isSamePos(pos, goal)) {
    return grid;
  }
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  if (!isInBounds(pos, rows, cols)) {
    return grid;
  }

  const nextValue = value !== undefined ? value : !grid[pos.row][pos.col];
  if (grid[pos.row][pos.col] === nextValue) {
    return grid;
  }

  const next = cloneGrid(grid);
  next[pos.row][pos.col] = nextValue;
  return next;
}

export function countObstacles(grid: boolean[][]): number {
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c]) count++;
    }
  }
  return count;
}

export function getWalkableNeighbors(
  grid: boolean[][],
  pos: Position
): Position[] {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const neighbors: Position[] = [];

  for (const dir of DIRECTIONS) {
    const nextRow = pos.row + dir.row;
    const nextCol = pos.col + dir.col;
    if (
      nextRow >= 0 &&
      nextRow < rows &&
      nextCol >= 0 &&
      nextCol < cols &&
      !grid[nextRow][nextCol]
    ) {
      neighbors.push({ row: nextRow, col: nextCol });
    }
  }

  return neighbors;
}

/**
 * Validates that a returned path starts at `start`, ends at `goal`, stays in bounds,
 * avoids obstacles, and takes valid 4-directional unit steps without revisiting cells.
 */
export function validatePath(
  grid: boolean[][],
  start: Position,
  goal: Position,
  path: Position[]
): { valid: boolean; reason?: string } {
  if (path.length === 0) {
    return { valid: false, reason: 'Path is empty.' };
  }
  if (!isSamePos(path[0], start)) {
    return { valid: false, reason: 'Path does not begin at start position.' };
  }
  if (!isSamePos(path[path.length - 1], goal)) {
    return { valid: false, reason: 'Path does not terminate at goal position.' };
  }

  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const seen = new Set<string>();

  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    if (!isInBounds(cell, rows, cols)) {
      return { valid: false, reason: `Cell (${cell.row}, ${cell.col}) is out of bounds.` };
    }
    if (grid[cell.row][cell.col]) {
      return { valid: false, reason: `Path passes through obstacle at (${cell.row}, ${cell.col}).` };
    }
    const key = posKey(cell);
    if (seen.has(key)) {
      return { valid: false, reason: `Path contains a cycle at (${cell.row}, ${cell.col}).` };
    }
    seen.add(key);

    if (i > 0) {
      const prev = path[i - 1];
      const dist = Math.abs(cell.row - prev.row) + Math.abs(cell.col - prev.col);
      if (dist !== 1) {
        return {
          valid: false,
          reason: `Non-adjacent step from (${prev.row}, ${prev.col}) to (${cell.row}, ${cell.col}).`,
        };
      }
    }
  }

  return { valid: true };
}
