const HTML_PATTERNS = [
  /(<script\b[^>]*>[\s\S]*?<\/script>)/gi,
  /(<[^>]+>)/g,
  /(javascript:|data:|vbscript:)/gi,
];

export function sanitiseInput(input: string): string {
  if (!input || typeof input !== 'string') return '';
  let cleaned = input.trim();
  for (const pattern of HTML_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }
  return cleaned.slice(0, 500);
}

export function sanitiseSearchQuery(query: string): string {
  if (!query || typeof query !== 'string') return '';
  return query
    .trim()
    .replace(/[^a-zA-Z0-9\s\-'.,]/g, '')
    .slice(0, 100);
}

export function sanitiseBarcodeInput(barcode: string): string {
  if (!barcode || typeof barcode !== 'string') return '';
  return barcode.replace(/[^0-9]/g, '').slice(0, 14);
}

export function sanitiseAIMessage(message: string): string {
  if (!message || typeof message !== 'string') return '';
  return message
    .trim()
    .replace(/(<[^>]+>)/g, '')
    .replace(/(javascript:|data:)/gi, '')
    .slice(0, 1000);
}