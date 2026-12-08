import type { FoodItem, MealPlan, MealPlanSlot, SavedMeal } from './leanTypes'

type FoodSeed = FoodItem
const foodSeeds: FoodSeed[] = [
  { id: 'lean-weekend-peanut-butter', name: 'Peanut butter', servingSize: 1, servingUnit: 'tbsp (16 g)', category: 'Protein', calories: 95, protein: 3.5, carbs: 3.5, fat: 8, notes: 'Peanuts are allowed. Check the package for ingredients and any tree-nut cross-contact warning relevant to you.' },
  { id: 'lean-weekend-cinnamon', name: 'Cinnamon', servingSize: 1, servingUnit: 'tsp', category: 'Other', calories: 6, protein: 0.1, carbs: 2.1, fat: 0 },
  { id: 'lean-weekend-black-beans', name: 'Black beans, cooked', servingSize: 0.5, servingUnit: 'cup', category: 'Protein', calories: 114, protein: 7.6, carbs: 20, fat: 0.5 },
  { id: 'lean-weekend-corn', name: 'Corn kernels', servingSize: 0.25, servingUnit: 'cup', category: 'Vegetables', calories: 36, protein: 1.3, carbs: 7.8, fat: 0.5 },
  { id: 'lean-weekend-salsa', name: 'Salsa', servingSize: 2, servingUnit: 'tbsp', category: 'Vegetables', calories: 10, protein: 0.5, carbs: 2, fat: 0 },
  { id: 'lean-weekend-avocado', name: 'Avocado', servingSize: 0.25, servingUnit: 'fruit (50 g)', category: 'Fruits', calories: 80, protein: 1, carbs: 4, fat: 7.5 },
  { id: 'lean-weekend-granola', name: 'Nut-free granola (check label)', servingSize: 0.25, servingUnit: 'cup (30 g)', category: 'Snacks', calories: 120, protein: 3, carbs: 20, fat: 4, notes: 'Use a product explicitly suitable for your tree-nut restriction. Check ingredients and cross-contact warnings on the package.' },
  { id: 'lean-weekend-pasta', name: 'Pasta, dry', servingSize: 2, servingUnit: 'oz (56 g)', category: 'Carbs', calories: 200, protein: 7, carbs: 42, fat: 1.5 },
  { id: 'lean-weekend-pesto', name: 'Nut-free pesto (check label)', servingSize: 1, servingUnit: 'tbsp', category: 'Other', calories: 80, protein: 1, carbs: 1, fat: 8, notes: 'Only use pesto explicitly labeled suitable for a tree-nut restriction. Traditional pesto may contain pine nuts; verify ingredients and cross-contact warnings.' },
  { id: 'lean-weekend-spinach', name: 'Spinach, cooked', servingSize: 1, servingUnit: 'cup', category: 'Vegetables', calories: 41, protein: 5, carbs: 7, fat: 0.5 },
  { id: 'lean-weekend-tomatoes', name: 'Cherry tomatoes', servingSize: 0.5, servingUnit: 'cup', category: 'Vegetables', calories: 15, protein: 0.7, carbs: 3.3, fat: 0.2 },
  { id: 'lean-weekend-parmesan', name: 'Parmesan cheese, grated', servingSize: 1, servingUnit: 'tbsp', category: 'Dairy', calories: 21, protein: 1.9, carbs: 0.2, fat: 1.4 },
  { id: 'lean-weekend-sweet-potato', name: 'Sweet potato, roasted', servingSize: 250, servingUnit: 'g', category: 'Carbs', calories: 225, protein: 5, carbs: 52, fat: 0.2 },
  { id: 'lean-weekend-kidney-beans', name: 'Kidney beans, cooked', servingSize: 0.5, servingUnit: 'cup', category: 'Protein', calories: 112, protein: 7.5, carbs: 20, fat: 0.5 },
  { id: 'lean-weekend-crushed-tomatoes', name: 'Crushed tomatoes', servingSize: 0.5, servingUnit: 'cup', category: 'Vegetables', calories: 40, protein: 2, carbs: 9, fat: 0.5 },
  { id: 'lean-weekend-peppers', name: 'Bell pepper, chopped', servingSize: 0.5, servingUnit: 'cup', category: 'Vegetables', calories: 15, protein: 0.5, carbs: 3.5, fat: 0.1 },
  { id: 'lean-weekend-onion', name: 'Onion, chopped', servingSize: 0.25, servingUnit: 'cup', category: 'Vegetables', calories: 16, protein: 0.4, carbs: 3.7, fat: 0 },
  { id: 'lean-weekend-chili-seasoning', name: 'Chili seasoning', servingSize: 1, servingUnit: 'tbsp', category: 'Other', calories: 20, protein: 1, carbs: 4, fat: 0.5, notes: 'Check packaged seasoning ingredients and cross-contact warnings.' },
]

