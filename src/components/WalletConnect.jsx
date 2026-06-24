import React from 'react';

function WalletConnect({ publicKey, isConnected, isLoading, onConnect, onDisconnect }) {
  if (isConnected && publicKey) {
    return (
      <div className="wallet-connected">
        <p className="wallet-address">
          <span className="label">Connected:</span>
          <span className="address">{publicKey}</span>
        </p>
        <button className="btn btn-disconnect" onClick={onDisconnect} disabled={isLoading}>
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="wallet-connect">
      <button className="btn btn-connect" onClick={onConnect} disabled={isLoading}>
        {isLoading ? 'Connecting...' : 'Connect Freighter Wallet'}
      </button>
    </div>
  );
}

export default WalletConnect;
