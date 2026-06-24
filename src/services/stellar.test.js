import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockLoadAccount = vi.fn();
const mockSubmitTransaction = vi.fn();
const mockSign = vi.fn();

vi.mock('@stellar/stellar-sdk', () => {
  const mockTransaction = {
    toEnvelope: vi.fn().mockReturnThis(),
    toXDR: vi.fn().mockReturnValue({ toString: vi.fn().mockReturnValue('base64-xdr') }),
    sign: mockSign,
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
    Keypair: {
      fromSecret: vi.fn(),
    },
  };
});

describe('createWalletFromSecret', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return keypair and publicKey from secret', async () => {
    const mockKeypair = {
      publicKey: vi.fn().mockReturnValue('GBPUBLICKEY'),
    };
    const { Keypair } = await import('@stellar/stellar-sdk');
    Keypair.fromSecret.mockReturnValue(mockKeypair);

    const { createWalletFromSecret } = await import('./stellar');
    const result = createWalletFromSecret('Ssecret123');
    expect(result.publicKey).toBe('GBPUBLICKEY');
    expect(result.keypair).toBe(mockKeypair);
    expect(Keypair.fromSecret).toHaveBeenCalledWith('Ssecret123');
  });

  it('should throw on invalid secret', async () => {
    const { Keypair } = await import('@stellar/stellar-sdk');
    Keypair.fromSecret.mockImplementation(() => { throw new Error('Invalid secret'); });
    const { createWalletFromSecret } = await import('./stellar');
    expect(() => createWalletFromSecret('bad')).toThrow('Invalid secret');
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
    const mockKeypair = {
      publicKey: vi.fn().mockReturnValue('GBSENDER'),
    };
    mockLoadAccount.mockResolvedValue({
      sequence: '123',
      balances: [{ asset_type: 'native', balance: '1000' }],
    });
    mockSubmitTransaction.mockResolvedValue({ hash: 'tx-hash-123' });

    const { sendXLM } = await import('./stellar');
    const result = await sendXLM(mockKeypair, 'GBTEST123', '10.5', 'test payment');
    expect(result).toEqual({ hash: 'tx-hash-123' });
    expect(mockSign).toHaveBeenCalledWith(mockKeypair);
  });

  it('should throw on insufficient balance', async () => {
    const mockKeypair = {
      publicKey: vi.fn().mockReturnValue('GBSENDER'),
    };
    mockLoadAccount.mockResolvedValue({
      sequence: '123',
      balances: [{ asset_type: 'native', balance: '5' }],
    });
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM(mockKeypair, 'GBTEST123', '10.5')).rejects.toThrow('Insufficient balance');
  });

  it('should throw on network error', async () => {
    const mockKeypair = {
      publicKey: vi.fn().mockReturnValue('GBSENDER'),
    };
    mockLoadAccount.mockResolvedValue({
      sequence: '123',
      balances: [{ asset_type: 'native', balance: '1000' }],
    });
    mockSubmitTransaction.mockRejectedValue(new Error('Invalid destination'));
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM(mockKeypair, 'bad-address', '10.5')).rejects.toThrow('Invalid destination');
  });
});
