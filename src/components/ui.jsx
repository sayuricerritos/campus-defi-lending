// Small shared building blocks for the editorial / ledger look.

export const Spinner = ({ className = "h-4 w-4" }) => (
  <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="square" />
  </svg>
);

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 border-[1.5px] border-cocoa px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ink shadow-[3px_3px_0px_#3D242C] transition-colors active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:active:translate-x-0 disabled:active:translate-y-0";

const BTN_VARIANTS = {
  primary: "bg-rose hover:bg-rose-deep",
  secondary: "bg-card hover:bg-tab",
  danger: "bg-crimson text-card hover:bg-[#8c1f31]",
};

export function Btn({ variant = "primary", className = "", ...props }) {
  return <button className={`${BTN_BASE} ${BTN_VARIANTS[variant]} ${className}`} {...props} />;
}

const STAMP_TONES = {
  sage: "border-sage text-sage",
  amber: "border-amber text-amber",
  crimson: "border-crimson text-crimson",
  ink: "border-cocoa text-ink",
};

export function Stamp({ tone = "ink", className = "", children }) {
  return (
    <span
      className={`inline-block -rotate-1 border-[1.5px] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${STAMP_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export const Eyebrow = ({ children, className = "" }) => (
  <p className={`font-mono text-[11px] uppercase tracking-[0.18em] text-muted ${className}`}>{children}</p>
);
