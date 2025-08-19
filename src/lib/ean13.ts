/**
 * EAN-13 barcode utilities for ISBN processing
 */

/**
 * Normalizes ISBN input by removing spaces, hyphens, and non-digit characters
 */
export function normalizeIsbn(input: string): string {
  return input.replace(/[^0-9]/g, '');
}

/**
 * Computes the EAN-13 check digit for a 12-digit ISBN
 * Algorithm: Sum odd positions * 1 + even positions * 3, then (10 - (sum % 10)) % 10
 */
export function computeCheckDigit(isbn12: string): string {
  if (isbn12.length !== 12) {
    throw new Error('ISBN must be exactly 12 digits');
  }

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(isbn12[i], 10);
    if (isNaN(digit)) {
      throw new Error('ISBN must contain only digits');
    }
    // Odd positions (1st, 3rd, 5th...) multiply by 1
    // Even positions (2nd, 4th, 6th...) multiply by 3
    sum += digit * (i % 2 === 0 ? 1 : 3);
  }

  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit.toString();
}

/**
 * Verifies the check digit of a 13-digit EAN-13 code
 */
export function verifyCheckDigit(isbn13: string): boolean {
  if (isbn13.length !== 13) {
    return false;
  }

  try {
    const isbn12 = isbn13.slice(0, 12);
    const providedCheckDigit = isbn13[12];
    const computedCheckDigit = computeCheckDigit(isbn12);
    return providedCheckDigit === computedCheckDigit;
  } catch {
    return false;
  }
}

/**
 * Coerces input to a valid 13-digit EAN-13 code
 * Accepts 12 digits (computes check digit) or 13 digits (verifies check digit)
 */
export function coerceToEan13(input: string): string {
  const normalized = normalizeIsbn(input);

  if (normalized.length === 12) {
    const checkDigit = computeCheckDigit(normalized);
    return normalized + checkDigit;
  }

  if (normalized.length === 13) {
    if (!verifyCheckDigit(normalized)) {
      throw new Error('Invalid check digit for 13-digit ISBN');
    }
    return normalized;
  }

  throw new Error(`Invalid ISBN length: ${normalized.length}. Must be 12 or 13 digits.`);
}
