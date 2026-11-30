import type { Position, SearchResult, VisitStep } from './types';
import { getWalkableNeighbors, isSamePos, posKey } from './gridUtils';

/**
 * Breadth-First Search (BFS) on an unweighted 4-directional warehouse grid.
 * Uses a FIFO queue to explore cells level by level, guaranteeing the shortest path.
 */
export function runBFS(
  grid: boolean[][],
  start: Position,
  goal: Position
): SearchResult {
  const t0 = performance.now();

  if (isSamePos(start, goal)) {
    const t1 = performance.now();
    return {
      algorithm: 'bfs',
      found: true,
      path: [start],
      pathLength: 0,
      visitedOrder: [{ row: start.row, col: start.col, frontier: 'forward' }],
      nodesExplored: 1,
      executionTimeMs: Number((t1 - t0).toFixed(4)),
    };
  }

  const queue: Position[] = [start];
  let head = 0;

  const startKey = posKey(start);
  const visited = new Set<string>([startKey]);
  const parent = new Map<string, Position | null>([[startKey, null]]);
  const visitedOrder: VisitStep[] = [];

  let found = false;

  while (head < queue.length) {
    const current = queue[head++];
    visitedOrder.push({ row: current.row, col: current.col, frontier: 'forward' });

    if (isSamePos(current, goal)) {
      found = true;
      break;
    }

    const neighbors = getWalkableNeighbors(grid, current);
    for (const next of neighbors) {
      const nextKey = posKey(next);
      if (!visited.has(nextKey)) {
        visited.add(nextKey);
        parent.set(nextKey, current);
        queue.push(next);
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
    algorithm: 'bfs',
    found,
    path,
    pathLength: found ? path.length - 1 : 0,
    visitedOrder,
    nodesExplored: visitedOrder.length,
    executionTimeMs: Number((t1 - t0).toFixed(4)),
  };
}
