export interface ModerationInput {
  authorName?: string;
  title?: string;
  body?: string;
  contextType?: "card" | "edit" | "comment" | "section" | "board";
}

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
  source: "word_filter" | "ai_context" | "clean";
}

// Explicit profanity, slurs, severe harassment, and harmful phrases
const BLOCKED_WORD_PATTERNS: RegExp[] = [
  /\b(f+u+c+k+|f+\*+c*k+|fuk+|fuq+)\w*\b/i,
  /\b(s+h+i+t+|sh1t+|s+\*+t+)\w*\b/i,
  /\b(b+i+t+c+h+|b1tch+)\w*\b/i,
  /\b(a+s+s+h+o+l+e+|a\$\$hole+)\w*\b/i,
  /\b(c+u+n+t+|c\*nt+)\w*\b/i,
  /\b(d+i+c+k+|d1ck+)\b/i,
  /\b(p+u+s+s+y+)\b/i,
  /\b(w+h+o+r+e+|s+l+u+t+)\w*\b/i,
  /\b(n+i+g+g+[ae]r*|n+i+g+a+|n1gg+[ae]r*)\w*\b/i,
  /\b(f+a+g+g*o*t*|f4g+)\w*\b/i,
  /\b(r+e+t+a+r+d+)\w*\b/i,
  /\b(k+i+l+l+\s+y+o+u+r+s+e+l+f+|kys)\b/i,
  /\b(go\s+die|commit\s+suicide)\b/i,
  /\b(p+o+r+n+|n+u+d+e+s+|x+x+x+|hentai)\b/i,
];

function checkBlockedWords(text: string): string | null {
  const normalized = text.trim();
  if (!normalized) return null;

  for (const pattern of BLOCKED_WORD_PATTERNS) {
    if (pattern.test(normalized)) {
      return "Your post contains inappropriate language and cannot be published.";
    }
  }
  return null;
}

async function checkWithGeminiAI(input: ModerationInput): Promise<ModerationResult | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const combined = [
    input.authorName ? `Author: ${input.authorName}` : "",
    input.title ? `Title: ${input.title}` : "",
    input.body ? `Content: ${input.body}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (!combined.trim()) {
    return { allowed: true, source: "clean" };
  }

  const prompt = `You are a content moderation classifier for Muralis, a friendly collaborative board app.
Evaluate the following ${input.contextType ?? "post"} for:
1. Inappropriate, abusive, profane, or hateful words (including obfuscated/leetspeak words).
2. Inappropriate context: harassment, bullying, hate speech, sexual/explicit content, violence/threats, self-harm encouragement, doxxing/personal info exposure, or spam/scams.

Normal friendly, creative, constructive, or casual messages MUST be allowed.

Text to evaluate:
"""
${combined.slice(0, 3000)}
"""

Respond ONLY with JSON matching: {"allowed": boolean, "reason": string}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini moderation API returned ${res.status}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const parsed = JSON.parse(rawText) as { allowed?: boolean; reason?: string };
  if (typeof parsed.allowed !== "boolean") return null;

  if (!parsed.allowed) {
    return {
      allowed: false,
      reason:
        parsed.reason?.trim() ||
        "Your post was flagged for inappropriate words or context and cannot be published.",
      source: "ai_context",
    };
  }

  return { allowed: true, source: "ai_context" };
}

export async function moderateContent(input: ModerationInput): Promise<ModerationResult> {
  const combined = [input.authorName, input.title, input.body].filter(Boolean).join(" ");

  // 1. Fast deterministic word & phrase check
  const wordViolation = checkBlockedWords(combined);
  if (wordViolation) {
    return {
      allowed: false,
      reason: wordViolation,
      source: "word_filter",
    };
  }

  // 2. AI context check (when GEMINI_API_KEY is configured)
  try {
    const aiResult = await checkWithGeminiAI(input);
    if (aiResult) return aiResult;
  } catch (err) {
    // Graceful fallback: do not crash if AI service is temporarily unavailable
    console.warn("AI moderation fallback to deterministic filter:", err);
  }

  return { allowed: true, source: "clean" };
}
