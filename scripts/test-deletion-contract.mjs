import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/deletion/contracts.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { parseDeletionResponse, privacyApiBase } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const balanceSource = await readFile(new URL('../src/admin/closure-balance-contracts.ts', import.meta.url), 'utf8');
const balanceCompiled = ts.transpileModule(balanceSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { parseClosureBalances } = await import(`data:text/javascript;base64,${Buffer.from(balanceCompiled).toString('base64')}`);
const claimSource = await readFile(new URL('../src/claims/contracts.ts', import.meta.url), 'utf8');
const claimCompiled = ts.transpileModule(claimSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { parseClaimStatus, claimPayoutLink } = await import(`data:text/javascript;base64,${Buffer.from(claimCompiled).toString('base64')}`);
const request = { reference: 'DEL-11111111-1111-4111-8111-111111111111', status: 'requested',
  requestedAt: '2026-11-13T12:00:00Z', updatedAt: '2026-11-13T12:00:00Z', message: '', deletionCompleted: false };
const envelope = request => ({ success: true, data: { contract: 'account_deletion_v1', request } });

test('only an explicitly confirmed empty request enables intake', () => {
  assert.equal(parseDeletionResponse(envelope(null)), null);
  for (const invalid of [{}, { success: false }, { success: true, data: {} }, { success: true, data: { contract: 'account_deletion_v1' } },
    { success: true, data: { contract: 'older', request: null } }]) assert.throws(() => parseDeletionResponse(invalid));
});
test('the three truthful request statuses are readable without a deletion-completion claim', () => {
  for (const status of ['requested', 'in_review', 'on_hold']) {
    assert.equal(parseDeletionResponse(envelope({ ...request, status })).status, status);
  }
});
test('unknown/completed/malformed receipts cannot be displayed as a successful request', () => {
  for (const change of [{ status: 'completed' }, { deletionCompleted: true }, { reference: 'not-a-receipt' },
    { message: null }, { updatedAt: '' }, { requestedAt: 'unknown' }]) assert.throws(() => parseDeletionResponse(envelope({ ...request, ...change })));
});
test('API configuration supports canonical origin/version and local preview only', () => {
  assert.equal(privacyApiBase('https://api.chorezy.com/api/v1/'), 'https://api.chorezy.com/api/v1/account-deletion');
  assert.equal(privacyApiBase('http://127.0.0.1:4000'), 'http://127.0.0.1:4000/api/v1/account-deletion');
  for (const invalid of ['http://remote.example', 'https://user:secret@remote.example', 'https://api.chorezy.com/?token=private',
    'https://api.chorezy.com/#private', 'javascript:alert(1)', 'https://api.chorezy.com/other']) assert.throws(() => privacyApiBase(invalid));
});
test('execution states are readable but completion requires explicit receipt dates', () => {
  for (const status of ['deleting', 'needs_reconciliation', 'cancelled']) {
    assert.equal(parseDeletionResponse(envelope({ ...request, status })).status, status);
  }
  const complete = { ...request, status: 'completed', deletionCompleted: true,
    completedAt: '2026-11-13T12:00:00Z', backupsExpireBy: '2026-12-18T12:00:00Z' };
  assert.equal(parseDeletionResponse(envelope(complete)).deletionCompleted, true);
  for (const patch of [{ completedAt: null }, { backupsExpireBy: 'invalid' }, { backupsExpireBy: '2020-01-01T00:00:00Z' }, { deletionCompleted: false }]) {
    assert.throws(() => parseDeletionResponse(envelope({ ...complete, ...patch })));
  }
});

const balance = { id: '111111111111111111111111', accountId: '222222222222222222222222',
  reference: request.reference, email: 'claim@example.invalid', contactVerified: true,
  kind: 'helper_earnings', currency: 'USD', lifecycle: 'closed', status: 'owed',
  owedCents: 17, availableCents: 17, inFlightCents: 0, pendingCents: 0, underReviewCents: 0, sentToPayoutCents: 0,
  reconciledAt: request.updatedAt, closedAt: request.updatedAt, reviewCode: null };
const balancePage = { items: [balance], nextCursor: null, pageSize: 30, checkedAt: request.updatedAt,
  automationEnabled: false, automaticTransferEnabled: false,
  totals: [{ currency: 'USD', closedOwedCents: 17, pendingClosureCents: 0, inFlightCents: 0, pendingCents: 0, underReviewCents: 0, accounts: 1 }] };
test('small outstanding balances are confirmed without rounding away money', () => {
  assert.equal(parseClosureBalances(balancePage).items[0].owedCents, 17);
});
test('failed or malformed ledger reads cannot become a confirmed zero balance', () => {
  for (const value of [{}, null, { items: [] }, { ...balancePage, totals: null }, { ...balancePage, checkedAt: 'unknown' }]) {
    assert.throws(() => parseClosureBalances(value));
  }
  for (const patch of [{ owedCents: -1 }, { owedCents: 1.25 }, { owedCents: '17' }, { owedCents: 0 },
    { inFlightCents: 1 }, { status: 'paid_without_proof' }, { lifecycle: 'closed', closedAt: null }, { currency: 'UNKNOWN' }, { email: null }]) {
    assert.throws(() => parseClosureBalances({ ...balancePage, items: [{ ...balance, ...patch }] }));
  }
});
test('duplicate rows and duplicate currency totals are rejected', () => {
  assert.throws(() => parseClosureBalances({ ...balancePage, items: [balance, balance] }));
  assert.throws(() => parseClosureBalances({ ...balancePage, totals: [...balancePage.totals, ...balancePage.totals] }));
});

const claimStatus = { reference: request.reference, expiresAt: '2026-11-14T12:00:00Z', payoutSetup: 'connected',
  balances: [{ id: balance.id, currency: 'USD', owedCents: 17, revision: 1, status: 'owed', paymentId: null, claimAvailable: true }] };
test('claim receipts keep small owed amounts and reject false settlement or malformed money', () => {
  assert.equal(parseClaimStatus(claimStatus).balances[0].owedCents, 17);
  for (const change of [{ owedCents: -1 }, { owedCents: '17' }, { owedCents: 1.5 }, { status: 'settled' }, { paymentId: 'foreign' }, { revision: -1 }]) {
    assert.throws(() => parseClaimStatus({ ...claimStatus, balances: [{ ...claimStatus.balances[0], ...change }] }));
  }
  assert.throws(() => parseClaimStatus({ ...claimStatus, balances: [...claimStatus.balances, ...claimStatus.balances] }));
});
test('claim verification never accepts a missing or malformed confirmed receipt', () => {
  for (const value of [null, {}, { ...claimStatus, reference: 'wrong-reference' }, { ...claimStatus, expiresAt: 'unknown' }, { ...claimStatus, payoutSetup: 'paid' }]) assert.throws(() => parseClaimStatus(value));
});
test('payout setup links stay on the authenticated Stripe setup flow', () => {
  assert.equal(claimPayoutLink('https://connect.stripe.com/setup/s/fixture'), 'https://connect.stripe.com/setup/s/fixture');
  for (const value of ['javascript:alert(1)', 'https://attacker.example/setup/s/fixture', 'https://connect.stripe.com.attacker.example/setup/',
    'https://user:secret@connect.stripe.com/setup/', 'http://connect.stripe.com/setup/', 'https://connect.stripe.com:444/setup/', 'https://connect.stripe.com/other']) assert.throws(() => claimPayoutLink(value));
});
