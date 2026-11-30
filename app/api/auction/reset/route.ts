import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { resetAuction } from '@/lib/auctionService';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const result = await resetAuction();
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
