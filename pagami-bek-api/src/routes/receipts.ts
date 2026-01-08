import { Router, Request, Response } from 'express';
import { receiptScanningService } from '../services/receiptScanningService';
import { logger } from '../utils/logger';

const router = Router();

/**
 * POST /receipts/scan
 * Scan a receipt image and extract data
 */
router.post('/scan', async (req: Request, res: Response) => {
  try {
    const { image, imageBase64, imageUrl } = req.body;

    // Get image data from one of the supported formats
    let imageData: string | Buffer | undefined;
    
    if (imageBase64) {
      imageData = Buffer.from(imageBase64, 'base64');
    } else if (image) {
      imageData = image;
    } else if (imageUrl) {
      // In a real implementation, fetch the image from URL
      return res.status(400).json({
        success: false,
        error: 'Image URL fetching not implemented - use imageBase64',
      });
    }

    if (!imageData) {
      return res.status(400).json({
        success: false,
        error: 'Image data required (imageBase64 or image)',
      });
    }

    const result = await receiptScanningService.scanReceipt(imageData);

    return res.json({
      success: result.success,
      data: result.receipt,
      error: result.error,
      processingTime: result.processingTime,
    });
  } catch (error) {
    logger.error('Error scanning receipt:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to scan receipt',
    });
  }
});

/**
 * POST /receipts/parse
 * Parse receipt text (already OCR'd)
 */
router.post('/parse', (req: Request, res: Response) => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Text is required',
      });
    }

    const receipt = receiptScanningService.parseReceiptText(text);

    return res.json({
      success: true,
      data: receipt,
    });
  } catch (error) {
    logger.error('Error parsing receipt text:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to parse receipt',
    });
  }
});

/**
 * POST /receipts/create-request
 * Create a payment request from parsed receipt
 */
router.post('/create-request', (req: Request, res: Response) => {
  try {
    const { receipt, creatorId } = req.body;

    if (!receipt) {
      return res.status(400).json({
        success: false,
        error: 'Receipt data is required',
      });
    }

    if (!creatorId) {
      return res.status(400).json({
        success: false,
        error: 'Creator ID is required',
      });
    }

    if (!receipt.total || receipt.total <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Receipt must have a valid total',
      });
    }

    const paymentRequest = receiptScanningService.createPaymentRequestFromReceipt(
      receipt,
      creatorId
    );

    return res.json({
      success: true,
      data: paymentRequest,
    });
  } catch (error) {
    logger.error('Error creating request from receipt:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create request',
    });
  }
});

/**
 * GET /receipts/providers
 * Get available OCR providers
 */
router.get('/providers', (_req: Request, res: Response) => {
  const providers = [
    {
      id: 'tesseract',
      name: 'Tesseract OCR',
      description: 'Open source, runs locally, free',
      requiresApiKey: false,
    },
    {
      id: 'google_vision',
      name: 'Google Cloud Vision',
      description: 'High accuracy, cloud-based, paid',
      requiresApiKey: true,
    },
    {
      id: 'aws_textract',
      name: 'AWS Textract',
      description: 'Optimized for documents, paid',
      requiresApiKey: true,
    },
    {
      id: 'azure_ocr',
      name: 'Azure Computer Vision',
      description: 'Microsoft cloud OCR, paid',
      requiresApiKey: true,
    },
  ];

  return res.json({
    success: true,
    data: providers,
  });
});

/**
 * POST /receipts/configure
 * Configure OCR provider (admin only in production)
 */
router.post('/configure', (req: Request, res: Response) => {
  try {
    const { provider, apiKey, region, language } = req.body;

    if (!provider) {
      return res.status(400).json({
        success: false,
        error: 'Provider is required',
      });
    }

    const validProviders = ['tesseract', 'google_vision', 'aws_textract', 'azure_ocr'];
    if (!validProviders.includes(provider)) {
      return res.status(400).json({
        success: false,
        error: `Invalid provider. Must be one of: ${validProviders.join(', ')}`,
      });
    }

    receiptScanningService.configure({
      provider,
      apiKey,
      region,
      language,
    });

    return res.json({
      success: true,
      message: `OCR provider configured: ${provider}`,
    });
  } catch (error) {
    logger.error('Error configuring OCR:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to configure OCR',
    });
  }
});

export default router;
