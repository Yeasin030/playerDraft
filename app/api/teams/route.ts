import { NextRequest, NextResponse } from 'next/server';
import { prisma, serialize } from '@/lib/prisma';
import { getCurrentUser, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const teamsRaw = await prisma.teams.findMany({
    include: {
      users: true,
      players_players_sold_to_team_idToteams: {
        include: {
          categories: true,
        },
      },
    },
  });

  const categoriesRaw = await prisma.categories.findMany({
    orderBy: { sort_order: 'asc' },
  });

  const teams = teamsRaw.map((t) => ({
    id: Number(t.id),
    name: t.name,
    short_code: t.short_code,
    color: t.color,
    logo: t.logo,
    total_budget: t.total_budget,
    spent_budget: t.spent_budget,
    remaining_budget: Math.max(0, t.total_budget - t.spent_budget),
    squad_count: (t.players_players_sold_to_team_idToteams || []).length,
    manager: t.users
      ? {
          id: Number(t.users.id),
          name: t.users.name,
          email: t.users.email,
        }
      : null,
    players: (t.players_players_sold_to_team_idToteams || []).map((p: any) => ({
      id: Number(p.id),
      name: p.name,
      role: p.role,
      image_url: p.image_url,
      category_id: Number(p.category_id),
      category: p.categories
        ? {
            id: Number(p.categories.id),
            name: p.categories.name,
            code: p.categories.code,
          }
        : null,
      sold_price: p.sold_price,
    })),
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

  return NextResponse.json({ teams, categories });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const body = await req.json();
    const { name, short_code, color, logo_url, total_budget, manager_name, manager_email, manager_password } = body;

    if (!name || !short_code || !manager_name || !manager_email) {
      return NextResponse.json({ success: false, message: 'Missing required team or manager fields.' }, { status: 422 });
    }

    const team = await prisma.$transaction(async (tx) => {
      const manager = await tx.users.create({
        data: {
          name: manager_name,
          email: manager_email,
          password: hashPassword(manager_password || 'password'),
          role: 'MANAGER',
        },
      });

      return await tx.teams.create({
        data: {
          name,
          short_code: short_code.toUpperCase(),
          color: color || '#3b82f6',
          logo: logo_url || null,
          total_budget: Number(total_budget) || 5000,
          spent_budget: 0,
          manager_id: manager.id,
        },
      });
    });

    return NextResponse.json({ success: true, team: serialize(team) });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
