const crypto = require("crypto");
const User = require("../models/User");
const Trip = require("../models/Trip");
const Announcement = require("../models/Announcement");
const Feedback = require("../models/Feedback");
const {
  sendLoginNotificationEmail,
  sendFeedbackRequestEmail,
  sendNewPlanAddedEmail,
  sendWeeklyTravelDigest,
  getLastEmailError,
  getActiveEmailProvider,
  isEmailConfigured,
} = require("./emailService");

const LOGIN_EMAIL_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const FEEDBACK_EMAIL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RECENT_FEEDBACK_SUBMIT_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const NEW_PLAN_EMAIL_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
const DIGEST_INTERVAL_DAYS = Math.max(1, Number(process.env.EMAIL_DIGEST_INTERVAL_DAYS) || 3);
const DIGEST_INTERVAL_MS = DIGEST_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
const SCHEDULER_CHECK_MS = 60 * 60 * 1000; // Every 60 minutes

let schedulerTimer = null;
let isCycleRunning = false;
let lastCycleAt = null;
let lastCycleSentCount = 0;

async function ensureUnsubscribeToken(user) {
  if (user.emailAutomation?.unsubscribeToken) {
    return user.emailAutomation.unsubscribeToken;
  }
  const token = crypto.randomBytes(24).toString("hex");
  await User.updateOne(
    { _id: user._id },
    { $set: { "emailAutomation.unsubscribeToken": token } }
  );
  return token;
}

/**
 * Triggered on interactive login (Firebase or JWT).
 * Updates login stats and sends Login Security + Feedback emails respecting cooldowns & preferences.
 */
async function handleUserLoginAutomation(user, meta = {}) {
  if (!user || !user.email) return { loginEmailSent: false, feedbackEmailSent: false };

  const now = new Date();
  const token = await ensureUnsubscribeToken(user);

  await User.updateOne(
    { _id: user._id },
    {
      $set: { lastLoginAt: now },
      $inc: { loginCount: 1 },
    }
  );

  // Respect user's email preference
  if (user.preferences?.emailAlerts === false) {
    return { loginEmailSent: false, feedbackEmailSent: false, skippedReason: "opted_out" };
  }

  const accountAgeMs = user.createdAt ? now.getTime() - new Date(user.createdAt).getTime() : Infinity;
  const isBrandNewAccount = Boolean(meta.isSignup) || accountAgeMs < 60 * 1000;

  let loginEmailSent = false;
  let feedbackEmailSent = false;

  // 1. Login Alert Email (skip on initial signup since Welcome email already fires)
  const lastLoginEmail = user.emailAutomation?.lastLoginEmailAt
    ? new Date(user.emailAutomation.lastLoginEmailAt).getTime()
    : 0;

  if (!isBrandNewAccount && now.getTime() - lastLoginEmail >= LOGIN_EMAIL_COOLDOWN_MS) {
    // Atomic claim so concurrent calls don't send twice
    const claimed = await User.findOneAndUpdate(
      {
        _id: user._id,
        $or: [
          { "emailAutomation.lastLoginEmailAt": null },
          { "emailAutomation.lastLoginEmailAt": { $exists: false } },
          { "emailAutomation.lastLoginEmailAt": { $lte: new Date(now.getTime() - LOGIN_EMAIL_COOLDOWN_MS) } },
        ],
      },
      { $set: { "emailAutomation.lastLoginEmailAt": now } },
      { new: true }
    );

    if (claimed) {
      loginEmailSent = await sendLoginNotificationEmail(user.email, user.name, {
        provider: meta.provider,
        unsubscribeToken: token,
      });
    }
  }

  // 2. Feedback Request Email on new login (7-day cooldown, skip if submitted feedback recently)
  const lastFeedbackEmail = user.emailAutomation?.lastFeedbackEmailAt
    ? new Date(user.emailAutomation.lastFeedbackEmailAt).getTime()
    : 0;

  if (!isBrandNewAccount && now.getTime() - lastFeedbackEmail >= FEEDBACK_EMAIL_COOLDOWN_MS) {
    const recentFeedback = await Feedback.findOne({
      $or: [{ userId: user._id }, { email: user.email }],
      createdAt: { $gte: new Date(now.getTime() - RECENT_FEEDBACK_SUBMIT_MS) },
    }).lean();

    if (!recentFeedback) {
      const claimedFeedback = await User.findOneAndUpdate(
        {
          _id: user._id,
          $or: [
            { "emailAutomation.lastFeedbackEmailAt": null },
            { "emailAutomation.lastFeedbackEmailAt": { $exists: false } },
            { "emailAutomation.lastFeedbackEmailAt": { $lte: new Date(now.getTime() - FEEDBACK_EMAIL_COOLDOWN_MS) } },
          ],
        },
        { $set: { "emailAutomation.lastFeedbackEmailAt": now } },
        { new: true }
      );

      if (claimedFeedback) {
        feedbackEmailSent = await sendFeedbackRequestEmail(user.email, user.name, {
          unsubscribeToken: token,
        });
      }
    }
  }

  return { loginEmailSent, feedbackEmailSent };
}

