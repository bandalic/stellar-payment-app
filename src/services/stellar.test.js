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
  Horizon: { Server: vi.fn(() => ({ loadAccount: mockLoadAccount, submitTransaction: mockSubmitTransaction })) },
  Networks: { TESTNET: 'TESTNET' },
  TransactionBuilder: Object.assign(
    vi.fn(() => ({ addOperation: vi.fn().mockReturnThis(), addMemo: vi.fn().mockReturnThis(), setTimeout: vi.fn().mockReturnThis(), build: vi.fn().mockReturnValue(mockTransaction) })),
    { fromXDR: vi.fn() }
  ),
  BASE_FEE: '100', Operation: { payment: vi.fn() }, Memo: { text: vi.fn() },
  Asset: { native: vi.fn().mockReturnValue({ type: 'native' }) },
  Account: vi.fn(), Keypair: { fromSecret: vi.fn() },
}));

const mockRequestAccess = vi.fn();
const mockGetAddress = vi.fn();
const mockSignTx = vi.fn();

vi.mock('@stellar/freighter-api', () => ({
  requestAccess: mockRequestAccess,
  getAddress: mockGetAddress,
  signTransaction: mockSignTx,
}));

describe('createWalletFromSecret', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('should return keypair and publicKey', async () => {
    const { Keypair } = await import('@stellar/stellar-sdk');
    const kp = { publicKey: vi.fn().mockReturnValue('GBPUB') };
    Keypair.fromSecret.mockReturnValue(kp);
    const { createWalletFromSecret } = await import('./stellar');
    const r = createWalletFromSecret('S');
    expect(r.publicKey).toBe('GBPUB'); expect(r.keypair).toBe(kp);
  });
});

describe('connectFreighter', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('should return address from requestAccess', async () => {
    mockRequestAccess.mockResolvedValue({ address: 'GBPUB', error: undefined });
    const { connectFreighter } = await import('./stellar');
    expect(await connectFreighter()).toBe('GBPUB');
  });
  it('should throw error message', async () => {
    mockRequestAccess.mockResolvedValue({ address: '', error: { message: 'Access denied' } });
    const { connectFreighter } = await import('./stellar');
    await expect(connectFreighter()).rejects.toThrow('Access denied');
  });
});

describe('getBalance', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('should return XLM balance', async () => {
    mockLoadAccount.mockResolvedValue({ balances: [{ asset_type: 'native', balance: '100.5' }] });
    const { getBalance } = await import('./stellar');
    expect(await getBalance('G')).toBe('100.5');
  });
});

describe('sendXLM', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('should send and return hash', async () => {
    const kp = { publicKey: vi.fn().mockReturnValue('GS') };
    mockLoadAccount.mockResolvedValue({ sequence: '1', balances: [{ asset_type: 'native', balance: '100' }] });
    mockSubmitTransaction.mockResolvedValue({ hash: 'txh' });
    const { sendXLM } = await import('./stellar');
    expect(await sendXLM(kp, 'G', '10')).toEqual({ hash: 'txh' });
    expect(mockSign).toHaveBeenCalledWith(kp);
  });
});

describe('sendXLMFreighter', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('should send and return hash', async () => {
    mockRequestAccess.mockResolvedValue({ address: 'GS', error: undefined });
    mockSignTx.mockResolvedValue({ signedTxXdr: 'signed-xdr', error: undefined });
    mockLoadAccount.mockResolvedValue({ sequence: '1', balances: [{ asset_type: 'native', balance: '100' }] });
    mockSubmitTransaction.mockResolvedValue({ hash: 'txh' });
    const { TransactionBuilder } = await import('@stellar/stellar-sdk');
    TransactionBuilder.fromXDR.mockReturnValue(mockTransaction);
    const { sendXLMFreighter } = await import('./stellar');
    expect(await sendXLMFreighter('G', '10', 'hi')).toEqual({ hash: 'txh' });
    expect(mockSignTx).toHaveBeenCalledWith('base64-xdr', { networkPassphrase: 'TESTNET' });
  });
});
