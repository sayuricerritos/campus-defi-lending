// Red requerida: Sepolia testnet.
export const SEPOLIA = {
  chainId: 11155111,
  chainIdHex: "0xaa36a7",
  name: "Sepolia",
  rpcUrl: "https://rpc.sepolia.org",
  explorer: "https://sepolia.etherscan.io",
};

export const txUrl = (hash) => `${SEPOLIA.explorer}/tx/${hash}`;

// Direcciones desplegadas en Sepolia.
export const ADDRESSES = {
  campusToken: "0xF725dF9469e898c68eC99f3bb6909f17ce48c3c0", // CAMP (colateral)
  campusUSD: "0xfcf99dCBBFA07Af659A94B6c4426832e2637D05D", // cUSD (stablecoin)
  priceOracle: "0x2424e41e7D00c06c2CA436EA9bDbA40483DA51E4", // MockPriceOracle
  lendingPool: "0xB6552C4d8aa803E5f9287435f97eA5c59bb3A95E", // LendingPool
};

// ABIs (formato humano de ethers v6).
export const CAMPUS_TOKEN_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function symbol() view returns (string)",
];

export const CAMPUS_USD_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function symbol() view returns (string)",
];

export const PRICE_ORACLE_ABI = [
  "function getPrice() view returns (uint256)",
  "function price() view returns (uint256)",
];

export const LENDING_POOL_ABI = [
  "function depositCollateral(uint256 amount) external",
  "function borrow(uint256 amount) external",
  "function repay(uint256 amount) external",
  "function withdrawCollateral(uint256 amount) external",
  "function liquidate(address borrower, uint256 repaymentAmount) external",
  "function getPosition(address user) view returns (uint256 collateral, uint256 collateralValue, uint256 debt, uint256 maximumBorrow, bool liquidatable)",
  "function isLiquidatable(address user) view returns (bool)",
  "function MAX_LTV() view returns (uint256)",
  "function LIQUIDATION_THRESHOLD() view returns (uint256)",
];
