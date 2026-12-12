import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type TouchEvent,
} from "react";
import {
  BottomNav,
  Button,
  Card,
  Icon,
  IngredientTile,
  MenuMascot,
  type Ingredient,
  type NavItem,
} from "./components/menu-ui";
import {
  LoginScreen,
  MissionFlow,
  RankingScreen,
  ResultScreen,
  type MissionResult,
} from "./components/flows";
import { distractors, menus, type MenuItem } from "./data/menus";

type View = "home" | "learn" | "detail" | "practice" | "mission" | "result" | "ranking";
type AnswerState = "idle" | "correct" | "wrong";
const AdminScreen = lazy(() =>
  import("./components/admin").then((module) => ({ default: module.AdminScreen })),
);

const navigation: NavItem[] = [
  { label: "Beranda", icon: "home" },
  { label: "Belajar", icon: "book" },
  { label: "Latihan", icon: "target" },
  { label: "Peringkat", icon: "trophy" },
];

function PhotoPlaceholder({ menu, large = false }: { menu: MenuItem; large?: boolean }) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${
        large ? "h-52 rounded-[28px]" : "h-28 rounded-2xl"
      }`}
      style={{ backgroundColor: menu.accent }}
      role="img"
      aria-label={`Foto ${menu.name}`}
    >
      <div className="absolute -right-5 -top-8 size-24 rounded-full bg-white/35" />
      <div className="absolute -bottom-9 -left-5 size-24 rounded-full bg-[#BD0100]/8" />
      <span className={large ? "text-8xl" : "text-6xl"} aria-hidden="true">
        {menu.emoji}
      </span>
      <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-extrabold text-[#7D0000] shadow-sm">
        Foto menu
      </span>
    </div>
  );
}

function ProgressRing() {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative size-28 shrink-0">
      <svg className="-rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#FFDADA" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#BD0100"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * 0.4}
          strokeLinecap="round"
          strokeWidth="9"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <strong className="text-2xl font-black text-[#BD0100]">3/5</strong>
        <span className="text-[9px] font-extrabold uppercase tracking-wide text-[#7A6666]">
          Dikuasai
        </span>
      </div>
    </div>
  );
}

function HomeScreen({ onStart }: { onStart: () => void }) {
  const weakest = [...menus].sort((a, b) => a.mastery - b.mastery).slice(0, 2);
  return (
    <>
      <header className="relative flex items-center justify-between px-5 pb-5 pt-[max(22px,env(safe-area-inset-top))]">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#BD0100]">
            MenuMaster
          </p>
          <h1 className="mt-1 text-[27px] font-black leading-tight text-[#2D2020]">Halo, Rina!</h1>
          <p className="mt-1 text-sm font-semibold text-[#756666]">Siap asah ingatan hari ini?</p>
        </div>
        <div className="relative flex size-16 items-center justify-center rounded-2xl bg-[#FFE9E9] shadow-[0_6px_18px_rgba(189,1,0,0.16)]">
          <MenuMascot className="size-[70px] translate-y-1" />
        </div>
      </header>

      <main className="relative space-y-4 px-4 pb-28">
        <Card className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#FFE7E7] text-[#BD0100]">
              <Icon name="flame" className="size-7 fill-[#BD0100]/15" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#7F6C6C]">Runtunan belajarmu</p>
              <p className="text-xl font-black text-[#382727]">4 hari</p>
            </div>
          </div>
          <span className="rounded-full bg-[#FFF0F0] px-3 py-1.5 text-xs font-extrabold text-[#BD0100]">
            Terbaik: 7
          </span>
        </Card>

        <Card className="relative overflow-hidden border-0 bg-[#BD0100] p-5 text-white shadow-[0_12px_30px_rgba(189,1,0,0.25)]">
          <div className="pointer-events-none absolute -right-8 -top-12 size-36 rounded-full bg-white/10" />
          <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#FFDADA]">
            Misi Hari Ini
          </span>
          <h2 className="mt-2 max-w-[220px] text-[25px] font-black leading-tight">
            Seberapa hafal kamu?
          </h2>
          <div className="mt-3 flex items-center gap-2 text-sm font-bold text-white/85">
            <span>5 soal</span>
            <span aria-hidden="true">·</span>
            <span>±4 menit</span>
          </div>
          <MenuMascot className="absolute right-3 top-2 size-24" />
          <div className="mt-5 w-36">
            <Button variant="inverted" onClick={onStart}>
              Mulai
            </Button>
          </div>
        </Card>

        <Card className="flex items-center gap-5 p-4.5">
          <ProgressRing />
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#BD0100]">
              Progresmu
            </p>
            <h2 className="mt-1 text-xl font-black leading-tight text-[#382727]">Menu dikuasai</h2>
            <p className="mt-1 text-sm font-semibold leading-snug text-[#7B6A6A]">
              Sedikit lagi, lanjutkan!
            </p>
          </div>
        </Card>

        <section>
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-lg font-black text-[#382727]">Menu terlemahmu</h2>
            <span className="text-xs font-bold text-[#8B7777]">Perlu diulang</span>
          </div>
          <div className="space-y-2.5">
            {weakest.map((menu) => {
              const percentage = menu.mastery * 20;
              return (
                <Card key={menu.id} className="flex items-center gap-3 p-3">
                  <div
                    className="flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl"
                    style={{ backgroundColor: menu.accent }}
                  >
                    {menu.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-extrabold text-[#382727]">{menu.name}</p>
                      <span className="text-xs font-black text-[#BD0100]">{percentage}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F2DEDE]">
                      <div
                        className="h-full rounded-full bg-[#BD0100]"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}

function MasteryDots({ value }: { value: number }) {
  return (
    <div className="flex gap-1" aria-label={`Penguasaan ${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((dot) => (
        <span
          key={dot}
          className={`size-2 rounded-full ${dot <= value ? "bg-[#BD0100]" : "bg-[#E8D4D4]"}`}
        />
      ))}
    </div>
  );
}

