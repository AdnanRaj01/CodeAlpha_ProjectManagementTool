import dotenv from 'dotenv';
dotenv.config();

const required = ['MONGO_URI', 'JWT_SECRET'];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

// CLIENT_URL can hold several origins separated by commas (no trailing slash)
const list = (value) =>
  (value || '')
    .split(',')
    .map((v) => v.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const env = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpires: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: list(process.env.CLIENT_URL || 'http://localhost:5173'),
  // Number of reverse proxies in front of this server (used to read the real client IP for rate limiting)
  trustProxy: Number(process.env.TRUST_PROXY ?? 1),
};

export const isProd = env.nodeEnv === 'production';