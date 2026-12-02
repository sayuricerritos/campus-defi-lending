import { useEffect, useState } from "react";
import { formatEther, getAddress, isAddress } from "ethers";
import { fmt, isValidInput, parseAmount } from "../lib/format";
import { Btn, Eyebrow, Spinner, Stamp } from "./ui";

const PreviewRow = ({ label, value, unit, sub }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-dotted border-edge py-2 last:border-b-0">
    <span className="text-base text-muted">{label}</span>
    <span className="text-right">
      <span className="font-mono text-[15px] font-medium text-ink">
        {value} <span className="text-xs font-normal text-muted">{unit}</span>
      </span>
      {sub && <span className="block font-mono text-[11px] text-muted">{sub}</span>}
    </span>
  </div>
);

export default function LiquidatePanel({ account, data, actions, readPosition, busy, disabled }) {
  const [borrower, setBorrower] = useState("");
  const [amount, setAmount] = useState("");
  const [pos, setPos] = useState({ status: "idle" });
  const [nonce, setNonce] = useState(0);

  const trimmed = borrower.trim();
  const valid = isAddress(trimmed);
  const addr = valid ? getAddress(trimmed.toLowerCase()) : "";
  const isSelf = valid && !!account && addr.toLowerCase() === account.toLowerCase();

  const amountWei = parseAmount(amount);
  const overBalance = amountWei !== null && amountWei > data.cusd;

  // Read the borrower's position whenever a valid, non-self address is entered.
  useEffect(() => {
    if (!valid || isSelf || disabled) {
      setPos({ status: "idle" });
      return;
    }
    let alive = true;
    setPos({ status: "loading" });
    readPosition(addr)
      .then((d) => alive && setPos({ status: "ok", d }))
      .catch(() => alive && setPos({ status: "error" }));
    return () => {
      alive = false;
    };
  }, [addr, valid, isSelf, disabled, nonce, readPosition]);

  const blocked = disabled || busy;
  const canSubmit = valid && !isSelf && amountWei !== null && !overBalance && !blocked;

  const submit = async () => {
    if (!canSubmit) return;
    const ok = await actions.liquidate(addr, amountWei);
    if (ok) {
      setAmount("");
      setNonce((n) => n + 1); // re-read the borrower's position
    }
  };

  const d = pos.status === "ok" ? pos.d : null;

  return (
    <div>
      <h2 className="font-serif text-2xl font-medium text-ink">Liquidate Position</h2>
      <p className="mt-1 font-mono text-xs text-muted">
        Repay an unsafe borrower&apos;s debt in cUSD and receive their CAMP collateral plus a 5% liquidation bonus.
      </p>

      {/* Borrower address */}
      <Eyebrow className="mb-1.5 mt-6">Borrower Address</Eyebrow>
      <div className="border-[1.5px] border-cocoa bg-card px-4 py-3 focus-within:bg-paper">
        <input
          type="text"
          autoComplete="off"
          spellCheck={false}
          placeholder="0x..."
          value={borrower}
          onChange={(e) => setBorrower(e.target.value)}
          disabled={disabled}
          className="w-full bg-transparent font-mono text-sm text-ink outline-none sm:text-base"
        />
      </div>
      {trimmed && !valid && <p className="mt-2 font-mono text-xs text-crimson">Enter a valid wallet address.</p>}
      {isSelf && <p className="mt-2 font-mono text-xs text-crimson">You cannot liquidate your own position.</p>}

      {/* Position preview */}
      <div className="mt-4 border border-edge bg-paper p-4">
        <div className="mb-1 flex items-center justify-between">
          <Eyebrow>Check Position</Eyebrow>
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            disabled={!valid || isSelf || disabled || pos.status === "loading"}
            className="font-mono text-[11px] uppercase tracking-[0.14em] text-dusty underline decoration-1 underline-offset-4 hover:text-ink disabled:no-underline disabled:opacity-40"
          >
            {pos.status === "loading" ? "Reading…" : "Check"}
          </button>
        </div>

        {pos.status === "idle" && (
          <p className="py-2 text-base italic text-muted">Enter a borrower address to preview their position.</p>
        )}
        {pos.status === "loading" && (
          <p className="flex items-center gap-2 py-2 text-base italic text-muted">
            <Spinner className="h-3.5 w-3.5" /> Reading position from Sepolia…
          </p>
        )}
        {pos.status === "error" && (
          <p className="py-2 font-mono text-xs text-crimson">Could not read this position.</p>
        )}
        {d && (
          <>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-base text-muted">Status</span>
              <Stamp tone={d.liquidatable ? "crimson" : "sage"}>{d.liquidatable ? "Liquidatable" : "Safe"}</Stamp>
            </div>
            <PreviewRow label="Current Debt" value={fmt(d.debt)} unit="cUSD" />
            <PreviewRow
              label="Collateral"
              value={fmt(d.collateral)}
              unit="CAMP"
              sub={`≈ $${fmt(d.collateralValue, 2)} USD`}
            />
            {!d.liquidatable && (
              <p className="mt-2 text-sm italic text-muted">
                This position is safe. The contract will reject a liquidation attempt.
              </p>
            )}
          </>
        )}
      </div>

      {/* Repay amount */}
      <Eyebrow className="mb-1.5 mt-6">Repay Amount (cUSD)</Eyebrow>
      <div className="flex items-center gap-3 border-[1.5px] border-cocoa bg-card px-4 py-3 focus-within:bg-paper">
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.0"
          value={amount}
          onChange={(e) => isValidInput(e.target.value) && setAmount(e.target.value)}
          disabled={disabled}
          className="min-w-0 flex-1 bg-transparent font-mono text-2xl font-medium text-ink outline-none"
        />
        <button
          type="button"
          onClick={() => setAmount(formatEther(data.cusd))}
          disabled={disabled || data.cusd === 0n}
          className="border border-cocoa bg-rose px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-ink transition-colors hover:bg-rose-deep disabled:opacity-40"
        >
          Max
        </button>
        <span className="font-mono text-sm text-muted">cUSD</span>
      </div>
      <p className="mt-2 font-mono text-xs text-muted">Wallet balance: {fmt(data.cusd)} cUSD</p>
      {overBalance && <p className="mt-1 font-mono text-xs text-crimson">Exceeds your cUSD balance.</p>}
      {d && amountWei !== null && !overBalance && amountWei > d.debt && (
        <p className="mt-1 font-mono text-xs text-amber">Amount is higher than the borrower&apos;s debt.</p>
      )}

      <div className="mt-6">
        <Btn onClick={submit} disabled={!canSubmit}>
          {busy && <Spinner />} Liquidate Position
        </Btn>
      </div>
    </div>
  );
}
