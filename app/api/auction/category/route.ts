import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { setActiveCategory } from '@/lib/auctionService';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const body = await req.json();
    const categoryId = Number(body.category_id);

    if (!categoryId) {
      return NextResponse.json({ success: false, message: 'Category ID required.' }, { status: 422 });
    }

    const category = await setActiveCategory(categoryId);
    return NextResponse.json({ success: true, category });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
