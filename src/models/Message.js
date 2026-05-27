import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  source: { type: String, enum: ['gmail', 'whatsapp', 'slack', 'manual', 'email'] },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  content: { type: String, required: true },
  attachments: [{
    fileName: String,
    fileUrl: String,
    extractedData: Object
  }],
  processedByAgent: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.models.Message || mongoose.model('Message', MessageSchema);
