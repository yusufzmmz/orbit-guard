# Orbit Guard

**Spending guardrails for AI agents that pay on Stellar.**

AI agents are starting to buy API calls, data, and compute on their own.
Giving an agent a funded wallet with no limits is how a prompt-injection
or a runaway loop drains it. This project puts a policy engine in front
of every agent payment on Stellar:

- **Per-payment cap** — no single payment above the owner's limit.
- **Daily cap** — total spend per UTC day is bounded.
- **Allowlist** — the agent can only pay approved provider accounts.
- **Invoice memo required** — every payment carries `inv:<id>` on-chain,
  and the same invoice can never be paid twice.
- **Escrow threshold** — payments at/above the threshold do not settle
  directly; they become a **claimable balance** the provider claims,
  giving the owner a window to review before funds move.

Blocked payments never reach the network. Approved small payments settle
as native XLM payments; large ones are created as claimable balances.

## Who it is for

Anyone running an autonomous agent (trading bot, research agent, API
buyer) who wants the agent to pay for services on Stellar without
handing it an unlimited wallet.

## Run it

Requires Node 20+.

```bash
npm install
npm test        # 8 policy-engine unit tests
npm run demo    # end-to-end on Stellar testnet via Friendbot
```

The demo creates fresh testnet agent + provider accounts, funds them
with Friendbot, then runs four payment attempts: a small direct payment,
a larger escrowed payment, an over-cap payment (blocked), and a
duplicate invoice (blocked). It prints transaction hashes and writes
`proof.json`.

## Verified testnet proof (2026-12-18)

- Agent: `GBJQ3VK6WAGH7QJCGKDJ4J5RSSFK5JFXDX25Z5X574OMMABI6P6J6U4W`
- Provider: `GCSBN4UUPDAQO6L22FSKZQJFB6OZIGFWF2ZXFSRTHQNRCQUTYK7DWDML`
- Direct payment 3 XLM, memo `inv:api-call-001`:
  `fd228362aaabedfaec3d3ef8831d0136fadbfbb06d39ded3caa72bf0e89094bb`
- Escrow claimable balance 8 XLM, memo `esc:dataset-002`:
  `4c07a636999cf7bf72c063462fbb1fbfad1b87b65d3f62a2a86f18effa187f89`
- Over-cap (50 XLM) and duplicate-invoice attempts were blocked by the
  policy engine before signing; no transactions were submitted for them.

Verify on Horizon testnet:
`https://horizon-testnet.stellar.org/transactions/<hash>`

## Honest status

Working: policy engine + tests, direct payments, claimable-balance
escrow, testnet demo end-to-end. Not yet: persistent ledger storage,
owner approval UI for escrow release, mainnet hardening, Soroban
on-chain policy enforcement (policy currently runs in the agent host;
moving caps on-chain via account signers/thresholds is the roadmap).

## Layout

- `src/policy.js` — pure policy engine (no network, no keys)
- `src/stellar.js` — Horizon testnet payment + claimable-balance helpers
- `src/demo.js` — end-to-end demo
- `tests/policy.test.js` — unit tests
