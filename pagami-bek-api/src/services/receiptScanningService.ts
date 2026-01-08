import { logger } from '../utils/logger';

export type OCRProvider = 'google_vision' | 'aws_textract' | 'tesseract' | 'azure_ocr';

export interface ReceiptItem {
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface ParsedReceipt {
  merchantName?: string;
  merchantAddress?: string;
  date?: Date;
  time?: string;
  items: ReceiptItem[];
  subtotal?: number;
  tax?: number;
  tip?: number;
  total: number;
  currency: string;
  paymentMethod?: string;
  rawText: string;
  confidence: number;
}

export interface ScanResult {
  success: boolean;
  receipt?: ParsedReceipt;
  error?: string;
  processingTime: number;
}

export interface OCRConfig {
  provider: OCRProvider;
  apiKey?: string;
  region?: string;
  language?: string;
}

// Common patterns for receipt parsing
const PATTERNS = {
  // Total amount patterns
  total: /(?:total|totaal|bedrag|te betalen|amount due|grand total)[:\s]*€?\s*(\d+[,.]?\d*)/i,
  totalFallback: /€\s*(\d+[,.]?\d*)\s*$/m,
  
  // Subtotal patterns
  subtotal: /(?:subtotal|subtotaal|netto)[:\s]*€?\s*(\d+[,.]?\d*)/i,
  
  // Tax patterns (BTW in Dutch)
  tax: /(?:btw|vat|tax|tva)[:\s]*€?\s*(\d+[,.]?\d*)/i,
  taxPercentage: /(?:btw|vat|tax)\s*(\d+)%/i,
  
  // Tip patterns
  tip: /(?:tip|fooi|gratuity|service)[:\s]*€?\s*(\d+[,.]?\d*)/i,
  
  // Date patterns
  date: /(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})/,
  dateISO: /(\d{4}[-/.]\d{2}[-/.]\d{2})/,
  
  // Time patterns
  time: /(\d{1,2}:\d{2}(?::\d{2})?)/,
  
  // Item line pattern (quantity, description, price)
  itemLine: /^\s*(\d+)\s*[xX]?\s+(.+?)\s+€?\s*(\d+[,.]?\d*)\s*$/,
  itemLineAlt: /^(.+?)\s+(\d+)\s*[xX]\s*€?\s*(\d+[,.]?\d*)\s+€?\s*(\d+[,.]?\d*)\s*$/,
  
  // Currency detection
  currency: /(?:€|EUR|eur)/i,
  currencyUSD: /(?:\$|USD|usd)/i,
  currencyGBP: /(?:£|GBP|gbp)/i,
};

class ReceiptScanningService {
  private config: OCRConfig = {
    provider: 'tesseract',
    language: 'nld+eng', // Dutch and English
  };

  /**
   * Configure the OCR provider
   */
  configure(config: Partial<OCRConfig>): void {
    this.config = { ...this.config, ...config };
    logger.info('Receipt scanning configured', { provider: this.config.provider });
  }

  /**
   * Process receipt image and extract data
   */
  async scanReceipt(imageData: string | Buffer): Promise<ScanResult> {
    const startTime = Date.now();

    try {
      // Perform OCR based on configured provider
      const rawText = await this.performOCR(imageData);

      if (!rawText || rawText.trim().length === 0) {
        return {
          success: false,
          error: 'No text detected in image',
          processingTime: Date.now() - startTime,
        };
      }

      // Parse the OCR text
      const receipt = this.parseReceiptText(rawText);

      return {
        success: true,
        receipt,
        processingTime: Date.now() - startTime,
      };
    } catch (error) {
      logger.error('Receipt scanning failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime: Date.now() - startTime,
      };
    }
  }

  /**
   * Perform OCR on image data
   */
  private async performOCR(imageData: string | Buffer): Promise<string> {
    switch (this.config.provider) {
      case 'google_vision':
        return this.ocrGoogleVision(imageData);
      case 'aws_textract':
        return this.ocrAWSTextract(imageData);
      case 'azure_ocr':
        return this.ocrAzure(imageData);
      case 'tesseract':
      default:
        return this.ocrTesseract(imageData);
    }
  }

  /**
   * Tesseract OCR (local/free)
   */
  private async ocrTesseract(_imageData: string | Buffer): Promise<string> {
    // In a real implementation, this would use tesseract.js
    // For now, return empty to be handled by tests
    throw new Error('Tesseract OCR not implemented - install tesseract.js');
  }

