# Campus DeFi Lending Application

A decentralized lending dApp on the **Ethereum Sepolia testnet**. Users deposit **CAMP** tokens as collateral, borrow the **cUSD** stablecoin against them (up to 50% loan-to-value), repay, withdraw, and liquidate unsafe positions from another account.

The frontend is built with **React 18 + Vite + Tailwind CSS v4 + Ethers.js v6** and talks to four Solidity smart contracts through MetaMask.

> Final Project — *Blockchain and Decentralized Application Development*.
> A detailed write-up is in [`TECHNICAL_REPORT.md`](./TECHNICAL_REPORT.md).

---

## Features

- Live wallet, account and network detection, with a one-click **Switch to Sepolia** banner
- Real-time **CAMP/USD oracle price** in the header
- **Loan Health** gauge (current LTV against the 50% borrow limit and the 75% liquidation threshold) with `Safe` / `Warning` / `Liquidatable` status stamps
- Five action tabs:
  - **Deposit**: approves CAMP only when the allowance is too low, then deposits
  - **Borrow**: up to the available limit
  - **Repay**: pay back cUSD debt
  - **Withdraw**: only the amount that keeps the loan safe
  - **Liquidate**: enter a borrower address, preview their position, then repay their debt for CAMP plus a 5% bonus
- Transaction toasts with Sepolia Etherscan links and readable revert messages

---

## Environment Requirements

