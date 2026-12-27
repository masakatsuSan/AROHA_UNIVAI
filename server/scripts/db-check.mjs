import 'dotenv/config';
import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.log('MONGODB_URI is not set.');
  process.exit(2);
}

const masked = uri.replace(/\/\/[^@/]*@/, '//***@');
console.log('URI:', masked);

const t0 = Date.now();
const timer = setInterval(
  () => process.stdout.write('\rconnecting... ' + (Date.now() - t0) + 'ms'),
  250
);

try {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });
  clearInterval(timer);
  console.log('\nConnected in ' + (Date.now() - t0) + 'ms');
  const db = mongoose.connection.db;
  const admin = db.admin();
  console.log('ping:', JSON.stringify(await admin.command({ ping: 1 })));
  console.log('server version:', (await admin.buildInfo()).version);
  try {
    const dbs = await admin.listDatabases();
    console.log('databases:', dbs.databases.map((d) => d.name).join(', '));
  } catch (err) {
    console.log('listDatabases not permitted:', err.code || err.name);
  }
  const collections = await db.collections().catch((err) => {
    console.log('listCollections not permitted:', err.code || err.name);
    return [];
  });
  if (collections.length === 0) {
    console.log('collections:', '(none in this database)');
  } else {
    const counts = await Promise.all(
      collections.map(async (c) => c.collectionName + '=' + (await c.countDocuments({})))
    );
    console.log('collections:', counts.join(', '));
  }
  console.log('readyState:', mongoose.connection.readyState);
  process.exit(0);
} catch (err) {
  clearInterval(timer);
  console.log('\nFAILED after ' + (Date.now() - t0) + 'ms: ' + err.name + ': ' + err.message);
  if (err.stack) console.log(err.stack.split('\n').slice(0, 4).join('\n'));
  process.exit(1);
} finally {
  await mongoose.disconnect().catch(() => {});
}