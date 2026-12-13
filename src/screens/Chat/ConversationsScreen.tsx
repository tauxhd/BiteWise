import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  TextInput, ActivityIndicator, StatusBar, RefreshControl, Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, MessageCircle, Plus, X, UserPlus, Users, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Colors } from '../../constants/colors';
import { RootStackParamList } from '../../navigation';
import { useConversations, useSearchUsers } from '../../hooks/useChat';
import { supabase } from '../../services/api/supabase';
import { haptic } from '../../utils/haptics';

const AVATAR_COLORS = ['#3B82F6', '#8B5CF6', '#EC4899', '#F97316', '#14B8A6', '#6366F1', '#0EA5E9'];

function getAvatarColor(name: string): string {
  return AVATAR_COLORS[(name.charCodeAt(0) + (name.charCodeAt(1) || 0)) % AVATAR_COLORS.length];
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return date.toLocaleDateString('en-MY', { weekday: 'short' });
  return date.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
}

async function handleInvite() {
  haptic.light();
  try {
    await Share.share({
      message:
        "Hey! I've been using BiteWise to track my nutrition, discover Malaysian recipes, and plan my meals with AI. Join me! 🥗\n\nhttps://bitewise.app",
      title: 'Join me on BiteWise!',
    });
  } catch (_) {}
}

