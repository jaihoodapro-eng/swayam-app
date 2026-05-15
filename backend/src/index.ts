import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from './db';
import { JWT_SECRET, PORT } from './config';
import { sendConfirmationEmail } from './utils/mailer';

console.log('🚀 Starting SWAYAM Backend Server...');

const app = express();

app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    console.log('📁 Creating uploads directory...');
    fs.mkdirSync(uploadDir, { recursive: true });
}

app.use('/uploads', express.static(uploadDir));

// Multer config for screenshots
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  },
});

const upload = multer({ storage });

// Middleware for auth
const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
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
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('Creating user in database...');
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name },
    });
    console.log(`✅ User created: ${email}`);
    res.json({ message: 'User created successfully' });
  } catch (err: any) {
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
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.log(`❌ User not found: ${email}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('Comparing password...');
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log(`❌ Incorrect password for: ${email}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
    console.log(`✅ Login successful: ${email}`);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err: any) {
    console.error('❌ Login error:', err);
    res.status(500).json({ 
      error: 'Login failed', 
      message: err.message,
      code: err.code
    });
  }
});

// --- CAMPAIGN ROUTES ---

app.post('/api/campaigns', authenticate, async (req: any, res) => {
  const { 
    title, 
    description, 
    isEmailRequired, 
    showRollNo, 
    showCourse, 
    showScreenshot, 
    allowDuplicates, 
    customSuccessMessage, 
    deadline,
    customFields 
  } = req.body;

  try {
    const campaign = await prisma.campaign.create({
      data: {
        title,
        description,
        isEmailRequired: isEmailRequired ?? true,
        showRollNo: showRollNo ?? true,
        showCourse: showCourse ?? true,
        showScreenshot: showScreenshot ?? true,
        allowDuplicates: allowDuplicates ?? false,
        customSuccessMessage,
        deadline: deadline ? new Date(deadline) : null,
        customFields: customFields || [],
        teacherId: req.user.id,
      },
    });
    res.json(campaign);
  } catch (err) {
    console.error('❌ Campaign creation error:', err);
    res.status(500).json({ error: 'Failed to create campaign' });
  }
});

app.get('/api/campaigns', authenticate, async (req: any, res) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      where: { teacherId: req.user.id },
      include: {
        _count: {
          select: { submissions: true }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(campaigns);
  } catch (err) {
    console.error('❌ Fetch campaigns error:', err);
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

app.get('/api/campaigns/:id', async (req, res) => {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
    });
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
    res.json(campaign);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching campaign' });
  }
});

app.put('/api/campaigns/:id', authenticate, async (req: any, res) => {
  const { 
    title, 
    description, 
    isEmailRequired, 
    showRollNo, 
    showCourse, 
    showScreenshot, 
    allowDuplicates, 
    customSuccessMessage, 
    deadline,
    customFields 
  } = req.body;

  try {
    const existingCampaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, teacherId: req.user.id }
    });

    if (!existingCampaign) {
      console.log(`❌ Campaign update failed: Not found or unauthorized. ID: ${req.params.id}, Teacher: ${req.user.id}`);
      return res.status(404).json({ error: 'Campaign not found or unauthorized' });
    }

    // Expert Fix: Use nullish coalescing to ensure we don't pass undefined to Prisma for required fields
    // Robust deadline and customFields handling
    let deadlineDate = existingCampaign.deadline;
    if (deadline === null) {
      deadlineDate = null;
    } else if (deadline) {
      const d = new Date(deadline);
      if (!isNaN(d.getTime())) {
        deadlineDate = d;
      }
    }

    const campaign = await prisma.campaign.update({
      where: { id: req.params.id },
      data: {
        title: title || existingCampaign.title,
        description: description !== undefined ? description : existingCampaign.description,
        isEmailRequired: isEmailRequired ?? existingCampaign.isEmailRequired,
        showRollNo: showRollNo ?? existingCampaign.showRollNo,
        showCourse: showCourse ?? existingCampaign.showCourse,
        showScreenshot: showScreenshot ?? existingCampaign.showScreenshot,
        allowDuplicates: allowDuplicates ?? existingCampaign.allowDuplicates,
        customSuccessMessage: customSuccessMessage !== undefined ? customSuccessMessage : existingCampaign.customSuccessMessage,
        deadline: deadlineDate,
        customFields: customFields !== undefined ? customFields : existingCampaign.customFields,
      },
    });
    
    console.log(`✅ Campaign updated successfully: ${campaign.id}`);
    res.json(campaign);
  } catch (err: any) {
    console.error('❌ Campaign update database error:', err);
    res.status(500).json({ 
      error: 'Database update failed', 
      message: err.message || 'No error message available',
      code: err.code || 'NO_CODE',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

app.delete('/api/campaigns/:id', authenticate, async (req: any, res) => {
  try {
    const existingCampaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, teacherId: req.user.id }
    });

    if (!existingCampaign) {
      return res.status(404).json({ error: 'Campaign not found or unauthorized' });
    }

    // First delete all submissions associated with this campaign
    await prisma.submission.deleteMany({
      where: { campaignId: req.params.id }
    });

    // Then delete the campaign
    await prisma.campaign.delete({
      where: { id: req.params.id },
    });
    res.json({ message: 'Campaign and submissions deleted successfully' });
  } catch (err) {
    console.error('❌ Campaign deletion error:', err);
    res.status(500).json({ error: 'Failed to delete campaign' });
  }
});

