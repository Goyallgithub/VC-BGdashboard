import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Company from '@/models/Company';
import Action from '@/models/Action';
import Message from '@/models/Message';
import { extractDealInfo, scoreDeal } from '@/lib/agent';

export async function POST(req) {
  try {
    await dbConnect();
    const body = await req.json();
    const { source, sender, subject, content, docsendImages } = body;

    // 1. Save Raw Message
    const rawMessage = new Message({
      source: source || 'manual',
      content: `Subject: ${subject}\n\n${content}`,
    });
    await rawMessage.save();

    // 2. Extract Data Action
    let extractionAction = new Action({
      messageId: rawMessage._id,
      type: 'EXTRACT_FINANCIALS',
      status: 'PENDING',
      agentModel: process.env.OPENAI_MODEL
    });
    await extractionAction.save();

    const extracted = await extractDealInfo(content, docsendImages);
    
    extractionAction.status = 'COMPLETED';
    extractionAction.structuredDataExtracted = extracted;
    extractionAction.analysisLog = `Successfully extracted data for ${extracted.companyName}. Found ${extracted.founders?.length || 0} founders.`;
    await extractionAction.save();

    // 3. Dedup Check
    if (!extracted.domain || extracted.domain === 'N/A') {
      extracted.domain = `${extracted.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
    }

    let company = await Company.findOne({ domain: extracted.domain });
    
    if (company) {
      // Append message and update summary
      company.recentMessages.push({
        source: rawMessage.source,
        content: `Subject: ${subject}\n\n${content}`
      });
      if (extracted.pitchDeckSummary && extracted.pitchDeckSummary !== 'N/A') {
        company.pitchDeckSummary = extracted.pitchDeckSummary;
      }
      await company.save();
    } else {
      // Create new
      company = new Company({
        name: extracted.companyName,
        domain: extracted.domain,
        sector: extracted.sector,
        status: 'Pipeline',
        founders: extracted.founders,
        pitchDeckSummary: extracted.pitchDeckSummary !== 'N/A' ? extracted.pitchDeckSummary : undefined,
        metrics: {
          stage: extracted.stage,
          askAmount: extracted.askAmount,
          valuation: extracted.valuation,
          arr: extracted.arr,
          burnRate: extracted.burnRate
        },
        recentMessages: [{
          source: rawMessage.source,
          content: `Subject: ${subject}\n\n${content}`
        }],
        agenticActions: [
          { type: 'EXTRACT_FINANCIALS', status: 'COMPLETED', analysisLog: extractionAction.analysisLog }
        ]
      });
      await company.save();
    }
    
    // Link message to company
    rawMessage.companyId = company._id;
    await rawMessage.save();
    extractionAction.companyId = company._id;
    await extractionAction.save();

    // 4. Thesis Scoring Action
    let scoringAction = new Action({
      companyId: company._id,
      messageId: rawMessage._id,
      type: 'THESIS_SCORING',
      status: 'PENDING'
    });
    await scoringAction.save();

    const scoring = await scoreDeal(extracted);
    
    scoringAction.status = 'COMPLETED';
    scoringAction.analysisLog = `Scored deal at ${scoring.fitScore}/10. Reason: ${scoring.thesisAlignment}`;
    await scoringAction.save();

    // Update Company
    company.aiAnalysis = {
      fitScore: scoring.fitScore,
      thesisAlignment: scoring.thesisAlignment,
      redFlags: scoring.redFlags
    };
    
    company.agenticActions.push({
       type: 'THESIS_SCORING',
       status: 'COMPLETED',
       analysisLog: scoringAction.analysisLog
    });

    await company.save();

    return NextResponse.json({ success: true, company });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
