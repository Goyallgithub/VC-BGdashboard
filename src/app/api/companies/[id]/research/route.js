import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import OpenAI from 'openai';
import Company from '@/models/Company';
import dbConnect from '@/lib/mongodb';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
const modelName = process.env.OPENAI_MODEL || 'gpt-4.1-mini';

export async function POST(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    const company = await Company.findById(id);
    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    // 1. Scrape DuckDuckGo for live internet data
    const query = encodeURIComponent(`${company.name} startup news competitors funding`);
    console.log(`[Diligence] Scraping DuckDuckGo for: ${query}`);
    
    // We use a fake user agent to prevent instant blocking
    const searchRes = await fetch(`https://html.duckduckgo.com/html/?q=${query}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      }
    });

    if (!searchRes.ok) {
      throw new Error(`DuckDuckGo returned ${searchRes.status}`);
    }

    const html = await searchRes.text();
    const $ = cheerio.load(html);

    const snippets = [];
    $('.result__snippet').each((i, el) => {
      if (i < 8) snippets.push($(el).text().trim());
    });

    if (snippets.length === 0) {
       console.log('[Diligence] No snippets found in search results. The page structure might have changed or we got blocked.');
       snippets.push('No fresh news found. Rely on internal documents.');
    }

    // 2. Synthesize with OpenAI
    const prompt = `
You are an elite VC analyst. I have just run a live web search for the startup "${company.name}". 
Here are the latest text snippets extracted from the search engine results:

---
${snippets.join('\n---\n')}
---

Based heavily on these live snippets (and your general knowledge if needed, but prioritize the snippets), provide a structured VC due diligence analysis in valid JSON format.
Extract the following fields:
1. "news": A 2-3 sentence summary of their latest news, PR, or funding events.
2. "competitors": A comma-separated string of 3-5 direct competitors or alternatives.
3. "marketSize": A short string estimating the TAM (e.g., "$10B+ global market").
4. "liveSentiment": A short sentence on public sentiment (e.g., "Highly positive, recently featured in TechCrunch").
5. "redFlags": Array of 1 to 3 string strings highlighting potential risks or negative news.
6. "greenFlags": Array of 1 to 3 string strings highlighting positive traction or unique edges.
7. "comparables": Array of 1 to 3 strings naming similar companies that had successful exits or huge valuations to anchor against.

Return ONLY a valid JSON object matching these exact keys. Do not include markdown \`\`\`json wrappers.
    `;

    const completion = await openai.chat.completions.create({
      model: modelName,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      response_format: { type: "json_object" }
    });

    const aiResult = JSON.parse(completion.choices[0].message.content);
    console.log('[Diligence] AI Analysis complete:', aiResult);

    // 3. Update the Database
    const updatedCompany = await Company.findByIdAndUpdate(
      id,
      {
        $set: {
          'aiResearch.news': aiResult.news || '',
          'aiResearch.competitors': aiResult.competitors || '',
          'aiResearch.lastRefreshed': new Date(),
          'aiAnalysis.marketSize': aiResult.marketSize || '',
          'aiAnalysis.liveSentiment': aiResult.liveSentiment || '',
          'aiAnalysis.redFlags': aiResult.redFlags || [],
          'aiAnalysis.greenFlags': aiResult.greenFlags || [],
          'aiAnalysis.comparables': aiResult.comparables || []
        }
      },
      { new: true, runValidators: false } // runValidators: false prevents schema strict crashes on missing nested fields
    );

    return NextResponse.json({ success: true, company: updatedCompany, snippetsExtracted: snippets.length });
  } catch (error) {
    console.error('[Diligence] Failed to run live diligence:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
