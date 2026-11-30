// Load a local .env (if present) before anything reads process.env. Docker passes the same
// variables through docker-compose.yml, so this only matters for `npm start`.
try { process.loadEnvFile(); } catch { /* no .env file: fine, every key is optional */ }