function LearnScreen({ onOpen }: { onOpen: (index: number) => void }) {
  const [category, setCategory] = useState<"Semua" | "Makanan" | "Minuman">("Semua");
  const filtered = menus.filter((menu) => category === "Semua" || menu.category === category);
  return (
    <>
      <header className="px-5 pb-4 pt-[max(24px,env(safe-area-inset-top))]">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#BD0100]">
          Kenali menumu
        </p>
        <h1 className="mt-1 text-[28px] font-black text-[#2D2020]">Belajar</h1>
      </header>
      <main className="pb-28">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4">
          {(["Semua", "Makanan", "Minuman"] as const).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setCategory(chip)}
              className={`min-h-12 shrink-0 rounded-full px-5 text-sm font-extrabold transition-colors ${
                category === chip
                  ? "bg-[#BD0100] text-white"
                  : "border border-[#EDD4D4] bg-white text-[#6F5B5B]"
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 px-4">
          {filtered.map((menu) => {
            const index = menus.findIndex((item) => item.id === menu.id);
            return (
              <button
                key={menu.id}
                type="button"
                onClick={() => onOpen(index)}
                className="rounded-[22px] border border-[#F1D8D8] bg-white p-2.5 text-left shadow-[0_7px_22px_rgba(99,0,0,0.07)] transition-transform active:scale-[0.98]"
              >
                <div className="relative">
                  <PhotoPlaceholder menu={menu} />
                  {menu.isNew && (
                    <span className="absolute left-2 top-2 rounded-full bg-[#BD0100] px-2.5 py-1 text-[9px] font-black uppercase tracking-wide text-white shadow-sm">
                      Baru
                    </span>
                  )}
                </div>
                <p className="mt-3 min-h-10 text-sm font-black leading-tight text-[#382727]">
                  {menu.name}
                </p>
                <div className="mt-2 flex items-center justify-between pb-1">
                  <MasteryDots value={menu.mastery} />
                  <span className="text-[10px] font-bold text-[#897777]">{menu.mastery}/5</span>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </>
  );
}

function MenuDetail({
  index,
  onBack,
  onMove,
  onPractice,
}: {
  index: number;
  onBack: () => void;
  onMove: (next: number) => void;
  onPractice: () => void;
}) {
  const menu = menus[index];
  const touchStart = useRef(0);
  const onTouchStart = (event: TouchEvent) => {
    touchStart.current = event.touches[0].clientX;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 55) {
      onMove((index + (distance < 0 ? 1 : -1) + menus.length) % menus.length);
    }
  };
  return (
    <main
      className="relative px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-12 items-center gap-2 rounded-full bg-white px-4 text-sm font-extrabold text-[#5D4848] shadow-sm"
        >
          <span className="rotate-180">
            <Icon name="arrow" className="size-5" />
          </span>
          Kembali
        </button>
        <span className="rounded-full bg-[#FFE8E8] px-3 py-2 text-xs font-extrabold text-[#BD0100]">
          {index + 1} / {menus.length}
        </span>
      </div>
      <PhotoPlaceholder menu={menu} large />
      <div className="px-1">
        <div className="mt-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#BD0100]">
              {menu.category}
            </p>
            <h1 className="mt-1 text-[27px] font-black leading-tight text-[#2D2020]">
              {menu.name}
            </h1>
          </div>
          <MasteryDots value={menu.mastery} />
        </div>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-[#6F5D5D]">
          {menu.description}
        </p>
      </div>
      <section className="mt-6">
        <h2 className="mb-3 px-1 text-lg font-black text-[#382727]">Bahan utama</h2>
        <div className="grid grid-cols-3 gap-3">
          {menu.ingredients.map((ingredient) => (
            <IngredientTile key={ingredient.label} ingredient={ingredient} />
          ))}
        </div>
      </section>
      <section className="mt-6 rounded-[22px] border border-[#E8AFAF] bg-[#FFF0F0] p-4">
        <div className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#BD0100] text-white">
            <Icon name="warning" className="size-5" />
          </span>
          <div>
            <h2 className="font-black text-[#8A0100]">Peringatan alergen</h2>
            <p className="mt-1 text-sm font-semibold text-[#7B4B4B]">
              {menu.allergens.length ? menu.allergens.join(" · ") : "Tidak ada alergen utama."}
            </p>
          </div>
        </div>
      </section>
      <p className="my-4 text-center text-xs font-bold text-[#9A8585]">Geser untuk menu lain</p>
      <Button onClick={onPractice} icon="target">
        Latihan menu ini
      </Button>
    </main>
  );
}

function PracticeScreen({
  menu,
  onExit,
  onContinue,
  missionStep,
}: {
  menu: MenuItem;
  onExit: () => void;
  onContinue: () => void;
  missionStep?: { current: number; total: number };
}) {
  const [selected, setSelected] = useState<Ingredient[]>([]);
  const [answer, setAnswer] = useState<AnswerState>("idle");
  const [time, setTime] = useState(30);
  const [hintCount, setHintCount] = useState(0);
  const correctLabels = useMemo(() => menu.ingredients.map((item) => item.label), [menu]);
  const tray = useMemo(() => {
    const requiredDistractors = menu.ingredients.length <= 4 ? 4 : 3;
    return [...menu.ingredients, ...distractors.slice(0, requiredDistractors)].sort((a, b) =>
      a.label.localeCompare(b.label),
    );
  }, [menu]);

  useEffect(() => {
    setSelected([]);
    setAnswer("idle");
    setTime(30);
    setHintCount(0);
  }, [menu]);

  useEffect(() => {
    if (answer !== "idle" || time <= 0) return;
    const timer = window.setInterval(() => setTime((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [answer, time]);

  useEffect(() => {
    if (time === 0 && answer === "idle") setAnswer("wrong");
  }, [time, answer]);

  const addIngredient = (ingredient: Ingredient) => {
    if (
      answer !== "idle" ||
      selected.some((item) => item.label === ingredient.label) ||
      selected.length >= menu.ingredients.length
    )
      return;
    setSelected((items) => [...items, ingredient]);
  };
  const removeIngredient = (label: string) => {
    if (answer === "idle") {
      setSelected((items) => items.filter((item) => item.label !== label));
    }
  };
  const useHint = () => {
    const missing = menu.ingredients.find(
      (ingredient) => !selected.some((item) => item.label === ingredient.label),
    );
    if (missing && answer === "idle") {
      addIngredient(missing);
      setHintCount((value) => value + 1);
    }
  };
  const checkAnswer = () => {
    const isCorrect =
      selected.length === correctLabels.length &&
      selected.every((item) => correctLabels.includes(item.label));
    setAnswer(isCorrect ? "correct" : "wrong");
  };
  const wrongLabels = selected
    .filter((item) => !correctLabels.includes(item.label))
    .map((item) => item.label);
  const missingLabels = correctLabels.filter(
    (label) => !selected.some((item) => item.label === label),
  );

  return (
    <main className="relative min-h-dvh overflow-hidden pb-6 pt-[max(14px,env(safe-area-inset-top))]">
      {answer === "correct" && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-around text-2xl">
          {["◆", "●", "★", "■", "●"].map((shape, i) => (
            <span
              key={`${shape}-${i}`}
              className="animate-confetti text-[#BD0100]"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              {shape}
            </span>
          ))}
        </div>
      )}
      <div className="px-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="flex size-12 items-center justify-center rounded-full bg-white text-[#5D4848] shadow-sm"
            aria-label="Keluar latihan"
          >
            <span className="rotate-180">
              <Icon name="arrow" className="size-5" />
            </span>
          </button>
          <div className="flex items-center gap-2 text-sm font-black text-[#BD0100]">
            <Icon name="clock" className="size-5" />
            00:{String(time).padStart(2, "0")}
          </div>
          <span className="rounded-full bg-[#FFE8E8] px-3 py-2 text-xs font-extrabold text-[#BD0100]">
            {Math.max(0, 100 - hintCount * 20)} poin
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#F0DADA]">
          <div
            className={`h-full rounded-full transition-[width] duration-1000 ${
              time <= 8 ? "bg-[#BD0100]" : "bg-[#E85655]"
            }`}
            style={{ width: `${(time / 30) * 100}%` }}
          />
        </div>
      </div>

      <div className="mt-4 px-4 text-center">
        <div className="flex items-center justify-center gap-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#BD0100]">
            Susun Resep
          </p>
          {missionStep && (
            <span className="rounded-full bg-[#FFE6E6] px-2 py-1 text-[10px] font-black text-[#BD0100]">
              Soal {missionStep.current}/{missionStep.total}
            </span>
          )}
        </div>
        <h1 className="mt-1 text-[24px] font-black text-[#2D2020]">{menu.name}</h1>
        <div
          className="mx-auto mt-2 flex h-20 w-28 items-center justify-center rounded-2xl text-5xl"
          style={{ backgroundColor: menu.accent }}
        >
          {menu.emoji}
        </div>
      </div>

      <section
        className={`mx-4 mt-4 rounded-[34px] border-4 border-dashed p-4 transition-colors ${
          menu.category === "Minuman"
            ? "border-[#E7B7B7] bg-[#FFF7F7]"
            : "border-[#E4CACA] bg-white"
        }`}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const label = event.dataTransfer.getData("text/plain");
          const ingredient = tray.find((item) => item.label === label);
          if (ingredient) addIngredient(ingredient);
        }}
      >
        <div className="mb-3 flex items-center justify-center gap-2 text-xs font-extrabold text-[#806B6B]">
          <span className={`text-2xl ${menu.category === "Minuman" ? "" : "rotate-12"}`}>
            {menu.category === "Minuman" ? "🥛" : "🍽️"}
          </span>
          {menu.category === "Minuman" ? "Isi gelasnya" : "Isi piringnya"}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: menu.ingredients.length }).map((_, slot) => {
            const ingredient = selected[slot];
            const isWrong = ingredient && wrongLabels.includes(ingredient.label);
            return (
              <button
                type="button"
                key={slot}
                onClick={() => ingredient && removeIngredient(ingredient.label)}
                className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 text-center transition-all ${
                  ingredient
                    ? isWrong && answer === "wrong"
                      ? "animate-shake border-[#BD0100] bg-[#FFE1E1]"
                      : answer === "correct"
                        ? "glow-success border-[#42A85D] bg-[#E6F7EA]"
                        : "border-[#E9C9C9] bg-[#FFF2F2]"
                    : "border-dashed border-[#E2CDCD] bg-[#FAF7F7]"
                }`}
              >
                {ingredient ? (
                  <>
                    <span className="text-2xl">{ingredient.emoji}</span>
                    <span className="mt-0.5 text-[10px] font-extrabold text-[#4A3535]">
                      {ingredient.label}
                    </span>
                  </>
                ) : (
                  <span className="text-xl font-black text-[#D9C4C4]">+</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {answer === "idle" ? (
        <>
          <section className="mt-4">
            <div className="mb-2 flex items-center justify-between px-5">
              <h2 className="text-sm font-black text-[#4A3737]">Pilih bahan</h2>
              <button
                type="button"
                onClick={useHint}
                disabled={selected.length >= menu.ingredients.length}
                className="min-h-10 rounded-full bg-[#FFE5E5] px-4 text-xs font-extrabold text-[#BD0100] disabled:opacity-40"
              >
                Petunjuk −20
              </button>
            </div>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 pb-3">
              {tray.map((ingredient) => {
                const used = selected.some((item) => item.label === ingredient.label);
                return (
                  <button
                    key={ingredient.label}
                    type="button"
                    draggable={!used}
                    onDragStart={(event: DragEvent<HTMLButtonElement>) =>
                      event.dataTransfer.setData("text/plain", ingredient.label)
                    }
                    disabled={used}
                    onClick={() => addIngredient(ingredient)}
                    className="relative flex min-h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-2xl border border-[#ECD3D3] bg-white px-1 shadow-sm transition-transform active:scale-95 disabled:opacity-25"
                  >
                    <span className="text-2xl">{ingredient.emoji}</span>
                    <span className="mt-1 line-clamp-2 text-center text-[10px] font-extrabold leading-tight text-[#4B3838]">
                      {ingredient.label}
                    </span>
                    {ingredient.allergen && (
                      <span className="absolute right-1 top-1 size-2.5 rounded-full bg-[#BD0100]" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
          <div className="px-4">
            <Button onClick={checkAnswer} disabled={selected.length === 0} icon="check">
              Cek Jawaban
            </Button>
          </div>
        </>
      ) : (
        <section
          className={`mx-4 mt-4 rounded-[24px] border p-4 ${
            answer === "correct" ? "border-[#A8DDB3] bg-[#EDFAF0]" : "border-[#E7A9A9] bg-[#FFF0F0]"
          }`}
          role="status"
        >
          <div className="flex items-center gap-3">
            <span
              className={`flex size-11 items-center justify-center rounded-full text-white ${
                answer === "correct" ? "bg-[#42A85D]" : "bg-[#BD0100]"
              }`}
            >
              <Icon name={answer === "correct" ? "check" : "warning"} className="size-6" />
            </span>
            <div>
              <h2
                className={`text-xl font-black ${
                  answer === "correct" ? "text-[#22743A]" : "text-[#920100]"
                }`}
              >
                {answer === "correct" ? "Benar!" : "Coba lagi"}
              </h2>
              <p className="text-sm font-semibold text-[#695858]">
                {answer === "correct" ? "Resepnya pas banget." : "Ini susunan yang benar:"}
              </p>
            </div>
          </div>
          {answer === "wrong" && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {menu.ingredients.map((ingredient) => (
                <span
                  key={ingredient.label}
                  className={`rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#7D0100] ${
                    missingLabels.includes(ingredient.label)
                      ? "animate-pulse ring-2 ring-[#BD0100]/30"
                      : ""
                  }`}
                >
                  {ingredient.emoji} {ingredient.label}
                </span>
              ))}
            </div>
          )}
          <div className="mt-4">
            <Button onClick={onContinue}>
              {missionStep && missionStep.current < missionStep.total ? "Lanjut" : "Selesai"}
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState<"none" | "staff" | "manager">("none");
  const [view, setView] = useState<View>("home");
  const [activeTab, setActiveTab] = useState("Beranda");
  const [menuIndex, setMenuIndex] = useState(0);
  const [result, setResult] = useState<MissionResult | null>(null);
  const [retryIds, setRetryIds] = useState<string[] | undefined>();

  const openPractice = (index = menuIndex) => {
    setMenuIndex(index);
    setActiveTab("Latihan");
    setView("practice");
  };
  const handleNavigation = (label: string) => {
    setActiveTab(label);
    if (label === "Beranda") setView("home");
    if (label === "Belajar") setView("learn");
    if (label === "Latihan") openPractice(0);
    if (label === "Peringkat") setView("ranking");
  };

  if (session === "none") {
    return (
      <LoginScreen onStaff={() => setSession("staff")} onManager={() => setSession("manager")} />
    );
  }
  if (session === "manager") {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-[#F6F1F1] font-black text-[#BD0100]">
            Menyiapkan Area Manajer...
          </div>
        }
      >
        <AdminScreen onLogout={() => setSession("none")} />
      </Suspense>
    );
  }

  const showNavigation = view === "home" || view === "learn" || view === "ranking";
  return (
    <div className="min-h-dvh bg-[#F3E6E6] sm:py-6">
      <div className="relative mx-auto min-h-dvh max-w-[430px] overflow-hidden bg-[#FFF9F9] sm:min-h-[844px] sm:rounded-[32px] sm:shadow-[0_24px_70px_rgba(100,0,0,0.16)]">
        <div key={view} className="animate-page">
          {view === "home" && (
            <HomeScreen
              onStart={() => {
                setRetryIds(undefined);
                setView("mission");
              }}
            />
          )}
          {view === "learn" && (
            <LearnScreen
              onOpen={(index) => {
                setMenuIndex(index);
                setView("detail");
              }}
            />
          )}
          {view === "detail" && (
            <MenuDetail
              index={menuIndex}
              onBack={() => setView("learn")}
              onMove={setMenuIndex}
              onPractice={() => openPractice(menuIndex)}
            />
          )}
          {view === "practice" && (
            <PracticeScreen
              menu={menus[menuIndex]}
              onExit={() => {
                setActiveTab("Belajar");
                setView("learn");
              }}
              onContinue={() => {
                setActiveTab("Belajar");
                setView("learn");
              }}
            />
          )}
          {view === "mission" && (
            <MissionFlow
              onlyMenuIds={retryIds}
              onQuit={() => {
                setRetryIds(undefined);
                setActiveTab("Beranda");
                setView("home");
              }}
              onFinish={(missionResult) => {
                setResult(missionResult);
                setView("result");
              }}
            />
          )}
          {view === "result" && result && (
            <ResultScreen
              result={result}
              onRetry={() => {
                setRetryIds(result.missedIds);
                setView("mission");
              }}
              onHome={() => {
                setRetryIds(undefined);
                setActiveTab("Beranda");
                setView("home");
              }}
            />
          )}
          {view === "ranking" && <RankingScreen />}
        </div>
        {showNavigation && (
          <BottomNav items={navigation} active={activeTab} onChange={handleNavigation} />
        )}
      </div>
    </div>
  );
}
