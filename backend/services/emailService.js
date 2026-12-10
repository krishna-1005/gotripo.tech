const nodemailer = require("nodemailer");
const axios = require("axios");

const getFrontendUrl = () => process.env.FRONTEND_URL || "https://gotripo.tech";
const getBackendUrl = () => process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || "https://bharat-trip.onrender.com";
const getUnsubscribeUrl = (unsubscribeToken) =>
  unsubscribeToken
    ? `${getBackendUrl()}/api/public/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
    : `${getFrontendUrl()}/settings`;

let transporter = null;
let lastEmailError = null;

const getLastEmailError = () => lastEmailError;

const getActiveEmailProvider = () => {
  if (process.env.BREVO_API_KEY) return "Brevo HTTPS API";
  if (process.env.RESEND_API_KEY) return "Resend HTTPS API";
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) return "Gmail SMTP";
  return "Not Configured";
};

const isEmailConfigured = () => getActiveEmailProvider() !== "Not Configured";

function parseFromHeader(fromStr) {
  const fallbackEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || "noreply@gotripo.tech";
  const match = String(fromStr || "").match(/^"?([^"<]+)"?\s*<([^>]+)>$/);
  if (match) {
    const parsedEmail = match[2].trim();
    const validParsedEmail = parsedEmail && parsedEmail !== "undefined" && parsedEmail !== "null" && parsedEmail.includes("@")
      ? parsedEmail
      : fallbackEmail;
    return { name: match[1].trim(), email: process.env.EMAIL_FROM || validParsedEmail };
  }
  return { name: "GoTripo", email: fallbackEmail };
}

function normalizeRecipients(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

const getSmtpTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  return transporter;
};

/**
 * Unified mail dispatcher:
 * Prefers HTTPS Email APIs (Brevo / Resend) so Render Free Tier never hits blocked SMTP ports,
 * falling back to Gmail SMTP when running locally or on paid instances.
 */
async function dispatchMail(mailOptions) {
  const sender = parseFromHeader(mailOptions.from);
  const toList = normalizeRecipients(mailOptions.to);
  const bccList = normalizeRecipients(mailOptions.bcc);

  // 1. Brevo HTTP API (Port 443 — works on Render Free Tier)
  if (process.env.BREVO_API_KEY) {
    const payload = {
      sender,
      to: (toList.length ? toList : [sender.email]).map((email) => ({ email })),
      ...(bccList.length ? { bcc: bccList.map((email) => ({ email })) } : {}),
      subject: mailOptions.subject,
      htmlContent: mailOptions.html,
      ...(Array.isArray(mailOptions.attachments) && mailOptions.attachments.length
        ? {
            attachment: mailOptions.attachments.map((att) => ({
              name: att.filename,
              content: Buffer.isBuffer(att.content)
                ? att.content.toString("base64")
                : Buffer.from(att.content).toString("base64"),
            })),
          }
        : {}),
    };

    try {
      const res = await axios.post("https://api.brevo.com/v3/smtp/email", payload, {
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
        },
        timeout: 12000,
      });
      lastEmailError = null;
      return { messageId: res.data?.messageId || "brevo-sent" };
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      lastEmailError = `Brevo API error: ${msg}`;
      throw new Error(lastEmailError);
    }
  }

  // 2. Resend HTTP API (Port 443 — works on Render Free Tier)
  if (process.env.RESEND_API_KEY) {
    const resendFrom = process.env.RESEND_FROM || process.env.EMAIL_FROM || `${sender.name} <onboarding@resend.dev>`;
    const payload = {
      from: resendFrom,
      to: toList.length ? toList : [sender.email],
      ...(bccList.length ? { bcc: bccList } : {}),
      subject: mailOptions.subject,
      html: mailOptions.html,
      ...(Array.isArray(mailOptions.attachments) && mailOptions.attachments.length
        ? {
            attachments: mailOptions.attachments.map((att) => ({
              filename: att.filename,
              content: Buffer.isBuffer(att.content)
                ? att.content.toString("base64")
                : Buffer.from(att.content).toString("base64"),
            })),
          }
        : {}),
    };

    try {
      const res = await axios.post("https://api.resend.com/emails", payload, {
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 12000,
      });
      lastEmailError = null;
      return { messageId: res.data?.id || "resend-sent" };
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      lastEmailError = `Resend API error: ${msg}`;
      throw new Error(lastEmailError);
    }
  }

  // 3. Gmail SMTP fallback (localhost or paid Render)
  const smtp = getSmtpTransporter();
  if (!smtp) {
    lastEmailError = "No email provider configured (set BREVO_API_KEY, RESEND_API_KEY, or EMAIL_USER/EMAIL_PASS).";
    throw new Error(lastEmailError);
  }

  try {
    const info = await smtp.sendMail(mailOptions);
    lastEmailError = null;
    return info;
  } catch (err) {
    lastEmailError = err.message;
    throw err;
  }
}

/**
 * Send a test email to verify credentials
 */
async function sendTestEmail(targetEmail) {
  const provider = getActiveEmailProvider();
  const mailOptions = {
    from: `"GoTripo Debug" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to: targetEmail,
    subject: "GoTripo Email Test 🧪",
    html: `
      <div style="font-family: sans-serif; padding: 20px;">
        <h2>Email Test Successful!</h2>
        <p>If you are reading this, your GoTripo email configuration is working perfectly.</p>
        <p><strong>Provider:</strong> ${provider}</p>
        <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
      </div>
    `,
  };

  try {
    const info = await dispatchMail(mailOptions);
    console.log("✅ Test email sent:", info.messageId);
    return { success: true, provider, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Test email failed:", error.message);
    throw error;
  }
}

