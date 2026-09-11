import 'server-only';

/** List views never include delivery address/contact; use these only if a list projection later adds a display hint. */
export function maskDisplayName(value: string | null | undefined) {
  if (!value) return null;
  const chars = [...value.trim()];
  if (chars.length < 2) return '*';
  return `${chars[0]}${'*'.repeat(chars.length - 1)}`;
}

export function maskContact(value: string | null | undefined) {
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 4 ? `***-****-${digits.slice(-4)}` : '***';
}

/** Request bodies, addresses, names, contacts and free-text memos must never enter an audit event. */
export function auditMetadata(input: { action: string; fromStatus?: string | null; toStatus?: string | null; requestId: string }) {
  return {
    action: input.action,
    fromStatus: input.fromStatus ?? null,
    toStatus: input.toStatus ?? null,
    requestId: input.requestId,
  };
}

export function requireDemoRuntime() {
  if (process.env.DEMO_MODE !== 'true') throw new Error('DEMO_MODE_REQUIRED');
}
