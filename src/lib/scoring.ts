export type ActivityClassification = "good" | "average" | "bad";

export interface ScoringRule {
  keywords: string[];
  classification: ActivityClassification;
  pointsPerHour: number;
  energyPerHour: number; // New V3 Gamification Metric
}

// 30 example activities categorized into Good, Average, and Bad, with Energy Modifiers
export const SCORING_RULES: Record<string, ScoringRule> = {
  // Good Activities
  coding: { keywords: ["code", "coding", "develop", "program", "build", "debug", "software", "app"], classification: "good", pointsPerHour: 15, energyPerHour: -10 },
  studying: { keywords: ["study", "studying", "learn", "learning", "course", "tutorial", "read", "reading", "book"], classification: "good", pointsPerHour: 12, energyPerHour: -5 },
  workout: { keywords: ["workout", "exercise", "gym", "run", "running", "yoga", "meditate", "meditation", "walk", "fitness"], classification: "good", pointsPerHour: 15, energyPerHour: 20 },
  writing: { keywords: ["write", "writing", "blog", "journal", "essay", "article"], classification: "good", pointsPerHour: 10, energyPerHour: -5 },
  planning: { keywords: ["plan", "planning", "strategy", "brainstorm", "architect"], classification: "good", pointsPerHour: 10, energyPerHour: -5 },
  design: { keywords: ["design", "ui", "ux", "figma", "photoshop", "art", "draw"], classification: "good", pointsPerHour: 12, energyPerHour: -5 },
  finance: { keywords: ["finance", "budget", "invest", "taxes", "accounting"], classification: "good", pointsPerHour: 10, energyPerHour: -5 },
  language: { keywords: ["language", "duolingo", "spanish", "french", "japanese"], classification: "good", pointsPerHour: 12, energyPerHour: -2 },
  music: { keywords: ["guitar", "piano", "music", "practice instrument", "singing"], classification: "good", pointsPerHour: 10, energyPerHour: 5 },
  creating: { keywords: ["create", "edit video", "youtube", "podcast", "startup"], classification: "good", pointsPerHour: 15, energyPerHour: -5 },

  // Average Activities
  admin: { keywords: ["admin", "organize", "files", "sort", "setup"], classification: "average", pointsPerHour: 3, energyPerHour: -2 },
  email: { keywords: ["email", "inbox", "slack", "messages", "discord", "reply"], classification: "average", pointsPerHour: 2, energyPerHour: -5 },
  meetings: { keywords: ["meet", "meeting", "call", "zoom", "sync", "standup", "interview"], classification: "average", pointsPerHour: 4, energyPerHour: -10 },
  chores: { keywords: ["chore", "clean", "laundry", "dishes", "cook", "cooking", "grocery"], classification: "average", pointsPerHour: 5, energyPerHour: 10 },
  errands: { keywords: ["errand", "drive", "commute", "travel"], classification: "average", pointsPerHour: 2, energyPerHour: 5 },
  socializing: { keywords: ["friends", "family", "hangout", "dinner", "chat", "date"], classification: "average", pointsPerHour: 5, energyPerHour: 10 },
  research: { keywords: ["research", "google", "search", "browse info"], classification: "average", pointsPerHour: 5, energyPerHour: -5 },
  maintenance: { keywords: ["maintain", "fix", "repair", "car", "house"], classification: "average", pointsPerHour: 4, energyPerHour: 10 },
  shopping: { keywords: ["shop", "shopping", "clothes", "mall"], classification: "average", pointsPerHour: 2, energyPerHour: 5 },
  pets: { keywords: ["dog", "cat", "walk dog", "feed pet"], classification: "average", pointsPerHour: 4, energyPerHour: 15 },

  // Bad Activities
  gaming: { keywords: ["game", "gaming", "play", "xbox", "ps5", "pc game", "valorant", "minecraft"], classification: "bad", pointsPerHour: -8, energyPerHour: -15 },
  tv: { keywords: ["tv", "netflix", "movie", "show", "watch", "anime", "youtube binge"], classification: "bad", pointsPerHour: -5, energyPerHour: -10 },
  social_media: { keywords: ["social media", "instagram", "tiktok", "twitter", "x", "scroll", "scrolling", "doomscroll"], classification: "bad", pointsPerHour: -10, energyPerHour: -15 },
  procrastination: { keywords: ["procrastinate", "nothing", "lazy", "stare", "waste time"], classification: "bad", pointsPerHour: -12, energyPerHour: -5 },
  party: { keywords: ["party", "drink", "bar", "club", "hangover"], classification: "bad", pointsPerHour: -5, energyPerHour: -20 },
  gambling: { keywords: ["gamble", "bet", "casino", "poker"], classification: "bad", pointsPerHour: -15, energyPerHour: -10 },
  gossip: { keywords: ["gossip", "drama", "argue"], classification: "bad", pointsPerHour: -5, energyPerHour: -15 },
  oversleep: { keywords: ["oversleep", "nap too long", "snooze"], classification: "bad", pointsPerHour: -5, energyPerHour: -10 },
  junk_food: { keywords: ["fast food", "junk food", "binge eat"], classification: "bad", pointsPerHour: -5, energyPerHour: -5 },
  mindless: { keywords: ["mindless", "bored", "distracted"], classification: "bad", pointsPerHour: -8, energyPerHour: -10 },
};

