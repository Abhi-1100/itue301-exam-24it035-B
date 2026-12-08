const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error('MONGO_URI is required');
  await mongoose.connect(uri);
  console.log(`[DB] connected to ${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = connectDB;
