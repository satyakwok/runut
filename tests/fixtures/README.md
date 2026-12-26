# Fixtures

Short logs from real loggers, 2026-12-26. Host names and file paths were replaced.

- `fastify.log`, `fastify-api.log`, `fastify-web.log`: Fastify with its built-in pino logger.
  `fastify-api.log` was written by two processes, one after the other, so `req-1` to `req-4` are in
  it twice.
- `winston.log`: winston with the timestamp and json formats.
- `structlog.log`: structlog 26.1.0 with JSONRenderer.
- `slog.log`, `slog-text.log`: Go slog with its JSON and its text handler.
- `expected.txt`: what runut prints for `winston.log fastify.log slog-text.log`. The release workflow
  compares the built files with it.
