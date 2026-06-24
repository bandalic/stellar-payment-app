import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockLoadAccount = vi.fn();
const mockSubmitTransaction = vi.fn();
const mockSign = vi.fn();

const mockTransaction = {
  toEnvelope: vi.fn().mockReturnThis(),
  toXDR: vi.fn().mockReturnValue({ toString: vi.fn().mockReturnValue('base64-xdr') }),
  sign: mockSign,
};

vi.mock('@stellar/stellar-sdk', () => ({
  Horizon: {
    Server: vi.fn(() => ({
      loadAccount: mockLoadAccount,
      submitTransaction: mockSubmitTransaction,
    })),
  },
  Networks: { TESTNET: 'TESTNET' },
  TransactionBuilder: Object.assign(
    vi.fn(() => ({
      addOperation: vi.fn().mockReturnThis(),
      addMemo: vi.fn().mockReturnThis(),
      setTimeout: vi.fn().mockReturnThis(),
      build: vi.fn().mockReturnValue(mockTransaction),
    })),
    { fromXDR: vi.fn() }
  ),
  BASE_FEE: '100',
  Operation: { payment: vi.fn() },
  Memo: { text: vi.fn() },
  Asset: { native: vi.fn().mockReturnValue({ type: 'native' }) },
  Account: vi.fn(),
  Keypair: { fromSecret: vi.fn() },
}));

describe('createWalletFromSecret', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should return keypair and publicKey', async () => {
    const { Keypair } = await import('@stellar/stellar-sdk');
    const mockKeypair = { publicKey: vi.fn().mockReturnValue('GBPUBLIC') };
    Keypair.fromSecret.mockReturnValue(mockKeypair);

    const { createWalletFromSecret } = await import('./stellar');
    const result = createWalletFromSecret('Ssecret');
    expect(result.publicKey).toBe('GBPUBLIC');
    expect(result.keypair).toBe(mockKeypair);
  });

  it('should throw on invalid secret', async () => {
    const { Keypair } = await import('@stellar/stellar-sdk');
    Keypair.fromSecret.mockImplementation(() => { throw new Error('Invalid secret'); });
    const { createWalletFromSecret } = await import('./stellar');
    expect(() => createWalletFromSecret('bad')).toThrow('Invalid secret');
  });
});

describe('connectFreighter', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should return publicKey when freighter is connected', async () => {
    global.window = { freighter: { isConnected: vi.fn().mockResolvedValue({ isConnected: true }), getPublicKey: vi.fn().mockResolvedValue('GBPUBLIC') } };
    const { connectFreighter } = await import('./stellar');
    const result = await connectFreighter();
    expect(result).toBe('GBPUBLIC');
  });

  it('should throw when freighter not installed', async () => {
    delete global.window?.freighter;
    const { connectFreighter } = await import('./stellar');
    await expect(connectFreighter()).rejects.toThrow('Freighter wallet not found');
  });

  it('should throw when freighter is locked', async () => {
    global.window = { freighter: { isConnected: vi.fn().mockResolvedValue({ isConnected: false }) } };
    const { connectFreighter } = await import('./stellar');
    await expect(connectFreighter()).rejects.toThrow('Freighter wallet is locked');
  });
});

describe('getBalance', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should return XLM balance', async () => {
    mockLoadAccount.mockResolvedValue({ balances: [{ asset_type: 'native', balance: '100.5' }] });
    const { getBalance } = await import('./stellar');
    expect(await getBalance('G')).toBe('100.5');
  });

  it('should return 0 when no native balance', async () => {
    mockLoadAccount.mockResolvedValue({ balances: [] });
    const { getBalance } = await import('./stellar');
    expect(await getBalance('G')).toBe('0.0000000');
  });
});

describe('sendXLM', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should send and return hash', async () => {
    const kp = { publicKey: vi.fn().mockReturnValue('GSENDER') };
    mockLoadAccount.mockResolvedValue({ sequence: '1', balances: [{ asset_type: 'native', balance: '100' }] });
    mockSubmitTransaction.mockResolvedValue({ hash: 'tx123' });
    const { sendXLM } = await import('./stellar');
    const result = await sendXLM(kp, 'GDEST', '10');
    expect(result).toEqual({ hash: 'tx123' });
    expect(mockSign).toHaveBeenCalledWith(kp);
  });

  it('should throw on insufficient balance', async () => {
    const kp = { publicKey: vi.fn().mockReturnValue('GSENDER') };
    mockLoadAccount.mockResolvedValue({ sequence: '1', balances: [{ asset_type: 'native', balance: '5' }] });
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM(kp, 'GDEST', '10')).rejects.toThrow('Insufficient balance');
  });
});

describe('sendXLMFreighter', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should send and return hash', async () => {
    global.window = { freighter: { getPublicKey: vi.fn().mockResolvedValue('GSENDER'), signTransaction: vi.fn().mockResolvedValue('signed-xdr') } };
    mockLoadAccount.mockResolvedValue({ sequence: '1', balances: [{ asset_type: 'native', balance: '100' }] });
    mockSubmitTransaction.mockResolvedValue({ hash: 'tx123' });
    const { TransactionBuilder } = await import('@stellar/stellar-sdk');
    TransactionBuilder.fromXDR.mockReturnValue(mockTransaction);
    const { sendXLMFreighter } = await import('./stellar');
    const result = await sendXLMFreighter('GDEST', '10', 'hi');
    expect(result).toEqual({ hash: 'tx123' });
    expect(window.freighter.signTransaction).toHaveBeenCalledWith('base64-xdr', { networkPassphrase: 'TESTNET' });
  });

  it('should throw when freighter not found', async () => {
    delete global.window?.freighter;
    const { sendXLMFreighter } = await import('./stellar');
    await expect(sendXLMFreighter('GDEST', '10')).rejects.toThrow('Freighter wallet not found');
  });
});
