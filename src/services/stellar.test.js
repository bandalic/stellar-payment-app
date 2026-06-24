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

const mockIsAllowed = vi.fn();
const mockGetAddress = vi.fn();
const mockRequestAccess = vi.fn();
const mockSignTx = vi.fn();

vi.mock('@stellar/freighter-api', () => ({
  isAllowed: mockIsAllowed,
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
  it('should return address when allowed', async () => {
    mockIsAllowed.mockResolvedValue({ isAllowed: true });
    mockGetAddress.mockResolvedValue({ address: 'GBPUB', error: undefined });
    const { connectFreighter } = await import('./stellar');
    expect(await connectFreighter()).toBe('GBPUB');
  });
  it('should request access when not allowed', async () => {
    mockIsAllowed.mockResolvedValue({ isAllowed: false });
    mockRequestAccess.mockResolvedValue({ address: 'GBPUB', error: undefined });
    const { connectFreighter } = await import('./stellar');
    expect(await connectFreighter()).toBe('GBPUB');
    expect(mockRequestAccess).toHaveBeenCalledOnce();
  });
  it('should throw requestAccess error message', async () => {
    mockIsAllowed.mockResolvedValue({ isAllowed: false });
    mockRequestAccess.mockResolvedValue({ address: '', error: { message: 'User rejected' } });
    const { connectFreighter } = await import('./stellar');
    await expect(connectFreighter()).rejects.toThrow('User rejected');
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
    mockIsAllowed.mockResolvedValue({ isAllowed: true });
    mockGetAddress.mockResolvedValue({ address: 'GS', error: undefined });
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
