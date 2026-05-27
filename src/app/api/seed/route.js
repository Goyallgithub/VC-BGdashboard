import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Company from '@/models/Company';
import { mockDeals } from '@/app/data';

export async function GET() {
  try {
    await dbConnect();
    // Clear existing
    await Company.deleteMany({});
    
    // Seed new
    const inserted = await Company.insertMany(mockDeals);
    return NextResponse.json({ success: true, count: inserted.length, data: inserted });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
