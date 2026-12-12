import { serve } from '@hono/node-server';
import app from './app.js';
serve({
    fetch: app.fetch,
    // Railway injects PORT; 3000 is the local default
    port: Number(process.env.PORT ?? 3000)
}, (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
});
