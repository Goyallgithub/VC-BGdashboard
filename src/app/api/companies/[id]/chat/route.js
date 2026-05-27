import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Company from '@/models/Company';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
const modelName = process.env.OPENAI_MODEL || 'gpt-4.1-mini';

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];

  return history
    .filter((entry) => ['user', 'assistant'].includes(entry?.role) && typeof entry.content === 'string')
    .slice(-8)
    .map((entry) => ({
      role: entry.role,
      content: entry.content.slice(0, 3000),
    }));
}

function buildDealContext(company) {
  return {
    name: company.name,
    domain: company.domain,
    status: company.status,
    sector: company.sector,
    founders: company.founders,
    metrics: company.metrics,
    aiAnalysis: company.aiAnalysis,
    aiResearch: company.aiResearch,
    pitchDeckSummary: company.pitchDeckSummary,
    latestNotes: Array.isArray(company.notes) ? company.notes.slice(-5) : [],
    recentMessages: Array.isArray(company.recentMessages)
      ? company.recentMessages.slice(-5).map((message) => ({
          source: message.source,
          content: String(message.content || '').slice(0, 1800),
        }))
      : [],
    documents: Array.isArray(company.documents)
      ? company.documents.map((document) => ({
          name: document.name,
          summary: document.summary,
          type: document.type,
        }))
      : [],
  };
}

export async function POST(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const { message, history = [] } = await req.json();

    const company = await Company.findById(id).lean();
    if (!company) {
      return NextResponse.json({ success: false, error: 'Company not found' }, { status: 404 });
    }

    const prompt = `You are an elite VC associate supporting an investment partner.
Answer only from the deal context below. If the context does not contain the answer, say what is missing and suggest the next diligence step.
Be concise, analytical, and decision-oriented. Use bullets when useful.

Deal context:
${JSON.stringify(buildDealContext(company), null, 2)}`;

    const response = await openai.chat.completions.create({
      model: modelName,
      messages: [
        { role: 'system', content: prompt },
        ...sanitizeHistory(history),
        { role: 'user', content: message }
      ],
      temperature: 0.2,
    });

    return NextResponse.json({ success: true, reply: response.choices[0].message.content });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
