import type { AlgorithmId, Position, SearchResult } from './types';
import { isInBounds } from './gridUtils';
import { runBFS } from './bfs';
import { runDFS } from './dfs';
import { runBidirectionalBFS } from './bidirectional';

export const ALGORITHM_ORDER: readonly AlgorithmId[] = [
  'bfs',
  'dfs',
  'bidirectional',
] as const;

export function runSearchAlgorithm(
  algorithm: AlgorithmId,
  grid: boolean[][],
  start: Position,
  goal: Position
): SearchResult {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  if (rows === 0 || cols === 0) {
    return {
      algorithm,
      found: false,
      path: [],
      pathLength: 0,
      visitedOrder: [],
      nodesExplored: 0,
      executionTimeMs: 0,
      error: 'Warehouse grid is empty.',
    };
  }

  if (!isInBounds(start, rows, cols) || !isInBounds(goal, rows, cols)) {
    return {
      algorithm,
      found: false,
      path: [],
      pathLength: 0,
      visitedOrder: [],
      nodesExplored: 0,
      executionTimeMs: 0,
      error: 'Start or goal coordinates are outside the warehouse grid.',
    };
  }

  if (grid[start.row][start.col] || grid[goal.row][goal.col]) {
    return {
      algorithm,
      found: false,
      path: [],
      pathLength: 0,
      visitedOrder: [],
      nodesExplored: 0,
      executionTimeMs: 0,
      error: 'Start or goal position cannot be placed on an obstacle.',
    };
  }

  switch (algorithm) {
    case 'bfs':
      return runBFS(grid, start, goal);
    case 'dfs':
      return runDFS(grid, start, goal);
    case 'bidirectional':
      return runBidirectionalBFS(grid, start, goal);
    default: {
      const exhaustiveCheck: never = algorithm;
      throw new Error(`Unsupported algorithm: ${String(exhaustiveCheck)}`);
    }
  }
}

/**
 * Runs BFS, DFS, and Bidirectional BFS independently on the exact same warehouse layout
 * so users can compare real measured metrics side-by-side.
 */
export function compareAllAlgorithms(
  grid: boolean[][],
  start: Position,
  goal: Position
): SearchResult[] {
  return ALGORITHM_ORDER.map((algo) =>
    runSearchAlgorithm(algo, grid, start, goal)
  );
}
