import type { FoodCategory, FoodItem, MealPlan, SavedMeal } from './leanTypes'

// Generic nutrition estimates per stated serving. Users can edit every value in the Food Library.
const foods: FoodItem[] = [
  { id: 'lean-daily-whey', name: 'Whey protein powder', servingSize: 1, servingUnit: 'scoop (30 g)', category: 'Protein', calories: 120, protein: 24, carbs: 3, fat: 1.5 },
  { id: 'lean-daily-banana', name: 'Banana, medium', servingSize: 1, servingUnit: 'medium (118 g)', category: 'Fruits', calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { id: 'lean-daily-milk', name: '2% milk', servingSize: 1, servingUnit: 'cup (244 ml)', category: 'Dairy', calories: 122, protein: 8, carbs: 12, fat: 5 },
  { id: 'lean-daily-oats', name: 'Rolled oats', servingSize: 0.5, servingUnit: 'cup (40 g)', category: 'Carbs', calories: 150, protein: 5, carbs: 27, fat: 3 },
  { id: 'lean-daily-chicken', name: 'Chicken breast, cooked', servingSize: 6, servingUnit: 'oz (170 g)', category: 'Protein', calories: 280, protein: 53, carbs: 0, fat: 6 },
  { id: 'lean-daily-rice', name: 'White rice, cooked', servingSize: 1, servingUnit: 'cup', category: 'Carbs', calories: 205, protein: 4.3, carbs: 45, fat: 0.4 },
  { id: 'lean-daily-broccoli', name: 'Broccoli, cooked', servingSize: 1, servingUnit: 'cup', category: 'Vegetables', calories: 55, protein: 3.7, carbs: 11, fat: 0.6 },
  { id: 'lean-daily-olive-oil', name: 'Olive oil', servingSize: 1, servingUnit: 'tbsp', category: 'Other', calories: 119, protein: 0, carbs: 0, fat: 13.5 },
  { id: 'lean-daily-yogurt', name: 'Greek yogurt, nonfat', servingSize: 1, servingUnit: 'cup (225 g)', category: 'Dairy', calories: 130, protein: 23, carbs: 9, fat: 0.5 },
  { id: 'lean-daily-berries', name: 'Mixed berries', servingSize: 0.5, servingUnit: 'cup', category: 'Fruits', calories: 40, protein: 0.5, carbs: 10, fat: 0.2 },
  { id: 'lean-daily-granola', name: 'Granola', servingSize: 0.25, servingUnit: 'cup (30 g)', category: 'Snacks', calories: 120, protein: 3, carbs: 20, fat: 4 },
  { id: 'lean-daily-beef', name: 'Lean ground beef, cooked (90–93%)', servingSize: 6, servingUnit: 'oz (170 g)', category: 'Protein', calories: 340, protein: 42, carbs: 0, fat: 20 },
  { id: 'lean-daily-potatoes', name: 'Roasted potatoes', servingSize: 300, servingUnit: 'g', category: 'Carbs', calories: 279, protein: 7.5, carbs: 63, fat: 0.3 },
  { id: 'lean-daily-green-beans', name: 'Green beans, cooked', servingSize: 1, servingUnit: 'cup', category: 'Vegetables', calories: 44, protein: 2.4, carbs: 10, fat: 0.2 },
  { id: 'lean-daily-honey', name: 'Honey', servingSize: 1, servingUnit: 'tbsp', category: 'Other', calories: 64, protein: 0, carbs: 17, fat: 0 },
]

type FoodInput = Pick<FoodItem, 'id' | 'name' | 'servingSize' | 'servingUnit' | 'image' | 'calories' | 'protein' | 'carbs' | 'fat'>
type MealSeed = { id: string; name: string; category: SavedMeal['category']; time: string; ingredients: Array<[string, number]>; notes?: string }
const mealSeeds: MealSeed[] = [
  { id: 'lean-daily-meal-smoothie', name: 'Protein Smoothie', category: 'Breakfast', time: '07:45', ingredients: [['lean-daily-whey', 1], ['lean-daily-banana', 1], ['lean-daily-milk', 1], ['lean-daily-oats', 1]] },
  { id: 'lean-daily-meal-chicken-bowl', name: 'Chicken & Rice Bowl', category: 'Lunch', time: '11:45', notes: 'Meal-prep friendly. Duplicate or increase servings when preparing a batch.', ingredients: [['lean-daily-chicken', 1], ['lean-daily-rice', 1.5], ['lean-daily-broccoli', 1], ['lean-daily-olive-oil', 1]] },
  { id: 'lean-daily-meal-yogurt-berries', name: 'Greek Yogurt & Berries', category: 'Snack', time: '15:45', ingredients: [['lean-daily-yogurt', 1], ['lean-daily-berries', 1], ['lean-daily-granola', 1]] },
  { id: 'lean-daily-meal-beef-potatoes', name: 'Beef, Potatoes & Vegetables', category: 'Dinner', time: '18:45', ingredients: [['lean-daily-beef', 1], ['lean-daily-potatoes', 1], ['lean-daily-green-beans', 1], ['lean-daily-olive-oil', 1]] },
  { id: 'lean-daily-meal-yogurt-protein', name: 'Greek Yogurt Protein Bowl', category: 'Snack', time: '21:00', ingredients: [['lean-daily-yogurt', 1], ['lean-daily-whey', 0.5], ['lean-daily-berries', 1], ['lean-daily-honey', 1], ['lean-daily-granola', 0.5]] },
]

const key = (name: string) => name.trim().toLocaleLowerCase()
const snapshot = (seed: MealSeed, byId: Map<string, FoodInput>): SavedMeal => ({
  id: seed.id,
  name: seed.name,
  category: seed.category,
  notes: seed.notes,
  foods: seed.ingredients.flatMap(([foodId, quantity]) => {
    const food = byId.get(foodId)
    return food ? [{ foodId: food.id, name: food.name, quantity, servingSize: food.servingSize, servingUnit: food.servingUnit, image: food.image, calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat }] : []
  }),
})

export function addDailyNutritionPlan<T extends { foodLibrary: FoodItem[]; savedMeals: SavedMeal[]; mealPlans: MealPlan[]; nutritionStarterSeeded?: boolean }>(current: T): T {
  if (current.nutritionStarterSeeded) return current
  const foodLibrary = [...current.foodLibrary]
  const byId = new Map<string, FoodInput>()
  const byName = new Map<string, FoodItem>(foodLibrary.map(food => [key(food.name), food]))
  for (const seed of foods) {
    let saved = foodLibrary.find(food => food.id === seed.id) ?? byName.get(key(seed.name))
    if (!saved) {
      saved = { ...seed, notes: 'Estimated general nutrition. Edit this entry to match your brand or package.', category: seed.category as FoodCategory }
      foodLibrary.push(saved)
      byName.set(key(saved.name), saved)
    }
    byId.set(seed.id, saved)
  }

  const savedMeals = [...current.savedMeals]
  const planMeals = mealSeeds.map(seed => {
    const existing = savedMeals.find(meal => meal.id === seed.id) ?? savedMeals.find(meal => key(meal.name) === key(seed.name))
    if (existing) return existing
    const meal = snapshot(seed, byId)
    savedMeals.push(meal)
    return meal
  })
  const name = 'My Daily Nutrition Plan'
  const existingPlan = current.mealPlans.find(plan => plan.id === 'lean-daily-plan' || key(plan.name) === key(name))
  const mealPlans = existingPlan ? current.mealPlans : [...current.mealPlans, {
    id: 'lean-daily-plan',
    name,
    slots: mealSeeds.map((seed, index) => ({ id: `lean-daily-slot-${index + 1}`, category: seed.category === 'Snack' ? 'Snacks' as const : seed.category as 'Breakfast' | 'Lunch' | 'Dinner', mealId: planMeals[index].id, servings: 1, scheduledTime: seed.time, snapshot: planMeals[index] })),
  }]
  return { ...current, foodLibrary, savedMeals, mealPlans, nutritionStarterSeeded: true }
}