  /**
   * Google Cloud Vision OCR
   */
  private async ocrGoogleVision(_imageData: string | Buffer): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('Google Vision API key required');
    }
    // In a real implementation, this would call Google Vision API
    throw new Error('Google Vision OCR not implemented');
  }

  /**
   * AWS Textract OCR
   */
  private async ocrAWSTextract(_imageData: string | Buffer): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('AWS credentials required');
    }
    // In a real implementation, this would call AWS Textract
    throw new Error('AWS Textract OCR not implemented');
  }

  /**
   * Azure OCR
   */
  private async ocrAzure(_imageData: string | Buffer): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('Azure OCR API key required');
    }
    // In a real implementation, this would call Azure OCR API
    throw new Error('Azure OCR not implemented');
  }

  /**
   * Parse OCR text into structured receipt data
   */
  parseReceiptText(text: string): ParsedReceipt {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    const receipt: ParsedReceipt = {
      items: [],
      total: 0,
      currency: this.detectCurrency(text),
      rawText: text,
      confidence: 0,
    };

    // Extract merchant info (usually first few lines)
    receipt.merchantName = this.extractMerchantName(lines);
    receipt.merchantAddress = this.extractMerchantAddress(lines);

    // Extract date and time
    const dateMatch = this.extractDate(text);
    if (dateMatch) {
      receipt.date = dateMatch;
    }

    const timeMatch = text.match(PATTERNS.time);
    if (timeMatch) {
      receipt.time = timeMatch[1];
    }

    // Extract totals
    receipt.total = this.extractTotal(text);
    receipt.subtotal = this.extractSubtotal(text);
    receipt.tax = this.extractTax(text);
    receipt.tip = this.extractTip(text);

    // Extract line items
    receipt.items = this.extractItems(lines);

    // Calculate confidence score
    receipt.confidence = this.calculateConfidence(receipt);

    return receipt;
  }

  /**
   * Extract merchant name from first lines
   */
  private extractMerchantName(lines: string[]): string | undefined {
    // Usually the merchant name is in the first 1-3 lines
    // Look for lines that are all caps or have business-like names
    for (let i = 0; i < Math.min(3, lines.length); i++) {
      const line = lines[i];
      // Skip very short lines or lines with lots of special chars
      if (line.length > 3 && !/^[\d\s\-\+\(\)]+$/.test(line)) {
        // Skip lines that look like addresses
        if (!/^\d+\s+\w/.test(line) && !/\d{4}\s*[A-Z]{2}/.test(line)) {
          return line;
        }
      }
    }
    return undefined;
  }

  /**
   * Extract merchant address
   */
  private extractMerchantAddress(lines: string[]): string | undefined {
    // Look for address pattern (street number, postal code)
    for (let i = 1; i < Math.min(5, lines.length); i++) {
      const line = lines[i];
      // Dutch address pattern: street name + number, or postal code
      if (/^\d+/.test(line) || /\d{4}\s*[A-Z]{2}/.test(line)) {
        return line;
      }
    }
    return undefined;
  }

  /**
   * Extract date from text
   */
  private extractDate(text: string): Date | undefined {
    // Try ISO format first
    let match = text.match(PATTERNS.dateISO);
    if (match) {
      const date = new Date(match[1].replace(/[/.]/g, '-'));
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    // Try common format
    match = text.match(PATTERNS.date);
    if (match) {
      const parts = match[1].split(/[-/.]/);
      if (parts.length === 3) {
        // Try DD-MM-YYYY (European format)
        let day = parseInt(parts[0]);
        let month = parseInt(parts[1]) - 1;
        let year = parseInt(parts[2]);
        
        // Handle 2-digit years
        if (year < 100) {
          year += year > 50 ? 1900 : 2000;
        }

        // If day > 12, swap day and month (US format)
        if (day > 12 && month + 1 <= 12) {
          // Keep as is, European format
        } else if (month + 1 > 12) {
          // Swap
          [day, month] = [month + 1, day - 1];
        }

        const date = new Date(year, month, day);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    }

    return undefined;
  }

  /**
   * Extract total amount
   */
  private extractTotal(text: string): number {
    // Try explicit total pattern first
    let match = text.match(PATTERNS.total);
    if (match) {
      return this.parseAmount(match[1]);
    }

    // Try fallback pattern (last euro amount)
    const allAmounts = text.match(/€?\s*(\d+[,.]?\d*)/g);
    if (allAmounts && allAmounts.length > 0) {
      // Usually the total is one of the larger amounts near the bottom
      const amounts = allAmounts
        .map(a => this.parseAmount(a.replace(/€\s*/, '')))
        .filter(a => a > 0);
      
      if (amounts.length > 0) {
        // Return the maximum as likely total
        return Math.max(...amounts);
      }
    }

    return 0;
  }

  /**
   * Extract subtotal
   */
  private extractSubtotal(text: string): number | undefined {
    const match = text.match(PATTERNS.subtotal);
    if (match) {
      return this.parseAmount(match[1]);
    }
    return undefined;
  }

  /**
   * Extract tax amount
   */
  private extractTax(text: string): number | undefined {
    const match = text.match(PATTERNS.tax);
    if (match) {
      return this.parseAmount(match[1]);
    }
    return undefined;
  }

  /**
   * Extract tip amount
   */
  private extractTip(text: string): number | undefined {
    const match = text.match(PATTERNS.tip);
    if (match) {
      return this.parseAmount(match[1]);
    }
    return undefined;
  }

  /**
   * Extract line items from receipt
   */
  private extractItems(lines: string[]): ReceiptItem[] {
    const items: ReceiptItem[] = [];

    for (const line of lines) {
      // Try to match item line patterns
      let match = line.match(PATTERNS.itemLine);
      if (match) {
        items.push({
          quantity: parseInt(match[1]),
          name: match[2].trim(),
          unitPrice: this.parseAmount(match[3]),
          totalPrice: this.parseAmount(match[3]) * parseInt(match[1]),
        });
        continue;
      }

      // Try alternative pattern
      match = line.match(PATTERNS.itemLineAlt);
      if (match) {
        items.push({
          name: match[1].trim(),
          quantity: parseInt(match[2]),
          unitPrice: this.parseAmount(match[3]),
          totalPrice: this.parseAmount(match[4]),
        });
        continue;
      }

      // Try simple pattern: name followed by price
      const simpleMatch = line.match(/^(.+?)\s+€?\s*(\d+[,.]?\d*)$/);
      if (simpleMatch && simpleMatch[1].length > 2) {
        const price = this.parseAmount(simpleMatch[2]);
        // Skip if this looks like a total/subtotal line
        if (!/(total|subtotal|btw|vat|tax)/i.test(simpleMatch[1]) && price > 0) {
          items.push({
            name: simpleMatch[1].trim(),
            quantity: 1,
            unitPrice: price,
            totalPrice: price,
          });
        }
      }
    }

    return items;
  }

  /**
   * Detect currency from text
   */
  private detectCurrency(text: string): string {
    if (PATTERNS.currencyUSD.test(text)) {
      return 'USD';
    }
    if (PATTERNS.currencyGBP.test(text)) {
      return 'GBP';
    }
    // Default to EUR for Netherlands
    return 'EUR';
  }

  /**
   * Parse amount string to number
   */
  parseAmount(str: string): number {
    // Remove currency symbols and whitespace
    let cleaned = str.replace(/[€$£\s]/g, '');
    
    // Handle European format (comma as decimal separator)
    if (cleaned.includes(',') && !cleaned.includes('.')) {
      cleaned = cleaned.replace(',', '.');
    } else if (cleaned.includes(',') && cleaned.includes('.')) {
      // If both exist, comma is likely thousands separator
      cleaned = cleaned.replace(',', '');
    }

    const value = parseFloat(cleaned);
    return isNaN(value) ? 0 : Math.round(value * 100) / 100;
  }

  /**
   * Calculate confidence score for parsed receipt
   */
  private calculateConfidence(receipt: ParsedReceipt): number {
    let score = 0;
    let maxScore = 0;

    // Has total (most important)
    maxScore += 30;
    if (receipt.total > 0) score += 30;

    // Has date
    maxScore += 15;
    if (receipt.date) score += 15;

    // Has merchant name
    maxScore += 15;
    if (receipt.merchantName) score += 15;

    // Has items
    maxScore += 20;
    if (receipt.items.length > 0) {
      score += Math.min(20, receipt.items.length * 5);
    }

    // Items sum matches total (approximately)
    if (receipt.items.length > 0) {
      maxScore += 20;
      const itemsTotal = receipt.items.reduce((sum, i) => sum + i.totalPrice, 0);
      const subtotal = receipt.subtotal || receipt.total;
      const tolerance = subtotal * 0.1; // 10% tolerance
      if (Math.abs(itemsTotal - subtotal) <= tolerance) {
        score += 20;
      } else if (Math.abs(itemsTotal - subtotal) <= tolerance * 2) {
        score += 10;
      }
    }

    return Math.round((score / maxScore) * 100);
  }

  /**
   * Create a payment request from parsed receipt
   */
  createPaymentRequestFromReceipt(
    receipt: ParsedReceipt,
    creatorId: number
  ): {
    title: string;
    amount: number;
    currency: string;
    description: string;
    metadata: Record<string, unknown>;
  } {
    const title = receipt.merchantName 
      ? `Receipt from ${receipt.merchantName}`
      : `Receipt ${receipt.date ? receipt.date.toLocaleDateString() : 'scan'}`;

    const description = this.generateDescription(receipt);

    return {
      title,
      amount: receipt.total,
      currency: receipt.currency,
      description,
      metadata: {
        source: 'receipt_scan',
        merchantName: receipt.merchantName,
        merchantAddress: receipt.merchantAddress,
        receiptDate: receipt.date?.toISOString(),
        items: receipt.items,
        tax: receipt.tax,
        tip: receipt.tip,
        confidence: receipt.confidence,
      },
    };
  }

  /**
   * Generate description from receipt data
   */
  private generateDescription(receipt: ParsedReceipt): string {
    const parts: string[] = [];

    if (receipt.merchantName) {
      parts.push(`At: ${receipt.merchantName}`);
    }

    if (receipt.date) {
      parts.push(`Date: ${receipt.date.toLocaleDateString()}`);
    }

    if (receipt.items.length > 0) {
      parts.push(`Items: ${receipt.items.length}`);
    }

    if (receipt.tax) {
      parts.push(`Tax: €${receipt.tax.toFixed(2)}`);
    }

    if (receipt.tip) {
      parts.push(`Tip: €${receipt.tip.toFixed(2)}`);
    }

    return parts.join(' | ');
  }
}

export const receiptScanningService = new ReceiptScanningService();
