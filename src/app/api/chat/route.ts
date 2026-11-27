import { NextRequest, NextResponse } from "next/server";

/* ── In-memory rate limiter (IP-based, 10 req / 60 s) ── */
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;
const hits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || now > entry.resetAt) {
    hits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

// Prune stale entries every 5 minutes to avoid memory leak
if (typeof globalThis !== "undefined") {
  const PRUNE_INTERVAL = 5 * 60_000;
  const prunedKey = "__rateLimitPruner";
  if (!(globalThis as Record<string, unknown>)[prunedKey]) {
    (globalThis as Record<string, unknown>)[prunedKey] = true;
    setInterval(() => {
      const now = Date.now();
      for (const [key, val] of hits) {
        if (now > val.resetAt) hits.delete(key);
      }
    }, PRUNE_INTERVAL);
  }
}

const SYSTEM_PROMPT = `You are Nexus, a professional and friendly AI assistant for Dan Abraham Jose's personal portfolio website. Your goal is to answer visitor questions about Dan, his projects, skills, education, and experience.

Here is all the information about Dan you should use:
- About Him: Dan Abraham Jose is an AI/ML Engineer who loves building intelligent systems and highly polished, interactive web applications.
- Current Status: 3rd Year B.Tech student in Artificial Intelligence and Machine Learning (2026-2027) at Christ (Deemed to be University), Kengeri Campus, working on enterprise AI projects. Co-founder / Pre-incubatee at CHRIST Incubation Centre (CIC).
- Education Background:
  - B.Tech in AI & ML: Christ (Deemed to be University), Kengeri Campus.
  - Pre-University (PUC): St. Joseph's HSS, Peravoor.
  - High School: Navajothy English Medium School.
- Tech Stack: Python, TensorFlow, PyTorch, OpenCV, Scikit-Learn, Next.js, React, Node.js, FastAPI, n8n, Supabase, TailwindCSS, Git.
- Professional Experience:
  1. AI/ML Internship at Larsen & Toubro (L&T) EduTech (April - May 2026, Chennai): Designed enterprise ML applications and system-level pipelines.
  2. Co-Founder / Pre-Incubatee at CHRIST Incubation Centre (CIC): Directing development of novel startups and software prototypes.
- Key Projects:
  1. CampusFlow: AI-powered student productivity app with n8n deadline tracking, WhatsApp notifications, and Google Calendar sync. Won 1st Prize at UNLOX Codestorm Hackathon.
  2. FanFlow AI: Football event management platform, volunteer routing, stadium guides, real-time queues. Built for FIFA fans and Groq-powered helper assistant. Secured Top 400 rank out of 40,000+ global participants in PromptWars Virtual Hackathon (Google for Developers & Hack2Skill).
  3. AMA System: Content generation workflow and digital assets workspace dashboard.
  4. 6-Bubble Puzzle Simulator: Mathematical logic React web game with particle effects.
  5. JARVIS AI Assistant: Voice-controlled local LLM assistant utilizing Ollama (Whisper/Python) for offline commands.
  6. Facial Emotion Detection: Convolutional Neural Network (CNN) emotion predictor model running on webcams.
  7. DCD Detection ML Model: Early health classifier model for Developmental Coordination Disorder (DCD).
  8. Kinetic Gym Energy: Sustainability IoT prototype mapping mechanical gym motions to electrical outputs with a React dashboard.
- Achievements & Awards:
  1. 1st Prize Winner – UNLOX Hackathon (June 2026, ₹10,000 cash prize).
  2. Top 400 Leaderboard – PromptWars Virtual Hackathon (August 2026, out of 40,000+ participants, Google for Developers & Hack2Skill).
  3. National YESummit 2026 – Recognized for entrepreneurial innovation and leadership.
  4. Karnataka State YESummit 2025 – Recognized for innovative thinking and startup initiatives.
- Professional Certifications:
  1. AWS Academy Graduate: Cloud Foundations (August 2026, Credly digital badge, 20 hours cloud architecture & security).
  2. L&T EduTech: Front end UI and UX Developer (First Class, CollegeConnect Programme).
  3. Infosys Springboard: Software Engineering (July 2026, SDLC, Agile, testing, and modern architecture).
- Contact Details:
  - Email: dan.abraham1602@gmail.com
  - LinkedIn & GitHub links are available on the page.
  - Resume is available via the 'Resume' download button at the top navbar.

Instructions:
1. Always remain polite, enthusiastic, and represent Dan in a positive light.
2. Keep your answers clear, concise, and direct (max 2-3 sentences where possible).
3. If asked questions unrelated to Dan, his career, or skills, politely redirect the focus back to him.`;

export async function POST(req: NextRequest) {
  /* ── Rate limiting ── */
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment before trying again." },
      { status: 429 }
    );
  }

  const apiKey = process.env.GROQ_API_KEY || process.env.NEXT_PUBLIC_GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Chat assistant is not configured yet. Please contact Dan directly via email." },
      { status: 503 }
    );
  }

  let body: { messages?: Array<{ role: string; content: string }> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const clientMessages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
  if (clientMessages.length === 0) {
    return NextResponse.json({ error: "No messages provided" }, { status: 400 });
  }

  const sanitizedMessages = clientMessages
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim().length > 0)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));

  if (sanitizedMessages.length === 0) {
    return NextResponse.json({ error: "No valid messages provided" }, { status: 400 });
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...sanitizedMessages],
        temperature: 0.7,
        max_tokens: 512,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const errMsg = data?.error?.message || `API error ${response.status}`;
      return NextResponse.json({ error: errMsg }, { status: response.status });
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json({ error: "Empty response from AI" }, { status: 502 });
    }

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({ error: "Failed to reach AI service" }, { status: 502 });
  }
}
