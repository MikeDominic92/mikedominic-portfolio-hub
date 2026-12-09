// Starts Vite's preview server through the JS API with the options from vite.config.ts
// (127.0.0.1, PREVIEW_PORT or 4173, strict port, netlify.toml security headers).
// The JS entry point gives the process a distinct command line, so machine-wide cleanup
// such as `pkill -f "vite preview"` run by other checkouts cannot stop it mid-suite.
import { preview } from 'vite';

const server = await preview();
server.printUrls();
