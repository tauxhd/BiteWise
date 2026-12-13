import { supabase } from '../api/supabase';

export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) return null;
  return session;
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) throw new Error('Unauthorised: no active session');
  return session;
}

export async function getUserId(): Promise<string | null> {
  const session = await getSession();
  return session?.user?.id ?? null;
}

export async function signOut() {
  await supabase.auth.signOut();
}