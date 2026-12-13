import { supabase } from './supabase';

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const PROXY_URL = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/groq-proxy`;

export async function sendMessage(messages: Message[]): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const res = await fetch(PROXY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ messages }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data?.error ?? 'Failed to get AI response. Check your connection.');
  }

  return data.content;
}
