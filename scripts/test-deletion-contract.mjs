import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/deletion/contracts.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { parseDeletionResponse, privacyApiBase } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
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
