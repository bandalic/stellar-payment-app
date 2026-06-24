import React, { useState } from 'react';

function WalletConnect({ publicKey, isConnected, isLoading, onConnect, onConnectFreighter, onDisconnect }) {
  const [secretKey, setSecretKey] = useState('');
  const [showSecretInput, setShowSecretInput] = useState(false);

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

  if (showSecretInput) {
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
        <button className="btn btn-back" onClick={() => setShowSecretInput(false)} disabled={isLoading}>
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="wallet-connect">
      <button className="btn btn-freighter" onClick={onConnectFreighter} disabled={isLoading}>
        {isLoading ? 'Connecting...' : 'Connect Freighter Wallet'}
      </button>
      <div className="divider">
        <span>or</span>
      </div>
      <button className="btn btn-secret" onClick={() => setShowSecretInput(true)} disabled={isLoading}>
        Connect with Secret Key
      </button>
    </div>
  );
}

export default WalletConnect;
