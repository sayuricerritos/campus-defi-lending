import { Stamp } from "./ui";

// Health bar: the fill is debt as a % of collateral value (current LTV).
export default function HealthBar({ ltv, maxLtv, liqThreshold, hasDebt, liquidatable }) {
  const danger = liquidatable || (hasDebt && ltv >= liqThreshold);
  const warning = !danger && hasDebt && ltv >= maxLtv;

  const tone = danger ? "crimson" : warning ? "amber" : "sage";
  const label = danger ? "Liquidatable" : warning ? "Warning" : "Safe";
  const color = danger ? "#A62639" : warning ? "#9A5B13" : "#2E6F40";

  const width = Math.min(Math.max(ltv, 0), 100);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-base text-muted">Loan Health</span>
        <Stamp tone={tone}>{label}</Stamp>
      </div>

      <div className="relative h-4 border border-cocoa bg-paper">
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${width}%`,
            backgroundColor: color,
            backgroundImage:
              "repeating-linear-gradient(135deg, transparent 0 3px, rgba(255,253,253,0.35) 3px 4px)",
          }}
        />
        <Tick at={maxLtv} />
        <Tick at={liqThreshold} />
      </div>

      <div className="relative mt-1 h-4 font-mono text-[10px] uppercase tracking-wider text-muted">
        <span className="absolute left-0">0%</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${maxLtv}%` }}>
          LTV {maxLtv}%
        </span>
        <span className="absolute -translate-x-1/2" style={{ left: `${Math.min(liqThreshold, 93)}%` }}>
          Liq {liqThreshold}%
        </span>
      </div>

      <p className="mt-3 text-sm text-muted">
        Current ratio <span className="font-mono text-ink">{ltv.toFixed(1)}%</span> of collateral value
      </p>
    </div>
  );
}

function Tick({ at }) {
  return <span className="absolute -top-1 h-6 w-px bg-cocoa" style={{ left: `${at}%` }} />;
}
