/**
 * Must run before any module imports `src/config/env.ts`.
 */
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/dasi_lms_test_placeholder';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_characters!!';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_characters!';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
process.env.BCRYPT_SALT_ROUNDS = '10';
process.env.MPESA_MANUAL_RECIPIENT = '1500000001';
