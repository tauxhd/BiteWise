import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Image,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, Clock, Flame, ChevronRight, X, Utensils } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Colors } from '../../constants/colors';
import { RootStackParamList } from '../../navigation';
import { useRecipeSearch, useRecipesByFilter, useRandomRecipes } from '../../hooks/useRecipes';
import { Recipe } from '../../services/api/recipeApi';
import { sanitiseSearchQuery } from '../../services/security/sanitise';
import { useRecipeStore } from '../../store/recipeStore';
import { RecipeListSkeleton } from '../../components/shared/SkeletonLoader';

const FILTERS = [
  { id: 'all', label: '✨ Discover' },
  { id: 'high-protein', label: 'High protein' },
  { id: 'low-carb', label: 'Low carb' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'vegetarian', label: 'Vegetarian' },
];

export default function RecipesScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const { pendingSearch, clearPendingSearch } = useRecipeStore();

  useEffect(() => {
    if (pendingSearch) {
      setSubmitted(pendingSearch);
      setQuery(pendingSearch);
      setActiveFilter('all');
      clearPendingSearch();
    }
  }, [pendingSearch]);

  const randomResults = useRandomRecipes();
  const searchResults = useRecipeSearch(submitted);
  const filterResults = useRecipesByFilter(activeFilter === 'all' ? '' : activeFilter);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await randomResults.refetch();
    setRefreshing(false);
  };

  const isSearching = submitted.length > 1;
  const isFiltering = activeFilter !== 'all';

  const { data, isLoading, isError } = isSearching
    ? searchResults
    : isFiltering
    ? filterResults
    : randomResults;

  const handleSearch = () => {
    const clean = sanitiseSearchQuery(query);
    if (clean.length > 1) {
      setActiveFilter('all');
      setSubmitted(clean);
    }
  };

  const handleFilter = (filterId: string) => {
    setActiveFilter(filterId);
    setQuery('');
    setSubmitted('');
  };

  const getHeaderTitle = () => {
    if (isSearching) return `Results for "${submitted}"`;
    if (isFiltering) return FILTERS.find(f => f.id === activeFilter)?.label ?? 'Recipes';
    return 'Discover';
  };

  const renderRecipe = ({ item }: { item: Recipe }) => (
    <TouchableOpacity
      style={styles.recipeCard}
      activeOpacity={0.8}
      onPress={() => navigation.navigate('RecipeDetail', { recipeId: item.id })}
    >
      {item.image ? (
        <Image source={{ uri: item.image }} style={styles.recipeImage} />
      ) : (
        <View style={[styles.recipeImage, styles.recipeImagePlaceholder]}>
          <Utensils size={28} color="#ccc" />
        </View>
      )}
      <View style={styles.recipeBody}>
        <Text style={styles.recipeTitle} numberOfLines={2}>{item.title}</Text>
        <View style={styles.recipeMeta}>
          <View style={styles.metaItem}>
            <Clock size={12} color="#888" />
            <Text style={styles.metaText}>{item.readyInMinutes} min</Text>
          </View>
          <View style={styles.metaItem}>
            <Flame size={12} color="#888" />
            <Text style={styles.metaText}>{item.calories} kcal</Text>
          </View>
          {item.diets.length > 0 && (
            <View style={styles.dietPill}>
              <Text style={styles.dietPillText}>{item.diets[0]}</Text>
            </View>
          )}
        </View>
        <View style={styles.macroRow}>
          <Text style={styles.macroText}>P: {item.protein}</Text>
          <Text style={styles.macroText}>C: {item.carbs}</Text>
          <Text style={styles.macroText}>F: {item.fat}</Text>
        </View>
      </View>
      <ChevronRight size={16} color="#ccc" style={styles.chevron} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
        <View style={styles.searchRow}>
          <Search size={15} color="#9FE1CB" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search recipes…"
            placeholderTextColor="rgba(255,255,255,0.4)"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            maxLength={100}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setSubmitted(''); }}>
              <X size={15} color="#9FE1CB" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.id}
            style={[styles.filterPill, activeFilter === f.id && styles.filterPillActive]}
            onPress={() => handleFilter(f.id)}
          >
            <Text style={[styles.filterText, activeFilter === f.id && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading && <RecipeListSkeleton />}

      {isError && (
        <View style={styles.center}>
          <Utensils size={48} color="#ccc" />
          <Text style={styles.errorTitle}>Recipes unavailable</Text>
          <Text style={styles.errorText}>
            {isFiltering || isSearching
              ? 'Daily API limit reached. Try again tomorrow or browse the Discover feed.'
              : 'Daily recipe limit reached. Come back tomorrow for fresh recipes!'}
          </Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => randomResults.refetch()}
          >
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      )}

      {!isLoading && !isError && (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderRecipe}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#5cb85c" colors={['#5cb85c']} />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No recipes found.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#fff', padding: 0 },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: '#fff',
    flexWrap: 'wrap',
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: '#f0f0f0',
    borderWidth: 0.5,
    borderColor: '#e0e0e0',
  },
  filterPillActive: {
    backgroundColor: Colors.primary.dark,
    borderColor: Colors.primary.dark,
  },
  filterText: { fontSize: 12, fontWeight: '500', color: '#555' },
  filterTextActive: { color: '#fff' },
  list: { paddingBottom: 100, backgroundColor: '#fff' },
  recipeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
    padding: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  recipeImage: { width: 80, height: 80, borderRadius: 10 },
  recipeImagePlaceholder: {
    backgroundColor: '#eaf3de',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderEmoji: { fontSize: 28 },
  recipeBody: { flex: 1, gap: 4 },
  recipeTitle: { fontSize: 14, fontWeight: '500', color: '#1a1a1a', lineHeight: 20 },
  recipeMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 11, color: '#888' },
  dietPill: {
    backgroundColor: '#eaf3de',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
  },
  dietPillText: { fontSize: 10, color: '#27500a', fontWeight: '500' },
  macroRow: { flexDirection: 'row', gap: 10 },
  macroText: { fontSize: 11, color: Colors.primary.accent, fontWeight: '500' },
  chevron: { flexShrink: 0 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#fff',
    gap: 12,
  },
  errorEmoji: { fontSize: 48, marginBottom: 8 },
  errorTitle: { fontSize: 18, fontWeight: '600', color: Colors.primary.dark },
  errorText: { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 20 },
  retryBtn: {
    backgroundColor: Colors.primary.dark,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 99,
  },
  retryText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  emptyText: { fontSize: 14, color: '#888', textAlign: 'center' },
});