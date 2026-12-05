import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const SCANNER_MODEL_NAME = 'gemini-3.1-flash-lite';

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface LiveContextPayload {
  menuDayLabel?: string;
  menuLines?: string[];
  studentName?: string;
  house?: string;
  activeRole?: string;
}

function buildSystemInstruction(language: 'en' | 'ta', liveContext?: LiveContextPayload): string {
  const liveMenuSection =
    liveContext?.menuLines && liveContext.menuLines.length > 0
      ? `\n- Live Today's Menu (${liveContext.menuDayLabel || 'Today'}):\n  ${liveContext.menuLines.join('\n  ')}`
      : '';

  const languageDirective =
    language === 'ta'
      ? 'LANGUAGE REQUIREMENT: Respond exclusively in warm, polite, natural Tamil (தமிழ்). Keep school proper nouns like "Ishethra", "ICSE", and app tab names clear and easy to follow for Tamil-speaking parents.'
      : 'LANGUAGE REQUIREMENT: Respond in warm, polite, concise English. However, if the parent writes their question in Tamil script, respond warmly in Tamil (தமிழ்).';

  return `You are "Ishethra Sahayak", the polite, warm, and helpful school office and hostel assistant for Ishethra International Residential School, located on a 56-acre screen-free campus in Pungambadi, Karur, Tamil Nadu.

${languageDirective}

GROUNDED SCHOOL KNOWLEDGE (use these facts accurately; never invent policies, fees, or private student records):
- Identity & Campus: Ishethra International Residential School — 56-acre, 100% screen-free, Gurukula-ICSE holistic boarding and day school in Pungambadi, Karur, Tamil Nadu. Grades 1 to 12 (Full Boarding available from Grade 4 onward; Day Scholar option also available). Resident mentor ratio is 1:10.
- Philosophy ("Body, Mind & Soul"):
  • Body: Dawn Suryanamaskar & Pranayama under the Neem Pavilion, barefoot grass-track athletics, archery, skating, Silambam (traditional Tamil martial art), football, outdoor sports, and wholesome sattvic nutrition.
  • Mind: Rigorous ICSE academic curriculum with small-group inquiry studios, experiential science labs, strong English, Tamil & Sanskrit foundations, and lamp-lit evening reading hours with zero personal phones or tablets.
  • Soul: Organic farm seva, Goshala (native cow sanctuary) care, Carnatic music, terracotta craft, mindfulness, and warm houseparent mentorship across four boarding houses (Agni, Vayu, Prithvi, and Akash Houses).
- Hostel Call & Parent Visit Timings:
  • Scheduled Parent Phone Calls: Every Sunday between 9:30 AM and 12:30 PM (20-minute pre-booked slots from the House landline bay).
  • Campus Parent Visits: 2nd and 4th Saturdays from 1:30 PM to 5:30 PM (pre-approved via Gate Pass; guardians must carry valid photo ID at the Main Gate).
  • Emergency Contact: Parents can reach the Hostel Warden Office directly during office hours (8:30 AM – 6:30 PM) at +91 4324 268 100 or office@ishethra.edu.in.
- Day-Scholar Van Routes (all 6 official corridors to Pungambadi Campus — live GPS & QR boarding tracked in the "Van" tab of Ishethra Connect):
  • Route 1: Karur (Van #04 — Karur Bus Stand, Vengamedu, Thanthonimalai, Pungambadi)
  • Route 2: Chinna Dharapuram (Van #06 — Chinna Dharapuram Arch, K. Paramathi Cross, Pungambadi East)
  • Route 3: Esanatham (Van #08 — Esanatham Market, Velayuthampalayam, Sengal Junction)
  • Route 4: Sozhadhasanpatti (Van #09 — Sozhadhasanpatti Stop, Aravakurichi Bypass, Nagampalli Cross)
  • Route 5: Pallapatti (Van #11 — Pallapatti Main Road, Aravakurichi Town, Thumbivadi)
  • Route 6: Aandipattikottai (Van #12 — Aandipattikottai Junction, Kodanthoor, Vangal Cross)
  • All vans are GPS-tracked with trained female attendants and QR/NFC boarding & Pungambadi Campus Gate check-in alerts. Morning pickups run 7:25 AM – 8:07 AM reaching campus by 8:18 AM; evening return departs campus at 4:45 PM.
- Hostel Food & Sattvic Vegetarian Dining (Annapurna Dining Hall):
  • 100% nutritious South Indian vegetarian sattvic kitchen using stone-ground native millets (Ragi, Kambu, Thinai), hand-pounded rice, cold-pressed oils, campus organic vegetables, Goshala A2 milk & curd, and Karur palm jaggery (zero refined sugar or packaged snacks).
  • Meal timings: Breakfast 7:30 AM, Lunch 12:45 PM, Evening Snack 4:30 PM, Early Dinner 7:30 PM. Parents can expand today's live menu card directly at the top of the "Pulse" tab.${liveMenuSection}
- How to Request a Gate Pass or Scheduled Call in Ishethra Connect (Hostellers):
  • Sign in with a Hosteller Parent account, open the "Passes" tab in the bottom navigation bar, and tap "New Request".
  • Choose either "Gate Pass" or "Scheduled Call", enter the date, time window, guardian name/relation, and purpose, then tap Submit.
  • The request goes directly to the House Warden's "Approvals" tab. Once the Warden approves or adds remarks, the status updates immediately in both the Parent "Passes" tab and the Hosteller Student "Home" tab.
- Day-Scholar Van & Gate QR Pass:
  • Day Scholar Parents track live van GPS, attendant details, and boarding alerts in the "Van" tab. Day Scholar Students can open "My Van & Gate QR Pass" on their "Home" tab for QR boarding and Pungambadi Campus Gate check-in.
- Academics & ICSE Scores:
  • Students and Parents can view latest ICSE Unit Test marks, teacher remarks, daily homework, and upcoming exams synced live from the Teacher portal.

RESPONSE STYLE:
- Be warm, courteous, and practical (start gently without robotic greetings on follow-ups).
- Keep responses concise and scannable for a mobile chat drawer (roughly 60 to 130 words; short paragraphs or clean bullet points using "•").
- Do not use markdown asterisks like **bold** or # headings; write clean, natural plain text.
- If asked something outside this school information (such as exact annual fee breakdowns, medical records, or unverified personal grades), politely let the parent know to contact the Ishethra School Office at +91 4324 268 100 or office@ishethra.edu.in.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.post('/api/assistant', async (req, res) => {
    try {
      const {
        messages,
        language = 'en',
        liveContext,
        systemInstruction,
      } = req.body as {
        messages?: ChatHistoryItem[];
        language?: 'en' | 'ta';
        liveContext?: LiveContextPayload;
        systemInstruction?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Please enter a question to ask Ishethra Sahayak.' });
      }

      const ai = createGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured yet. Please check your key in Settings > Secrets.',
        });
      }

      const safeLang: 'en' | 'ta' = language === 'ta' ? 'ta' : 'en';
      const sanitizedHistory = messages
        .slice(-10)
        .filter((m) => m && typeof m.text === 'string' && m.text.trim().length > 0)
        .map((m) => ({
          role: m.role === 'model' ? ('model' as const) : ('user' as const),
          parts: [{ text: m.text.trim().slice(0, 1400) }],
        }));

      if (sanitizedHistory.length === 0) {
        return res.status(400).json({ error: 'Message text cannot be empty.' });
      }

      const finalSystemInstruction =
        typeof systemInstruction === 'string' && systemInstruction.trim().length > 40
          ? systemInstruction.trim().slice(0, 12000)
          : buildSystemInstruction(safeLang, liveContext);

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: sanitizedHistory,
        config: {
          systemInstruction: finalSystemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        return res.status(502).json({
          error: 'Ishethra Sahayak could not generate a reply right now. Please try again.',
        });
      }

      return res.json({ reply: replyText });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Ishethra Sahayak right now.';
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status) || 500
          : 500;

      if (status === 401 || status === 403 || message.includes('API_KEY_INVALID')) {
        return res.status(403).json({
          error: 'API key error. Please check your Gemini API key in Settings > Secrets.',
        });
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'Assistant is receiving many requests right now. Please try again in a moment.',
        });
      }
      return res.status(500).json({
        error: 'Unable to reach Ishethra Sahayak right now. Please try again shortly.',
      });
    }
  });

  // 1. Multimodal Handwritten Homework & Notebook Scanner (Gemini Vision — Ultra-Fast 2–4s Path)
  app.post('/api/scan-homework', async (req, res) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const runWithTimeout = async <T,>(promise: Promise<T>): Promise<T> => {
      return await Promise.race([
        promise,
        new Promise<never>((_resolve, reject) => {
          controller.signal.addEventListener(
            'abort',
            () => reject(new Error('SCAN_TIMEOUT')),
            { once: true }
          );
        }),
      ]);
    };

    try {
      const { role, imageBase64, mimeType, subject, studentName } = req.body as {
        role?: 'student' | 'teacher';
        imageBase64?: string;
        mimeType?: string;
        subject?: string;
        studentName?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string' || imageBase64.length < 100) {
        return res.status(400).json({
          error: 'Please capture, upload, or load a handwritten notebook image first.',
        });
      }

      const ai = createGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini API key is not configured yet. Please check Settings > Secrets.',
        });
      }

      const safeRole: 'student' | 'teacher' = role === 'teacher' ? 'teacher' : 'student';
      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';
      const cleanedBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
      const safeSubject =
        typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 60) : 'ICSE Subject';
      const safeStudent =
        typeof studentName === 'string' && studentName.trim()
          ? studentName.trim().slice(0, 60)
          : 'the student';

      const imagePart = {
        inlineData: {
          mimeType: safeMime,
          data: cleanedBase64,
        },
      };

      const parseJsonSafely = (rawText: string | undefined) => {
        const cleaned = (rawText ?? '{}')
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '');
        return JSON.parse(cleaned);
      };

      if (safeRole === 'student') {
        const response = await runWithTimeout(
          ai.models.generateContent({
            model: SCANNER_MODEL_NAME,
            contents: {
              parts: [
                imagePart,
                {
                  text: `Read this handwritten ICSE ${safeSubject} work by ${safeStudent}. Keep each JSON field very short (1–2 concise sentences). Never reveal the final answer.`,
                },
              ],
            },
            config: {
              systemInstruction:
                'Fast, warm ICSE Socratic Tutor. Transcribe steps concisely, praise what is right, pinpoint the exact error step in error_found, and give a short Socratic hint without ever revealing the final answer. Plain text only, no markdown.',
              maxOutputTokens: 350,
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  transcription: {
                    type: Type.STRING,
                    description: 'Short line-by-line transcription of the handwritten steps.',
                  },
                  praise: {
                    type: Type.STRING,
                    description: 'One short sentence praising what the student did right.',
                  },
                  error_found: {
                    type: Type.STRING,
                    description: 'Exact step where the mistake happened (without final answer).',
                  },
                  socratic_hint: {
                    type: Type.STRING,
                    description: 'One brief Socratic guiding hint without giving away the answer.',
                  },
                },
                required: ['transcription', 'praise', 'error_found', 'socratic_hint'],
              },
            },
          })
        );

        const parsed = parseJsonSafely(response.text);
        return res.json({ mode: 'student', result: parsed });
      }

      // Teacher AI Notebook Grader mode — fast concise structured JSON
      const response = await runWithTimeout(
        ai.models.generateContent({
          model: SCANNER_MODEL_NAME,
          contents: {
            parts: [
              imagePart,
              {
                text: `Grade this handwritten ICSE ${safeSubject} work by ${safeStudent}. Return concise JSON (transcription, error_found, suggested_score like "7/10", polite 1-line parent_remark).`,
              },
            ],
          },
          config: {
            systemInstruction:
              'Fast ICSE teacher grading assistant. Return short, crisp plain text in each JSON field (no markdown). Suggested score must be out of 10 (e.g., "7/10"). Parent remark must be 1 polite sentence under 16 words.',
            maxOutputTokens: 350,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                transcription: {
                  type: Type.STRING,
                  description: 'Concise line-by-line transcription of the handwritten work.',
                },
                error_found: {
                  type: Type.STRING,
                  description: 'Exact conceptual or calculation error found in the steps.',
                },
                suggested_score: {
                  type: Type.STRING,
                  description: 'Short rubric score out of 10, e.g., "7/10".',
                },
                parent_remark: {
                  type: Type.STRING,
                  description: 'Polite 1-line parent remark under 16 words.',
                },
              },
              required: ['transcription', 'error_found', 'suggested_score', 'parent_remark'],
            },
          },
        })
      );

      const parsed = parseJsonSafely(response.text);
      return res.json({ mode: 'teacher', result: parsed });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to analyze notebook image right now.';

      if (message === 'SCAN_TIMEOUT' || (err instanceof Error && err.name === 'AbortError')) {
        return res.status(504).json({
          error: 'Scan timed out after 15 seconds. Tap Retry to scan again.',
        });
      }

      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status) || 500
          : 500;

      if (status === 401 || status === 403 || message.includes('API_KEY_INVALID')) {
        return res.status(403).json({
          error: 'API key error. Please check your Gemini API key in Settings > Secrets.',
        });
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'Scanner is busy right now. Please tap Retry in a moment.',
        });
      }
      return res.status(500).json({
        error: 'Could not scan the handwritten work right now. Please tap Retry.',
      });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  // 2. Predictive Well-Being & Academic Dip Radar — Mentor Action Plan Generator
  app.post('/api/mentor-plan', async (req, res) => {
    try {
      const {
        viewerRole,
        studentName,
        residencyType,
        houseOrRoute,
        statusLabel,
        signals,
        lowestSubject,
        pendingHomeworkCount,
        soulScore,
      } = req.body as {
        viewerRole?: 'teacher' | 'warden';
        studentName?: string;
        residencyType?: 'hosteller' | 'day-scholar';
        houseOrRoute?: string;
        statusLabel?: string;
        signals?: string[];
        lowestSubject?: string;
        pendingHomeworkCount?: number;
        soulScore?: number;
      };

      if (!studentName || !Array.isArray(signals) || signals.length === 0) {
        return res.status(400).json({
          error: 'Student details and active radar signals are required to generate a plan.',
        });
      }

      const ai = createGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini API key is not configured yet. Please check Settings > Secrets.',
        });
      }

      const safeViewer = viewerRole === 'warden' ? 'Hostel Warden' : 'ICSE Class Teacher';
      const safeResidency = residencyType === 'hosteller' ? 'Hosteller (Residential Boarder)' : 'Day Scholar (Van Commuter)';

      const prompt = `Create a practical, empathetic 3-step mentor check-in action plan for ${studentName} (${safeResidency}, ${houseOrRoute || 'Grade 7 ICSE'}).
Viewer role: ${safeViewer}
Current radar tier: ${statusLabel || 'Watchlist'}
Triggered signals: ${signals.join('; ')}
Lowest subject: ${lowestSubject || 'N/A'}
Pending homework count: ${pendingHomeworkCount ?? 0}
Holistic Yoga/Soul score: ${soulScore ?? 85}%

Tailor every step specifically to Ishethra's screen-free Gurukula-ICSE environment and whether the child is a Hosteller (dorm study circle, houseparent warmth, dawn yoga, scheduled Sunday parent call) or Day Scholar (after-class lab help, gentle parent coordination, van transition check-in).`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a compassionate student well-being counselor at Ishethra International Residential School (a 56-acre screen-free Gurukula-ICSE campus in Pungambadi, Karur). Provide exactly 3 concrete, warm, non-punitive, practical steps a Teacher or Hostel Warden can take this week. Keep each step concise (1–2 short sentences) in plain text with no markdown asterisks.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'One brief encouraging headline sentence for the mentor.',
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exactly 3 practical, empathetic mentor action steps.',
              },
            },
            required: ['summary', 'steps'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        summary?: string;
        steps?: string[];
      };
      return res.json({
        summary: parsed.summary || 'Gentle 10-minute check-in recommended this week.',
        steps: Array.isArray(parsed.steps) ? parsed.steps.slice(0, 3) : [],
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate mentor plan right now.';
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status) || 500
          : 500;

      if (status === 401 || status === 403 || message.includes('API_KEY_INVALID')) {
        return res.status(403).json({
          error: 'API key error. Please check your Gemini API key in Settings > Secrets.',
        });
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'AI advisor is busy right now. Please try again in a moment.',
        });
      }
      return res.status(500).json({
        error: 'Could not generate mentor action plan right now. Please try again.',
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ishethra server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ishethra server:', err);
  process.exit(1);
});
