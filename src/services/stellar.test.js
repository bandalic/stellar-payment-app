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

const mockIsConnected = vi.fn();
const mockGetAddress = vi.fn();
const mockRequestAccess = vi.fn();
const mockSignTx = vi.fn();

vi.mock('@stellar/freighter-api', () => ({
  isConnected: mockIsConnected,
  getAddress: mockGetAddress,
  requestAccess: mockRequestAccess,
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
  it('should return address when connected', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockGetAddress.mockResolvedValue({ address: 'GBPUB', error: undefined });
    const { connectFreighter } = await import('./stellar');
    expect(await connectFreighter()).toBe('GBPUB');
    expect(mockGetAddress).toHaveBeenCalledOnce();
  });
  it('should request access when not connected', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: false });
    mockRequestAccess.mockResolvedValue({ address: 'GBPUB', error: undefined });
    const { connectFreighter } = await import('./stellar');
    expect(await connectFreighter()).toBe('GBPUB');
    expect(mockRequestAccess).toHaveBeenCalledOnce();
  });
  it('should throw original error', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: false });
    mockRequestAccess.mockResolvedValue({ address: '', error: 'Bad Request' });
    const { connectFreighter } = await import('./stellar');
    await expect(connectFreighter()).rejects.toThrow('Bad Request');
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
  it('should throw on insufficient balance', async () => {
    const kp = { publicKey: vi.fn().mockReturnValue('GS') };
    mockLoadAccount.mockResolvedValue({ sequence: '1', balances: [{ asset_type: 'native', balance: '5' }] });
    const { sendXLM } = await import('./stellar');
    await expect(sendXLM(kp, 'G', '10')).rejects.toThrow('Insufficient balance');
  });
});

describe('sendXLMFreighter', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('should send and return hash', async () => {
    mockIsConnected.mockResolvedValue({ isConnected: true });
    mockGetAddress.mockResolvedValue({ address: 'GS', error: undefined });
    mockSignTx.mockResolvedValue({ signedTxXdr: 'signed-xdr', error: undefined });
    mockLoadAccount.mockResolvedValue({ sequence: '1', balances: [{ asset_type: 'native', balance: '100' }] });
    mockSubmitTransaction.mockResolvedValue({ hash: 'txh' });
    const { TransactionBuilder } = await import('@stellar/stellar-sdk');
    TransactionBuilder.fromXDR.mockReturnValue(mockTransaction);
    const { sendXLMFreighter } = await import('./stellar');
    const r = await sendXLMFreighter('G', '10', 'hi');
    expect(r).toEqual({ hash: 'txh' });
    expect(mockSignTx).toHaveBeenCalledWith('base64-xdr', { networkPassphrase: 'TESTNET' });
  });
});
