/**
 * Thrown when Stripe resolved the delivery ZIP to a different US state than the address names
 * (ML patch). Stripe derives the jurisdiction from the ZIP, so a mismatched pair would be taxed
 * in the wrong state (often $0 'not_collecting') without any error.
 */
class TaxJurisdictionMismatchError extends Error {
  constructor(addressState, resolvedStates, postalCode) {
    super(
      `Delivery address state "${addressState}" does not match postal code "${postalCode}" ` +
      `(resolved to ${resolvedStates.join(', ')}).`
    );
    this.name = 'TaxJurisdictionMismatchError';
    this.addressState = addressState;
    this.resolvedStates = resolvedStates;
    this.postalCode = postalCode;
    this.statusCode = 400;
  }

  toCommercetoolsError() {
    return {
      code: 'InvalidInput',
      message:
        `Cannot calculate tax: the delivery state "${this.addressState}" does not match postal code ` +
        `"${this.postalCode}" (which belongs to ${this.resolvedStates.join(', ')}). Correct the address and retry.`,
      extensionExtraInfo: {
        originalError: this.name,
        addressState: this.addressState,
        resolvedStates: this.resolvedStates,
        postalCode: this.postalCode
      }
    };
  }
}

export default TaxJurisdictionMismatchError;
