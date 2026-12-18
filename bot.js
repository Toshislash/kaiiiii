const { Telegraf } = require('telegraf');
const { photos } = require('./db');
const config = require('./config');

// Starts the Telegram bot in polling mode. Only OWNER_TELEGRAM_ID can add photos.
function startBot() {
  const token = config.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.log('TELEGRAM_BOT_TOKEN is not set in config.js, so the photo bot is off.');
    return null;
  }

  const bot = new Telegraf(token);
  const owner = String(config.OWNER_TELEGRAM_ID || '');
  const isOwner = (ctx) => owner && String(ctx.from.id) === owner;

  bot.start((ctx) => {
    if (!isOwner(ctx)) return ctx.reply('This bot is private.');
    return ctx.reply(
      'Send me a photo and I will add it to the gallery.\n' +
      'Add a caption to the photo to give it a title.\n' +
      'Send /count to see how many photos are saved.'
    );
  });

  bot.command('count', async (ctx) => {
    if (!isOwner(ctx)) return;
    const n = await photos().countDocuments();
    return ctx.reply(`There are ${n} photos in the gallery.`);
  });

  async function save(ctx, file, caption) {
    await photos().updateOne(
      { fileUniqueId: file.file_unique_id },
      {
        $setOnInsert: {
          fileId: file.file_id,
          fileUniqueId: file.file_unique_id,
          width: file.width || null,
          height: file.height || null,
          caption: caption || '',
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
    return ctx.reply('Added to the gallery.');
  }

  // Normal photos: Telegram sends several sizes, so take the largest.
  bot.on('photo', async (ctx) => {
    if (!isOwner(ctx)) return;
    const sizes = ctx.message.photo;
    return save(ctx, sizes[sizes.length - 1], ctx.message.caption);
  });

  // Photos sent as files (full quality).
  bot.on('document', async (ctx) => {
    if (!isOwner(ctx)) return;
    const doc = ctx.message.document;
    if (!doc.mime_type || !doc.mime_type.startsWith('image/')) {
      return ctx.reply('Please send an image.');
    }
    return save(ctx, doc, ctx.message.caption);
  });

  bot.catch((err) => console.error('Telegram bot error:', err));

  bot.launch().then(() => console.log('Telegram photo bot is running.'))
    .catch((err) => console.error('Could not start Telegram bot:', err.message));

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
  return bot;
}

module.exports = { startBot };
