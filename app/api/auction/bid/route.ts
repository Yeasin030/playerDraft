import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { placeBid } from '@/lib/auctionService';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthenticated.' }, { status: 401 });
    }

    const body = await req.json();
    const playerId = Number(body.player_id);
    const teamId = body.team_id ? Number(body.team_id) : null;

    if (!playerId) {
      return NextResponse.json({ success: false, message: 'Player ID required.' }, { status: 422 });
    }

    const result = await placeBid(user, playerId, teamId);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