type Ingredient = { key: string; quantity: number }
type MealSeed = { id: string; name: string; category: SavedMeal['category']; ingredients: Ingredient[]; instructions?: string; notes?: string }
const ingredients = (...items: Array<[string, number]>): Ingredient[] => items.map(([key, quantity]) => ({ key, quantity }))
const meals: MealSeed[] = [
  { id: 'lean-weekend-overnight-oats', name: 'Peanut Butter Banana Overnight Oats', category: 'Breakfast', ingredients: ingredients(['lean-daily-oats', 1], ['lean-daily-yogurt', 0.5], ['lean-daily-milk', 0.5], ['lean-daily-banana', 1], ['lean-weekend-peanut-butter', 1], ['lean-weekend-cinnamon', 0.25]), instructions: 'Peanut butter is allowed; check package ingredients and any tree-nut cross-contact warning relevant to you.', notes: 'Reusable recipe for both Saturday and Sunday.' },
  { id: 'lean-weekend-beef-burrito-bowl', name: 'Ground Beef Burrito Bowl', category: 'Lunch', ingredients: ingredients(['lean-daily-beef', 5 / 6], ['lean-daily-rice', 1], ['lean-weekend-black-beans', 1], ['lean-weekend-corn', 1], ['lean-weekend-salsa', 1], ['lean-weekend-avocado', 1]) },
  { id: 'lean-weekend-greek-fruit', name: 'Greek Yogurt & Fruit (Nut-Free Granola)', category: 'Snack', ingredients: ingredients(['lean-daily-yogurt', 1], ['lean-daily-berries', 1], ['lean-weekend-granola', 0.5], ['lean-daily-honey', 1 / 3]) },
  { id: 'lean-weekend-chicken-pesto-pasta', name: 'Chicken Pesto Pasta', category: 'Dinner', ingredients: ingredients(['lean-daily-chicken', 1], ['lean-weekend-pasta', 1], ['lean-weekend-pesto', 1], ['lean-weekend-spinach', 1], ['lean-weekend-tomatoes', 1], ['lean-weekend-parmesan', 2]), instructions: 'Use only pesto confirmed suitable for your tree-nut restriction. Check the pesto and packaged pasta labels for ingredients and cross-contact warnings.' },
  { id: 'lean-weekend-greek-protein', name: 'Greek Yogurt Protein Bowl (Nut-Free Granola)', category: 'Snack', ingredients: ingredients(['lean-daily-yogurt', 1], ['lean-daily-whey', 0.5], ['lean-daily-berries', 1], ['lean-daily-honey', 1], ['lean-weekend-granola', 0.5]), instructions: 'Check protein powder and granola package ingredients and cross-contact warnings; use products suitable for your restriction.' },
  { id: 'lean-weekend-sweet-potato-bowl', name: 'Chicken & Sweet Potato Bowl', category: 'Lunch', ingredients: ingredients(['lean-daily-chicken', 1], ['lean-weekend-sweet-potato', 1], ['lean-daily-broccoli', 1], ['lean-daily-olive-oil', 1]) },
  { id: 'lean-weekend-beef-chili-rice', name: 'Lean Beef Chili & Rice', category: 'Dinner', ingredients: ingredients(['lean-daily-beef', 5 / 6], ['lean-weekend-kidney-beans', 1], ['lean-weekend-crushed-tomatoes', 1], ['lean-weekend-peppers', 1], ['lean-weekend-onion', 1], ['lean-weekend-chili-seasoning', 1], ['lean-daily-rice', 1]), instructions: 'Meal-prep friendly. Cook and portion the chili and rice ahead; adjust seasonings and portions to taste.' },
  { id: 'lean-weekend-greek-berries', name: 'Greek Yogurt & Berries (Nut-Free Granola)', category: 'Snack', ingredients: ingredients(['lean-daily-yogurt', 1], ['lean-daily-berries', 1], ['lean-weekend-granola', 1]) },
]

