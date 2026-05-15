import { createClient } from '@libsql/client';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'dev.db');
const client = createClient({ url: `file:${dbPath}` });

async function test() {
  try {
    console.log('Testing LibSQL connection...');
    const result = await client.execute('SELECT 1');
    console.log('✅ LibSQL connection successful:', result);
    process.exit(0);
  } catch (err) {
    console.error('❌ LibSQL connection failed:', err);
    process.exit(1);
  }
}

test();
