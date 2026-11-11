export type Account = { id: number; name: string; email: string };

export async function getMe(): Promise<Account | null> {
  const response = await fetch('/api/auth/me');
  if (!response.ok) throw new Error('Could not check account');
  const user = (await response.json()).user;
  return user ? { ...user, id: Number(user.id) } : null;
}

export async function signIn(mode: 'login' | 'register', fields: { name: string; email: string; password: string }): Promise<Account> {
  const response = await fetch(`/api/auth/${mode}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Could not sign in');
  return { ...data.user, id: Number(data.user.id) };
}

export async function signOut() { await fetch('/api/auth/logout', { method: 'POST' }); }
