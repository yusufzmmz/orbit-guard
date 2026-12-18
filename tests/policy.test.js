import test from 'node:test';
import assert from 'node:assert';
import { evaluatePayment, needsEscrow } from '../src/policy.js';
const policy = { perPaymentCap: 10, dailyCap: 25, escrowThreshold: 5, allowlist: ['GDEST'] };
const now = new Date('2026-12-18T10:00:00Z');
test('approves in-policy payment', () => {
  assert.equal(evaluatePayment(policy, [], { amount: '3', destination: 'GDEST', invoiceId: 'inv-1' }, now).approved, true);
});
test('blocks over per-payment cap', () => {
  const r = evaluatePayment(policy, [], { amount: '11', destination: 'GDEST', invoiceId: 'inv-2' }, now);
  assert.equal(r.approved, false); assert.match(r.reasons.join(), /per-payment cap/);
});
test('blocks non-allowlisted destination', () => {
  assert.equal(evaluatePayment(policy, [], { amount: '1', destination: 'GOTHER', invoiceId: 'inv-3' }, now).approved, false);
});
test('blocks missing invoice', () => {
  assert.equal(evaluatePayment(policy, [], { amount: '1', destination: 'GDEST' }, now).approved, false);
});
test('blocks duplicate invoice', () => {
  const ledger = [{ invoiceId: 'inv-1', amount: '3', status: 'paid', at: '2026-12-18T09:00:00Z' }];
  assert.equal(evaluatePayment(policy, ledger, { amount: '3', destination: 'GDEST', invoiceId: 'inv-1' }, now).approved, false);
});
test('blocks daily cap overflow', () => {
  const ledger = [{ invoiceId: 'a', amount: '24', status: 'paid', at: '2026-12-18T09:00:00Z' }];
  assert.equal(evaluatePayment(policy, ledger, { amount: '3', destination: 'GDEST', invoiceId: 'b' }, now).approved, false);
});
test('yesterday spend does not count', () => {
  const ledger = [{ invoiceId: 'a', amount: '24', status: 'paid', at: '2026-12-17T09:00:00Z' }];
  assert.equal(evaluatePayment(policy, ledger, { amount: '3', destination: 'GDEST', invoiceId: 'b' }, now).approved, true);
});
test('escrow threshold', () => {
  assert.equal(needsEscrow(policy, '5'), true);
  assert.equal(needsEscrow(policy, '4.99'), false);
});
