import mongoose from 'mongoose';

const CompanySchema = new mongoose.Schema({
  name: { type: String, required: true, index: true },
  domain: { type: String, required: true, unique: true },
  sector: [String],
  
  // Deal Pipeline & Workflow
  status: { 
    type: String, 
    enum: ['Pipeline', 'Call Done', 'Working', 'Tracking', 'Passed', 'Portfolio'],
    default: 'Pipeline'
  },
  
  // Founders embedded as references to Users or directly
  founders: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    role: String
  }],
  
  // Financials
  metrics: {
    stage: String,
    askAmount: String,
    valuation: String,
    arr: String,
    burnRate: String
  },
  
  pitchDeckSummary: { type: String },

  // Phase 8: Advanced Deal View Fields
  notes: [String],
  aiResearch: {
    competitors: { type: String, default: '' },
    aboutSpace: { type: String, default: '' },
    news: { type: String, default: '' },
    lastRefreshed: { type: Date, default: Date.now },
    nextRefreshDays: { type: Number, default: 7 }
  },
  documents: [{
    name: String,
    summary: String,
    type: { type: String }, // Fix for Mongoose reserved keyword
    extractedText: String
  }],
  metadata: {
    sourcedFrom: String,
    sourcedBy: { initials: String, name: String },
    relevantPartner: { initials: String, name: String },
    relevantCompanies: [String],
    reminders: String,
    team: [{ initials: String, role: String }]
  },

  // Agentic Analytics & Live Diligence
  aiAnalysis: {
    fitScore: Number, // 1-10
    thesisAlignment: String,
    redFlags: [String],
    greenFlags: [String],
    comparables: [String],
    marketSize: String,
    liveSentiment: String
  },
  
  // Mixed fields for MVP display
  recentMessages: [mongoose.Schema.Types.Mixed],
  agenticActions: [mongoose.Schema.Types.Mixed]
}, { timestamps: true });

export default mongoose.models.Company || mongoose.model('Company', CompanySchema);
