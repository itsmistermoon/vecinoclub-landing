import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apiTarget } from './guard.mjs';
test('rechaza producción y destinos no autorizados antes de hacer red', () => {
 for (const host of ['staff.vecinoclub.cl','vecinoclub.cl','www.vecinoclub.cl']) {
  assert.throws(() => apiTarget(`https://${host}/api/v1/leads`));
  assert.throws(() => apiTarget(`https://${host.toUpperCase()}./api/v1/leads`));
 }
 assert.throws(() => apiTarget('https://example.com/api/v1/leads'));
 assert.equal(apiTarget('https://staff-staging.vecinoclub.cl/api/v1/leads').hostname,'staff-staging.vecinoclub.cl');
 assert.equal(apiTarget('http://127.0.0.1:18342/v1/leads').port,'18342');
});
