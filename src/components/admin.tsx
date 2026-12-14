import { useEffect, useMemo, useState } from "react";
import { Button, Card, IngredientTile, type Ingredient } from "./menu-ui";
import { distractors, menus, type MenuCategory, type MenuItem } from "../data/menus";

type MenuStatus = "Draft" | "Aktif" | "Diarsipkan";
type AdminMenu = MenuItem & { status: MenuStatus };
type IngredientCategory =
  | "Protein"
  | "Sayur"
  | "Karbo"
  | "Bumbu"
  | "Susu"
  | "Buah"
  | "Topping"
  | "Minuman";
type ManagedIngredient = Ingredient & {
  aliases: string[];
  category: IngredientCategory;
  status: "Aktif" | "Diarsipkan";
  image?: string;
  allergenTypes?: string[];
};

const initialLibrary = Array.from(
  new Map(
    [...menus.flatMap((menu) => menu.ingredients), ...distractors].map((ingredient) => [
      ingredient.label,
      ingredient,
    ]),
  ).values(),
).map((ingredient, index): ManagedIngredient => ({
  ...ingredient,
  aliases:
    ingredient.label === "Bawang Putih"
      ? ["bawput"]
      : ingredient.label === "Kecap Manis"
        ? ["kecap"]
        : [],
  category: ["Nasi", "Mie", "Gula", "Gula Aren", "Es Batu"].includes(ingredient.label)
    ? "Karbo"
    : ["Ayam", "Telur", "Udang", "Cumi", "Daging Sapi"].includes(ingredient.label)
      ? "Protein"
      : ["Sayur Rebus", "Tomat"].includes(ingredient.label)
        ? "Sayur"
        : ["Susu", "Keju"].includes(ingredient.label)
          ? "Susu"
          : ["Lemon", "Jeruk Nipis"].includes(ingredient.label)
            ? "Buah"
            : ["Kopi", "Teh"].includes(ingredient.label)
              ? "Minuman"
              : index % 5 === 0
                ? "Topping"
                : "Bumbu",
  status: "Aktif",
  allergenTypes: ingredient.allergen ? [ingredient.allergenType || ingredient.label] : [],
}));
const allergenTypes = ["Kacang", "Udang", "Susu", "Gluten", "Telur"];
const inputClass =
  "mt-2 min-h-12 w-full rounded-xl border-2 border-[#E8D7D7] bg-white px-3 font-bold outline-none focus:border-[#BD0100]";

function allergensFrom(ingredients: Ingredient[]) {
  const map: Record<string, string> = {
    Telur: "Telur",
    Udang: "Udang",
    Susu: "Susu",
    Mie: "Gluten",
    "Bumbu Kacang": "Kacang",
    Keju: "Susu",
  };
  return Array.from(
    new Set(
      ingredients
        .filter((ingredient) => ingredient.allergen)
        .map((ingredient) => ingredient.allergenType || map[ingredient.label] || ingredient.label),
    ),
  );
}

function NewIngredientModal({
  library,
  initial,
  usage,
  onClose,
  onSave,
  onDelete,
}: {
  library: Ingredient[];
  initial?: Ingredient;
  usage?: number;
  onClose: () => void;
  onSave: (ingredient: Ingredient) => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initial?.label || "");
  const [emoji, setEmoji] = useState(initial?.emoji || "🥣");
  const [containsAllergen, setContainsAllergen] = useState(Boolean(initial?.allergen));
  const [allergenType, setAllergenType] = useState(initial?.allergenType || "Telur");
  const similar = library.find(
    (ingredient) =>
      ingredient.label !== initial?.label &&
      name.length > 2 &&
      (ingredient.label.toLowerCase().includes(name.toLowerCase()) ||
        name.toLowerCase().includes(ingredient.label.toLowerCase())),
  );
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2B1717]/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-[24px] bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{initial ? "Edit Bahan" : "Buat Bahan Baru"}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full bg-[#F3E6E6] font-black"
          >
            ×
          </button>
        </div>
        <label className="mt-5 block text-sm font-black">
          Nama bahan
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Contoh: Bawang Bombay"
            className={inputClass}
          />
        </label>
        {similar && (
          <div className="mt-3 rounded-xl border border-[#E7B75B] bg-[#FFF8DE] p-3 text-sm font-bold text-[#76530F]">
            Mirip dengan: {similar.label}. Gunakan yang sudah ada?
          </div>
        )}
        <div className="mt-4">
          <p className="text-sm font-black">Pilih ikon</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {["🥣", "🧄", "🌶️", "🥬", "🧀", "🥛", "🍋", "🦐"].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setEmoji(option)}
                className={`flex size-12 items-center justify-center rounded-xl border-2 text-2xl ${
                  emoji === option ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#E9DADA]"
                }`}
              >
                {option}
              </button>
            ))}
            <label className="flex min-h-12 cursor-pointer items-center rounded-xl border-2 border-dashed border-[#DCC6C6] px-3 text-xs font-black text-[#806B6B]">
              Upload ikon
              <input type="file" accept="image/*" className="hidden" />
            </label>
          </div>
        </div>
        <label className="mt-5 flex min-h-12 items-center gap-3 rounded-xl bg-[#FFF3F3] px-3 text-sm font-black">
          <input
            type="checkbox"
            checked={containsAllergen}
            onChange={(event) => setContainsAllergen(event.target.checked)}
            className="size-5 accent-[#BD0100]"
          />
          Mengandung allergen
        </label>
        {containsAllergen && (
          <label className="mt-3 block text-sm font-black">
            Jenis allergen
            <select
              value={allergenType}
              onChange={(event) => setAllergenType(event.target.value)}
              className={inputClass}
            >
              {allergenTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
        )}
        {onDelete && usage !== undefined && (
          <div className="mt-4">
            <button
              type="button"
              disabled={usage > 0}
              onClick={onDelete}
              className="min-h-11 rounded-xl px-3 text-sm font-black text-[#BD0100] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Hapus bahan
            </button>
            {usage > 0 && (
              <p className="mt-1 text-xs font-bold text-[#9A4A4A]">
                Tidak bisa dihapus karena dipakai di {usage} menu. Hapus bahan dari menu terlebih
                dahulu.
              </p>
            )}
          </div>
        )}
        <div className="mt-5">
          <Button
            icon="check"
            disabled={!name.trim() || Boolean(similar)}
            onClick={() =>
              onSave({
                label: name.trim(),
                emoji,
                allergen: containsAllergen,
                allergenType: containsAllergen ? allergenType : undefined,
              })
            }
          >
            Simpan Bahan
          </Button>
        </div>
      </div>
    </div>
  );
}

