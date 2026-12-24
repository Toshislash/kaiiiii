const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const config = require('./config');
const Photo = require('./models/Photo');
const { startAdminBot } = require('./bot/admin-bot');

const app = express();
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Settings for the public page.
app.get('/api/site', (req, res) => {
  res.json({
    name: config.herName,
    greeting: config.greeting,
    note: config.loveNote,
    signature: config.signature,
  });
});

// The gallery list, oldest first so the story reads in order.
app.get('/api/photos', wrap(async (req, res) => {
  const photos = await Photo.find({})
    .select('caption date createdAt')
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  res.json(
    photos.map((p) => ({
      id: String(p._id),
      caption: p.caption,
      date: p.date,
      url: `/api/photos/${p._id}/image`,
    }))
  );
}));

// Streams one photograph's bytes from MongoDB.
app.get('/api/photos/:id/image', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const photo = await Photo.findById(req.params.id).select('+data contentType');
  if (!photo) return res.status(404).end();
  res.set('Content-Type', photo.contentType);
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(photo.data);
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// Any other page request gets the single-page shell.
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
});

async function start() {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 10000 });
  console.log('Connected to MongoDB.');
  app.listen(config.port, () => console.log(`Gallery is live at http://localhost:${config.port}`));
  startAdminBot(config);
}

start().catch((err) => {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
});
