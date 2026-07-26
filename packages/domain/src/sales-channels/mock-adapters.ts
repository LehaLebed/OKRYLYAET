import type { GeneratedChannelExport, NormalizedExportRecord, SalesChannelAdapter, SalesChannelCode } from '../sales-channels.js';
import { generateCsvExport, generateXmlExport } from './exporters.js';

class FileAndMockApiAdapter implements SalesChannelAdapter {
  constructor(readonly channelCode: SalesChannelCode, private readonly supportedFormats: readonly ('csv' | 'xml')[]) {}

  validateListing(record: NormalizedExportRecord) {
    const errors = [record.sku ? '' : 'SKU is required.', record.title ? '' : 'Title is required.', record.canonicalProductUrl ? '' : 'Canonical URL is required.'].filter(Boolean);
    return errors.length ? { valid: false as const, errors } : { valid: true as const, errors: [] };
  }

  generateExport(records: NormalizedExportRecord[], format: 'csv' | 'xml'): GeneratedChannelExport {
    if (!this.supportedFormats.includes(format)) throw new Error(`${this.channelCode} mock adapter does not support ${format}.`);
    return format === 'csv' ? generateCsvExport(records, `${this.channelCode}-export.csv`) : generateXmlExport(records, `${this.channelCode}-export.xml`);
  }

  async publishListing(_record: NormalizedExportRecord, _idempotencyKey: string) { return { supported: false }; }
  async updateListing(_externalListingId: string, _record: NormalizedExportRecord, _idempotencyKey: string) { return { supported: false }; }
  async deactivateListing(_externalListingId: string, _idempotencyKey: string) { return { supported: false }; }
  async getListingStatus(_externalListingId: string) { return { supported: false }; }
}

export const farpostMockAdapter = new FileAndMockApiAdapter('farpost', ['csv', 'xml']);
export const avitoMockAdapter = new FileAndMockApiAdapter('avito', ['csv', 'xml']);
export const japancarMockAdapter = new FileAndMockApiAdapter('japancar', ['csv', 'xml']);
