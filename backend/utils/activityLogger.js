const Activity = require('../models/Activity');

async function logActivity({
  user = null,
  admin = null,
  action,
  details = '',
  vaultType = 'none',
  ipAddress = '',
  metadata = {},
}) {
  try {
    await Activity.create({
      user,
      admin,
      action,
      details,
      vaultType,
      ipAddress,
      metadata,
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

function getClientIp(req) {
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    ''
  );
}

module.exports = { logActivity, getClientIp };
