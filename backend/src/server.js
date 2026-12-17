import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.port, () => {
  const mode = env.geminiApiKey ? `Gemini (${env.geminiModel}) + Heuristic fallback` : 'Zero-config Heuristic';
  console.log(`Backend server listening on http://localhost:${env.port} [Parser: ${mode}]`);
});
