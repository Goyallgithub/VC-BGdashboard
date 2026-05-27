import { NextResponse } from 'next/server';
import { ingestDeal } from '@/lib/ingestDeal';

export async function POST(req) {
  try {
    const body = await req.json();
    const company = await ingestDeal(body);

    return NextResponse.json({ success: true, company });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
