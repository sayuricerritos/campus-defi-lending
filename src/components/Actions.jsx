import { useState } from "react";
import { formatEther } from "ethers";
import { fmt, isValidInput, parseAmount } from "../lib/format";
import { Btn, Eyebrow, Spinner } from "./ui";
import LiquidatePanel from "./LiquidatePanel";

const TABS = [
  {
    id: "deposit",
    label: "Deposit",
    title: "Deposit Collateral",
    token: "CAMP",
    cta: "Deposit CAMP",
    hint: (d) => `Wallet balance: ${fmt(d.camp)} CAMP`,
    max: (d) => d.camp,
  },
  {
    id: "borrow",
    label: "Borrow",
    title: "Borrow cUSD",
    token: "cUSD",
    cta: "Borrow cUSD",
    hint: (d) => `Available to borrow: ${fmt(d.available)} cUSD`,
    max: (d) => d.available,
  },
  {
    id: "repay",
    label: "Repay",
    title: "Repay Debt",
    token: "cUSD",
    cta: "Repay cUSD",
    hint: (d) => `Current debt: ${fmt(d.debt)} cUSD · Wallet: ${fmt(d.cusd)} cUSD`,
    max: (d) => (d.debt < d.cusd ? d.debt : d.cusd),
  },
  {
    id: "withdraw",
    label: "Withdraw",
    title: "Withdraw Collateral",
    token: "CAMP",
    cta: "Withdraw CAMP",
    hint: (d) => `Withdrawable now: ${fmt(d.withdrawable)} CAMP`,
    max: (d) => d.withdrawable,
  },
];

export default function Actions({ account, data, actions, readPosition, busy, disabled }) {
  const [tab, setTab] = useState("deposit");
  const [values, setValues] = useState({ deposit: "", borrow: "", repay: "", withdraw: "" });

  const isLiquidate = tab === "liquidate";
  const current = TABS.find((t) => t.id === tab) || TABS[0];
  const text = values[tab];
  const amount = parseAmount(text);
  const maxWei = current.max(data);

  const exceeds = amount !== null && amount > maxWei && tab !== "deposit";
  const exceedsBalance = amount !== null && tab === "deposit" && amount > data.camp;
  const needsApproval = tab === "deposit" && amount !== null && data.allowance < amount;

  const setText = (v) => {
    if (isValidInput(v)) setValues((s) => ({ ...s, [tab]: v }));
  };

  const run = async () => {
    if (!amount) return;
    const ok = await actions[tab](amount);
    if (ok) setValues((s) => ({ ...s, [tab]: "" }));
  };

  const approve = () => amount && actions.approve(amount);

  const blocked = disabled || busy;
  const invalid = !amount || exceeds || exceedsBalance;

  return (
    <section>
      {/* Index-card folder tabs */}
      <div role="tablist" className="flex items-end gap-1 border-b border-edge">
        {[...TABS, { id: "liquidate", label: "Liquidate" }].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`-mb-px flex-1 border border-b-0 px-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors sm:flex-none sm:px-5 sm:text-xs sm:tracking-[0.14em] ${
                active
                  ? "border-cocoa border-t-[3px] border-t-rose-deep bg-card py-3 text-ink"
                  : "border-edge bg-tab py-2.5 text-muted hover:bg-[#f7e8eb] hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Card body */}
      <div className="border border-t-0 border-edge bg-card p-6">
        {isLiquidate ? (
          <LiquidatePanel
            account={account}
            data={data}
            actions={actions}
            readPosition={readPosition}
            busy={busy}
            disabled={disabled}
          />
        ) : (
        <>
        <h2 className="font-serif text-2xl font-medium text-ink">{current.title}</h2>
        <p className="mt-1 font-mono text-xs text-muted">{current.hint(data)}</p>

        <Eyebrow className="mb-1.5 mt-6">Amount</Eyebrow>
        <div className="flex items-center gap-3 border-[1.5px] border-cocoa bg-card px-4 py-3 focus-within:bg-paper">
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.0"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={disabled}
            className="min-w-0 flex-1 bg-transparent font-mono text-2xl font-medium text-ink outline-none"
          />
          <button
            type="button"
            onClick={() => setText(formatEther(maxWei))}
            disabled={disabled || maxWei === 0n}
            className="border border-cocoa bg-rose px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-ink transition-colors hover:bg-rose-deep disabled:opacity-40"
          >
            Max
          </button>
          <span className="font-mono text-sm text-muted">{current.token}</span>
        </div>

        {(exceeds || exceedsBalance) && (
          <p className="mt-2 font-mono text-xs text-crimson">
            {tab === "borrow"
              ? "Exceeds the amount available to borrow."
              : tab === "withdraw"
              ? "Exceeds what you can safely withdraw."
              : tab === "repay"
              ? "Exceeds your debt or your cUSD balance."
              : "Exceeds your CAMP balance."}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-4">
          {needsApproval && !exceedsBalance && (
            <Btn onClick={approve} disabled={blocked}>
              {busy && <Spinner />} Approve CAMP
            </Btn>
          )}
          <Btn
            variant={needsApproval ? "secondary" : "primary"}
            onClick={run}
            disabled={blocked || invalid || needsApproval}
          >
            {busy && !needsApproval && <Spinner />} {current.cta}
          </Btn>
        </div>

        {needsApproval && !exceedsBalance && (
          <p className="mt-4 text-sm italic text-muted">
            Approve CAMP for the LendingPool first, then you can deposit.
          </p>
        )}
        </>
        )}
      </div>
    </section>
  );
}
