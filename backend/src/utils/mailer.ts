import nodemailer from 'nodemailer';
import { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } from '../config';

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465, // true for 465, false for other ports
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

export const sendConfirmationEmail = async (
  studentEmail: string,
  studentName: string,
  campaignTitle: string,
  editLink: string,
  details: {
    rollNo?: string | null;
    course?: string | null;
    enrolledSwayam: boolean;
    responses?: any;
  }
) => {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.log('⚠️ SMTP configuration missing. Skipping email send.');
    console.log(`📧 Email content for ${studentEmail}:`);
    console.log(`Subject: Enrollment Received for ${campaignTitle}`);
    console.log(`Data: ${JSON.stringify(details, null, 2)}`);
    console.log(`Edit Link: ${editLink}`);
    return;
  }

  // Format custom responses
  let customFieldsHtml = '';
  if (details.responses && typeof details.responses === 'object') {
    Object.entries(details.responses).forEach(([label, value]) => {
      customFieldsHtml += `
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; font-size: 14px;">${label}</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; color: #1e293b; font-size: 14px; font-weight: bold; text-align: right;">${value || 'N/A'}</td>
        </tr>
      `;
    });
  }

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 40px; border: 1px solid #e2e8f0; border-radius: 24px; color: #1e293b;">
      <div style="text-align: center; margin-bottom: 32px;">
        <div style="background-color: #6366f1; width: 64px; height: 64px; border-radius: 16px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
          <span style="color: white; font-size: 32px; font-weight: bold;">✓</span>
        </div>
        <h2 style="margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.025em; color: #111827;">Submission Received</h2>
        <p style="margin: 8px 0 0; color: #64748b; font-size: 16px;">Hello ${studentName}, here is a copy of your response.</p>
      </div>

      <div style="background-color: #f8fafc; border-radius: 16px; padding: 24px; margin-bottom: 32px; border: 1px solid #f1f5f9;">
        <h3 style="margin: 0 0 16px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #6366f1; font-weight: 900;">Campaign Details</h3>
        <p style="margin: 0; font-size: 18px; font-weight: bold; color: #111827;">${campaignTitle}</p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 32px;">
        <thead>
          <tr>
            <th colspan="2" style="text-align: left; padding-bottom: 12px; border-bottom: 2px solid #6366f1; font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #6366f1;">Submission Summary</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding: 16px 0 8px; color: #64748b; font-size: 14px;">Roll Number</td>
            <td style="padding: 16px 0 8px; color: #111827; font-size: 14px; font-weight: bold; text-align: right;">${details.rollNo || 'N/A'}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Course</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: bold; text-align: right;">${details.course || 'N/A'}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Swayam Enrolled</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: bold; text-align: right;">${details.enrolledSwayam ? 'Yes' : 'No'}</td>
          </tr>
          ${customFieldsHtml}
        </tbody>
      </table>
      
      <div style="background-color: #6366f1; border-radius: 16px; padding: 32px; text-align: center; color: white;">
        <h3 style="margin: 0 0 8px; font-size: 18px; font-weight: 900;">Need to update your response?</h3>
        <p style="margin: 0 0 24px; color: #e0e7ff; font-size: 14px;">If you made a mistake, use your unique link below to update your submission before the deadline.</p>
        <a href="${editLink}" style="background-color: white; color: #6366f1; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 900; font-size: 14px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);">Edit Your Response</a>
      </div>

      <div style="margin-top: 40px; text-align: center; border-top: 1px solid #f1f5f9; pt-32px;">
        <p style="font-size: 12px; color: #94a3b8;">This is an automated receipt. Please do not reply to this email.</p>
        <p style="font-size: 12px; color: #94a3b8; font-weight: bold; text-transform: uppercase; letter-spacing: 0.1em; margin-top: 8px;">Verified by SEMS Infrastructure</p>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: SMTP_FROM,
      to: studentEmail,
      subject: `Enrollment Received: ${campaignTitle}`,
      html,
    });
    console.log('✅ Confirmation email sent:', info.messageId);
  } catch (error) {
    console.error('❌ Failed to send confirmation email:', error);
  }
};
