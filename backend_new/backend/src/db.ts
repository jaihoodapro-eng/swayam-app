import path from 'path';
import dotenv from 'dotenv';

const dbPath = path.resolve(process.cwd(), 'dev.db');
const dbUrl = `file:${dbPath}`;

// Inject into environment
process.env.DATABASE_URL = dbUrl;
dotenv.config(); // Just in case

import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

const adapter = new PrismaLibSql({
  url: dbUrl,
});

const prisma = new PrismaClient({ 
  adapter 
});

export default prisma;
