const crypto = require('crypto');
const config = require('../config');

const ALGORITHM = 'aes-256-cbc';
const KEY = crypto.createHash('sha256').update(config.ENCRYPTION_KEY).digest();

function encrypt(text) {
  if (!text) return '';
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(String(text), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

function decrypt(payload) {
  if (!payload) return '';
  try {
    const [ivHex, encrypted] = payload.split(':');
    if (!ivHex || !encrypted) return payload;
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return '';
  }
}

module.exports = { encrypt, decrypt };
