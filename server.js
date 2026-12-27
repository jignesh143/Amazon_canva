const express = require('express');
const app = express();

// Render automatically sets process.env.PORT
const PORT = process.env.PORT || 10000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route for Render
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Single-page HTML + CSS + JS served directly
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Amazon Affiliate & Draft Generator</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: Arial, sans-serif;
      background-color: #0f172a;
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }
    .container {
      background-color: #1e293b;
      width: 100%;
      max-width: 640px;
      padding: 28px;
      border-radius: 12px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
    }
    h1 {
      font-size: 1.5rem;
      margin-bottom: 8px;
      color: #38bdf8;
    }
    p.subtitle {
      font-size: 0.9rem;
      color: #94a3b8;
      margin-bottom: 20px;
    }
    label {
      display: block;
      font-size: 0.85rem;
      margin-bottom: 6px;
      color: #cbd5e1;
    }
    input[type="text"],
    input[type="url"] {
      width: 100%;
      padding: 10px 12px;
      margin-bottom: 16px;
      border: 1px solid #334155;
      border-radius: 8px;
      background-color: #0f172a;
      color: #f8fafc;
      font-size: 0.95rem;
    }
    button {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 8px;
      background-color: #0284c7;
      color: #ffffff;
      font-size: 1rem;
      font-weight: bold;
      cursor: pointer;
    }
    button:hover {
      background-color: #0369a1;
    }
    .output {
      margin-top: 20px;
      display: none;
    }
    textarea {
      width: 100%;
      min-height: 120px;
      padding: 10px;
      border: 1px solid #334155;
      border-radius: 8px;
      background-color: #0f172a;
      color: #e2e8f0;
      font-family: monospace;
      font-size: 0.85rem;
      margin-top: 6px;
      margin-bottom: 14px;
      resize: vertical;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Amazon Canva & Blog Generator</h1>
    <p class="subtitle">Generate Blogger HTML & Pinterest drafts from your Amazon affiliate link.</p>

    <label for="title">Product Title</label>
    <input type="text" id="title" placeholder="e.g. Wireless Noise Cancelling Headphones" />

    <label for="url">Amazon Affiliate Link</label>
    <input type="url" id="url" placeholder="https://www.amazon.in/dp/..." />

    <button onclick="generateDrafts()">Generate Drafts</button>

    <div class="output" id="outputSection">
      <label for="bloggerOutput">Blogger HTML Output</label>
      <textarea id="bloggerOutput" readonly></textarea>

      <label for="pinterestOutput">Pinterest Draft Copy</label>
      <textarea id="pinterestOutput" readonly></textarea>
    </div>
  </div>

  <script>
    function generateDrafts() {
      const title = document.getElementById('title').value.trim();
      const url = document.getElementById('url').value.trim();

      if (!title || !url) {
        alert('Please enter both Product Title and Amazon Affiliate Link.');
        return;
      }

      const bloggerHtml = \`<div style="border:1px solid #e2e8f0;padding:16px;border-radius:8px;margin:16px 0;">
  <h2>\${title}</h2>
  <p>Check out \${title} on Amazon for the latest details and availability.</p>
  <p><a href="\${url}" target="_blank" rel="nofollow sponsored noopener" style="display:inline-block;padding:10px 18px;background:#ff9900;color:#111;font-weight:bold;text-decoration:none;border-radius:6px;">View on Amazon</a></p>
  <p style="font-size:12px;color:#64748b;"><em>Disclosure: As an Amazon Associate, I earn from qualifying purchases.</em></p>
</div>\`;

      const pinterestCopy = \`\${title} | Discover this trending tech pick today! Click the link to check it out on Amazon. #EmergingTech #TechFinds #AmazonFinds\nLink: \${url}\`;

      document.getElementById('bloggerOutput').value = bloggerHtml;
      document.getElementById('pinterestOutput').value = pinterestCopy;
      document.getElementById('outputSection').style.display = 'block';
    }
  </script>
</body>
</html>`);
});

// Start server on 0.0.0.0 for Render compatibility
app.listen(PORT, '0.0.0.0', () => {
  console.log(\`Server is running on port \${PORT}\`);
});