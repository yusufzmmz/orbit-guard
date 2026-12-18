import { Horizon, Keypair, TransactionBuilder, Operation, Asset, Memo, Networks, BASE_FEE } from '@stellar/stellar-sdk';
export const server = new Horizon.Server('https://horizon-testnet.stellar.org');
export async function fundWithFriendbot(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error(`friendbot ${res.status}`);
  return res.json();
}
export async function payWithInvoice({ sourceSecret, destination, amount, invoiceId }) {
  const kp = Keypair.fromSecret(sourceSecret);
  const account = await server.loadAccount(kp.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.payment({ destination, asset: Asset.native(), amount: String(amount) }))
    .addMemo(Memo.text(`inv:${invoiceId}`.slice(0, 28)))
    .setTimeout(120).build();
  tx.sign(kp);
  const result = await server.submitTransaction(tx);
  return { hash: result.hash, ledger: result.ledger };
}
export async function createEscrowClaimable({ sourceSecret, destination, amount, invoiceId }) {
  const kp = Keypair.fromSecret(sourceSecret);
  const account = await server.loadAccount(kp.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.createClaimableBalance({
      asset: Asset.native(), amount: String(amount),
      claimants: [new (await import('@stellar/stellar-sdk')).Claimant(destination)],
    }))
    .addMemo(Memo.text(`esc:${invoiceId}`.slice(0, 28)))
    .setTimeout(120).build();
  tx.sign(kp);
  const result = await server.submitTransaction(tx);
  return { hash: result.hash, ledger: result.ledger };
}
