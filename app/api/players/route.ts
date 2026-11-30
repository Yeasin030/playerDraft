import { NextRequest, NextResponse } from 'next/server';
import { prisma, serialize } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const playersRaw = await prisma.players.findMany({
    orderBy: [{ category_id: 'asc' }, { stage_order: 'asc' }],
    include: {
      categories: true,
      teams_players_sold_to_team_idToteams: true,
    },
  });

  const categoriesRaw = await prisma.categories.findMany({
    orderBy: { sort_order: 'asc' },
  });

  const players = playersRaw.map((p) => ({
    id: Number(p.id),
    name: p.name,
    category_id: Number(p.category_id),
    category: p.categories
      ? {
          id: Number(p.categories.id),
          name: p.categories.name,
          code: p.categories.code,
        }
      : null,
    role: p.role,
    image_url: p.image_url,
    batting_style: p.batting_style,
    bowling_style: p.bowling_style,
    nationality: p.nationality,
    jersey_number: p.jersey_number,
    matches_played: p.matches_played,
    runs: p.runs,
    batting_average: Number(p.batting_average),
    strike_rate: Number(p.strike_rate),
    wickets: p.wickets,
    economy_rate: Number(p.economy_rate),
    status: p.status,
    current_bid: p.current_bid,
    sold_price: p.sold_price,
    sold_to_team_id: p.sold_to_team_id ? Number(p.sold_to_team_id) : null,
    sold_to_team: p.teams_players_sold_to_team_idToteams
      ? {
          id: Number(p.teams_players_sold_to_team_idToteams.id),
          name: p.teams_players_sold_to_team_idToteams.name,
          short_code: p.teams_players_sold_to_team_idToteams.short_code,
          color: p.teams_players_sold_to_team_idToteams.color,
          logo: p.teams_players_sold_to_team_idToteams.logo,
        }
      : null,
    stage_order: p.stage_order,
  }));

  const categories = categoriesRaw.map((c) => ({
    id: Number(c.id),
    name: c.name,
    code: c.code,
    sort_order: c.sort_order,
    base_price: c.base_price,
    opening_bid: c.opening_bid,
    description: c.description,
  }));

  return NextResponse.json({ players, categories });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      category_id,
      role,
      image_url,
      batting_style,
      bowling_style,
      nationality,
      jersey_number,
      matches_played,
      runs,
      batting_average,
      strike_rate,
      wickets,
      economy_rate,
    } = body;

    if (!name || !category_id || !role) {
      return NextResponse.json({ success: false, message: 'Name, Category, and Role are required.' }, { status: 422 });
    }

    const maxStage = await prisma.players.aggregate({
      _max: { stage_order: true },
    });
    const nextStageOrder = (maxStage._max.stage_order || 0) + 1;

    const player = await prisma.players.create({
      data: {
        name,
        category_id: BigInt(category_id),
        role,
        image_url: image_url || null,
        batting_style: batting_style || 'Right-hand bat',
        bowling_style: bowling_style || null,
        nationality: nationality || 'Bangladesh',
        jersey_number: jersey_number ? Number(jersey_number) : null,
        matches_played: matches_played ? Number(matches_played) : 0,
        runs: runs ? Number(runs) : 0,
        batting_average: batting_average ? Number(batting_average) : 0,
        strike_rate: strike_rate ? Number(strike_rate) : 0,
        wickets: wickets ? Number(wickets) : 0,
        economy_rate: economy_rate ? Number(economy_rate) : 0,
        status: 'UPCOMING',
        stage_order: nextStageOrder,
      },
      include: { categories: true },
    });

    return NextResponse.json({ success: true, player: serialize(player) });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
