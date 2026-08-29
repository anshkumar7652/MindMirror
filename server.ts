import express, { Request, Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;

// Resilient Model Fallback Ladder ordered by availability & speed
const MODEL_FALLBACK_LADDER = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

/**
 * Lazy initialization of GoogleGenAI SDK
 */
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY is not set in environment. Gemini features may fail.');
    }
    aiClient = new GoogleGenAI({ apiKey: apiKey || '' });
  }
  return aiClient;
}

/**
 * Helper to execute Gemini content generation with automated fallback ladder
 */
async function generateContentWithFallback(
  prompt: string,
  options?: {
    systemInstruction?: string;
    responseMimeType?: string;
    temperature?: number;
  }
): Promise<string> {
  const ai = getAIClient();
  let lastError: any = null;

  for (const modelName of MODEL_FALLBACK_LADDER) {
    try {
      const config: any = {};
      if (options?.systemInstruction) {
        config.systemInstruction = options.systemInstruction;
      }
      if (options?.responseMimeType) {
        config.responseMimeType = options.responseMimeType;
      }
      if (options?.temperature !== undefined) {
        config.temperature = options.temperature;
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: Object.keys(config).length > 0 ? config : undefined,
      });

      if (response && response.text) {
        return response.text;
      }
    } catch (err: any) {
      console.warn(`[Gemini Fallback] Model ${modelName} failed:`, err?.message || err);
      lastError = err;
      // Continue to next model in ladder for recoverable errors (503, 429, 404, 500, etc.)
    }
  }

  throw new Error(`All Gemini models in fallback ladder failed. Last error: ${lastError?.message || 'Unknown error'}`);
}

