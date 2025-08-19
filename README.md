# ISBN Barcode Generator

A full-stack Next.js 14 application that generates EAN-13 barcodes from ISBN numbers in PNG, SVG, and PDF formats.

## Features

- **Multi-format support**: Generate barcodes in PNG, SVG, and PDF formats
- **Smart ISBN handling**: Accepts 12-digit ISBNs (computes check digit) or 13-digit ISBNs (verifies check digit)
- **Live preview**: Real-time SVG preview as you type
- **Customizable output**: Adjustable scale (1x-6x) and optional human-readable text
- **Input validation**: Comprehensive validation with clear error messages
- **Performance optimized**: LRU caching for repeated requests
- **TypeScript**: Fully typed for better development experience
- **Responsive design**: Modern UI built with Tailwind CSS

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- No API keys or external services required

### Installation

1. **Clone and navigate to the project:**
   ```bash
   cd isbn-barcode
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

### Web Interface

1. Enter a 12 or 13-digit ISBN (spaces and hyphens are automatically removed)
2. Select your preferred format (PNG, SVG, or PDF)
3. Adjust the scale (1x to 6x) for barcode size
4. Toggle human-readable text display
5. Click "Download" to generate and download your barcode

### API Endpoints

#### GET `/api/barcode`

Generate and download a barcode file.

**Query Parameters:**
- `isbn` (required): 12 or 13-digit ISBN
- `fmt` (optional): Output format - `png`, `svg`, or `pdf` (default: `png`)
- `scale` (optional): Scale factor 1-6 (default: `3`)
- `includetext` (optional): Include human-readable text - `true` or `false` (default: `true`)

**Example Requests:**
```bash
# Generate PNG barcode
curl "http://localhost:3000/api/barcode?isbn=9780143127129&fmt=png&scale=3" -o barcode.png

# Generate SVG barcode without text
curl "http://localhost:3000/api/barcode?isbn=978-0-143127-12&fmt=svg&includetext=false" -o barcode.svg

# Generate PDF barcode
curl "http://localhost:3000/api/barcode?isbn=978014312712&fmt=pdf&scale=4" -o barcode.pdf
```

**Response:**
- Success: Binary file with appropriate Content-Type header
- Error: JSON object with error message and 400/500 status code

## Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Code Quality
npm run lint         # Run ESLint
npm run test         # Run unit tests
npm run test:watch   # Run tests in watch mode
```

## Project Structure

```
isbn-barcode/
├── src/
│   ├── app/
│   │   ├── api/barcode/     # API route handler
│   │   ├── globals.css      # Global styles
│   │   ├── layout.tsx       # Root layout
│   │   └── page.tsx         # Main page component
│   └── lib/
│       └── ean13.ts         # EAN-13 utilities
├── package.json
├── next.config.js
├── tailwind.config.ts
└── README.md
```

## Technical Details

### EAN-13 Algorithm

The application implements the standard EAN-13 check digit algorithm:
1. Sum digits in odd positions (1st, 3rd, 5th...) × 1
2. Sum digits in even positions (2nd, 4th, 6th...) × 3
3. Check digit = (10 - (total sum % 10)) % 10

### Caching

- In-memory LRU cache with 500 item limit
- 10-minute TTL for generated barcodes
- Cache key: `ean13|format|scale|includetext`

### Dependencies

**Core:**
- `next` - React framework
- `bwip-js` - Barcode generation
- `zod` - Input validation
- `pdfkit` + `svg-to-pdfkit` - PDF generation
- `lru-cache` - Performance caching

**Development:**
- `typescript` - Type safety
- `tailwindcss` - Styling
- `vitest` - Unit testing
- `eslint` + `prettier` - Code quality

## Deployment

### Vercel (Recommended)

1. **Connect your repository to Vercel**
2. **Deploy automatically** - No additional configuration needed
3. **Environment**: Serverless functions support all formats (PNG, SVG, PDF)

### Other Platforms

The application works on any Node.js hosting platform:
- Netlify Functions
- Railway
- Render
- Heroku

### Docker (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Testing

Run the test suite:
```bash
npm test
```

**Test Coverage:**
- EAN-13 utility functions (compute/verify check digits)
- API route validation and responses
- Error handling for invalid inputs

## Known Limitations

- **EPS format**: Not supported (requires PostScript tools)
- **Batch processing**: Single barcode generation only
- **Rate limiting**: Not implemented (consider adding for production)

## Troubleshooting

### Common Issues

1. **"Module not found" errors**: Run `npm install` to ensure all dependencies are installed
2. **Build failures**: Check Node.js version (requires 18+)
3. **PDF generation issues**: Ensure `canvas` polyfill is properly configured in `next.config.js`

### Development Tips

- Use the live preview to test ISBN validation before downloading
- Check browser console for client-side errors
- API errors return JSON with descriptive error messages

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass: `npm test`
5. Submit a pull request

## License

MIT License - feel free to use this project for personal or commercial purposes.

---

**Need help?** Check the [Next.js documentation](https://nextjs.org/docs) or [bwip-js documentation](https://github.com/metafloor/bwip-js) for more details.
