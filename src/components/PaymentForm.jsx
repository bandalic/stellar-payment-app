import React, { useState } from 'react';

function PaymentForm({ isConnected, isLoading, onSendPayment }) {
  const [destination, setDestination] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!destination || !amount) return;
    await onSendPayment(destination, amount, memo);
  };

  if (!isConnected) {
    return null;
  }

  return (
    <div className="payment-form">
      <h2>Send XLM</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="destination">Destination Address</label>
          <input
            id="destination"
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="G... or S..."
            disabled={isLoading}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="amount">Amount (XLM)</label>
          <input
            id="amount"
            type="number"
            step="0.0000001"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            disabled={isLoading}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="memo">Memo (optional)</label>
          <input
            id="memo"
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="Payment note"
            disabled={isLoading}
          />
        </div>
        <button className="btn btn-send" type="submit" disabled={isLoading}>
          {isLoading ? 'Sending...' : 'Send XLM'}
        </button>
      </form>
    </div>
  );
}

export default PaymentForm;
