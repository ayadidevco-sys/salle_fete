/**
 * RFC-4180 CSV exporter with spreadsheet formula-injection protection.
 * Normalizes embedded newlines and prefixes cells starting with leading whitespace/control chars
 * followed by '=', '+', '-', '@', or starting with '\t', '\r', '\n', with a single quote.
 */
export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const str = raw.replace(/\r?\n/g, ' ');
  const isFormulaRisk =
    /^[\s\x00-\x1f]*[=+\-@]/.test(raw) || /^[\t\r\n]/.test(raw);
  const formulaSafe = isFormulaRisk ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const lines = [
    headers.map(sanitizeCsvCell).join(';'),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(';')),
  ];
  // Include UTF-8 BOM so Excel opens French accents & Arabic cleanly
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
