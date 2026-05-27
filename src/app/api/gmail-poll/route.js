import { createRequire } from 'module';
import { NextResponse } from 'next/server';
import { ingestDeal } from '@/lib/ingestDeal';

const require = createRequire(import.meta.url);
const imaps = require('imap-simple');
const { simpleParser } = require('mailparser');
const pdfParse = require('pdf-parse/lib/pdf-parse.js');
const xlsx = require('xlsx');
const mammoth = require('mammoth');

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorized(request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return true;

  return request.headers.get('authorization') === `Bearer ${cronSecret}`;
}

function getGmailConfig() {
  const user = process.env.GMAIL_USER;
  const password = process.env.GMAIL_APP_PASSWORD;
  const dealAlias = process.env.GMAIL_DEAL_ALIAS || user;

  if (!user || !password || !dealAlias) {
    throw new Error('Please define GMAIL_USER, GMAIL_APP_PASSWORD, and GMAIL_DEAL_ALIAS.');
  }

  return {
    dealAlias,
    config: {
      imap: {
        user,
        password,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
        tlsOptions: { rejectUnauthorized: false },
        authTimeout: 10000,
        connTimeout: 10000,
        socketTimeout: 30000,
      },
    },
  };
}

async function extractAttachmentText(attachment) {
  const filename = attachment.filename || 'attachment';
  const lowerFilename = filename.toLowerCase();

  try {
    if (attachment.contentType === 'application/pdf' || lowerFilename.endsWith('.pdf')) {
      const parser = typeof pdfParse === 'function' ? pdfParse : pdfParse.default;
      const parsed = await parser(attachment.content);
      return `\n\n--- ATTACHED PITCH DECK: ${filename} ---\n${parsed.text}`;
    }

    if (lowerFilename.endsWith('.xlsx') || lowerFilename.endsWith('.csv') || lowerFilename.endsWith('.xls')) {
      const workbook = xlsx.read(attachment.content, { type: 'buffer' });
      const sheets = workbook.SheetNames.map((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        return `\nSheet: ${sheetName}\n${xlsx.utils.sheet_to_csv(sheet)}`;
      });
      return `\n\n--- ATTACHED FINANCIALS: ${filename} ---\n${sheets.join('\n')}`;
    }

    if (lowerFilename.endsWith('.docx')) {
      const docData = await mammoth.extractRawText({ buffer: attachment.content });
      return `\n\n--- ATTACHED DOCUMENT: ${filename} ---\n${docData.value}`;
    }
  } catch (error) {
    console.error(`Failed to parse attachment ${filename}:`, error);
  }

  return '';
}

async function buildMessageContent(mail) {
  let text = mail.text || mail.html || '';

  for (const attachment of mail.attachments || []) {
    text += await extractAttachmentText(attachment);
  }

  return text
    .replace(/(\r\n|\n|\r){3,}/gm, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export async function GET(request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  let connection;

  try {
    const { config, dealAlias } = getGmailConfig();
    const maxMessages = Number(process.env.GMAIL_POLL_MAX_MESSAGES || 3);

    connection = await imaps.connect(config);
    await connection.openBox('INBOX');

    const messages = await connection.search(['UNSEEN', ['TO', dealAlias]], {
      bodies: ['HEADER', 'TEXT', ''],
      markSeen: false,
    });

    const results = [];

    for (const item of messages.slice(0, maxMessages)) {
      const rawPart = item.parts.find((part) => part.which === '');
      if (!rawPart) continue;

      const uid = item.attributes.uid;
      const mail = await simpleParser(`Imap-Id: ${uid}\r\n${rawPart.body}`);
      const subject = mail.subject || 'No Subject';
      const content = await buildMessageContent(mail);

      if (!content) {
        results.push({ uid, subject, success: false, error: 'Email had no readable content' });
        continue;
      }

      const company = await ingestDeal({
        source: 'gmail',
        subject,
        content,
        docsendImages: [],
      });

      await connection.addFlags(uid, ['\\Seen']);
      results.push({ uid, subject, success: true, company: company.name });
    }

    return NextResponse.json({
      success: true,
      watchedAlias: dealAlias,
      found: messages.length,
      processed: results.length,
      results,
    });
  } catch (error) {
    console.error('Gmail poll failed:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  } finally {
    if (connection) {
      connection.end();
    }
  }
}
