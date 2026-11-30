import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Home,
  Package,
} from 'lucide-react';
import type {
  CardinalDirection,
  FrontierSide,
  GridEditMode,
  Position,
  SimulationStatus,
} from '../algorithms/types';
import { isSamePos, posKey } from '../algorithms/gridUtils';
import {
  formatGridCoord,
  getRackSectionCode,
  getWarehouseZones,
  isLoadingZoneCell,
  isRestrictedBayCell,
  isUnloadingZoneCell,
} from '../algorithms/warehouseZones';
import { AgvRobot } from './AgvRobot';

interface GridCellProps {
  row: number;
  col: number;
  cellType:
    | 'start'
    | 'goal'
    | 'obstacle'
    | 'restricted'
    | 'path'
    | 'visited-forward'
    | 'visited-backward'
    | 'empty';
  isLoadingBay: boolean;
  isUnloadingBay: boolean;
  rackLabel: string | null;
  pathDir: CardinalDirection | undefined;
  isGoalReached: boolean;
  onMouseDown: (row: number, col: number) => void;
  onMouseEnter: (row: number, col: number) => void;
  onKeyActivate: (row: number, col: number) => void;
}

function DirectionChevron({ dir }: { dir: CardinalDirection }) {
  const cls = 'w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-950/80 shrink-0';
  switch (dir) {
    case 'N':
      return <ArrowUp className={cls} strokeWidth={2.6} aria-hidden="true" />;
    case 'S':
      return <ArrowDown className={cls} strokeWidth={2.6} aria-hidden="true" />;
    case 'W':
      return <ArrowLeft className={cls} strokeWidth={2.6} aria-hidden="true" />;
    default:
      return <ArrowRight className={cls} strokeWidth={2.6} aria-hidden="true" />;
  }
}