/**
 * Send a broadcast update to multiple users
 */
async function sendUpdateEmail(emails, subject, content) {
  console.log(`📧 Attempting to send update email to ${emails.length} recipients...`);
  if (!isEmailConfigured()) return;

  // Gmail has limits on BCC recipients (usually ~100 per mail). 
  // For larger lists, we should batch them.
  const batchSize = 50;
  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize);
    const mailOptions = {
      from: `"GoTripo Announcements" <${process.env.EMAIL_USER}>`,
      bcc: batch.join(", "),
      subject: `🌍 GoTripo Update: ${subject}`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b;">
          <div style="background-color: #f59e0b; padding: 40px 20px; text-align: center; background-image: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">Announcement</h1>
          </div>
          
          <div style="padding: 40px 30px;">
            <h2 style="font-size: 22px; color: #0f172a; margin-top: 0; line-height: 1.3;">${subject}</h2>
            <div style="font-size: 16px; line-height: 1.7; color: #475569; margin-top: 20px;">
              ${content}
            </div>
            
            <div style="text-align: center; margin-top: 40px; padding-top: 30px; border-top: 1px solid #f1f5f9;">
              <a href="${process.env.FRONTEND_URL || 'https://gotripo.tech'}" style="background-color: #0f172a; color: #ffffff; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 15px; display: inline-block;">
                Visit GoTripo
              </a>
            </div>
          </div>
          
          <div style="background-color: #f8fafc; padding: 25px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9;">
            <p style="margin: 0;">You received this because you enabled Email Alerts in your GoTripo settings.</p>
            <p style="margin: 8px 0 0;">&copy; 2026 GoTripo India. Exploring the Extraordinary.</p>
          </div>
        </div>
      `,
    };

    try {
      await dispatchMail(mailOptions);
      console.log(`✅ Update email batch sent successfully (${i + batch.length}/${emails.length}).`);
    } catch (error) {
      console.error(`❌ Failed to send update email batch starting at ${i}:`, error.message);
    }
  }
}

/**
 * Send a welcome email to a new user
 */
async function sendWelcomeEmail(email, name) {
  console.log(`📧 Attempting to send welcome email to: ${email}`);
  if (!isEmailConfigured()) return;

  const firstName = name ? name.split(" ")[0] : "Traveler";

  const mailOptions = {
    from: `"GoTripo" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Welcome to your next adventure, ${firstName}! 🌍`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b;">
        <div style="background-color: #3b82f6; padding: 50px 20px; text-align: center; background-image: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
          <h1 style="color: #ffffff; margin: 0; font-size: 32px; letter-spacing: -1px; font-weight: 800;">GoTripo</h1>
          <p style="color: #bfdbfe; margin-top: 8px; font-size: 18px; font-weight: 500;">Your AI-Powered Odyssey Blueprint</p>
        </div>
        
        <div style="padding: 40px 30px;">
          <h2 style="font-size: 24px; color: #0f172a; margin-top: 0;">Namaste, ${firstName}! 🙏</h2>
          <p style="font-size: 16px; line-height: 1.6; color: #475569;">
            We're thrilled to have you join our community of explorers. Whether you're planning a weekend getaway or a month-long trek, GoTripo is here to make your travel dreams a reality.
          </p>
          
          <div style="margin: 30px 0; background-color: #f8fafc; border-radius: 12px; padding: 25px; border: 1px solid #e2e8f0;">
            <p style="margin: 0 0 15px; color: #1e293b; font-weight: 700; font-size: 16px;">Get Started with These Hotspots:</p>
            <div style="display: grid; gap: 15px;">
              <div style="padding: 10px; background: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0;">
                <p style="margin: 0; font-weight: 600; color: #3b82f6;">🏔️ Leh Ladakh</p>
                <p style="margin: 5px 0 0; font-size: 12px; color: #64748b;">The land of high passes and breathtaking landscapes.</p>
              </div>
              <div style="padding: 10px; background: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0;">
                <p style="margin: 0; font-weight: 600; color: #10b981;">🌴 Kerala Backwaters</p>
                <p style="margin: 5px 0 0; font-size: 12px; color: #64748b;">Relax in a houseboat amidst God's Own Country.</p>
              </div>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 40px;">
            <a href="${process.env.FRONTEND_URL || 'https://gotripo.tech'}/planner" style="background-color: #3b82f6; color: #ffffff; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.5);">
              Start Planning Now
            </a>
          </div>
        </div>
        
        <div style="background-color: #f1f5f9; padding: 30px; text-align: center; font-size: 13px; color: #64748b;">
          <p style="margin: 0;">&copy; 2026 GoTripo India. Exploring the Extraordinary.</p>
        </div>
      </div>
    `,
  };

  try {
    await dispatchMail(mailOptions);
    console.log(`✅ Welcome email sent to ${email}`);
  } catch (error) {
    console.error(`❌ Failed to send welcome email to ${email}:`, error.message);
  }
}

