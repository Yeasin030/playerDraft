import { NextRequest, NextResponse } from 'next/server';
import { prisma, serialize } from '@/lib/prisma';
import { getCurrentUser, hashPassword } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.is_admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized. Admin only.' }, { status: 403 });
    }

    const teamId = BigInt(params.id);
    const body = await req.json();
    const { name, short_code, color, logo_url, total_budget, manager_name, manager_email, manager_password } = body;

    const updated = await prisma.$transaction(async (tx) => {
      const team = await tx.teams.findUnique({
        where: { id: teamId },
        include: { users: true },
      });

      if (!team) throw new Error('Team not found.');

      if (team.manager_id && team.users) {
        await tx.users.update({
          where: { id: team.manager_id },
          data: {
            name: manager_name || team.users.name,
            email: manager_email || team.users.email,
            ...(manager_password ? { password: hashPassword(manager_password) } : {}),
          },
        });
      } else if (manager_email) {
        const newManager = await tx.users.create({
          data: {
            name: manager_name || 'Team Manager',
            email: manager_email,
            password: hashPassword(manager_password || 'password'),
            role: 'MANAGER',
          },
        });
        await tx.teams.update({
          where: { id: teamId },
          data: { manager_id: newManager.id },
        });
      }

      return await tx.teams.update({
        where: { id: teamId },
        data: {
          name: name || team.name,
          short_code: short_code ? short_code.toUpperCase() : team.short_code,
          color: color || team.color,
          logo: logo_url !== undefined ? logo_url : team.logo,
          total_budget: total_budget !== undefined ? Number(total_budget) : team.total_budget,
        },
      });
    });

    return NextResponse.json({ success: true, team: serialize(updated) });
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

    const teamId = BigInt(params.id);

    await prisma.$transaction(async (tx) => {
      const draftedCount = await tx.players.count({
        where: { sold_to_team_id: teamId },
      });

      if (draftedCount > 0) {
        throw new Error(`Cannot delete team because it already drafted ${draftedCount} player(s). Reset auction first.`);
      }

      const team = await tx.teams.findUnique({ where: { id: teamId } });
      if (!team) throw new Error('Team not found.');

      await tx.teams.delete({ where: { id: teamId } });

      if (team.manager_id) {
        await tx.users.delete({ where: { id: team.manager_id } }).catch(() => {});
      }
    });

    return NextResponse.json({ success: true, message: 'Team deleted successfully.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 422 });
  }
}
