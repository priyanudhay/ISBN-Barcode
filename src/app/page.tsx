'use client';

import { useState, useEffect, useCallback } from 'react';
import { coerceToEan13 } from '@/lib/ean13';

type Format = 'png' | 'svg' | 'pdf';

export default function Home() {
  const [isbn, setIsbn] = useState('');
  const [format, setFormat] = useState<Format>('png');
  const [scale, setScale] = useState(3);
  const [includeText, setIncludeText] = useState(true);
  const [preview, setPreview] = useState<string>('');
  const [previewError, setPreviewError] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [validationError, setValidationError] = useState<string>('');

  // Debounced preview generation
  const generatePreview = useCallback(async (inputIsbn: string) => {
    if (!inputIsbn.trim()) {
      setPreview('');
      setPreviewError('');
      setValidationError('');
      return;
    }

    try {
      const ean13 = coerceToEan13(inputIsbn);
      setValidationError('');

      // Generate SVG preview client-side using dynamic import
      const bwipjs = await import('bwip-js');
      const svgString = bwipjs.toSVG({
        bcid: 'ean13',
        text: ean13,
        scale: 2, // Fixed scale for preview
        includetext: includeText,
        textxalign: 'center',
      });
      
      setPreview(svgString);
      setPreviewError('');
    } catch (error) {
      setPreview('');
      setPreviewError('Preview failed');
      setValidationError(error instanceof Error ? error.message : 'Invalid ISBN');
    }
  }, [includeText]);

  // Debounce preview updates
  useEffect(() => {
    const timer = setTimeout(() => {
      generatePreview(isbn);
    }, 300);

    return () => clearTimeout(timer);
  }, [isbn, includeText, generatePreview]);

  const handleIsbnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow digits, spaces, and hyphens while typing
    const filtered = value.replace(/[^0-9\s-]/g, '');
    setIsbn(filtered);
  };

  const handleDownload = async () => {
    if (!isbn.trim()) return;

    setIsDownloading(true);
    try {
      const ean13 = coerceToEan13(isbn);
      const params = new URLSearchParams({
        isbn: ean13,
        fmt: format,
        scale: scale.toString(),
        includetext: includeText.toString(),
      });

      const response = await fetch(`/api/barcode?${params}`);
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Download failed');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ean13-${ean13}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : 'Download failed');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleDownload();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            ISBN Barcode Generator
          </h1>
          <p className="text-lg text-gray-600">
            Generate EAN-13 barcodes from ISBN numbers in multiple formats
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* ISBN Input */}
            <div>
              <label htmlFor="isbn" className="block text-sm font-medium text-gray-700 mb-2">
                ISBN Number
              </label>
              <input
                type="text"
                id="isbn"
                value={isbn}
                onChange={handleIsbnChange}
                placeholder="Enter 12 or 13 digits (spaces and hyphens allowed)"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
                aria-describedby="isbn-help isbn-error"
              />
              <p id="isbn-help" className="mt-2 text-sm text-gray-500">
                Enter 12 or 13 digits. We'll compute or verify the check digit automatically.
              </p>
              {validationError && (
                <p id="isbn-error" className="mt-2 text-sm text-red-600">
                  {validationError}
                </p>
              )}
            </div>

            {/* Format Selection */}
            <div>
              <label htmlFor="format" className="block text-sm font-medium text-gray-700 mb-2">
                Output Format
              </label>
              <select
                id="format"
                value={format}
                onChange={(e) => setFormat(e.target.value as Format)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="png">PNG (Raster Image)</option>
                <option value="svg">SVG (Vector Image)</option>
                <option value="pdf">PDF (Document)</option>
              </select>
            </div>

            {/* Scale Slider */}
            <div>
              <label htmlFor="scale" className="block text-sm font-medium text-gray-700 mb-2">
                Scale: {scale}x
              </label>
              <input
                type="range"
                id="scale"
                min="1"
                max="6"
                value={scale}
                onChange={(e) => setScale(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>1x</span>
                <span>6x</span>
              </div>
            </div>

            {/* Include Text Checkbox */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="includeText"
                checked={includeText}
                onChange={(e) => setIncludeText(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="includeText" className="ml-2 text-sm text-gray-700">
                Show human-readable text below barcode
              </label>
            </div>

            {/* Download Button */}
            <button
              type="submit"
              disabled={!isbn.trim() || isDownloading || !!validationError}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition duration-200 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              {isDownloading ? 'Generating...' : `Download ${format.toUpperCase()}`}
            </button>
          </form>

          {/* Live Preview */}
          {(preview || previewError) && (
            <div className="mt-8 border-t pt-8">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Live Preview</h3>
              <div className="bg-gray-50 rounded-lg p-6 flex items-center justify-center min-h-[120px]">
                {preview ? (
                  <div dangerouslySetInnerHTML={{ __html: preview }} />
                ) : (
                  <p className="text-red-600 text-sm">{previewError}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            EAN-13 barcodes are compatible with ISBN-13 numbers.{' '}
            <a 
              href="https://en.wikipedia.org/wiki/International_Article_Number" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 underline"
            >
              Learn more
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
