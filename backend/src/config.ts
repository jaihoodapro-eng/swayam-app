import dotenv from 'dotenv';
import path from 'path';

// Load our custom env file
dotenv.config({ path: path.resolve(process.cwd(), 'db.env') });

export const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-dev-only';
export const PORT = process.env.PORT || 5000;
export const DATABASE_URL = process.env.DATABASE_URL;

// SMTP Configuration
export const SMTP_HOST = process.env.SMTP_HOST || '';
export const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587');
export const SMTP_USER = process.env.SMTP_USER || '';
export const SMTP_PASS = process.env.SMTP_PASS || '';
export const SMTP_FROM = process.env.SMTP_FROM || '"SEMS Automation" <no-reply@swayam.app>';
