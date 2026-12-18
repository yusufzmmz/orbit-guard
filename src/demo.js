// End-to-end testnet demo: owner funds an agent account, policy gates
// payments, small payment settles directly, large payment goes to a
// claimable-balance escrow. Prints tx hashes judges can verify.
import { Keypair } from '@stellar/stellar-sdk';
import { evaluatePayment, needsEscrow } from './policy.js';
import { fundWithFriendbot, payWithInvoice, createEscrowClaimable } from './stellar.js';
import { writeFileSync } from 'node:fs';

const agent = Keypair.random();
const provider = Keypair.random();
console.log('agent   ', agent.publicKey());
console.log('provider', provider.publicKey());
await fundWithFriendbot(agent.publicKey());
await fundWithFriendbot(provider.publicKey());
console.log('funded via friendbot (testnet)');

const policy = { perPaymentCap: 10, dailyCap: 25, escrowThreshold: 5, allowlist: [provider.publicKey()] };
const ledger = [];
const proof = { agent: agent.publicKey(), provider: provider.publicKey(), payments: [] };

for (const p of [
  { amount: '3', invoiceId: 'api-call-001' },
  { amount: '8', invoiceId: 'dataset-002' },
  { amount: '50', invoiceId: 'too-big-003' },
  { amount: '3', invoiceId: 'api-call-001' },
]) {
  const decision = evaluatePayment(policy, ledger, { ...p, destination: provider.publicKey() });
  if (!decision.approved) { console.log(`BLOCKED ${p.invoiceId}: ${decision.reasons.join('; ')}`); continue; }
  const fn = needsEscrow(policy, p.amount) ? createEscrowClaimable : payWithInvoice;
  const r = await fn({ sourceSecret: agent.secret(), destination: provider.publicKey(), amount: p.amount, invoiceId: p.invoiceId });
  ledger.push({ ...p, status: 'paid', at: new Date().toISOString(), hash: r.hash });
  proof.payments.push({ ...p, escrow: needsEscrow(policy, p.amount), hash: r.hash, ledger: r.ledger });
  console.log(`PAID ${p.invoiceId} ${p.amount} XLM ${needsEscrow(policy, p.amount) ? '(escrow claimable)' : '(direct)'} tx=${r.hash}`);
}
writeFileSync(new URL('../proof.json', import.meta.url), JSON.stringify(proof, null, 2));
console.log('proof.json written');
