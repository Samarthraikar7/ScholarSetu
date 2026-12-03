import 'dotenv/config';

export function getEnv() {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri || !/^mongodb(?:\+srv)?:\/\//.test(mongoUri)) {
    throw new Error('MONGO_URI must start with mongodb:// or mongodb+srv://');
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32 || /^replace/i.test(jwtSecret)) {
    throw new Error('Set JWT_SECRET to a private value of at least 32 characters');
  }

  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  try {
    new URL(clientUrl);
  } catch {
    throw new Error('CLIENT_URL must be a valid URL');
  }

  return {
    mongoUri,
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
    clientUrl,
    port,
    nodeEnv: process.env.NODE_ENV || 'development',
  };
}
