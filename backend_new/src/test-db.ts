import prisma from './db';

async function test() {
  try {
    console.log('Testing connection...');
    const users = await prisma.user.findMany();
    console.log('✅ Connection successful. Users count:', users.length);
    process.exit(0);
  } catch (err) {
    console.error('❌ Connection failed:', err);
    process.exit(1);
  }
}

test();
