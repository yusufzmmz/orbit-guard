// Pure spending-policy engine for an AI agent wallet.
// No network, no keys: decisions only, fully unit-testable.
export function evaluatePayment(policy, ledger, payment, now = new Date()) {
  const reasons = [];
  const amount = Number(payment.amount);
  if (!Number.isFinite(amount) || amount <= 0) reasons.push('amount must be positive');
  if (amount > policy.perPaymentCap) reasons.push(`amount ${amount} exceeds per-payment cap ${policy.perPaymentCap}`);
  if (!payment.invoiceId) reasons.push('invoiceId memo is required');
  if (policy.allowlist?.length && !policy.allowlist.includes(payment.destination))
    reasons.push('destination not in allowlist');
  if (ledger.some(e => e.invoiceId === payment.invoiceId && e.status === 'paid'))
    reasons.push('invoice already paid (duplicate blocked)');
  const day = now.toISOString().slice(0, 10);
  const spentToday = ledger
    .filter(e => e.status === 'paid' && e.at.startsWith(day))
    .reduce((s, e) => s + Number(e.amount), 0);
  if (spentToday + amount > policy.dailyCap)
    reasons.push(`daily cap exceeded: spent ${spentToday} + ${amount} > ${policy.dailyCap}`);
  return { approved: reasons.length === 0, reasons, spentToday };
}
export function needsEscrow(policy, amount) {
  return Number(amount) >= (policy.escrowThreshold ?? Infinity);
}