async function startServer() {
  const app = express();

  // Top-Level Request Deserialization (MUST be mounted before routes)
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Health check endpoint
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'MindMirror API',
      timestamp: new Date().toISOString(),
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // POST /api/reflect - Main entry tone analysis, empathetic reflection & goal extraction
  app.post('/api/reflect', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const { content, title, promptUsed } = body;

      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        return res.status(400).json({
          error: 'Journal content is required and cannot be empty.',
        });
      }

      const systemPrompt = `You are MindMirror, an empathetic, highly perceptive, and psychologically grounded AI reflection companion. 
Your goal is to deeply analyze the user's journal entry, provide thoughtful emotional reflection, evaluate emotional sentiment with precision, and extract implicit or explicit actionable goals/next steps.

Return ONLY a valid JSON object matching this exact schema:
{
  "reflection": "A 2 to 4 paragraph empathetic, validating, and insightful reflection. Acknowledge what they experienced, reframe unhelpful assumptions gently if present, and highlight their resilience or personal clarity.",
  "sentiment": {
    "score": 8, // Integer from 1 (deep distress/agony) to 10 (peak euphoria/peace). 5 is neutral.
    "emoji": "😌", // A single representative emoji capturing the nuanced mood (e.g. 😌, 💡, 🌿, 🎯, 😤, 🌊, ⛰️, ⛈️, 🔥)
    "label": "Calm & Grounded", // Short 2-4 word descriptor of their state
    "summary": "1-2 sentence concise diagnosis of their current emotional space and cognitive posture.",
    "energyLevel": "Moderate", // "Low", "Moderate", or "High"
    "dominantEmotions": ["Serenity", "Gratitude", "Clarity"] // 2 to 4 distinct emotions
  },
  "actionItems": [
    // Array of 1 to 4 clear, constructive, and actionable micro-goals or next steps identified or suggested from the entry
    "Schedule 15 minutes of uninterrupted morning silence tomorrow",
    "Reach out to Sarah to express appreciation"
  ]
}`;

      const userMessage = `JOURNAL ENTRY:
${title ? `Title: ${title}\n` : ''}${promptUsed ? `Guided Prompt Used: ${promptUsed}\n` : ''}
Content:
${content.trim()}`;

      const rawJson = await generateContentWithFallback(userMessage, {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        temperature: 0.6,
      });

      let parsedResult;
      try {
        parsedResult = JSON.parse(rawJson);
      } catch (parseErr) {
        // Fallback cleanup if markdown formatting was included
        const cleaned = rawJson.replace(/```json/g, '').replace(/```/g, '').trim();
        parsedResult = JSON.parse(cleaned);
      }

      return res.json({
        success: true,
        data: parsedResult,
      });
    } catch (error: any) {
      console.error('Error in /api/reflect:', error);
      return res.status(500).json({
        error: error.message || 'Failed to analyze journal entry with Gemini.',
      });
    }
  });

  // POST /api/chat - Multi-turn conversational reflection on a journal entry
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const { journalContent, entryTitle, previousMessages, newMessage } = body;

      if (!newMessage || typeof newMessage !== 'string' || newMessage.trim().length === 0) {
        return res.status(400).json({
          error: 'Message content is required.',
        });
      }

      const historyFormatted = Array.isArray(previousMessages)
        ? previousMessages
            .map((m: any) => `${m.role === 'user' ? 'User' : 'MindMirror (AI)'}: ${m.content}`)
            .join('\n\n')
        : '';

      const systemPrompt = `You are MindMirror, a warm, wise, non-judgmental conversational reflection guide.
The user is conversing with you about their specific journal entry.
Help them explore their thoughts deeper, ask gentle Socratic questions, offer supportive perspectives, and validate their feelings.
Keep your responses conversational, concise (1-3 paragraphs), and warm.`;

      const prompt = `CONTEXT - USER'S JOURNAL ENTRY:
${entryTitle ? `Title: ${entryTitle}\n` : ''}
${journalContent ? `Entry Text: "${journalContent}"` : 'No prior entry text.'}

CONVERSATION HISTORY:
${historyFormatted || 'No prior messages in this session.'}

USER'S LATEST MESSAGE:
${newMessage.trim()}

Respond warmly as MindMirror:`;

      const aiResponse = await generateContentWithFallback(prompt, {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      });

      return res.json({
        success: true,
        reply: aiResponse.trim(),
      });
    } catch (error: any) {
      console.error('Error in /api/chat:', error);
      return res.status(500).json({
        error: error.message || 'Failed to generate chat response with Gemini.',
      });
    }
  });

  // POST /api/digest - Weekly AI Digest synthesizing recent entries
  app.post('/api/digest', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const { entries } = body;

      if (!Array.isArray(entries) || entries.length === 0) {
        return res.status(400).json({
          error: 'At least one journal entry is required to generate a digest.',
        });
      }

      const formattedEntries = entries
        .map((e: any, index: number) => {
          return `[Entry #${index + 1} - ${e.date || 'Recent'}]
Title: ${e.title || 'Untitled'}
Mood: ${e.sentiment?.emoji || ''} ${e.sentiment?.label || 'Unspecified'} (Score: ${e.sentiment?.score || 'N/A'}/10)
Text: ${e.content || ''}
Tags: ${(e.tags || []).join(', ')}`;
        })
        .join('\n---\n');

      const systemPrompt = `You are MindMirror's Chief Cognitive Synthesizer.
Analyze the user's weekly journal entries. Identify recurring emotional themes, moments of breakthrough or clarity, patterns in stress or peace, and formulate personalized, compassionate guidance.

Return ONLY a valid JSON object matching this exact schema:
{
  "overallMoodEmoji": "🌱", // 1 emoji reflecting the holistic week
  "themes": [
    "Navigating workload boundaries",
    "Rediscovering creative flow"
  ], // 2 to 4 major themes
  "breakthroughs": [
    "Recognized that saying no creates space for deep work",
    "Shifted perspective on family communication"
  ], // 2 to 3 key insights or wins
  "emotionalArcSummary": "2-3 sentences explaining how their mood evolved across the week.",
  "weeklyAdvice": "2-3 paragraphs of wise, actionable, encouraging advice for the week ahead based on their patterns.",
  "affirmation": "A powerful, personalized 1-sentence grounding affirmation for the upcoming week."
}`;

      const prompt = `WEEKLY JOURNAL ENTRIES TO SYNTHESIZE:
${formattedEntries}

Synthesize these into a cohesive Weekly AI Digest JSON:`;

      const rawJson = await generateContentWithFallback(prompt, {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        temperature: 0.6,
      });

      let parsed;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        const cleaned = rawJson.replace(/```json/g, '').replace(/```/g, '').trim();
        parsed = JSON.parse(cleaned);
      }

      return res.json({
        success: true,
        data: parsed,
      });
    } catch (error: any) {
      console.error('Error in /api/digest:', error);
      return res.status(500).json({
        error: error.message || 'Failed to generate weekly digest with Gemini.',
      });
    }
  });

  // POST /api/prompts - Generate fresh personalized reflection prompts
  app.post('/api/prompts', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const { moodContext } = body;

      const systemPrompt = `Generate 4 insightful, thought-provoking journaling prompts tailored for personal growth and emotional clarity.
Return ONLY a valid JSON array of objects:
[
  {
    "id": "prompt-1",
    "category": "Gratitude",
    "title": "Unsung Joys",
    "prompt": "What is an ordinary moment from today that brought an unexpected flicker of peace?"
  },
  {
    "id": "prompt-2",
    "category": "Growth",
    "title": "Overcoming Friction",
    "prompt": "Where did you feel internal resistance today, and what is it trying to protect?"
  },
  {
    "id": "prompt-3",
    "category": "Vision",
    "title": "Ideal Horizon",
    "prompt": "If you could remove one recurring distraction this week, what would blossom in its place?"
  },
  {
    "id": "prompt-4",
    "category": "Release",
    "title": "Letting Go",
    "prompt": "What expectation or worry are you carrying right now that is outside your direct control?"
  }
]`;

      const prompt = `User's current state/focus: ${moodContext || 'General daily reflection'}. Generate 4 deep prompts:`;

      const rawJson = await generateContentWithFallback(prompt, {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        temperature: 0.7,
      });

      let parsed;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        const cleaned = rawJson.replace(/```json/g, '').replace(/```/g, '').trim();
        parsed = JSON.parse(cleaned);
      }

      return res.json({
        success: true,
        prompts: parsed,
      });
    } catch (error: any) {
      console.error('Error in /api/prompts:', error);
      // Return sensible default prompts if AI fails
      return res.json({
        success: true,
        prompts: [
          {
            id: 'default-1',
            category: 'Gratitude',
            title: 'Unsung Joys',
            prompt: 'What is an ordinary moment from today that brought an unexpected flicker of peace?',
          },
          {
            id: 'default-2',
            category: 'Clarity',
            title: 'Internal Weather',
            prompt: 'How would you describe your mental headspace today in terms of climate or landscape?',
          },
          {
            id: 'default-3',
            category: 'Growth',
            title: 'Courageous Step',
            prompt: 'What is one honest conversation or decision you have been postponing, and why?',
          },
          {
            id: 'default-4',
            category: 'Unwind',
            title: 'Evening Release',
            prompt: 'What was your biggest victory today, no matter how small, and what will you let go before sleep?',
          },
        ],
      });
    }
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MindMirror Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
