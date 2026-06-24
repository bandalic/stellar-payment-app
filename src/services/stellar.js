import { Horizon, TransactionBuilder, Networks, BASE_FEE, Operation, Memo, Asset, Account, Keypair } from '@stellar/stellar-sdk';

const server = new Horizon.Server('https://horizon-testnet.stellar.org');

export function createWalletFromSecret(secretKey) {
  const keypair = Keypair.fromSecret(secretKey);
  return {
    keypair,
    publicKey: keypair.publicKey(),
  };
}

export async function connectFreighter() {
  if (!window.freighter) {
    throw new Error('Freighter wallet not found. Please install the Freighter extension.');
  }
  const { isConnected } = await window.freighter.isConnected();
  if (!isConnected) {
    throw new Error('Freighter wallet is locked. Please unlock your wallet.');
  }
  const publicKey = await window.freighter.getPublicKey();
  return publicKey;
}

export function disconnectFreighter() {
}

export async function getBalance(publicKey) {
  const account = await server.loadAccount(publicKey);
  const nativeBalance = account.balances.find(b => b.asset_type === 'native');
  return nativeBalance ? nativeBalance.balance : '0.0000000';
}

async function buildAndSendTransaction(keypair, destination, amount, memoText) {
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
  return buildAndSendTransaction(keypair, destination, amount, memoText);
}

export async function sendXLMFreighter(destination, amount, memoText = '') {
  if (!window.freighter) {
    throw new Error('Freighter wallet not found');
  }

  const publicKey = await window.freighter.getPublicKey();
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
  const signedXdr = await window.freighter.signTransaction(txXdr, {
    networkPassphrase: Networks.TESTNET,
  });

  const signedTx = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
  const result = await server.submitTransaction(signedTx);
  return { hash: result.hash };
}