export interface ExtractedPlaybook {
  activityName: string;
  classification: ActivityClassification;
  durationMin: number;
  points: number;
  energyDelta: number;
}

export function classifyActivityText(rawText: string, aiDurationMin?: number): ExtractedPlaybook {
  const lowerText = rawText.toLowerCase();

  // Extract duration if not provided by AI
  let duration_min = aiDurationMin || 60; 
  if (!aiDurationMin) {
    const hourMatch = lowerText.match(/(\d+(?:\.\d+)?)\s*(?:hr|hour|hrs)/);
    const minMatch = lowerText.match(/(\d+)\s*(?:min|minute|mins)/);
    if (hourMatch) duration_min = Math.round(parseFloat(hourMatch[1]) * 60);
    else if (minMatch) duration_min = parseInt(minMatch[1]);
  }

  let bestMatchName = "Uncategorized Work";
  let bestMatchRule = SCORING_RULES["admin"]; // Default average fallback

  // Find the exact classification category
  for (const [key, rule] of Object.entries(SCORING_RULES)) {
    if (rule.keywords.some(kw => lowerText.includes(kw))) {
      bestMatchName = key.charAt(0).toUpperCase() + key.slice(1);
      bestMatchRule = rule;
      break;
    }
  }

  const durationHours = duration_min / 60;
  const points = Math.round(bestMatchRule.pointsPerHour * durationHours);
  const energyDelta = Math.round(bestMatchRule.energyPerHour * durationHours);

  return {
    activityName: bestMatchName.replace("_", " "),
    classification: bestMatchRule.classification,
    durationMin: duration_min,
    points: points,
    energyDelta: energyDelta
  };
}

export interface GamificationDailyMetrics {
  totalPoints: number;
  netEnergy: number; // Final daily energy (out of 100 max)
  multiplier: number; // e.g. 1.2x if highly energized
  goodHours: number;
  badHours: number;
  avgHours: number;
  goodPoints: number;
  avgPoints: number;
  badPoints: number;
  addictionPenalty: boolean;
}

export function calculateDailyMetrics(entries: any[]): GamificationDailyMetrics {
  let rawPoints = 0;
  let energyLevel = 100; // Base baseline energy start of day
  
  let goodH = 0;
  let badH = 0;
  let avgH = 0;

  let goodP = 0;
  let avgP = 0;
  let badP = 0;

  entries.forEach((e) => {
    const actName = (e.activity_name || e.raw_text || "").toLowerCase();
    
    // Find matching rule to derive energy explicitly (fallback generic based on string if needed)
    let bestRule = SCORING_RULES["admin"];
    for (const rule of Object.values(SCORING_RULES)) {
      if (rule.keywords.some(kw => actName.includes(kw))) {
        bestRule = rule;
        break;
      }
    }

    const hrs = (e.duration_min || 0) / 60;
    
    // Aggregate category hours & raw points
    if (e.category === "good") {
      goodH += hrs;
      const p = Math.round((bestRule.classification === "good" ? bestRule.pointsPerHour : 10) * hrs);
      goodP += p; rawPoints += p;
    } else if (e.category === "average") {
      avgH += hrs;
      const p = Math.round((bestRule.classification === "average" ? bestRule.pointsPerHour : 2) * hrs);
      avgP += p; rawPoints += p;
    } else if (e.category === "bad") {
      badH += hrs;
      const p = Math.round((bestRule.classification === "bad" ? bestRule.pointsPerHour : -8) * hrs);
      badP += Math.abs(p); rawPoints += p;
    }

    // Apply energy shift
    energyLevel += Math.round(bestRule.energyPerHour * hrs);
  });

  // Cap energy bounds between 0 and 150
  if (energyLevel < 0) energyLevel = 0;
  if (energyLevel > 150) energyLevel = 150;

  // Determine multiplier based on average daily energy capacity
  let multiplier = 1.0;
  if (energyLevel < 50) multiplier = 0.8; // Low energy severely reduces output points
  else if (energyLevel > 110) multiplier = 1.2; // High energy implies extra flow state points

  const rawGoodH = Math.round(goodH * 10) / 10;
  const addictionPenalty = rawGoodH >= 10;

  // Scale total points
  let totalPoints = Math.round(rawPoints * multiplier);
  if (addictionPenalty) {
    totalPoints -= 20; // flat burnout penalty
  }

  return {
    totalPoints,
    netEnergy: energyLevel,
    multiplier,
    goodHours: rawGoodH,
    badHours: Math.round(badH * 10) / 10,
    avgHours: Math.round(avgH * 10) / 10,
    goodPoints: Math.round(goodP * multiplier),
    avgPoints: Math.round(avgP * multiplier),
    badPoints: Math.round(badP * multiplier),
    addictionPenalty
  };
}
