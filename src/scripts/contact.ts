// Contact (decision D13).
// 1. E-mail: the address is stored as two data attributes (user, domain) and joined here, so the
//    built HTML never contains it whole. mailto: is set on the first interaction with a link.
// 2. Copy button: copies the address, shows "Copied" for 2 s, announced by an aria-live region.
// 3. Form (only rendered when a Web3Forms key is set): validates in the browser and sends with fetch.
//    Without JS the form posts to Web3Forms directly, with the browser's own validation.
import { validateContact, type ContactInput } from '../lib/validate';

const addressOf = (el: HTMLElement) => `${el.dataset.u}@${el.dataset.d}`;

// 1. E-mail links (contact row and profile-card icon)
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-email-link]')) {
  const address = addressOf(link);
  // Before the first interaction the link points to the contact section (where the address is shown).
  if (!link.hasAttribute('href')) link.setAttribute('href', '#contact');
  const arm = () => link.setAttribute('href', `mailto:${address}`);
  // 'click' runs before the document-level smooth-scroll handler, so it never sees #contact.
  for (const type of ['pointerenter', 'pointerdown', 'touchstart', 'focus', 'click']) {
    link.addEventListener(type, arm, { once: true, passive: true });
  }
}
for (const el of document.querySelectorAll<HTMLElement>('[data-email-text]')) el.textContent = addressOf(el);

// 2. Copy button
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers or no permission: copy through a temporary, off-screen text field.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.className = 'sr-only';
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-email-copy]')) {
  const label = btn.querySelector<HTMLElement>('[data-copy-label]');
  const status = btn.parentElement?.querySelector<HTMLElement>('[data-copy-status]') ?? null;
  let timer = 0;
  btn.hidden = false;
  btn.addEventListener('click', async () => {
    const ok = await copyText(addressOf(btn));
    window.clearTimeout(timer);
    if (status) status.textContent = '';
    // a new text node in the live region, so a second click is announced again
    window.setTimeout(() => {
      if (status) status.textContent = ok ? (btn.dataset.copied ?? '') : (btn.dataset.failed ?? '');
    }, 50);
    if (!ok) return;
    btn.dataset.state = 'copied';
    if (label) label.textContent = btn.dataset.copied ?? '';
    timer = window.setTimeout(() => {
      delete btn.dataset.state;
      if (label) label.textContent = btn.dataset.copy ?? '';
      if (status) status.textContent = '';
    }, 2000);
  });
}

// 3. Contact form
const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
if (form) {
  form.noValidate = true; // the script shows its own messages next to each field
  const messages = JSON.parse(form.dataset.messages ?? '{}') as Record<string, string>;
  const fields = ['name', 'email', 'message'] as const;
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]')!;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  let sending = false;

  const showStatus = (state: 'success' | 'error', text: string, withAddress = false) => {
    status.dataset.state = state;
    status.textContent = text;
    if (withAddress) {
      const address = addressOf(form);
      const a = document.createElement('a');
      a.href = `mailto:${address}`;
      a.textContent = address;
      status.append(' ', a);
    }
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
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
      if (err) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
      if (out) out.textContent = err ? (messages[err] ?? '') : '';
      if (err && !first) first = el;
    }
    if (first) {
      first.focus();
      return;
    }

    sending = true;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    submitLabel.textContent = messages.sending ?? '';
    status.textContent = '';
    delete status.dataset.state;

    const payload = Object.fromEntries(data.entries());
    delete payload.redirect; // the redirect field is only for the no-JS post
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = (await res.json().catch(() => ({}))) as { success?: boolean };
      if (!res.ok || json.success !== true) throw new Error(`Web3Forms ${res.status}`);
      form.reset();
      showStatus('success', messages.success ?? '');
    } catch {
      showStatus('error', messages.error ?? '', true);
    } finally {
      sending = false;
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      submitLabel.textContent = messages.submit ?? '';
    }
  });
}
