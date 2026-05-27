import dbConnect from '@/lib/mongodb';
import Company from '@/models/Company';
import DashboardTabs from '@/components/DashboardTabs';

// Force dynamic rendering since we are hitting a database
export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  await dbConnect();
  // Fetch deals from MongoDB directly, explicitly excluding huge parsed text blobs for performance
  const dealsRaw = await Company.find({}).select('-documents.extractedText').sort({ createdAt: -1 }).lean();
  
  // Deep serialize the Mongoose objects to plain JSON to avoid Next.js Server-to-Client hydration errors
  // This solves the 'Only plain objects can be passed...' issues in the console
  const deals = JSON.parse(JSON.stringify(dealsRaw));

  return <DashboardTabs deals={deals} />;
}
