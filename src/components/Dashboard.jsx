import { formatEther } from "ethers";
import { fmt } from "../lib/format";
import HealthBar from "./HealthBar";

const Box = ({ title, action, children }) => (
  <section className="border border-edge bg-card">
    <div className="flex items-baseline justify-between border-b border-edge px-5 py-3">
      <h2 className="font-serif text-2xl font-medium text-ink">{title}</h2>
      {action}
    </div>
    <div className="p-5">{children}</div>
  </section>
);

const Row = ({ label, value, unit, sub }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-dotted border-edge py-3 last:border-b-0">
    <span className="text-base text-muted">{label}</span>
    <span className="text-right">
      <span className="font-mono text-[15px] font-medium text-ink">
        {value} <span className="text-xs font-normal text-muted">{unit}</span>
      </span>
      {sub && <span className="block font-mono text-[11px] text-muted">{sub}</span>}
    </span>
  </div>
);

export default function Dashboard({ data, loading, onRefresh }) {
  const collateralUsd = Number(formatEther(data.collateralValue));
  const debtUsd = Number(formatEther(data.debt));
  const ltv = collateralUsd > 0 ? (debtUsd / collateralUsd) * 100 : 0;

  const refreshBtn = (
    <button
      onClick={onRefresh}
      disabled={loading}
      className="font-mono text-[11px] uppercase tracking-[0.14em] text-dusty underline decoration-1 underline-offset-4 hover:text-ink disabled:opacity-50"
    >
      {loading ? "Refreshing…" : "Refresh"}
    </button>
  );

  return (
    <div className="grid gap-6 md:grid-cols-5">
      <div className="md:col-span-2">
        <Box title="Your Wallet" action={refreshBtn}>
          <Row label="CAMP Balance" value={fmt(data.camp)} unit="CAMP" />
          <Row label="cUSD Balance" value={fmt(data.cusd)} unit="cUSD" />
        </Box>
      </div>

      <div className="md:col-span-3">
        <Box title="Loan Position">
          <div className="grid gap-x-8 sm:grid-cols-2">
            <Row
              label="Collateral"
              value={fmt(data.collateral)}
              unit="CAMP"
              sub={`≈ $${fmt(data.collateralValue, 2)} USD`}
            />
            <Row label="Current Debt" value={fmt(data.debt)} unit="cUSD" />
            <Row label={`Max Borrow (${data.maxLtv}% LTV)`} value={fmt(data.maxBorrow)} unit="cUSD" />
            <Row label="Available to Borrow" value={fmt(data.available)} unit="cUSD" />
          </div>
          <div className="mt-5 border-t border-hair pt-5">
            <HealthBar
              ltv={ltv}
              maxLtv={data.maxLtv}
              liqThreshold={data.liqThreshold}
              hasDebt={data.debt > 0n}
              liquidatable={data.liquidatable}
            />
          </div>
        </Box>
      </div>
    </div>
  );
}
