const { connect } = require('mongoose');
const imaps = require('imap-simple');
const { simpleParser } = require('mailparser');
const { OpenAI } = require('openai');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const dotenv = require('dotenv');

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

// We need the Mongoose model directly since we are running outside Next.js
const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: { type: String, required: true },
  domain: { type: String, required: true },
  sector: [{ type: String }],
  status: { type: String, enum: ['Pipeline', 'Call Done', 'Working', 'Tracking', 'Passed', 'Portfolio'], default: 'Pipeline' },
  founders: [{ name: String, role: String, linkedin: String }],
  metadata: {
    sourcedFrom: { type: String, default: 'Email Ingestion' },
    sourcedBy: { type: String },
    relevantPartner: { type: String },
    relevantCompanies: [{ type: String }],
    reminders: { type: String }
  },
  aiResearch: {
    competitors: { type: String, default: '' },
    aboutSpace: { type: String, default: '' },
    news: { type: String, default: '' }
  },
  documents: [{
    name: String,
    summary: String,
    type: { type: String }, // Fix Mongoose reserved keyword bug
    extractedText: String
  }]
}, { timestamps: true, strict: false });

const Company = mongoose.models.Company || mongoose.model('Company', companySchema);

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function connectDB() {
  if (mongoose.connection.readyState >= 1) return;
  await mongoose.connect(process.env.MONGODB_URI);
}

// Function to extract text from a PDF buffer
async function parsePdf(buffer) {
  try {
    const parser = typeof pdfParse === 'function' ? pdfParse : pdfParse.default;
    const data = await parser(buffer);
    return data.text;
  } catch (err) {
    console.error("Error parsing PDF:", err);
    return "";
  }
}

// Function to extract text from a Word document buffer
async function parseWord(buffer) {
  try {
    const data = await mammoth.extractRawText({ buffer });
    return data.value;
  } catch (err) {
    console.error("Error parsing Word doc:", err);
    return "";
  }
}

async function processEmail(mail) {
  console.log(`\nProcessing email from: ${mail.from.text}`);
  console.log(`Subject: ${mail.subject}`);

  let fullExtractedText = `EMAIL BODY:\n${mail.text || mail.html}\n\n`;
  const documents = [];

  // Parse attachments
  if (mail.attachments && mail.attachments.length > 0) {
    console.log(`Found ${mail.attachments.length} attachments. Parsing...`);
    for (const att of mail.attachments) {
      let text = "";
      let type = "other";
      if (att.filename.endsWith('.pdf')) {
        console.log(`Parsing PDF: ${att.filename}`);
        text = await parsePdf(att.content);
        type = "pdf";
      } else if (att.filename.endsWith('.docx')) {
        console.log(`Parsing Word Doc: ${att.filename}`);
        text = await parseWord(att.content);
        type = "word";
      }

      if (text) {
        // Summarize the document
        const summaryCompletion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [{
            role: "system",
            content: "Summarize this Pitch Deck / Executive Summary in 2-3 sentences. Focus on what the company does, their traction, and the market."
          }, {
            role: "user",
            content: text.substring(0, 15000) // limit to avoid token explosion
          }]
        });
        
        const summary = summaryCompletion.choices[0].message.content;
        documents.push({
          name: att.filename,
          summary,
          type,
          extractedText: text.substring(0, 1000) // store a snippet
        });
        fullExtractedText += `ATTACHMENT (${att.filename}):\n${text}\n\n`;
      }
    }
  }

  console.log("Analyzing with OpenAI...");
  // Use OpenAI to extract the Deal details
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are an expert VC Analyst. Parse the following forwarded email thread (and its parsed pitch deck attachments) into a structured JSON deal profile.
        Respond ONLY with a raw JSON object matching this schema exactly (NO markdown formatting, NO \`\`\`json, NO JavaScript comments like // - it must be strictly valid JSON):
        {
          "name": "Company Name",
          "domain": "company.com",
          "sector": ["AI", "SaaS"],
          "metrics": {
            "stage": "Seed",
            "askAmount": "$1M",
            "valuation": "$10M",
            "arr": "$0",
            "burnRate": "$10k/mo"
          },
          "founders": [{"name": "John Doe", "role": "CEO", "linkedin": ""}],
          "pitchDeckSummary": "Generate a comprehensive, highly detailed 4-paragraph Investment Memo in Markdown format. Use bolding and bullet points. It MUST cover: 1) The Core Problem, 2) The Solution & Technology, 3) The Market & Opportunity, and 4) Early Traction & Business Model based on the provided text.",
          "aiResearch": {
            "competitors": "List direct and indirect competitors with a brief 1-sentence analysis of the competitive landscape.",
            "aboutSpace": "Deep analysis of the sector.",
            "news": "Generate realistic potential recent macro news related to this space."
          },
          "aiAnalysis": {
            "fitScore": 8,
            "thesisAlignment": "Explain deeply how this aligns with an AI/SaaS Venture Capital thesis.",
            "redFlags": ["List of massive red flags you deduced from the deck (burn rate, market saturation, unproven tech, etc.)"],
            "greenFlags": ["List of massive green flags (strong traction, great founders, huge TAM, etc.)"],
            "marketSize": "Estimated TAM in billions.",
            "liveSentiment": "Bullish / Bearish / Neutral - with a short reasoning."
          },
          "metadata": {
            "sourcedFrom": "Email Referral from [Sender Name]",
            "sourcedBy": "Initials of VC receiving it",
            "relevantCompanies": ["Competitor1"]
          }
        }`
      },
      {
        role: "user",
        content: `Forwarded by: ${mail.from.text}\nSubject: ${mail.subject}\n\n${fullExtractedText.substring(0, 30000)}`
      }
    ]
  });

  try {
    const rawContent = completion.choices[0].message.content.trim();
    // clean up potential markdown
    const jsonStr = rawContent.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
    const dealData = JSON.parse(jsonStr);

    console.log(`Extracted Deal: ${dealData.name}`);

    await connectDB();
    
    // Upsert to handle duplicate domains gracefully
    await Company.findOneAndUpdate(
      { domain: dealData.domain },
      { 
        $set: { 
          ...dealData,
          status: 'Pipeline'
        },
        $push: { 
          documents: { $each: documents },
          recentMessages: { 
             source: 'email', 
             content: `Subject: ${mail.subject}\n\n${(mail.text || '').substring(0, 5000)}` 
          }
        }
      },
      { upsert: true, new: true }
    );
    console.log(`✅ Successfully added/updated ${dealData.name} in the Pipeline!`);

  } catch (err) {
    console.error("Failed to parse OpenAI response or save to DB:", err);
    console.log("Raw Response:", completion.choices[0].message.content);
  }
}

