import { createApp } from './app.js';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

createApp().listen(port, host, (error) => {
  if (error) {
    console.error('Cinema Lab API failed to start:', error.message);
    process.exitCode = 1;
    return;
  }

  console.log(`Cinema Lab API listening on http://${host}:${port}`);
});
