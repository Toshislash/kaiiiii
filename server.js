const express = require('express');
const path = require('path');
const { ObjectId } = require('mongodb');
const { connectDB, photos } = require('./db');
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

// Serve static assets (css, js, images) from /public
app.use(express.static(path.join(__dirname, 'public')));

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
