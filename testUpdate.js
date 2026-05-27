require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');
const CompanySchema = new mongoose.Schema({ status: String }, { strict: false });
const Company = mongoose.models.Company || mongoose.model('Company', CompanySchema);

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const company = await Company.findOne();
  if (!company) { console.log('No companies found'); return; }
  console.log('Found company ID:', company._id.toString());
  
  try {
    company.status = 'Tracking';
    await company.save();
    console.log('Save successful!');
  } catch (err) {
    console.error('Save failed:', err);
  }
  process.exit(0);
}
run();
