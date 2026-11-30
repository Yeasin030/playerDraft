import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { markUnsold } from '@/lib/auctionService';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const body = await req.json();
    const playerId = Number(body.player_id);

    if (!playerId) {
      return NextResponse.json({ success: false, message: 'Player ID required.' }, { status: 422 });
    }

    const player = await markUnsold(playerId);
    return NextResponse.json({ success: true, player, message: `${player.name} marked as Unsold.` });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
