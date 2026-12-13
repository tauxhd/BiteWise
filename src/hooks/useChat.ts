import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getMessages,
  getConversations,
  sendChatMessage,
  searchUsers,
} from '../services/api/chatApi';

export function useMessages(otherUserId: string) {
  return useQuery({
    queryKey: ['messages', otherUserId],
    queryFn: () => getMessages(otherUserId),
    enabled: !!otherUserId,
    refetchInterval: 3000,
  });
}

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
    refetchInterval: 5000,
  });
}

export function useSendMessage(otherUserId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => sendChatMessage(otherUserId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', otherUserId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useSearchUsers(query: string) {
  return useQuery({
    queryKey: ['users', 'search', query],
    queryFn: () => searchUsers(query),
    enabled: query.trim().length > 1,
    staleTime: 1000 * 30,
  });
}