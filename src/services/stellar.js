import { Horizon, TransactionBuilder, Networks, BASE_FEE, Operation, Memo, Asset, Account } from '@stellar/stellar-sdk';
import { isConnected, requestAccess, signTransaction } from '@stellar/freighter-api';

const server = new Horizon.Server('https://horizon-testnet.stellar.org');

export async function connectWallet() {
  const connStatus = await isConnected();
  if (!connStatus.isConnected) {
    const access = await requestAccess();
    if (access.error) {
      throw new Error(access.error);
    }
    return access.address;
  }
  const access = await requestAccess();
  if (access.error) {
    throw new Error(access.error);
  }
  return access.address;
}

export function disconnectWallet() {
}

export async function getBalance(publicKey) {
  const account = await server.loadAccount(publicKey);
  const nativeBalance = account.balances.find(b => b.asset_type === 'native');
  return nativeBalance ? nativeBalance.balance : '0.0000000';
}

export async function sendXLM(destination, amount, memoText = '') {
  const connStatus = await isConnected();
  if (!connStatus.isConnected) {
    throw new Error('Freighter wallet not connected');
  }
  const access = await requestAccess();
  if (access.error) {
    throw new Error(access.error);
  }
  const publicKey = access.address;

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

  const signResult = await signTransaction(txXdr, {
    networkPassphrase: Networks.TESTNET,
  });

  if (signResult.error) {
    throw new Error(signResult.error);
  }

  const signedTx = TransactionBuilder.fromXDR(signResult.signedTxXdr, Networks.TESTNET);
  const result = await server.submitTransaction(signedTx);
  return { hash: result.hash };
}
