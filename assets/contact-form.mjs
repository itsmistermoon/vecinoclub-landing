export function normalizePhone(value) {
  if (!/^[+\d\s().-]+$/.test(value)) return null;
  const digits = value.replace(/[\s().-]/g, '').replace(/^\+56/, '');
  return /^9\d{8}$/.test(digits) ? digits : null;
}

export function buildLeadPayload(values) {
  return {
    business_name: values.business_name.trim(),
    contact_email: values.contact_email.trim(),
    phone: normalizePhone(values.phone),
  };
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('contact-form');
  const button = form.querySelector('button[type="submit"]');
  const status = document.getElementById('contact-status');
  const fields = ['business_name', 'contact_email', 'phone'];
  const messages = {
    business_name: 'Ingresa el nombre del negocio, entre 2 y 120 caracteres.',
    contact_email: 'Ingresa un correo válido de hasta 254 caracteres.',
    phone: 'Ingresa un celular chileno de 9 dígitos que empiece con 9, por ejemplo +56 9 1234 5678.',
  };
  let sending = false;
  const showStatus = (message, error = false) => {
    status.textContent = message;
    status.className = `form-status form-status-${error ? 'error' : 'success'}`;
    status.setAttribute('role', error ? 'alert' : 'status');
    status.hidden = !message;
  };
  const markField = (name, invalid) => {
    const input = form.elements[name];
    input.setAttribute('aria-invalid', String(invalid));
    document.getElementById(`${input.id}-error`).textContent = messages[name];
  };
  const validateField = (name) => {
    const input = form.elements[name];
    const value = input.value.trim();
    const valid = name === 'phone' ? normalizePhone(value) !== null
      : name === 'business_name' ? value.length >= 2 && value.length <= 120
      : value.length <= 254 && input.checkValidity();
    markField(name, !valid);
    return valid;
  };
  for (const name of fields) {
    const input = form.elements[name];
    input.addEventListener('blur', () => validateField(name));
    input.addEventListener('input', () => markField(name, false));
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    showStatus('');
    if (fields.map(validateField).includes(false)) {
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }
    sending = true;
    button.disabled = true;
    button.textContent = 'Enviando…';
    form.setAttribute('aria-busy', 'true');
    showStatus('Enviando…');
    try {
      const response = await fetch('https://staff.vecinoclub.cl/api/v1/leads', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildLeadPayload(Object.fromEntries(new FormData(form)))),
      });
      if (response.status === 429) {
        showStatus('Ya recibimos tu solicitud; te contactaremos pronto.');
        return;
      }
      const result = await response.json();
      if (response.status === 201) {
        showStatus(result.data.message);
        form.reset();
      } else if (response.status === 422 && result.error?.code === 'VALIDATION_ERROR') {
        for (const detail of result.error.details ?? []) {
          const name = detail.loc?.at(-1);
          if (fields.includes(name)) markField(name, true);
        }
        showStatus('Revisa los datos marcados e inténtalo de nuevo.', true);
        form.querySelector('[aria-invalid="true"]')?.focus();
      } else {
        throw new Error('No se pudo enviar la solicitud');
      }
    } catch {
      showStatus('No pudimos enviar tu solicitud. Escríbenos a contacto@vecinoclub.cl o por WhatsApp al +56 9 7850 5946.', true);
    } finally {
      sending = false;
      button.disabled = false;
      button.textContent = 'Enviar solicitud';
      form.setAttribute('aria-busy', 'false');
    }
  });
}
