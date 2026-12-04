export function getPage(raw: string | undefined, total: number, pageSize: number) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const requested = raw && /^\d+$/.test(raw) ? Number(raw) : 1;
  const current = Math.min(last, Math.max(1, requested));
  return { current, last, offset: (current - 1) * pageSize };
}
