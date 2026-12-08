module.exports = function requestLogger(req, res, next) {
  const started = process.hrtime.bigint();
  const path = req.originalUrl || req.path;
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    console.log(`[${req.method}] ${path} [${res.statusCode}] [${ms.toFixed(2)} ms]`);
  });
  next();
};
