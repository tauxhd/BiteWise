import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Text,
  StyleSheet,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Search, X, ChevronRight } from 'lucide-react-native';
import { useFoodSearch } from '../../hooks/useFood';
import { FoodProduct } from '../../services/api/foodApi';
import { Colors } from '../../constants/colors';
import { sanitiseSearchQuery } from '../../services/security/sanitise';

interface Props {
  onSelectFood: (food: FoodProduct) => void;
}

export default function SearchBar({ onSelectFood }: Props) {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [modalVisible, setModalVisible] = useState(false);

  const { data, isLoading, isError } = useFoodSearch(submitted);

  const handleSearch = useCallback(() => {
    const clean = sanitiseSearchQuery(query);
    if (clean.length > 1) {
      setSubmitted(clean);
      setModalVisible(true);
    }
  }, [query]);

  const handleSelect = (food: FoodProduct) => {
  console.log('handleSelect called', food.name);
  setModalVisible(false);
  setQuery('');
  setSubmitted('');
  onSelectFood(food);
};

  return (
    <>
      <View style={styles.searchBar}>
        <Search size={16} color="#aaa" />
        <TextInput
          style={styles.input}
          placeholder="Search meals, foods…"
          placeholderTextColor="#aaa"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          maxLength={100}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <X size={16} color="#aaa" />
          </TouchableOpacity>
        )}
      </View>

      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Results for "{submitted}"</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <X size={22} color="#333" />
            </TouchableOpacity>
          </View>

          {isLoading && (
            <ActivityIndicator
              size="large"
              color={Colors.primary.accent}
              style={{ marginTop: 40 }}
            />
          )}

          {isError && (
            <Text style={styles.errorText}>
              Something went wrong. Check your connection and try again.
            </Text>
          )}

          {!isLoading && data?.length === 0 && (
            <Text style={styles.emptyText}>No results found for "{submitted}"</Text>
          )}

          <FlatList
            data={data}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
                <TouchableOpacity
                    style={styles.resultRow}
                    onPress={() => {
                    console.log('Row pressed', item.name);
                    handleSelect(item);
                    }}
                    activeOpacity={0.7}
                >
                    <View style={styles.resultInfo}>
                    <Text style={styles.resultName} numberOfLines={1}>
                        {item.name}
                    </Text>
                    <Text style={styles.resultSub}>
                        {item.brand ? `${item.brand} · ` : ''}{item.calories} kcal / 100g
                    </Text>
                    </View>
                    <ChevronRight size={16} color="#aaa" />
                </TouchableOpacity>
                )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    marginHorizontal: 16,
    marginBottom: 16,
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: '#333',
    padding: 0,
  },
  modal: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 56,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1a1a1a',
  },
  resultSub: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  separator: {
    height: 0.5,
    backgroundColor: '#f0f0f0',
    marginLeft: 16,
  },
  errorText: {
    textAlign: 'center',
    color: Colors.ui.danger,
    marginTop: 40,
    paddingHorizontal: 32,
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    marginTop: 40,
    fontSize: 14,
  },
});
