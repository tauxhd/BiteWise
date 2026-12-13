import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Send } from 'lucide-react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Colors } from '../../constants/colors';
import { RootStackParamList } from '../../navigation';
import { useMessages, useSendMessage } from '../../hooks/useChat';
import { supabase } from '../../services/api/supabase';
import { ChatMessage } from '../../services/api/chatApi';
import { showToast } from '../../utils/toast';
import { haptic } from '../../utils/haptics';

type ChatRoomRouteProp = RouteProp<RootStackParamList, 'ChatRoom'>;

export default function ChatRoomScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const route = useRoute<ChatRoomRouteProp>();
  const { otherUserId, otherUserName } = route.params;
  const [input, setInput] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const { data: messages = [], isLoading } = useMessages(otherUserId);
  const { mutate: sendMessage, isPending } = useSendMessage(otherUserId);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setCurrentUserId(user.id);
    });
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  const handleSend = () => {
    const content = input.trim();
    if (!content || isPending) return;
    haptic.light();
    setInput('');
    sendMessage(content, {
      onError: () => {
        haptic.error();
        showToast.error('Failed to send', 'Check your connection');
      },
    });
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMe = item.sender_id === currentUserId;
    const isRecipe = item.content.includes('[recipe:');
    let displayContent = item.content;
    let recipeId: number | null = null;

    if (isRecipe) {
      const match = item.content.match(/\[recipe:(\d+)\]/);
      if (match) {
        recipeId = parseInt(match[1]);
        displayContent = item.content.replace(/\[recipe:\d+\]/, '').trim();
      }
    }

    return (
      <View style={[styles.messageWrap, isMe ? styles.messageWrapMe : styles.messageWrapOther]}>
        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
          <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextOther]}>
            {displayContent}
          </Text>
          {recipeId && (
            <TouchableOpacity
              style={styles.recipeChip}
              onPress={() => {
                haptic.light();
                navigation.navigate('RecipeDetail', { recipeId: recipeId! });
              }}
            >
              <Text style={styles.recipeChipText}>View Recipe →</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={[styles.timestamp, isMe ? styles.timestampMe : styles.timestampOther]}>
          {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => {
          haptic.light();
          navigation.goBack();
        }}>
          <ArrowLeft size={22} color="#9FE1CB" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {otherUserName.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.headerName}>{otherUserName}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary.accent} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatText}>
                  No messages yet. Say hi or share a recipe! 👋
                </Text>
              </View>
            }
          />
        )}

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Type a message…"
            placeholderTextColor="#aaa"
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1000}
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || isPending) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || isPending}
          >
            {isPending
              ? <ActivityIndicator size="small" color="#fff" />
              : <Send size={18} color="#fff" />
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  flex: { flex: 1, backgroundColor: '#f8f8f8' },
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  headerAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.primary.accent,
    justifyContent: 'center', alignItems: 'center',
  },
  headerAvatarText: { color: '#C0DD97', fontSize: 13, fontWeight: '600' },
  headerName: { fontSize: 16, fontWeight: '600', color: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  messageList: { padding: 16, gap: 8, paddingBottom: 8 },
  messageWrap: { marginBottom: 8 },
  messageWrapMe: { alignItems: 'flex-end' },
  messageWrapOther: { alignItems: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 12 },
  bubbleMe: { backgroundColor: Colors.primary.dark, borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: '#fff', borderBottomLeftRadius: 4,
    borderWidth: 0.5, borderColor: '#e5e5e5',
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextMe: { color: '#fff' },
  bubbleTextOther: { color: '#1a1a1a' },
  recipeChip: {
    marginTop: 8, backgroundColor: Colors.primary.accent,
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  recipeChipText: { fontSize: 12, color: '#fff', fontWeight: '500' },
  timestamp: { fontSize: 10, color: '#aaa', marginTop: 4 },
  timestampMe: { textAlign: 'right' },
  timestampOther: { textAlign: 'left' },
  emptyChat: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    padding: 32, marginTop: 100,
  },
  emptyChatText: { fontSize: 14, color: '#aaa', textAlign: 'center', lineHeight: 20 },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    padding: 12, backgroundColor: '#fff',
    borderTopWidth: 0.5, borderTopColor: '#e5e5e5',
  },
  input: {
    flex: 1, fontSize: 14, color: '#333',
    backgroundColor: '#f5f5f5', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 10, maxHeight: 100,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.primary.dark,
    justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#ccc' },
});