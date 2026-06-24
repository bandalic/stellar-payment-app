import React, { useState } from 'react';

function WalletConnect({ publicKey, isConnected, isLoading, onConnect, onDisconnect }) {
  const [secretKey, setSecretKey] = useState('');

  const handleConnect = () => {
    if (secretKey.trim()) {
      onConnect(secretKey.trim());
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleConnect();
    }
  };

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
      <div className="form-group">
        <label htmlFor="secretKey">Secret Key (Testnet only)</label>
        <input
          id="secretKey"
          type="password"
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="S..."
          disabled={isLoading}
        />
      </div>
      <button className="btn btn-connect" onClick={handleConnect} disabled={isLoading || !secretKey.trim()}>
        {isLoading ? 'Connecting...' : 'Connect Wallet'}
      </button>
    </div>
  );
}

export default WalletConnect;
