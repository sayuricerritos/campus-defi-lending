import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import Actions from "./components/Actions";
import Toasts from "./components/Toasts";
import { Btn, Eyebrow } from "./components/ui";
import { useCampusDefi } from "./hooks/useCampusDefi";

function Notice({ children, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-crimson bg-card px-5 py-3 text-crimson">
      <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em]">{children}</span>
      {action}
    </div>
  );
}

export default function App() {
  const w = useCampusDefi();

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:py-10">
      <Toasts toasts={w.toasts} onDismiss={w.dismissToast} />

      <Header
        account={w.account}
        hasWallet={w.hasWallet}
        onSepolia={w.onSepolia}
        price={w.data.price}
        onConnect={w.connect}
        onDisconnect={w.disconnect}
      />

      <main className="mt-8 flex flex-col gap-6">
        {!w.hasWallet && <Notice>MetaMask is not installed. Install it to use Campus DeFi.</Notice>}

        {w.hasWallet && w.account && !w.onSepolia && (
          <Notice
            action={
              <Btn variant="danger" onClick={w.switchToSepolia}>
                Switch to Sepolia
              </Btn>
            }
          >
            Wrong Network — Switch to Sepolia
          </Notice>
        )}

        {!w.account ? (
          <section className="border border-edge bg-card px-6 py-16 text-center">
            <Eyebrow>— No wallet connected —</Eyebrow>
            <h2 className="mt-3 font-serif text-4xl font-medium text-ink">
              Welcome to <em className="font-normal italic text-dusty">Campus DeFi</em>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-lg text-muted">
              Deposit CAMP as collateral and borrow cUSD against it. Connect your wallet to see your loan
              position.
            </p>
            {w.hasWallet && (
              <div className="mt-8">
                <Btn onClick={w.connect}>Connect Wallet</Btn>
              </div>
            )}
          </section>
        ) : (
          <>
            <Dashboard data={w.data} loading={w.loading} onRefresh={w.refresh} />
            <Actions
              account={w.account}
              data={w.data}
              actions={w.actions}
              readPosition={w.readPosition}
              busy={w.busy}
              disabled={!w.onSepolia}
            />
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-hair pt-4 text-center">
        <Eyebrow>Sepolia Testnet · Smart Contracts Course Project</Eyebrow>
      </footer>
    </div>
  );
}
