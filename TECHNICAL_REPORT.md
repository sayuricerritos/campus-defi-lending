# Campus DeFi Lending Application

## Technical Report

| | |
|---|---|
| **Project Title** | Campus DeFi Lending Application |
| **Student Name** | Sayuri Perez Cerritos |
| **Student ID** | 000820940 |
| **Section** | Topics in MA/CS |
| **Repository / Submission Link** | [https://github.com/sayuricerritos/campus-defi-lending](https://github.com/sayuricerritos/campus-defi-lending) |
| **Network** | Ethereum Sepolia Testnet (Chain ID `11155111` / `0xaa36a7`) |

**Abstract.** This project implements an over-collateralized lending protocol on the Ethereum Sepolia testnet. Users lock `CAMP` tokens as collateral, borrow the protocol stablecoin `cUSD` up to a 50% loan-to-value limit, and can be liquidated by third parties when their position exceeds a 75% threshold. Four Solidity contracts provide the on-chain logic, and a React frontend gives users a ledger-style interface for the whole lifecycle: deposit, borrow, repay, withdraw and liquidate. All nine required tests were executed on Sepolia.

---

## 1. System Overview and Architecture

The application is a full-stack decentralized application with no backend server. The browser talks directly to the contracts through the user's MetaMask wallet.

```
 ┌────────────────────────────────────────────┐
 │  React 18 + Vite + Tailwind CSS v4         │
 │  Ethers.js v6 (BrowserProvider / Signer)   │
 └───────────────┬────────────────────────────┘
                 │  JSON-RPC via MetaMask (window.ethereum)
                 ▼
 ┌────────────────────────────────────────────┐
 │  Ethereum Sepolia (Chain ID 11155111)      │
 │                                            │
 │  CampusToken ◄──┐                          │
 │  (CAMP)         │                          │
 │  CampusUSD  ◄───┼── LendingPool ──► MockPriceOracle
 │  (cUSD)         │   (core engine)  (CAMP/USD)
 └────────────────────────────────────────────┘
```

**Frontend structure.** `src/App.jsx` composes the page, gates it behind a wallet connection and shows the network banner. `src/contracts/config.js` holds the network constants, the four deployed addresses and the minimal ABIs. The remaining logic is split into focused modules:

| Module | Responsibility |
|---|---|
| `src/hooks/useCampusDefi.js` | Wallet and network detection (`accountsChanged`, `chainChanged`), contract reads, a shared transaction runner that handles signing, confirmation and refresh |
| `src/lib/format.js` | Wei formatting, input validation, percentage normalization, conversion of reverts into readable messages |
| `src/components/*` | Header, Dashboard, HealthBar, Actions, LiquidatePanel, Toasts and shared UI primitives |

**User interface.** The interface is a custom editorial "ledger" design (sharp borders, serif headings, monospace figures, tactile buttons, stamp-style status tags). Its main features are:

- Live wallet and network detection, with a "Wrong Network — Switch to Sepolia" banner that calls `wallet_switchEthereumChain`.
- Real-time oracle price in the header, read from `MockPriceOracle`.
- A **Loan Health** gauge that plots the current loan-to-value ratio against the 50% borrow limit and the 75% liquidation threshold, with `Safe`, `Warning` and `Liquidatable` states.
- Five action modules in index-card tabs: **Deposit**, **Borrow**, **Repay**, **Withdraw** and **Liquidate**. The Liquidate tab previews any borrower's debt, collateral and liquidatable status before the transaction is sent.
- Pending and confirmed transaction notices with Sepolia Etherscan links, and automatic refresh of balances and positions after each confirmation.

---

## 2. Contract Responsibilities and Deployment Order

| # | Contract | Responsibility | Address (Sepolia) |
|---|---|---|---|
| 1 | `CampusToken.sol` (`CAMP`) | ERC-20 collateral token. 1,000 CAMP minted to the deployer at deployment | `0xF725dF9469e898c68eC99f3bb6909f17ce48c3c0` |
| 2 | `CampusUSD.sol` (`cUSD`) | ERC-20 protocol stablecoin. Minting and burning are restricted to the lending pool | `0xfcf99dCBBFA07Af659A94B6c4426832e2637D05D` |
| 3 | `MockPriceOracle.sol` | Owner-controlled CAMP/USD price with 18 decimals, initialized at $2.00 (`2000000000000000000`) | `0x2424e41e7D00c06c2CA436EA9bDbA40483DA51E4` |
| 4 | `LendingPool.sol` | Holds collateral, tracks debt, enforces LTV and liquidation rules, mints and burns cUSD | `0xB6552C4d8aa803E5f9287435f97eA5c59bb3A95E` |

**Test wallets.** Account 1 (deployer and borrower): `0x3d64e5ee6B913BF0Db8121127491d68A76D22EEC`. Account 2 (liquidator): `0xFF13B699011F9921255329F86e3c4B36E61491D1`.

**Deployment transactions (verified on Sepolia Etherscan).**

| Step | Action | Transaction hash | Block |
|---|---|---|---|
| 1 | Deploy `CampusToken` | [`0xf5eb3db69539c590f9e2dcaacb180eee1c26de179d768e9bda68db9023d11e5e`](https://sepolia.etherscan.io/tx/0xf5eb3db69539c590f9e2dcaacb180eee1c26de179d768e9bda68db9023d11e5e) | 12,254,028 |
| 2 | Deploy `CampusUSD` | [`0xa722782a7b22f883373effe7c57039e5b5cd762bbfc156e6a479c0bd95d73645`](https://sepolia.etherscan.io/tx/0xa722782a7b22f883373effe7c57039e5b5cd762bbfc156e6a479c0bd95d73645) | 12,254,089 |
| 3 | Deploy `MockPriceOracle` | [`0xc66c7a7a50e3866931ba48f37c471c9076076969db7ecb11b34eee60c7f1ac2b`](https://sepolia.etherscan.io/tx/0xc66c7a7a50e3866931ba48f37c471c9076076969db7ecb11b34eee60c7f1ac2b) | 12,254,144 |
| 4 | Deploy `LendingPool` | [`0x023682472b0e85e9f6af869e17ba1e9c80ea4bda544af20af7b3a22eba8764fd`](https://sepolia.etherscan.io/tx/0x023682472b0e85e9f6af869e17ba1e9c80ea4bda544af20af7b3a22eba8764fd) | 12,254,173 |
| 5 | `CampusUSD.setLendingPool(0xB6552C4d…A95E)` | [`0x75bf5c24b4e3388f82f08a10919e5c8a9129ca5399f5045971dc22ab0cc15a35`](https://sepolia.etherscan.io/tx/0x75bf5c24b4e3388f82f08a10919e5c8a9129ca5399f5045971dc22ab0cc15a35) | 12,254,610 |

The strictly increasing block numbers confirm the mandatory order: each contract was mined after the ones it depends on, and the wiring transaction came last.

**Why the order is mandatory.** The `LendingPool` constructor needs the addresses of the other three contracts (collateral token, stablecoin and price oracle), so those must exist first. This produces a circular dependency: `CampusUSD` must only obey `LendingPool`, but `LendingPool` cannot be deployed until `CampusUSD` exists. The cycle is broken by deploying `CampusUSD` without a pool and wiring it afterwards.

The final step, `CampusUSD.setLendingPool(0xB6552C4d8aa803E5f9287435f97eA5c59bb3A95E)`, is therefore required. Until it is executed, nobody can mint cUSD. Once executed, **only** the `LendingPool` may mint cUSD (on `borrow`) and burn it (on `repay` and `liquidate`). This keeps the stablecoin supply equal to outstanding debt.

---

## 3. DeFi Protocol Rules: LTV, Liquidation Threshold, Oracle Price and Liquidation Bonus

| Parameter | Value | Meaning |
|---|---|---|
| Oracle price $P$ | $2.00 at deployment | USD value of 1 CAMP, scaled by $10^{18}$ |
| `MAX_LTV` | 50% | Maximum debt as a share of collateral value |
| `LIQUIDATION_THRESHOLD` | 75% | Above this ratio the position can be liquidated |
| `LIQUIDATION_BONUS` | 5% | Extra collateral paid to the liquidator |

**Collateral valuation.** With the oracle price $P$ expressed in 18 decimals:

$$\text{collateralValue (USD)} = \frac{\text{collateral} \times P}{10^{18}}$$

**Borrowing limit.** Debt is capped at half of the collateral value:

$$\text{maxBorrow} = \text{collateralValue} \times 0.50$$

`borrow()` and `withdrawCollateral()` both revert if the resulting debt would exceed this limit.

**Liquidation condition.** A position becomes eligible for liquidation (`isLiquidatable == true`) when

$$\text{debt} > 0.75 \times \text{collateralValue}$$

**Liquidation bonus.** A liquidator repays part of the borrower's debt in cUSD and receives the equivalent value in CAMP plus 5%:

$$\text{seizedCollateral} = \frac{\text{repaymentAmount} \times 1.05 \times 10^{18}}{P}$$

**Worked example (Test 9).** After the oracle price drops to $0.80, repaying 25 cUSD seizes

$$\frac{25 \times 1.05}{0.80} = 32.8125 \text{ CAMP}$$

The borrower's collateral falls from 80 CAMP to 47.1875 CAMP and the debt from 50 cUSD to 25 cUSD. The liquidator earns $32.8125 \times 0.80 = \$26.25$ of collateral for $25 of cUSD, a 5% margin.

In the frontend, `MAX_LTV` and `LIQUIDATION_THRESHOLD` are read from the contract and normalized (the app accepts percent, basis-point or 18-decimal encodings), so the Loan Health gauge always reflects on-chain values.

---

## 4. Security Controls and Known Limitations

### Security controls

- **Access control.** `MockPriceOracle` uses `Ownable`, so only the owner can call `setPrice`. `CampusUSD` uses an `onlyLendingPool` modifier, so only the pool can mint or burn cUSD.
- **Reentrancy protection.** State-changing functions in `LendingPool` use `ReentrancyGuard` (`nonReentrant`).
- **Safe token transfers.** Collateral movements use OpenZeppelin `SafeERC20`.
- **Solvency invariants.** `borrow()` and `withdrawCollateral()` check the 50% LTV rule after the change and revert otherwise, so users cannot create undercollateralized debt.
- **Liquidation safeguards.** `liquidate()` rejects healthy positions and self-liquidation. The frontend repeats these checks (it blocks the connected wallet's own address and shows the borrower's status before submission) to avoid wasting gas.

### Known limitations

- **Centralized oracle.** `MockPriceOracle` is controlled by a single owner. A compromised key or a dishonest owner could set any price and force liquidations or enable undercollateralized borrowing.
- **No interest accrual.** Debt does not grow over time, so lenders earn no yield and borrowing has no time cost.
- **No market peg for cUSD.** There is no AMM or liquidity pool, so cUSD is only "worth" $1 by convention. Nothing in the system defends its peg.
- **Single collateral asset and testnet scope.** The protocol supports only CAMP and has not been formally audited.

---

## 5. Testing Results with Evidence (All 9 Required Tests on Sepolia)

All tests were run on Ethereum Sepolia with Account 1 as borrower and Account 2 as liquidator.

| # | Test | Input / Action | Expected | Actual result | Evidence |
|---|---|---|---|---|---|
| 1 | Connect wallet on Sepolia | Connect MetaMask `0x3d64…2EEC` to Chain ID 11155111 | Network badge, address and live balances appear | Verified in the React UI | **Figure 1** (Wallet & UI) |
| 2 | Approve and deposit CAMP | Approve `LendingPool` on `CampusToken`; deposit `100 CAMP` (`100000000000000000000`) | Collateral = 100 CAMP ($200) | Collateral = 100 CAMP ($200) | Approve: [`0x47b9…a3ea`](https://sepolia.etherscan.io/tx/0x47b947e3f88e222aeca1aedc2c1aa0d246d33ce3719d7822c8bb19bf3c8ea3ea); deposit: [`0x08e1…961a`](https://sepolia.etherscan.io/tx/0x08e1fb9299cd2f52c757f6466ccc6a2b80f205576aae35a913587cf1995d961a) |
| 3 | Borrow within 50% LTV | Borrow `80 cUSD` (`80000000000000000000`); limit is $100 | Success; debt and cUSD balance = 80 | Debt and wallet cUSD = 80 | Borrow: [`0x5ceb…511c`](https://sepolia.etherscan.io/tx/0x5cebf1f6deafa6358d88bd28e7b9224947fde6f64c3cf0f15879e7fccc1a511c) |
| 4 | Attempt to overborrow | Borrow 30 more cUSD (total 110 > $100 limit) | Revert | Reverted during gas estimation; pool solvency protected | **Figure 2** (Overborrow revert) |
| 5 | Repay part of the debt | Repay `30 cUSD` (`30000000000000000000`) | Debt 80 → 50 cUSD | Debt = 50 cUSD | Tx hash in register below |
| 6 | Attempt unsafe withdrawal | Withdraw `60 CAMP` (leaves 40 CAMP = $80; limit $40 < debt 50) | Revert | Reverted with `"Withdrawal would make loan unsafe"` | **Figure 3** (Unsafe withdrawal revert) |
| 7 | Make a safe withdrawal | Withdraw `20 CAMP` (`20000000000000000000`) | Collateral 80 CAMP ($160); loan stays safe | Collateral = 80 CAMP ($160) | Tx hash in register below |
| 8 | Lower the oracle price | `MockPriceOracle.setPrice(800000000000000000)` ($0.80) | Value $160 → $64; LTV 78.125% > 75%; `isLiquidatable(Account 1) = true` | Value = $64; LTV = 78.125%; `isLiquidatable = true` | **Figure 4** (isLiquidatable = true) & Tx [0x613e…7d62](https://sepolia.etherscan.io/tx/0x613e7b58ba2af5f0843c8149c634d2973bc4a916667d05cd7d10dfc07b047d62) |
| 9 | Liquidate from another account | Send 30 cUSD to Account 2; Account 2 calls `liquidate(Account 1, 25 cUSD)` | Burn 25 cUSD from Account 2; debt 50 → 25; Account 2 receives 32.8125 CAMP; Account 1 keeps 47.1875 CAMP | As expected; Account 1 collateral = $94.375 at the restored $2.00 price | **Figures 5 & 6**; Setup [0xe609…1c0e](https://sepolia.etherscan.io/tx/0xe6091a41066dd885ea04bb7161c1883aeaaeae368ca490f5fa856cb9fa9c1c0e) & Liquidate [0x8b84…ff22f](https://sepolia.etherscan.io/tx/0x8b84d1d3c4e42b84b324f7ffb9babb7ea71aea26b22dd885a6eebd96abdff22f) |

### Position trajectory

| After step | Collateral (CAMP) | Oracle price | Collateral value | Debt (cUSD) | LTV |
|---|---|---|---|---|---|
| Test 2 | 100 | $2.00 | $200 | 0 | 0% |
| Test 3 | 100 | $2.00 | $200 | 80 | 40.0% |
| Test 5 | 100 | $2.00 | $200 | 50 | 25.0% |
| Test 7 | 80 | $2.00 | $160 | 50 | 31.25% |
| Test 8 | 80 | $0.80 | $64 | 50 | **78.125% (liquidatable)** |
| Test 9 | 47.1875 | $0.80 | $37.75 | 25 | 66.2% (safe again) |
| Test 9, price restored ([`0x0e92…2a0c`](https://sepolia.etherscan.io/tx/0x0e92552914ccea31679d9339bb08bc5f17b49d9d262ba1d4bed0545f90d32a0c)) | 47.1875 | $2.00 | $94.375 | 25 | 26.5% |

Tests 4 and 6 reverted and left the position unchanged.

### Transaction hash register

| Test | Action | Transaction hash | Block |
|---|---|---|---|
| 2 | `CampusToken.approve` (LendingPool) | [`0x47b947e3f88e222aeca1aedc2c1aa0d246d33ce3719d7822c8bb19bf3c8ea3ea`](https://sepolia.etherscan.io/tx/0x47b947e3f88e222aeca1aedc2c1aa0d246d33ce3719d7822c8bb19bf3c8ea3ea) | 12,254,626 |
| 2 | `LendingPool.depositCollateral` (100 CAMP) | [`0x08e1fb9299cd2f52c757f6466ccc6a2b80f205576aae35a913587cf1995d961a`](https://sepolia.etherscan.io/tx/0x08e1fb9299cd2f52c757f6466ccc6a2b80f205576aae35a913587cf1995d961a) | 12,254,636 |
| 3 | `LendingPool.borrow` (80 cUSD) | [`0x5cebf1f6deafa6358d88bd28e7b9224947fde6f64c3cf0f15879e7fccc1a511c`](https://sepolia.etherscan.io/tx/0x5cebf1f6deafa6358d88bd28e7b9224947fde6f64c3cf0f15879e7fccc1a511c) | 12,254,651 |
| 5 | Repay 30 cUSD | [`0x656f014a621d1a96f4dc11246622d7358d3a640b6dad6f8fbc3d48f29f803d17`](https://sepolia.etherscan.io/tx/0x656f014a621d1a96f4dc11246622d7358d3a640b6dad6f8fbc3d48f29f803d17) | 12,254,657 |
| 7 | Withdraw 20 CAMP | [`0x8f0395438ed10705708fbfcf9b7649997091d0f4f3ab8d2f8cea888fee2b683a`](https://sepolia.etherscan.io/tx/0x8f0395438ed10705708fbfcf9b7649997091d0f4f3ab8d2f8cea888fee2b683a) | 12,254,672 |
| 8 | `MockPriceOracle.setPrice` ($0.80) | [`0x613e7b58ba2af5f0843c8149c634d2973bc4a916667d05cd7d10dfc07b047d62`](https://sepolia.etherscan.io/tx/0x613e7b58ba2af5f0843c8149c634d2973bc4a916667d05cd7d10dfc07b047d62) | 12,254,680 |
| 9 (setup) | `Transfer` 30 cUSD to Account 2 | [`0xe6091a41066dd885ea04bb7161c1883aeaaeae368ca490f5fa856cb9fa9c1c0e`](https://sepolia.etherscan.io/tx/0xe6091a41066dd885ea04bb7161c1883aeaaeae368ca490f5fa856cb9fa9c1c0e) | 12,254,709 |
| 9 | `LendingPool.liquidate` (Account 1, 25 cUSD) | [`0x8b84d1d3c4e42b84b324f7ffb9babb7ea71aea26b22dd885a6eebd96abdff22f`](https://sepolia.etherscan.io/tx/0x8b84d1d3c4e42b84b324f7ffb9babb7ea71aea26b22dd885a6eebd96abdff22f) | 12,254,744 |
| 9 (after) | `MockPriceOracle.setPrice` (restored to $2.00) | [`0x0e92552914ccea31679d9339bb08bc5f17b49d9d262ba1d4bed0545f90d32a0c`](https://sepolia.etherscan.io/tx/0x0e92552914ccea31679d9339bb08bc5f17b49d9d262ba1d4bed0545f90d32a0c) | 12,254,751 |

Tests 4 and 6 reverted during gas estimation, so no transaction was mined. Their evidence is Figures 2 and 3 below. Block numbers are increasing across the whole sequence (12,254,626 → 12,254,751), which matches the order in which the tests were executed.

### Visual Test Evidence

![Figure 1](screenshots/test1_frontend_sepolia_connected.png)\
*Figure 1. Test 1: React frontend connected to Sepolia, showing wallet balances, loan position and Safe status.*

![Figure 2](screenshots/test4_overborrow_revert.png)\
*Figure 2. Test 4: Remix gas estimation fails with "Insufficient collateral" for the overborrow attempt.*

![Figure 3](screenshots/test6_unsafe_withdrawal_revert.png)\
*Figure 3. Test 6: Remix gas estimation fails with "Withdrawal would make loan unsafe" for the 60 CAMP withdrawal.*

![Figure 4](screenshots/test8_oracle_price_drop_liquidatable.png)\
*Figure 4. Test 8: Oracle price lowered to $0.80 via setPrice (MetaMask request), making the position liquidatable.*

![Figure 5](screenshots/test9_liquidation_account2_metamask.png)\
*Figure 5. Test 9: Account 2 confirms liquidate(Account 1, 25 cUSD) in MetaMask (-25 cUSD, +32.8125 CAMP).*

![Figure 6](screenshots/test9_frontend_liquidate_tab.png)\
*Figure 6. Test 9: The Liquidate tab of the React frontend.*

---

## 6. One Challenge Encountered and How It Was Resolved

**Challenge.** Two frontend problems were closely related. First, ERC-20 tokens require an `approve()` call before a contract can pull them with `transferFrom`, so `depositCollateral()` fails if the allowance is too low. A single "Deposit" button therefore produced confusing failures for first-time users. Second, when a transaction reverted, the raw EVM/RPC error (for example `execution reverted: "Withdrawal would make loan unsafe"`) was wrapped in long technical text and was unreadable in the interface.

**Resolution.** The allowance is now read from `CampusToken.allowance(user, LendingPool)` each time the data refreshes. The Deposit tab compares it with the entered amount and shows **Approve CAMP** only when the allowance is lower, keeping **Deposit** disabled until the approval has been confirmed. For errors, a `friendlyError()` helper in `src/lib/format.js` inspects the error code, `reason` and `shortMessage` and maps them to short messages: wallet rejections, insufficient gas funds, `"Withdrawal would make loan unsafe"`, `"Position is not liquidatable"`, over-borrowing and missing allowance. Unknown reverts fall back to an action-specific message. Both fixes are orchestrated from `App.jsx` through the `Actions` component and the transaction runner in `useCampusDefi.js`, and they removed the confusion without changing any contract.

---

## 7. Two Realistic Improvements for Future Work

1. **Decentralized Chainlink price feed.** Replace `MockPriceOracle` with a Chainlink `AggregatorV3Interface` feed. The pool should validate the answer with `latestRoundData()`: a positive price, a recent `updatedAt` (heartbeat or staleness check), and a complete round. This removes the single-owner price-manipulation risk described in Section 4.
2. **Dynamic utilization-based interest rate model.** Add block-timestamp interest accrual so that cUSD debt grows with pool utilization, for example through a borrow index updated on every interaction. Interest would create sustainable yield for liquidity providers and give borrowers an incentive to repay.

---

## 8. References and Disclosure of AI Assistance

### References

1. Antonopoulos, A. M., & Wood, G. (2018). *Mastering Ethereum: Building Smart Contracts and DApps*. O'Reilly Media.
2. OpenZeppelin. *OpenZeppelin Contracts v5 Documentation*. <https://docs.openzeppelin.com/contracts/5.x/>
3. Ethereum Foundation. *Networks: Sepolia Testnet*. <https://ethereum.org/en/developers/docs/networks/>
4. Ethers.js. *Ethers.js v6 Documentation*. <https://docs.ethers.org/v6/>
5. Vite. *Vite Guide*. <https://vite.dev/guide/>
6. Tailwind CSS. *Tailwind CSS v4 Documentation*. <https://tailwindcss.com/docs>

### AI Assistance Disclosure

Gemini and Claude were used as assistants during this project: for Remix test-verification workflows, for scaffolding the React and Ethers.js v6 frontend, for the editorial interface styling, and for structuring this report. All smart contract deployments, Sepolia transactions and end-to-end validations described here were executed and verified directly by the author.