function AddMenuWizard({
  library,
  onAddIngredient,
  onClose,
  onSave,
}: {
  library: Ingredient[];
  onAddIngredient: (ingredient: Ingredient) => void;
  onClose: () => void;
  onSave: (menu: MenuItem, status: MenuStatus) => void;
}) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MenuCategory>("Makanan");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState("");
  const [selected, setSelected] = useState<Ingredient[]>([]);
  const [search, setSearch] = useState("");
  const [allergens, setAllergens] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [newIngredientOpen, setNewIngredientOpen] = useState(false);
  const suggestions = library.filter(
    (ingredient) =>
      ingredient.label.toLowerCase().includes(search.toLowerCase()) &&
      !selected.some((item) => item.label === ingredient.label),
  );

  useEffect(() => {
    setAllergens(allergensFrom(selected));
  }, [selected]);

  const ingredientValid = selected.length >= 3 && selected.length <= 6;
  const basicValid = name.trim().length > 1 && description.trim().length > 0;
  const menuDraft: MenuItem = {
    id: name.toLowerCase().replace(/\s+/g, "-") || "menu-baru",
    name: name || "Nama Menu",
    category,
    emoji: category === "Makanan" ? "🍽️" : "🥤",
    accent: "#FFE4E4",
    description: description || "Deskripsi singkat menu untuk tamu.",
    ingredients: selected,
    allergens,
    mastery: 0,
    isNew: true,
  };
  const goNext = () => {
    if (step === 1 && !basicValid) return;
    if (step === 2 && !ingredientValid) return;
    setStep((value) => Math.min(4, value + 1));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#F6F1F1]">
      <header className="sticky top-0 z-10 border-b border-[#E8DADA] bg-white/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-[#BD0100]">Menu baru</p>
            <h1 className="text-2xl font-black">Tambah Menu</h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl px-4 text-sm font-black text-[#7A6565] hover:bg-[#F5E8E8]"
          >
            Tutup
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-6">
        <ol className="grid grid-cols-4 gap-2 rounded-2xl border border-[#E7D6D6] bg-white p-3">
          {["Info Dasar", "Ingredient", "Allergen", "Tinjau"].map((label, index) => (
            <li
              key={label}
              className={`flex min-h-14 items-center gap-2 rounded-xl px-3 ${
                step === index + 1
                  ? "bg-[#BD0100] text-white"
                  : index + 1 < step
                    ? "bg-[#EAF7ED] text-[#28743D]"
                    : "bg-[#F7EEEE] text-[#887474]"
              }`}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-xs font-black text-[#850100]">
                {index + 1}
              </span>
              <span className="text-sm font-black">{label}</span>
            </li>
          ))}
        </ol>

        <section className="mt-5 rounded-[24px] border border-[#E7D6D6] bg-white p-6 shadow-sm">
          {step === 1 && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-5">
                <label className="block text-sm font-black">
                  Nama menu
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Contoh: Soto Ayam"
                    className={inputClass}
                  />
                  {!name.trim() && (
                    <span className="mt-1 block text-xs font-bold text-[#BD0100]">
                      Nama menu wajib diisi.
                    </span>
                  )}
                </label>
                <div>
                  <p className="text-sm font-black">Kategori</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(["Makanan", "Minuman"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setCategory(option)}
                        className={`min-h-12 rounded-xl border-2 text-sm font-black ${
                          category === option
                            ? "border-[#BD0100] bg-[#FFF0F0] text-[#BD0100]"
                            : "border-[#E7D5D5]"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block text-sm font-black">
                  Deskripsi singkat untuk tamu
                  <textarea
                    value={description}
                    maxLength={120}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={4}
                    className={`${inputClass} py-3`}
                    placeholder="Ceritakan rasa menu dalam satu kalimat."
                  />
                  <span className="mt-1 flex justify-between text-xs font-bold text-[#8B7777]">
                    <span>{!description.trim() && "Deskripsi wajib diisi."}</span>
                    <span>{description.length}/120</span>
                  </span>
                </label>
              </div>
              <div>
                <p className="text-sm font-black">Foto menu</p>
                <label className="mt-2 flex min-h-72 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#DCC5C5] bg-[#FFF8F8]">
                  {photo ? (
                    <img src={photo} alt="Preview menu" className="h-72 w-full object-cover" />
                  ) : (
                    <>
                      <span className="text-5xl">📷</span>
                      <span className="mt-3 text-sm font-black text-[#6F5C5C]">
                        Klik untuk upload foto
                      </span>
                      <span className="mt-1 text-xs font-bold text-[#9A8585]">JPG atau PNG</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) setPhoto(URL.createObjectURL(file));
                    }}
                  />
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <h2 className="text-xl font-black">Pilih Ingredient</h2>
                  <p className="text-sm font-semibold text-[#806D6D]">
                    Pilih minimal 3 dan maksimal 6 bahan utama.
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-black ${
                    ingredientValid ? "bg-[#E8F7EB] text-[#28743D]" : "bg-[#FFE5E5] text-[#BD0100]"
                  }`}
                >
                  {selected.length}/6 dipilih
                </span>
              </div>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari bahan, misalnya bawang..."
                className={`${inputClass} mt-5`}
              />
              {selected.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {selected.map((ingredient) => (
                    <button
                      key={ingredient.label}
                      type="button"
                      onClick={() =>
                        setSelected((items) =>
                          items.filter((item) => item.label !== ingredient.label),
                        )
                      }
                      className="flex min-h-10 items-center gap-2 rounded-full bg-[#FFE7E7] px-3 text-sm font-black text-[#850100]"
                    >
                      <span>{ingredient.emoji}</span>
                      {ingredient.label}
                      <span>×</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-4 grid gap-2 md:grid-cols-3">
                {suggestions.slice(0, 9).map((ingredient) => (
                  <button
                    key={ingredient.label}
                    type="button"
                    disabled={selected.length >= 6}
                    onClick={() => setSelected((items) => [...items, ingredient])}
                    className="flex min-h-14 items-center gap-3 rounded-xl border border-[#E8D6D6] px-3 text-left disabled:opacity-35"
                  >
                    <span className="text-2xl">{ingredient.emoji}</span>
                    <span className="text-sm font-black">{ingredient.label}</span>
                    {ingredient.allergen && (
                      <span className="ml-auto size-2.5 rounded-full bg-[#BD0100]" />
                    )}
                  </button>
                ))}
              </div>
              {search && !suggestions.length && (
                <button
                  type="button"
                  onClick={() => setNewIngredientOpen(true)}
                  className="mt-4 min-h-12 rounded-xl bg-[#FFE6E6] px-4 text-sm font-black text-[#BD0100]"
                >
                  + Buat bahan baru
                </button>
              )}
              {!ingredientValid && (
                <p className="mt-4 rounded-xl bg-[#FFF0F0] p-3 text-sm font-bold text-[#A20100]">
                  Pilih 3–6 ingredient agar bisa melanjutkan.
                </p>
              )}
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-black">Periksa Allergen</h2>
              <p className="mt-1 text-sm font-semibold text-[#806D6D]">
                Terisi otomatis dari bahan pilihan dan masih bisa diedit.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {allergenTypes.map((allergen) => {
                  const active = allergens.includes(allergen);
                  return (
                    <button
                      key={allergen}
                      type="button"
                      onClick={() =>
                        setAllergens((items) =>
                          active ? items.filter((item) => item !== allergen) : [...items, allergen],
                        )
                      }
                      className={`min-h-12 rounded-full px-5 text-sm font-black ${
                        active ? "bg-[#BD0100] text-white" : "bg-[#F1E5E5] text-[#725F5F]"
                      }`}
                    >
                      {allergen}
                    </button>
                  );
                })}
              </div>
              {!allergens.length && (
                <p className="mt-4 text-sm font-bold text-[#2F7542]">
                  Tidak ada allergen utama yang terdeteksi.
                </p>
              )}
              <label className="mt-8 flex min-h-16 items-center gap-3 rounded-2xl border-2 border-[#E4CCCC] bg-[#FFF7F7] px-4 font-black">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="size-5 accent-[#BD0100]"
                />
                Sudah dikonfirmasi oleh chef/dapur
              </label>
              {!confirmed && (
                <p className="mt-2 text-xs font-bold text-[#BD0100]">
                  Konfirmasi chef diperlukan sebelum menu dapat diterbitkan.
                </p>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h2 className="text-xl font-black">Ringkasan Menu</h2>
                <Card className="mt-4 p-5">
                  <div className="flex items-center gap-4">
                    <div className="flex size-20 items-center justify-center overflow-hidden rounded-2xl bg-[#FFE4E4] text-4xl">
                      {photo ? (
                        <img src={photo} alt="" className="size-full object-cover" />
                      ) : (
                        menuDraft.emoji
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-black uppercase tracking-wide text-[#BD0100]">
                        {category}
                      </span>
                      <h3 className="text-xl font-black">{menuDraft.name}</h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#725F5F]">
                    {menuDraft.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selected.map((ingredient) => (
                      <span
                        key={ingredient.label}
                        className="rounded-full bg-[#F4E7E7] px-3 py-1 text-xs font-black"
                      >
                        {ingredient.emoji} {ingredient.label}
                      </span>
                    ))}
                  </div>
                  <p className="mt-4 text-sm font-black text-[#A20100]">
                    Allergen: {allergens.join(", ") || "Tidak ada"}
                  </p>
                </Card>
              </div>
              <div>
                <h2 className="text-xl font-black">Lihat sebagai pemain</h2>
                <div className="mt-4 rounded-[28px] border-8 border-[#342727] bg-[#FFF9F9] p-4 shadow-xl">
                  <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-2xl bg-[#FFE4E4] text-7xl">
                    {photo ? (
                      <img src={photo} alt="" className="size-full object-cover" />
                    ) : (
                      menuDraft.emoji
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-[#BD0100] px-2 py-1 text-[9px] font-black text-white">
                      Baru
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-black">{menuDraft.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-[#725F5F]">
                    {menuDraft.description}
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {selected.slice(0, 3).map((ingredient) => (
                      <IngredientTile key={ingredient.label} ingredient={ingredient} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step === 1 ? onClose() : setStep((value) => value - 1))}
            className="min-h-12 rounded-xl px-5 text-sm font-black text-[#765F5F] hover:bg-white"
          >
            {step === 1 ? "Batal" : "Kembali"}
          </button>
          {step < 4 ? (
            <div className="w-40">
              <Button
                onClick={goNext}
                disabled={(step === 1 && !basicValid) || (step === 2 && !ingredientValid)}
              >
                Lanjut
              </Button>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => onSave(menuDraft, "Draft")}
                className="min-h-14 rounded-2xl border-2 border-[#BD0100] px-5 font-black text-[#BD0100]"
              >
                Simpan Draft
              </button>
              <div className="w-40">
                <Button
                  disabled={!confirmed}
                  onClick={() => onSave(menuDraft, "Aktif")}
                  icon="check"
                >
                  Terbitkan
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
      {newIngredientOpen && (
        <NewIngredientModal
          library={library}
          onClose={() => setNewIngredientOpen(false)}
          onSave={(ingredient) => {
            onAddIngredient(ingredient);
            setSelected((items) => [...items, ingredient]);
            setSearch("");
            setNewIngredientOpen(false);
          }}
        />
      )}
    </div>
  );
}

function LegacyIngredientLibrary({
  library,
  records,
  onChange,
}: {
  library: Ingredient[];
  records: AdminMenu[];
  onChange: (library: Ingredient[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"Semua" | "Allergen" | "Non-allergen">("Semua");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient>();
  const usage = (ingredient: Ingredient) =>
    records.filter((menu) => menu.ingredients.some((item) => item.label === ingredient.label))
      .length;
  const filtered = library.filter(
    (ingredient) =>
      ingredient.label.toLowerCase().includes(search.toLowerCase()) &&
      (filter === "Semua" || (filter === "Allergen" ? ingredient.allergen : !ingredient.allergen)),
  );
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari ingredient..."
          className="min-h-12 min-w-72 flex-1 rounded-xl border-2 border-[#E5D3D3] bg-white px-4 font-bold outline-none focus:border-[#BD0100]"
        />
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value as typeof filter)}
          className="min-h-12 rounded-xl border-2 border-[#E5D3D3] bg-white px-4 font-black"
        >
          <option>Semua</option>
          <option>Allergen</option>
          <option>Non-allergen</option>
        </select>
        <button
          type="button"
          onClick={() => {
            setEditing(undefined);
            setModalOpen(true);
          }}
          className="min-h-12 rounded-xl bg-[#BD0100] px-5 font-black text-white shadow-[0_4px_0_#850100]"
        >
          + Tambah Bahan
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((ingredient) => (
          <button
            key={ingredient.label}
            type="button"
            onClick={() => {
              setEditing(ingredient);
              setModalOpen(true);
            }}
            className="flex min-h-20 items-center gap-4 rounded-2xl border border-[#E7D5D5] bg-white p-4 text-left shadow-sm hover:border-[#BD0100]"
          >
            <span className="flex size-12 items-center justify-center rounded-xl bg-[#FFF0F0] text-3xl">
              {ingredient.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-black">{ingredient.label}</span>
              <span className="mt-1 block text-xs font-bold text-[#806D6D]">
                Dipakai di {usage(ingredient)} menu
              </span>
            </span>
            {ingredient.allergen && (
              <span className="rounded-full bg-[#FFE2E2] px-2 py-1 text-[9px] font-black text-[#BD0100]">
                Allergen
              </span>
            )}
          </button>
        ))}
      </div>
      {modalOpen && (
        <NewIngredientModal
          library={library}
          initial={editing}
          usage={editing ? usage(editing) : 0}
          onClose={() => setModalOpen(false)}
          onDelete={
            editing
              ? () => {
                  onChange(library.filter((item) => item.label !== editing.label));
                  setModalOpen(false);
                }
              : undefined
          }
          onSave={(ingredient) => {
            onChange(
              editing
                ? library.map((item) => (item.label === editing.label ? ingredient : item))
                : [...library, ingredient],
            );
            setModalOpen(false);
          }}
        />
      )}
    </>
  );
}

function IngredientFormPanel({
  initial,
  library,
  records,
  onClose,
  onSave,
  onUseExisting,
}: {
  initial?: ManagedIngredient;
  library: ManagedIngredient[];
  records: AdminMenu[];
  onClose: () => void;
  onSave: (ingredient: ManagedIngredient) => void;
  onUseExisting: (ingredient: ManagedIngredient) => void;
}) {
  const [name, setName] = useState(initial?.label || "");
  const [aliases, setAliases] = useState(initial?.aliases || []);
  const [aliasInput, setAliasInput] = useState("");
  const [category, setCategory] = useState<IngredientCategory>(initial?.category || "Bumbu");
  const [image, setImage] = useState(initial?.image || "");
  const [allergens, setAllergens] = useState(initial?.allergenTypes || []);
  const [status, setStatus] = useState<"Aktif" | "Diarsipkan">(initial?.status || "Aktif");
  const [ignoreDuplicate, setIgnoreDuplicate] = useState(false);
  const similar = library.find(
    (ingredient) =>
      ingredient.label !== initial?.label &&
      name.trim().length > 2 &&
      (ingredient.label.toLowerCase().includes(name.toLowerCase()) ||
        ingredient.aliases.some((alias) => alias.toLowerCase().includes(name.toLowerCase()))),
  );
  const usedMenus = initial
    ? records.filter((menu) =>
        menu.ingredients.some((ingredient) => ingredient.label === initial.label),
      )
    : [];
  const previewIngredient: Ingredient = {
    label: name || "Nama bahan",
    emoji: image ? "🖼️" : initial?.emoji || "",
    allergen: allergens.length > 0,
  };
  return (
    <>
      <button
        type="button"
        aria-label="Tutup form bahan"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-[#2D1717]/35"
      />
      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-[#BD0100]">Ingredient</p>
            <h2 className="mt-1 text-2xl font-black">{initial ? "Edit Bahan" : "Tambah Bahan"}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full bg-[#F3E6E6] font-black"
          >
            ×
          </button>
        </div>

        {initial && usedMenus.length > 0 && (
          <div className="mt-5 rounded-xl border border-[#E7B75B] bg-[#FFF8DE] p-4">
            <p className="text-sm font-black text-[#76510B]">
              Bahan ini dipakai di {usedMenus.length} menu. Perubahan berlaku untuk semuanya.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {usedMenus.map((menu) => (
                <span
                  key={menu.id}
                  className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#68480E]"
                >
                  {menu.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <label className="mt-6 block text-sm font-black">
          Nama <span className="text-[#BD0100]">*</span>
          <input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setIgnoreDuplicate(false);
            }}
            placeholder="Contoh: Bawang Bombay"
            className={inputClass}
          />
        </label>
        {!name.trim() && (
          <p className="mt-1 text-xs font-bold text-[#BD0100]">Nama bahan wajib diisi.</p>
        )}

        {similar && !ignoreDuplicate && (
          <div className="mt-3 rounded-xl border border-[#E7B75B] bg-[#FFF8DE] p-4">
            <p className="text-sm font-black text-[#76510B]">
              Mirip dengan: {similar.label}
              {similar.aliases.length ? ` (alias: ${similar.aliases.join(", ")})` : ""}. Gunakan
              yang sudah ada?
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onUseExisting(similar)}
                className="min-h-10 rounded-lg bg-[#BD0100] px-3 text-xs font-black text-white"
              >
                Gunakan yang ada
              </button>
              <button
                type="button"
                onClick={() => setIgnoreDuplicate(true)}
                className="min-h-10 rounded-lg border border-[#C99C43] px-3 text-xs font-black text-[#76510B]"
              >
                Tetap buat baru
              </button>
            </div>
          </div>
        )}

        <div className="mt-5">
          <label className="text-sm font-black" htmlFor="alias-input">
            Nama lain / alias
          </label>
          <div className="mt-2 flex min-h-12 flex-wrap items-center gap-2 rounded-xl border-2 border-[#E8D7D7] p-2">
            {aliases.map((alias) => (
              <button
                key={alias}
                type="button"
                onClick={() => setAliases((items) => items.filter((item) => item !== alias))}
                className="rounded-full bg-[#F2E4E4] px-3 py-1 text-xs font-black"
              >
                {alias} ×
              </button>
            ))}
            <input
              id="alias-input"
              value={aliasInput}
              onChange={(event) => setAliasInput(event.target.value)}
              onKeyDown={(event) => {
                if ((event.key === "Enter" || event.key === ",") && aliasInput.trim()) {
                  event.preventDefault();
                  setAliases((items) => [...items, aliasInput.trim()]);
                  setAliasInput("");
                }
              }}
              placeholder="Ketik lalu Enter"
              className="min-h-8 min-w-36 flex-1 outline-none"
            />
          </div>
        </div>

        <label className="mt-5 block text-sm font-black">
          Kategori
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as IngredientCategory)}
            className={inputClass}
          >
            {["Protein", "Sayur", "Karbo", "Bumbu", "Susu", "Buah", "Topping", "Minuman"].map(
              (option) => (
                <option key={option}>{option}</option>
              ),
            )}
          </select>
        </label>

        <div className="mt-5">
          <p className="text-sm font-black">Gambar bahan</p>
          <label className="mt-2 flex min-h-28 cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed border-[#DCC6C6] p-3">
            {image ? (
              <img src={image} alt="Preview bahan" className="size-20 rounded-xl object-cover" />
            ) : (
              <span className="flex size-20 items-center justify-center rounded-xl bg-[#BD0100] text-3xl font-black text-white">
                {(name || "?").slice(0, 1).toUpperCase()}
              </span>
            )}
            <span>
              <span className="block text-sm font-black">Upload gambar</span>
              <span className="text-xs font-bold text-[#8B7777]">
                Jika kosong, tile huruf dibuat otomatis.
              </span>
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) setImage(URL.createObjectURL(file));
              }}
            />
          </label>
        </div>

        <div className="mt-5">
          <p className="text-sm font-black">Allergen</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAllergens([])}
              className={`min-h-10 rounded-full px-3 text-xs font-black ${
                !allergens.length ? "bg-[#3A7349] text-white" : "bg-[#EEE5E5] text-[#725E5E]"
              }`}
            >
              Tidak ada
            </button>
            {allergenTypes.map((allergen) => {
              const active = allergens.includes(allergen);
              return (
                <button
                  key={allergen}
                  type="button"
                  onClick={() =>
                    setAllergens((items) =>
                      active ? items.filter((item) => item !== allergen) : [...items, allergen],
                    )
                  }
                  className={`min-h-10 rounded-full px-3 text-xs font-black ${
                    active ? "bg-[#BD0100] text-white" : "bg-[#FFE5E5] text-[#9A0100]"
                  }`}
                >
                  {allergen}
                </button>
              );
            })}
          </div>
        </div>

        <label className="mt-5 block text-sm font-black">
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            className={inputClass}
          >
            <option>Aktif</option>
            <option>Diarsipkan</option>
          </select>
        </label>

        <div className="mt-6 rounded-2xl bg-[#FFF5F5] p-4">
          <p className="text-xs font-black uppercase tracking-wide text-[#BD0100]">
            Preview di game pemain
          </p>
          <div className="mt-3 w-28">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-[#F1D8D8] bg-white">
              {image ? (
                <img src={image} alt="" className="size-full object-cover" />
              ) : previewIngredient.emoji ? (
                <span className="text-4xl">{previewIngredient.emoji}</span>
              ) : (
                <span className="flex size-full items-center justify-center bg-[#BD0100] text-4xl font-black text-white">
                  {(name || "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              {allergens.length > 0 && (
                <span className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-[#BD0100] text-[10px] font-black text-white">
                  !
                </span>
              )}
            </div>
            <p className="mt-2 text-center text-xs font-black">{name || "Nama bahan"}</p>
          </div>
        </div>

        <div className="mt-7">
          <Button
            icon="check"
            disabled={!name.trim() || (Boolean(similar) && !ignoreDuplicate)}
            onClick={() =>
              onSave({
                label: name.trim(),
                emoji: image ? "🖼️" : initial?.emoji || "",
                aliases,
                category,
                image,
                allergen: allergens.length > 0,
                allergenType: allergens[0],
                allergenTypes: allergens,
                status,
              })
            }
          >
            {initial ? "Simpan Perubahan" : "Tambah Bahan"}
          </Button>
        </div>
      </aside>
    </>
  );
}

function CsvImportModal({
  onClose,
  onImport,
}: {
  onClose: () => void;
  onImport: (ingredients: ManagedIngredient[]) => void;
}) {
  const [fileReady, setFileReady] = useState(false);
  const preview = [
    ["Daun Bawang", "Sayur", "Aktif", "valid"],
    ["Bawang Putih", "Bumbu", "Aktif", "duplicate"],
    ["Krim", "Susu", "Aktif", "valid"],
    ["", "Protein", "Aktif", "error"],
  ];
  const imported: ManagedIngredient[] = [
    {
      label: "Daun Bawang",
      emoji: "",
      aliases: ["loncang"],
      category: "Sayur",
      status: "Aktif",
      allergen: false,
      allergenTypes: [],
    },
    {
      label: "Krim",
      emoji: "",
      aliases: [],
      category: "Susu",
      status: "Aktif",
      allergen: true,
      allergenType: "Susu",
      allergenTypes: ["Susu"],
    },
  ];
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2D1717]/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[24px] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-[#BD0100]">Impor data</p>
            <h2 className="text-2xl font-black">Impor Ingredient dari CSV</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full bg-[#F3E6E6] font-black"
          >
            ×
          </button>
        </div>
        <a
          href="data:text/csv;charset=utf-8,nama%2Calias%2Ckategori%2Callergen%2Cstatus%0A"
          download="template-ingredient-menumasters.csv"
          className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#FFE7E7] px-4 text-sm font-black text-[#BD0100]"
        >
          ↓ Unduh template CSV
        </a>
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            setFileReady(true);
          }}
          className="mt-4 flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D7BEBE] bg-[#FFF8F8]"
        >
          <span className="text-4xl">📄</span>
          <span className="mt-2 font-black">Tarik file CSV ke sini</span>
          <span className="mt-1 text-sm font-bold text-[#8B7777]">atau klik untuk memilih</span>
          <input type="file" accept=".csv" className="hidden" onChange={() => setFileReady(true)} />
        </label>
        {fileReady && (
          <>
            <div className="mt-5 overflow-hidden rounded-xl border border-[#E7D5D5]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F6EAEA] text-xs uppercase">
                  <tr>
                    <th className="p-3">Nama</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Pemeriksaan</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, index) => (
                    <tr
                      key={`${row[0]}-${index}`}
                      className={
                        row[3] === "duplicate"
                          ? "bg-[#FFF7D6]"
                          : row[3] === "error"
                            ? "bg-[#FFE5E5]"
                            : "bg-white"
                      }
                    >
                      <td className="p-3 font-bold">{row[0] || "Nama kosong"}</td>
                      <td className="p-3">{row[1]}</td>
                      <td className="p-3">{row[2]}</td>
                      <td className="p-3 text-xs font-black">
                        {row[3] === "duplicate"
                          ? "Duplikat"
                          : row[3] === "error"
                            ? "Wajib diperbaiki"
                            : "Siap diimpor"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs font-bold text-[#806B6B]">
              2 siap diimpor · 1 duplikat · 1 error
            </p>
            <div className="mt-5 ml-auto w-44">
              <Button onClick={() => onImport(imported)} icon="check">
                Impor 2 bahan
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MergeIngredientModal({
  source,
  library,
  records,
  onClose,
  onConfirm,
}: {
  source: ManagedIngredient;
  library: ManagedIngredient[];
  records: AdminMenu[];
  onClose: () => void;
  onConfirm: (keep: ManagedIngredient) => void;
}) {
  const [keepLabel, setKeepLabel] = useState("");
  const keep = library.find((ingredient) => ingredient.label === keepLabel);
  const affected = records.filter((menu) =>
    menu.ingredients.some((ingredient) => ingredient.label === source.label),
  );
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2D1717]/50 p-4">
      <div className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl">
        <h2 className="text-2xl font-black">Gabungkan Ingredient</h2>
        <p className="mt-2 text-sm font-semibold text-[#806B6B]">
          Pilih ingredient yang akan dipertahankan. “{source.label}” akan diganti di semua menu.
        </p>
        <label className="mt-5 block text-sm font-black">
          Ingredient yang dipertahankan
          <select
            value={keepLabel}
            onChange={(event) => setKeepLabel(event.target.value)}
            className={inputClass}
          >
            <option value="">Pilih ingredient</option>
            {library
              .filter((ingredient) => ingredient.label !== source.label)
              .map((ingredient) => (
                <option key={ingredient.label}>{ingredient.label}</option>
              ))}
          </select>
        </label>
        <div className="mt-5 rounded-xl bg-[#FFF3F3] p-4">
          <p className="text-sm font-black">Menu terdampak ({affected.length})</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {affected.map((menu) => (
              <span key={menu.id} className="rounded-full bg-white px-3 py-1 text-xs font-bold">
                {menu.name}
              </span>
            ))}
            {!affected.length && <span className="text-xs font-bold">Tidak ada menu.</span>}
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 flex-1 rounded-xl bg-[#EEE5E5] font-black"
          >
            Batal
          </button>
          <div className="flex-1">
            <Button disabled={!keep} onClick={() => keep && onConfirm(keep)} icon="check">
              Gabungkan
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function IngredientLibrary({
  library,
  records,
  onChange,
  onRecordsChange,
  onToast,
}: {
  library: ManagedIngredient[];
  records: AdminMenu[];
  onChange: (library: ManagedIngredient[]) => void;
  onRecordsChange: (records: AdminMenu[]) => void;
  onToast: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [allergenFilter, setAllergenFilter] = useState("Semua");
  const [statusFilter, setStatusFilter] = useState("Aktif");
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedIngredient>();
  const [csvOpen, setCsvOpen] = useState(false);
  const [merging, setMerging] = useState<ManagedIngredient>();
  const [archiving, setArchiving] = useState<ManagedIngredient>();
  const usageMenus = (ingredient: ManagedIngredient) =>
    records.filter((menu) => menu.ingredients.some((item) => item.label === ingredient.label));
  const filtered = library.filter(
    (ingredient) =>
      (ingredient.label.toLowerCase().includes(search.toLowerCase()) ||
        ingredient.aliases.some((alias) => alias.toLowerCase().includes(search.toLowerCase()))) &&
      (category === "Semua" || ingredient.category === category) &&
      (allergenFilter === "Semua" ||
        (allergenFilter === "Dengan allergen" ? ingredient.allergen : !ingredient.allergen)) &&
      (statusFilter === "Semua" || ingredient.status === statusFilter),
  );
  const archiveUsedActive = archiving
    ? usageMenus(archiving).filter((menu) => menu.status === "Aktif")
    : [];

  return (
    <>
      <div className="rounded-2xl border border-[#E7D7D7] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-3">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama atau alias..."
            className="min-h-12 min-w-64 flex-1 rounded-xl border-2 border-[#E5D3D3] px-4 font-bold outline-none focus:border-[#BD0100]"
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="min-h-12 rounded-xl border-2 border-[#E5D3D3] px-3 font-black"
          >
            <option>Semua</option>
            {["Protein", "Sayur", "Karbo", "Bumbu", "Susu", "Buah", "Topping", "Minuman"].map(
              (item) => (
                <option key={item}>{item}</option>
              ),
            )}
          </select>
          <select
            value={allergenFilter}
            onChange={(event) => setAllergenFilter(event.target.value)}
            className="min-h-12 rounded-xl border-2 border-[#E5D3D3] px-3 font-black"
          >
            <option>Semua</option>
            <option>Dengan allergen</option>
            <option>Tanpa allergen</option>
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="min-h-12 rounded-xl border-2 border-[#E5D3D3] px-3 font-black"
          >
            <option>Semua</option>
            <option>Aktif</option>
            <option>Diarsipkan</option>
          </select>
          <button
            type="button"
            onClick={() => setCsvOpen(true)}
            className="min-h-12 rounded-xl border-2 border-[#BD0100] px-4 font-black text-[#BD0100]"
          >
            Impor CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(undefined);
              setPanelOpen(true);
            }}
            className="min-h-12 rounded-xl bg-[#BD0100] px-5 font-black text-white shadow-[0_4px_0_#850100]"
          >
            + Tambah Bahan
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E7D7D7] bg-white shadow-sm">
        <table className="w-full min-w-[1100px] text-left">
          <thead className="bg-[#FFF2F2] text-xs uppercase tracking-wide text-[#796565]">
            <tr>
              {["Ikon", "Nama", "Alias", "Kategori", "Allergen", "Pemakaian", "Status", "Aksi"].map(
                (heading) => (
                  <th key={heading} className="px-4 py-4 font-black">
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE2E2]">
            {filtered.map((ingredient) => {
              const count = usageMenus(ingredient).length;
              return (
                <tr key={ingredient.label} className="hover:bg-[#FFF9F9]">
                  <td className="px-4 py-3">
                    <span className="flex size-11 items-center justify-center overflow-hidden rounded-xl bg-[#FFECEC] text-2xl font-black text-[#BD0100]">
                      {ingredient.image ? (
                        <img src={ingredient.image} alt="" className="size-full object-cover" />
                      ) : (
                        ingredient.emoji || ingredient.label.slice(0, 1).toUpperCase()
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-black">{ingredient.label}</td>
                  <td className="max-w-44 px-4 py-3 text-sm font-semibold text-[#7C6868]">
                    {ingredient.aliases.join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-sm font-bold">{ingredient.category}</td>
                  <td className="px-4 py-3">
                    {ingredient.allergenTypes?.length ? (
                      <div className="flex flex-wrap gap-1">
                        {ingredient.allergenTypes.map((allergen) => (
                          <span
                            key={allergen}
                            className="rounded-full bg-[#FFE2E2] px-2 py-1 text-[9px] font-black text-[#BD0100]"
                          >
                            {allergen}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-[#7A8A7D]">Tidak ada</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm font-bold">Dipakai di {count} menu</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-black ${
                        ingredient.status === "Aktif"
                          ? "bg-[#E7F7EA] text-[#28743D]"
                          : "bg-[#ECE8E8] text-[#766969]"
                      }`}
                    >
                      {ingredient.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(ingredient);
                          setPanelOpen(true);
                        }}
                        className="min-h-9 rounded-lg bg-[#FFE6E6] px-3 text-xs font-black text-[#BD0100]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setMerging(ingredient)}
                        className="min-h-9 rounded-lg bg-[#F0E9E9] px-3 text-xs font-black"
                      >
                        Gabungkan
                      </button>
                      <button
                        type="button"
                        onClick={() => setArchiving(ingredient)}
                        disabled={ingredient.status === "Diarsipkan"}
                        className="min-h-9 rounded-lg px-3 text-xs font-black text-[#796565] disabled:opacity-35"
                      >
                        Arsipkan
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {panelOpen && (
        <IngredientFormPanel
          initial={editing}
          library={library}
          records={records}
          onClose={() => setPanelOpen(false)}
          onUseExisting={(ingredient) => {
            setEditing(ingredient);
            setPanelOpen(false);
            window.setTimeout(() => setPanelOpen(true), 0);
          }}
          onSave={(ingredient) => {
            onChange(
              editing
                ? library.map((item) => (item.label === editing.label ? ingredient : item))
                : [...library, ingredient],
            );
            setPanelOpen(false);
            onToast(editing ? "Bahan berhasil diperbarui" : "Bahan berhasil ditambahkan");
          }}
        />
      )}
      {csvOpen && (
        <CsvImportModal
          onClose={() => setCsvOpen(false)}
          onImport={(ingredients) => {
            onChange([...library, ...ingredients]);
            setCsvOpen(false);
            onToast("2 bahan berhasil diimpor");
          }}
        />
      )}
      {merging && (
        <MergeIngredientModal
          source={merging}
          library={library}
          records={records}
          onClose={() => setMerging(undefined)}
          onConfirm={(keep) => {
            onRecordsChange(
              records.map((menu) => ({
                ...menu,
                ingredients: menu.ingredients.map((ingredient) =>
                  ingredient.label === merging.label ? keep : ingredient,
                ),
              })),
            );
            onChange(library.filter((ingredient) => ingredient.label !== merging.label));
            setMerging(undefined);
            onToast("Ingredient berhasil digabungkan");
          }}
        />
      )}
      {archiving && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2D1717]/50 p-4">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-black">Arsipkan {archiving.label}?</h2>
            {archiveUsedActive.length ? (
              <>
                <p className="mt-3 rounded-xl bg-[#FFE8E8] p-3 text-sm font-black text-[#9A0100]">
                  Bahan tidak dapat diarsipkan karena masih dipakai di menu aktif.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {archiveUsedActive.map((menu) => (
                    <span
                      key={menu.id}
                      className="rounded-full bg-[#F3E7E7] px-3 py-1 text-xs font-bold"
                    >
                      {menu.name}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm font-semibold text-[#796666]">
                Bahan akan disembunyikan dari pilihan menu baru.
              </p>
            )}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setArchiving(undefined)}
                className="min-h-12 flex-1 rounded-xl bg-[#EEE5E5] font-black"
              >
                Batal
              </button>
              {!archiveUsedActive.length && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(
                      library.map((ingredient) =>
                        ingredient.label === archiving.label
                          ? { ...ingredient, status: "Diarsipkan" }
                          : ingredient,
                      ),
                    );
                    setArchiving(undefined);
                    onToast("Bahan berhasil diarsipkan");
                  }}
                  className="min-h-12 flex-1 rounded-xl bg-[#BD0100] font-black text-white"
                >
                  Arsipkan
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AdminScreen({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<"Menu" | "Ingredient" | "Laporan">("Menu");
  const [records, setRecords] = useState<AdminMenu[]>(
    menus.map((menu, index) => ({
      ...menu,
      status: index === 2 ? "Draft" : index === 4 ? "Diarsipkan" : "Aktif",
    })),
  );
  const [library, setLibrary] = useState(initialLibrary);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const draft = editing === null ? null : records[editing];
  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };
  const statusStyle: Record<MenuStatus, string> = {
    Draft: "bg-[#FFF0CF] text-[#8B5B00]",
    Aktif: "bg-[#E8F7EB] text-[#28763D]",
    Diarsipkan: "bg-[#ECE8E8] text-[#766969]",
  };

  return (
    <div className="min-h-dvh bg-[#F6F1F1]">
      <header className="flex min-h-20 items-center justify-between border-b border-[#E8DADA] bg-white px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#BD0100] font-black text-white">
            M
          </div>
          <div>
            <p className="font-black">MenuMaster Admin</p>
            <p className="text-xs font-bold text-[#887373]">Area Manajer</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-11 rounded-xl px-4 text-sm font-black text-[#BD0100] hover:bg-[#FFF0F0]"
        >
          Keluar
        </button>
      </header>
      <main className="mx-auto max-w-7xl p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[#BD0100]">
              Dashboard
            </p>
            <h1 className="mt-1 text-3xl font-black">Kelola pelatihan tim</h1>
          </div>
          <div className="flex rounded-xl bg-[#EADDDD] p-1">
            {(["Menu", "Ingredient", "Laporan"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`min-h-10 rounded-lg px-5 text-sm font-black ${
                  tab === item ? "bg-white text-[#BD0100] shadow-sm" : "text-[#725F5F]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {tab === "Menu" && (
          <>
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setWizardOpen(true)}
                className="min-h-12 rounded-xl bg-[#BD0100] px-5 font-black text-white shadow-[0_4px_0_#850100] active:translate-y-1 active:shadow-none"
              >
                + Tambah Menu
              </button>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#E8DADA] bg-white shadow-sm">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-[#FFF2F2] text-xs uppercase tracking-wide text-[#7B6666]">
                  <tr>
                    {["Nama", "Kategori", "Ingredient", "Allergen", "Status", "Aksi"].map(
                      (heading) => (
                        <th key={heading} className="px-4 py-4 font-black">
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE2E2]">
                  {records.map((menu, index) => (
                    <tr key={`${menu.id}-${index}`} className="hover:bg-[#FFF9F9]">
                      <td className="px-4 py-4 font-black">
                        {menu.emoji} {menu.name}
                        {menu.isNew && menu.status === "Aktif" && (
                          <span className="ml-2 rounded-full bg-[#BD0100] px-2 py-1 text-[9px] uppercase text-white">
                            Baru
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold">{menu.category}</td>
                      <td className="max-w-xs px-4 py-4 text-sm font-semibold text-[#765F5F]">
                        {menu.ingredients.map((item) => item.label).join(", ")}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-[#A20100]">
                        {menu.allergens.join(", ") || "—"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-black ${statusStyle[menu.status]}`}
                        >
                          {menu.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditing(index)}
                            className="min-h-10 rounded-lg bg-[#FFE6E6] px-3 text-xs font-black text-[#BD0100]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setRecords((items) => [
                                ...items,
                                {
                                  ...menu,
                                  id: `${menu.id}-salinan`,
                                  name: `${menu.name} (Salinan)`,
                                  status: "Draft",
                                  isNew: false,
                                },
                              ])
                            }
                            className="min-h-10 rounded-lg bg-[#F0E9E9] px-3 text-xs font-black"
                          >
                            Duplikat
                          </button>
                          <button
                            type="button"
                            disabled={menu.status === "Diarsipkan"}
                            onClick={() =>
                              setRecords((items) =>
                                items.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, status: "Diarsipkan" } : item,
                                ),
                              )
                            }
                            className="min-h-10 rounded-lg px-3 text-xs font-black text-[#806C6C] disabled:opacity-35"
                          >
                            Arsipkan
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Ingredient" && (
          <IngredientLibrary
            library={library}
            records={records}
            onChange={setLibrary}
            onRecordsChange={setRecords}
            onToast={showToast}
          />
        )}

        {tab === "Laporan" && (
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm font-bold text-[#806B6B]">Completion rate minggu ini</p>
              <p className="mt-2 text-4xl font-black text-[#BD0100]">78%</p>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F0DDDD]">
                <div className="h-full w-[78%] rounded-full bg-[#BD0100]" />
              </div>
              <p className="mt-2 text-xs font-bold text-[#2E7A43]">Naik 8% dari minggu lalu</p>
            </Card>
            <Card className="p-5 lg:col-span-2">
              <h2 className="font-black">5 menu paling sering salah</h2>
              <div className="mt-4 space-y-3">
                {[
                  ["Mie Goreng Seafood", 72],
                  ["Es Kopi Susu", 58],
                  ["Nasi Goreng Spesial", 44],
                  ["Es Teh Lemon", 31],
                  ["Gado-Gado", 24],
                ].map(([name, value]) => (
                  <div key={name}>
                    <div className="flex justify-between text-xs font-bold">
                      <span>{name}</span>
                      <span>{value}%</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-[#F0DDDD]">
                      <div
                        className="h-full rounded-full bg-[#BD0100]"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5 lg:col-span-3">
              <h2 className="font-black">Belum bermain dalam 3 hari</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {[
                  ["Andre", "Server", "4 hari"],
                  ["Nisa", "Kasir", "5 hari"],
                  ["Wulan", "GRO", "3 hari"],
                ].map((person) => (
                  <div
                    key={person[0]}
                    className="flex items-center gap-3 rounded-xl bg-[#FFF2F2] p-3"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-[#E9D5D5] font-black text-[#850100]">
                      {person[0][0]}
                    </span>
                    <div>
                      <p className="text-sm font-black">{person[0]}</p>
                      <p className="text-xs font-bold text-[#806B6B]">
                        {person[1]} · {person[2]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </main>

      {wizardOpen && (
        <AddMenuWizard
          library={library}
          onAddIngredient={(ingredient) =>
            setLibrary((items) => [
              ...items,
              {
                ...ingredient,
                aliases: [],
                category: "Bumbu",
                status: "Aktif",
                allergenTypes: ingredient.allergen
                  ? [ingredient.allergenType || ingredient.label]
                  : [],
              },
            ])
          }
          onClose={() => setWizardOpen(false)}
          onSave={(menu, status) => {
            setRecords((items) => [...items, { ...menu, status }]);
            setWizardOpen(false);
            showToast("Menu berhasil ditambahkan");
          }}
        />
      )}

      {draft && (
        <>
          <button
            type="button"
            aria-label="Tutup panel edit"
            onClick={() => setEditing(null)}
            className="fixed inset-0 z-40 bg-[#2D1717]/35"
          />
          <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-[#BD0100]">
                  Edit menu
                </p>
                <h2 className="mt-1 text-2xl font-black">{draft.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex size-11 items-center justify-center rounded-full bg-[#F4E7E7] font-black"
              >
                ×
              </button>
            </div>
            {draft.status === "Aktif" && (
              <div className="mt-5 rounded-xl border border-[#E7B75B] bg-[#FFF8DE] p-3 text-sm font-black text-[#79520B]">
                Perubahan akan langsung terlihat oleh staff
              </div>
            )}
            <label className="mt-6 block text-sm font-black">
              Nama menu
              <input
                value={draft.name}
                onChange={(event) =>
                  setRecords((items) =>
                    items.map((item, index) =>
                      index === editing ? { ...item, name: event.target.value } : item,
                    ),
                  )
                }
                className={inputClass}
              />
            </label>
            <h3 className="mt-6 font-black">Ingredient</h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {library.map((ingredient) => {
                const active = draft.ingredients.some((item) => item.label === ingredient.label);
                return (
                  <button
                    key={ingredient.label}
                    type="button"
                    onClick={() =>
                      setRecords((items) =>
                        items.map((item, index) =>
                          index === editing
                            ? {
                                ...item,
                                ingredients: active
                                  ? item.ingredients.filter(
                                      (value) => value.label !== ingredient.label,
                                    )
                                  : [...item.ingredients, ingredient],
                              }
                            : item,
                        ),
                      )
                    }
                    className={`min-h-20 rounded-xl border-2 p-2 ${
                      active ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#E8D8D8]"
                    }`}
                  >
                    <span className="block text-2xl">{ingredient.emoji}</span>
                    <span className="text-[10px] font-black">{ingredient.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-7">
              <Button
                icon="check"
                onClick={() => {
                  setEditing(null);
                  showToast("Perubahan menu disimpan");
                }}
              >
                Simpan perubahan
              </Button>
            </div>
          </aside>
        </>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[#23743B] px-5 py-3 text-sm font-black text-white shadow-xl"
        >
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
