import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { prisma, serialize } from './prisma';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'ambagan-premier-league-super-secret-key-2026';
const COOKIE_NAME = 'ambagan_auth_token';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  is_admin: boolean;
  is_manager: boolean;
  team_id?: number | null;
  team?: any | null;
}

export function signToken(payload: { id: number; email: string; role: string }): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { id: number; email: string; role: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { id: number; email: string; role: string };
  } catch {
    return null;
  }
}

export async function getCurrentUser(req?: NextRequest): Promise<AuthUser | null> {
  try {
    let token: string | undefined;

    if (req) {
      token = req.cookies.get(COOKIE_NAME)?.value;
    } else {
      const cookieStore = cookies();
      token = cookieStore.get(COOKIE_NAME)?.value;
    }

    if (!token) return null;

    const decoded = verifyToken(token);
    if (!decoded) return null;

    const user = await prisma.users.findUnique({
      where: { id: BigInt(decoded.id) },
      include: {
        teams: true,
      },
    });

    if (!user) return null;

    const userTeam = user.teams?.[0] || null;

    return {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
      is_admin: user.role === 'ADMIN',
      is_manager: user.role === 'MANAGER',
      team_id: userTeam ? Number(userTeam.id) : null,
      team: userTeam ? serialize(userTeam) : null,
    };
  } catch (err) {
    return null;
  }
}

export function comparePassword(plain: string, hashed: string): boolean {
  // Replace Laravel's $2y$ prefix with $2a$ if needed for bcryptjs compatibility
  const normalizedHash = hashed.replace(/^\$2y\$/, '$2a$');
  return bcrypt.compareSync(plain, normalizedHash);
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10);
}

export { COOKIE_NAME };
