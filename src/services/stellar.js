import { Horizon, TransactionBuilder, Networks, BASE_FEE, Operation, Memo, Asset, Account, Keypair } from '@stellar/stellar-sdk';
import { isConnected, getAddress, requestAccess, signTransaction } from '@stellar/freighter-api';

const server = new Horizon.Server('https://horizon-testnet.stellar.org');

export function createWalletFromSecret(secretKey) {
  const keypair = Keypair.fromSecret(secretKey);
  return {
    keypair,
    publicKey: keypair.publicKey(),
  };
}

async function ensureFreighterAddress() {
  const conn = await isConnected();
  if (!conn.isConnected) {
    const access = await requestAccess();
    if (access.error) throw new Error(access.error);
    return access.address;
  }
  const addr = await getAddress();
  if (addr.error) throw new Error(addr.error);
  return addr.address;
}

export async function connectFreighter() {
  try {
    return await ensureFreighterAddress();
  } catch (err) {
    if (err.message.includes('Freighter') || err.message.includes('wallet')) throw err;
    throw new Error('Freighter wallet not found. Please install the Freighter extension.');
  }
}

export function disconnectFreighter() {
}

export async function getBalance(publicKey) {
  const account = await server.loadAccount(publicKey);
  const nativeBalance = account.balances.find(b => b.asset_type === 'native');
  return nativeBalance ? nativeBalance.balance : '0.0000000';
}

async function buildAndSubmitWithKeypair(keypair, destination, amount, memoText) {
  const publicKey = keypair.publicKey();
  const accountData = await server.loadAccount(publicKey);
  const account = new Account(publicKey, accountData.sequence);

  const nativeBalance = accountData.balances.find(b => b.asset_type === 'native');
  const balanceNum = parseFloat(nativeBalance ? nativeBalance.balance : '0');
  const amountNum = parseFloat(amount);

  if (balanceNum < amountNum) {
    throw new Error('Insufficient balance');
  }

  let builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({
      destination,
      asset: Asset.native(),
      amount,
    }));

  if (memoText) {
    builder = builder.addMemo(Memo.text(memoText));
  }

  const builtTx = builder.setTimeout(30).build();
  builtTx.sign(keypair);

  const result = await server.submitTransaction(builtTx);
  return { hash: result.hash };
}

export async function sendXLM(keypair, destination, amount, memoText = '') {
  return buildAndSubmitWithKeypair(keypair, destination, amount, memoText);
}

export async function sendXLMFreighter(destination, amount, memoText = '') {
  const publicKey = await ensureFreighterAddress();
  const accountData = await server.loadAccount(publicKey);
  const account = new Account(publicKey, accountData.sequence);

  const nativeBalance = accountData.balances.find(b => b.asset_type === 'native');
  const balanceNum = parseFloat(nativeBalance ? nativeBalance.balance : '0');
  const amountNum = parseFloat(amount);

  if (balanceNum < amountNum) {
    throw new Error('Insufficient balance');
  }

  let builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({
      destination,
      asset: Asset.native(),
      amount,
    }));

  if (memoText) {
    builder = builder.addMemo(Memo.text(memoText));
  }

  const builtTx = builder.setTimeout(30).build();
  const txXdr = builtTx.toEnvelope().toXDR().toString('base64');

  const signed = await signTransaction(txXdr, { networkPassphrase: Networks.TESTNET });
  if (signed.error) throw new Error(signed.error);

  const signedTx = TransactionBuilder.fromXDR(signed.signedTxXdr, Networks.TESTNET);
  const result = await server.submitTransaction(signedTx);
  return { hash: result.hash };
}
