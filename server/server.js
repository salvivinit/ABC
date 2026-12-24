import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

await connectDB();
const server = app.listen(env.port, () => console.log(`API listening on port ${env.port}`));
server.requestTimeout = 15 * 60_000; // large video uploads