const GridCell = memo(function GridCell({
  row,
  col,
  cellType,
  isLoadingBay,
  isUnloadingBay,
  rackLabel,
  pathDir,
  isGoalReached,
  onMouseDown,
  onMouseEnter,
  onKeyActivate,
}: GridCellProps) {
  let cellStateLabel = 'Warehouse aisle';
  let cellBgClass =
    'bg-slate-50 hover:bg-slate-200/80 dark:bg-[#111B2E] dark:hover:bg-[#1A2944]';

  if (cellType === 'empty') {
    if (isLoadingBay) {
      cellStateLabel = 'Loading Area aisle';
      cellBgClass =
        'bg-orange-50/95 hover:bg-orange-100 dark:bg-[#1E1A18] dark:hover:bg-[#2B221D] ring-1 ring-inset ring-orange-500/35 dark:ring-orange-500/40';
    } else if (isUnloadingBay) {
      cellStateLabel = 'Unloading Area aisle';
      cellBgClass =
        'bg-sky-50/95 hover:bg-sky-100 dark:bg-[#102133] dark:hover:bg-[#16304A] ring-1 ring-inset ring-sky-500/35 dark:ring-sky-500/40';
    }
  } else if (cellType === 'start') {
    cellStateLabel = 'AGV Starting Station';
    cellBgClass =
      'bg-emerald-600/95 dark:bg-emerald-600/90 text-white ring-1 ring-inset ring-emerald-300/70';
  } else if (cellType === 'goal') {
    cellStateLabel = 'Target Storage Shelf';
    cellBgClass = isGoalReached
      ? 'bg-emerald-600 text-white ring-2 ring-inset ring-yellow-300'
      : 'bg-red-600/95 dark:bg-red-600/90 text-white ring-1 ring-inset ring-red-300/60';
  } else if (cellType === 'restricted') {
    cellStateLabel = 'Restricted Safety Zone (Obstacle)';
    cellBgClass =
      'industrial-hazard border border-orange-500/75 hover:brightness-110';
  } else if (cellType === 'obstacle') {
    cellStateLabel = rackLabel
      ? `Storage Rack ${rackLabel}`
      : 'Storage Rack (Obstacle)';
    cellBgClass =
      'storage-rack-cell bg-slate-600 hover:bg-slate-500 dark:bg-[#3A4C68] dark:hover:bg-[#495F82] border border-slate-500/70 dark:border-slate-400/40';
  } else if (cellType === 'path') {
    cellStateLabel = 'Calculated Navigation Route';
    cellBgClass =
      'bg-amber-400 dark:bg-yellow-400 text-slate-950 animate-cell-path';
  } else if (cellType === 'visited-backward') {
    cellStateLabel = 'Scanned Location (Target Frontier)';
    cellBgClass =
      'bg-cyan-500/65 dark:bg-cyan-400/50 ring-1 ring-inset ring-cyan-300/30 animate-cell-visit';
  } else if (cellType === 'visited-forward') {
    cellStateLabel = 'Scanned Location';
    cellBgClass =
      'bg-blue-500/65 dark:bg-blue-500/50 ring-1 ring-inset ring-blue-300/30 animate-cell-visit';
  }

  const normalizedType =
    cellType === 'visited-forward' || cellType === 'visited-backward'
      ? 'visited'
      : cellType === 'restricted'
      ? 'obstacle'
      : cellType;

  const shouldTransitionColor =
    cellType === 'empty' ||
    cellType === 'obstacle' ||
    cellType === 'restricted';

  return (
    <button
      type="button"
      data-testid={`cell-${row}-${col}`}
      data-cell-type={normalizedType}
      aria-label={`Row ${row + 1}, Column ${col + 1}: ${cellStateLabel}`}
      onMouseDown={(e) => {
        e.preventDefault();
        onMouseDown(row, col);
      }}
      onMouseEnter={() => onMouseEnter(row, col)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onKeyActivate(row, col);
        }
      }}
      className={`relative aspect-square w-full flex items-center justify-center rounded-[2px] sm:rounded-[3px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:z-10 ${
        shouldTransitionColor ? 'transition-colors duration-100' : ''
      } ${cellBgClass}`}
    >
      {/* Home Charging Dock Marker */}
      {cellType === 'start' && (
        <Home
          className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 opacity-80"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      )}

      {/* Target Shelf Bay Marker */}
      {cellType === 'goal' && (
        <Package
          className="w-3 h-3 sm:w-4 sm:h-4"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      )}

      {/* Top-down Pallet Rack Shelving Detail */}
      {cellType === 'obstacle' && (
        <div
          aria-hidden="true"
          className="w-full h-full flex flex-col items-center justify-center px-[3px] gap-[2px]"
        >
          {rackLabel ? (
            <span className="hidden sm:block font-mono text-[8px] leading-none font-bold tracking-tight text-orange-300">
              {rackLabel}
            </span>
          ) : (
            <>
              <span className="w-full h-[2px] rounded-xs bg-slate-200/45 dark:bg-slate-200/35" />
              <span className="w-4/5 h-[2px] rounded-xs bg-orange-400/75 dark:bg-orange-400/70" />
            </>
          )}
        </div>
      )}

      {/* Directional Arrow along Calculated Navigation Route */}
      {cellType === 'path' && pathDir && <DirectionChevron dir={pathDir} />}

      {/* Subtle Scan Crosshair on Visited Cells */}
      {(cellType === 'visited-forward' || cellType === 'visited-backward') && (
        <span
          aria-hidden="true"
          className="w-1 h-1 rounded-full bg-white/55 dark:bg-sky-100/50"
        />
      )}
    </button>
  );
});

interface WarehouseGridProps {
  grid: boolean[][];
  start: Position;
  goal: Position;
  robotPos: Position;
  robotHeading: CardinalDirection;
  moveDurationMs: number;
  visitedMap: ReadonlyMap<string, FrontierSide>;
  pathDirections: ReadonlyMap<string, CardinalDirection>;
  editMode: GridEditMode;
  onChangeEditMode: (mode: GridEditMode) => void;
  onCellInteract: (pos: Position, paintObstacleValue?: boolean) => void;
  obstacleCount: number;
  status: SimulationStatus;
  feedbackNotice: string | null;
}

