import { supabase } from './supabase';
import { sanitiseInput } from '../security/sanitise';

export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
}

export interface ChatUser {
  id: string;
  full_name: string;
  username: string;
}

export async function searchUsers(query: string): Promise<ChatUser[]> {
  const clean = sanitiseInput(query.trim());
  if (!clean || clean.length < 2) return [];

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, username')
    .neq('id', user.id)
    .or(`full_name.ilike.%${clean}%,username.ilike.%${clean}%`)
    .limit(10);

  if (error) throw error;
  return data ?? [];
}

export async function getConversations(): Promise<any[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const seen = new Set<string>();
  const conversations: any[] = [];

  for (const msg of data ?? []) {
    const otherId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
    if (!seen.has(otherId)) {
      seen.add(otherId);
      conversations.push({ otherId, lastMessage: msg });
    }
  }

  return conversations;
}

export async function getMessages(
  otherUserId: string
): Promise<ChatMessage[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .or(
      `and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`
    )
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function sendChatMessage(
  receiverId: string,
  content: string
): Promise<ChatMessage | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const clean = sanitiseInput(content.trim());
  if (!clean) throw new Error('Message cannot be empty');

  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      sender_id: user.id,
      receiver_id: receiverId,
      content: clean,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function shareRecipe(
  receiverId: string,
  recipe: { id: number; title: string; image: string }
): Promise<void> {
  const content = `🍽️ Check out this recipe: *${recipe.title}* [recipe:${recipe.id}]`;
  await sendChatMessage(receiverId, content);
}