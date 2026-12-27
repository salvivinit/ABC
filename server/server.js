import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

await connectDB();

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`API listening on port ${env.port}`);
});

server.requestTimeout = 15 * 60_000;