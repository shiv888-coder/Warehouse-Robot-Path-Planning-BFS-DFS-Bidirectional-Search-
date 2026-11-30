export function ProjectInfoSection() {
  return (
    <section
      id="project-info"
      aria-labelledby="project-info-heading"
      className="scroll-mt-20 bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Project Overview, Metadata & Objective */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-orange-600 dark:text-orange-400">
              Project Information
            </p>
            <h2
              id="project-info-heading"
              className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Warehouse Robot Path Planning
            </h2>

            <dl className="mt-4 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 text-sm">
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Project Title
                </dt>
                <dd className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 text-right">
                  Warehouse Robot Path Planning
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Subject
                </dt>
                <dd className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 text-right">
                  Artificial Intelligence
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Algorithms
                </dt>
                <dd className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 text-right">
                  BFS, DFS, Bidirectional Search
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Project Objective
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Simulate an Autonomous Mobile Robot (AGV) navigating an industrial warehouse floor across storage zones A, B, and C from its loading dock to a target storage shelf while avoiding shelving racks and restricted areas. The system demonstrates how uninformed Artificial Intelligence search strategies differ in exploration pattern, route optimality, and computational efficiency.
            </p>
          </div>
        </div>

        {/* Right: How the System Works */}
        <div className="lg:col-span-6 lg:border-l border-slate-200 dark:border-slate-800 lg:pl-8">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            How the System Works
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Every search executes locally in the browser against the live warehouse grid without external APIs, backends, or precomputed paths.
          </p>

          <ol className="mt-4 space-y-3.5 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex gap-3">
              <span className="font-mono tabular-nums text-xs font-semibold text-orange-600 dark:text-orange-400 pt-0.5 shrink-0">
                01.
              </span>
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Warehouse Floor Graph Modeling:{' '}
                </span>
                Every cell of the 25 × 15 search graph maps directly onto the top-down industrial warehouse floor across Zones A, B, and C, where open driving aisles are traversable nodes and labeled storage racks and restricted safety bays are impassable obstacles.
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono tabular-nums text-xs font-semibold text-orange-600 dark:text-orange-400 pt-0.5 shrink-0">
                02.
              </span>
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Real-Time Route Computation:{' '}
                </span>
                BFS expands level by level with a FIFO queue to guarantee the shortest path, DFS probes deep corridors using a LIFO stack, and Bidirectional Search expands simultaneously from both dock and shelf until the frontiers meet.
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono tabular-nums text-xs font-semibold text-orange-600 dark:text-orange-400 pt-0.5 shrink-0">
                03.
              </span>
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Aisle Exploration &amp; AGV Navigation:{' '}
                </span>
                Explored aisles illuminate on the warehouse floor in real search order; once a path is reconstructed, directional route markers appear and the AGV robot drives cell by cell along the calculated route to dock at the target shelf.
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono tabular-nums text-xs font-semibold text-orange-600 dark:text-orange-400 pt-0.5 shrink-0">
                04.
              </span>
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Direct Algorithm Benchmarking:{' '}
                </span>
                Run all three search algorithms on the identical warehouse floor to compare explored nodes, path length, and execution time side by side.
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
