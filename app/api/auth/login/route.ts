import { NextRequest, NextResponse } from 'next/server';
import { prisma, serialize } from '@/lib/prisma';
import { comparePassword, signToken, COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ success: false, message: 'Email and password required.' }, { status: 422 });
    }

    const user = await prisma.users.findUnique({
      where: { email },
      include: {
        teams: true,
      },
    });

    if (!user || !comparePassword(password, user.password)) {
      return NextResponse.json({ success: false, message: 'Invalid credentials.' }, { status: 401 });
    }

    const token = signToken({
      id: Number(user.id),
      email: user.email,
      role: user.role,
    });

    const userTeam = user.teams?.[0] || null;

    const res = NextResponse.json({
      success: true,
      user: {
        id: Number(user.id),
        name: user.name,
        email: user.email,
        role: user.role,
        is_admin: user.role === 'ADMIN',
        is_manager: user.role === 'MANAGER',
        team_id: userTeam ? Number(userTeam.id) : null,
        team: userTeam ? serialize(userTeam) : null,
      },
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
