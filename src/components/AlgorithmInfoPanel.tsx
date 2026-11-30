import { CheckCircle2, Info } from 'lucide-react';
import type { AlgorithmId } from '../algorithms/types';
import { ALGORITHM_METADATA } from '../algorithms/metadata';

interface AlgorithmInfoPanelProps {
  selectedAlgorithm: AlgorithmId;
}

export function AlgorithmInfoPanel({
  selectedAlgorithm,
}: AlgorithmInfoPanelProps) {
  const info = ALGORITHM_METADATA[selectedAlgorithm];

  return (
    <section
      id="algorithm-guide"
      aria-labelledby="algorithm-guide-heading"
      className="scroll-mt-20 bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        {/* Left: Plain-English Explanation for AGV Operations */}
        <div className="lg:max-w-2xl">
          <p className="text-xs font-medium text-orange-600 dark:text-orange-400">
            How the AGV Uses This Algorithm
          </p>
          <h2
            id="algorithm-guide-heading"
            className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            {info.name}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {info.howItWorks}
          </p>

          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Warehouse Navigation Strategy
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {info.warehouseAnalogy}
            </p>
          </div>
        </div>

        {/* Right: Structured Technical Properties */}
        <div className="lg:w-[400px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-6">
          <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <div className="py-2.5 flex items-baseline justify-between gap-4">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Data Structure
              </dt>
              <dd className="text-xs font-semibold text-slate-900 dark:text-slate-100 text-right">
                {info.dataStructure}
              </dd>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-4">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Shortest Path
              </dt>
              <dd
                className={`text-xs font-semibold text-right ${
                  info.guaranteesShortest
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {info.shortestPathGuarantee}
              </dd>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-4">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Time Complexity
              </dt>
              <dd className="font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-slate-100">
                {info.timeComplexity}
              </dd>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-4">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Space Complexity
              </dt>
              <dd className="font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-slate-100">
                {info.spaceComplexity}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Strengths and Limitations */}
      <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Operational Strengths</span>
          </h3>
          <ul className="mt-2.5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {info.strengths.map((item) => (
              <li key={item} className="leading-snug">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" aria-hidden="true" />
            <span>Trade-offs to Watch</span>
          </h3>
          <ul className="mt-2.5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {info.limitations.map((item) => (
              <li key={item} className="leading-snug">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
