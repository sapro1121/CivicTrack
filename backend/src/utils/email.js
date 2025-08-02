import nodemailer from "nodemailer";
import { logger } from "./logger.js";

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_PORT === "465",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// Send email
const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();

    const message = {
      from: `${process.env.EMAIL_FROM} <${process.env.EMAIL_USER}>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html || options.message,
    };

    const info = await transporter.sendMail(message);

    logger.info(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error("Email sending failed:", error);
    throw new Error("Email could not be sent");
  }
};

// Send issue status update notification
const sendStatusUpdateEmail = async (user, issue, status, comment = "") => {
  const statusMessages = {
    in_progress: "Your reported issue is now being worked on",
    resolved: "Your reported issue has been resolved",
    closed: "Your reported issue has been closed",
    rejected: "Your reported issue has been rejected",
  };

  const subject = `Issue Update: ${issue.title}`;
  const message = `
    Hello ${user.name},

    ${statusMessages[status] || "Your reported issue status has been updated"}.

    Issue Details:
    - Title: ${issue.title}
    - Category: ${issue.category}
    - Location: ${issue.location.address || "Location"}
    - New Status: ${status}
    ${comment ? `- Comment: ${comment}` : ""}

    You can view the full details at: ${process.env.FRONTEND_URL}/issues/${
    issue._id
  }

    Thank you for helping improve our community!

    Best regards,
    Civic Road Track Team
  `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Issue Update: ${issue.title}</h2>
      <p>Hello ${user.name},</p>
      <p>${
        statusMessages[status] || "Your reported issue status has been updated"
      }.</p>
      
      <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <h3>Issue Details:</h3>
        <ul>
          <li><strong>Title:</strong> ${issue.title}</li>
          <li><strong>Category:</strong> ${issue.category}</li>
          <li><strong>Location:</strong> ${
            issue.location.address || "Location"
          }</li>
          <li><strong>New Status:</strong> ${status}</li>
          ${comment ? `<li><strong>Comment:</strong> ${comment}</li>` : ""}
        </ul>
      </div>
      
      <p>You can view the full details at: <a href="${
        process.env.FRONTEND_URL
      }/issues/${issue._id}">View Issue</a></p>
      
      <p>Thank you for helping improve our community!</p>
      
      <p>Best regards,<br>Civic Road Track Team</p>
    </div>
  `;

  return sendEmail({
    email: user.email,
    subject,
    message,
    html,
  });
};

// Send welcome email
const sendWelcomeEmail = async (user) => {
  const subject = "Welcome to Civic Road Track!";
  const message = `
    Hello ${user.name},

    Welcome to Civic Road Track! We're excited to have you join our community of civic-minded individuals working to improve our neighborhoods.

    Here's what you can do:
    - Report civic issues in your area
    - Track the status of reported issues
    - Vote on issues that matter to you
    - Stay updated on local improvements

    Get started by reporting your first issue at: ${process.env.FRONTEND_URL}/report

    If you have any questions, feel free to reach out to our support team.

    Best regards,
    Civic Road Track Team
  `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Welcome to Civic Road Track!</h2>
      <p>Hello ${user.name},</p>
      <p>Welcome to Civic Road Track! We're excited to have you join our community of civic-minded individuals working to improve our neighborhoods.</p>
      
      <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <h3>Here's what you can do:</h3>
        <ul>
          <li>Report civic issues in your area</li>
          <li>Track the status of reported issues</li>
          <li>Vote on issues that matter to you</li>
          <li>Stay updated on local improvements</li>
        </ul>
      </div>
      
      <p>Get started by <a href="${process.env.FRONTEND_URL}/report">reporting your first issue</a>.</p>
      
      <p>If you have any questions, feel free to reach out to our support team.</p>
      
      <p>Best regards,<br>Civic Road Track Team</p>
    </div>
  `;

  return sendEmail({
    email: user.email,
    subject,
    message,
    html,
  });
};

// Send issue reported confirmation
const sendIssueConfirmationEmail = async (user, issue) => {
  const subject = "Issue Reported Successfully";
  const message = `
    Hello ${user.name},

    Thank you for reporting an issue in your community! Your report has been received and is being reviewed.

    Issue Details:
    - Title: ${issue.title}
    - Category: ${issue.category}
    - Location: ${issue.location.address || "Location"}
    - Status: ${issue.status}

    You can track the progress of this issue at: ${
      process.env.FRONTEND_URL
    }/issues/${issue._id}

    We'll notify you when there are any updates to your reported issue.

    Thank you for helping improve our community!

    Best regards,
    Civic Road Track Team
  `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Issue Reported Successfully</h2>
      <p>Hello ${user.name},</p>
      <p>Thank you for reporting an issue in your community! Your report has been received and is being reviewed.</p>
      
      <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <h3>Issue Details:</h3>
        <ul>
          <li><strong>Title:</strong> ${issue.title}</li>
          <li><strong>Category:</strong> ${issue.category}</li>
          <li><strong>Location:</strong> ${
            issue.location.address || "Location"
          }</li>
          <li><strong>Status:</strong> ${issue.status}</li>
        </ul>
      </div>
      
      <p>You can track the progress of this issue at: <a href="${
        process.env.FRONTEND_URL
      }/issues/${issue._id}">View Issue</a></p>
      
      <p>We'll notify you when there are any updates to your reported issue.</p>
      
      <p>Thank you for helping improve our community!</p>
      
      <p>Best regards,<br>Civic Road Track Team</p>
    </div>
  `;

  return sendEmail({
    email: user.email,
    subject,
    message,
    html,
  });
};

// Send admin notification for flagged issues
const sendAdminFlagNotification = async (issue, flagCount) => {
  const subject = `Issue Flagged for Review - ${issue.title}`;
  const message = `
    An issue has been flagged multiple times and requires admin review.

    Issue Details:
    - Title: ${issue.title}
    - Category: ${issue.category}
    - Reporter: ${issue.reporter.name}
    - Flag Count: ${flagCount}
    - Status: ${issue.status}

    View the issue at: ${process.env.FRONTEND_URL}/admin/issues/${issue._id}

    Please review and take appropriate action.

    Best regards,
    Civic Road Track System
  `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #ff6b6b;">Issue Flagged for Review</h2>
      <p>An issue has been flagged multiple times and requires admin review.</p>
      
      <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
        <h3>Issue Details:</h3>
        <ul>
          <li><strong>Title:</strong> ${issue.title}</li>
          <li><strong>Category:</strong> ${issue.category}</li>
          <li><strong>Reporter:</strong> ${issue.reporter.name}</li>
          <li><strong>Flag Count:</strong> ${flagCount}</li>
          <li><strong>Status:</strong> ${issue.status}</li>
        </ul>
      </div>
      
      <p><a href="${process.env.FRONTEND_URL}/admin/issues/${issue._id}">View the issue</a></p>
      
      <p>Please review and take appropriate action.</p>
      
      <p>Best regards,<br>Civic Road Track System</p>
    </div>
  `;

  // Send to admin email
  return sendEmail({
    email: process.env.ADMIN_EMAIL,
    subject,
    message,
    html,
  });
};

export {
  sendEmail,
  sendStatusUpdateEmail,
  sendWelcomeEmail,
  sendIssueConfirmationEmail,
  sendAdminFlagNotification,
};
