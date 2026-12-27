# Fixtures

Short logs from real loggers, 2026-12-26, if nothing else is said. Host names and file paths were replaced.

- `fastify.log`, `fastify-api.log`, `fastify-web.log`: Fastify with its built-in pino logger.
  `fastify-api.log` was written by two processes, one after the other, so `req-1` to `req-4` are in
  it twice.
- `winston.log`: winston with the timestamp and json formats.
- `structlog.log`: structlog 26.1.0 with JSONRenderer.
- `slog.log`, `slog-text.log`: Go slog with its JSON and its text handler.
- `pino-http.log`: pino-http, 2026-12-27. The headers and the error stack were taken out.
- `journal.log`, `journal-json.log`: journalctl, 2026-12-27, from lines sent with systemd-cat. The
  second one is from `-o json`, with most of the fields taken out.
- `docker.log`: the file Docker 28 keeps for a container, from a GitHub runner, 2026-12-27.
- `ecs.log`, `ecs-nested.log`, `otel.log`, `serilog.log`, `google.log`, `logback.log`,
  `traefik.log`, `zerolog.log`, `x-request-id.log`, `compose.log`, `compose-color.log`,
  `kubernetes.log`, `stern.log`: written by hand, with the format from the docs or the source of each project. Not from a
  running program.
- `expected.txt`: what runut prints for `winston.log fastify.log slog-text.log`. The release workflow
  compares the built files with it.
