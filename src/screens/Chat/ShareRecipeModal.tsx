import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { X, Search, } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { useSearchUsers } from '../../hooks/useChat';
import { shareRecipe } from '../../services/api/chatApi';
import { sanitiseSearchQuery } from '../../services/security/sanitise';
import { showToast } from '../../utils/toast';

interface Props {
  visible: boolean;
  recipe: { id: number; title: string; image: string };
  onClose: () => void;
}

export default function ShareRecipeModal({ visible, recipe, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState<string | null>(null);
  const [sent, setSent] = useState<Set<string>>(new Set());
  const { data: users = [], isLoading } = useSearchUsers(sanitiseSearchQuery(query));

  const handleShare = async (userId: string, userName: string) => {
    setSending(userId);
    try {
      await shareRecipe(userId, recipe);
      setSent((prev) => new Set([...prev, userId]));
      showToast.success('Recipe shared!', `Sent to ${userName}`);
    } catch (e) {
      showToast.error('Failed to share', 'Please try again');
    } finally {
      setSending(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Share recipe</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color="#888" />
            </TouchableOpacity>
          </View>

          <View style={styles.recipeCard}>
            <Text style={styles.recipeTitle} numberOfLines={1}>{recipe.title}</Text>
          </View>

          <View style={styles.searchRow}>
            <Search size={15} color="#888" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users to share with…"
              placeholderTextColor="#aaa"
              value={query}
              onChangeText={setQuery}
              maxLength={100}
            />
          </View>

          {isLoading && query.length > 1 && (
            <ActivityIndicator color={Colors.primary.accent} style={{ marginTop: 16 }} />
          )}

          {!isLoading && query.length > 1 && users.length === 0 && (
            <Text style={styles.emptyText}>No users found</Text>
          )}

          <FlatList
            data={users}
            keyExtractor={(u) => u.id}
            renderItem={({ item }) => (
              <View style={styles.userRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(item.full_name ?? item.username ?? 'U').slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.userName} numberOfLines={1}>
                  {item.full_name ?? item.username}
                </Text>
                <TouchableOpacity
                  style={[styles.sendBtn, sent.has(item.id) && styles.sendBtnSent]}
                  onPress={() => handleShare(item.id, item.full_name ?? item.username ?? 'User')}
                  disabled={!!sending || sent.has(item.id)}
                >
                  {sending === item.id
                    ? <ActivityIndicator size="small" color="#fff" />
                    : <Text style={styles.sendBtnText}>{sent.has(item.id) ? 'Sent ✓' : 'Send'}</Text>
                  }
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    maxHeight: '80%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 18, fontWeight: '700', color: Colors.primary.dark },
  recipeCard: {
    backgroundColor: '#eaf3de',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  recipeTitle: { fontSize: 14, fontWeight: '500', color: Colors.primary.dark },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#333', padding: 0 },
  emptyText: { fontSize: 13, color: '#aaa', textAlign: 'center', marginTop: 16 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#C0DD97', fontSize: 14, fontWeight: '600' },
  userName: { flex: 1, fontSize: 14, fontWeight: '500', color: '#1a1a1a' },
  sendBtn: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 99,
  },
  sendBtnSent: { backgroundColor: Colors.primary.accent },
  sendBtnText: { color: '#fff', fontSize: 13, fontWeight: '500' },
});