/**
 * Send a login notification email
 */
async function sendLoginNotificationEmail(email, name, meta = {}) {
  console.log(`📧 Attempting to send login notification to: ${email}`);
  if (!isEmailConfigured()) return false;

  const firstName = name ? name.split(" ")[0] : "Traveler";
  const loginTime = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  const frontendUrl = getFrontendUrl();
  const unsubUrl = getUnsubscribeUrl(meta.unsubscribeToken);

  const mailOptions = {
    from: `"GoTripo Security" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `New Login Detected on GoTripo 🔐`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b;">
        <div style="background-color: #0f172a; padding: 30px 20px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: -0.5px;">GoTripo Security</h1>
        </div>
        
        <div style="padding: 36px 30px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">Hi ${firstName},</h2>
          <p style="font-size: 16px; line-height: 1.6; color: #475569;">
            We noticed a new sign-in to your GoTripo account.
          </p>
          
          <div style="margin: 24px 0; background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #64748b; font-size: 12px; text-transform: uppercase; font-weight: 700;">Login Details</p>
            <p style="margin: 10px 0 0; color: #1e293b; font-size: 14px;"><strong>Time (IST):</strong> ${loginTime}</p>
            <p style="margin: 6px 0 0; color: #1e293b; font-size: 14px;"><strong>Account:</strong> ${email}</p>
            ${meta.provider ? `<p style="margin: 6px 0 0; color: #1e293b; font-size: 14px;"><strong>Method:</strong> ${meta.provider}</p>` : ""}
          </div>
          
          <div style="margin: 24px 0; padding: 15px; background-color: #ecfdf5; border-radius: 12px; border: 1px solid #a7f3d0;">
            <p style="margin: 0; font-weight: 700; color: #065f46; font-size: 14px;">🌟 Quick Jump Back In</p>
            <p style="margin: 6px 0 0; font-size: 13px; color: #047857;">
              Explore newly added community trip plans or generate a custom AI itinerary in seconds.
            </p>
          </div>
          
          <p style="font-size: 13px; color: #64748b; margin-top: 24px;">
            If this was you, no action is needed. If you don't recognize this activity, please update your password right away.
          </p>
          
          <div style="text-align: center; margin-top: 30px;">
            <a href="${frontendUrl}/explore" style="background-color: #059669; color: #ffffff; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block; margin-right: 8px;">
              Explore New Plans
            </a>
            <a href="${frontendUrl}/profile" style="background-color: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">
              Review Activity
            </a>
          </div>
        </div>
        
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9;">
          <p style="margin: 0;">&copy; 2026 GoTripo Security &bull; <a href="${unsubUrl}" style="color: #64748b;">Manage email preferences</a></p>
        </div>
      </div>
    `,
  };

  try {
    await dispatchMail(mailOptions);
    console.log(`✅ Login notification email sent to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send login notification email to ${email}:`, error.message);
    return false;
  }
}


