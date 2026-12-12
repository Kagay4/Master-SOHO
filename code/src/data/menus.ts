import type { Ingredient } from "../components/menu-ui";

export type MenuCategory = "Makanan" | "Minuman";

export type MenuItem = {
  id: string;
  name: string;
  category: MenuCategory;
  emoji: string;
  accent: string;
  description: string;
  ingredients: Ingredient[];
  allergens: string[];
  mastery: number;
  isNew?: boolean;
};

export const menus: MenuItem[] = [
  {
    id: "nasi-goreng",
    name: "Nasi Goreng Spesial",
    category: "Makanan",
    emoji: "🍛",
    accent: "#FFE4D6",
    description: "Nasi goreng gurih-manis dengan ayam, telur, dan sentuhan cabai yang hangat.",
    ingredients: [
      { label: "Nasi", emoji: "🍚" },
      { label: "Telur", emoji: "🍳", allergen: true },
      { label: "Ayam", emoji: "🍗" },
      { label: "Kecap Manis", emoji: "🥫" },
      { label: "Bawang Putih", emoji: "🧄" },
      { label: "Cabai", emoji: "🌶️" },
    ],
    allergens: ["Telur"],
    mastery: 3,
    isNew: true,
  },
  {
    id: "mie-seafood",
    name: "Mie Goreng Seafood",
    category: "Makanan",
    emoji: "🍜",
    accent: "#FFE7C7",
    description: "Mie goreng kenyal dengan udang dan cumi, dibalut kecap gurih yang nikmat.",
    ingredients: [
      { label: "Mie", emoji: "🍜", allergen: true },
      { label: "Udang", emoji: "🦐", allergen: true },
      { label: "Cumi", emoji: "🦑" },
      { label: "Telur", emoji: "🍳", allergen: true },
      { label: "Bawang Putih", emoji: "🧄" },
      { label: "Kecap", emoji: "🥫" },
    ],
    allergens: ["Udang", "Telur", "Gluten"],
    mastery: 1,
  },
  {
    id: "es-kopi-susu",
    name: "Es Kopi Susu",
    category: "Minuman",
    emoji: "🥤",
    accent: "#E8D4C3",
    description: "Kopi dingin lembut dengan susu creamy dan manis khas gula aren.",
    ingredients: [
      { label: "Kopi", emoji: "☕" },
      { label: "Susu", emoji: "🥛", allergen: true },
      { label: "Gula Aren", emoji: "🟤" },
      { label: "Es Batu", emoji: "🧊" },
    ],
    allergens: ["Susu"],
    mastery: 2,
  },
  {
    id: "es-teh-lemon",
    name: "Es Teh Lemon",
    category: "Minuman",
    emoji: "🍹",
    accent: "#FFF0A8",
    description: "Teh dingin segar dengan perasan lemon dan rasa manis yang ringan.",
    ingredients: [
      { label: "Teh", emoji: "🍵" },
      { label: "Lemon", emoji: "🍋" },
      { label: "Gula", emoji: "🧂" },
      { label: "Es Batu", emoji: "🧊" },
    ],
    allergens: [],
    mastery: 4,
  },
  {
    id: "gado-gado",
    name: "Gado-Gado",
    category: "Makanan",
    emoji: "🥗",
    accent: "#DDF0D8",
    description: "Sayuran rebus, tahu, dan tempe dengan bumbu kacang gurih yang kaya rasa.",
    ingredients: [
      { label: "Sayur Rebus", emoji: "🥬" },
      { label: "Tahu", emoji: "⬜" },
      { label: "Tempe", emoji: "🟫" },
      { label: "Bumbu Kacang", emoji: "🥜", allergen: true },
      { label: "Telur", emoji: "🥚", allergen: true },
    ],
    allergens: ["Kacang", "Telur"],
    mastery: 5,
  },
];

export const distractors: Ingredient[] = [
  { label: "Keju", emoji: "🧀", allergen: true },
  { label: "Tomat", emoji: "🍅" },
  { label: "Santan", emoji: "🥥" },
  { label: "Jeruk Nipis", emoji: "🍈" },
  { label: "Daging Sapi", emoji: "🥩" },
  { label: "Daun Mint", emoji: "🌿" },
];
