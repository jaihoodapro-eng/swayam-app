import dotenv from 'dotenv';
import path from 'path';

// Load our custom env file
dotenv.config({ path: path.resolve(process.cwd(), 'db.env') });

export const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-dev-only';
export const PORT = process.env.PORT || 5000;
export const DATABASE_URL = process.env.DATABASE_URL;
