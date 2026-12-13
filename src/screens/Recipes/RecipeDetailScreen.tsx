import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Clock, Users, Flame, Share2 } from 'lucide-react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Colors } from '../../constants/colors';
import { RootStackParamList } from '../../navigation';
import { useRecipeById } from '../../hooks/useRecipes';
import ShareRecipeModal from '../Chat/ShareRecipeModal';

type RecipeDetailRouteProp = RouteProp<RootStackParamList, 'RecipeDetail'>;

export default function RecipeDetailScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const route = useRoute<RecipeDetailRouteProp>();
  const { recipeId } = route.params;
  const { data: recipe, isLoading, isError, refetch } = useRecipeById(recipeId);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };
  const [showShareModal, setShowShareModal] = useState(false);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary.accent} />
      </View>
    );
  }

  if (isError || !recipe) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color="#9FE1CB" />
        </TouchableOpacity>
        <View style={styles.center}>
          <Text style={styles.errorText}>Failed to load recipe.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color="#9FE1CB" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{recipe.title}</Text>
        <TouchableOpacity onPress={() => setShowShareModal(true)}>
          <Share2 size={22} color="#9FE1CB" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#5cb85c" colors={['#5cb85c']} />
        }
      >
        {/* Image */}
        {recipe.image ? (
          <Image source={{ uri: recipe.image }} style={styles.heroImage} />
        ) : (
          <View style={styles.heroPlaceholder}>
            <Text style={{ fontSize: 48 }}>🍽️</Text>
          </View>
        )}

        {/* Stat row */}
        <View style={styles.statRow}>
          <View style={styles.statItem}>
            <Clock size={18} color={Colors.primary.accent} />
            <Text style={styles.statVal}>{recipe.readyInMinutes}</Text>
            <Text style={styles.statLabel}>minutes</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Users size={18} color={Colors.primary.accent} />
            <Text style={styles.statVal}>{recipe.servings}</Text>
            <Text style={styles.statLabel}>servings</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Flame size={18} color={Colors.primary.accent} />
            <Text style={styles.statVal}>{recipe.calories}</Text>
            <Text style={styles.statLabel}>kcal</Text>
          </View>
        </View>

        {/* Macros */}
        <View style={styles.macroRow}>
          <View style={styles.macroItem}>
            <Text style={styles.macroVal}>{recipe.protein}</Text>
            <Text style={styles.macroLabel}>Protein</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroVal}>{recipe.carbs}</Text>
            <Text style={styles.macroLabel}>Carbs</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroVal}>{recipe.fat}</Text>
            <Text style={styles.macroLabel}>Fat</Text>
          </View>
        </View>

        {/* Diets */}
        {recipe.diets.length > 0 && (
          <View style={styles.dietRow}>
            {recipe.diets.map((d) => (
              <View key={d} style={styles.dietPill}>
                <Text style={styles.dietText}>{d}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Ingredients */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          {recipe.ingredients.map((ing) => (
            <View key={ing.id} style={styles.ingredientRow}>
              {ing.image ? (
                <Image source={{ uri: ing.image }} style={styles.ingredientImage} />
              ) : (
                <View style={[styles.ingredientImage, styles.ingredientImagePlaceholder]}>
                  <Text style={styles.ingredientEmoji}>🥗</Text>
                </View>
              )}
              <Text style={styles.ingredientName}>{ing.name}</Text>
              <Text style={styles.ingredientAmount}>
                {ing.amount} {ing.unit}
              </Text>
            </View>
          ))}
        </View>

        {/* Instructions */}
        {recipe.instructions ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Instructions</Text>
            <Text style={styles.instructions}>{recipe.instructions}</Text>
          </View>
        ) : null}

        <View style={{ height: 100 }} />
      </ScrollView>

      <ShareRecipeModal
        visible={showShareModal}
        recipe={{ id: recipe.id, title: recipe.title, image: recipe.image }}
        onClose={() => setShowShareModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  errorText: { fontSize: 14, color: Colors.ui.danger },
  backBtn: { padding: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    backgroundColor: Colors.primary.dark,
  },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: '#fff' },
  heroImage: { width: '100%', height: 220 },
  heroPlaceholder: {
    width: '100%',
    height: 220,
    backgroundColor: '#eaf3de',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: { alignItems: 'center', gap: 4 },
  statVal: { fontSize: 18, fontWeight: '700', color: Colors.primary.dark },
  statLabel: { fontSize: 11, color: '#888' },
  statDivider: { width: 0.5, height: 40, backgroundColor: '#e5e5e5' },
  macroRow: {
    flexDirection: 'row',
    backgroundColor: '#f8f8f8',
    paddingVertical: 12,
    paddingHorizontal: 24,
    justifyContent: 'space-around',
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  macroItem: { alignItems: 'center', gap: 2 },
  macroVal: { fontSize: 15, fontWeight: '600', color: Colors.primary.accent },
  macroLabel: { fontSize: 11, color: '#888' },
  dietRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 16,
    backgroundColor: '#fff',
  },
  dietPill: {
    backgroundColor: '#eaf3de',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
  },
  dietText: { fontSize: 12, color: '#27500a', fontWeight: '500' },
  section: {
    backgroundColor: '#fff',
    padding: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary.dark,
    marginBottom: 14,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f5f5f5',
    gap: 12,
  },
  ingredientImage: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  ingredientImagePlaceholder: {
    backgroundColor: '#eaf3de',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ingredientEmoji: { fontSize: 16 },
  ingredientName: {
    flex: 1,
    fontSize: 13,
    color: '#333',
    textTransform: 'capitalize',
  },
  ingredientAmount: {
    fontSize: 12,
    color: '#888',
    fontWeight: '500',
  },
  instructions: {
    fontSize: 14,
    color: '#444',
    lineHeight: 22,
  },
});