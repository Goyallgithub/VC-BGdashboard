const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

async function clear() {
  await mongoose.connect(process.env.MONGODB_URI);
  const Company = mongoose.models.Company || mongoose.model('Company', new mongoose.Schema({}, { strict: false }));
  const res = await Company.deleteMany({ name: { $not: /Anthropic/i } });
  console.log('Deleted ' + res.deletedCount);
  await mongoose.disconnect();
}
clear();