/**
 * Notify subscribed logged-in users when a new public trip/plan is added.
 */
async function notifyUsersOfNewPlan(plan) {
  if (!plan) return { sentCount: 0, failedCount: 0, checkedUsers: 0 };
  if (!isEmailConfigured()) {
    return { sentCount: 0, failedCount: 0, checkedUsers: 0, skippedReason: "email_credentials_missing" };
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - NEW_PLAN_EMAIL_COOLDOWN_MS);

  const query = {
    email: { $exists: true, $ne: "" },
    userType: { $ne: "guest" },
    $and: [
      {
        $or: [
          { "preferences.emailAlerts": true },
          { "preferences.emailAlerts": { $exists: false } },
        ],
      },
      {
        $or: [
          { "emailAutomation.lastNewPlanEmailAt": null },
          { "emailAutomation.lastNewPlanEmailAt": { $exists: false } },
          { "emailAutomation.lastNewPlanEmailAt": { $lte: cutoff } },
        ],
      },
    ],
  };

  if (plan.userId) {
    query._id = { $ne: plan.userId };
  }

  const users = await User.find(query).limit(200);
  if (!users.length) {
    return { sentCount: 0, failedCount: 0, checkedUsers: 0, skippedReason: "All subscribed users were already notified of a new plan within the last 24 hours." };
  }

  let sentCount = 0;
  let failedCount = 0;
  const batchSize = 10;

  for (let i = 0; i < users.length; i += batchSize) {
    const batch = users.slice(i, i + batchSize);
    let batchSuccess = 0;
    await Promise.all(
      batch.map(async (u) => {
        const token = await ensureUnsubscribeToken(u);
        const ok = await sendNewPlanAddedEmail(u.email, u.name, plan, token);
        if (ok) {
          sentCount += 1;
          batchSuccess += 1;
          await User.updateOne(
            { _id: u._id },
            { $set: { "emailAutomation.lastNewPlanEmailAt": now } }
          );
        } else {
          failedCount += 1;
        }
      })
    );

    const currentErr = getLastEmailError() || "";
    if (batchSuccess === 0 && /timeout|EAUTH|ETIMEDOUT|ECONNREFUSED|ENOTFOUND|API error/i.test(currentErr)) {
      console.warn(`⚠️ Stopping new-plan mailout early due to mail transport error: ${currentErr}`);
      break;
    }
  }

  console.log(`📧 New Plan Added automation sent to ${sentCount} users for "${plan.title || plan.destination}"`);
  return {
    sentCount,
    failedCount,
    checkedUsers: users.length,
    lastError: sentCount === 0 && failedCount > 0 ? getLastEmailError() : null,
  };
}

/**
 * Automated regular digest cycle:
 * Sends newly added public plans + active announcements + travel updates
 * to every logged-in user with email alerts enabled.
 */
