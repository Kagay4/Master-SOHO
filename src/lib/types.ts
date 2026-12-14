export type MenuCategory = "Makanan" | "Minuman";

export type Ingredient = {
  label: string;
  emoji: string;
  allergen?: boolean;
};

export type MenuItem = {
  id: string;
  name: string;
  category: MenuCategory;
  emoji: string;
  accent: string;
  description: string;
  ingredients: Ingredient[];
  allergens: string[];
  is_new?: boolean;
  mastery?: number;
};

export type Profile = {
  id: string;
  full_name: string;
  role: "staff" | "manager";
  streak_days: number;
};

export type MissionResult = {
  score: number;
  correct: number;
  total: number;
  missedIds: string[];
};