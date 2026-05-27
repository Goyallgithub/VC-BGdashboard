import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Company from '@/models/Company';

export async function POST(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const { note } = await req.json();

    if (!note) {
      return NextResponse.json({ success: false, error: 'Note content is required' }, { status: 400 });
    }

    const company = await Company.findByIdAndUpdate(
      id,
      { $push: { notes: note } },
      { new: true }
    );

    if (!company) {
      return NextResponse.json({ success: false, error: 'Company not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, notes: company.notes });
  } catch (error) {
    console.error('Error saving note:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
