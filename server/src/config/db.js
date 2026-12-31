import mongoose from 'mongoose';

// Fail fast when MongoDB is offline instead of buffering/hanging requests
if (typeof mongoose.set === 'function') {
  mongoose.set('bufferCommands', false);
}

let isConnected = false;

export async function connectDB(uri) {
  if (isConnected) return mongoose.connection;

  try {
    await mongoose.connect(uri, {
      autoIndex: process.env.NODE_ENV === 'development',
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
      minPoolSize: 2,
    });
  } catch (err) {
    console.warn('[aroha] MongoDB not connected — running in offline mode:', err.message);
    return null;
  }

  isConnected = true;

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
  });

  mongoose.connection.on('error', (err) => {
    console.error(
      JSON.stringify({ level: 'error', message: err.message, code: err.code })
    );
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (!isConnected) return undefined;
  await mongoose.connection.close();
  isConnected = false;
  return mongoose.connection;
}

export function getDBHealth() {
  const state = mongoose.connection.readyState;
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const connected = state === 1;
  return {
    status: states[state] || 'unknown',
    connected,
  };
}

export function isDBConnected() {
  return isConnected;
}
