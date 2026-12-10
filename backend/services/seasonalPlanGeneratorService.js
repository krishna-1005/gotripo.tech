const axios = require("axios");
const Groq = require("groq-sdk");
const Trip = require("../models/Trip");
const Notification = require("../models/Notification");
const generatePlan = require("../logic/planner");
const { getForecast } = require("./weatherService");
const { notifyUsersOfNewPlan } = require("./emailAutomationService");

const SEASON_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // Check every 6 hours
const AUTO_PUBLISH_CADENCE_DAYS = Math.max(1, Number(process.env.SEASONAL_PLAN_INTERVAL_DAYS) || 5);
const TARGET_SEASONAL_PLANS_PER_SEASON = 4;

let seasonalTimer = null;
let isGenerating = false;

const SEASON_CATALOG = {
  winter: {
    label: "Winter Escapes & Cold Peaks",
    tagline: "Snowy valleys, cozy mountain cafes, and crisp winter sunshine across India.",
    candidates: [
      { city: "Manali", days: 4, budget: 14000, interests: ["Mountains", "Snow", "Adventure"], fallbackImg: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80" },
      { city: "Gulmarg", days: 4, budget: 18000, interests: ["Mountains", "Snow", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=900&q=80" },
      { city: "Shimla", days: 3, budget: 11000, interests: ["Hills", "Heritage", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=900&q=80" },
      { city: "Jaisalmer", days: 3, budget: 12000, interests: ["Heritage", "Desert", "Culture"], fallbackImg: "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=80" },
      { city: "Darjeeling", days: 4, budget: 13000, interests: ["Hills", "Tea Gardens", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=80" },
      { city: "Auli", days: 4, budget: 15000, interests: ["Mountains", "Snow", "Adventure"], fallbackImg: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80" },
    ],
  },
  summer: {
    label: "Summer Hill & Valley Retreats",
    tagline: "High-altitude passes, cool pine forests, and refreshing mountain getaways.",
    candidates: [
      { city: "Leh", days: 5, budget: 22000, interests: ["Mountains", "Adventure", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=900&q=80" },
      { city: "Ooty", days: 3, budget: 10000, interests: ["Hills", "Nature", "Relax"], fallbackImg: "https://images.unsplash.com/photo-1585135497273-1a86b09fe70e?auto=format&fit=crop&w=900&q=80" },
      { city: "Munnar", days: 3, budget: 11000, interests: ["Hills", "Tea Gardens", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=900&q=80" },
      { city: "Nainital", days: 3, budget: 10000, interests: ["Hills", "Lakes", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80" },
      { city: "Gangtok", days: 4, budget: 15000, interests: ["Mountains", "Culture", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=80" },
    ],
  },
  monsoon: {
    label: "Monsoon Mist & Hill Stations",
    tagline: "Cloud-kissed Western Ghats, roaring waterfalls, and emerald valleys.",
    candidates: [
      { city: "Coorg", days: 3, budget: 11000, interests: ["Hills", "Nature", "Waterfalls"], fallbackImg: "https://images.unsplash.com/photo-1596895111956-bf1cf0599ce5?auto=format&fit=crop&w=900&q=80" },
      { city: "Lonavala", days: 2, budget: 7500, interests: ["Hills", "Nature", "Weekend"], fallbackImg: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80" },
      { city: "Munnar", days: 3, budget: 11000, interests: ["Hills", "Nature", "Tea Gardens"], fallbackImg: "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=900&q=80" },
      { city: "Shillong", days: 4, budget: 14000, interests: ["Hills", "Waterfalls", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80" },
      { city: "Wayanad", days: 3, budget: 10500, interests: ["Hills", "Nature", "Adventure"], fallbackImg: "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=900&q=80" },
      { city: "Udaipur", days: 3, budget: 12000, interests: ["Heritage", "Lakes", "Culture"], fallbackImg: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80" },
    ],
  },
  autumn: {
    label: "Post-Monsoon & Festive Trails",
    tagline: "Clear skies, vibrant heritage cities, and riverfront festivities.",
    candidates: [
      { city: "Udaipur", days: 3, budget: 13000, interests: ["Heritage", "Lakes", "Culture"], fallbackImg: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80" },
      { city: "Varanasi", days: 3, budget: 9500, interests: ["Spiritual", "Heritage", "Culture"], fallbackImg: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=900&q=80" },
      { city: "Rishikesh", days: 3, budget: 9000, interests: ["Spiritual", "Adventure", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=900&q=80" },
      { city: "Hampi", days: 3, budget: 8500, interests: ["Heritage", "History", "Nature"], fallbackImg: "https://images.unsplash.com/photo-1600100397608-f010f423b971?auto=format&fit=crop&w=900&q=80" },
      { city: "Jaipur", days: 3, budget: 11000, interests: ["Heritage", "Culture", "Food"], fallbackImg: "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=80" },
    ],
  },
};

function getCurrentIndiaSeason(date = new Date()) {
  const month = date.getMonth() + 1; // 1..12
  if (month === 12 || month <= 2) return "winter";
  if (month >= 3 && month <= 6) return "summer";
  if (month >= 7 && month <= 9) return "monsoon";
  return "autumn";
}

function getSeasonInfo(season = getCurrentIndiaSeason()) {
  return {
    key: season,
    ...(SEASON_CATALOG[season] || SEASON_CATALOG.winter),
  };
}

/**
 * Pull trending seasonal destination ideas from Groq AI (internet/LLM knowledge)
 * and merge with verified seasonal candidates.
 */
async function discoverTrendingSeasonalDestinations(season) {
  const info = getSeasonInfo(season);
  const baseCandidates = [...info.candidates];

  if (!process.env.GROQ_API_KEY) {
    return baseCandidates;
  }

  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const { createGroqCompletion } = require("../utils/groqClient");
    const prompt = `Suggest 3 trending Indian travel destinations ideal right now during ${info.label} (${season} season in India).
Return valid JSON object with key "destinations":
{
  "destinations": [
    { "city": "CityName", "days": 3, "budget": 12000, "interests": ["Mountains", "Nature"] }
  ]
}
Keep cities well-known in India with reliable OpenStreetMap/tourist POIs.`;

    const completion = await createGroqCompletion(groq, {
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
    });

    const parsed = JSON.parse(completion.choices[0].message.content);
    const aiList = Array.isArray(parsed.destinations) ? parsed.destinations : [];
    const seen = new Set(baseCandidates.map((c) => c.city.toLowerCase()));

    for (const item of aiList) {
      if (item?.city && !seen.has(String(item.city).trim().toLowerCase())) {
        seen.add(String(item.city).trim().toLowerCase());
        baseCandidates.unshift({
          city: String(item.city).trim(),
          days: Math.min(5, Math.max(2, Number(item.days) || 3)),
          budget: Number(item.budget) || 12000,
          interests: Array.isArray(item.interests) && item.interests.length ? item.interests : ["Nature", "Explore"],
          fallbackImg: info.candidates[0]?.fallbackImg || "",
        });
      }
    }
  } catch (err) {
    console.warn("⚠️ Seasonal AI discovery fallback to curated catalog:", err.message);
  }

  return baseCandidates;
}

/**
 * Fetch live destination image & concise description from Wikipedia REST API
 * (retrying with ", India" if the base title is a disambiguation page).
 */
async function fetchLiveDestinationMeta(city) {
  const queries = [city, `${city}, Himachal Pradesh`, `${city}, India`];
  for (const q of queries) {
    try {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`;
      const res = await axios.get(url, {
        timeout: 5000,
        headers: { "User-Agent": "GoTripo-Planner/1.0" },
      });
      const data = res.data || {};
      const extract = data.extract ? String(data.extract) : "";
      if (data.type === "disambiguation" || /may refer to:?/i.test(extract)) {
        continue;
      }
      return {
        image: data.originalimage?.source || data.thumbnail?.source || "",
        extract: extract ? extract.split(". ").slice(0, 2).join(". ") + "." : "",
      };
    } catch {
      // Try next query variant
    }
  }
  return { image: "", extract: "" };
}

/**
 * Fetch live weather using OpenWeather (if key present) or keyless Open-Meteo.
 */
async function fetchLiveWeatherSummary(city, season) {
  const seasonLabel = season.charAt(0).toUpperCase() + season.slice(1);
  if (process.env.OPENWEATHER_API_KEY) {
    const forecast = await getForecast(city).catch(() => []);
    const day0 = forecast[0];
    if (day0) {
      const hasSevereStorm = forecast.some((f) => /thunderstorm|extreme/i.test(f.main || ""));
      return {
        hasSevereStorm,
        weatherNote: `${seasonLabel} • ${Math.round(day0.temp)}°C ${day0.main || ""}`.trim(),
      };
    }
  }

  try {
    const geoRes = await axios.get(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
      { timeout: 5000 }
    );
    const place = geoRes.data?.results?.[0];
    if (place) {
      const wxRes = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current_weather=true`,
        { timeout: 5000 }
      );
      const cw = wxRes.data?.current_weather;
      if (cw && typeof cw.temperature === "number") {
        const code = Number(cw.weathercode);
        const condition =
          code === 0 ? "Clear" : code <= 3 ? "Partly Cloudy" : code >= 95 ? "Thunderstorm" : code >= 71 ? "Snow" : code >= 51 ? "Rain" : "Mist";
        return {
          hasSevereStorm: code >= 95,
          weatherNote: `${seasonLabel} • ${Math.round(cw.temperature)}°C ${condition}`,
        };
      }
    }
  } catch {
    // Fallback cleanly
  }

  return { hasSevereStorm: false, weatherNote: `${seasonLabel} Season Pick` };
}

/**
 * Generate, publish, and email-notify a single seasonal plan for the current season.
 */
async function generateAndPublishSeasonalPlan({ seasonOverride = null, sendEmail = true } = {}) {
  if (isGenerating) {
    return { skipped: true, reason: "already_generating" };
  }

  isGenerating = true;
  try {
    const season = seasonOverride || getCurrentIndiaSeason();
    const seasonInfo = getSeasonInfo(season);
    const candidates = await discoverTrendingSeasonalDestinations(season);

    const recentCutoff = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
    const existingRecent = await Trip.find({
      isAutoGenerated: true,
      season,
      createdAt: { $gte: recentCutoff },
    })
      .select("destination")
      .lean();

    const existingCities = new Set(existingRecent.map((t) => String(t.destination || "").toLowerCase()));

    // Pick first candidate not published in the last 45 days and without severe storm warnings
    let chosen = null;
    let weatherSummary = "";

    for (const candidate of candidates) {
      if (existingCities.has(candidate.city.toLowerCase())) continue;

      const wx = await fetchLiveWeatherSummary(candidate.city, season);
      if (wx.hasSevereStorm && candidates.length > 1) continue;

      chosen = candidate;
      weatherSummary = wx.weatherNote;
      break;
    }

    if (!chosen) {
      return { skipped: true, reason: "all_seasonal_candidates_recently_published", season };
    }

    const [planResult, wikiMeta] = await Promise.all([
      generatePlan({
        city: chosen.city,
        days: chosen.days,
        budget: chosen.budget,
        interests: chosen.interests,
        travelerType: "friends",
        pace: "moderate",
        mood: seasonInfo.label,
      }),
      fetchLiveDestinationMeta(chosen.city),
    ]);

    if (!planResult || !Array.isArray(planResult.itinerary) || planResult.itinerary.length === 0) {
      return { skipped: true, reason: "empty_itinerary_generated", city: chosen.city };
    }

    const seasonPretty = season.charAt(0).toUpperCase() + season.slice(1);
    const title = `${chosen.city} ${seasonPretty} Escape`;
    const summary =
      wikiMeta.extract ||
      planResult.summary ||
      `Auto-curated ${chosen.days}-day ${seasonPretty.toLowerCase()} itinerary for ${chosen.city}.`;

    const savedTrip = await Trip.create({
      userId: null,
      createdBy: null,
      isGuest: false,
      title,
      destination: chosen.city,
      days: planResult.days || chosen.days,
      itinerary: planResult.itinerary,
      totalTripCost: planResult.totalTripCost || chosen.budget,
      totalBudget: planResult.totalBudget || chosen.budget,
      budgetTier: planResult.budgetTier || "medium",
      summary,
      travelerType: "friends",
      pace: "moderate",
      type: "plan",
      recommendedStay: planResult.recommendedStay,
      recommendedStays: planResult.recommendedStays,
      recommendedTransport: planResult.recommendedTransport,
      image: wikiMeta.image || planResult.image || chosen.fallbackImg || "",
      isPublic: true,
      isFeatured: true,
      isAutoGenerated: true,
      season,
      weatherNote: weatherSummary,
      featuredReason: `Auto-curated for ${seasonInfo.label} from live weather & travel data`,
      tags: Array.from(new Set([season, ...chosen.interests])),
    });

    // Global in-app notification for logged-in users
    await Notification.create({
      title: `New ${seasonPretty} Place to Visit: ${chosen.city}`,
      message: `${chosen.days}-day itinerary auto-published (${weatherSummary}). Explore & remix now!`,
      type: "info",
      link: `/results?planId=${savedTrip._id}`,
      userId: null,
    }).catch((err) => console.error("Seasonal notification error:", err.message));

    let emailResult = { sentCount: 0, lastError: null };
    if (sendEmail) {
      emailResult = await notifyUsersOfNewPlan(savedTrip).catch((err) => {
        console.error("Seasonal plan email error:", err.message);
        return { sentCount: 0, lastError: err.message };
      });
    }

    console.log(`🌟 Auto-published seasonal plan: ${savedTrip.title} (${savedTrip._id})`);
    return {
      created: true,
      season,
      trip: savedTrip,
      emailSentCount: emailResult.sentCount || 0,
      emailError: emailResult.lastError || null,
    };
  } catch (err) {
    console.error("❌ Seasonal plan auto-generation error:", err.message);
    return { error: err.message };
  } finally {
    isGenerating = false;
  }
}

/**
 * Automatic background check:
 * Ensures the current season has fresh auto-generated plans and publishes new ones on cadence.
 */
async function runSeasonalAutoPublishCycle() {
  const season = getCurrentIndiaSeason();
  const cadenceCutoff = new Date(Date.now() - AUTO_PUBLISH_CADENCE_DAYS * 24 * 60 * 60 * 1000);

  const [seasonCount, recentAutoPlan] = await Promise.all([
    Trip.countDocuments({ isPublic: true, isAutoGenerated: true, season }),
    Trip.findOne({ isPublic: true, isAutoGenerated: true, season, createdAt: { $gte: cadenceCutoff } })
      .select("_id")
      .lean(),
  ]);

  // Immediately seed up to 2 seasonal plans if none exist for the current season,
  // otherwise publish 1 new seasonal plan every AUTO_PUBLISH_CADENCE_DAYS.
  if (seasonCount === 0) {
    const first = await generateAndPublishSeasonalPlan({ seasonOverride: season, sendEmail: false });
    const second = await generateAndPublishSeasonalPlan({ seasonOverride: season, sendEmail: true });
    return { seeded: true, first: Boolean(first?.created), second: Boolean(second?.created) };
  }

  if (seasonCount < TARGET_SEASONAL_PLANS_PER_SEASON && !recentAutoPlan) {
    return generateAndPublishSeasonalPlan({ seasonOverride: season, sendEmail: true });
  }

  return { skipped: true, reason: "seasonal_catalog_up_to_date", season, seasonCount };
}

function startSeasonalPlanScheduler() {
  if (seasonalTimer) return;
  console.log(`🌦️ Seasonal auto-plan publisher active (current season: ${getCurrentIndiaSeason()}).`);

  const startupTimeout = setTimeout(() => {
    runSeasonalAutoPublishCycle().catch((err) =>
      console.error("❌ Initial seasonal plan cycle failed:", err.message)
    );
  }, 20 * 1000);
  if (typeof startupTimeout.unref === "function") startupTimeout.unref();

  seasonalTimer = setInterval(() => {
    runSeasonalAutoPublishCycle().catch((err) =>
      console.error("❌ Scheduled seasonal plan cycle failed:", err.message)
    );
  }, SEASON_CHECK_INTERVAL_MS);

  if (typeof seasonalTimer.unref === "function") seasonalTimer.unref();
}

/**
 * Score and rank public / auto-generated seasonal plans for a specific user's recommendations.
 */
async function getPersonalizedRecommendations(user, limit = 6) {
  const season = getCurrentIndiaSeason();
  const seasonInfo = getSeasonInfo(season);

  const publicPlans = await Trip.find({ isPublic: true })
    .sort({ isAutoGenerated: -1, createdAt: -1 })
    .limit(30)
    .select("_id title destination days totalTripCost totalBudget budgetTier summary image isAutoGenerated season weatherNote tags likes views createdAt")
    .lean();

  const userInterests = new Set((user?.preferences?.interests || []).map((i) => String(i).toLowerCase()));
  const userTags = new Set((user?.preferences?.travelStyleTags || []).map((t) => String(t).toLowerCase()));
  const preferredBudget = user?.preferences?.preferredBudget || "medium";

  const scored = publicPlans.map((plan) => {
    let score = 0;
    if (plan.season === season) score += 40;
    if (plan.isAutoGenerated) score += 20;
    if (plan.budgetTier === preferredBudget) score += 15;

    const planTags = (plan.tags || []).map((t) => String(t).toLowerCase());
    for (const t of planTags) {
      if (userInterests.has(t) || userTags.has(t)) score += 20;
    }

    const matchReasons = [];
    if (plan.season === season) matchReasons.push(`${seasonInfo.label}`);
    if (plan.budgetTier === preferredBudget) matchReasons.push(`Matches your ${preferredBudget} budget`);
    if (planTags.some((t) => userInterests.has(t))) matchReasons.push("Matches your travel interests");
    if (matchReasons.length === 0) matchReasons.push("Popular seasonal pick");

    return {
      ...plan,
      recommendationScore: score,
      recommendationReason: matchReasons[0],
    };
  });

  scored.sort((a, b) => b.recommendationScore - a.recommendationScore || new Date(b.createdAt) - new Date(a.createdAt));

  return {
    season,
    seasonTitle: seasonInfo.label,
    seasonTagline: seasonInfo.tagline,
    recommendations: scored.slice(0, limit),
  };
}

module.exports = {
  getCurrentIndiaSeason,
  getSeasonInfo,
  generateAndPublishSeasonalPlan,
  runSeasonalAutoPublishCycle,
  startSeasonalPlanScheduler,
  getPersonalizedRecommendations,
};

