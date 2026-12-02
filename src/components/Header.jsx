import { shortAddress, fmt } from "../lib/format";
import { Btn, Eyebrow, Stamp } from "./ui";

export default function Header({ account, onSepolia, hasWallet, price, onConnect, onDisconnect }) {
  return (
    <header>
      <div className="flex items-center justify-between border-b border-hair pb-2">
        <Eyebrow>The Campus Lending Ledger</Eyebrow>
        <Eyebrow>Sepolia Testnet</Eyebrow>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b-[4px] border-double border-cocoa py-5">
        <div>
          <h1 className="font-serif text-5xl font-medium leading-none tracking-tight text-ink">
            Campus <em className="font-normal italic text-dusty">DeFi</em>
          </h1>
          <p className="mt-2 text-base italic text-muted">Borrow cUSD against your CAMP.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {price > 0n && (
            <div className="border border-edge bg-card px-3 py-2 font-mono text-xs text-muted">
              1 CAMP = <span className="font-semibold text-ink">${fmt(price, 4)}</span>
            </div>
          )}

          {hasWallet && account && (
            <Stamp tone={onSepolia ? "sage" : "crimson"}>{onSepolia ? "Sepolia" : "Wrong network"}</Stamp>
          )}

          {account ? (
            <>
              <div className="border border-edge bg-card px-3 py-2 font-mono text-xs text-ink">
                {shortAddress(account)}
              </div>
              <Btn variant="secondary" onClick={onDisconnect}>
                Disconnect
              </Btn>
            </>
          ) : (
            <Btn onClick={onConnect}>Connect Wallet</Btn>
          )}
        </div>
      </div>
    </header>
  );
}
