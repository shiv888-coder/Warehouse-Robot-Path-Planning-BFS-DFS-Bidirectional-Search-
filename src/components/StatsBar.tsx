import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Navigation,
  PauseCircle,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import type { AlgorithmId, Position, SimulationStatus } from '../algorithms/types';
import { ALGORITHM_METADATA } from '../algorithms/metadata';
import { formatGridCoord, getZoneForCol } from '../algorithms/warehouseZones';

interface StatsBarProps {
  status: SimulationStatus;
  selectedAlgorithm: AlgorithmId;
  robotPos: Position;
  goalPos: Position;
  cols: number;
  nodesExplored: number;
  pathLength: number | null;
  stepsCompleted: number;
  executionTimeMs: number | null;
  pathFound: boolean | null;
}

const STATUS_DISPLAY: Record<
  SimulationStatus,
  { label: string; colorClass: string }
> = {
  idle: {
    label: 'Idle',
    colorClass: 'text-slate-700 dark:text-slate-300',
  },
  searching: {
    label: 'Searching',
    colorClass: 'text-sky-700 dark:text-sky-400',
  },
  moving: {
    label: 'Moving',
    colorClass: 'text-orange-600 dark:text-orange-400',
  },
  paused: {
    label: 'Paused',
    colorClass: 'text-amber-600 dark:text-amber-400',
  },
  completed: {
    label: 'Completed',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
  },
  unreachable: {
    label: 'No Path Found',
    colorClass: 'text-red-700 dark:text-red-400',
  },
};

export function StatsBar({
  status,
  selectedAlgorithm,
  robotPos,
  goalPos,
  cols,
  nodesExplored,
  pathLength,
  stepsCompleted,
  executionTimeMs,
  pathFound,
}: StatsBarProps) {
  const statusMeta = STATUS_DISPLAY[status];
  const algoMeta = ALGORITHM_METADATA[selectedAlgorithm];
  const robotZone = getZoneForCol(robotPos.col, cols);
  const goalZone = getZoneForCol(goalPos.col, cols);

  const renderStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />;
      case 'unreachable':
        return <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />;
      case 'paused':
        return <PauseCircle className="w-4 h-4 shrink-0" aria-hidden="true" />;
      case 'searching':
        return <Radar className="w-4 h-4 shrink-0" aria-hidden="true" />;
      case 'moving':
        return <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />;
      default:
        return <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />;
    }
  };

  const pathFoundSuffix =
    pathFound === true ? ' · Path Found' : pathFound === false ? ' · Blocked' : '';

  const pathDistanceDisplay =
    pathLength !== null
      ? status === 'moving'
        ? `${stepsCompleted} / ${pathLength} steps`
        : `${pathLength} steps`
      : '—';

  return (
    <section
      aria-label="Live AGV navigation metrics"
      data-testid="stats-bar"
      className="bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-slate-800 rounded-xl"
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        {/* Robot Status */}
        <div className="px-4 py-2.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Robot Status
          </div>
          <div
            data-testid="stat-status"
            className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${statusMeta.colorClass}`}
          >
            {renderStatusIcon()}
            <span className="truncate">{statusMeta.label}</span>
          </div>
          <div
            data-testid="stat-path-found"
            className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate"
          >
            <span data-testid="stat-algorithm" className="font-mono font-medium text-slate-700 dark:text-slate-300">
              {algoMeta.shortName}
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {pathFound === null
                ? 'Route pending'
                : pathFound
                ? 'Route verified'
                : 'No valid route'}
            </span>
          </div>
        </div>

        {/* Current Robot Coordinates */}
        <div className="px-4 py-2.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Robot Position
          </div>
          <div
            data-testid="stat-robot-coord"
            className="mt-1 font-mono tabular-nums text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50"
          >
            {formatGridCoord(robotPos)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {robotZone.name} · {robotZone.subtitle.split(' ')[0]}
          </div>
        </div>

        {/* Destination Shelf Coordinates */}
        <div className="px-4 py-2.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Target Shelf
          </div>
          <div
            data-testid="stat-goal-coord"
            className="mt-1 font-mono tabular-nums text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50"
          >
            {formatGridCoord(goalPos)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {goalZone.name} · Pick Bay
          </div>
        </div>

        {/* Explored Nodes */}
        <div className="px-4 py-2.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Explored Nodes
          </div>
          <div
            data-testid="stat-nodes-explored"
            className="mt-1 font-mono tabular-nums text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50"
          >
            {nodesExplored}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            Grid cells scanned
          </div>
        </div>

        {/* Path Distance */}
        <div className="px-4 py-2.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Path Distance
          </div>
          <div
            data-testid="stat-path-length"
            className="mt-1 font-mono tabular-nums text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap"
          >
            {pathDistanceDisplay}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {pathFoundSuffix ? pathFoundSuffix.slice(3) : 'Unweighted steps'}
          </div>
        </div>

        {/* Execution Time */}
        <div className="px-4 py-2.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Compute Time</span>
          </div>
          <div
            data-testid="stat-exec-time"
            className="mt-1 font-mono tabular-nums text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50"
          >
            {executionTimeMs !== null ? `${executionTimeMs.toFixed(3)} ms` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            Local search solver
          </div>
        </div>
      </div>
    </section>
  );
}
