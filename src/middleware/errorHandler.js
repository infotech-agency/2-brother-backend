module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = error.message;
  if (error.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  if (error.name === 'ValidationError' || error.name === 'MulterError') status = 400;
  if (error.name === 'VersionError') { status = 409; message = 'Data changed. Reload and try again.'; }
  if (error.code === 11000) { status = 409; message = 'This value already exists: ' + Object.keys(error.keyPattern || {}).join(', '); }
  if (status >= 500) {
    console.error(error.name, error.code || '', error.cause?.message || error.message);
    if (status === 500) message = 'Internal server error';
  }
  res.status(status).json({ success: false, message });
};
