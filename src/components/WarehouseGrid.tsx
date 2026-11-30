import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Layers,
  MapPin,
  Package,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type {
  CardinalDirection,
  FrontierSide,
  GridEditMode,
  Position,
  SimulationStatus,
} from '../algorithms/types';
import { isSamePos } from '../algorithms/gridUtils';
import {
  getRackSectionCode,
  getWarehouseZones,
  isLoadingZoneCell,
  isRestrictedBayCell,
  isUnloadingZoneCell,
} from '../algorithms/warehouseZones';
import { AgvRobot } from './AgvRobot';

interface WarehouseGridProps {
  grid: boolean[][];
  start: Position;
  goal: Position;
  robotPos: Position;
  robotHeading: CardinalDirection;
  moveDurationMs: number;
  visitedMap: Map<string, FrontierSide>;
  pathDirections: Map<string, CardinalDirection>;
  editMode: GridEditMode;
  onChangeEditMode: (mode: GridEditMode) => void;
  onCellInteract: (pos: Position, paintObstacleValue?: boolean) => void;
  obstacleCount: number;
  status: SimulationStatus;
  feedbackNotice: string | null;
}

const EDIT_MODES: {
  id: GridEditMode;
  label: string;
  hint: string;
  icon: typeof Layers;
}[] = [
  {
    id: 'obstacle',
    label: 'Edit Racks',
    hint: 'Click or drag on the floor to add or remove storage racks',
    icon: Layers,
  },
  {
    id: 'start',
    label: 'Move Dock',
    hint: 'Click any open aisle cell to relocate the AGV start station',
    icon: MapPin,
  },
  {
    id: 'goal',
    label: 'Move Shelf',
    hint: 'Click any open aisle cell to relocate the target pick shelf',
    icon: Target,
  },
];

