const imaps = require('imap-simple');
const { simpleParser } = require('mailparser');
const pdfParse = require('pdf-parse');
const xlsx = require('xlsx');
const mammoth = require('mammoth');
const { scrapeDocSend } = require('./docsend-scraper');
const dotenv = require('dotenv');
const path = require('path');

// Load .env.local
dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });

if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
  console.error("Missing GMAIL_USER or GMAIL_APP_PASSWORD in .env.local");
  process.exit(1);
}

const DEAL_ALIAS = process.env.GMAIL_DEAL_ALIAS || 'baygoyal10+deal@gmail.com';
const POLL_INTERVAL_MS = Number(process.env.GMAIL_POLL_INTERVAL_MS || 15000);
const IMAP_STEP_TIMEOUT_MS = Number(process.env.GMAIL_IMAP_STEP_TIMEOUT_MS || 45000);
let isPolling = false;

const config = {
  imap: {
    user: process.env.GMAIL_USER,
    password: process.env.GMAIL_APP_PASSWORD,
    host: 'imap.gmail.com',
    port: 993,
    tls: true,
    tlsOptions: { rejectUnauthorized: false },
    authTimeout: 10000,
    connTimeout: 10000,
    socketTimeout: 30000
  }
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout(promise, label) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(IMAP_STEP_TIMEOUT_MS / 1000)} seconds`));
    }, IMAP_STEP_TIMEOUT_MS);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
}

async function processUnreadEmails() {
  if (isPolling) {
    console.log(`[${new Date().toISOString()}] Previous Gmail poll still running; skipping this tick.`);
    return;
  }

  isPolling = true;
  console.log(`[${new Date().toISOString()}] Connecting to Gmail (${process.env.GMAIL_USER})...`);
  
  let connection;
  try {
    connection = await withTimeout(imaps.connect(config), 'Gmail IMAP connect');
    console.log('Connected to Gmail. Opening INBOX...');
    await withTimeout(connection.openBox('INBOX'), 'Gmail open INBOX');

    // ONLY process emails explicitly sent or forwarded to the +deal alias
    const searchCriteria = ['UNSEEN', ['TO', DEAL_ALIAS]];
    const fetchOptions = {
      bodies: ['HEADER', 'TEXT', ''],
      markSeen: false // We will mark seen manually after processing successfully
    };

    console.log(`Searching unread emails sent to ${DEAL_ALIAS}...`);
    const messages = await withTimeout(connection.search(searchCriteria, fetchOptions), 'Gmail unread search');
    console.log(`Found ${messages.length} unread emails.`);

    for (let item of messages) {
      const all = item.parts.find((part) => part.which === '');
      const id = item.attributes.uid;
      const idHeader = "Imap-Id: "+id+"\r\n";
      
      const mail = await simpleParser(idHeader + all.body);
      
      const sender = mail.from?.text || 'unknown';
      const subject = mail.subject || 'No Subject';
      let text = mail.text || mail.html || '';

      // --- Attachment Parsing ---
      if (mail.attachments && mail.attachments.length > 0) {
        console.log(`Found ${mail.attachments.length} attachments. Extracting data...`);
        for (let att of mail.attachments) {
          try {
            const lowerFilename = (att.filename || '').toLowerCase();
            
            if (att.contentType === 'application/pdf' || lowerFilename.endsWith('.pdf')) {
              const pdfData = await pdfParse(att.content);
              text += `\n\n--- ATTACHED PITCH DECK: ${att.filename} ---\n${pdfData.text}`;
              console.log(`  -> Parsed PDF: ${att.filename}`);
            } 
            else if (lowerFilename.endsWith('.xlsx') || lowerFilename.endsWith('.csv') || lowerFilename.endsWith('.xls')) {
              const workbook = xlsx.read(att.content, { type: 'buffer' });
              let excelText = '';
              workbook.SheetNames.forEach(sheetName => {
                const sheet = workbook.Sheets[sheetName];
                excelText += `\nSheet: ${sheetName}\n` + xlsx.utils.sheet_to_csv(sheet);
              });
              text += `\n\n--- ATTACHED FINANCIALS: ${att.filename} ---\n${excelText}`;
              console.log(`  -> Parsed Excel/CSV: ${att.filename}`);
            }
            else if (lowerFilename.endsWith('.docx')) {
              const docData = await mammoth.extractRawText({ buffer: att.content });
              text += `\n\n--- ATTACHED DOCUMENT: ${att.filename} ---\n${docData.value}`;
              console.log(`  -> Parsed DOCX: ${att.filename}`);
            }
          } catch (e) {
            console.error(`  -> Failed to parse attachment ${att.filename}: ${e.message}`);
          }
        }
      }
      // --------------------------

      // --- Text Cleaning for AI Parsing Quality ---
      // Compress excessive whitespace, multiple newlines, and strip messy chart formatting
      const cleanedText = text
        .replace(/(\r\n|\n|\r){3,}/gm, '\n\n') // Max 2 consecutive newlines
        .replace(/[ \t]{2,}/g, ' ')            // Remove multiple spaces/tabs
        .trim();

      // --- DocSend Parsing ---
      const docsendMatch = cleanedText.match(/https?:\/\/docsend\.com\/view\/[a-zA-Z0-9_-]+/i);
      let docsendImages = [];
      
      if (docsendMatch) {
        const docsendUrl = docsendMatch[0];
        console.log(`\n========================================`);
        console.log(`🔗 Found DocSend Link: ${docsendUrl}`);
        console.log(`🤖 Firing up Headless Browser to bypass DRM...`);
        docsendImages = await scrapeDocSend(docsendUrl, process.env.GMAIL_USER);
        console.log(`📸 Successfully captured ${docsendImages.length} slides.`);
      }

      console.log(`\n========================================`);
      console.log(`Processing email from: ${sender}`);
      console.log(`Subject: ${subject}`);
      console.log(`Sending to Universal Ingestion API...`);
      
      try {
        const response = await fetch('http://localhost:3000/api/ingest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: 'gmail',
            sender: sender,
            subject: subject,
            content: cleanedText,
            docsendImages: docsendImages.length > 0 ? docsendImages : undefined
          })
        });
        
        const data = await response.json();
        if (data.success) {
          console.log(`✅ Successfully ingested! Created/Updated Company: ${data.company?.name || 'Unknown'}`);
          // Mark as read in Gmail so we don't process it again
          await connection.addFlags(id, ['\\Seen']);
          console.log(`✅ Marked email UID ${id} as SEEN in Gmail.`);
        } else {
          console.error(`❌ Failed to ingest: ${data.error}`);
        }
      } catch (err) {
        console.error(`❌ API Error: Ensure Next.js server is running on http://localhost:3000`);
        console.error(err.message);
      }
    }
  } catch (err) {
    console.error('IMAP Error:', err);
  } finally {
    if (connection) {
      connection.end();
    }
    isPolling = false;
  }
}

// Run polling loop
async function startListener() {
  console.log("=========================================");
  console.log("   🚀 VC Deal Tracker: Gmail Listener   ");
  console.log("=========================================");
  console.log(`Watching alias: ${DEAL_ALIAS}`);
  console.log(`Polling for new emails every ${Math.round(POLL_INTERVAL_MS / 1000)} seconds...\n`);
  
  while (true) {
    await processUnreadEmails();
    await delay(POLL_INTERVAL_MS);
  }
}

startListener();
