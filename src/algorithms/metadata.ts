import type { AlgorithmId, AlgorithmInfo } from './types';

export const ALGORITHM_METADATA: Record<AlgorithmId, AlgorithmInfo> = {
  bfs: {
    id: 'bfs',
    name: 'Breadth-First Search (BFS)',
    shortName: 'BFS',
    tagline: 'Explores evenly in expanding rings to guarantee the shortest route.',
    howItWorks:
      'BFS checks every reachable cell 1 step away from the robot, then every cell 2 steps away, then 3 steps away, and so on. Because it always expands the closest unexplored cells first using a First-In, First-Out (FIFO) queue, the first time it reaches the target shelf it has found the shortest possible path.',
    warehouseAnalogy:
      'Like a wave spreading outward down every open aisle at equal speed until the wave touches the target shelf.',
    dataStructure: 'FIFO Queue (First-In, First-Out)',
    shortestPathGuarantee: 'Always guaranteed on an unweighted grid',
    guaranteesShortest: true,
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    strengths: [
      'Always finds the shortest number of steps when all moves cost the same.',
      'Complete: if any unobstructed route exists, BFS will find it.',
    ],
    limitations: [
      'Explores many cells in all directions, including away from the target shelf.',
      'Uses more memory than DFS on large open warehouse floors.',
    ],
  },
  dfs: {
    id: 'dfs',
    name: 'Depth-First Search (DFS)',
    shortName: 'DFS',
    tagline: 'Follows one corridor as far as possible before backtracking.',
    howItWorks:
      'DFS commits to a single direction and keeps moving forward along that corridor using a Last-In, First-Out (LIFO) stack. When it hits a wall or dead end, it backtracks to the most recent intersection with an unvisited neighbor and tries a new branch.',
    warehouseAnalogy:
      'Like walking straight down one warehouse aisle until blocked, then backing up to try the next side aisle.',
    dataStructure: 'LIFO Stack (Last-In, First-Out)',
    shortestPathGuarantee: 'Not guaranteed (finds a valid path, often longer)',
    guaranteesShortest: false,
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V) worst-case',
    strengths: [
      'Simple to implement and can reach deep shelves quickly if the initial direction aligns with the goal.',
      'Guaranteed to find a valid route whenever the target shelf is reachable in a finite grid.',
    ],
    limitations: [
      'Does not guarantee the shortest path—the route can wind around the warehouse unnecessarily.',
      'May waste steps exploring deep dead-end aisles far from the shelf.',
    ],
  },
  bidirectional: {
    id: 'bidirectional',
    name: 'Bidirectional Search (BFS)',
    shortName: 'Bidirectional',
    tagline: 'Searches simultaneously from both the robot and target shelf until the waves meet.',
    howItWorks:
      'Bidirectional Search runs two Breadth-First Searches at the same time: one expanding forward from the robot and one expanding backward from the target shelf. At each layer it expands the smaller frontier. As soon as the two search fronts meet, it stitches the two half-paths together into a shortest route.',
    warehouseAnalogy:
      'Like one team starting from the robot dock and a second team starting from the target shelf, meeting halfway in the aisles.',
    dataStructure: 'Dual FIFO Queues + Forward & Backward Maps',
    shortestPathGuarantee: 'Always guaranteed on an undirected unweighted grid',
    guaranteesShortest: true,
    timeComplexity: 'O(b^(d/2))',
    spaceComplexity: 'O(b^(d/2))',
    strengths: [
      'Explores dramatically fewer cells than single-source BFS on open and structured warehouses.',
      'Still guarantees a shortest path on an unweighted, undirected warehouse grid.',
    ],
    limitations: [
      'Requires knowing the exact target shelf location in advance.',
      'Requires bidirectional (undirected) aisles where backward moves are valid.',
    ],
  },
};