function DirectionArrow({ dir }: { dir: CardinalDirection }) {
  const cls = 'w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-950/85 shrink-0';
  switch (dir) {
    case 'N':
      return <ArrowUp className={cls} strokeWidth={2.6} aria-hidden="true" />;
    case 'S':
      return <ArrowDown className={cls} strokeWidth={2.6} aria-hidden="true" />;
    case 'W':
      return <ArrowLeft className={cls} strokeWidth={2.6} aria-hidden="true" />;
    case 'E':
      return <ArrowRight className={cls} strokeWidth={2.6} aria-hidden="true" />;
  }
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
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  const zones = useMemo(() => getWarehouseZones(cols), [cols]);
  const zoneBoundaries = useMemo(
    () => new Set(zones.slice(0, -1).map((z) => z.endCol)),
    [zones]
  );

  // Track pointer drag state for smooth click-and-drag obstacle painting
  const [isDragging, setIsDragging] = useState(false);
  const paintValueRef = useRef<boolean>(true);

  useEffect(() => {
    if (!isDragging) return;
    const stopDrag = () => setIsDragging(false);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  }, [isDragging]);

  const activeEditHint =
    EDIT_MODES.find((m) => m.id === editMode)?.hint ?? EDIT_MODES[0].hint;

  const handlePointerDownCell = (row: number, col: number) => {
    const pos = { row, col };
    if (editMode === 'obstacle') {
      const nextVal = !grid[row][col];
      paintValueRef.current = nextVal;
      setIsDragging(true);
      onCellInteract(pos, nextVal);
    } else {
      onCellInteract(pos);
    }
  };

  const handlePointerEnterCell = (row: number, col: number) => {
    if (!isDragging || editMode !== 'obstacle') return;
    onCellInteract({ row, col }, paintValueRef.current);
  };

  return (
    <section
      aria-label="Interactive 2D industrial warehouse floor"
      data-testid="warehouse-grid-panel"
      className="bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm"
    >
      {/* Top Floor Header & Interactive Edit Mode Bar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Warehouse Floor Layout
            </h2>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {cols} × {rows} · {obstacleCount} Racks
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {activeEditHint}
          </p>
        </div>

        {/* Edit Mode Selector */}
        <div
          role="group"
          aria-label="Warehouse floor edit mode"
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#09101D] border border-slate-200 dark:border-slate-800"
        >
          {EDIT_MODES.map((mode) => {
            const Icon = mode.icon;
            const active = editMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                data-testid={`edit-mode-${mode.id}`}
                aria-pressed={active}
                onClick={() => onChangeEditMode(mode.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  active
                    ? 'bg-white dark:bg-[#192842] text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Feedback Notice (e.g., unreachable goal or protected cell) */}
      {feedbackNotice && (
        <div
          role="status"
          data-testid="grid-feedback-notice"
          className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/70 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>{feedbackNotice}</span>
        </div>
      )}

      {/* Main Warehouse Floor Canvas */}
      <div className="p-3 sm:p-4 bg-slate-100/70 dark:bg-[#0A1221]">
        {/* Zone A / B / C Column-Aligned Header Strip */}
        <div
          className="grid gap-1 mb-2"
          style={{
            gridTemplateColumns: zones
              .map((z) => `minmax(0, ${z.endCol - z.startCol + 1}fr)`)
              .join(' '),
          }}
        >
          {zones.map((zone) => (
            <div
              key={zone.id}
              data-testid={`warehouse-zone-${zone.id}`}
              className="px-2.5 py-1.5 rounded-md bg-white/90 dark:bg-[#101C33] border border-slate-200 dark:border-slate-800 flex items-baseline justify-between gap-2 overflow-hidden"
            >
              <span className="font-mono text-[11px] font-semibold text-orange-600 dark:text-orange-400 shrink-0">
                {zone.name}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                {zone.subtitle}
              </span>
            </div>
          ))}
        </div>

        {/* 25x15 Top-Down Warehouse Concrete Floor Grid */}
        <div className="relative rounded-lg border-2 border-slate-300 dark:border-slate-700/90 overflow-hidden warehouse-floor select-none touch-none">
          {/* Floor Bay Stencil Callouts (Loading West / Unloading East) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 left-2 z-10 font-mono text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase text-emerald-700/80 dark:text-emerald-400/70"
          >
            Loading Area · Bay W
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 right-2 z-10 font-mono text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase text-rose-700/80 dark:text-rose-400/70"
          >
            Unloading Area · Bay E
          </div>

          <div
            data-testid="warehouse-grid"
            className="relative grid w-full aspect-[25/15]"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            }}
          >
            {grid.map((rowArr, r) =>
              rowArr.map((isObstacle, c) => {
                const key = `${r},${c}`;
                const cellPos = { row: r, col: c };
                const isStart = isSamePos(cellPos, start);
                const isGoal = isSamePos(cellPos, goal);
                const visitedSide = visitedMap.get(key);
                const pathDir = pathDirections.get(key);
                const isOnPath = pathDir !== undefined;
                const isRestricted = isObstacle && isRestrictedBayCell(r, c);
                const isLoadingBay = isLoadingZoneCell(r, c, rows);
                const isUnloadingBay = isUnloadingZoneCell(r, c, rows, cols);
                const isZoneDivider = zoneBoundaries.has(c);

                // Show rack section ID label on the top cap of each contiguous vertical rack run
                const showRackCode =
                  isObstacle &&
                  !isRestricted &&
                  (r === 0 || !grid[r - 1][c] || isRestrictedBayCell(r - 1, c));
                const rackCode = showRackCode
                  ? getRackSectionCode(r, c, cols)
                  : null;

                let cellStateClass =
                  'bg-transparent hover:bg-slate-400/20 dark:hover:bg-slate-500/20';

                if (isRestricted) {
                  cellStateClass =
                    'industrial-hazard border-orange-500/50 dark:border-orange-500/45';
                } else if (isObstacle) {
                  cellStateClass =
                    'bg-slate-600 dark:bg-slate-700 storage-rack-cell';
                } else if (isStart) {
                  cellStateClass =
                    'bg-emerald-500/25 dark:bg-emerald-500/25 ring-1 ring-inset ring-emerald-500/80';
                } else if (isGoal) {
                  cellStateClass =
                    'bg-rose-500/25 dark:bg-rose-500/25 ring-1 ring-inset ring-rose-500/85';
                } else if (isOnPath) {
                  cellStateClass =
                    'bg-amber-400/85 dark:bg-amber-400/80 animate-cell-path';
                } else if (visitedSide === 'backward') {
                  cellStateClass =
                    'bg-violet-500/40 dark:bg-violet-500/45 animate-cell-visit';
                } else if (visitedSide === 'forward') {
                  cellStateClass =
                    'bg-sky-500/35 dark:bg-sky-400/35 animate-cell-visit';
                } else if (isLoadingBay) {
                  cellStateClass =
                    'bg-emerald-500/10 dark:bg-emerald-500/10 hover:bg-emerald-500/20';
                } else if (isUnloadingBay) {
                  cellStateClass =
                    'bg-rose-500/10 dark:bg-rose-500/10 hover:bg-rose-500/20';
                }

                const cellLabel = isStart
                  ? `Start dock row ${r + 1} column ${c + 1}`
                  : isGoal
                  ? `Target shelf row ${r + 1} column ${c + 1}`
                  : isRestricted
                  ? `Restricted safety bay row ${r + 1} column ${c + 1}`
                  : isObstacle
                  ? `Storage rack row ${r + 1} column ${c + 1}`
                  : `Aisle cell row ${r + 1} column ${c + 1}`;

                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`cell-${r}-${c}`}
                    data-state={
                      isStart
                        ? 'start'
                        : isGoal
                        ? 'goal'
                        : isRestricted
                        ? 'restricted'
                        : isObstacle
                        ? 'obstacle'
                        : isOnPath
                        ? 'path'
                        : visitedSide
                        ? `visited-${visitedSide}`
                        : 'empty'
                    }
                    aria-label={cellLabel}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handlePointerDownCell(r, c);
                    }}
                    onPointerEnter={() => handlePointerEnterCell(r, c)}
                    className={`relative flex items-center justify-center border-[0.5px] border-slate-400/25 dark:border-slate-700/35 cursor-pointer transition-colors duration-75 focus-visible:outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-orange-500 ${
                      isZoneDivider
                        ? 'border-r-2 border-r-slate-400/60 dark:border-r-slate-600/70 border-dashed'
                        : ''
                    } ${cellStateClass}`}
                  >
                    {/* Top-down industrial rack shelving beams + rack section code */}
                    {isObstacle && !isRestricted && (
                      <div className="w-[82%] h-[82%] rounded-[2px] bg-slate-700/80 dark:bg-slate-800/90 border border-slate-500/60 dark:border-slate-600/80 flex flex-col items-center justify-center overflow-hidden">
                        {rackCode ? (
                          <span className="font-mono text-[8px] sm:text-[9px] leading-none font-bold text-orange-300 tracking-tight">
                            {rackCode}
                          </span>
                        ) : (
                          <span className="w-[70%] h-[2px] rounded-full bg-slate-400/40 dark:bg-slate-500/45" />
                        )}
                      </div>
                    )}

                    {/* Restricted bay hazard icon */}
                    {isRestricted && r === 7 && (
                      <ShieldAlert
                        className="w-3.5 h-3.5 text-orange-300 drop-shadow-xs"
                        aria-hidden="true"
                      />
                    )}

                    {/* Start Station Floor Pad */}
                    {isStart && (
                      <span className="font-mono text-[8px] sm:text-[9px] font-bold text-emerald-800 dark:text-emerald-300 tracking-tight">
                        DOCK
                      </span>
                    )}

                    {/* Target Storage Shelf Marker */}
                    {isGoal && (
                      <div className="flex items-center justify-center w-[82%] h-[82%] rounded-[3px] bg-rose-600 dark:bg-rose-500 text-white shadow-xs">
                        <Package className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                      </div>
                    )}

                    {/* Directional Chevron along Active Calculated Route */}
                    {isOnPath && !isStart && !isGoal && pathDir && (
                      <DirectionArrow dir={pathDir} />
                    )}
                  </button>
                );
              })
            )}

            {/* Live Top-Down AGV Robot Overlay moving cell-by-cell along the real calculated path */}
            <AgvRobot
              position={robotPos}
              heading={robotHeading}
              rows={rows}
              cols={cols}
              status={status}
              moveDurationMs={moveDurationMs}
            />
          </div>
        </div>

        {/* Warehouse Floor Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-emerald-500/35 border border-emerald-500" />
            <span>Start Dock (AGV)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-rose-600" />
            <span>Target Shelf</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-slate-700 border border-slate-500" />
            <span>Storage Rack</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs industrial-hazard border border-orange-500/60" />
            <span>Restricted Area</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-sky-500/50 border border-sky-400/70" />
            <span>Explored (Start)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-violet-500/55 border border-violet-400/70" />
            <span>Explored (Goal)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-amber-400 border border-amber-500" />
            <span>Navigation Path</span>
          </span>
        </div>
      </div>
    </section>
  );
}
