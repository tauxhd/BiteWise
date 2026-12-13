import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StatusBar,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Send } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { sendMessage, Message } from '../../services/api/aiApi';
import { useTodayLogs } from '../../hooks/useFoodLog';
import { getTodayTotals } from '../../services/api/foodLogApi';
import AdBanner from '../../components/shared/AdBanner';

const SUGGESTIONS = [
  'What should I eat for dinner?',
  'How much protein do I need daily?',
  'Am I on track with my goals today?',
  'Is nasi lemak healthy?',
  'How do I lose weight safely?',
  'Best foods for muscle gain?',
];

export default function AIScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const { data: todayLogs = [] } = useTodayLogs();
  const totals = getTodayTotals(todayLogs);

  useEffect(() => {
    const remaining = Math.max(0, 2000 - totals.calories);
    let initialContent = '';

    if (todayLogs.length === 0) {
      initialContent = "Hey there! 👋 I'm BiteWise AI, your personal nutrition assistant.\n\nI can see you haven't logged any food yet today. Start by searching for foods or scanning a barcode, then I can give you personalised advice based on what you've eaten!";
    } else {
      initialContent = `Hey! 👋 I can see you've logged ${todayLogs.length} meal${todayLogs.length > 1 ? 's' : ''} today totalling **${Math.round(totals.calories)} kcal**.\n\nYou have about **${Math.round(remaining)} kcal** remaining for today. What can I help you with?`;
    }

    setMessages([{ role: 'assistant', content: initialContent }]);
  }, [todayLogs.length]);

  const handleSend = useCallback(async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMessage: Message = { role: 'user', content };
    const newMessages = [...messages, userMessage];

    setMessages(newMessages);
    setInput('');
    setLoading(true);

    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const reply = await sendMessage(newMessages.filter((m) => m.role !== 'system'));
      const assistantMessage: Message = { role: 'assistant', content: reply };
      setMessages((prev) => [...prev, assistantMessage]);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err: any) {
      const errorMessage: Message = {
        role: 'assistant',
        content: err.message ?? 'Something went wrong. Please try again.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  }, [input, messages, loading]);

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const isUser = item.role === 'user';
    return (
      <View
        key={index}
        style={[
          styles.messageWrap,
          isUser ? styles.messageWrapUser : styles.messageWrapAI,
        ]}
      >
        {!isUser && (
          <Image
            source={require('../../assets/images/logoWhite.png')}
            style={styles.aiAvatar}
            resizeMode="contain"
          />
        )}
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAI]}>
          <Text style={[styles.bubbleText, isUser ? styles.bubbleTextUser : styles.bubbleTextAI]}>
            {item.content}
          </Text>
        </View>
      </View>
    );
  };


  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image
            source={require('../../assets/images/logoWhite.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <View>
            <Text style={styles.headerTitle}>BiteWise AI</Text>
            <Text style={styles.headerSub}>
              {todayLogs.length > 0
                ? `${Math.round(totals.calories)} kcal logged today`
                : 'Health & nutrition assistant'}
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            loading ? (
              <View style={styles.typingWrap}>
                <Image
                  source={require('../../assets/images/logoWhite.png')}
                  style={styles.aiAvatar}
                  resizeMode="contain"
                />
                <View style={styles.typingBubble}>
                  <ActivityIndicator size="small" color={Colors.primary.accent} />
                  <Text style={styles.typingText}>Thinking…</Text>
                </View>
              </View>
            ) : null
          }
        />

        {messages.length <= 1 && !loading && (
          <View style={styles.suggestionsWrap}>
            <Text style={styles.suggestionsLabel}>Try asking:</Text>
            <View style={styles.suggestions}>
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.suggestionPill}
                  onPress={() => handleSend(s)}
                >
                  <Text style={styles.suggestionText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {(
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Ask anything about nutrition…"
              placeholderTextColor="#aaa"
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={1000}
              returnKeyType="send"
              onSubmitEditing={() => handleSend()}
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
              onPress={() => handleSend()}
              disabled={!input.trim() || loading}
            >
              <Send size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
      <AdBanner />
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
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerLogo: { width: 40, height: 40 },
  headerTitle: { fontSize: 15, fontWeight: '600', color: '#fff' },
  headerSub: { fontSize: 11, color: '#9FE1CB', marginTop: 1 },
  premiumBadge: {
    backgroundColor: Colors.primary.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  premiumText: { fontSize: 11, fontWeight: '600', color: '#C0DD97' },
  messageList: { padding: 16, gap: 12, paddingBottom: 8 },
  messageWrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 8 },
  messageWrapUser: { justifyContent: 'flex-end' },
  messageWrapAI: { justifyContent: 'flex-start' },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    flexShrink: 0,
    backgroundColor: Colors.primary.accent,
  },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 12 },
  bubbleAI: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
    borderWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  bubbleUser: {
    backgroundColor: Colors.primary.dark,
    borderBottomRightRadius: 4,
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextAI: { color: '#1a1a1a' },
  bubbleTextUser: { color: '#fff' },
  typingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
    borderWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  typingText: { fontSize: 13, color: '#888' },
  suggestionsWrap: { paddingHorizontal: 16, paddingBottom: 8 },
  suggestionsLabel: { fontSize: 12, color: '#888', marginBottom: 8, fontWeight: '500' },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestionPill: {
    backgroundColor: '#fff',
    borderWidth: 0.5,
    borderColor: '#e0e0e0',
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  suggestionText: { fontSize: 12, color: '#444' },
  paywall: {
    margin: 16,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  paywallTitle: { fontSize: 15, fontWeight: '600', color: Colors.primary.dark, textAlign: 'center' },
  paywallSub: { fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 18 },
  upgradeBtn: {
    marginTop: 8,
    backgroundColor: Colors.primary.dark,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 99,
  },
  upgradeBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 0.5,
    borderTopColor: '#e5e5e5',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary.dark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#ccc' },
  premiumBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    margin: 12, padding: 14,
    backgroundColor: '#C0DD97', borderRadius: 12,
  },
  premiumBannerText: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.primary.dark },
  premiumBannerCta: { fontSize: 13, fontWeight: '700', color: Colors.primary.accent },
});