| Requirement | Version / Notes |
|---|---|
| Node.js | 18.18 or newer (20 LTS or 22 LTS recommended) |
| npm | 9 or newer (ships with Node.js) |
| Browser wallet | [MetaMask](https://metamask.io/) extension |
| Network | Ethereum Sepolia (`Chain ID 11155111` / `0xaa36a7`) |
| Test funds | Sepolia ETH for gas, from any Sepolia faucet |
| Contract tooling | [Remix IDE](https://remix.ethereum.org/) (or Hardhat/Foundry) to deploy the contracts |

Check your versions:

```bash
node -v
npm -v
```

---

## Installation

From the project folder (the one that contains `package.json`):

```bash
npm install
```

Main dependencies: `react`, `react-dom`, `ethers` (v6). Dev dependencies: `vite`, `@vitejs/plugin-react`, `tailwindcss` (v4), `@tailwindcss/vite`.

---

## Smart Contract Deployment Order

Deploy from **Account 1** (the deployer and primary borrower wallet) on Sepolia. The order matters because later contracts need the addresses of earlier ones.

| Step | Contract | Constructor input | Notes |
|---|---|---|---|
| 1 | `CampusToken.sol` (CAMP) | none | Mints the initial supply of 1,000 CAMP to the deployer |
| 2 | `CampusUSD.sol` (cUSD) | none | Stablecoin; mint/burn restricted to the lending pool once wired |
| 3 | `MockPriceOracle.sol` | initial price `2000000000000000000` | CAMP/USD price, 18 decimals ($2.00) |
| 4 | `LendingPool.sol` | CAMP address, cUSD address, oracle address | Core lending and liquidation engine |
| 5 | `CampusUSD.setLendingPool(<LendingPool address>)` | LendingPool address | **Post-deployment wiring.** Call it from the deployer. After this, only the pool can mint (`borrow`) and burn (`repay` / `liquidate`) cUSD |

Pass the `LendingPool` constructor arguments in the same order as your Solidity source (collateral token, cUSD, price oracle).

---

## Configure the Frontend (`src/contracts/config.js`)

1. Open `src/contracts/config.js`.
2. Make sure the network constants point at Sepolia (`chainId: 11155111`, `chainIdHex: "0xaa36a7"`).
3. Paste your deployed addresses into `ADDRESSES`:

   ```js
   export const ADDRESSES = {
     campusToken: "0x...", // CAMP (collateral)
     campusUSD:   "0x...", // cUSD (stablecoin)
     priceOracle: "0x...", // MockPriceOracle
     lendingPool: "0x...", // LendingPool
   };
   ```

4. Leave the ABI arrays as they are. They are minimal human-readable ABIs for exactly the functions the app calls, including `liquidate(address borrower, uint256 repaymentAmount)`.

**Addresses used in the verified submission build**

| Contract | Address | Deployment tx |
|---|---|---|
| CampusToken (CAMP) | [`0xF725dF9469e898c68eC99f3bb6909f17ce48c3c0`](https://sepolia.etherscan.io/address/0xF725dF9469e898c68eC99f3bb6909f17ce48c3c0) | [`0xf5eb…1e5e`](https://sepolia.etherscan.io/tx/0xf5eb3db69539c590f9e2dcaacb180eee1c26de179d768e9bda68db9023d11e5e) |
| CampusUSD (cUSD) | [`0xfcf99dCBBFA07Af659A94B6c4426832e2637D05D`](https://sepolia.etherscan.io/address/0xfcf99dCBBFA07Af659A94B6c4426832e2637D05D) | [`0xa722…3645`](https://sepolia.etherscan.io/tx/0xa722782a7b22f883373effe7c57039e5b5cd762bbfc156e6a479c0bd95d73645) |
| MockPriceOracle | [`0x2424e41e7D00c06c2CA436EA9bDbA40483DA51E4`](https://sepolia.etherscan.io/address/0x2424e41e7D00c06c2CA436EA9bDbA40483DA51E4) | [`0xc66c…ac2b`](https://sepolia.etherscan.io/tx/0xc66c7a7a50e3866931ba48f37c471c9076076969db7ecb11b34eee60c7f1ac2b) |
| LendingPool | [`0xB6552C4d8aa803E5f9287435f97eA5c59bb3A95E`](https://sepolia.etherscan.io/address/0xB6552C4d8aa803E5f9287435f97eA5c59bb3A95E) | [`0x0236…64fd`](https://sepolia.etherscan.io/tx/0x023682472b0e85e9f6af869e17ba1e9c80ea4bda544af20af7b3a22eba8764fd) |

The `CampusUSD.setLendingPool(...)` wiring transaction is [`0x75bf5c24b4e3388f82f08a10919e5c8a9129ca5399f5045971dc22ab0cc15a35`](https://sepolia.etherscan.io/tx/0x75bf5c24b4e3388f82f08a10919e5c8a9129ca5399f5045971dc22ab0cc15a35) (block 12,254,610).

---

## Run

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server (default <http://localhost:5173>) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build locally |

Then:

1. Open the URL printed in the terminal.
2. Click **Connect Wallet** and approve MetaMask.
3. If MetaMask is on another network, click **Switch to Sepolia**.
4. The header should show `1 CAMP = $2` (or the current oracle price) and the `SEPOLIA` stamp.

---

## Using the App

1. **Deposit**: enter an amount, click **Approve CAMP** (only if needed), then **Deposit CAMP**.
2. **Borrow**: enter an amount up to *Available to Borrow* and click **Borrow cUSD**.
3. **Repay**: pay back part or all of your cUSD debt.
4. **Withdraw**: take collateral back; the **Max** button only offers what keeps the loan safe.
5. **Liquidate**: from a *second* wallet that holds cUSD, paste the borrower's address, check the preview (`LIQUIDATABLE` / `SAFE`), enter the repay amount and click **Liquidate Position**. Self-liquidation is blocked.

To make a position liquidatable on a testnet, the oracle owner lowers the price (for example in Remix: `MockPriceOracle.setPrice(800000000000000000)` for $0.80). The app has no price control on purpose.

---

## Project Structure

```
campus-defi/
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── TECHNICAL_REPORT.md
└── src/
    ├── main.jsx                 # React entry point
    ├── App.jsx                  # Page composition, wallet gate, network banner
    ├── index.css                # Tailwind v4 import + design tokens (colors, fonts)
    ├── contracts/
    │   └── config.js            # Network, contract addresses, ABIs
    ├── hooks/
    │   └── useCampusDefi.js     # Wallet/network detection, contract reads, transaction runner
    ├── lib/
    │   └── format.js            # Amount formatting/validation, revert-message mapping
    └── components/
        ├── Header.jsx           # Masthead, oracle price, wallet and network badge
        ├── Dashboard.jsx        # Wallet balances and loan position
        ├── HealthBar.jsx        # Loan Health gauge
        ├── Actions.jsx          # Deposit / Borrow / Repay / Withdraw tabs
        ├── LiquidatePanel.jsx   # Liquidate tab with borrower position preview
        ├── Toasts.jsx           # Pending / success / error notifications
        └── ui.jsx               # Shared buttons, stamps, spinner
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm error ENOENT ... package.json` | You are in the wrong folder. `cd` into the folder that contains `package.json` and run the command again |
| "Wrong Network" banner | Click **Switch to Sepolia**, or change the network in MetaMask |
| "Could not read data from Sepolia" | The wallet is on the wrong network, or the addresses in `config.js` do not match deployed contracts |
| Deposit button disabled | Click **Approve CAMP** first; the deposit unlocks once the allowance covers the amount |
| Borrow / Withdraw rejected | The amount would break the 50% LTV rule. Lower the amount (see the **Max** button) |
| Old version still showing | Hard refresh (`Ctrl + Shift + R`) and check that the terminal port matches the browser tab |
| Fonts look plain | The serif and monospace fonts load from Google Fonts and need an internet connection |

---

## Notes

- This is a **testnet** project. Do not use mainnet funds or real private keys with it.
- The price oracle is a mock controlled by a single owner. See *Known Limitations* in the technical report.
