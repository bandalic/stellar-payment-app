import { Horizon, TransactionBuilder, Networks, BASE_FEE, Operation, Memo, Asset, Account } from '@stellar/stellar-sdk';
import { isConnected as freighterConnected, requestAccess, getAddress, signTransaction as freighterSign } from '@stellar/freighter-api';

const server = new Horizon.Server('https://horizon-testnet.stellar.org');
const TIMEOUT_MS = 30000;

function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise.finally(() => clearTimeout(timer)), timeout]);
}

async function getFreighterAddress() {
  const connStatus = await withTimeout(
    freighterConnected(),
    TIMEOUT_MS,
    'Freighter connection timed out'
  );
  let result;
  if (!connStatus.isConnected) {
    result = await withTimeout(
      requestAccess(),
      TIMEOUT_MS,
      'Freighter access request timed out'
    );
  } else {
    result = await withTimeout(
      getAddress(),
      TIMEOUT_MS,
      'Freighter address request timed out'
    );
  }
  if (result.error) {
    throw new Error(result.error);
  }
  return result.address;
}

export async function connectWallet() {
  return getFreighterAddress();
}

export function disconnectWallet() {
}

export async function getBalance(publicKey) {
  const account = await server.loadAccount(publicKey);
  const nativeBalance = account.balances.find(b => b.asset_type === 'native');
  return nativeBalance ? nativeBalance.balance : '0.0000000';
}

export async function sendXLM(destination, amount, memoText = '') {
  const publicKey = await getFreighterAddress();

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

  const signResult = await withTimeout(
    freighterSign(txXdr, { networkPassphrase: Networks.TESTNET }),
    TIMEOUT_MS,
    'Freighter signing timed out'
  );

  if (signResult.error) {
    throw new Error(signResult.error);
  }

  const signedTx = TransactionBuilder.fromXDR(signResult.signedTxXdr, Networks.TESTNET);
  const result = await server.submitTransaction(signedTx);
  return { hash: result.hash };
}