async function runRegularEmailAutomationCycle({ force = false } = {}) {
  if (isCycleRunning) {
    return { skipped: true, reason: "already_running" };
  }
  if (!isEmailConfigured()) {
    return { skipped: true, reason: "email_credentials_missing" };
  }

  isCycleRunning = true;
  const now = new Date();
  const digestCutoff = new Date(now.getTime() - DIGEST_INTERVAL_MS);

  try {
    const [newPlans, announcements] = await Promise.all([
      Trip.find({ isPublic: true })
        .sort({ isAutoGenerated: -1, createdAt: -1 })
        .limit(3)
        .select("_id title destination days summary season weatherNote createdAt")
        .lean(),
      Announcement.find({ isActive: true })
        .sort({ createdAt: -1 })
        .limit(3)
        .select("title content type link createdAt")
        .lean(),
    ]);

    const userFilter = {
      email: { $exists: true, $ne: "" },
      userType: { $ne: "guest" },
      $or: [
        { "preferences.emailAlerts": true },
        { "preferences.emailAlerts": { $exists: false } },
      ],
    };

    if (!force) {
      userFilter.$and = [
        {
          $or: [
            { lastLoginAt: { $ne: null } },
            { loginCount: { $gt: 0 } },
          ],
        },
        {
          $or: [
            { "emailAutomation.lastDigestEmailAt": null },
            { "emailAutomation.lastDigestEmailAt": { $exists: false } },
            { "emailAutomation.lastDigestEmailAt": { $lte: digestCutoff } },
          ],
        },
      ];
    }

    const users = await User.find(userFilter).limit(200);
    let sentCount = 0;
    let failedCount = 0;
    const batchSize = 10;

    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      let batchSuccess = 0;
      await Promise.all(
        batch.map(async (user) => {
          const token = await ensureUnsubscribeToken(user);
          const ok = await sendWeeklyTravelDigest(user.email, user.name, {
            newPlans,
            announcements,
            unsubscribeToken: token,
          });
          if (ok) {
            sentCount += 1;
            batchSuccess += 1;
            await User.updateOne(
              { _id: user._id },
              { $set: { "emailAutomation.lastDigestEmailAt": now } }
            );
          } else {
            failedCount += 1;
          }
        })
      );

      // Stop early on fatal transport/connection errors (e.g. Render SMTP port block) instead of hanging for minutes
      const currentErr = getLastEmailError() || "";
      if (batchSuccess === 0 && /timeout|EAUTH|ETIMEDOUT|ECONNREFUSED|ENOTFOUND|API error/i.test(currentErr)) {
        console.warn(`⚠️ Stopping digest cycle early due to mail transport error: ${currentErr}`);
        break;
      }
    }

    lastCycleAt = now;
    lastCycleSentCount = sentCount;
    if (sentCount > 0) {
      console.log(`✅ Automated regular update digest sent to ${sentCount} users.`);
    }
    return {
      sentCount,
      failedCount,
      checkedUsers: users.length,
      newPlansCount: newPlans.length,
      announcementsCount: announcements.length,
      lastError: sentCount === 0 && failedCount > 0 ? getLastEmailError() : null,
    };
  } catch (err) {
    console.error("❌ Email automation cycle error:", err.message);
    return { error: err.message };
  } finally {
    isCycleRunning = false;
  }
}

function startEmailAutomationScheduler() {
  if (schedulerTimer) return;

  console.log(`⏰ Email automation scheduler active (checks hourly; digest every ${DIGEST_INTERVAL_DAYS} days).`);

  // Run an initial check 45s after startup
  const startupTimeout = setTimeout(() => {
    runRegularEmailAutomationCycle().catch((err) =>
      console.error("❌ Initial email automation check failed:", err.message)
    );
  }, 45 * 1000);
  if (typeof startupTimeout.unref === "function") startupTimeout.unref();

  schedulerTimer = setInterval(() => {
    runRegularEmailAutomationCycle().catch((err) =>
      console.error("❌ Scheduled email automation check failed:", err.message)
    );
  }, SCHEDULER_CHECK_MS);

  if (typeof schedulerTimer.unref === "function") schedulerTimer.unref();
}

async function getAutomationStats() {
  const month = new Date().getMonth() + 1;
  const currentSeason = month === 12 || month <= 2 ? "winter" : month <= 6 ? "summer" : month <= 9 ? "monsoon" : "autumn";

  const [totalUsers, subscribedUsers, loggedInUsers, loginEmailsSent, feedbackEmailsSent, digestsSent, newPlanEmailsSent, autoGeneratedPlansCount] =
    await Promise.all([
      User.countDocuments({ userType: { $ne: "guest" } }),
      User.countDocuments({
        userType: { $ne: "guest" },
        $or: [
          { "preferences.emailAlerts": true },
          { "preferences.emailAlerts": { $exists: false } },
        ],
      }),
      User.countDocuments({ $or: [{ lastLoginAt: { $ne: null } }, { loginCount: { $gt: 0 } }] }),
      User.countDocuments({ "emailAutomation.lastLoginEmailAt": { $ne: null } }),
      User.countDocuments({ "emailAutomation.lastFeedbackEmailAt": { $ne: null } }),
      User.countDocuments({ "emailAutomation.lastDigestEmailAt": { $ne: null } }),
      User.countDocuments({ "emailAutomation.lastNewPlanEmailAt": { $ne: null } }),
      Trip.countDocuments({ isPublic: true, isAutoGenerated: true }),
    ]);

  return {
    totalUsers,
    subscribedUsers,
    loggedInUsers,
    loginEmailsSent,
    feedbackEmailsSent,
    digestsSent,
    newPlanEmailsSent,
    autoGeneratedPlansCount,
    currentSeason,
    digestIntervalDays: DIGEST_INTERVAL_DAYS,
    lastCycleAt,
    lastCycleSentCount,
    schedulerActive: Boolean(schedulerTimer),
    emailConfigured: isEmailConfigured(),
    emailProvider: getActiveEmailProvider(),
    lastEmailError: getLastEmailError(),
  };
}

module.exports = {
  handleUserLoginAutomation,
  notifyUsersOfNewPlan,
  runRegularEmailAutomationCycle,
  startEmailAutomationScheduler,
  getAutomationStats,
};

