const express = require('express');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(cors());

// Mock bookmark data
const bookmarks = {
  'API Bookmarks 1': [
    { title: 'Google', url: 'https://www.google.com' },
    { title: 'GitHub', url: 'https://github.com' },
    { title: 'Stack Overflow', url: 'https://stackoverflow.com' }
  ],
  'API Bookmarks 2': [
    { title: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
    { title: 'Chrome Extensions', url: 'https://developer.chrome.com/docs/extensions' },
    { title: 'Reddit', url: 'https://www.reddit.com' }
  ]
};

app.get('/api/bookmarks', (req, res) => {
  res.json(bookmarks);
});

app.listen(port, () => {
  console.log(`Test server running at http://localhost:${port}`);
});
