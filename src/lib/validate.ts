// Pure validation for the contact form (unit-tested in tests/form.spec.ts).
export interface ContactInput {
  name: string;
  email: string;
  message: string;
}
export type ContactErrorKey = 'nameRequired' | 'emailInvalid' | 'messageShort';
export type ContactErrors = Partial<Record<keyof ContactInput, ContactErrorKey>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MESSAGE_MIN = 10;
export const MAX_LEN = { name: 100, email: 254, message: 2000 };

export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();
  if (name.length === 0 || name.length > MAX_LEN.name) errors.name = 'nameRequired';
  if (!EMAIL_RE.test(email) || email.length > MAX_LEN.email) errors.email = 'emailInvalid';
  if (message.length < MESSAGE_MIN || message.length > MAX_LEN.message) errors.message = 'messageShort';
  return errors;
}

/** Builds the mailto: URL. Every user value is URL-encoded, so it cannot inject headers. */
export function buildMailto(to: string, subject: string, input: ContactInput): string {
  const body = `${input.message.trim()}\n\n— ${input.name.trim()} <${input.email.trim()}>`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
