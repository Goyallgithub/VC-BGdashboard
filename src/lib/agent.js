import { getOpenAIClient, getOpenAIModel } from './openai';

export async function extractDealInfo(text, docsendImages = []) {
  const openai = getOpenAIClient();
  const modelName = getOpenAIModel('gpt-4o');

  const prompt = `You are a top-tier VC analyst. You are receiving a massive text dump that includes the raw email body AND text extracted from an attached Pitch Deck or Financial document. 
  The text extracted from the PDF might be messy, have weird line breaks, or be out of order due to charts. Read it carefully to find the metrics.
  
  Output valid JSON only. If a piece of data is missing, output "N/A" for strings, or an empty array.
  
  Fields to extract:
  - companyName (string)
  - domain (string, the website URL or domain name. Guess from email or name if missing)
  - sector (array of strings, e.g. ["B2B SaaS", "AI"])
  - stage (string, e.g. "Pre-Seed", "Seed", "Series A")
  - askAmount (string, e.g. "$2M")
  - valuation (string)
  - arr (string, Annual Recurring Revenue)
  - burnRate (string)
  - founders (array of objects with "name" and "role")
  - pitchDeckSummary (string, generate a comprehensive, highly detailed 4-paragraph Investment Memo in Markdown format. Use bolding and bullet points. It MUST cover: 1) The Core Problem, 2) The Solution & Technology, 3) The Market & Opportunity, and 4) Early Traction & Business Model based on the provided text.)
  
  Raw Message & Pitch Deck Text:
  ${text}
  `;

  const messages = [
    { role: "system", content: "You extract VC deal flow data into strict JSON format." }
  ];

  if (docsendImages && docsendImages.length > 0) {
    const contentArray = [{ type: "text", text: prompt }];
    for (let b64 of docsendImages) {
      contentArray.push({
        type: "image_url",
        image_url: { url: `data:image/jpeg;base64,${b64}`, detail: "low" }
      });
    }
    messages.push({ role: "user", content: contentArray });
  } else {
    messages.push({ role: "user", content: prompt });
  }

  const response = await openai.chat.completions.create({
    model: modelName,
    response_format: { type: "json_object" },
    messages: messages,
  });

  return JSON.parse(response.choices[0].message.content);
}

export async function scoreDeal(extractedData) {
  const openai = getOpenAIClient();
  const modelName = getOpenAIModel('gpt-4o');

  const prompt = `You are a VC partner with a thesis focused on scalable SaaS and Deeptech. 
  Score this deal on a scale of 1-10 on fit. 
  Output strict JSON with:
  - fitScore (number between 1 and 10)
  - thesisAlignment (string explaining the score)
  - redFlags (array of strings of potential risks)
  
  Deal Data:
  ${JSON.stringify(extractedData)}
  `;

  const response = await openai.chat.completions.create({
    model: modelName,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: "You evaluate VC deals and output strict JSON." },
      { role: "user", content: prompt }
    ],
  });

  return JSON.parse(response.choices[0].message.content);
}
