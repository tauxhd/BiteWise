import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { X, Coffee, Sun, Sunset, Cookie } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { FoodProduct } from '../../services/api/foodApi';
import { useLogFood } from '../../hooks/useFoodLog';
import { showToast } from '../../utils/toast';
import { haptic } from '../../utils/haptics';

interface Props {
  visible: boolean;
  food: FoodProduct | null;
  onClose: () => void;
  onSuccess: () => void;
}

const MEAL_TYPES = [
  { id: 'breakfast', label: 'Breakfast', icon: Coffee, time: 'Morning' },
  { id: 'lunch', label: 'Lunch', icon: Sun, time: 'Midday' },
  { id: 'dinner', label: 'Dinner', icon: Sunset, time: 'Evening' },
  { id: 'snack', label: 'Snack', icon: Cookie, time: 'Anytime' },
] as const;

export default function LogFoodModal({ visible, food, onClose, onSuccess }: Props) {
  const [selectedMeal, setSelectedMeal] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch');
  const { mutate: logFood, isPending } = useLogFood();

  const handleLog = () => {
    if (!food) return;
    haptic.medium();
    logFood(
      {
        food_name: food.name,
        brand: food.brand,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        fibre: food.fibre,
        serving_size: 100,
        serving_unit: 'g',
        meal_type: selectedMeal,
      },
      {
        onSuccess: () => {
          haptic.success();
          showToast.success('Food logged!', `Added to ${selectedMeal}`);
          onSuccess();
          onClose();
        },
        onError: () => {
          haptic.error();
          showToast.error('Failed to log food', 'Please try again');
        },
      }
    );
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
            <Text style={styles.title}>Log food</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color="#888" />
            </TouchableOpacity>
          </View>

          {food && (
            <View style={styles.foodCard}>
              <Text style={styles.foodName} numberOfLines={1}>{food.name}</Text>
              {food.brand ? <Text style={styles.foodBrand}>{food.brand}</Text> : null}
              <View style={styles.foodMacros}>
                <Text style={styles.macroText}>{Math.round(food.calories)} kcal</Text>
                <Text style={styles.macroDot}>·</Text>
                <Text style={styles.macroText}>P: {food.protein.toFixed(1)}g</Text>
                <Text style={styles.macroDot}>·</Text>
                <Text style={styles.macroText}>C: {food.carbs.toFixed(1)}g</Text>
                <Text style={styles.macroDot}>·</Text>
                <Text style={styles.macroText}>F: {food.fat.toFixed(1)}g</Text>
              </View>
            </View>
          )}

          <Text style={styles.mealLabel}>Add to which meal?</Text>
          <View style={styles.mealGrid}>
            {MEAL_TYPES.map((meal) => {
              const Icon = meal.icon;
              const isSelected = selectedMeal === meal.id;
              return (
                <TouchableOpacity
                  key={meal.id}
                  style={[styles.mealCard, isSelected && styles.mealCardActive]}
                  onPress={() => {
                    haptic.light();
                    setSelectedMeal(meal.id);
                  }}
                >
                  <Icon size={22} color={isSelected ? '#fff' : Colors.primary.accent} />
                  <Text style={[styles.mealName, isSelected && styles.mealNameActive]}>
                    {meal.label}
                  </Text>
                  <Text style={[styles.mealTime, isSelected && styles.mealTimeActive]}>
                    {meal.time}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.logBtn, isPending && styles.logBtnDisabled]}
            onPress={handleLog}
            disabled={isPending}
          >
            {isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.logBtnText}>Add to {selectedMeal}</Text>
            }
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    gap: 16,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 18, fontWeight: '700', color: Colors.primary.dark },
  foodCard: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 14,
    gap: 4,
    borderWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  foodName: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  foodBrand: { fontSize: 12, color: '#888' },
  foodMacros: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  macroText: { fontSize: 12, color: Colors.primary.accent, fontWeight: '500' },
  macroDot: { fontSize: 12, color: '#ccc' },
  mealLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
  mealGrid: { flexDirection: 'row', gap: 8 },
  mealCard: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 4,
    borderWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  mealCardActive: {
    backgroundColor: Colors.primary.dark,
    borderColor: Colors.primary.dark,
  },
  mealName: { fontSize: 12, fontWeight: '600', color: '#333' },
  mealNameActive: { color: '#fff' },
  mealTime: { fontSize: 10, color: '#888' },
  mealTimeActive: { color: '#9FE1CB' },
  logBtn: {
    backgroundColor: Colors.primary.dark,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logBtnDisabled: { backgroundColor: '#aaa' },
  logBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});