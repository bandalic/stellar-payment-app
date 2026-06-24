import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockLoadAccount = vi.fn();
const mockSubmitTransaction = vi.fn();

vi.mock('@stellar/stellar-sdk', () => {
  const mockTransaction = {
    toEnvelope: vi.fn().mockReturnThis(),
    toXDR: vi.fn().mockReturnValue({ toString: vi.fn().mockReturnValue('base64-xdr') }),
  };
  return {
    Horizon: {
      Server: vi.fn(() => ({
        loadAccount: mockLoadAccount,
        submitTransaction: mockSubmitTransaction,
      })),
    },
    Networks: { TESTNET: 'TESTNET' },
    TransactionBuilder: vi.fn(() => ({
      addOperation: vi.fn().mockReturnThis(),
      addMemo: vi.fn().mockReturnThis(),
      setTimeout: vi.fn().mockReturnThis(),
      build: vi.fn().mockReturnValue(mockTransaction),
    })),
    BASE_FEE: '100',
    Operation: { payment: vi.fn() },
    Memo: { text: vi.fn() },
    Asset: { native: vi.fn().mockReturnValue({ type: 'native' }) },
    Account: vi.fn(),
  };
});

const mockIsConnected = vi.fn();
const mockRequestAccess = vi.fn();
const mockSignTransaction = vi.fn();

vi.mock('@stellar/freighter-api', () => ({
  isConnected: mockIsConnected,
  requestAccess: mockRequestAccess,
  signTransaction: mockSignTransaction,
}));

describe('connectWallet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return address when freighter is connected', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockRequestAccess.mockResolvedValue({ address: 'GBTEST12345678901234567890123456789012345678901234', error: undefined });
    const { connectWallet } = await import('./stellar');
    const result = await connectWallet();
    expect(result).toBe('GBTEST12345678901234567890123456789012345678901234');
  });

  it('should request access even when already connected', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockRequestAccess.mockResolvedValue({ address: 'GBTEST123', error: undefined });
    const { connectWallet } = await import('./stellar');
    await connectWallet();
    expect(mockRequestAccess).toHaveBeenCalledTimes(1);
  });

  it('should throw when freighter returns error', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: false });
    mockRequestAccess.mockResolvedValue({ address: '', error: 'User rejected' });
    const { connectWallet } = await import('./stellar');
    await expect(connectWallet()).rejects.toThrow('User rejected');
  });
});

describe('disconnectWallet', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should not throw', async () => {
    const { disconnectWallet } = await import('./stellar');
    expect(() => disconnectWallet()).not.toThrow();
  });
});

describe('getBalance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return XLM balance for a valid public key', async () => {
    mockLoadAccount.mockResolvedValue({
      balances: [{ asset_type: 'native', balance: '100.5000000' }],
    });
    const { getBalance } = await import('./stellar');
    const balance = await getBalance('GBTEST123456789');
    expect(balance).toBe('100.5000000');
  });

  it('should return 0 when no native balance', async () => {
    mockLoadAccount.mockResolvedValue({
      balances: [{ asset_type: 'credit_alphanum4', balance: '50' }],
    });
    const { getBalance } = await import('./stellar');
    const balance = await getBalance('GBTEST123456789');
    expect(balance).toBe('0.0000000');
  });

  it('should throw on invalid public key', async () => {
    mockLoadAccount.mockRejectedValue(new Error('Account not found'));
    const { getBalance } = await import('./stellar');
    await expect(getBalance('invalid')).rejects.toThrow('Account not found');
  });
});

describe('sendXLM', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should send XLM and return transaction hash', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockRequestAccess.mockResolvedValue({ address: 'GBSENDER', error: undefined });
    mockLoadAccount.mockResolvedValue({
      sequence: '123',
      balances: [{ asset_type: 'native', balance: '1000' }],
    });
    mockSignTransaction.mockResolvedValue({ signedTxXdr: 'signed-base64-xdr', error: undefined });
    mockSubmitTransaction.mockResolvedValue({ hash: 'tx-hash-123' });

    const { TransactionBuilder } = await import('@stellar/stellar-sdk');
    TransactionBuilder.fromXDR = vi.fn().mockReturnValue({});

    const { sendXLM } = await import('./stellar');
    const result = await sendXLM('GBTEST123', '10.5', 'test payment');
    expect(result).toEqual({ hash: 'tx-hash-123' });
    expect(mockSignTransaction).toHaveBeenCalledWith('base64-xdr', { networkPassphrase: 'TESTNET' });
    expect(TransactionBuilder.fromXDR).toHaveBeenCalledWith('signed-base64-xdr', 'TESTNET');
  });

  it('should throw when freighter is not connected', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: false });
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM('GBTEST123', '10.5')).rejects.toThrow('Freighter wallet not connected');
  });

  it('should throw on insufficient balance', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockRequestAccess.mockResolvedValue({ address: 'GBSENDER', error: undefined });
    mockLoadAccount.mockResolvedValue({
      sequence: '123',
      balances: [{ asset_type: 'native', balance: '5' }],
    });
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM('GBTEST123', '10.5')).rejects.toThrow('Insufficient balance');
  });

  it('should throw on sign error', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockRequestAccess.mockResolvedValue({ address: 'GBSENDER', error: undefined });
    mockLoadAccount.mockResolvedValue({
      sequence: '123',
      balances: [{ asset_type: 'native', balance: '1000' }],
    });
    mockSignTransaction.mockResolvedValue({ signedTxXdr: '', error: 'User rejected' });
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM('GBTEST123', '10.5')).rejects.toThrow('User rejected');
  });

  it('should throw on network error', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockRequestAccess.mockResolvedValue({ address: 'GBSENDER', error: undefined });
    mockLoadAccount.mockResolvedValue({
      sequence: '123',
      balances: [{ asset_type: 'native', balance: '1000' }],
    });
    mockSignTransaction.mockResolvedValue({ signedTxXdr: 'signed-base64-xdr', error: undefined });
    mockSubmitTransaction.mockRejectedValue(new Error('Invalid destination'));
    const { TransactionBuilder } = await import('@stellar/stellar-sdk');
    TransactionBuilder.fromXDR = vi.fn().mockReturnValue({});
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM('bad-address', '10.5')).rejects.toThrow('Invalid destination');
  });
});
