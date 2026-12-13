import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet } from 'react-native';

interface Props {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: any;
}

export function SkeletonBox({ width, height, borderRadius = 8, style }: Props) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#e0e0e0',
          opacity,
        },
        style,
      ]}
    />
  );
}

export function HomeScreenSkeleton() {
  return (
    <View style={styles.container}>
      {/* Calorie card skeleton */}
      <View style={styles.calorieCard}>
        <SkeletonBox width={160} height={16} borderRadius={8} />
        <SkeletonBox width="100%" height={8} borderRadius={99} style={{ marginTop: 12 }} />
        <View style={styles.macroRow}>
          <SkeletonBox width={80} height={12} borderRadius={6} />
          <SkeletonBox width={80} height={12} borderRadius={6} />
          <SkeletonBox width={80} height={12} borderRadius={6} />
        </View>
      </View>

      {/* Search bar skeleton */}
      <SkeletonBox width="100%" height={44} borderRadius={14} style={styles.searchSkeleton} />

      {/* Section label */}
      <SkeletonBox width={100} height={12} borderRadius={6} style={styles.sectionLabel} />

      {/* Food rows */}
      {[1, 2, 3].map((i) => (
        <View key={i} style={styles.foodRow}>
          <SkeletonBox width={40} height={40} borderRadius={10} />
          <View style={styles.foodInfo}>
            <SkeletonBox width={140} height={14} borderRadius={6} />
            <SkeletonBox width={90} height={11} borderRadius={6} style={{ marginTop: 6 }} />
          </View>
          <SkeletonBox width={50} height={14} borderRadius={6} />
        </View>
      ))}

      {/* Section label */}
      <SkeletonBox width={130} height={12} borderRadius={6} style={styles.sectionLabel} />

      {/* Recipe rows */}
      {[1, 2].map((i) => (
        <View key={i} style={styles.foodRow}>
          <SkeletonBox width={56} height={56} borderRadius={10} />
          <View style={styles.foodInfo}>
            <SkeletonBox width={160} height={14} borderRadius={6} />
            <SkeletonBox width={100} height={11} borderRadius={6} style={{ marginTop: 6 }} />
          </View>
          <SkeletonBox width={32} height={32} borderRadius={16} />
        </View>
      ))}
    </View>
  );
}

export function RecipeListSkeleton() {
  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={styles.recipeRow}>
          <SkeletonBox width={80} height={80} borderRadius={10} />
          <View style={styles.recipeInfo}>
            <SkeletonBox width={180} height={14} borderRadius={6} />
            <SkeletonBox width={120} height={14} borderRadius={6} style={{ marginTop: 8 }} />
            <View style={styles.macroRow}>
              <SkeletonBox width={40} height={11} borderRadius={6} />
              <SkeletonBox width={40} height={11} borderRadius={6} />
              <SkeletonBox width={40} height={11} borderRadius={6} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

export function NutritionSkeleton() {
  return (
    <View style={styles.container}>
      {/* Stat row */}
      <View style={styles.statRow}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.statCard}>
            <SkeletonBox width={40} height={20} borderRadius={6} />
            <SkeletonBox width={50} height={11} borderRadius={6} style={{ marginTop: 6 }} />
          </View>
        ))}
      </View>

      {/* Tab bar */}
      <SkeletonBox width="90%" height={36} borderRadius={10} style={styles.tabSkeleton} />

      {/* Bars */}
      {[1, 2, 3, 4].map((i) => (
        <View key={i} style={styles.barRow}>
          <View style={styles.barLabelRow}>
            <SkeletonBox width={100} height={12} borderRadius={6} />
            <SkeletonBox width={70} height={12} borderRadius={6} />
          </View>
          <SkeletonBox width="100%" height={8} borderRadius={99} style={{ marginTop: 6 }} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#fff', flex: 1 },
  calorieCard: {
    backgroundColor: '#f0f0f0',
    margin: 16,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  searchSkeleton: { marginHorizontal: 16, marginBottom: 16 },
  sectionLabel: { marginHorizontal: 16, marginVertical: 12 },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f5f5f5',
  },
  foodInfo: { flex: 1, gap: 4 },
  recipeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f5f5f5',
  },
  recipeInfo: { flex: 1, gap: 4 },
  statRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  tabSkeleton: { alignSelf: 'center', marginVertical: 12 },
  barRow: { marginHorizontal: 16, marginBottom: 14 },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
});