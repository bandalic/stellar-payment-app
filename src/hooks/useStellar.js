import { useState, useCallback } from 'react';
import { createWalletFromSecret, connectFreighter, disconnectFreighter, getBalance, sendXLM, sendXLMFreighter } from '../services/stellar';

export function useStellar() {
  const [keypair, setKeypair] = useState(null);
  const [publicKey, setPublicKey] = useState(null);
  const [balance, setBalance] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFreighter, setIsFreighter] = useState(false);
  const [error, setError] = useState(null);

  const clearError = useCallback(() => setError(null), []);

  const connect = useCallback(async (secretKey) => {
    setIsLoading(true);
    setError(null);
    try {
      const { keypair: kp, publicKey: pk } = createWalletFromSecret(secretKey);
      setKeypair(kp);
      setPublicKey(pk);
      setIsFreighter(false);
      setIsConnected(true);
      const bal = await getBalance(pk);
      setBalance(bal);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const connectWithFreighter = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const pk = await connectFreighter();
      setKeypair(null);
      setPublicKey(pk);
      setIsFreighter(true);
      const bal = await getBalance(pk);
      setBalance(bal);
      setIsConnected(true);
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('not found')) {
        setError('Account not found on Testnet. Fund it at friendbot.stellar.org and refresh.');
      } else {
        setError(msg);
      }
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    disconnectFreighter();
    setKeypair(null);
    setPublicKey(null);
    setBalance(null);
    setIsConnected(false);
    setIsFreighter(false);
    setError(null);
  }, []);

  const sendPayment = useCallback(async (destination, amount, memo) => {
    setIsLoading(true);
    setError(null);
    try {
      let result;
      if (isFreighter) {
        result = await sendXLMFreighter(destination, amount, memo);
      } else {
        result = await sendXLM(keypair, destination, amount, memo);
      }
      const bal = await getBalance(publicKey);
      setBalance(bal);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [keypair, publicKey, isFreighter]);

  return {
    publicKey,
    balance,
    isConnected,
    isLoading,
    isFreighter,
    error,
    connect,
    connectWithFreighter,
    disconnect,
    sendPayment,
    clearError,
  };
}
