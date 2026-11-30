import type { Position, SearchResult, VisitStep } from './types';
import { getWalkableNeighbors, isSamePos, posKey } from './gridUtils';

function traceParentChain(
  node: Position,
  parentMap: Map<string, Position | null>
): Position[] {
  const chain: Position[] = [];
  let cursor: Position | null = node;
  while (cursor !== null) {
    chain.push(cursor);
    cursor = parentMap.get(posKey(cursor)) ?? null;
  }
  return chain;
}

/**
 * Bidirectional Breadth-First Search on an unweighted, undirected 4-directional grid.
 * Simultaneously expands full BFS levels from Start (forward) and Goal (backward).
 * Always expands the smaller frontier and finishes the intersecting layer to guarantee
 * a provably shortest path while exploring far fewer cells than standard BFS.
 */
export function runBidirectionalBFS(
  grid: boolean[][],
  start: Position,
  goal: Position
): SearchResult {
  const t0 = performance.now();

  if (isSamePos(start, goal)) {
    const t1 = performance.now();
    return {
      algorithm: 'bidirectional',
      found: true,
      path: [start],
      pathLength: 0,
      visitedOrder: [{ row: start.row, col: start.col, frontier: 'forward' }],
      nodesExplored: 1,
      executionTimeMs: Number((t1 - t0).toFixed(4)),
      meetingPoint: start,
    };
  }

  const startKey = posKey(start);
  const goalKey = posKey(goal);

  let frontierF: Position[] = [start];
  let frontierB: Position[] = [goal];

  const distF = new Map<string, number>([[startKey, 0]]);
  const distB = new Map<string, number>([[goalKey, 0]]);

  const parentF = new Map<string, Position | null>([[startKey, null]]);
  const parentB = new Map<string, Position | null>([[goalKey, null]]);

  const visitedOrder: VisitStep[] = [];
  const recordedKeys = new Set<string>();

  const recordVisit = (pos: Position, frontier: 'forward' | 'backward') => {
    const key = posKey(pos);
    if (!recordedKeys.has(key)) {
      recordedKeys.add(key);
      visitedOrder.push({ row: pos.row, col: pos.col, frontier });
    }
  };

  let bestDistance = Infinity;
  let bestForwardEdge: Position | null = null;
  let bestBackwardEdge: Position | null = null;

  while (frontierF.length > 0 && frontierB.length > 0) {
    // Expand the smaller frontier by one full BFS layer
    const expandForward = frontierF.length <= frontierB.length;

    if (expandForward) {
      const nextFrontier: Position[] = [];
      for (const current of frontierF) {
        recordVisit(current, 'forward');
        const currentDist = distF.get(posKey(current))!;
        const neighbors = getWalkableNeighbors(grid, current);

        for (const next of neighbors) {
          const nextKey = posKey(next);

          if (distB.has(nextKey)) {
            const candidateDist = currentDist + 1 + distB.get(nextKey)!;
            if (candidateDist < bestDistance) {
              bestDistance = candidateDist;
              bestForwardEdge = current;
              bestBackwardEdge = next;
            }
          }

          if (!distF.has(nextKey)) {
            distF.set(nextKey, currentDist + 1);
            parentF.set(nextKey, current);
            nextFrontier.push(next);
          }
        }
      }

      if (bestForwardEdge !== null && bestBackwardEdge !== null) {
        recordVisit(bestBackwardEdge, 'backward');
        break;
      }

      frontierF = nextFrontier;
    } else {
      const nextFrontier: Position[] = [];
      for (const current of frontierB) {
        recordVisit(current, 'backward');
        const currentDist = distB.get(posKey(current))!;
        const neighbors = getWalkableNeighbors(grid, current);

        for (const next of neighbors) {
          const nextKey = posKey(next);

          if (distF.has(nextKey)) {
            const candidateDist = distF.get(nextKey)! + 1 + currentDist;
            if (candidateDist < bestDistance) {
              bestDistance = candidateDist;
              bestForwardEdge = next;
              bestBackwardEdge = current;
            }
          }

          if (!distB.has(nextKey)) {
            distB.set(nextKey, currentDist + 1);
            parentB.set(nextKey, current);
            nextFrontier.push(next);
          }
        }
      }

      if (bestForwardEdge !== null && bestBackwardEdge !== null) {
        recordVisit(bestForwardEdge, 'forward');
        break;
      }

      frontierB = nextFrontier;
    }
  }

  const found = bestForwardEdge !== null && bestBackwardEdge !== null;
  let path: Position[] = [];

  if (found && bestForwardEdge && bestBackwardEdge) {
    // Forward segment: start -> ... -> bestForwardEdge
    const forwardSegment = traceParentChain(bestForwardEdge, parentF).reverse();
    // Backward segment: bestBackwardEdge -> ... -> goal
    const backwardSegment = traceParentChain(bestBackwardEdge, parentB);
    path = [...forwardSegment, ...backwardSegment];
  }

  const t1 = performance.now();

  return {
    algorithm: 'bidirectional',
    found,
    path,
    pathLength: found ? path.length - 1 : 0,
    visitedOrder,
    nodesExplored: visitedOrder.length,
    executionTimeMs: Number((t1 - t0).toFixed(4)),
    meetingPoint: bestForwardEdge ?? undefined,
  };
}
