import prisma from './db';
import bcrypt from 'bcryptjs';

async function runTests() {
  console.log('🧪 Starting Comprehensive Backend Tests...\n');

  try {
    // 1. Unit/Database Connectivity Test
    console.log('--- Phase 1: Database Connectivity ---');
    await prisma.$connect();
    console.log('✅ Prisma connected to LibSQL successfully.');

    // 2. Integration Test: Auth Flow
    console.log('\n--- Phase 2: Integration Test (Auth Flow) ---');
    const testEmail = `test_${Date.now()}@example.com`;
    const testPassword = 'password123';
    const testName = 'Test User';

    console.log(`Creating test user: ${testEmail}...`);
    const hashedPassword = await bcrypt.hash(testPassword, 10);
    const user = await prisma.user.create({
      data: {
        email: testEmail,
        password: hashedPassword,
        name: testName,
      },
    });
    console.log('✅ User created successfully.');

    console.log('Testing findUnique (Login logic)...');
    const foundUser = await prisma.user.findUnique({ where: { email: testEmail } });
    if (foundUser && await bcrypt.compare(testPassword, foundUser.password)) {
      console.log('✅ Password verification successful.');
    } else {
      throw new Error('❌ Password verification failed.');
    }

    // 3. System Test: Campaign & Submissions
    console.log('\n--- Phase 3: System Test (Campaign & Submissions) ---');
    console.log('Creating a test campaign...');
    const campaign = await prisma.campaign.create({
      data: {
        title: 'Test Campaign',
        description: 'Test Description',
        teacherId: user.id,
      },
    });
    console.log(`✅ Campaign created with ID: ${campaign.id}`);

    console.log('Creating a test submission...');
    const submission = await prisma.submission.create({
      data: {
        campaignId: campaign.id,
        studentName: 'Test Student',
        rollNo: 'TEST12345',
        course: 'Computer Science',
        enrolledSwayam: true,
        screenshotUrl: '/uploads/test.png',
      },
    });
    console.log(`✅ Submission created with ID: ${submission.id}`);

    console.log('Fetching campaign with submission counts...');
    const campaigns = await prisma.campaign.findMany({
      where: { teacherId: user.id },
      include: {
        _count: {
          select: { submissions: true }
        }
      }
    });

    if (campaigns[0]._count.submissions === 1) {
      console.log('✅ Relationship and counting logic working perfectly.');
    } else {
      console.error(`❌ Expected 1 submission, found ${campaigns[0]._count.submissions}`);
      throw new Error('Relationship counting logic failed.');
    }

    // Cleanup
    console.log('\n--- Cleaning up test data ---');
    await prisma.submission.delete({ where: { id: submission.id } });
    await prisma.campaign.delete({ where: { id: campaign.id } });
    await prisma.user.delete({ where: { id: user.id } });
    console.log('✅ Test data cleaned up.');

    console.log('\n✨ ALL TESTS PASSED SUCCESSFULLY! ✨');

  } catch (error) {
    console.error('\n❌ TEST SUITE FAILED:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
