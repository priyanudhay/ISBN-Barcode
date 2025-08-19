import { describe, it, expect } from 'vitest';
import { 
  normalizeIsbn, 
  computeCheckDigit, 
  verifyCheckDigit, 
  coerceToEan13 
} from '../ean13';

describe('EAN-13 Utilities', () => {
  describe('normalizeIsbn', () => {
    it('should remove spaces and hyphens', () => {
      expect(normalizeIsbn('978-0-123456-78-9')).toBe('9780123456789');
      expect(normalizeIsbn('978 0 123456 78 9')).toBe('9780123456789');
      expect(normalizeIsbn('978-0 123456-78 9')).toBe('9780123456789');
    });

    it('should remove non-digit characters', () => {
      expect(normalizeIsbn('978abc0123456789')).toBe('9780123456789');
      expect(normalizeIsbn('978.0.123456.78.9')).toBe('9780123456789');
    });

    it('should handle empty string', () => {
      expect(normalizeIsbn('')).toBe('');
    });
  });

  describe('computeCheckDigit', () => {
    it('should compute correct check digits for known ISBNs', () => {
      // Known test cases
      expect(computeCheckDigit('978014312712')).toBe('9'); // 9780143127129
      expect(computeCheckDigit('978032157351')).toBe('8'); // 9780321573518
      expect(computeCheckDigit('978013110362')).toBe('7'); // 9780131103627
      expect(computeCheckDigit('978013476904')).toBe('5'); // 9780134769045
    });

    it('should throw error for invalid length', () => {
      expect(() => computeCheckDigit('12345')).toThrow('ISBN must be exactly 12 digits');
      expect(() => computeCheckDigit('1234567890123')).toThrow('ISBN must be exactly 12 digits');
    });

    it('should throw error for non-digits', () => {
      expect(() => computeCheckDigit('97801431271a')).toThrow('ISBN must contain only digits');
    });
  });

  describe('verifyCheckDigit', () => {
    it('should verify correct 13-digit ISBNs', () => {
      expect(verifyCheckDigit('9780143127129')).toBe(true);
      expect(verifyCheckDigit('9780321573518')).toBe(true);
      expect(verifyCheckDigit('9780131103627')).toBe(true);
      expect(verifyCheckDigit('9780134769045')).toBe(true);
    });

    it('should reject incorrect check digits', () => {
      expect(verifyCheckDigit('9780143127120')).toBe(false); // Wrong check digit
      expect(verifyCheckDigit('9780321573510')).toBe(false); // Wrong check digit
    });

    it('should reject invalid lengths', () => {
      expect(verifyCheckDigit('12345')).toBe(false);
      expect(verifyCheckDigit('12345678901234')).toBe(false);
    });

    it('should handle non-numeric input', () => {
      expect(verifyCheckDigit('978014312712a')).toBe(false);
    });
  });

  describe('coerceToEan13', () => {
    it('should compute check digit for 12-digit input', () => {
      expect(coerceToEan13('978014312712')).toBe('9780143127129');
      expect(coerceToEan13('978032157351')).toBe('9780321573518');
    });

    it('should verify and return 13-digit input', () => {
      expect(coerceToEan13('9780143127129')).toBe('9780143127129');
      expect(coerceToEan13('9780321573518')).toBe('9780321573518');
    });

    it('should handle input with separators', () => {
      expect(coerceToEan13('978-0-143127-12')).toBe('9780143127129');
      expect(coerceToEan13('978 0 143127 129')).toBe('9780143127129');
    });

    it('should throw error for invalid 13-digit check digit', () => {
      expect(() => coerceToEan13('9780143127120')).toThrow('Invalid check digit for 13-digit ISBN');
    });

    it('should throw error for invalid lengths', () => {
      expect(() => coerceToEan13('12345')).toThrow('Invalid ISBN length: 5. Must be 12 or 13 digits.');
      expect(() => coerceToEan13('12345678901234')).toThrow('Invalid ISBN length: 14. Must be 12 or 13 digits.');
    });

    it('should throw error for empty input', () => {
      expect(() => coerceToEan13('')).toThrow('Invalid ISBN length: 0. Must be 12 or 13 digits.');
    });
  });
});
