import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone } from '../assets/contact-form.mjs';

test('valida celulares chilenos con prefijo y separadores', () => {
  for (const phone of ['912345678', '+56 9 1234 5678', '+56 (9) 1234-5678']) {
    assert.equal(normalizePhone(phone), '912345678');
  }
  for (const phone of ['', '812345678', '91234567', '9123456789', '+54 9 1234 5678', '9abc12345678']) {
    assert.equal(normalizePhone(phone), null);
  }
});

test('arma solo los tres campos del contrato de leads', async () => {
  const { buildLeadPayload } = await import('../assets/contact-form.mjs');
  assert.deepEqual(buildLeadPayload({ business_name: ' Café Barrio ', contact_email: ' hola@barrio.cl ', phone: '+56 9 1234 5678', message: 'no enviar' }), {
    business_name: 'Café Barrio', contact_email: 'hola@barrio.cl', phone: '912345678',
  });
});
