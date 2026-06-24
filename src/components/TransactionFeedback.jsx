import React from 'react';

function TransactionFeedback({ error, txResult }) {
  if (!error && !txResult) {
    return null;
  }

  if (error) {
    return (
      <div className="feedback feedback-error">
        <p className="feedback-message">{error}</p>
      </div>
    );
  }

  return (
    <div className="feedback feedback-success">
      <p className="feedback-message">Balance sent successfully.</p>
      {txResult && (
        <p className="feedback-hash">
          Transaction ID: <span className="tx-hash">{txResult.hash}</span>
        </p>
      )}
    </div>
  );
}

export default TransactionFeedback;
