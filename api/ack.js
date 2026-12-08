const { google } = require('googleapis');

export default async function handler(req, res) {
  // Izinkan request lintas domain dari GitHub Pages & localhost
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Tangani preflight OPTIONS dari browser/TWA
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    const hasServiceAccount = !!process.env.GOOGLE_SERVICE_ACCOUNT;
    return res.status(200).json({
      status: hasServiceAccount ? 'ready' : 'not_configured',
      serviceAccountConfigured: hasServiceAccount
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { purchaseToken, productId } = req.body || {};
    if (!purchaseToken || !productId) {
      return res.status(400).json({ error: 'purchaseToken dan productId wajib diisi' });
    }

    const packageName = 'io.github.mulfiethea_pixel.twa';
    const authData = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT);

    const auth = new google.auth.JWT(
      authData.client_email,
      null,
      authData.private_key.replace(/\\n/g, '\n'),
      ['https://www.googleapis.com/auth/androidpublisher']
    );

    const publisher = google.androidpublisher({ version: 'v3', auth });

    await publisher.purchases.products.acknowledge({
      packageName,
      productId,
      token: purchaseToken,
    });

    return res.status(200).json({ success: true, message: 'Purchase acknowledged successfully!' });
  } catch (error) {
    console.error('Ack Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
