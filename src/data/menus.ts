import { supabase } from "../lib/supabase";
import type { Ingredient, MenuItem, MenuCategory } from "../lib/types";

export type { Ingredient, MenuItem, MenuCategory };

export async function fetchMenus(): Promise<MenuItem[]> {
  const { data: menusData, error: menusError } = await supabase
    .from("menus")
    .select("*")
    .order("created_at", { ascending: true });

  if (menusError) throw new Error("Gagal memuat menu: " + menusError.message);
  if (!menusData) return [];

  return menusData.map((m) => ({
    id: m.id,
    name: m.name,
    category: m.category,
    emoji: m.emoji,
    accent: m.accent,
    description: m.description,
    ingredients: m.ingredients as Ingredient[],
    allergens: m.allergens ?? [],
    is_new: m.is_new ?? false,
    mastery: 0, // Nanti diisi dari tabel mastery
  }));
}

export async function fetchDistractors(): Promise<Ingredient[]> {
  const { data, error } = await supabase.from("distractors").select("*");
  if (error) throw new Error("Gagal memuat distractor: " + error.message);
  return (data ?? []).map((d) => ({
    label: d.label,
    emoji: d.emoji,
    allergen: d.allergen,
  }));
}