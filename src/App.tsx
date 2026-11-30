import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AlgorithmId,
  CardinalDirection,
  FrontierSide,
  GridEditMode,
  Position,
  SearchResult,
  SimulationStatus,
} from './algorithms/types';
import {
  DEFAULT_COLS,
  DEFAULT_GOAL,
  DEFAULT_ROWS,
  DEFAULT_START,
  countObstacles,
  createEmptyGrid,
  createWarehousePresetGrid,
  generateRandomObstacles,
  isSamePos,
  posKey,
  setObstacleAt,
} from './algorithms/gridUtils';
import { getCardinalDirection } from './algorithms/warehouseZones';
import { compareAllAlgorithms, runSearchAlgorithm } from './algorithms/runner';
import { Header } from './components/Header';
import { StatsBar } from './components/StatsBar';
import { WarehouseGrid } from './components/WarehouseGrid';
import { ControlDeck } from './components/ControlDeck';
import { AlgorithmInfoPanel } from './components/AlgorithmInfoPanel';
import { ComparisonPanel } from './components/ComparisonPanel';
import { ProjectInfoSection } from './components/ProjectInfoSection';

export default function App() {
  // Default to Industrial Dark Navy interface (Light Mode toggle preserved)
  const [isDark, setIsDark] = useState<boolean>(true);

  // Warehouse grid & marker positions
  const [start, setStart] = useState<Position>(DEFAULT_START);
  const [goal, setGoal] = useState<Position>(DEFAULT_GOAL);
  const [grid, setGrid] = useState<boolean[][]>(() =>
    createWarehousePresetGrid(DEFAULT_ROWS, DEFAULT_COLS, DEFAULT_START, DEFAULT_GOAL)
  );
  const [editMode, setEditMode] = useState<GridEditMode>('obstacle');

  // Algorithm & simulation playback state
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<AlgorithmId>('bfs');
  const [status, setStatus] = useState<SimulationStatus>('idle');
  // speedLevel: 1 (Slowest) to 100 (Fastest)
  const [speedLevel, setSpeedLevel] = useState<number>(65);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  // Active simulation result & two-phase playback indices (1. searching, 2. AGV moving)
  const [activeResult, setActiveResult] = useState<SearchResult | null>(null);
  const [visitIndex, setVisitIndex] = useState<number>(0);
  const [robotStepIndex, setRobotStepIndex] = useState<number>(0);

  // Track which active phase was paused so Resume continues seamlessly
  const pausedPhaseRef = useRef<'searching' | 'moving'>('searching');

  // Side-by-side comparison state
  const [comparisonResults, setComparisonResults] = useState<SearchResult[] | null>(
    null
  );
  const [isComparisonStale, setIsComparisonStale] = useState<boolean>(false);

  // Timer ref for clean cancellation
  const timerRef = useRef<number | null>(null);

  // Sync dark class on root <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearSimulationOverlay = useCallback(() => {
    stopTimer();
    setStatus('idle');
    setActiveResult(null);
    setVisitIndex(0);
    setRobotStepIndex(0);
    pausedPhaseRef.current = 'searching';
  }, [stopTimer]);

  // Compute smooth scan cadence + AGV movement cadence from speedLevel (1..100)
  const playbackConfig = useMemo(() => {
    if (speedLevel >= 90) {
      return { scanDelayMs: 12, visitBatch: 10, moveDelayMs: 45 };
    }
    if (speedLevel >= 70) {
      return { scanDelayMs: 15, visitBatch: 4, moveDelayMs: 75 };
    }
    if (speedLevel >= 45) {
      return { scanDelayMs: 22, visitBatch: 2, moveDelayMs: 130 };
    }
    if (speedLevel >= 20) {
      return { scanDelayMs: 42, visitBatch: 1, moveDelayMs: 190 };
    }
    return { scanDelayMs: 70, visitBatch: 1, moveDelayMs: 260 };
  }, [speedLevel]);

  // Phase 1 & Phase 2 real-algorithm animation loop
  useEffect(() => {
    if (!activeResult || (status !== 'searching' && status !== 'moving')) {
      stopTimer();
      return;
    }

    const totalVisits = activeResult.visitedOrder.length;
    const maxPathIdx = Math.max(0, activeResult.path.length - 1);

    if (status === 'searching') {
      if (visitIndex < totalVisits) {
        timerRef.current = window.setTimeout(() => {
          setVisitIndex((prev) =>
            Math.min(totalVisits, prev + playbackConfig.visitBatch)
          );
        }, playbackConfig.scanDelayMs);
      } else if (activeResult.found) {
        if (maxPathIdx === 0) {
          setStatus('completed');
          setFeedbackNotice(null);
        } else {
          // Route discovered: reveal path & begin physical AGV movement from start
          timerRef.current = window.setTimeout(() => {
            setRobotStepIndex(0);
            setStatus('moving');
          }, 120);
        }
      } else {
        setStatus('unreachable');
        setFeedbackNotice(
          'No unobstructed route exists between the AGV start station and the target shelf. Clear blocking racks and retry.'
        );
      }
    } else if (status === 'moving') {
      if (robotStepIndex < maxPathIdx) {
        timerRef.current = window.setTimeout(() => {
          setRobotStepIndex((prev) => Math.min(maxPathIdx, prev + 1));
        }, playbackConfig.moveDelayMs);
      } else {
        setStatus('completed');
        setFeedbackNotice(null);
      }
    }

    return () => {
      stopTimer();
    };
  }, [status, activeResult, visitIndex, robotStepIndex, playbackConfig, stopTimer]);

  // Derived visualization sets from real algorithm output
  const visitedMap = useMemo(() => {
    const map = new Map<string, FrontierSide>();
    if (!activeResult) return map;
    const limit = Math.min(visitIndex, activeResult.visitedOrder.length);
    for (let i = 0; i < limit; i++) {
      const step = activeResult.visitedOrder[i];
      map.set(`${step.row},${step.col}`, step.frontier);
    }
    return map;
  }, [activeResult, visitIndex]);

  const isRouteRevealed =
    activeResult !== null &&
    activeResult.found &&
    (status === 'moving' ||
      status === 'completed' ||
      (status === 'paused' && pausedPhaseRef.current === 'moving'));

  // Map each cell along the calculated path to its travel direction chevron
  const pathDirections = useMemo(() => {
    const map = new Map<string, CardinalDirection>();
    if (!activeResult || !isRouteRevealed) return map;
    const path = activeResult.path;
    for (let i = 0; i < path.length; i++) {
      const curr = path[i];
      const next = path[i + 1];
      if (next) {
        map.set(posKey(curr), getCardinalDirection(curr, next));
      } else if (i > 0) {
        map.set(posKey(curr), getCardinalDirection(path[i - 1], curr));
      } else {
        map.set(posKey(curr), 'E');
      }
    }
    return map;
  }, [activeResult, isRouteRevealed]);

  // Real live AGV position derived directly from activeResult.path
  const robotPos: Position = useMemo(() => {
    if (!activeResult || !isRouteRevealed || activeResult.path.length === 0) {
      return start;
    }
    const idx = Math.min(robotStepIndex, activeResult.path.length - 1);
    return activeResult.path[idx] ?? start;
  }, [activeResult, isRouteRevealed, robotStepIndex, start]);

  // Real live AGV heading aligned to the path step
  const robotHeading: CardinalDirection = useMemo(() => {
    if (!activeResult || !isRouteRevealed || activeResult.path.length < 2) {
      return goal.col >= start.col ? 'E' : 'W';
    }
    const path = activeResult.path;
    const idx = Math.min(robotStepIndex, path.length - 1);
    if (idx > 0) {
      return getCardinalDirection(path[idx - 1], path[idx]);
    }
    return getCardinalDirection(path[0], path[1]);
  }, [activeResult, isRouteRevealed, robotStepIndex, start, goal]);

  const obstacleCount = useMemo(() => countObstacles(grid), [grid]);

  // Execute a chosen algorithm locally and begin visual search + AGV dispatch
  const startSimulationWith = useCallback(
    (algorithm: AlgorithmId) => {
      stopTimer();
      setFeedbackNotice(null);

      try {
        const result = runSearchAlgorithm(algorithm, grid, start, goal);
        if (result.error) {
          setStatus('idle');
          setActiveResult(null);
          setFeedbackNotice(result.error);
          return;
        }

        setActiveResult(result);
        setVisitIndex(0);
        setRobotStepIndex(0);
        pausedPhaseRef.current = 'searching';
        setStatus('searching');
      } catch (err) {
        setStatus('idle');
        setActiveResult(null);
        setFeedbackNotice(
          err instanceof Error
            ? `Simulation error: ${err.message}`
            : 'An unexpected error occurred while running the search algorithm.'
        );
      }
    },
    [grid, start, goal, stopTimer]
  );

  const handleStart = useCallback(() => {
    startSimulationWith(selectedAlgorithm);
  }, [selectedAlgorithm, startSimulationWith]);

  const handlePause = useCallback(() => {
    if (status === 'searching' || status === 'moving') {
      pausedPhaseRef.current = status;
      stopTimer();
      setStatus('paused');
    }
  }, [status, stopTimer]);

  const handleResume = useCallback(() => {
    if (status === 'paused' && activeResult) {
      setStatus(pausedPhaseRef.current);
    }
  }, [status, activeResult]);

  const handleSelectAlgorithm = useCallback(
    (algo: AlgorithmId) => {
      setSelectedAlgorithm(algo);
      clearSimulationOverlay();
      setFeedbackNotice(null);
    },
    [clearSimulationOverlay]
  );

  const handleResetWarehouse = useCallback(() => {
    clearSimulationOverlay();
    setStart(DEFAULT_START);
    setGoal(DEFAULT_GOAL);
    setGrid(
      createWarehousePresetGrid(
        DEFAULT_ROWS,
        DEFAULT_COLS,
        DEFAULT_START,
        DEFAULT_GOAL
      )
    );
    setEditMode('obstacle');
    setFeedbackNotice(null);
    if (comparisonResults) {
      setIsComparisonStale(true);
    }
  }, [clearSimulationOverlay, comparisonResults]);

  const handleGenerateObstacles = useCallback(() => {
    clearSimulationOverlay();
    setGrid(generateRandomObstacles(DEFAULT_ROWS, DEFAULT_COLS, start, goal, 0.28));
    setFeedbackNotice(null);
    if (comparisonResults) {
      setIsComparisonStale(true);
    }
  }, [clearSimulationOverlay, start, goal, comparisonResults]);

  const handleClearObstacles = useCallback(() => {
    clearSimulationOverlay();
    setGrid(createEmptyGrid(DEFAULT_ROWS, DEFAULT_COLS));
    setFeedbackNotice(null);
    if (comparisonResults) {
      setIsComparisonStale(true);
    }
  }, [clearSimulationOverlay, comparisonResults]);

  const handleApplyPreset = useCallback(() => {
    clearSimulationOverlay();
    setGrid(createWarehousePresetGrid(DEFAULT_ROWS, DEFAULT_COLS, start, goal));
    setFeedbackNotice(null);
    if (comparisonResults) {
      setIsComparisonStale(true);
    }
  }, [clearSimulationOverlay, start, goal, comparisonResults]);

  const handleCellInteract = useCallback(
    (pos: Position, paintObstacleValue?: boolean) => {
      if (editMode === 'obstacle') {
        if (isSamePos(pos, start) || isSamePos(pos, goal)) {
          setFeedbackNotice(
            'Start Station and Target Shelf cells are protected and cannot be overwritten by storage racks.'
          );
          return;
        }
        clearSimulationOverlay();
        setFeedbackNotice(null);
        setGrid((prev) =>
          setObstacleAt(prev, pos, start, goal, paintObstacleValue)
        );
        if (comparisonResults) {
          setIsComparisonStale(true);
        }
        return;
      }

      if (editMode === 'start') {
        if (isSamePos(pos, goal)) {
          setFeedbackNotice(
            'AGV start station cannot be placed on top of the target shelf.'
          );
          return;
        }
        if (grid[pos.row][pos.col]) {
          setFeedbackNotice(
            'Clear the storage rack on this cell first before relocating the AGV start station.'
          );
          return;
        }
        clearSimulationOverlay();
        setFeedbackNotice(null);
        setStart(pos);
        if (comparisonResults) {
          setIsComparisonStale(true);
        }
        return;
      }

      if (editMode === 'goal') {
        if (isSamePos(pos, start)) {
          setFeedbackNotice(
            'Target shelf cannot be placed on top of the AGV start station.'
          );
          return;
        }
        if (grid[pos.row][pos.col]) {
          setFeedbackNotice(
            'Clear the storage rack on this cell first before relocating the target shelf.'
          );
          return;
        }
        clearSimulationOverlay();
        setFeedbackNotice(null);
        setGoal(pos);
        if (comparisonResults) {
          setIsComparisonStale(true);
        }
      }
    },
    [editMode, start, goal, grid, clearSimulationOverlay, comparisonResults]
  );

  const handleRunComparison = useCallback(() => {
    try {
      const results = compareAllAlgorithms(grid, start, goal);
      setComparisonResults(results);
      setIsComparisonStale(false);
      setFeedbackNotice(null);
    } catch (err) {
      setFeedbackNotice(
        err instanceof Error
          ? `Comparison error: ${err.message}`
          : 'Failed to run algorithm comparison.'
      );
    }
  }, [grid, start, goal]);

  const handleCompareFromDeck = useCallback(() => {
    handleRunComparison();
    const el = document.getElementById('comparison');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [handleRunComparison]);

  const handleVisualizeFromComparison = useCallback(
    (algo: AlgorithmId) => {
      setSelectedAlgorithm(algo);
      startSimulationWith(algo);
      const el = document.getElementById('simulator');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [startSimulationWith]
  );

  // Live metrics derived strictly from active real algorithm execution
  const liveNodesExplored = activeResult
    ? Math.min(visitIndex, activeResult.nodesExplored)
    : 0;
  const displayedPathLength =
    activeResult && isRouteRevealed ? activeResult.pathLength : null;
  const displayedExecutionTime = activeResult ? activeResult.executionTimeMs : null;
  const displayedPathFound =
    isRouteRevealed ? true : status === 'unreachable' ? false : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-[#09101D] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-3.5 sm:py-4 space-y-6">
        {/* Main Workspace Stage */}
        <section id="simulator" className="scroll-mt-20 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5">
            <div>
              <p className="text-xs font-medium text-orange-600 dark:text-orange-400">
                Artificial Intelligence · Autonomous Warehouse Navigation System
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                Warehouse Robot Path Planning
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Breadth-First Search · Depth-First Search · Bidirectional Search
            </p>
          </div>

          {/* Live AGV Telemetry & Search Metrics */}
          <StatsBar
            status={status}
            selectedAlgorithm={selectedAlgorithm}
            robotPos={robotPos}
            goalPos={goal}
            cols={DEFAULT_COLS}
            nodesExplored={liveNodesExplored}
            pathLength={displayedPathLength}
            stepsCompleted={robotStepIndex}
            executionTimeMs={displayedExecutionTime}
            pathFound={displayedPathFound}
          />

          {/* Interactive 2D Industrial Warehouse Floor + Industrial Control Dashboard */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8 2xl:col-span-9">
              <WarehouseGrid
                grid={grid}
                start={start}
                goal={goal}
                robotPos={robotPos}
                robotHeading={robotHeading}
                moveDurationMs={playbackConfig.moveDelayMs}
                visitedMap={visitedMap}
                pathDirections={pathDirections}
                editMode={editMode}
                onChangeEditMode={setEditMode}
                onCellInteract={handleCellInteract}
                obstacleCount={obstacleCount}
                status={status}
                feedbackNotice={feedbackNotice}
              />
            </div>

            <div className="xl:col-span-4 2xl:col-span-3">
              <ControlDeck
                selectedAlgorithm={selectedAlgorithm}
                onSelectAlgorithm={handleSelectAlgorithm}
                status={status}
                speedLevel={speedLevel}
                onChangeSpeedLevel={setSpeedLevel}
                onStart={handleStart}
                onPause={handlePause}
                onResume={handleResume}
                onResetWarehouse={handleResetWarehouse}
                onGenerateObstacles={handleGenerateObstacles}
                onClearObstacles={handleClearObstacles}
                onApplyPreset={handleApplyPreset}
                onCompareAll={handleCompareFromDeck}
              />
            </div>
          </div>
        </section>

        {/* Side-by-Side Comparison Section */}
        <ComparisonPanel
          results={comparisonResults}
          isStale={isComparisonStale}
          onRunComparison={handleRunComparison}
          onVisualizeAlgorithm={handleVisualizeFromComparison}
        />

        {/* Selected Algorithm Guide */}
        <AlgorithmInfoPanel selectedAlgorithm={selectedAlgorithm} />

        {/* Project Information */}
        <ProjectInfoSection />
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800/90 mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Warehouse Robot Path Planning · Artificial Intelligence</span>
          <span>Local browser execution · Static SPA ready</span>
        </div>
      </footer>
    </div>
  );
}
