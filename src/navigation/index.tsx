import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import { Home, BookOpen, MessageCircle, Barcode, Bot } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { FoodProduct } from '../services/api/foodApi';

import HomeScreen from '../screens/Home/HomeScreen';
import NutritionScreen from '../screens/Nutrition/NutritionScreen';
import RecipesScreen from '../screens/Recipes/RecipesScreen';
import AIScreen from '../screens/AI/AIScreen';
import ScannerScreen from '../screens/Scanner/ScannerScreen';
import RecipeDetailScreen from '../screens/Recipes/RecipeDetailScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import ConversationsScreen from '../screens/Chat/ConversationsScreen';
import ChatRoomScreen from '../screens/Chat/ChatRoomScreen';
import MealPlanScreen from '../screens/MealPlan/MealPlanScreen';
import GroceryListScreen from '../screens/MealPlan/GroceryListScreen';
import ProgressScreen from '../screens/Progress/ProgressScreen';

export type RootStackParamList = {
  MainTabs: undefined;
  Scanner: undefined;
  NutritionDetail: { food: FoodProduct };
  RecipeDetail: { recipeId: number };
  Profile: undefined;
  Conversations: undefined;
  ChatRoom: { otherUserId: string; otherUserName: string };
  MealPlan: undefined;
  GroceryList: { groceryListId: string };
  Progress: undefined;
};

export type TabParamList = {
  Home: undefined;
  ScanPlaceholder: undefined;
  Recipes: undefined;
  AI: undefined;
  Chat: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createStackNavigator<RootStackParamList>();

function TabNavigator({ navigation }: any) {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.primary.accent,
        tabBarInactiveTintColor: '#888',
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Home size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Recipes"
        component={RecipesScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <BookOpen size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ScanPlaceholder"
        component={HomeScreen}
        options={{
          tabBarLabel: () => null,
          tabBarIcon: () => null,
          tabBarButton: () => (
            <TouchableOpacity
              style={styles.scanButton}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Scanner')}
            >
              <Barcode size={26} color={Colors.primary.green} />
            </TouchableOpacity>
          ),
        }}
      />
      <Tab.Screen
        name="AI"
        component={AIScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Bot size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ConversationsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MessageCircle size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          ...TransitionPresets.SlideFromRightIOS,
          cardStyleInterpolator: ({ current, layouts }) => ({
            cardStyle: {
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [layouts.screen.width, 0],
                  }),
                },
              ],
              opacity: current.progress.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, 0.8, 1],
              }),
            },
          }),
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={TabNavigator}
        />
        <Stack.Screen
          name="Scanner"
          component={ScannerScreen}
          options={{
            presentation: 'modal',
            ...TransitionPresets.ModalSlideFromBottomIOS,
          }}
        />
        <Stack.Screen
          name="NutritionDetail"
          component={NutritionScreen}
          options={{
            ...TransitionPresets.SlideFromRightIOS,
          }}
        />
        <Stack.Screen
          name="RecipeDetail"
          component={RecipeDetailScreen}
          options={{
            ...TransitionPresets.SlideFromRightIOS,
          }}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            presentation: 'modal',
            ...TransitionPresets.ModalSlideFromBottomIOS,
          }}
        />
        <Stack.Screen
          name="Conversations"
          component={ConversationsScreen}
          options={{
            ...TransitionPresets.SlideFromRightIOS,
          }}
        />
        <Stack.Screen
          name="ChatRoom"
          component={ChatRoomScreen}
          options={{ ...TransitionPresets.SlideFromRightIOS }}
        />
        <Stack.Screen
          name="MealPlan"
          component={MealPlanScreen}
          options={{ ...TransitionPresets.SlideFromRightIOS }}
        />
        <Stack.Screen
          name="GroceryList"
          component={GroceryListScreen}
          options={{ ...TransitionPresets.SlideFromRightIOS }}
        />
        <Stack.Screen
          name="Progress"
          component={ProgressScreen}
          options={{ ...TransitionPresets.SlideFromRightIOS }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 0.5,
    borderTopColor: '#e5e5e5',
    height: 62,
    paddingBottom: 8,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  scanButton: {
    top: -18,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.primary.dark,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
});