/**
 * Send notification to admin when a new job application is submitted
 */
async function sendJobApplicationNotification(application) {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
  if (!isEmailConfigured() || !adminEmail) return;

  const resumeLinkButton = application.resume
    ? `<a href="${application.resume}" style="background-color: #10b981; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-right: 10px;">View Resume Link</a>`
    : "";

  const mailOptions = {
    from: `"GoTripo Hiring" <${process.env.EMAIL_USER}>`,
    to: adminEmail,
    subject: `New Job Application: ${application.jobTitle} - ${application.name} 💼`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #059669; color: white; padding: 20px; text-align: center;">
          <h2 style="margin: 0;">New Application Received</h2>
        </div>
        <div style="padding: 30px;">
          <p><strong>Applicant Name:</strong> ${application.name}</p>
          <p><strong>Email:</strong> ${application.email}</p>
          ${application.phone ? `<p><strong>Phone:</strong> ${application.phone}</p>` : ""}
          ${application.location ? `<p><strong>Location:</strong> ${application.location}</p>` : ""}
          ${application.experience ? `<p><strong>Experience:</strong> ${application.experience}</p>` : ""}
          <p><strong>Position:</strong> ${application.jobTitle}${application.level ? ` (${application.level})` : ""}</p>
          ${application.resumeFileName ? `<p><strong>Attached Resume:</strong> ${application.resumeFileName}</p>` : ""}
          ${application.linkedinUrl ? `<p><strong>LinkedIn:</strong> <a href="${application.linkedinUrl}">${application.linkedinUrl}</a></p>` : ""}
          ${application.portfolioUrl ? `<p><strong>Portfolio / GitHub:</strong> <a href="${application.portfolioUrl}">${application.portfolioUrl}</a></p>` : ""}
          <p><strong>Cover Note:</strong> ${application.note || "No note provided"}</p>
          <div style="margin-top: 30px; text-align: center;">
            ${resumeLinkButton}
            <a href="${process.env.FRONTEND_URL || "https://gotripo.tech"}/admin/applications" style="background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Review in Dashboard</a>
          </div>
        </div>
      </div>
    `,
    ...(application.resumeData && application.resumeFileName
      ? {
          attachments: [
            {
              filename: application.resumeFileName,
              content: application.resumeData,
              contentType: application.resumeMimeType || "application/pdf",
            },
          ],
        }
      : {}),
  };

  try {
    await dispatchMail(mailOptions);
    console.log(`✅ Admin notification sent for application from ${application.email}`);
  } catch (error) {
    console.error("❌ Failed to send admin notification:", error.message);
  }
}

/**
 * Send Weekly / Regular Travel & Updates Digest (with live new plans & announcements)
 */
async function sendWeeklyTravelDigest(email, name, digestData = {}) {
  console.log(`📧 Attempting to send Regular Updates Digest to: ${email}`);
  if (!isEmailConfigured()) return false;

  const firstName = name ? name.split(" ")[0] : "Traveler";
  const frontendUrl = getFrontendUrl();
  const unsubUrl = getUnsubscribeUrl(digestData.unsubscribeToken);
  const newPlans = Array.isArray(digestData.newPlans) ? digestData.newPlans : [];
  const announcements = Array.isArray(digestData.announcements) ? digestData.announcements : [];

  const plansHtml = newPlans.length > 0
    ? newPlans.map((plan) => `
        <div style="border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; margin-bottom: 16px; padding: 16px; background: #ffffff;">
          <span style="background-color: #dcfce7; color: #166534; padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase;">${plan.season && plan.season !== "all-season" ? `${plan.season} Pick` : "New Plan Added"}</span>
          ${plan.weatherNote ? `<span style="margin-left: 6px; color: #64748b; font-size: 11px; font-weight: 600;">${plan.weatherNote}</span>` : ""}
          <h3 style="margin: 10px 0 6px; color: #0f172a; font-size: 16px;">${plan.title || plan.destination}</h3>
          <p style="margin: 0 0 10px; color: #64748b; font-size: 13px; line-height: 1.5;">
            ${plan.summary || `${plan.days || 3}-day curated itinerary for ${plan.destination}.`}
          </p>
          <a href="${frontendUrl}/results?planId=${plan._id}" style="color: #059669; font-size: 13px; font-weight: 700; text-decoration: none;">View &amp; Remix Plan →</a>
        </div>
      `).join("")
    : `
        <div style="border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; margin-bottom: 16px; padding: 16px;">
          <span style="background-color: #dcfce7; color: #166534; padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase;">Trending</span>
          <h3 style="margin: 10px 0 5px; color: #0f172a;">Spiritual Sojourn in Varanasi</h3>
          <p style="margin: 0; color: #64748b; font-size: 13px;">Experience the mesmerizing Ganga Aarti and ancient ghats with our curated 3-day itinerary.</p>
        </div>
        <div style="border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; margin-bottom: 16px; padding: 16px;">
          <span style="background-color: #fef9c3; color: #854d0e; padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase;">Hidden Gem</span>
          <h3 style="margin: 10px 0 5px; color: #0f172a;">The French Quarters of Puducherry</h3>
          <p style="margin: 0; color: #64748b; font-size: 13px;">Cycle through colorful streets and enjoy artisanal cafes in South India's coastal paradise.</p>
        </div>
      `;

  const announcementsHtml = announcements.length > 0
    ? `
      <div style="margin-top: 24px; padding: 18px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
        <p style="margin: 0 0 12px; font-weight: 800; color: #0f172a; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">📢 Important Product Updates</p>
        ${announcements.map((ann) => `
          <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0;">
            <p style="margin: 0; font-weight: 700; color: #0f172a; font-size: 14px;">${ann.title}</p>
            <p style="margin: 4px 0 0; font-size: 13px; color: #475569; line-height: 1.5;">${ann.content}</p>
          </div>
        `).join("")}
      </div>
    `
    : `
      <div style="margin-top: 24px; padding: 20px; background-color: #eff6ff; border-radius: 12px; border: 1px dashed #3b82f6; text-align: center;">
         <p style="margin: 0; font-weight: 600; color: #1e40af;">New Feature: Multi-City Date Selection & Group Split!</p>
         <p style="margin: 5px 0 15px; font-size: 12px; color: #60a5fa;">Plan multi-stop adventures with collaborative checklists, live maps, and expense splits.</p>
         <a href="${frontendUrl}/planner-multi" style="color: #3b82f6; font-size: 13px; font-weight: 700; text-decoration: none;">Try it now →</a>
      </div>
    `;

  const mailOptions = {
    from: `"GoTripo Updates" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `What's New on GoTripo: Fresh Plans & Updates for ${firstName} 🏔️`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b;">
        <div style="background-color: #10b981; padding: 36px 20px; text-align: center; background-image: linear-gradient(135deg, #10b981 0%, #059669 100%);">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">GoTripo Updates & New Plans</h1>
          <p style="color: #d1fae5; margin-top: 6px; font-size: 14px;">Curated regularly for ${firstName}</p>
        </div>
        
        <div style="padding: 30px;">
          <p style="font-size: 15px; color: #475569; margin-bottom: 20px; line-height: 1.6;">
            Here's your latest roundup of newly added travel plans, platform updates, and exploration inspiration on GoTripo.
          </p>
          
          ${plansHtml}
          ${announcementsHtml}
          
          <div style="text-align: center; margin-top: 30px;">
            <a href="${frontendUrl}/explore" style="background-color: #059669; color: #ffffff; padding: 13px 26px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block; margin-right: 8px;">
              Explore New Plans
            </a>
            <a href="${frontendUrl}/feedback" style="background-color: #f1f5f9; color: #0f172a; padding: 13px 20px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">
              Share Feedback
            </a>
          </div>
        </div>
        
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9;">
          <p style="margin: 0;">You're receiving regular updates because you signed in to GoTripo.<br/>
          <a href="${unsubUrl}" style="color: #64748b;">Unsubscribe</a> or <a href="${frontendUrl}/settings" style="color: #64748b;">update preferences</a>.</p>
        </div>
      </div>
    `,
  };

  try {
    await dispatchMail(mailOptions);
    console.log(`✅ Regular digest sent to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send regular digest to ${email}:`, error.message);
    return false;
  }
}

/**
 * Send automated Feedback Request email (triggered after new login or trip creation)
 */
async function sendFeedbackRequestEmail(email, name, options = {}) {
  console.log(`📧 Attempting to send Feedback Request email to: ${email}`);
  if (!isEmailConfigured()) return false;

  const firstName = name ? name.split(" ")[0] : "Traveler";
  const frontendUrl = getFrontendUrl();
  const unsubUrl = getUnsubscribeUrl(options.unsubscribeToken);
  const feedbackUrl = `${frontendUrl}/feedback`;

  const mailOptions = {
    from: `"GoTripo Team" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Quick 30-second question for you, ${firstName} 💬`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b;">
        <div style="background-color: #0f172a; padding: 34px 20px; text-align: center; background-image: linear-gradient(135deg, #0f172a 0%, #059669 100%);">
          <h1 style="color: #ffffff; margin: 0; font-size: 23px; font-weight: 800;">How's GoTripo working for you?</h1>
          <p style="color: #d1fae5; margin-top: 6px; font-size: 13px;">Your feedback shapes every new feature &amp; plan we launch</p>
        </div>
        
        <div style="padding: 34px 30px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">Hi ${firstName},</h2>
          <p style="font-size: 15px; line-height: 1.65; color: #475569;">
            Thanks for logging in to GoTripo! Whether you're exploring new destinations, planning a group trip, or trying our AI itinerary builder, we'd love to hear what's working well and what we should improve next.
          </p>

          <div style="margin: 26px 0; padding: 20px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center;">
            <p style="margin: 0 0 12px; font-size: 13px; font-weight: 700; color: #0f172a;">How would you rate your experience so far?</p>
            <div style="font-size: 22px; letter-spacing: 6px;">
              <a href="${feedbackUrl}?rating=5" style="text-decoration: none;">⭐</a>
              <a href="${feedbackUrl}?rating=4" style="text-decoration: none;">⭐</a>
              <a href="${feedbackUrl}?rating=3" style="text-decoration: none;">⭐</a>
              <a href="${feedbackUrl}?rating=2" style="text-decoration: none;">⭐</a>
              <a href="${feedbackUrl}?rating=1" style="text-decoration: none;">⭐</a>
            </div>
            <p style="margin: 10px 0 0; font-size: 12px; color: #64748b;">Takes less than 30 seconds</p>
          </div>
          
          <div style="text-align: center; margin-top: 24px;">
            <a href="${feedbackUrl}" style="background-color: #059669; color: #ffffff; padding: 13px 28px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block;">
              Share Your Feedback →
            </a>
          </div>
        </div>
        
        <div style="background-color: #f8fafc; padding: 18px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9;">
          <p style="margin: 0;">&copy; 2026 GoTripo &bull; <a href="${unsubUrl}" style="color: #64748b;">Unsubscribe from email alerts</a></p>
        </div>
      </div>
    `,
  };

  try {
    await dispatchMail(mailOptions);
    console.log(`✅ Feedback request email sent to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send feedback email to ${email}:`, error.message);
    return false;
  }
}

