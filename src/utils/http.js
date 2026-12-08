function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function send(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

function regex(text) {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

function pagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  return { page, limit, skip: (page - 1) * limit };
}

module.exports = { fail, send, regex, pagination };
