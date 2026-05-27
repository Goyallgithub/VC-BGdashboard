import mongoose from 'mongoose';

const ActionSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  type: { 
    type: String, 
    enum: ['EXTRACT_FINANCIALS', 'LEGAL_REVIEW', 'THESIS_SCORING', 'SENTIMENT_ANALYSIS'] 
  },
  status: { type: String, enum: ['PENDING', 'COMPLETED', 'FAILED'] },
  
  // Knowledge Generation
  analysisLog: { type: String },
  structuredDataExtracted: { type: Object },
  
  agentModel: { type: String, default: 'gpt-4o' }
}, { timestamps: true });

export default mongoose.models.Action || mongoose.model('Action', ActionSchema);
