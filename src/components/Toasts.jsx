import { txUrl } from "../contracts/config";
import { Spinner } from "./ui";

const STRIPE = {
  pending: "border-l-rose-deep",
  success: "border-l-sage",
  error: "border-l-crimson",
};

const ICON = {
  pending: <Spinner className="h-4 w-4 text-dusty" />,
  success: <span className="font-mono text-sm font-bold text-sage">✓</span>,
  error: <span className="font-mono text-sm font-bold text-crimson">!</span>,
};

export default function Toasts({ toasts, onDismiss }) {
  return (
    <div className="fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-in flex items-start gap-3 border-[1.5px] border-l-[6px] border-cocoa bg-card p-4 shadow-[3px_3px_0px_#3D242C] ${
            STRIPE[t.type] || STRIPE.pending
          }`}
        >
          <div className="mt-0.5 flex h-5 w-5 items-center justify-center">{ICON[t.type] || ICON.pending}</div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium leading-snug text-ink">{t.title}</p>
            {t.detail && <p className="text-sm italic text-muted">{t.detail}</p>}
            {t.hash && (
              <a
                href={txUrl(t.hash)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block font-mono text-[11px] uppercase tracking-wider text-dusty underline underline-offset-4 hover:text-ink"
              >
                View on Etherscan ↗
              </a>
            )}
          </div>
          {t.type !== "pending" && (
            <button
              onClick={() => onDismiss(t.id)}
              className="font-mono text-lg leading-none text-muted hover:text-ink"
              aria-label="Dismiss"
            >
              ×
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
