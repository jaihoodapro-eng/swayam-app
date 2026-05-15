"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const multer_1 = __importDefault(require("multer"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = __importDefault(require("./db"));
const config_1 = require("./config");
console.log('🚀 Starting SWAYAM Backend Server...');
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Ensure uploads directory exists
const uploadDir = path_1.default.join(__dirname, '../uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    console.log('📁 Creating uploads directory...');
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express_1.default.static(uploadDir));
// Multer config for screenshots
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    },
});
const upload = (0, multer_1.default)({ storage });
// Middleware for auth
const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    if (!token)
        return res.status(401).json({ error: 'Unauthorized' });
    try {
        const decoded = jsonwebtoken_1.default.verify(token, config_1.JWT_SECRET);
        req.user = decoded;
        next();
    }
    catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};
// --- AUTH ROUTES ---
app.post('/api/auth/signup', async (req, res) => {
    const { email, password, name } = req.body;
    console.log(`📝 Signup attempt for: ${email}`);
    if (!email || !password || !name) {
        return res.status(400).json({ error: 'All fields (name, email, password) are required.' });
    }
    try {
        console.log('Hashing password...');
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        console.log('Creating user in database...');
        const user = await db_1.default.user.create({
            data: { email, password: hashedPassword, name },
        });
        console.log(`✅ User created: ${email}`);
        res.json({ message: 'User created successfully' });
    }
    catch (err) {
        console.error('❌ Signup error:', err);
        res.status(500).json({
            error: 'Signup failed',
            message: err.message,
            code: err.code,
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
});
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    console.log(`🔑 Login attempt for: ${email}`);
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }
    try {
        console.log('Finding user...');
        const user = await db_1.default.user.findUnique({ where: { email } });
        if (!user) {
            console.log(`❌ User not found: ${email}`);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        console.log('Comparing password...');
        const isMatch = await bcryptjs_1.default.compare(password, user.password);
        if (!isMatch) {
            console.log(`❌ Incorrect password for: ${email}`);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email }, config_1.JWT_SECRET, { expiresIn: '24h' });
        console.log(`✅ Login successful: ${email}`);
        res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    }
    catch (err) {
        console.error('❌ Login error:', err);
        res.status(500).json({
            error: 'Login failed',
            message: err.message,
            code: err.code
        });
    }
});
// --- CAMPAIGN ROUTES ---
app.post('/api/campaigns', authenticate, async (req, res) => {
    const { title, description } = req.body;
    try {
        const campaign = await db_1.default.campaign.create({
            data: {
                title,
                description,
                teacherId: req.user.id,
            },
        });
        res.json(campaign);
    }
    catch (err) {
        console.error('❌ Campaign creation error:', err);
        res.status(500).json({ error: 'Failed to create campaign' });
    }
});
app.get('/api/campaigns', authenticate, async (req, res) => {
    try {
        const campaigns = await db_1.default.campaign.findMany({
            where: { teacherId: req.user.id },
            include: {
                _count: {
                    select: { submissions: true }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json(campaigns);
    }
    catch (err) {
        console.error('❌ Fetch campaigns error:', err);
        res.status(500).json({ error: 'Failed to fetch campaigns' });
    }
});
app.get('/api/campaigns/:id', async (req, res) => {
    try {
        const campaign = await db_1.default.campaign.findUnique({
            where: { id: req.params.id },
        });
        if (!campaign)
            return res.status(404).json({ error: 'Campaign not found' });
        res.json(campaign);
    }
    catch (err) {
        res.status(500).json({ error: 'Error fetching campaign' });
    }
});
// --- SUBMISSION ROUTES ---
app.post('/api/submissions', upload.single('screenshot'), async (req, res) => {
    const { campaignId, studentName, rollNo, course, enrolledSwayam } = req.body;
    const screenshotUrl = req.file ? `/uploads/${req.file.filename}` : '';
    console.log(`📩 New submission for campaign ${campaignId} from ${studentName}`);
    try {
        const submission = await db_1.default.submission.create({
            data: {
                campaignId,
                studentName,
                rollNo,
                course,
                enrolledSwayam: enrolledSwayam === 'true' || enrolledSwayam === true,
                screenshotUrl,
            },
        });
        res.json(submission);
    }
    catch (err) {
        console.error('❌ Submission error:', err);
        res.status(500).json({ error: 'Failed to submit', message: err.message, stack: process.env.NODE_ENV === 'development' ? err.stack : undefined });
    }
});
app.get('/api/submissions/:campaignId', authenticate, async (req, res) => {
    try {
        const submissions = await db_1.default.submission.findMany({
            where: { campaignId: req.params.campaignId },
            orderBy: { submittedAt: 'desc' },
        });
        res.json(submissions);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch submissions' });
    }
});
app.listen(config_1.PORT, () => {
    console.log(`✅ Server is running on http://localhost:${config_1.PORT}`);
}).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${config_1.PORT} is already in use.`);
    }
    else {
        console.error('❌ Server error:', err);
    }
    process.exit(1);
});
