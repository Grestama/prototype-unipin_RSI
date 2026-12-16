export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactIDR(amount: number): string {
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  }
  return formatIDR(amount);
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function nowSqlTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  qris: 'QRIS',
  ewallet: 'E-Wallet',
  virtual_account: 'Virtual Account',
  card: 'Kartu',
  retail: 'Gerai Retail',
};

export const ROLE_LABELS: Record<string, string> = {
  customer: 'Pelanggan',
  admin: 'Admin',
  finance: 'Finance',
  management: 'Manajemen',
};

export function downloadCSV(filename: string, headers: string[], rows: (string | number | null)[][]) {
  const escape = (v: string | number | null) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ExportReportSection {
  title: string;
  headers: string[];
  rows: (string | number | null)[][];
}

export function downloadJSON(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadMultiSectionCSV(filename: string, sections: ExportReportSection[]) {
  const escape = (v: string | number | null) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const blocks = sections.map((sec) => {
    const headerRow = sec.headers.map(escape).join(',');
    const dataRows = sec.rows.map((r) => r.map(escape).join(','));
    return [`"${sec.title.replace(/"/g, '""')}"`, headerRow, ...dataRows].join('\n');
  });
  const blob = new Blob(['\uFEFF' + blocks.join('\n\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadExcelXLS(
  filename: string,
  reportTitle: string,
  subtitle: string,
  sections: ExportReportSection[]
) {
  const escHtml = (val: string | number | null) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const tablesHtml = sections
    .map(
      (sec) => `
      <h3 style="margin:18px 0 6px;font-family:Arial,sans-serif;font-size:13px;color:#111827;">${escHtml(
        sec.title
      )}</h3>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:11px;width:100%;">
        <thead>
          <tr style="background:#FF6B00;color:#FFFFFF;font-weight:bold;">
            ${sec.headers.map((h) => `<th align="left">${escHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${sec.rows
            .map(
              (r, idx) =>
                `<tr style="background:${idx % 2 === 0 ? '#FFFFFF' : '#F9FAFB'};">${r
                  .map((cell) => `<td>${escHtml(cell)}</td>`)
                  .join('')}</tr>`
            )
            .join('')}
        </tbody>
      </table>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8" /><title>${escHtml(reportTitle)}</title></head>
<body>
  <h2 style="margin:0;font-family:Arial,sans-serif;color:#111827;">${escHtml(reportTitle)}</h2>
  <p style="margin:4px 0 12px;font-family:Arial,sans-serif;font-size:11px;color:#6B7280;">${escHtml(
    subtitle
  )}</p>
  ${tablesHtml}
</body>
</html>`;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
