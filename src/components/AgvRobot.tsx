import type {
  CardinalDirection,
  Position,
  SimulationStatus,
} from '../algorithms/types';
import { directionToDegrees } from '../algorithms/warehouseZones';

interface AgvRobotProps {
  position: Position;
  heading: CardinalDirection;
  rows: number;
  cols: number;
  status: SimulationStatus;
  moveDurationMs: number;
}

export function AgvRobot({
  position,
  heading,
  rows,
  cols,
  status,
  moveDurationMs,
}: AgvRobotProps) {
  const rotationDeg = directionToDegrees(heading);
  const isMoving = status === 'moving';
  const isSearching = status === 'searching';
  const isActive = isMoving || isSearching;

  const beaconColor =
    status === 'completed'
      ? '#10B981'
      : status === 'unreachable'
      ? '#EF4444'
      : status === 'paused'
      ? '#F59E0B'
      : isSearching
      ? '#38BDF8'
      : '#F97316';

  return (
    <div
      data-testid="agv-robot"
      data-row={position.row}
      data-col={position.col}
      data-heading={heading}
      aria-label={`AGV Robot at row ${position.row + 1}, column ${position.col + 1}, facing ${heading}`}
      className="pointer-events-none absolute top-0 left-0 z-20 flex items-center justify-center will-change-transform"
      style={{
        width: `${100 / cols}%`,
        height: `${100 / rows}%`,
        transform: `translate3d(${position.col * 100}%, ${position.row * 100}%, 0)`,
        transitionProperty: 'transform',
        transitionDuration: isMoving
          ? `${Math.max(40, moveDurationMs - 8)}ms`
          : '140ms',
        transitionTimingFunction: 'linear',
      }}
    >
      <div className="relative w-[92%] h-[92%] flex items-center justify-center">
        {/* Pulsing safety beacon ring during active scanning or driving */}
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 animate-agv-beacon"
            style={{ borderColor: beaconColor }}
          />
        )}

        {/* Top-down industrial AGV chassis rotated to live travel heading */}
        <svg
          viewBox="0 0 40 40"
          className="w-full h-full drop-shadow-[0_2px_4px_rgba(2,6,23,0.65)] transition-transform duration-150"
          style={{ transform: `rotate(${rotationDeg}deg)` }}
          aria-hidden="true"
        >
          {/* 4 Industrial Rubber Drive Wheels */}
          <g className={isMoving ? 'animate-agv-wheels' : undefined}>
            <rect x="6" y="2.5" width="9" height="4.2" rx="1.4" fill="#0F172A" stroke="#475569" strokeWidth="0.8" />
            <rect x="23" y="2.5" width="9" height="4.2" rx="1.4" fill="#0F172A" stroke="#475569" strokeWidth="0.8" />
            <rect x="6" y="33.3" width="9" height="4.2" rx="1.4" fill="#0F172A" stroke="#475569" strokeWidth="0.8" />
            <rect x="23" y="33.3" width="9" height="4.2" rx="1.4" fill="#0F172A" stroke="#475569" strokeWidth="0.8" />
          </g>

          {/* Main Armored Steel Body */}
          <rect
            x="4.5"
            y="6.5"
            width="30"
            height="27"
            rx="5"
            fill="#1E293B"
            stroke="#94A3B8"
            strokeWidth="1.4"
          />

          {/* Inner Deck Plate */}
          <rect
            x="8"
            y="10"
            width="19"
            height="20"
            rx="2.5"
            fill="#334155"
            stroke="#475569"
            strokeWidth="0.9"
          />

          {/* Safety-Orange Front Nose Bumper (East = 0 deg forward) */}
          <path
            d="M31.5 8.5 H33.5 C35.5 8.5 36.8 10 36.8 12 V28 C36.8 30 35.5 31.5 33.5 31.5 H31.5 Z"
            fill="#F97316"
          />

          {/* Twin Forward LED Headlights */}
          <rect x="34.2" y="10.8" width="2.2" height="3.6" rx="0.8" fill="#FEF08A" />
          <rect x="34.2" y="25.6" width="2.2" height="3.6" rx="0.8" fill="#FEF08A" />

          {/* Forward Direction Indicator Chevron */}
          <path
            d="M23.5 14.5 L29.5 20 L23.5 25.5"
            fill="none"
            stroke="#FB923C"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* LiDAR Sensor Turret & Live Status Beacon LED */}
          <circle cx="15.5" cy="20" r="5.4" fill="#0F172A" stroke="#64748B" strokeWidth="1.1" />
          <circle cx="15.5" cy="20" r="2.7" fill={beaconColor} />
        </svg>
      </div>
    </div>
  );
}