/**
 * Send New Plan Added notification email to a subscribed user
 */
async function sendNewPlanAddedEmail(email, name, planDetails, unsubscribeToken) {
  console.log(`📧 Attempting to send New Plan Added email to: ${email}`);
  if (!isEmailConfigured()) return false;

  const firstName = name ? name.split(" ")[0] : "Traveler";
  const frontendUrl = getFrontendUrl();
  const unsubUrl = getUnsubscribeUrl(unsubscribeToken);
  const planUrl = planDetails._id ? `${frontendUrl}/results?planId=${planDetails._id}` : `${frontendUrl}/explore`;
  const seasonLabel = planDetails.season && planDetails.season !== "all-season"
    ? `${planDetails.season.charAt(0).toUpperCase() + planDetails.season.slice(1)} Season Pick`
    : "New Place to Visit";

  const mailOptions = {
    from: `"GoTripo Plans" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `New Place to Visit: ${planDetails.title || planDetails.destination} 🗺️`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b;">
        <div style="background-color: #059669; padding: 34px 20px; text-align: center; background-image: linear-gradient(135deg, #059669 0%, #10b981 100%);">
          <h1 style="color: #ffffff; margin: 0; font-size: 23px; font-weight: 800;">${seasonLabel}!</h1>
          <p style="color: #d1fae5; margin-top: 6px; font-size: 13px;">Fresh itinerary automatically curated &amp; ready to explore</p>
        </div>
        
        <div style="padding: 32px 30px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">Hi ${firstName},</h2>
          <p style="font-size: 15px; line-height: 1.6; color: #475569;">
            We just published a new seasonal place to visit on GoTripo based on current weather and travel trends:
          </p>

          <div style="margin: 20px 0; padding: 20px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
            <span style="background-color: #dcfce7; color: #166534; padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase;">${planDetails.days || 3} Days &bull; ${planDetails.destination || "India"}${planDetails.weatherNote ? ` &bull; ${planDetails.weatherNote}` : ""}</span>
            <h3 style="margin: 12px 0 6px; color: #0f172a; font-size: 18px;">${planDetails.title || planDetails.destination}</h3>
            <p style="margin: 0; font-size: 14px; color: #475569; line-height: 1.5;">
              ${planDetails.summary || "Discover handpicked spots, route timing, and cost estimates."}
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 26px;">
            <a href="${planUrl}" style="background-color: #059669; color: #ffffff; padding: 13px 28px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block;">
              View Full Plan →
            </a>
          </div>
        </div>
        
        <div style="background-color: #f8fafc; padding: 18px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9;">
          <p style="margin: 0;">&copy; 2026 GoTripo &bull; <a href="${unsubUrl}" style="color: #64748b;">Unsubscribe</a></p>
        </div>
      </div>
    `,
  };

  try {
    await dispatchMail(mailOptions);
    console.log(`✅ New plan email sent to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send new plan email to ${email}:`, error.message);
    return false;
  }
}

