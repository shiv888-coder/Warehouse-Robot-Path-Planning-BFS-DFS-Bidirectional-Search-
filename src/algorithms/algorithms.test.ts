import test from 'node:test';
import assert from 'node:assert/strict';
import { runBFS } from './bfs';
import { runDFS } from './dfs';
import { runBidirectionalBFS } from './bidirectional';
import { compareAllAlgorithms, runSearchAlgorithm } from './runner';
import {
  createEmptyGrid,
  createWarehousePresetGrid,
  generateRandomObstacles,
  setObstacleAt,
  validatePath,
  DEFAULT_ROWS,
  DEFAULT_COLS,
  DEFAULT_START,
  DEFAULT_GOAL,
} from './gridUtils';
import {
  directionToDegrees,
  formatGridCoord,
  getCardinalDirection,
  getRackSectionCode,
  getWarehouseZones,
  getZoneForCol,
  isLoadingZoneCell,
  isRestrictedBayCell,
  isUnloadingZoneCell,
} from './warehouseZones';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

test('empty grid: BFS and Bidirectional BFS find exact Manhattan shortest path; DFS finds valid path', () => {
  const grid = createEmptyGrid(10, 14);
  const start = { row: 1, col: 1 };
  const goal = { row: 8, col: 12 };
  const expectedManhattan = Math.abs(goal.row - start.row) + Math.abs(goal.col - start.col);

  const bfs = runBFS(grid, start, goal);
  const bi = runBidirectionalBFS(grid, start, goal);
  const dfs = runDFS(grid, start, goal);

  assert.equal(bfs.found, true);
  assert.equal(bi.found, true);
  assert.equal(dfs.found, true);

  assert.equal(bfs.pathLength, expectedManhattan);
  assert.equal(bi.pathLength, expectedManhattan);
  assert.ok(dfs.pathLength >= expectedManhattan);

  assert.equal(validatePath(grid, start, goal, bfs.path).valid, true);
  assert.equal(validatePath(grid, start, goal, bi.path).valid, true);
  assert.equal(validatePath(grid, start, goal, dfs.path).valid, true);

  // Bidirectional BFS should explore strictly fewer cells than BFS on a large open grid
  assert.ok(bi.nodesExplored < bfs.nodesExplored);
});

test('warehouse preset grid: all algorithms find valid paths and BFS/Bidirectional match shortest length', () => {
  const grid = createWarehousePresetGrid(
    DEFAULT_ROWS,
    DEFAULT_COLS,
    DEFAULT_START,
    DEFAULT_GOAL
  );

  const bfs = runBFS(grid, DEFAULT_START, DEFAULT_GOAL);
  const bi = runBidirectionalBFS(grid, DEFAULT_START, DEFAULT_GOAL);
  const dfs = runDFS(grid, DEFAULT_START, DEFAULT_GOAL);

  assert.equal(bfs.found, true);
  assert.equal(bi.found, true);
  assert.equal(dfs.found, true);

  assert.equal(bi.pathLength, bfs.pathLength);
  assert.ok(dfs.pathLength >= bfs.pathLength);

  assert.equal(validatePath(grid, DEFAULT_START, DEFAULT_GOAL, bfs.path).valid, true);
  assert.equal(validatePath(grid, DEFAULT_START, DEFAULT_GOAL, bi.path).valid, true);
  assert.equal(validatePath(grid, DEFAULT_START, DEFAULT_GOAL, dfs.path).valid, true);
});

test('unreachable goal (solid vertical wall): all three algorithms return found=false and empty path', () => {
  const grid = createEmptyGrid(10, 10);
  for (let r = 0; r < 10; r++) {
    grid[r][5] = true; // Complete barrier wall
  }
  const start = { row: 4, col: 1 };
  const goal = { row: 4, col: 8 };

  const results = compareAllAlgorithms(grid, start, goal);
  for (const res of results) {
    assert.equal(res.found, false, `${res.algorithm} should report unreachable`);
    assert.equal(res.path.length, 0);
    assert.equal(res.pathLength, 0);
    assert.ok(res.nodesExplored > 0);
  }
});

test('completely enclosed goal: all three algorithms terminate cleanly with found=false', () => {
  const grid = createEmptyGrid(8, 8);
  const start = { row: 0, col: 0 };
  const goal = { row: 4, col: 4 };
  // Box in goal on all 4 sides
  grid[3][4] = true;
  grid[5][4] = true;
  grid[4][3] = true;
  grid[4][5] = true;

  for (const algo of ['bfs', 'dfs', 'bidirectional'] as const) {
    const res = runSearchAlgorithm(algo, grid, start, goal);
    assert.equal(res.found, false);
    assert.equal(res.path.length, 0);
  }
});

test('adjacent start and goal: BFS and Bidirectional return length 1; DFS returns a valid path', () => {
  const grid = createEmptyGrid(6, 6);
  const start = { row: 2, col: 2 };
  const goal = { row: 2, col: 3 };

  const bfs = runSearchAlgorithm('bfs', grid, start, goal);
  const bi = runSearchAlgorithm('bidirectional', grid, start, goal);
  const dfs = runSearchAlgorithm('dfs', grid, start, goal);

  assert.equal(bfs.found, true);
  assert.equal(bfs.pathLength, 1);
  assert.deepEqual(bfs.path, [start, goal]);
  assert.equal(validatePath(grid, start, goal, bfs.path).valid, true);

  assert.equal(bi.found, true);
  assert.equal(bi.pathLength, 1);
  assert.deepEqual(bi.path, [start, goal]);
  assert.equal(validatePath(grid, start, goal, bi.path).valid, true);

  // DFS explores deeply (Up before Right) so it finds a valid path that may exceed length 1
  assert.equal(dfs.found, true);
  assert.ok(dfs.pathLength >= 1);
  assert.equal(validatePath(grid, start, goal, dfs.path).valid, true);
});