type RecipeIngredient = SavedMeal['foods'][number]
const normalized = (name: string) => name.trim().toLocaleLowerCase()
const weekdayFor = (day: number, mealId: string, meal: SavedMeal, category: MealPlanSlot['category'], time: string): MealPlanSlot => ({
  id: `lean-weekend-slot-${day}-${mealId}`,
  mealId: meal.id,
  category,
  weekday: day,
  servings: 1,
  scheduledTime: time,
  snapshot: { ...meal, foods: meal.foods.map(food => ({ ...food })) },
})

export function addWeekendNutritionPlan<T extends { foodLibrary: FoodItem[]; savedMeals: SavedMeal[]; mealPlans: MealPlan[]; nutritionWeekendSeeded?: boolean }>(current: T): T {
  if (current.nutritionWeekendSeeded) return current
  const foodLibrary = [...current.foodLibrary]
  const foodByKey = new Map<string, FoodItem>()
  const idToFood = new Map<string, FoodItem>()
  for (const food of foodLibrary) foodByKey.set(normalized(food.name), food)
  for (const seed of foodSeeds) {
    const existing = foodLibrary.find(food => food.id === seed.id) ?? foodByKey.get(normalized(seed.name))
    const food = existing ?? seed
    if (!existing) { foodLibrary.push(food); foodByKey.set(normalized(food.name), food) }
    idToFood.set(seed.id, food)
  }
  for (const [id, warning] of [
    ['lean-daily-granola', 'Check the package and use only granola suitable for your tree-nut restriction, including cross-contact warnings.'],
    ['lean-daily-whey', 'Check the protein powder package for nut ingredients and cross-contact warnings.'],
  ] as const) {
    const existing = foodLibrary.find(food => food.id === id)
    if (existing && !existing.notes?.toLocaleLowerCase().includes('cross-contact')) {
      const updated = { ...existing, notes: [existing.notes, warning].filter(Boolean).join(' ') }
      foodLibrary[foodLibrary.indexOf(existing)] = updated
      idToFood.set(id, updated)
    }
  }
  const allFoodKeys = new Map(foodLibrary.map(food => [normalized(food.name), food]))
  for (const base of current.foodLibrary) idToFood.set(base.id, base)
  const baseFoodIds = ['lean-daily-whey', 'lean-daily-banana', 'lean-daily-milk', 'lean-daily-oats', 'lean-daily-chicken', 'lean-daily-rice', 'lean-daily-broccoli', 'lean-daily-olive-oil', 'lean-daily-yogurt', 'lean-daily-berries', 'lean-daily-beef', 'lean-daily-honey']
  const baseNames = ['Whey protein powder', 'Banana, medium', '2% milk', 'Rolled oats', 'Chicken breast, cooked', 'White rice, cooked', 'Broccoli, cooked', 'Olive oil', 'Greek yogurt, nonfat', 'Mixed berries', 'Lean ground beef, cooked (90–93%)', 'Honey']
  baseFoodIds.forEach((id, index) => { const found = current.foodLibrary.find(food => food.id === id) ?? allFoodKeys.get(normalized(baseNames[index])); if (found) idToFood.set(id, found) })

  const savedMeals = [...current.savedMeals]
  const ensureMeal = (seed: MealSeed) => {
    const existing = savedMeals.find(meal => meal.id === seed.id) ?? savedMeals.find(meal => normalized(meal.name) === normalized(seed.name))
    if (existing) return existing
    const recipe: RecipeIngredient[] = seed.ingredients.flatMap(({ key, quantity }) => {
      const food = idToFood.get(key)
      return food ? [{ foodId: food.id, name: food.name, quantity, servingSize: food.servingSize, servingUnit: food.servingUnit, image: food.image, notes: food.notes, calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat }] : []
    })
    const meal: SavedMeal = { id: seed.id, name: seed.name, category: seed.category, foods: recipe, instructions: seed.instructions, notes: seed.notes }
    savedMeals.push(meal)
    return meal
  }
  const saved = Object.fromEntries(meals.map(seed => [seed.id, ensureMeal(seed)])) as Record<string, SavedMeal>
  const mealPlans = [...current.mealPlans]
  let plan = mealPlans.find(item => item.id === 'lean-weekend-plan' || normalized(item.name) === normalized('Friday–Sunday Meal Plan'))
  if (!plan) {
    const slots: MealPlanSlot[] = [
      { ...weekdayFor(5, 'lean-daily-meal-smoothie', existingMeal(current.savedMeals, 'lean-daily-meal-smoothie', 'Protein Smoothie'), 'Breakfast', '07:45'), snapshot: { ...existingMeal(current.savedMeals, 'lean-daily-meal-smoothie', 'Protein Smoothie'), instructions: 'Check the whey protein label for nut ingredients and cross-contact warnings.' } },
      weekdayFor(5, 'lean-daily-meal-chicken-bowl', existingMeal(current.savedMeals, 'lean-daily-meal-chicken-bowl', 'Chicken & Rice Bowl'), 'Lunch', '11:45'),
      weekdayFor(5, 'lean-daily-meal-yogurt-berries', saved['lean-weekend-greek-berries'], 'Snacks', '15:45'),
      { id: 'lean-weekend-slot-friday-community-dinner', mealId: 'flexible-community-dinner', category: 'Dinner', weekday: 5, servings: 1, flexible: true, calorieAllowance: { min: 800, max: 900 }, snapshot: { id: 'flexible-community-dinner', name: 'Community Dinner', category: 'Dinner', foods: [], notes: 'Flexible entry. Log actual or estimated calories and macros manually; suggested allowance 800–900 kcal.' } },
      weekdayFor(5, 'lean-weekend-greek-protein', saved['lean-weekend-greek-protein'], 'Snacks', '21:00'),
      weekdayFor(6, 'lean-weekend-overnight-oats', saved['lean-weekend-overnight-oats'], 'Breakfast', '08:00'),
      weekdayFor(6, 'lean-weekend-beef-burrito-bowl', saved['lean-weekend-beef-burrito-bowl'], 'Lunch', '12:30'),
      weekdayFor(6, 'lean-weekend-greek-fruit', saved['lean-weekend-greek-fruit'], 'Snacks', '15:45'),
      weekdayFor(6, 'lean-weekend-chicken-pesto-pasta', saved['lean-weekend-chicken-pesto-pasta'], 'Dinner', '18:30'),
      weekdayFor(6, 'lean-weekend-greek-protein', saved['lean-weekend-greek-protein'], 'Snacks', '21:00'),
      weekdayFor(0, 'lean-weekend-overnight-oats', saved['lean-weekend-overnight-oats'], 'Breakfast', '08:00'),
      weekdayFor(0, 'lean-weekend-sweet-potato-bowl', saved['lean-weekend-sweet-potato-bowl'], 'Lunch', '12:30'),
      weekdayFor(0, 'lean-weekend-greek-berries', saved['lean-weekend-greek-berries'], 'Snacks', '15:45'),
      weekdayFor(0, 'lean-weekend-beef-chili-rice', saved['lean-weekend-beef-chili-rice'], 'Dinner', '18:30'),
      weekdayFor(0, 'lean-weekend-greek-protein', saved['lean-weekend-greek-protein'], 'Snacks', '21:00'),
    ]
    plan = { id: 'lean-weekend-plan', name: 'Friday–Sunday Meal Plan', slots }
    mealPlans.push(plan)
  }
  return { ...current, foodLibrary, savedMeals, mealPlans, nutritionWeekendSeeded: true }
}

function existingMeal(savedMeals: SavedMeal[], id: string, name: string) { return savedMeals.find(meal => meal.id === id) ?? savedMeals.find(meal => normalized(meal.name) === normalized(name)) ?? { id, name, category: 'Custom' as const, foods: [] } }
