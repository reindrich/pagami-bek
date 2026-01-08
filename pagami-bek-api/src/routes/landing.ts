import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { paymentRequestRepository } from '../repositories/paymentRequestRepository';
import userRepository from '../repositories/userRepository';
import { paymentEventRepository } from '../repositories/paymentEventRepository';

const APP_SCHEME = process.env.APP_SCHEME || 'pagami';
const APP_STORE_URL = process.env.APP_STORE_URL || 'https://apps.apple.com/app/pagami-bek';
const PLAY_STORE_URL = process.env.PLAY_STORE_URL || 'https://play.google.com/store/apps/details?id=com.pagamibek.app';

export async function landingRoutes(fastify: FastifyInstance) {
  // HTML landing page for payment links
  fastify.get<{ Params: { shareCode: string } }>(
    '/pay/:shareCode',
    async (request, reply) => {
      const { shareCode } = request.params;
      const userAgent = request.headers['user-agent'] || '';

      const paymentRequest = await paymentRequestRepository.findByShareCode(shareCode);
      
      if (!paymentRequest) {
        return reply.status(404).type('text/html').send(notFoundPage());
      }

      // Log view event
      await paymentEventRepository.create({
        requestId: paymentRequest.id,
        eventType: 'landing_viewed',
        metadata: { ip: request.ip, userAgent }
      });

      const creator = await userRepository.findUserById(paymentRequest.creator_id);
      const amount = parseFloat(paymentRequest.amount.toString()).toFixed(2);
      const currency = paymentRequest.currency;
      const description = paymentRequest.description || 'Payment request';
      const creatorName = creator?.display_name || 'Someone';
      const isExpired = paymentRequest.status !== 'pending';
      
      // Deep link URL
      const deepLink = `${APP_SCHEME}://p/${shareCode}`;

      return reply.type('text/html').send(landingPage({
        amount,
        currency,
        description,
        creatorName,
        shareCode,
        deepLink,
        isExpired,
        userAgent,
      }));
    }
  );
}

interface LandingPageProps {
  amount: string;
  currency: string;
  description: string;
  creatorName: string;
  shareCode: string;
  deepLink: string;
  isExpired: boolean;
  userAgent: string;
}

function landingPage(props: LandingPageProps): string {
  const { amount, currency, description, creatorName, shareCode, deepLink, isExpired, userAgent } = props;
  
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent);
  const isAndroid = /Android/i.test(userAgent);
  const storeUrl = isIOS ? APP_STORE_URL : PLAY_STORE_URL;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <meta name="theme-color" content="#007AFF">
  <title>Pay ${currency} ${amount} - Pagami-Bek</title>
  <meta name="description" content="${creatorName} is requesting ${currency} ${amount} for ${description}">
  
  <!-- Open Graph -->
  <meta property="og:title" content="Pay ${currency} ${amount} - Pagami-Bek">
  <meta property="og:description" content="${creatorName} is requesting ${currency} ${amount} for ${description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://pagami.aw/pay/${shareCode}">
  
  <!-- iOS Smart Banner -->
  <meta name="apple-itunes-app" content="app-id=XXXXX, app-argument=${deepLink}">
  
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #007AFF 0%, #0055CC 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: white;
      border-radius: 24px;
      padding: 32px;
      max-width: 400px;
      width: 100%;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .logo {
      font-size: 48px;
      margin-bottom: 16px;
    }
    .amount {
      font-size: 48px;
      font-weight: 700;
      color: #007AFF;
      margin: 16px 0 8px;
    }
    .description {
      font-size: 18px;
      color: #666;
      margin-bottom: 24px;
    }
    .creator {
      font-size: 14px;
      color: #999;
      margin-bottom: 32px;
    }
    .btn {
      display: block;
      width: 100%;
      padding: 16px;
      border: none;
      border-radius: 12px;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      margin-bottom: 12px;
    }
    .btn-primary {
      background: #007AFF;
      color: white;
    }
    .btn-secondary {
      background: #f0f0f0;
      color: #333;
    }
    .expired {
      background: #f44336;
      color: white;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      margin-bottom: 16px;
      display: inline-block;
    }
    .footer {
      margin-top: 24px;
      font-size: 12px;
      color: #999;
    }
    .stores {
      display: flex;
      gap: 12px;
      justify-content: center;
      margin-top: 16px;
    }
    .store-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      background: #1a1a1a;
      color: white;
      border-radius: 8px;
      text-decoration: none;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">💸</div>
    <h1 style="font-size: 24px; margin-bottom: 8px;">Pagami-Bek</h1>
    
    ${isExpired ? '<span class="expired">This request has expired</span>' : ''}
    
    <div class="amount">${currency} ${amount}</div>
    <p class="description">${description}</p>
    <p class="creator">Requested by ${creatorName}</p>
    
    ${!isExpired ? `
    <a href="${deepLink}" class="btn btn-primary" id="openApp">Open in App</a>
    <a href="${storeUrl}" class="btn btn-secondary">Download Pagami-Bek</a>
    ` : `
    <p style="color: #666;">This payment request is no longer active.</p>
    `}
    
    <div class="footer">
      <p>Split bills easily in Aruba 🇦🇼</p>
      <div class="stores">
        <a href="${APP_STORE_URL}" class="store-btn">
          🍎 App Store
        </a>
        <a href="${PLAY_STORE_URL}" class="store-btn">
          🤖 Play Store
        </a>
      </div>
    </div>
  </div>
  
  <script>
    // Try to open app immediately on mobile
    ${!isExpired ? `
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      setTimeout(function() {
        window.location.href = "${deepLink}";
      }, 100);
    }
    ` : ''}
  </script>
</body>
</html>`;
}

function notFoundPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Not Found - Pagami-Bek</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f5f5f5;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 20px;
    }
    .error { font-size: 64px; margin-bottom: 16px; }
    h1 { font-size: 24px; color: #333; margin-bottom: 8px; }
    p { color: #666; }
    a { color: #007AFF; }
  </style>
</head>
<body>
  <div>
    <div class="error">🔍</div>
    <h1>Payment Request Not Found</h1>
    <p>This link may have expired or is invalid.</p>
    <p style="margin-top: 16px;"><a href="https://pagami.aw">Go to Pagami-Bek</a></p>
  </div>
</body>
</html>`;
}
