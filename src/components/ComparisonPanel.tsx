import { BarChart3, CheckCircle2, Play, XCircle } from 'lucide-react';
import type { AlgorithmId, SearchResult } from '../algorithms/types';
import { ALGORITHM_METADATA } from '../algorithms/metadata';

interface ComparisonPanelProps {
  results: SearchResult[] | null;
  isStale: boolean;
  onRunComparison: () => void;
  onVisualizeAlgorithm: (algo: AlgorithmId) => void;
}

export function ComparisonPanel({
  results,
  isStale,
  onRunComparison,
  onVisualizeAlgorithm,
}: ComparisonPanelProps) {
  const maxNodes = results
    ? Math.max(1, ...results.map((r) => r.nodesExplored))
    : 1;
  const maxPath = results
    ? Math.max(1, ...results.map((r) => (r.found ? r.pathLength : 0)))
    : 1;

  const bfsResult = results?.find((r) => r.algorithm === 'bfs');
  const biResult = results?.find((r) => r.algorithm === 'bidirectional');
  const dfsResult = results?.find((r) => r.algorithm === 'dfs');

  const nodeReductionPct =
    bfsResult && biResult && bfsResult.nodesExplored > 0
      ? Math.round(
          ((bfsResult.nodesExplored - biResult.nodesExplored) /
            bfsResult.nodesExplored) *
            100
        )
      : null;

  return (
    <section
      id="comparison"
      aria-labelledby="comparison-heading"
      className="scroll-mt-20 bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2
            id="comparison-heading"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            Algorithm Performance Comparison
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Execute BFS, DFS, and Bidirectional Search on the exact same warehouse floor layout to compare real metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunComparison}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{results ? 'Re-run Comparison' : 'Run Comparison'}</span>
        </button>
      </div>

      {isStale && results && (
        <div
          role="status"
          className="mt-4 px-3.5 py-2 text-xs font-medium rounded-lg border border-orange-400/60 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-950/35 text-orange-950 dark:text-orange-200"
        >
          The warehouse floor layout has changed since the last benchmark. Click &ldquo;Re-run Comparison&rdquo; to update results for the current grid.
        </div>
      )}

      {!results ? (
        <div className="mt-6 py-10 px-4 text-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#09101D]">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No comparison results yet for this warehouse layout.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &ldquo;Run Comparison&rdquo; above to benchmark all three algorithms locally in your browser.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-6" data-testid="comparison-results">
          {/* Summary Insight */}
          <div className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#09101D] border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3">
            {bfsResult?.found ? (
              <p>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Observation:{' '}
                </span>
                Both BFS and Bidirectional Search found a shortest route of{' '}
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {bfsResult.pathLength} steps
                </span>
                .
                {nodeReductionPct !== null && nodeReductionPct > 0
                  ? ` Bidirectional Search explored ${nodeReductionPct}% fewer cells than standard BFS (${biResult?.nodesExplored} vs ${bfsResult.nodesExplored}).`
                  : ''}
                {dfsResult?.found && dfsResult.pathLength > bfsResult.pathLength
                  ? ` DFS found a valid route in ${dfsResult.pathLength} steps (${dfsResult.pathLength - bfsResult.pathLength} steps longer than optimal).`
                  : dfsResult?.found
                  ? ` DFS also reached the shelf in ${dfsResult.pathLength} steps on this specific layout.`
                  : ''}
              </p>
            ) : (
              <p>
                <span className="font-semibold text-red-700 dark:text-red-400">
                  Goal Unreachable:{' '}
                </span>
                Storage racks completely block access between the robot dock and the target shelf. All three algorithms verified that no valid route exists.
              </p>
            )}
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4">Algorithm</th>
                  <th className="py-3 px-4">Path Found</th>
                  <th className="py-3 px-4 text-right">Nodes Explored</th>
                  <th className="py-3 px-4 text-right">Path Length</th>
                  <th className="py-3 px-4 text-right">Compute Time</th>
                  <th className="py-3 px-4">Shortest Guarantee</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {results.map((entry) => {
                  const meta = ALGORITHM_METADATA[entry.algorithm];
                  return (
                    <tr
                      key={entry.algorithm}
                      data-testid={`comparison-row-${entry.algorithm}`}
                      className="hover:bg-slate-50 dark:hover:bg-[#142038]/70 transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {meta.name}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {entry.found ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Found</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400 font-medium">
                            <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Not Found</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {entry.nodesExplored}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {entry.found ? `${entry.pathLength} steps` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {entry.executionTimeMs.toFixed(3)} ms
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {meta.guaranteesShortest ? 'Yes (unweighted)' : 'No'}
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onVisualizeAlgorithm(entry.algorithm)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#142036] hover:bg-slate-100 dark:hover:bg-[#1C2C4A] text-slate-800 dark:text-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                        >
                          <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Visualize {meta.shortName}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Visual Proportional Comparison Bars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Nodes Explored (Lower is More Efficient)
              </h3>
              <div className="space-y-3">
                {results.map((entry) => {
                  const meta = ALGORITHM_METADATA[entry.algorithm];
                  const widthPct = Math.max(
                    4,
                    Math.round((entry.nodesExplored / maxNodes) * 100)
                  );
                  return (
                    <div key={entry.algorithm}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {meta.shortName}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {entry.nodesExplored} cells
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#09101D] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Path Length (Lower is Shorter Route)
              </h3>
              <div className="space-y-3">
                {results.map((entry) => {
                  const meta = ALGORITHM_METADATA[entry.algorithm];
                  const widthPct = entry.found
                    ? Math.max(6, Math.round((entry.pathLength / maxPath) * 100))
                    : 0;
                  return (
                    <div key={entry.algorithm}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {meta.shortName}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {entry.found ? `${entry.pathLength} steps` : 'No path'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#09101D] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            entry.found
                              ? 'bg-amber-500 dark:bg-yellow-400'
                              : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