test('start equals goal: all three algorithms return path length 0 with single-cell path', () => {
  const grid = createEmptyGrid(5, 5);
  const pos = { row: 2, col: 2 };

  for (const algo of ['bfs', 'dfs', 'bidirectional'] as const) {
    const res = runSearchAlgorithm(algo, grid, pos, pos);
    assert.equal(res.found, true);
    assert.equal(res.pathLength, 0);
    assert.deepEqual(res.path, [pos]);
  }
});

test('deterministic stress test across 25 random obstacle grids: BFS and Bidirectional always agree on reachability and shortest length', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const rng = createSeededRng(seed * 7919);
    const start = { row: seed % 12, col: 1 };
    const goal = { row: (seed * 5) % 12, col: 16 };
    const grid = generateRandomObstacles(12, 18, start, goal, 0.3, rng);

    const bfs = runBFS(grid, start, goal);
    const bi = runBidirectionalBFS(grid, start, goal);
    const dfs = runDFS(grid, start, goal);

    assert.equal(bi.found, bfs.found, `Seed ${seed}: reachability mismatch BFS vs Bidirectional`);
    assert.equal(dfs.found, bfs.found, `Seed ${seed}: reachability mismatch BFS vs DFS`);

    if (bfs.found) {
      assert.equal(
        bi.pathLength,
        bfs.pathLength,
        `Seed ${seed}: Bidirectional length ${bi.pathLength} !== BFS shortest length ${bfs.pathLength}`
      );
      assert.ok(
        dfs.pathLength >= bfs.pathLength,
        `Seed ${seed}: DFS length ${dfs.pathLength} cannot beat BFS shortest length ${bfs.pathLength}`
      );
      assert.equal(validatePath(grid, start, goal, bfs.path).valid, true);
      assert.equal(validatePath(grid, start, goal, bi.path).valid, true);
      assert.equal(validatePath(grid, start, goal, dfs.path).valid, true);
    }
  }
});

test('obstacle placement guard never overwrites start or goal positions', () => {
  const start = { row: 2, col: 2 };
  const goal = { row: 2, col: 6 };
  let grid = createEmptyGrid(5, 8);

  grid = setObstacleAt(grid, start, start, goal, true);
  grid = setObstacleAt(grid, goal, start, goal, true);
  grid = setObstacleAt(grid, { row: 2, col: 4 }, start, goal, true);

  assert.equal(grid[start.row][start.col], false);
  assert.equal(grid[goal.row][goal.col], false);
  assert.equal(grid[2][4], true);
});

test('runner handles invalid inputs gracefully without throwing', () => {
  const empty = runSearchAlgorithm('bfs', [], { row: 0, col: 0 }, { row: 0, col: 0 });
  assert.equal(empty.found, false);
  assert.ok(empty.error);

  const grid = createEmptyGrid(4, 4);
  const outOfBounds = runSearchAlgorithm('bidirectional', grid, { row: -1, col: 0 }, { row: 2, col: 2 });
  assert.equal(outOfBounds.found, false);
  assert.ok(outOfBounds.error);
});

test('warehouse zone and AGV heading utilities map grid coordinates accurately', () => {
  const zones = getWarehouseZones(DEFAULT_COLS);
  assert.equal(zones.length, 3);
  assert.equal(zones[0].id, 'A');
  assert.equal(zones[1].id, 'B');
  assert.equal(zones[2].id, 'C');
  assert.equal(zones[0].startCol, 0);
  assert.equal(zones[2].endCol, DEFAULT_COLS - 1);

  assert.equal(getZoneForCol(DEFAULT_START.col, DEFAULT_COLS).id, 'A');
  assert.equal(getZoneForCol(12, DEFAULT_COLS).id, 'B');
  assert.equal(getZoneForCol(DEFAULT_GOAL.col, DEFAULT_COLS).id, 'C');

  assert.equal(isLoadingZoneCell(DEFAULT_START.row, DEFAULT_START.col, DEFAULT_ROWS), true);
  assert.equal(isUnloadingZoneCell(DEFAULT_GOAL.row, DEFAULT_GOAL.col, DEFAULT_ROWS, DEFAULT_COLS), true);
  assert.equal(isRestrictedBayCell(7, 12), true);
  assert.equal(isRestrictedBayCell(2, 12), false);

  assert.equal(getRackSectionCode(1, 5, DEFAULT_COLS), 'A2');
  assert.equal(formatGridCoord(DEFAULT_START), 'R08 · C03');
  assert.equal(getCardinalDirection({ row: 5, col: 5 }, { row: 4, col: 5 }), 'N');
  assert.equal(getCardinalDirection({ row: 5, col: 5 }, { row: 5, col: 6 }), 'E');
  assert.equal(getCardinalDirection({ row: 5, col: 5 }, { row: 6, col: 5 }), 'S');
  assert.equal(getCardinalDirection({ row: 5, col: 5 }, { row: 5, col: 4 }), 'W');
  assert.equal(directionToDegrees('N'), -90);
  assert.equal(directionToDegrees('E'), 0);
  assert.equal(directionToDegrees('S'), 90);
  assert.equal(directionToDegrees('W'), 180);
});
