export type AlgorithmId = 'bfs' | 'dfs' | 'bidirectional';

export interface Position {
  row: number;
  col: number;
}

export type FrontierSide = 'forward' | 'backward';

export interface VisitStep {
  row: number;
  col: number;
  frontier: FrontierSide;
}

export interface SearchResult {
  algorithm: AlgorithmId;
  found: boolean;
  path: Position[];
  pathLength: number;
  visitedOrder: VisitStep[];
  nodesExplored: number;
  executionTimeMs: number;
  meetingPoint?: Position;
  error?: string;
}

export type CardinalDirection = 'N' | 'E' | 'S' | 'W';

export type SimulationStatus =
  | 'idle'
  | 'searching'
  | 'moving'
  | 'paused'
  | 'completed'
  | 'unreachable';

export type GridEditMode = 'obstacle' | 'start' | 'goal';

export interface AlgorithmInfo {
  id: AlgorithmId;
  name: string;
  shortName: string;
  tagline: string;
  howItWorks: string;
  warehouseAnalogy: string;
  dataStructure: string;
  shortestPathGuarantee: string;
  guaranteesShortest: boolean;
  timeComplexity: string;
  spaceComplexity: string;
  strengths: string[];
  limitations: string[];
}
