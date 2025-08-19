import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../route';

// Mock bwip-js
vi.mock('bwip-js', () => ({
  default: {
    toSVG: vi.fn(() => '<svg>mock svg</svg>'),
    toBuffer: vi.fn(() => Buffer.from('mock png data')),
  },
}));

// Mock pdfkit and svg-to-pdfkit
vi.mock('pdfkit', () => ({
  default: vi.fn(() => ({
    addPage: vi.fn(),
    page: { width: 595, height: 842 },
    on: vi.fn((event, callback) => {
      if (event === 'end') {
        setTimeout(() => callback(), 0);
      }
    }),
    end: vi.fn(),
  })),
}));

vi.mock('svg-to-pdfkit', () => ({
  default: vi.fn(),
}));

describe('/api/barcode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET', () => {
    it('should generate PNG barcode for valid 12-digit ISBN', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=978014312712&fmt=png');
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('image/png');
      expect(response.headers.get('Content-Disposition')).toContain('ean13-9780143127129.png');
    });

    it('should generate SVG barcode for valid 13-digit ISBN', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=9780143127129&fmt=svg');
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('image/svg+xml');
      expect(response.headers.get('Content-Disposition')).toContain('ean13-9780143127129.svg');
    });

    it('should generate PDF barcode', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=9780143127129&fmt=pdf');
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('application/pdf');
      expect(response.headers.get('Content-Disposition')).toContain('ean13-9780143127129.pdf');
    });

    it('should use default parameters when not provided', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=9780143127129');
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('image/png'); // Default format
    });

    it('should validate scale parameter', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=9780143127129&scale=10');
      const response = await GET(request);

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain('scale');
    });

    it('should reject invalid ISBN', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=invalid');
      const response = await GET(request);

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toBeDefined();
    });

    it('should reject missing ISBN', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode');
      const response = await GET(request);

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain('required');
    });

    it('should reject invalid format', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=9780143127129&fmt=invalid');
      const response = await GET(request);

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toBeDefined();
    });

    it('should handle includetext parameter', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=9780143127129&includetext=false');
      const response = await GET(request);

      expect(response.status).toBe(200);
    });

    it('should reject invalid check digit for 13-digit ISBN', async () => {
      const request = new NextRequest('http://localhost:3000/api/barcode?isbn=9780143127120'); // Wrong check digit
      const response = await GET(request);

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain('check digit');
    });
  });
});
