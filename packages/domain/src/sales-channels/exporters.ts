import type { GeneratedChannelExport, NormalizedExportRecord } from '../sales-channels.js';

const csvColumns = ['internal_item_id', 'sku', 'title', 'description', 'price_rub', 'currency', 'quantity', 'availability', 'images', 'canonical_url'] as const;

function escapeCsv(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function escapeXml(value: string | number): string {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

function rubles(priceMinor: number): string {
  return (priceMinor / 100).toFixed(2);
}

export function generateCsvExport(records: NormalizedExportRecord[], filename = 'channel-export.csv'): GeneratedChannelExport {
  const lines = [csvColumns.join(',')];
  for (const record of records) {
    lines.push([
      record.internalItemId,
      record.sku,
      record.title,
      record.description,
      rubles(record.priceMinor),
      record.currency,
      record.quantity,
      record.availabilityStatus,
      record.imageUrls.join('|'),
      record.canonicalProductUrl,
    ].map(escapeCsv).join(','));
  }

  return { format: 'csv', contentType: 'text/csv; charset=utf-8', filename, body: `\uFEFF${lines.join('\n')}`, recordCount: records.length };
}

export function generateXmlExport(records: NormalizedExportRecord[], filename = 'channel-export.xml'): GeneratedChannelExport {
  const offers = records.map((record) => `<offer internal-id="${escapeXml(record.internalItemId)}"><sku>${escapeXml(record.sku)}</sku><name>${escapeXml(record.title)}</name><description>${escapeXml(record.description)}</description><price currency="${record.currency}">${escapeXml(rubles(record.priceMinor))}</price><quantity>${record.quantity}</quantity><availability>${record.availabilityStatus}</availability>${record.imageUrls.map((url) => `<picture>${escapeXml(url)}</picture>`).join('')}<url>${escapeXml(record.canonicalProductUrl)}</url></offer>`).join('');
  return { format: 'xml', contentType: 'application/xml; charset=utf-8', filename, body: `<?xml version="1.0" encoding="UTF-8"?><offers>${offers}</offers>`, recordCount: records.length };
}
