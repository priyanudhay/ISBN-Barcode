import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bwipjs from 'bwip-js';
import PDFDocument from 'pdfkit';
import SVGtoPDF from 'svg-to-pdfkit';
import { LRUCache } from 'lru-cache';
import { coerceToEan13 } from '@/lib/ean13';

// LRU cache for barcode generation (500 items, 10 minutes TTL)
const cache = new LRUCache<string, Buffer>({
  max: 500,
  ttl: 10 * 60 * 1000, // 10 minutes
});

// Validation schema
const BarcodeQuerySchema = z.object({
  isbn: z.string().min(1, 'ISBN is required'),
  fmt: z.enum(['png', 'svg', 'pdf']).default('png'),
  scale: z.coerce.number().min(1).max(6).default(3),
  includetext: z.coerce.boolean().default(true),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = BarcodeQuerySchema.parse({
      isbn: searchParams.get('isbn'),
      fmt: searchParams.get('fmt'),
      scale: searchParams.get('scale'),
      includetext: searchParams.get('includetext'),
    });

    // Validate and normalize ISBN
    let ean13: string;
    try {
      ean13 = coerceToEan13(params.isbn);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Invalid ISBN' },
        { status: 400 }
      );
    }

    // Create cache key
    const cacheKey = `${ean13}|${params.fmt}|${params.scale}|${params.includetext}`;
    
    // Check cache first
    const cached = cache.get(cacheKey);
    if (cached) {
      const contentType = getContentType(params.fmt);
      return new NextResponse(cached, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="ean13-${ean13}.${params.fmt}"`,
        },
      });
    }

    // Generate barcode based on format
    let buffer: Buffer;
    let contentType: string;

    switch (params.fmt) {
      case 'svg':
        const svgString = bwipjs.toSVG({
          bcid: 'ean13',
          text: ean13,
          scale: params.scale,
          includetext: params.includetext,
          textxalign: 'center',
        });
        buffer = Buffer.from(svgString, 'utf8');
        contentType = 'image/svg+xml';
        break;

      case 'png':
        buffer = bwipjs.toBuffer({
          bcid: 'ean13',
          text: ean13,
          scale: params.scale,
          includetext: params.includetext,
          textxalign: 'center',
        });
        contentType = 'image/png';
        break;

      case 'pdf':
        // Generate SVG first, then convert to PDF
        const svgForPdf = bwipjs.toSVG({
          bcid: 'ean13',
          text: ean13,
          scale: params.scale,
          includetext: params.includetext,
          textxalign: 'center',
        });
        
        buffer = await generatePDF(svgForPdf);
        contentType = 'application/pdf';
        break;

      default:
        return NextResponse.json(
          { error: 'Unsupported format' },
          { status: 400 }
        );
    }

    // Cache the result
    cache.set(cacheKey, buffer);

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="ean13-${ean13}.${params.fmt}"`,
      },
    });

  } catch (error) {
    console.error('Barcode generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate barcode' },
      { status: 500 }
    );
  }
}

function getContentType(format: string): string {
  switch (format) {
    case 'svg': return 'image/svg+xml';
    case 'png': return 'image/png';
    case 'pdf': return 'application/pdf';
    default: return 'application/octet-stream';
  }
}

async function generatePDF(svgString: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ 
      size: 'A4',
      margin: 50,
      autoFirstPage: false 
    });
    
    const buffers: Buffer[] = [];
    
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // Add a page and center the barcode
    doc.addPage();
    
    try {
      // Parse SVG dimensions to center it properly
      const widthMatch = svgString.match(/width="(\d+)"/);
      const heightMatch = svgString.match(/height="(\d+)"/);
      
      const svgWidth = widthMatch ? parseInt(widthMatch[1]) : 200;
      const svgHeight = heightMatch ? parseInt(heightMatch[1]) : 100;
      
      const pageWidth = doc.page.width - 100; // Account for margins
      const pageHeight = doc.page.height - 100;
      
      const x = (pageWidth - svgWidth) / 2 + 50;
      const y = (pageHeight - svgHeight) / 2 + 50;
      
      SVGtoPDF(doc, svgString, x, y);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
