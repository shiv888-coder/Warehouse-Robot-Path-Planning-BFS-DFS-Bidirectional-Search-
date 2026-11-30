import {
  BarChart3,
  Eraser,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import type { AlgorithmId, SimulationStatus } from '../algorithms/types';
import { ALGORITHM_METADATA } from '../algorithms/metadata';
import { ALGORITHM_ORDER } from '../algorithms/runner';

interface ControlDeckProps {
  selectedAlgorithm: AlgorithmId;
  onSelectAlgorithm: (algo: AlgorithmId) => void;
  status: SimulationStatus;
  speedLevel: number;
  onChangeSpeedLevel: (level: number) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onResetWarehouse: () => void;
  onGenerateObstacles: () => void;
  onClearObstacles: () => void;
  onApplyPreset: () => void;
  onCompareAll: () => void;
}

function getSpeedMeta(level: number): { label: string; detail: string } {
  if (level >= 90) return { label: 'Very Fast', detail: '45 ms/move' };
  if (level >= 70) return { label: 'Fast', detail: '75 ms/move' };
  if (level >= 45) return { label: 'Normal', detail: '130 ms/move' };
  if (level >= 20) return { label: 'Moderate', detail: '190 ms/move' };
  return { label: 'Slow', detail: '260 ms/move' };
}

export function ControlDeck({
  selectedAlgorithm,
  onSelectAlgorithm,
  status,
  speedLevel,
  onChangeSpeedLevel,
  onStart,
  onPause,
  onResume,
  onResetWarehouse,
  onGenerateObstacles,
  onClearObstacles,
  onApplyPreset,
  onCompareAll,
}: ControlDeckProps) {
  const isActive = status === 'searching' || status === 'moving';
  const isPaused = status === 'paused';
  const speedMeta = getSpeedMeta(speedLevel);

  return (
    <aside
      data-testid="control-deck"
      aria-label="AGV robot control panel"
      className="bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col gap-3"
    >
      {/* Algorithm Selection */}
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Path Planning Algorithm
        </h2>

        <div
          role="radiogroup"
          aria-label="Select search algorithm"
          className="mt-2 flex flex-col gap-1.5"
        >
          {ALGORITHM_ORDER.map((algoId) => {
            const meta = ALGORITHM_METADATA[algoId];
            const active = selectedAlgorithm === algoId;
            return (
              <button
                key={algoId}
                type="button"
                role="radio"
                data-testid={`algo-${algoId}`}
                aria-checked={active}
                onClick={() => onSelectAlgorithm(algoId)}
                className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  active
                    ? 'border-orange-500/90 bg-orange-50/80 dark:bg-orange-500/12 text-slate-950 dark:text-slate-50'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#09101D] hover:border-slate-300 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold whitespace-nowrap">
                    {meta.name}
                  </span>
                  <span
                    className={`text-[11px] font-mono whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-orange-700 dark:text-orange-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {meta.guaranteesShortest ? 'Shortest' : 'Valid path'}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  {meta.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* AGV Dispatch Controls */}
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          AGV Dispatch Controls
        </h2>

        <div className="mt-2 flex flex-col gap-2">
          {/* Dominant Primary Action (Safety Orange Industrial Button) */}
          <button
            type="button"
            data-testid="btn-start"
            onClick={onStart}
            disabled={isActive || isPaused}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0E1729]"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Start Simulation</span>
          </button>

          {/* Pause / Resume Row */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="btn-pause"
              onClick={onPause}
              disabled={!isActive}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#142036] hover:bg-slate-50 dark:hover:bg-[#1C2C4A] text-slate-800 dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Pause</span>
            </button>

            <button
              type="button"
              data-testid="btn-resume"
              onClick={onResume}
              disabled={!isPaused}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#142036] hover:bg-slate-50 dark:hover:bg-[#1C2C4A] text-slate-800 dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Resume</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="btn-reset"
            onClick={onResetWarehouse}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#09101D] hover:bg-slate-100 dark:hover:bg-[#16233B] text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Reset Warehouse</span>
          </button>
        </div>
      </div>

      {/* Simulation Speed */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="simulation-speed"
            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Simulation Speed
          </label>
          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            {speedMeta.label} · {speedMeta.detail}
          </span>
        </div>
        <input
          id="simulation-speed"
          data-testid="speed-slider"
          type="range"
          min={1}
          max={100}
          value={speedLevel}
          onChange={(e) => onChangeSpeedLevel(Number(e.target.value))}
          className="mt-1.5 w-full accent-orange-500 cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Slow</span>
          <span>Fast</span>
        </div>
      </div>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* Warehouse Rack Configuration */}
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Warehouse Floor Layout
        </h2>
        <div className="mt-2 grid grid-cols-1 gap-2">
          <button
            type="button"
            data-testid="btn-random"
            onClick={onGenerateObstacles}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#142036] hover:bg-slate-50 dark:hover:bg-[#1C2C4A] text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Generate Random Obstacles</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="btn-preset"
              onClick={onApplyPreset}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#142036] hover:bg-slate-50 dark:hover:bg-[#1C2C4A] text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Aisle Preset</span>
            </button>

            <button
              type="button"
              data-testid="btn-clear"
              onClick={onClearObstacles}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#142036] hover:bg-slate-50 dark:hover:bg-[#1C2C4A] text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <Eraser className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Clear Obstacles</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compare Trigger */}
      <button
        type="button"
        data-testid="btn-compare"
        onClick={onCompareAll}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-[#16243D] hover:bg-slate-200 dark:hover:bg-[#1E3152] text-slate-900 dark:text-slate-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      >
        <BarChart3 className="w-4 h-4 shrink-0 text-orange-600 dark:text-orange-400" aria-hidden="true" />
        <span>Compare All Algorithms</span>
      </button>
    </aside>
  );
}
