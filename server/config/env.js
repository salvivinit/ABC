import 'dotenv/config';

const e = process.env;
export const env = {
  prod: e.NODE_ENV === 'production',
  port: Number(e.PORT) || 5000,
  mongoUri: e.MONGODB_URI || 'mongodb://127.0.0.1:27017/ugc_agency',
  jwtSecret: e.JWT_SECRET || '',
  clientUrl: (e.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  siteUrl: (e.SITE_URL || e.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  cloudinary: { cloud_name: e.CLOUDINARY_CLOUD_NAME, api_key: e.CLOUDINARY_API_KEY, api_secret: e.CLOUDINARY_API_SECRET },
  smtp: { host: e.SMTP_HOST, port: Number(e.SMTP_PORT) || 587, user: e.SMTP_USER, pass: e.SMTP_PASS },
  adminEmail: e.ADMIN_EMAIL,
  maxVideoMb: Number(e.MAX_VIDEO_MB) || 100,
  maxImageMb: Number(e.MAX_IMAGE_MB) || 10,
};
export const hasCloudinary = Object.values(env.cloudinary).every(Boolean);

if (env.jwtSecret.length < 32) throw new Error('JWT_SECRET must be set and at least 32 characters long');
if (env.prod && !hasCloudinary) throw new Error('Cloudinary credentials are required in production');
