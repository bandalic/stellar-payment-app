import { useState, useCallback } from 'react';
import { connectWallet, disconnectWallet, getBalance, sendXLM } from '../services/stellar';

export function useStellar() {
  const [publicKey, setPublicKey] = useState(null);
  const [balance, setBalance] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const clearError = useCallback(() => setError(null), []);

  const connect = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const key = await connectWallet();
      setPublicKey(key);
      setIsConnected(true);
      const bal = await getBalance(key);
      setBalance(bal);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    disconnectWallet();
    setPublicKey(null);
    setBalance(null);
    setIsConnected(false);
    setError(null);
  }, []);

  const sendPayment = useCallback(async (destination, amount, memo) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await sendXLM(destination, amount, memo);
      const bal = await getBalance(publicKey);
      setBalance(bal);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [publicKey]);

  return {
    publicKey,
    balance,
    isConnected,
    isLoading,
    error,
    connect,
    disconnect,
    sendPayment,
    clearError,
  };
}
