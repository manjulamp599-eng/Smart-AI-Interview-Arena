module.exports = (err, req, res, next) => {
  const status = err.statusCode || err.status || (err.code === 'P2002' ? 409 : 500);
  if (!err.statusCode) console.error(err);
  res.status(status).json({ message: err.message || 'Internal server error', ...(err.code ? { code: err.code } : {}) });
};
