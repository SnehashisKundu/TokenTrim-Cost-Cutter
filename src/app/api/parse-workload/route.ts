// src/app/api/parse-workload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { checkAbuseAndSpendCap } from '@/lib/rateLimit';
import {
  GEMINI_WORKLOAD_RESPONSE_SCHEMA,
  INTAKE_SYSTEM_PROMPT,
  validateAndSanitizeLLMOutput,
} from '@/lib/intakeParser';

const MAX_INPUT_CHARS = 1500;
const LLM_TIMEOUT_MS = 8000;

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown-ip';

    // 1. Rate limit & $5/day spend cap check
    const guard = checkAbuseAndSpendCap(ip);
    if (!guard.allowed) {
      return NextResponse.json(
        { fallbackToManual: true, message: guard.reason },
        { status: guard.status ?? 429 }
      );
    }

    const body = await req.json();
    const description = typeof body?.description === 'string' ? body.description.trim() : '';

    if (!description) {
      return NextResponse.json(
        { fallbackToManual: true, message: 'Please enter a workload description.' },
        { status: 400 }
      );
    }

    if (description.length > MAX_INPUT_CHARS) {
      return NextResponse.json(
        {
          fallbackToManual: true,
          message: `Description exceeds ${MAX_INPUT_CHARS} characters. Please shorten it or use the manual form.`,
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          fallbackToManual: true,
          message: 'AI intake is currently offline. Switched to manual workload editor.',
        },
        { status: 503 }
      );
    }

    // 2. Call Gemini with strict JSON Schema & AbortController timeout
    const ai = new GoogleGenAI({ apiKey });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

    try {
      const response = await ai.models.generateContent({
        model:'gemini-3.5-flash-lite',
        contents: `${INTAKE_SYSTEM_PROMPT}\n\nUser workload description:\n"""${description}"""`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_WORKLOAD_RESPONSE_SCHEMA,
          temperature: 0.1,
        },
      });

      clearTimeout(timer);

      const rawText = response.text ?? '';
      const validated = validateAndSanitizeLLMOutput(rawText);

      if (!validated.success || !validated.lines) {
        return NextResponse.json(
          {
            fallbackToManual: true,
            message:
              'Could not reliably extract structured fields from that description. Please fill or adjust the manual form below.',
          },
          { status: 200 }
        );
      }

      return NextResponse.json({
        fallbackToManual: false,
        lines: validated.lines,
      });
    } catch (err: unknown) {
      clearTimeout(timer);
      console.error('Gemini intake error:', err);
      return NextResponse.json(
        {
          fallbackToManual: true,
          message:
            'AI intake timed out or encountered an upstream error. Please enter your workload manually below.',
        },
        { status: 200 }
      );
    }
  } catch {
    return NextResponse.json(
      {
        fallbackToManual: true,
        message: 'Invalid request payload. Switched to manual form.',
      },
      { status: 400 }
    );
  }
}