// --- SUBMISSION ROUTES ---

app.post('/api/submissions', upload.single('screenshot'), async (req, res) => {
  const { campaignId, studentName, studentEmail, rollNo, course, enrolledSwayam, responses } = req.body;
  const screenshotUrl = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    // 1. Check campaign existence and settings
    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

    // 2. Deadline check
    if (campaign.deadline && new Date() > new Date(campaign.deadline)) {
      return res.status(403).json({ error: 'This campaign has ended and is no longer accepting submissions.' });
    }

    // 3. Email requirement check
    if (campaign.isEmailRequired && (!studentEmail || studentEmail.trim() === '')) {
      return res.status(400).json({ error: 'Student email is required.' });
    }

    // 4. Duplicate prevention logic
    if (!campaign.allowDuplicates && campaign.showRollNo && rollNo) {
      const existing = await prisma.submission.findFirst({
        where: {
          campaignId,
          rollNo: rollNo.trim()
        }
      });
      if (existing) {
        return res.status(409).json({ error: `A submission with Roll Number ${rollNo} already exists for this campaign.` });
      }
    }

    // Parse responses if it's a string (from FormData)
    let parsedResponses = {};
    if (typeof responses === 'string') {
      try {
        parsedResponses = JSON.parse(responses);
      } catch (e) {
        console.error('Failed to parse responses:', e);
      }
    } else if (responses) {
      parsedResponses = responses;
    }

    console.log(`📩 New submission for campaign ${campaignId} from ${studentName}`);

    // Generate secure random editToken
    const editToken = crypto.randomBytes(16).toString('hex');

    const submission = await prisma.submission.create({
      data: {
        campaignId,
        studentName,
        studentEmail,
        rollNo: campaign.showRollNo ? rollNo : null,
        course: campaign.showCourse ? course : null,
        enrolledSwayam: enrolledSwayam === 'true' || enrolledSwayam === true,
        screenshotUrl: campaign.showScreenshot ? screenshotUrl : null,
        responses: parsedResponses,
        editToken,
      },
    });

    // --- EMAIL AUTOMATION ---
    // Trigger confirmation email asynchronously
    if (studentEmail) {
      const editLink = `${req.headers.origin || 'http://localhost:5173'}/submit/${campaignId}?token=${editToken}`;
      sendConfirmationEmail(studentEmail, studentName, campaign.title, editLink, {
        rollNo: campaign.showRollNo ? rollNo : null,
        course: campaign.showCourse ? course : null,
        enrolledSwayam: enrolledSwayam === 'true' || enrolledSwayam === true,
        responses: parsedResponses,
      });
    }

    res.json({ submission, editToken, customSuccessMessage: campaign.customSuccessMessage });
  } catch (err: any) {
    console.error('❌ Submission error:', err);
    res.status(500).json({ error: 'Failed to submit', message: err.message });
  }
});

// GET submission by editToken (for pre-filling form)
app.get('/api/submissions/edit/:editToken', async (req, res) => {
  const { editToken } = req.params;
  try {
    const submission = await prisma.submission.findUnique({
      where: { editToken: editToken as string },
      include: { campaign: true }
    });
    if (!submission) return res.status(404).json({ error: 'Submission not found or invalid token.' });
    
    // Check if campaign is still active
    const campaign: any = submission.campaign;
    if (campaign.deadline && new Date() > new Date(campaign.deadline)) {
      return res.status(403).json({ error: 'This campaign has ended and updates are no longer allowed.' });
    }

    res.json(submission);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch submission' });
  }
});

