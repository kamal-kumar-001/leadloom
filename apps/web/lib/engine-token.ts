import 'server-only';
import { getToken } from 'next-auth/jwt';
import { headers } from 'next/headers';
import { auth } from '../auth';
import { mintBridgeToken } from './engine-server';

/** Engine bearer token for the current session, or null. Same rules as the profile route. */
export async function engineTokenForSession(input?: Request): Promise<string | null> {
  const req = input ?? new Request('http://localhost', { headers: await headers() });
  const session = await auth();
  const user = session?.user as { email?: string | null; idp?: string; email_verified?: boolean; authTime?: number } | undefined;
  if (!user?.email) return null;
  if (user.idp === 'credentials') {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    const secure = (req.headers.get('x-forwarded-proto') || new URL(req.url).protocol.replace(':', '')) === 'https';
    const jwt = secret ? await getToken({ req, secret, secureCookie: secure }) : null;
    return typeof jwt?.engineToken === 'string' && typeof jwt.engineExp === 'number' && jwt.engineExp > Date.now() / 1000 ? jwt.engineToken : null;
  }
  return mintBridgeToken(user);
}
