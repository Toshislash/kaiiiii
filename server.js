const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const { connectDB, photos, letters } = require('./db');
const { startBot } = require('./bot');
const config = require('./config');

const app = express();
const PORT = process.env.PORT || 3000;

let dbReady = false;
connectDB()
  .then(() => {
    dbReady = true;
    console.log('MongoDB connected.');
    startBot();
  })
  .catch((err) => console.error('MongoDB connection failed:', err.message));

// Lets the letter page send its text as JSON.
app.use(express.json({ limit: '100kb' }));

// Serve static assets (css, js, images) from /public
app.use(express.static(path.join(__dirname, 'public')));

// A missing css or js file should fail with 404, not return the HTML page.
app.use(['/css', '/js'], (req, res) => res.status(404).end());

// Gallery: list of photos saved from the Telegram bot, newest first.
app.get('/api/photos', async (req, res) => {
  if (!dbReady) return res.status(503).json({ error: 'Gallery is unavailable right now.' });
  try {
    const docs = await photos()
      .find({}, { projection: { fileId: 0, fileUniqueId: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    res.json(
      docs.map((d) => ({
        id: d._id.toString(),
        caption: d.caption || '',
        width: d.width,
        height: d.height,
        createdAt: d.createdAt,
        url: `/api/photos/${d._id.toString()}/image`,
      }))
    );
  } catch (err) {
    console.error('Failed to list photos:', err);
    res.status(500).json({ error: 'Could not load photos right now.' });
  }
});

// Serves one photo. The image lives on Telegram, so we fetch it through the bot API.
app.get('/api/photos/:id/image', async (req, res) => {
  if (!dbReady) return res.status(503).end();
  const token = config.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(503).end();
  try {
    const doc = await photos().findOne({ _id: new ObjectId(req.params.id) });
    if (!doc) return res.status(404).end();

    const infoRes = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(doc.fileId)}`
    );
    const info = await infoRes.json();
    if (!info.ok) return res.status(502).end();

    const fileRes = await fetch(`https://api.telegram.org/file/bot${token}/${info.result.file_path}`);
    if (!fileRes.ok) return res.status(502).end();

    const buf = Buffer.from(await fileRes.arrayBuffer());
    res.set('Content-Type', fileRes.headers.get('content-type') || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    res.send(buf);
  } catch (err) {
    if (err.name === 'BSONError' || err.message.includes('ObjectId')) return res.status(404).end();
    console.error('Failed to serve photo:', err);
    res.status(500).end();
  }
});

// ---- The letter for her ----

// Compares the password in constant time. Set LETTER_PASSWORD in config.js
// (or as an environment variable). If it is empty, writing is switched off.
function letterPasswordOk(given) {
  const expected = process.env.LETTER_PASSWORD || config.LETTER_PASSWORD || '';
  if (!expected || typeof given !== 'string') return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Anyone can read the letter (the gift shows it). Plain text, same format as letter.txt.
app.get('/api/letter', async (req, res) => {
  if (dbReady) {
    try {
      const doc = await letters().findOne({ _id: 'main' });
      if (doc) return res.type('text/plain; charset=utf-8').send(doc.text);
    } catch (err) {
      console.error('Failed to read letter:', err);
    }
  }
  res.status(404).end();
});

// Only someone with the password can save a new letter.
app.post('/api/letter', async (req, res) => {
  const expected = process.env.LETTER_PASSWORD || config.LETTER_PASSWORD || '';
  if (!expected) return res.status(503).json({ error: 'Writing is off. Set LETTER_PASSWORD in config.js first.' });
  if (!dbReady) return res.status(503).json({ error: 'The database is not connected yet. Try again in a moment.' });
  if (!letterPasswordOk(req.body && req.body.password)) return res.status(401).json({ error: 'Wrong password.' });
  const text = req.body && typeof req.body.text === 'string' ? req.body.text : '';
  if (!text.trim()) return res.status(400).json({ error: 'The letter is empty. Write something first.' });
  try {
    await letters().updateOne({ _id: 'main' }, { $set: { text, updatedAt: new Date() } }, { upsert: true });
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to save letter:', err);
    res.status(500).json({ error: 'Could not save the letter. Please try again.' });
  }
});

// The page where you write the letter (not linked from the gallery).
app.get('/write', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'write.html'));
});

// The flowers & gardens page
app.get('/gardens', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'gardens.html'));
});

// Every other route hands back the single-page app; its own router
// (public/js/app.js) decides, from the URL hash, what to show.
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`KAIII is live at http://localhost:${PORT}`);
});