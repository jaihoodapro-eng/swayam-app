"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = __importDefault(require("./db"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function runTests() {
    console.log('🧪 Starting Comprehensive Backend Tests...\n');
    try {
        // 1. Unit/Database Connectivity Test
        console.log('--- Phase 1: Database Connectivity ---');
        await db_1.default.$connect();
        console.log('✅ Prisma connected to LibSQL successfully.');
        // 2. Integration Test: Auth Flow
        console.log('\n--- Phase 2: Integration Test (Auth Flow) ---');
        const testEmail = `test_${Date.now()}@example.com`;
        const testPassword = 'password123';
        const testName = 'Test User';
        console.log(`Creating test user: ${testEmail}...`);
        const hashedPassword = await bcryptjs_1.default.hash(testPassword, 10);
        const user = await db_1.default.user.create({
            data: {
                email: testEmail,
                password: hashedPassword,
                name: testName,
            },
        });
        console.log('✅ User created successfully.');
        console.log('Testing findUnique (Login logic)...');
        const foundUser = await db_1.default.user.findUnique({ where: { email: testEmail } });
        if (foundUser && await bcryptjs_1.default.compare(testPassword, foundUser.password)) {
            console.log('✅ Password verification successful.');
        }
        else {
            throw new Error('❌ Password verification failed.');
        }
        // 3. System Test: Campaign & Submissions
        console.log('\n--- Phase 3: System Test (Campaign & Submissions) ---');
        console.log('Creating a test campaign...');
        const campaign = await db_1.default.campaign.create({
            data: {
                title: 'Test Campaign',
                description: 'Test Description',
                teacherId: user.id,
            },
        });
        console.log(`✅ Campaign created with ID: ${campaign.id}`);
        console.log('Creating a test submission...');
        const submission = await db_1.default.submission.create({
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
        const campaigns = await db_1.default.campaign.findMany({
            where: { teacherId: user.id },
            include: {
                _count: {
                    select: { submissions: true }
                }
            }
        });
        if (campaigns[0]._count.submissions === 1) {
            console.log('✅ Relationship and counting logic working perfectly.');
        }
        else {
            console.error(`❌ Expected 1 submission, found ${campaigns[0]._count.submissions}`);
            throw new Error('Relationship counting logic failed.');
        }
        // Cleanup
        console.log('\n--- Cleaning up test data ---');
        await db_1.default.submission.delete({ where: { id: submission.id } });
        await db_1.default.campaign.delete({ where: { id: campaign.id } });
        await db_1.default.user.delete({ where: { id: user.id } });
        console.log('✅ Test data cleaned up.');
        console.log('\n✨ ALL TESTS PASSED SUCCESSFULLY! ✨');
    }
    catch (error) {
        console.error('\n❌ TEST SUITE FAILED:', error);
        process.exit(1);
    }
    finally {
        await db_1.default.$disconnect();
    }
}
runTests();
