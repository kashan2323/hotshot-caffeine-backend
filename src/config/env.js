import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hotshot_caffeine',
  jwtSecret: process.env.JWT_SECRET || 'hotshot_caffeine_dev_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminPin: String(process.env.ADMIN_PIN || '1234'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 500,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER || 'hotshot-caffeine/products',
  smsProvider: process.env.SMS_PROVIDER || 'console', // console | textbee
  textbeeApiKey: process.env.TEXTBEE_API_KEY || '',
  textbeeDeviceId: process.env.TEXTBEE_DEVICE_ID || '',
  textbeeBaseUrl: process.env.TEXTBEE_BASE_URL || 'https://api.textbee.dev/api/v1',
  otpExpiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES) || 10,

  // New order alerts on WhatsApp
  // console = log only (no real message), callmebot = personal WhatsApp,
  // greenapi = WhatsApp linked via QR (free plan), meta = WhatsApp Cloud API.
  whatsappProvider: process.env.WHATSAPP_PROVIDER || 'console',
  ownerWhatsappNumber: process.env.OWNER_WHATSAPP_NUMBER || '',
  callmebotPhone: process.env.CALLMEBOT_PHONE || '',
  callmebotApiKey: process.env.CALLMEBOT_API_KEY || '',
  greenapiApiUrl: process.env.GREENAPI_API_URL || 'https://api.green-api.com',
  greenapiIdInstance: process.env.GREENAPI_ID_INSTANCE || '',
  greenapiApiTokenInstance: process.env.GREENAPI_API_TOKEN_INSTANCE || '',
  metaWhatsappToken: process.env.META_WHATSAPP_TOKEN || '',
  metaWhatsappPhoneNumberId: process.env.META_WHATSAPP_PHONE_NUMBER_ID || '',
  metaWhatsappRecipient: process.env.META_WHATSAPP_RECIPIENT || '',
};

if (env.nodeEnv === 'production' && env.jwtSecret.includes('change_me')) {
  throw new Error('JWT_SECRET must be changed before running in production.');
}

export default env;
