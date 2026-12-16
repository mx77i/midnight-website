/** RFC 4180 CSV with spreadsheet formula-injection protection. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  const isPlainNumber = /^[+-]?\d[\d\s]*$/.test(s);
  if (/^[=+\-@\t\r]/.test(s) && !isPlainNumber) s = "'" + s;
  if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