async function startPoller() {
  const email = process.env.GMAIL_USER || process.env.GMAIL_EMAIL;
  const password = process.env.GMAIL_APP_PASSWORD;

  if (!email || !password) {
    console.error("❌ ERROR: GMAIL_USER and GMAIL_APP_PASSWORD are required in .env.local");
    process.exit(1);
  }

  const config = {
    imap: {
      user: email,
      password: password,
      host: 'imap.gmail.com',
      port: 993,
      tls: true,
      authTimeout: 3000,
      tlsOptions: { rejectUnauthorized: false }
    }
  };

  try {
    console.log(`Connecting to IMAP for ${email}...`);
    const connection = await imaps.connect(config);
    console.log("✅ Connected! Polling for new deals sent to the +deal alias...");

    await connection.openBox('INBOX');

    // Fetch only UNSEEN emails sent to +deal alias from the last 2 days
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 2);
    const searchCriteria = ['UNSEEN', ['SINCE', yesterday]];
    
    console.log('Fetching new UNSEEN emails from the last 2 days...');
    const fetchOptions = {
      bodies: ['HEADER', 'TEXT', ''],
      markSeen: true
    };

    const messages = await connection.search(searchCriteria, fetchOptions);
    console.log(`Found ${messages.length} recent unread messages.`);

    for (const item of messages) {
      const all = item.parts.find(part => part.which === '');
      const id = item.attributes.uid;
      const idHeader = "Imap-Id: " + id + "\r\n";
      
      const mail = await simpleParser(idHeader + all.body);
      
      // Check if it was sent to the +deal alias
      const toAddresses = mail.to?.value?.map(t => t.address) || [];
      const isDeal = toAddresses.some(addr => addr.toLowerCase().includes('+deal@'));

      if (isDeal) {
        await processEmail(mail);
      } else {
        console.log(`Skipping email (not sent to +deal alias): ${mail.subject}`);
      }
    }

    connection.end();
    console.log("Finished polling cycle. Sleeping for 10 seconds...");
  } catch (err) {
    console.error("IMAP Connection Error:", err);
  } finally {
    setTimeout(startPoller, 10000);
  }
}

console.log("Starting continuous email poller...");
startPoller();