/**
 * Send an interesting travel fact/tip to a user
 */
async function sendInterestingFactEmail(email, name, fact, destination) {
  console.log(`📧 Attempting to send interesting fact to: ${email}`);
  if (!isEmailConfigured()) return;

  const firstName = name ? name.split(" ")[0] : "Traveler";
  
  const mailOptions = {
    from: `"GoTripo Discovery" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Did you know? A little travel magic for you, ${firstName} ✨`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b;">
        <div style="background-color: #8b5cf6; padding: 40px 20px; text-align: center; background-image: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">Discovery Moment</h1>
        </div>
        
        <div style="padding: 30px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">Hi ${firstName},</h2>
          <p style="font-size: 16px; color: #475569; line-height: 1.6;">
            We thought you might enjoy this little piece of travel inspiration today.
          </p>
          
          <div style="margin: 30px 0; padding: 25px; background-color: #f5f3ff; border-radius: 12px; border-left: 4px solid #8b5cf6;">
            <p style="margin: 0; font-size: 18px; color: #1e1b4b; font-style: italic; line-height: 1.5;">
              "${fact}"
            </p>
            ${destination ? `<p style="margin: 15px 0 0; font-size: 14px; color: #6d28d9; font-weight: 700;">📍 Featured Destination: ${destination}</p>` : ''}
          </div>
          
          <p style="font-size: 14px; color: #64748b;">
            Travel isn't just about the destination, it's about the stories we find along the way. Where will your next story begin?
          </p>
          
          <div style="text-align: center; margin-top: 30px;">
            <a href="${process.env.FRONTEND_URL || 'https://gotripo.tech'}/explore" style="background-color: #8b5cf6; color: #ffffff; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block;">
              Explore More with GoTripo
            </a>
          </div>
        </div>
        
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9;">
          <p>&copy; 2026 GoTripo Discoveries. Exploring the Extraordinary.</p>
        </div>
      </div>
    `,
  };

  try {
    await dispatchMail(mailOptions);
    console.log(`✅ Interesting fact email sent to ${email}`);
  } catch (error) {
    console.error(`❌ Failed to send interesting fact email to ${email}:`, error.message);
  }
}

module.exports = { 
  sendUpdateEmail, 
  sendWelcomeEmail, 
  sendLoginNotificationEmail,
  sendJobApplicationNotification,
  sendWeeklyTravelDigest,
  sendInterestingFactEmail,
  sendFeedbackRequestEmail,
  sendNewPlanAddedEmail,
  sendTestEmail,
  getLastEmailError,
  getActiveEmailProvider,
  isEmailConfigured
};