// UPDATE submission by editToken
app.put('/api/submissions/edit/:editToken', upload.single('screenshot'), async (req, res) => {
  const { editToken } = req.params;
  const { studentName, studentEmail, rollNo, course, enrolledSwayam, responses } = req.body;
  const screenshotUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

  try {
    const existing = await prisma.submission.findUnique({
      where: { editToken: editToken as string },
      include: { campaign: true }
    });

    if (!existing) return res.status(404).json({ error: 'Submission not found' });

    const campaign: any = existing.campaign;

    // Parse responses
    let parsedResponses = existing.responses;
    if (typeof responses === 'string') {
      try {
        parsedResponses = JSON.parse(responses);
      } catch (e) {
        console.error('Failed to parse responses:', e);
      }
    } else if (responses) {
      parsedResponses = responses;
    }

    const updated = await prisma.submission.update({
      where: { editToken: editToken as string },
      data: {
        studentName: studentName || existing.studentName,
        studentEmail: studentEmail || existing.studentEmail,
        rollNo: campaign.showRollNo ? (rollNo || existing.rollNo) : null,
        course: campaign.showCourse ? (course || existing.course) : null,
        enrolledSwayam: enrolledSwayam !== undefined ? (enrolledSwayam === 'true' || enrolledSwayam === true) : existing.enrolledSwayam,
        screenshotUrl: screenshotUrl || existing.screenshotUrl,
        responses: parsedResponses as any,
      },
    });

    res.json(updated);
  } catch (err: any) {
    console.error('❌ Update submission error:', err);
    res.status(500).json({ error: 'Failed to update submission' });
  }
});

app.get('/api/submissions/:campaignId', authenticate, async (req, res) => {
  try {
    const submissions = await prisma.submission.findMany({
      where: { campaignId: req.params.campaignId },
      orderBy: { submittedAt: 'desc' },
    });
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

// Teacher: UPDATE submission (with teacherNotes/Internal Marks)
app.put('/api/submissions/:id/teacher-edit', authenticate, async (req: any, res) => {
  const { id } = req.params;
  const { studentName, studentEmail, rollNo, course, enrolledSwayam, responses, teacherNotes } = req.body;

  try {
    // Verify the submission belongs to a campaign owned by this teacher
    const submission = await prisma.submission.findUnique({
      where: { id },
      include: { campaign: true }
    });

    if (!submission) return res.status(404).json({ error: 'Submission not found' });
    const campaign: any = submission.campaign;
    if (campaign.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to edit this submission' });
    }

    const updated = await prisma.submission.update({
      where: { id },
      data: {
        studentName: studentName || submission.studentName,
        studentEmail: studentEmail || submission.studentEmail,
        rollNo: rollNo !== undefined ? rollNo : submission.rollNo,
        course: course || submission.course,
        enrolledSwayam: enrolledSwayam !== undefined ? (enrolledSwayam === 'true' || enrolledSwayam === true) : submission.enrolledSwayam,
        responses: responses || submission.responses,
        teacherNotes: teacherNotes || submission.teacherNotes,
      },
    });

    res.json(updated);
  } catch (err) {
    console.error('❌ Teacher edit error:', err);
    res.status(500).json({ error: 'Failed to update submission' });
  }
});

// Teacher: DELETE submission
app.delete('/api/submissions/:id', authenticate, async (req: any, res) => {
  const { id } = req.params;
  try {
    const submission = await prisma.submission.findUnique({
      where: { id },
      include: { campaign: true }
    });

    if (!submission) return res.status(404).json({ error: 'Submission not found' });
    const campaign: any = submission.campaign;
    if (campaign.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this submission' });
    }

    await prisma.submission.delete({ where: { id } });
    res.json({ message: 'Submission deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete submission' });
  }
});

// --- ANALYTICS ROUTES ---

app.get('/api/analytics/dashboard', authenticate, async (req: any, res) => {
  try {
    // Get submissions for the last 7 days for all campaigns of the teacher
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const submissions = await prisma.submission.findMany({
      where: {
        campaign: { teacherId: req.user.id },
        submittedAt: { gte: sevenDaysAgo }
      },
      select: {
        submittedAt: true
      }
    });

    // Aggregate by date
    const countsByDate: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      countsByDate[d.toISOString().split('T')[0]] = 0;
    }

    submissions.forEach(sub => {
      const date = sub.submittedAt.toISOString().split('T')[0];
      if (countsByDate[date] !== undefined) {
        countsByDate[date]++;
      }
    });

    const data = Object.entries(countsByDate).map(([date, count]) => ({
      date,
      count
    })).reverse();

    res.json(data);
  } catch (err) {
    console.error('❌ Analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
}).on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use.`);
    } else {
        console.error('❌ Server error:', err);
    }
    process.exit(1);
});
