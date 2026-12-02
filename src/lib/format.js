import { formatEther, parseEther } from "ethers";

// 0x3d64...22EEC
export const shortAddress = (a) => (a ? `${a.slice(0, 6)}...${a.slice(-5)}` : "");

// Formats a bigint (wei) as readable text without losing precision.
export function fmt(value, decimals = 4) {
  const [int, dec = ""] = formatEther(value ?? 0n).split(".");
  const d = dec.slice(0, decimals).replace(/0+$/, "");
  const i = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return d ? `${i}.${d}` : i;
}

// Converts the input text to wei; returns null if invalid or <= 0.
export function parseAmount(text) {
  try {
    const t = (text || "").trim();
    if (!t || t === ".") return null;
    const v = parseEther(t.endsWith(".") ? t.slice(0, -1) : t);
    return v > 0n ? v : null;
  } catch {
    return null;
  }
}

// Digits only, up to 18 decimals.
export const isValidInput = (text) => /^\d*\.?\d{0,18}$/.test(text);

// MAX_LTV / LIQUIDATION_THRESHOLD may come back as 50, 5000 (bps) or 0.5e18.
export function normalizePercent(raw, fallback) {
  if (raw === null || raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  if (n <= 100) return n;
  if (n <= 10000) return n / 100;
  return Number(formatEther(raw)) * 100;
}

// Turns wallet / contract errors into friendly English messages.
export function friendlyError(err, action) {
  const raw = [err?.reason, err?.shortMessage, err?.info?.error?.message, err?.message]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (err?.code === "ACTION_REJECTED" || err?.code === 4001 || /user rejected|user denied/.test(raw)) {
    return "You rejected the transaction in your wallet.";
  }
  if (err?.code === "INSUFFICIENT_FUNDS") {
    return "Not enough Sepolia ETH to pay for gas.";
  }
  if (action === "liquidate") {
    if (/not liquidat|healthy|position is safe|not undercollateral/.test(raw)) {
      return "Position is not liquidatable.";
    }
    if (/exceeds.*debt|repay.*(exceed|more)|amount.*debt|too (high|much)/.test(raw)) {
      return "Repay amount exceeds the borrower's debt.";
    }
    if (/allowance/.test(raw)) return "cUSD allowance is too low for the LendingPool.";
    if (/insufficient balance|exceeds balance/.test(raw)) return "Insufficient cUSD balance.";
    if (/self|own position|yourself/.test(raw)) return "You cannot liquidate your own position.";
  }
  if (/allowance/.test(raw)) return "Approve CAMP for the LendingPool first.";
  if (/unsafe|health|liquidat/.test(raw) && action === "withdraw") {
    return "This withdrawal would make the loan unsafe.";
  }
  if (/insufficient collateral|undercollateral|exceeds.*(borrow|limit|ltv)|max.*ltv|collateral/.test(raw)) {
    return action === "withdraw"
      ? "This withdrawal would make the loan unsafe."
      : "Insufficient collateral.";
  }
  if (/insufficient balance|exceeds balance/.test(raw)) return "Insufficient balance.";

  if (err?.code === "CALL_EXCEPTION" || /revert/.test(raw)) {
    const byAction = {
      deposit: "Deposit failed. Check your balance and your CAMP approval.",
      borrow: "Insufficient collateral for that amount.",
      repay: "Repayment failed. Check your cUSD balance and that the amount does not exceed your debt.",
      withdraw: "This withdrawal would make the loan unsafe.",
      approve: "Approval failed.",
      liquidate: "Liquidation failed. The position may not be liquidatable, or the amount is too high.",
    };
    return byAction[action] || "The contract rejected the transaction.";
  }
  return `Something went wrong: ${err?.shortMessage || err?.message || "unknown error"}`;
}
