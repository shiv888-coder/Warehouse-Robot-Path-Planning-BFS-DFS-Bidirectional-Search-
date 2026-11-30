import type { Position, SearchResult, VisitStep } from './types';
import { getWalkableNeighbors, isSamePos, posKey } from './gridUtils';

interface StackFrame {
  pos: Position;
  from: Position | null;
}

/**
 * Iterative Depth-First Search (DFS) on a 4-directional warehouse grid.
 * Uses a LIFO stack to explore deeply along one branch before backtracking.
 * Finds a valid path when one exists, but does NOT guarantee the shortest path.
 */
export function runDFS(
  grid: boolean[][],
  start: Position,
  goal: Position
): SearchResult {
  const t0 = performance.now();

  if (isSamePos(start, goal)) {
    const t1 = performance.now();
    return {
      algorithm: 'dfs',
      found: true,
      path: [start],
      pathLength: 0,
      visitedOrder: [{ row: start.row, col: start.col, frontier: 'forward' }],
      nodesExplored: 1,
      executionTimeMs: Number((t1 - t0).toFixed(4)),
    };
  }

  const stack: StackFrame[] = [{ pos: start, from: null }];
  const visited = new Set<string>();
  const parent = new Map<string, Position | null>();
  const visitedOrder: VisitStep[] = [];

  let found = false;

  while (stack.length > 0) {
    const frame = stack.pop()!;
    const current = frame.pos;
    const currentKey = posKey(current);

    if (visited.has(currentKey)) {
      continue;
    }

    visited.add(currentKey);
    parent.set(currentKey, frame.from);
    visitedOrder.push({ row: current.row, col: current.col, frontier: 'forward' });

    if (isSamePos(current, goal)) {
      found = true;
      break;
    }

    const neighbors = getWalkableNeighbors(grid, current);
    // Push in reverse direction order so stack pops Up -> Right -> Down -> Left
    for (let i = neighbors.length - 1; i >= 0; i--) {
      const next = neighbors[i];
      if (!visited.has(posKey(next))) {
        stack.push({ pos: next, from: current });
      }
    }
  }

  const path: Position[] = [];
  if (found) {
    let cursor: Position | null = goal;
    while (cursor !== null) {
      path.push(cursor);
      cursor = parent.get(posKey(cursor)) ?? null;
    }
    path.reverse();
  }

  const t1 = performance.now();

  return {
    algorithm: 'dfs',
    found,
    path,
    pathLength: found ? path.length - 1 : 0,
    visitedOrder,
    nodesExplored: visitedOrder.length,
    executionTimeMs: Number((t1 - t0).toFixed(4)),
  };
}
