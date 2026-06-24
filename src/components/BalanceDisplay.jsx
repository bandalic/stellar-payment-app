import React from 'react';

function BalanceDisplay({ balance, isConnected }) {
  if (!isConnected) {
    return null;
  }

  return (
    <div className="balance-display">
      <h2>Balance</h2>
      <p className="balance-amount">
        {balance !== null ? `${parseFloat(balance).toFixed(7)} XLM` : 'Loading...'}
      </p>
    </div>
  );
}

export default BalanceDisplay;
