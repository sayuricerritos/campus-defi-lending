import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserProvider, Contract } from "ethers";
import {
  ADDRESSES,
  CAMPUS_TOKEN_ABI,
  CAMPUS_USD_ABI,
  LENDING_POOL_ABI,
  PRICE_ORACLE_ABI,
  SEPOLIA,
} from "../contracts/config";
import { friendlyError, normalizePercent } from "../lib/format";

const DISCONNECT_FLAG = "campus-defi:disconnected";

const EMPTY = {
  camp: 0n,
  cusd: 0n,
  price: 0n,
  allowance: 0n,
  collateral: 0n,
  collateralValue: 0n,
  debt: 0n,
  maxBorrow: 0n,
  liquidatable: false,
  maxLtv: 50,
  liqThreshold: 75,
};

const getProvider = () => (window.ethereum ? new BrowserProvider(window.ethereum) : null);

async function readPrice(oracle) {
  try {
    return await oracle.getPrice();
  } catch {
    try {
      return await oracle.price();
    } catch {
      return 0n;
    }
  }
}

async function readOptional(fn) {
  try {
    return await fn();
  } catch {
    return null;
  }
}

export function useCampusDefi() {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [toasts, setToasts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);

  const toastId = useRef(0);
  const accountRef = useRef("");
  accountRef.current = account;

  const hasWallet = typeof window !== "undefined" && !!window.ethereum;
  const onSepolia = chainId === SEPOLIA.chainId;

  // ---------------------------------------------------------------- toasts
  const dismissToast = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const pushToast = useCallback((toast) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, ...toast }]);
    return id;
  }, []);

  const updateToast = useCallback(
    (id, patch) => {
      setToasts((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x)));
      if (patch.type && patch.type !== "pending") {
        setTimeout(() => dismissToast(id), 10000);
      }
    },
    [dismissToast]
  );

  // ------------------------------------------------------------- lectura
  const refresh = useCallback(async () => {
    const provider = getProvider();
    if (!provider) return;
    setLoading(true);
    try {
      const user = accountRef.current;
      const oracle = new Contract(ADDRESSES.priceOracle, PRICE_ORACLE_ABI, provider);
      const pool = new Contract(ADDRESSES.lendingPool, LENDING_POOL_ABI, provider);

      const [price, maxLtvRaw, liqRaw] = await Promise.all([
        readPrice(oracle),
        readOptional(() => pool.MAX_LTV()),
        readOptional(() => pool.LIQUIDATION_THRESHOLD()),
      ]);

      const next = {
        ...EMPTY,
        price,
        maxLtv: normalizePercent(maxLtvRaw, 50),
        liqThreshold: normalizePercent(liqRaw, 75),
      };

      if (user) {
        const camp = new Contract(ADDRESSES.campusToken, CAMPUS_TOKEN_ABI, provider);
        const cusd = new Contract(ADDRESSES.campusUSD, CAMPUS_USD_ABI, provider);
        const [campBal, cusdBal, allowance, pos] = await Promise.all([
          camp.balanceOf(user),
          cusd.balanceOf(user),
          camp.allowance(user, ADDRESSES.lendingPool),
          pool.getPosition(user),
        ]);
        next.camp = campBal;
        next.cusd = cusdBal;
        next.allowance = allowance;
        next.collateral = pos[0];
        next.collateralValue = pos[1];
        next.debt = pos[2];
        next.maxBorrow = pos[3];
        next.liquidatable = pos[4];
      }
      setData(next);
    } catch (err) {
      console.error(err);
      pushToast({ type: "error", title: "Could not read data from Sepolia." });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  // ------------------------------------------------------------ conexión
  const connect = useCallback(async () => {
    if (!window.ethereum) {
      pushToast({ type: "error", title: "MetaMask is not installed." });
      return;
    }
    try {
      localStorage.removeItem(DISCONNECT_FLAG);
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const chain = await window.ethereum.request({ method: "eth_chainId" });
      setChainId(parseInt(chain, 16));
      setAccount(accounts[0] || "");
    } catch (err) {
      pushToast({ type: "error", title: friendlyError(err, "connect") });
    }
  }, [pushToast]);

  const disconnect = useCallback(async () => {
    try {
      localStorage.setItem(DISCONNECT_FLAG, "1");
    } catch {
      /* sin storage */
    }
    try {
      await window.ethereum?.request({
        method: "wallet_revokePermissions",
        params: [{ eth_accounts: {} }],
      });
    } catch {
      /* no soportado: basta con limpiar el estado */
    }
    setAccount("");
    setData((d) => ({ ...EMPTY, price: d.price, maxLtv: d.maxLtv, liqThreshold: d.liqThreshold }));
  }, []);

  const switchToSepolia = useCallback(async () => {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA.chainIdHex }],
      });
    } catch (err) {
      if (err?.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: SEPOLIA.chainIdHex,
                chainName: "Sepolia",
                nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
                rpcUrls: [SEPOLIA.rpcUrl],
                blockExplorerUrls: [SEPOLIA.explorer],
              },
            ],
          });
        } catch (e) {
          pushToast({ type: "error", title: friendlyError(e, "connect") });
        }
      } else {
        pushToast({ type: "error", title: friendlyError(err, "connect") });
      }
    }
  }, [pushToast]);

  // Detecta wallet, cuenta y red al cargar + escucha cambios.
  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;

    let alive = true;
    (async () => {
      try {
        const chain = await eth.request({ method: "eth_chainId" });
        if (!alive) return;
        setChainId(parseInt(chain, 16));
        if (localStorage.getItem(DISCONNECT_FLAG)) return;
        const accounts = await eth.request({ method: "eth_accounts" });
        if (alive && accounts[0]) setAccount(accounts[0]);
      } catch {
        /* ignorar */
      }
    })();

    const onAccounts = (accounts) => setAccount(accounts[0] || "");
    const onChain = (chain) => setChainId(parseInt(chain, 16));
    eth.on?.("accountsChanged", onAccounts);
    eth.on?.("chainChanged", onChain);
    return () => {
      alive = false;
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, []);

  // Recarga datos cuando cambian la cuenta o la red.
  useEffect(() => {
    if (onSepolia) refresh();
  }, [account, onSepolia, refresh]);

  // ------------------------------------------------------- transacciones
  const runTx = useCallback(
    async ({ action, title, send }) => {
      if (busy) return false;
      setBusy(true);
      const id = pushToast({
        type: "pending",
        title: "Confirm in your wallet",
        detail: title,
      });
      try {
        const provider = getProvider();
        const signer = await provider.getSigner();
        const tx = await send(signer);
        updateToast(id, { title: "Confirming on Sepolia…", hash: tx.hash });
        await tx.wait();
        updateToast(id, { type: "success", title: `${title}: confirmed`, detail: undefined, hash: tx.hash });
        await refresh();
        return true;
      } catch (err) {
        console.error(err);
        updateToast(id, {
          type: "error",
          title: friendlyError(err, action),
          detail: undefined,
          hash: err?.receipt?.hash || err?.transaction?.hash,
        });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, pushToast, updateToast, refresh]
  );

  const approve = (amount) =>
    runTx({
      action: "approve",
      title: "Approve CAMP",
      send: (s) =>
        new Contract(ADDRESSES.campusToken, CAMPUS_TOKEN_ABI, s).approve(ADDRESSES.lendingPool, amount),
    });

  const deposit = (amount) =>
    runTx({
      action: "deposit",
      title: "Collateral deposit",
      send: (s) => new Contract(ADDRESSES.lendingPool, LENDING_POOL_ABI, s).depositCollateral(amount),
    });

  const borrow = (amount) =>
    runTx({
      action: "borrow",
      title: "cUSD borrow",
      send: (s) => new Contract(ADDRESSES.lendingPool, LENDING_POOL_ABI, s).borrow(amount),
    });

  const repay = (amount) =>
    runTx({
      action: "repay",
      title: "Debt repayment",
      send: (s) => new Contract(ADDRESSES.lendingPool, LENDING_POOL_ABI, s).repay(amount),
    });

  const withdraw = (amount) =>
    runTx({
      action: "withdraw",
      title: "Collateral withdrawal",
      send: (s) => new Contract(ADDRESSES.lendingPool, LENDING_POOL_ABI, s).withdrawCollateral(amount),
    });

  const liquidate = (borrower, amount) =>
    runTx({
      action: "liquidate",
      title: "Liquidation",
      send: (s) => new Contract(ADDRESSES.lendingPool, LENDING_POOL_ABI, s).liquidate(borrower, amount),
    });

  // Read-only: any borrower's position (used by the Liquidate tab preview).
  const readPosition = useCallback(async (borrower) => {
    const provider = getProvider();
    const pool = new Contract(ADDRESSES.lendingPool, LENDING_POOL_ABI, provider);
    const pos = await pool.getPosition(borrower);
    return {
      collateral: pos[0],
      collateralValue: pos[1],
      debt: pos[2],
      maxBorrow: pos[3],
      liquidatable: pos[4],
    };
  }, []);

  // ------------------------------------------------------------- derivados
  const available = data.maxBorrow > data.debt ? data.maxBorrow - data.debt : 0n;

  // Máximo retirable manteniendo la deuda dentro del LTV permitido.
  let withdrawable = data.collateral;
  if (data.debt > 0n && data.price > 0n) {
    const ltvBps = BigInt(Math.round(data.maxLtv * 100));
    const requiredValue = (data.debt * 10000n) / ltvBps;
    const requiredCollateral = (requiredValue * 10n ** 18n) / data.price + 1n;
    withdrawable = data.collateral > requiredCollateral ? data.collateral - requiredCollateral : 0n;
  }

  return {
    account,
    chainId,
    hasWallet,
    onSepolia,
    data: { ...data, available, withdrawable },
    toasts,
    busy,
    loading,
    connect,
    disconnect,
    switchToSepolia,
    refresh,
    dismissToast,
    readPosition,
    actions: { approve, deposit, borrow, repay, withdraw, liquidate },
  };
}
