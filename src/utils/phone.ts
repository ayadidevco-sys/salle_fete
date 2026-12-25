/**
 * Formats Tunisian phone input progressively to `+216 XX XXX XXX` without requiring manual spaces.
 * Accepts raw 8-digit numbers (`27422459`), `+216...`, or `00216...`.
 */
export function formatTunisianPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  // Strip country code if present so we always format the 8 local digits consistently
  if (digits.startsWith('00216')) {
    digits = digits.slice(5);
  } else if (digits.startsWith('216')) {
    digits = digits.slice(3);
  }

  // If user cleared down to only the prefix "+216", return empty so input can be cleared
  if (!digits) return '';

  // Cap at standard 8 Tunisian subscriber digits
  digits = digits.slice(0, 8);

  const p1 = digits.slice(0, 2);
  const p2 = digits.slice(2, 5);
  const p3 = digits.slice(5, 8);

  const groups = [p1, p2, p3].filter(Boolean).join(' ');
  return `+216 ${groups}`;
}
