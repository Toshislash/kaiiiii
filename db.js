const { MongoClient } = require('mongodb');
const config = require('./config');

let client = null;
let db = null;

// Connects once at startup. The database name comes from the URI path (kaiphotos).
async function connectDB() {
  const uri = config.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing in config.js');

  client = new MongoClient(uri);
  await client.connect();
  db = client.db();

  // One row per Telegram photo, so the same photo is never stored twice.
  await db.collection('photos').createIndex({ fileUniqueId: 1 }, { unique: true });
  return db;
}

function photos() {
  return db.collection('photos');
}

// The one letter for her, stored under _id 'main'.
function letters() {
  return db.collection('letters');
}

module.exports = { connectDB, photos, letters };