export function WarehouseGrid({
  grid,
  start,
  goal,
  robotPos,
  robotHeading,
  moveDurationMs,
  visitedMap,
  pathDirections,
  editMode,
  onChangeEditMode,
  onCellInteract,
  obstacleCount,
  status,
  feedbackNotice,
}: WarehouseGridProps) {
  const isDrawingRef = useRef(false);
  const paintValueRef = useRef<boolean | undefined>(undefined);
  const gridRef = useRef(grid);
  const startRef = useRef(start);
  const goalRef = useRef(goal);
  const editModeRef = useRef(editMode);
  const onCellInteractRef = useRef(onCellInteract);

  gridRef.current = grid;
  startRef.current = start;
  goalRef.current = goal;
  editModeRef.current = editMode;
  onCellInteractRef.current = onCellInteract;

  useEffect(() => {
    const handlePointerUp = () => {
      isDrawingRef.current = false;
      paintValueRef.current = undefined;
    };
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchend', handlePointerUp);
    return () => {
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, []);

  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const zones = useMemo(() => getWarehouseZones(cols), [cols]);

  const handleMouseDown = useCallback((row: number, col: number) => {
    const pos = { row, col };
    if (editModeRef.current === 'obstacle') {
      if (isSamePos(pos, startRef.current) || isSamePos(pos, goalRef.current)) {
        onCellInteractRef.current(pos);
        return;
      }
      const nextVal = !gridRef.current[row][col];
      isDrawingRef.current = true;
      paintValueRef.current = nextVal;
      onCellInteractRef.current(pos, nextVal);
    } else {
      onCellInteractRef.current(pos);
    }
  }, []);

  const handleMouseEnter = useCallback((row: number, col: number) => {
    if (!isDrawingRef.current || editModeRef.current !== 'obstacle') return;
    const pos = { row, col };
    if (isSamePos(pos, startRef.current) || isSamePos(pos, goalRef.current)) return;
    onCellInteractRef.current(pos, paintValueRef.current);
  }, []);

  const handleKeyActivate = useCallback((row: number, col: number) => {
    onCellInteractRef.current({ row, col });
  }, []);

  const editModes: { id: GridEditMode; label: string }[] = [
    { id: 'obstacle', label: 'Edit Racks' },
    { id: 'start', label: 'Move Dock' },
    { id: 'goal', label: 'Move Shelf' },
  ];

  const isGoalReached = status === 'completed';

  return (
    <section
      aria-label="Interactive warehouse floor visualization"
      className="bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-2.5"
    >
      {/* Floor Header & Edit Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Automated Warehouse Floor Map
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">{cols} × {rows} grid</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{obstacleCount} rack cells</span>
            <span aria-hidden="true"> · </span>
            <span>Click or drag aisles to place or remove storage racks</span>
          </p>
        </div>

        {/* Interactive Edit Mode Segmented Control */}
        <div
          role="group"
          aria-label="Grid editing mode"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#09101D] border border-slate-200 dark:border-slate-800 self-start sm:self-auto"
        >
          {editModes.map((mode) => {
            const active = editMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeEditMode(mode.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  active
                    ? 'bg-white dark:bg-[#192742] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Operational Feedback */}
      {feedbackNotice && (
        <div
          role="status"
          aria-live="polite"
          data-testid="grid-feedback"
          className="px-3.5 py-2 text-xs font-medium rounded-lg border border-orange-400/60 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-950/35 text-orange-950 dark:text-orange-200"
        >
          {feedbackNotice}
        </div>
      )}

      {/* Warehouse Floor Enclosure with Zone A / B / C Structural Header */}
      <div className="rounded-lg border border-slate-300 dark:border-slate-700/90 overflow-hidden bg-slate-100 dark:bg-[#0B1322]">
        {/* Column-Aligned Warehouse Zones Strip (Zone A, Zone B, Zone C) */}
        <div
          data-testid="warehouse-zones-header"
          aria-label="Warehouse zones"
          className="grid border-b border-slate-300 dark:border-slate-700/90 bg-slate-200/80 dark:bg-[#111C31] divide-x divide-slate-300 dark:divide-slate-700/80"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          }}
        >
          {zones.map((zone) => {
            const span = zone.endCol - zone.startCol + 1;
            return (
              <div
                key={zone.id}
                style={{ gridColumn: `span ${span} / span ${span}` }}
                className="px-2 py-1 flex items-center justify-between gap-1 overflow-hidden"
              >
                <span className="text-[11px] font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {zone.name}
                </span>
                <span className="hidden sm:inline text-[10px] text-slate-600 dark:text-slate-400 truncate">
                  {zone.subtitle}
                </span>
              </div>
            );
          })}
        </div>

        {/* Industrial Concrete Floor Surface + Grid + AGV Overlay */}
        <div
          data-testid="warehouse-grid"
          data-status={status}
          className="relative p-1.5 sm:p-2 select-none warehouse-floor"
        >
          {/* Loading & Unloading Subtle Safety Bay Callout Labels */}
          <div
            aria-hidden="true"
            className="pointer-events-none flex items-center justify-between px-1 pb-1 text-[10px] font-mono tracking-wider text-slate-600 dark:text-slate-400"
          >
            <span className="text-orange-700 dark:text-orange-400 font-semibold">
              LOADING AREA · BAY W
            </span>
            <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
              MAIN TRANSIT AISLES · 4-WAY NAVIGATION
            </span>
            <span className="text-sky-700 dark:text-sky-400 font-semibold">
              UNLOADING AREA · BAY E
            </span>
          </div>

          {/* Relative Coordinate Stage (Grid + AGV Robot share exact 0..100% bounds) */}
          <div className="relative w-full">
            <div
              className="grid gap-[1px] sm:gap-[2px]"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              }}
            >
              {grid.map((rowData, r) =>
                rowData.map((isObstacle, c) => {
                  const pos: Position = { row: r, col: c };
                  const key = posKey(pos);
                  const isStartCell = isSamePos(pos, start);
                  const isGoalCell = isSamePos(pos, goal);
                  const pathDir = pathDirections.get(key);
                  const isPathCell = !isStartCell && !isGoalCell && pathDir !== undefined;
                  const visitedSide = visitedMap.get(key);
                  const isRestricted = isObstacle && isRestrictedBayCell(r, c);
                  const isLoadingBay = isLoadingZoneCell(r, c, rows);
                  const isUnloadingBay = isUnloadingZoneCell(r, c, rows, cols);

                  // Label top-end cap of vertical storage rack blocks for realistic rack IDs
                  const isRackHeader =
                    isObstacle &&
                    !isRestricted &&
                    (r === 0 || !grid[r - 1][c]);
                  const rackLabel = isRackHeader
                    ? getRackSectionCode(r, c, cols)
                    : null;

                  let cellType: GridCellProps['cellType'] = 'empty';
                  if (isStartCell) {
                    cellType = 'start';
                  } else if (isGoalCell) {
                    cellType = 'goal';
                  } else if (isRestricted) {
                    cellType = 'restricted';
                  } else if (isObstacle) {
                    cellType = 'obstacle';
                  } else if (isPathCell) {
                    cellType = 'path';
                  } else if (visitedSide === 'backward') {
                    cellType = 'visited-backward';
                  } else if (visitedSide === 'forward') {
                    cellType = 'visited-forward';
                  }

                  return (
                    <GridCell
                      key={key}
                      row={r}
                      col={c}
                      cellType={cellType}
                      isLoadingBay={isLoadingBay}
                      isUnloadingBay={isUnloadingBay}
                      rackLabel={rackLabel}
                      pathDir={pathDir}
                      isGoalReached={isGoalReached}
                      onMouseDown={handleMouseDown}
                      onMouseEnter={handleMouseEnter}
                      onKeyActivate={handleKeyActivate}
                    />
                  );
                })
              )}
            </div>

            {/* Realistic Top-Down Autonomous Mobile Robot (AGV) */}
            <AgvRobot
              position={robotPos}
              rows={rows}
              cols={cols}
              heading={robotHeading}
              status={status}
              moveDurationMs={moveDurationMs}
            />
          </div>
        </div>
      </div>

      {/* Industrial Floor Legend */}
      <div
        aria-label="Warehouse floor legend"
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-0.5 text-xs text-slate-600 dark:text-slate-300"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[3px] bg-emerald-600 inline-block shrink-0" />
            <span>Start Station</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[3px] bg-red-600 inline-block shrink-0" />
            <span>Target Shelf</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[3px] bg-slate-600 dark:bg-[#3A4C68] border border-slate-500/70 dark:border-slate-400/50 inline-block shrink-0" />
            <span>Storage Rack</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[3px] industrial-hazard border border-orange-500/60 inline-block shrink-0" />
            <span>Restricted Bay</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[3px] bg-blue-500/75 inline-block shrink-0" />
            <span>Explored Aisle</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[3px] bg-amber-400 inline-block shrink-0" />
            <span>AGV Route</span>
          </div>
        </div>

        <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Dock {formatGridCoord(start)} → Shelf {formatGridCoord(goal)}
        </div>
      </div>
    </section>
  );
}
