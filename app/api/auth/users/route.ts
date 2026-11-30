import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const users = await prisma.users.findMany({
    include: {
      teams: true,
    },
    orderBy: { id: 'asc' },
  });

  const formatted = users.map((u) => {
    const team = u.teams?.[0] || null;
    return {
      id: Number(u.id),
      name: u.name,
      email: u.email,
      role: u.role,
      team_id: team ? Number(team.id) : null,
      team_name: team ? team.name : null,
      team_short_code: team ? team.short_code : null,
      team_color: team ? team.color : null,
    };
  });

  return NextResponse.json({ users: formatted });
}
