// Contact form: validate in the browser, then open the visitor's mail app (mailto:).
// Nothing is sent from this website (decisions D3). Runs only if the form exists.
import { buildMailto, validateContact, type ContactInput } from '../lib/validate';

const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
if (form) {
  // The form needs this script (it builds the mailto: link), so it stays hidden without JS;
  // the contact links above work either way.
  form.hidden = false;
  const messages = JSON.parse(form.dataset.messages ?? '{}') as Record<string, string>;
  const to = `${form.dataset.u}@${form.dataset.d}`;
  const fields = ['name', 'email', 'message'] as const;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const input: ContactInput = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      message: String(data.get('message') ?? '')
    };
    const errors = validateContact(input);
    let first: HTMLElement | null = null;
    for (const key of fields) {
      const el = form.elements.namedItem(key) as HTMLInputElement | HTMLTextAreaElement;
      const out = form.querySelector<HTMLElement>(`#cf-${key}-err`);
      const err = errors[key];
      el.setAttribute('aria-invalid', err ? 'true' : 'false');
      if (out) out.textContent = err ? (messages[err] ?? '') : '';
      if (err && !first) first = el;
    }
    if (first) {
      first.focus();
      return;
    }
    window.location.href = buildMailto(to, messages.subject ?? '', input);
  });
}
