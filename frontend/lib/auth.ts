import { cookies } from 'next/headers';

export type SessionUser = {
  userId: string;
  email: string;
  companyId: string;
  roleId: string;
};

// Server-only: the JWT itself is httpOnly (invisible to client JS), so route
// handlers / server components read it via next/headers, never via document.cookie.
export async function getAuthCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get('access_token')?.value;
}

export async function isAuthenticated(): Promise<boolean> {
  return !!(await getAuthCookie());
}