export default function ConversationsScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [currentUserId, setCurrentUserId] = React.useState('');

  React.useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setCurrentUserId(user.id);
    });
  }, []);

  const { data: conversations = [], isLoading, refetch } = useConversations();
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const { data: searchResults = [], isLoading: searching } = useSearchUsers(searchQuery);

  const openSearch = () => { haptic.light(); setShowSearch(true); };
  const closeSearch = () => { setShowSearch(false); setSearchQuery(''); };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      {/* Header */}
      <View style={styles.header}>
        {showSearch ? (
          <View style={styles.searchBar}>
            <Search size={15} color="rgba(255,255,255,0.5)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or username…"
              placeholderTextColor="rgba(255,255,255,0.35)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
              maxLength={100}
            />
            <TouchableOpacity onPress={closeSearch} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={16} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View>
              <Text style={styles.headerTitle}>Messages</Text>
              <Text style={styles.headerSub}>{conversations.length} conversation{conversations.length !== 1 ? 's' : ''}</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.iconBtn} onPress={handleInvite}>
                <UserPlus size={19} color="#9FE1CB" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.iconBtn, styles.iconBtnPrimary]} onPress={openSearch}>
                <Plus size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      {/* Search results */}
      {showSearch ? (
        <View style={styles.searchResults}>
          {searching ? (
            <View style={styles.centerBox}>
              <ActivityIndicator color={Colors.primary.accent} />
              <Text style={styles.searchingText}>Searching…</Text>
            </View>
          ) : searchQuery.length < 2 ? (
            <View style={styles.centerBox}>
              <Users size={36} color="#e0e0e0" />
              <Text style={styles.hintTitle}>Find a friend</Text>
              <Text style={styles.hintSub}>Type at least 2 characters to search</Text>
            </View>
          ) : searchResults.length === 0 ? (
            <View style={styles.centerBox}>
              <Text style={styles.hintTitle}>No users found</Text>
              <Text style={styles.hintSub}>Try a different name or username</Text>
              <TouchableOpacity style={styles.inviteBtnSmall} onPress={handleInvite}>
                <UserPlus size={14} color={Colors.primary.accent} />
                <Text style={styles.inviteBtnSmallText}>Invite this person to BiteWise</Text>
              </TouchableOpacity>
            </View>
          ) : (
            searchResults.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.userRow}
                activeOpacity={0.7}
                onPress={() => {
                  haptic.light();
                  closeSearch();
                  navigation.navigate('ChatRoom', {
                    otherUserId: user.id,
                    otherUserName: user.full_name ?? user.username ?? 'User',
                  });
                }}
              >
                <View style={[styles.avatar, { backgroundColor: getAvatarColor(user.full_name ?? 'U') }]}>
                  <Text style={styles.avatarText}>
                    {(user.full_name ?? user.username ?? 'U').slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{user.full_name ?? 'User'}</Text>
                  {user.username && <Text style={styles.userHandle}>@{user.username}</Text>}
                </View>
                <View style={styles.messagePill}>
                  <MessageCircle size={13} color={Colors.primary.accent} />
                  <Text style={styles.messagePillText}>Message</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      ) : (
        /* Conversations list */
        <>
          {isLoading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={Colors.primary.accent} />
            </View>
          ) : conversations.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <MessageCircle size={36} color={Colors.primary.accent} />
              </View>
              <Text style={styles.emptyTitle}>No conversations yet</Text>
              <Text style={styles.emptySub}>Search for friends to start chatting and sharing recipes</Text>

              <TouchableOpacity style={styles.newChatBtn} onPress={openSearch}>
                <Plus size={16} color="#fff" />
                <Text style={styles.newChatBtnText}>Start a conversation</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.inviteCard} onPress={handleInvite}>
                <View style={styles.inviteCardIcon}>
                  <UserPlus size={18} color={Colors.primary.accent} />
                </View>
                <View style={styles.inviteCardText}>
                  <Text style={styles.inviteCardTitle}>Invite friends to BiteWise</Text>
                  <Text style={styles.inviteCardSub}>Share via WhatsApp, SMS, or any app</Text>
                </View>
                <ChevronRight size={16} color="#ccc" />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Invite banner */}
              <TouchableOpacity style={styles.inviteBanner} onPress={handleInvite} activeOpacity={0.85}>
                <UserPlus size={15} color={Colors.primary.accent} />
                <Text style={styles.inviteBannerText}>Invite friends to BiteWise</Text>
                <ChevronRight size={14} color={Colors.primary.accent} />
              </TouchableOpacity>

              <FlatList
                data={conversations}
                keyExtractor={(item) => item.otherId}
                renderItem={({ item }) => (
                  <ConversationRow
                    item={item}
                    currentUserId={currentUserId}
                    onPress={() => navigation.navigate('ChatRoom', {
                      otherUserId: item.otherId,
                      otherUserName: 'User',
                    })}
                  />
                )}
                contentContainerStyle={styles.list}
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#5cb85c" colors={['#5cb85c']} />
                }
              />
            </>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

function ConversationRow({ item, currentUserId, onPress }: any) {
  const [otherUser, setOtherUser] = React.useState<any>(null);

  React.useEffect(() => {
    supabase
      .from('profiles')
      .select('full_name, username')
      .eq('id', item.otherId)
      .single()
      .then(({ data }) => setOtherUser(data));
  }, [item.otherId]);

  const name = otherUser?.full_name ?? otherUser?.username ?? 'User';
  const initials = name.slice(0, 2).toUpperCase();
  const isMe = item.lastMessage.sender_id === currentUserId;
  const preview = `${isMe ? 'You: ' : ''}${item.lastMessage.content}`;
  const time = item.lastMessage.created_at ? formatTime(item.lastMessage.created_at) : '';
  const avatarColor = getAvatarColor(name);

  return (
    <TouchableOpacity style={styles.convRow} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>
      <View style={styles.convBody}>
        <View style={styles.convTop}>
          <Text style={styles.convName} numberOfLines={1}>{name}</Text>
          <Text style={styles.convTime}>{time}</Text>
        </View>
        <Text style={styles.convPreview} numberOfLines={1}>{preview}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },

  /* Header */
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: 12, color: '#9FE1CB', marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  iconBtnPrimary: { backgroundColor: Colors.primary.accent },

  /* Search bar */
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#fff', padding: 0 },

  /* Search results */
  searchResults: { flex: 1, backgroundColor: '#F5F5F5' },
  centerBox: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    padding: 32, gap: 10, backgroundColor: '#F5F5F5',
  },
  searchingText: { fontSize: 13, color: '#aaa' },
  hintTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  hintSub: { fontSize: 13, color: '#aaa', textAlign: 'center' },
  inviteBtnSmall: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginTop: 12, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 99, borderWidth: 1, borderColor: Colors.primary.accent,
  },
  inviteBtnSmallText: { fontSize: 13, color: Colors.primary.accent, fontWeight: '600' },

  /* User search rows */
  userRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  userHandle: { fontSize: 12, color: '#aaa', marginTop: 2 },
  messagePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 99, borderWidth: 1, borderColor: Colors.primary.accent,
  },
  messagePillText: { fontSize: 12, color: Colors.primary.accent, fontWeight: '600' },

  /* Avatar */
  avatar: {
    width: 46, height: 46, borderRadius: 23,
    justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  /* Empty state */
  emptyState: {
    flex: 1, backgroundColor: '#F5F5F5',
    justifyContent: 'center', alignItems: 'center',
    padding: 32, gap: 12,
  },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 24,
    backgroundColor: Colors.primary.light,
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.primary.dark },
  emptySub: { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 21, maxWidth: 260 },
  newChatBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginTop: 8, backgroundColor: Colors.primary.dark,
    paddingVertical: 14, paddingHorizontal: 28, borderRadius: 99,
  },
  newChatBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  inviteCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    width: '100%', marginTop: 8,
    backgroundColor: '#fff', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#eee',
  },
  inviteCardIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.primary.light,
    justifyContent: 'center', alignItems: 'center',
  },
  inviteCardText: { flex: 1 },
  inviteCardTitle: { fontSize: 14, fontWeight: '700', color: Colors.primary.dark },
  inviteCardSub: { fontSize: 12, color: '#aaa', marginTop: 2 },

  /* Invite banner (when conversations exist) */
  inviteBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: Colors.primary.light,
    borderBottomWidth: 1, borderBottomColor: '#c0dd97',
  },
  inviteBannerText: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.primary.accent },

  /* Conversation list */
  list: { backgroundColor: '#fff' },
  convRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 13,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5, borderBottomColor: '#f5f5f5',
  },
  convBody: { flex: 1, gap: 4 },
  convTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  convName: { fontSize: 15, fontWeight: '700', color: '#1a1a1a', flex: 1 },
  convTime: { fontSize: 11, color: '#bbb', fontWeight: '500', marginLeft: 8 },
  convPreview: { fontSize: 13, color: '#999', lineHeight: 18 },
});
