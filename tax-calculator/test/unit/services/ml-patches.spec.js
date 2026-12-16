import taxCodeService from '../../../src/services/tax-code.service.js';
import taxOrchestrator from '../../../src/services/tax-orchestrator.service.js';
import TaxJurisdictionMismatchError from '../../../src/errors/taxJurisdictionMismatch.error.js';

const MAP = JSON.stringify({ attribute: 'formatCode', map: { ebook: 'txcd_10305001', looseleaf: 'txcd_37050001' } });
const li = (key) => ({ id: 'l1', productId: 'p1', variant: { attributes: [{ name: 'formatCode', value: { key, label: key } }] } });
const cat = [{ custom: { fields: { connectorStripeTax_TaxCode: 'txcd_20060358' } } }];

describe('ML patch: variant attribute tax code', () => {
  afterEach(() => { delete process.env.TAX_CODE_ATTRIBUTE_MAPPING_JSON; });
  it('prefers the attribute mapping over the category', () => {
    process.env.TAX_CODE_ATTRIBUTE_MAPPING_JSON = MAP;
    expect(taxCodeService.getTaxCodeForProduct(li('looseleaf'), cat)).toBe('txcd_37050001');
    expect(taxCodeService.getTaxCodeForProduct(li('ebook'), cat)).toBe('txcd_10305001');
  });
  it('falls back to the category for unmapped values or no env', () => {
    process.env.TAX_CODE_ATTRIBUTE_MAPPING_JSON = MAP;
    expect(taxCodeService.getTaxCodeForProduct(li('achieve'), cat)).toBe('txcd_20060358');
    delete process.env.TAX_CODE_ATTRIBUTE_MAPPING_JSON;
    expect(taxCodeService.getTaxCodeForProduct(li('looseleaf'), cat)).toBe('txcd_20060358');
  });
  it('ignores invalid JSON', () => {
    process.env.TAX_CODE_ATTRIBUTE_MAPPING_JSON = '{nope';
    expect(taxCodeService.getTaxCodeForProduct(li('looseleaf'), cat)).toBe('txcd_20060358');
  });
});

describe('ML patch: ZIP/state mismatch guard', () => {
  const calc = (state, resolved) => ({
    customer_details: { address: { country: 'US', state, postal_code: '99999' } },
    tax_breakdown: [{ tax_rate_details: { state: resolved } }]
  });
  it('throws when the resolved state differs', () => {
    expect(() => taxOrchestrator.assertStateMatchesPostalCode([calc('NY', 'ID')]))
      .toThrow(TaxJurisdictionMismatchError);
  });
  it('passes when states match or no breakdown', () => {
    expect(() => taxOrchestrator.assertStateMatchesPostalCode([calc('ny', 'NY')])).not.toThrow();
    expect(() => taxOrchestrator.assertStateMatchesPostalCode([{ customer_details: { address: { country: 'US', state: 'NY' } }, tax_breakdown: [] }])).not.toThrow();
  });
});
