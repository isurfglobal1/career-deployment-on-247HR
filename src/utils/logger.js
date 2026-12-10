// Structured one-line JSON logs to stdout/stderr. No files (platform captures the streams).
// Never pass tokens, passwords, request bodies or connection strings in `meta`.
const write = (stream, level, message, meta) =>
  stream.write(`${JSON.stringify({ time: new Date().toISOString(), level, message, ...meta })}\n`);

export const logger = {
  info: (message, meta) => write(process.stdout, "info", message, meta),
  warn: (message, meta) => write(process.stdout, "warn", message, meta),
  error: (message, meta) => write(process.stderr, "error", message, meta),
};
