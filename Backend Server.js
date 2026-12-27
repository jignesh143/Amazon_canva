const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Render health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'amazon-canva-csv-generator' });
});

// Helper: Ensure Amazon Affiliate Tag is preserved
function ensureAffiliateTag(rawUrl) {
  const tag = process.env.AMAZON_TAG || 'yourtag-21';
  try {
    const parsed = new URL(rawUrl.trim());
    if (!parsed.searchParams.has('tag')) {
      parsed.searchParams.set('tag', tag);
    }
    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
}

// Helper: Safe CSV cell escaping
function escapeCsv(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  return `"${str.replace(/"/g, '""')}"`;
}

// Route: Generate & download Canva Bulk Create CSV
app.post('/api/export-canva-csv', (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Minimum 1 product item jaruri chhe.' });
  }

  const header = 'ProductTitle,ShortHook,PriceText,CTAText,BoardCategory,AffiliateURL\n';

  const rows = items.map((item) => {
    const title = item.title || 'Featured Tech Product';
    const hook = item.hook || 'Upgrade your daily setup with this top-rated pick';
    const priceText = item.priceText || 'Check Latest Price';
    const ctaText = item.ctaText || 'Shop on Amazon';
    const category = item.category || 'Tech Gadgets';
    const affiliateUrl = ensureAffiliateTag(item.url || '');

    return [
      escapeCsv(title),
      escapeCsv(hook),
      escapeCsv(priceText),
      escapeCsv(ctaText),
      escapeCsv(category),
      escapeCsv(affiliateUrl)
    ].join(',');
  }).join('\n');

  const csvContent = header + rows;

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="canva-amazon-pins.csv"');
  res.status(200).send(csvContent);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});