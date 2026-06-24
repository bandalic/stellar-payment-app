import React, { useState } from 'react';
import { useStellar } from './hooks/useStellar';
import WalletConnect from './components/WalletConnect';
import BalanceDisplay from './components/BalanceDisplay';
import PaymentForm from './components/PaymentForm';
import TransactionFeedback from './components/TransactionFeedback';

function App() {
  const {
    publicKey,
    balance,
    isConnected,
    isLoading,
    error,
    connect,
    connectWithFreighter,
    disconnect,
    sendPayment,
    clearError,
  } = useStellar();

  const [txResult, setTxResult] = useState(null);

  const handleSendPayment = async (destination, amount, memo) => {
    clearError();
    setTxResult(null);
    try {
      const result = await sendPayment(destination, amount, memo);
      setTxResult(result);
    } catch {
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Stellar Payment dApp</h1>
      </header>
      <main className="app-main">
        <WalletConnect
          publicKey={publicKey}
          isConnected={isConnected}
          isLoading={isLoading}
          onConnect={connect}
          onConnectFreighter={connectWithFreighter}
          onDisconnect={disconnect}
        />
        <BalanceDisplay
          balance={balance}
          isConnected={isConnected}
        />
        <PaymentForm
          isConnected={isConnected}
          isLoading={isLoading}
          onSendPayment={handleSendPayment}
        />
        <TransactionFeedback
          error={error}
          txResult={txResult}
        />
      </main>
    </div>
  );
}

export default App;
