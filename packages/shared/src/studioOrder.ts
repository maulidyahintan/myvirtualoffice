// Which part the Recording Studio moves to; pure and free of Node imports, so the browser can use it.
/**
 * The next part the Recording Studio moves to: the first one not recorded yet after `after` (-1: from the start)
 * that the owner must read; parts the AI voice reads are only recorded when the owner picks them. Wraps round to
 * the start; stays at `after` (or 0) when nothing is left.
 */
export function nextPartToRecord(saved: readonly boolean[], aiVoiced: readonly boolean[], after: number): number {
  const open = (i: number) => !saved[i] && !aiVoiced[i];
  const ahead = saved.findIndex((_, i) => i > after && open(i));
  if (ahead >= 0) return ahead;
  const fromStart = saved.findIndex((_, i) => open(i));
  return fromStart >= 0 ? fromStart : Math.max(0, after);
}

