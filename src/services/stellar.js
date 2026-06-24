import { Horizon, TransactionBuilder, Networks, BASE_FEE, Operation, Memo, Asset, Account } from '@stellar/stellar-sdk';

const server = new Horizon.Server('https://horizon-testnet.stellar.org');

export async function connectWallet() {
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

export function disconnectWallet() {
}

export async function getBalance(publicKey) {
  const account = await server.loadAccount(publicKey);
  const nativeBalance = account.balances.find(b => b.asset_type === 'native');
  return nativeBalance ? nativeBalance.balance : '0.0000000';
}

export async function sendXLM(destination, amount, memoText = '') {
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
