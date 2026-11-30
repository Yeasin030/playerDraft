import { NextRequest, NextResponse } from 'next/server';
import { prisma, serialize } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const playerId = BigInt(params.id);
    const body = await req.json();

    const updated = await prisma.players.update({
      where: { id: playerId },
      data: {
        name: body.name,
        category_id: body.category_id ? BigInt(body.category_id) : undefined,
        role: body.role,
        image_url: body.image_url !== undefined ? body.image_url : undefined,
        batting_style: body.batting_style,
        bowling_style: body.bowling_style,
        nationality: body.nationality,
        jersey_number: body.jersey_number ? Number(body.jersey_number) : null,
        matches_played: body.matches_played ? Number(body.matches_played) : undefined,
        runs: body.runs ? Number(body.runs) : undefined,
        batting_average: body.batting_average ? Number(body.batting_average) : undefined,
        strike_rate: body.strike_rate ? Number(body.strike_rate) : undefined,
        wickets: body.wickets ? Number(body.wickets) : undefined,
        economy_rate: body.economy_rate ? Number(body.economy_rate) : undefined,
      },
      include: { categories: true },
    });

    return NextResponse.json({ success: true, player: serialize(updated) });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const playerId = BigInt(params.id);
    const player = await prisma.players.findUnique({ where: { id: playerId } });

    if (!player) throw new Error('Player not found.');
    if (player.status === 'SOLD') throw new Error('Cannot delete a player that has already been sold.');

    await prisma.players.delete({ where: { id: playerId } });

    return NextResponse.json({ success: true, message: `Player ${player.name} deleted.` });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
