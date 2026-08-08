module.exports = {
  PORT: 8000,
  MONGODB_URI: 'mongodb://127.0.0.1:27017/secure_digital_vault',
  JWT_SECRET: 'secure_digital_vault_jwt_secret_key_2024',
  JWT_EXPIRES_IN: '24h',
  ENCRYPTION_KEY: 'vault_encryption_key_32chars!!',
  UPLOAD_DIR: 'uploads',
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_FILE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],
};
