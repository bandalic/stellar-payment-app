import { useState, useCallback } from 'react';
import { createWalletFromSecret, getBalance, sendXLM } from '../services/stellar';

export function useStellar() {
  const [keypair, setKeypair] = useState(null);
  const [publicKey, setPublicKey] = useState(null);
  const [balance, setBalance] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const clearError = useCallback(() => setError(null), []);

  const connect = useCallback(async (secretKey) => {
    setIsLoading(true);
    setError(null);
    try {
      const { keypair: kp, publicKey: pk } = createWalletFromSecret(secretKey);
      setKeypair(kp);
      setPublicKey(pk);
      setIsConnected(true);
      const bal = await getBalance(pk);
      setBalance(bal);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setKeypair(null);
    setPublicKey(null);
    setBalance(null);
    setIsConnected(false);
    setError(null);
  }, []);

  const sendPayment = useCallback(async (destination, amount, memo) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await sendXLM(keypair, destination, amount, memo);
      const bal = await getBalance(publicKey);
      setBalance(bal);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [keypair, publicKey]);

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
