import mongoose from 'mongoose';

const DocumentSchema = new mongoose.Schema({
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    index: true,
  },
  source: {
    type: String,
    enum: ['whatsapp', 'email', 'granola_transcript', 'manual'],
    required: true,
  },
  type: {
    type: String,
    enum: ['pdf', 'excel', 'docx', 'text', 'url_link'],
  },
  fileUrl: {
    type: String, // Signed URL from S3 / GCP
  },
  extractedText: {
    type: String, // Extracted by Claude/PyMuPDF for semantic search
  },
  metadata: {
    type: Object, // Sender info, WhatsApp number, message IDs
  }
}, { timestamps: true });

export default mongoose.models.Document || mongoose.model('Document', DocumentSchema);
