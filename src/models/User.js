import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['investing_team', 'legal_team', 'founder', 'admin'],
    required: true
  },
  companyId: {
    // Only relevant if the user is a founder
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company'
  },
  permissions: [String]
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', UserSchema);
