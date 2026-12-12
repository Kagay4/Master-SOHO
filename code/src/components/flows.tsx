import { useEffect, useMemo, useState } from "react";
import { Button, Card, Icon, IngredientTile, MenuMascot, type Ingredient } from "./menu-ui";
import { distractors, menus, type MenuItem } from "../data/menus";

export type MissionResult = {
  score: number;
  correct: number;
  total: number;
  missedIds: string[];
};

type MissionMode = "recipe" | "guess" | "intruder";
type MissionQuestion = { mode: MissionMode; menuIndex: number };
type Feedback = "idle" | "correct" | "wrong";

const missionQuestions: MissionQuestion[] = [
  { mode: "recipe", menuIndex: 0 },
  { mode: "guess", menuIndex: 1 },
  { mode: "intruder", menuIndex: 2 },
  { mode: "guess", menuIndex: 3 },
  { mode: "recipe", menuIndex: 4 },
];

function MenuPhoto({ menu, compact = false }: { menu: MenuItem; compact?: boolean }) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-2xl ${
        compact ? "h-20" : "h-28"
      }`}
      style={{ backgroundColor: menu.accent }}
    >
      <span className={compact ? "text-4xl" : "text-6xl"}>{menu.emoji}</span>
      <span className="absolute bottom-1.5 right-1.5 rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-black text-[#850100]">
        Foto
      </span>
    </div>
  );
}

export function LoginScreen({
  onStaff,
  onManager,
}: {
  onStaff: () => void;
  onManager: () => void;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F3E6E6] p-4">
      <main className="w-full max-w-[390px] overflow-hidden rounded-[32px] bg-white p-6 shadow-[0_24px_70px_rgba(100,0,0,0.16)]">
        <div className="mx-auto flex size-28 items-center justify-center rounded-[30px] bg-[#FFE7E7]">
          <MenuMascot className="size-32 translate-y-2" />
        </div>
        <div className="mt-5 text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#BD0100]">
            MenuMaster
          </p>
          <h1 className="mt-2 text-3xl font-black text-[#302020]">Siap belajar?</h1>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-[#796666]">
            Masuk dan lanjutkan latihan menu harianmu.
          </p>
        </div>
        <label className="mt-7 block text-xs font-extrabold text-[#5E4949]" htmlFor="staff-id">
          ID staf
        </label>
        <input
          id="staff-id"
          defaultValue="MM-024"
          className="mt-2 min-h-14 w-full rounded-2xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]"
        />
        <div className="mt-4">
          <Button onClick={onStaff}>Masuk sebagai Staf</Button>
        </div>
        <button
          type="button"
          onClick={onManager}
          className="mt-4 min-h-12 w-full rounded-xl text-sm font-extrabold text-[#8A0100] hover:bg-[#FFF0F0]"
        >
          Masuk ke Area Manajer
        </button>
      </main>
    </div>
  );
}

function MissionTop({
  current,
  total,
  time,
  onQuit,
}: {
  current: number;
  total: number;
  time: number;
  onQuit: () => void;
}) {
  return (
    <header className="px-4 pt-[max(14px,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onQuit}
          className="flex size-12 items-center justify-center rounded-full bg-white text-[#6D5757] shadow-sm"
          aria-label="Keluar misi"
        >
          <span className="rotate-180">
            <Icon name="arrow" className="size-5" />
          </span>
        </button>
        <div className="text-center">
          <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#927C7C]">
            Misi harian
          </p>
          <p className="text-sm font-black text-[#BD0100]">
            Soal {current} dari {total}
          </p>
        </div>
        <div className="flex min-w-12 items-center gap-1 text-sm font-black text-[#BD0100]">
          <Icon name="clock" className="size-4" />
          {time}
        </div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EEDADA]">
        <div
          className="h-full rounded-full bg-[#BD0100] transition-[width] duration-500"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#F3E6E6]">
        <div
          className={`h-full transition-[width] duration-1000 ${
            time <= 8 ? "bg-[#BD0100]" : "bg-[#E76867]"
          }`}
          style={{ width: `${(time / 30) * 100}%` }}
        />
      </div>
    </header>
  );
}

function FeedbackPanel({
  feedback,
  explanation,
  onContinue,
  isLast,
}: {
  feedback: Exclude<Feedback, "idle">;
  explanation: string;
  onContinue: () => void;
  isLast: boolean;
}) {
  const correct = feedback === "correct";
  return (
    <section
      className={`mx-4 mt-4 rounded-[24px] border p-4 ${
        correct ? "border-[#A8DDB3] bg-[#EDFAF0]" : "border-[#E7A9A9] bg-[#FFF0F0]"
      }`}
      role="status"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-full text-white ${
            correct ? "bg-[#42A85D]" : "bg-[#BD0100]"
          }`}
        >
          <Icon name={correct ? "check" : "warning"} className="size-6" />
        </span>
        <div>
          <h2 className={`text-xl font-black ${correct ? "text-[#22743A]" : "text-[#920100]"}`}>
            {correct ? "Benar!" : "Coba lagi"}
          </h2>
          <p className="text-sm font-semibold leading-snug text-[#695858]">{explanation}</p>
        </div>
      </div>
      <div className="mt-4">
        <Button onClick={onContinue}>{isLast ? "Lihat Hasil" : "Lanjut"}</Button>
      </div>
    </section>
  );
}

export function MissionFlow({
  onFinish,
  onQuit,
  onlyMenuIds,
}: {
  onFinish: (result: MissionResult) => void;
  onQuit: () => void;
  onlyMenuIds?: string[];
}) {
  const questions = useMemo(() => {
    const filtered = onlyMenuIds?.length
      ? missionQuestions.filter((question) => onlyMenuIds.includes(menus[question.menuIndex].id))
      : missionQuestions;
    return filtered.length ? filtered : missionQuestions;
  }, [onlyMenuIds]);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>("idle");
  const [time, setTime] = useState(30);
  const [selected, setSelected] = useState<Ingredient[]>([]);
  const [picked, setPicked] = useState("");
  const [hintCount, setHintCount] = useState(0);
  const [results, setResults] = useState<{ correct: boolean; score: number; id: string }[]>([]);
  const [quitOpen, setQuitOpen] = useState(false);
  const question = questions[index];
  const menu = menus[question.menuIndex];
  const correctLabels = menu.ingredients.map((item) => item.label);
  const intruder = distractors[(question.menuIndex + 1) % distractors.length];

  useEffect(() => {
    if (feedback !== "idle" || time <= 0 || quitOpen) return;
    const timer = window.setInterval(() => setTime((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [feedback, time, quitOpen]);

  useEffect(() => {
    if (time === 0 && feedback === "idle") setFeedback("wrong");
  }, [time, feedback]);

  const resetQuestion = () => {
    setFeedback("idle");
    setTime(30);
    setSelected([]);
    setPicked("");
    setHintCount(0);
  };
  const answerNow = (correct: boolean, value: string) => {
    if (feedback !== "idle") return;
    setPicked(value);
    setFeedback(correct ? "correct" : "wrong");
  };
  const continueMission = () => {
    const correct = feedback === "correct";
    const nextResults = [
      ...results,
      {
        correct,
        score: correct ? Math.max(20, 100 - hintCount * 20) : 0,
        id: menu.id,
      },
    ];
    setResults(nextResults);
    if (index === questions.length - 1) {
      onFinish({
        score: nextResults.reduce((sum, result) => sum + result.score, 0),
        correct: nextResults.filter((result) => result.correct).length,
        total: questions.length,
        missedIds: nextResults.filter((result) => !result.correct).map((result) => result.id),
      });
      return;
    }
    setIndex((value) => value + 1);
    resetQuestion();
  };

  const recipeTray = [
    ...menu.ingredients,
    ...distractors.slice(0, menu.ingredients.length < 5 ? 4 : 3),
  ]
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(0, 10);
  const guessOptions = [
    question.menuIndex,
    (question.menuIndex + 1) % menus.length,
    (question.menuIndex + 2) % menus.length,
    (question.menuIndex + 3) % menus.length,
  ].sort((a, b) => menus[a].name.localeCompare(menus[b].name));

  const explanation =
    question.mode === "intruder"
      ? feedback === "correct"
        ? `${intruder.label} bukan bahan ${menu.name}.`
        : `${picked || intruder.label} kurang tepat. Penyusupnya adalah ${intruder.label}.`
      : question.mode === "guess"
        ? feedback === "correct"
          ? `Bahan-bahan itu memang milik ${menu.name}.`
          : `Jawaban yang benar adalah ${menu.name}.`
        : feedback === "correct"
          ? "Semua bahan utama sudah pas."
          : `Resep benar: ${correctLabels.join(", ")}.`;

  return (
    <main className="relative min-h-dvh pb-6">
      {feedback === "correct" && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-around text-xl text-[#BD0100]">
          {["◆", "●", "★", "■", "●"].map((shape, shapeIndex) => (
            <span
              key={`${shape}-${shapeIndex}`}
              className="animate-confetti"
              style={{ animationDelay: `${shapeIndex * 80}ms` }}
            >
              {shape}
            </span>
          ))}
        </div>
      )}
      <MissionTop
        current={index + 1}
        total={questions.length}
        time={time}
        onQuit={() => setQuitOpen(true)}
      />

      {question.mode === "guess" && (
        <section className="px-4 pt-5">
          <p className="text-center text-xs font-black uppercase tracking-[0.13em] text-[#BD0100]">
            Tebak Menu
          </p>
          <h1 className="mx-auto mt-1 max-w-xs text-center text-2xl font-black text-[#302020]">
            Bahan ini milik menu apa?
          </h1>
          <div className="mx-auto mt-4 grid max-w-[310px] grid-cols-4 gap-2">
            {menu.ingredients.slice(0, 4).map((ingredient) => (
              <IngredientTile key={ingredient.label} ingredient={ingredient} />
            ))}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {guessOptions.map((menuOption) => {
              const option = menus[menuOption];
              const isCorrect = menuOption === question.menuIndex;
              const chosen = picked === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={feedback !== "idle"}
                  onClick={() => answerNow(isCorrect, option.id)}
                  className={`rounded-[20px] border-2 bg-white p-2 text-left transition-all active:scale-[0.98] ${
                    feedback !== "idle" && isCorrect
                      ? "glow-success border-[#42A85D]"
                      : chosen
                        ? "animate-shake border-[#BD0100]"
                        : "border-[#EBD5D5]"
                  }`}
                >
                  <MenuPhoto menu={option} compact />
                  <p className="mt-2 min-h-9 text-xs font-black leading-tight text-[#453232]">
                    {option.name}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {question.mode === "intruder" && (
        <section className="px-4 pt-5">
          <p className="text-center text-xs font-black uppercase tracking-[0.13em] text-[#BD0100]">
            Cari yang Salah
          </p>
          <h1 className="mt-1 text-center text-2xl font-black text-[#302020]">{menu.name}</h1>
          <p className="mt-1 text-center text-sm font-semibold text-[#796767]">
            Tap satu bahan yang menyusup.
          </p>
          <div
            className="mx-auto mt-4 flex h-24 w-32 items-center justify-center rounded-2xl text-6xl"
            style={{ backgroundColor: menu.accent }}
          >
            {menu.emoji}
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[...menu.ingredients, intruder]
              .sort((a, b) => a.label.localeCompare(b.label))
              .map((ingredient) => {
                const isIntruder = ingredient.label === intruder.label;
                const chosen = picked === ingredient.label;
                return (
                  <button
                    key={ingredient.label}
                    type="button"
                    disabled={feedback !== "idle"}
                    onClick={() => answerNow(isIntruder, ingredient.label)}
                    className={`relative flex min-h-24 flex-col items-center justify-center rounded-2xl border-2 bg-white p-2 ${
                      feedback !== "idle" && isIntruder
                        ? "glow-success border-[#42A85D] bg-[#EDFAF0]"
                        : chosen
                          ? "animate-shake border-[#BD0100] bg-[#FFF0F0]"
                          : "border-[#EBD5D5]"
                    }`}
                  >
                    <span className="text-3xl">{ingredient.emoji}</span>
                    <span className="mt-1 text-center text-[11px] font-black leading-tight text-[#4C3838]">
                      {ingredient.label}
                    </span>
                  </button>
                );
              })}
          </div>
        </section>
      )}

      {question.mode === "recipe" && (
        <section className="px-4 pt-5">
          <p className="text-center text-xs font-black uppercase tracking-[0.13em] text-[#BD0100]">
            Susun Resep
          </p>
          <h1 className="mt-1 text-center text-2xl font-black text-[#302020]">{menu.name}</h1>
          <div className="mt-4 rounded-[30px] border-4 border-dashed border-[#E4CACA] bg-white p-3">
            <p className="mb-2 text-center text-xs font-extrabold text-[#806B6B]">
              {menu.category === "Minuman" ? "Isi gelasnya" : "Isi piringnya"}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: menu.ingredients.length }).map((_, slot) => {
                const ingredient = selected[slot];
                const wrong = ingredient && !correctLabels.includes(ingredient.label);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() =>
                      feedback === "idle" &&
                      ingredient &&
                      setSelected((items) =>
                        items.filter((item) => item.label !== ingredient.label),
                      )
                    }
                    className={`flex min-h-16 flex-col items-center justify-center rounded-xl border-2 ${
                      wrong && feedback === "wrong"
                        ? "animate-shake border-[#BD0100] bg-[#FFE8E8]"
                        : feedback === "correct"
                          ? "glow-success border-[#42A85D] bg-[#EDFAF0]"
                          : "border-dashed border-[#E2CDCD] bg-[#FAF7F7]"
                    }`}
                  >
                    {ingredient ? (
                      <>
                        <span className="text-2xl">{ingredient.emoji}</span>
                        <span className="text-[9px] font-black">{ingredient.label}</span>
                      </>
                    ) : (
                      <span className="text-xl font-black text-[#D3BFBF]">+</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          {feedback === "idle" && (
            <>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-sm font-black text-[#4A3737]">Pilih bahan</p>
                <button
                  type="button"
                  onClick={() => {
                    const missing = menu.ingredients.find(
                      (item) => !selected.some((selectedItem) => selectedItem.label === item.label),
                    );
                    if (missing && selected.length < menu.ingredients.length) {
                      setSelected((items) => [...items, missing]);
                      setHintCount((value) => value + 1);
                    }
                  }}
                  className="min-h-10 rounded-full bg-[#FFE5E5] px-4 text-xs font-black text-[#BD0100]"
                >
                  Petunjuk −20
                </button>
              </div>
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-3">
                {recipeTray.map((ingredient) => {
                  const used = selected.some((item) => item.label === ingredient.label);
                  return (
                    <button
                      key={ingredient.label}
                      type="button"
                      disabled={used || selected.length >= menu.ingredients.length}
                      onClick={() => setSelected((items) => [...items, ingredient])}
                      className="flex min-h-[74px] w-[74px] shrink-0 flex-col items-center justify-center rounded-2xl border border-[#EBD3D3] bg-white p-1 disabled:opacity-25"
                    >
                      <span className="text-2xl">{ingredient.emoji}</span>
                      <span className="mt-1 text-center text-[9px] font-black leading-tight">
                        {ingredient.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <Button
                icon="check"
                disabled={!selected.length}
                onClick={() => {
                  const correct =
                    selected.length === correctLabels.length &&
                    selected.every((item) => correctLabels.includes(item.label));
                  setFeedback(correct ? "correct" : "wrong");
                }}
              >
                Cek Jawaban
              </Button>
            </>
          )}
        </section>
      )}

      {feedback !== "idle" && (
        <FeedbackPanel
          feedback={feedback}
          explanation={explanation}
          onContinue={continueMission}
          isLast={index === questions.length - 1}
        />
      )}

      {quitOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C1717]/55 p-4 backdrop-blur-sm sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quit-title"
            className="w-full max-w-sm rounded-[28px] bg-white p-5 shadow-2xl"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#FFE6E6] text-[#BD0100]">
              <Icon name="warning" className="size-6" />
            </div>
            <h2 id="quit-title" className="mt-3 text-center text-xl font-black">
              Keluar dari misi?
            </h2>
            <p className="mt-1 text-center text-sm font-semibold text-[#776464]">
              Progres misi ini belum akan tersimpan.
            </p>
            <div className="mt-5 space-y-2">
              <Button variant="secondary" onClick={() => setQuitOpen(false)}>
                Lanjut main
              </Button>
              <button
                type="button"
                onClick={onQuit}
                className="min-h-12 w-full rounded-xl text-sm font-black text-[#BD0100]"
              >
                Ya, keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function ResultScreen({
  result,
  onRetry,
  onHome,
}: {
  result: MissionResult;
  onRetry: () => void;
  onHome: () => void;
}) {
  const accuracy = Math.round((result.correct / result.total) * 100);
  const stars = accuracy >= 80 ? 3 : accuracy >= 60 ? 2 : 1;
  const missed = menus.filter((menu) => result.missedIds.includes(menu.id));
  return (
    <main className="min-h-dvh px-4 pb-8 pt-[max(26px,env(safe-area-inset-top))]">
      <div className="text-center">
        <div className="animate-streak mx-auto flex size-20 items-center justify-center rounded-full bg-[#FFE5E5] text-[#BD0100]">
          <Icon name="flame" className="size-11 fill-[#BD0100]/15" />
        </div>
        <p className="mt-4 text-xs font-black uppercase tracking-[0.16em] text-[#BD0100]">
          Misi selesai
        </p>
        <h1 className="mt-1 text-3xl font-black text-[#302020]">Kerja bagus, Rina!</h1>
        <div className="mt-3 flex justify-center gap-2 text-4xl" aria-label={`${stars} bintang`}>
          {[1, 2, 3].map((star) => (
            <span
              key={star}
              className={star <= stars ? "text-[#F5B51B]" : "text-[#E7DADA]"}
              aria-hidden="true"
            >
              ★
            </span>
          ))}
        </div>
      </div>
      <Card className="mt-6 grid grid-cols-3 divide-x divide-[#EEDADA] p-4 text-center">
        <div>
          <p className="text-2xl font-black text-[#BD0100]">{result.score}</p>
          <p className="text-[10px] font-bold text-[#816E6E]">Total skor</p>
        </div>
        <div>
          <p className="text-2xl font-black text-[#BD0100]">{accuracy}%</p>
          <p className="text-[10px] font-bold text-[#816E6E]">Akurasi</p>
        </div>
        <div>
          <p className="text-2xl font-black text-[#BD0100]">5</p>
          <p className="text-[10px] font-bold text-[#816E6E]">Streak hari</p>
        </div>
      </Card>
      <section className="mt-5 rounded-[24px] border border-[#EFD3D3] bg-white p-4">
        <h2 className="font-black text-[#402E2E]">Menu yang perlu diulang</h2>
        {missed.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {missed.map((menu) => (
              <span
                key={menu.id}
                className="rounded-full bg-[#FFE5E5] px-3 py-2 text-xs font-black text-[#A20100]"
              >
                {menu.name}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm font-semibold text-[#2B7A41]">Semua menu sudah tepat!</p>
        )}
      </section>
      <div className="mt-6 space-y-3">
        <Button variant="secondary" onClick={onRetry} disabled={!missed.length} icon="target">
          Ulangi yang salah
        </Button>
        <Button onClick={onHome} icon="home">
          Kembali ke Beranda
        </Button>
      </div>
    </main>
  );
}

const ranking = [
  ["Dewi", "Server", 980],
  ["Bima", "Kasir", 920],
  ["Sari", "GRO", 875],
  ["Rina", "Server", 820],
  ["Ari", "Kasir", 760],
  ["Lina", "Server", 710],
  ["Rafi", "GRO", 690],
  ["Nadia", "Kasir", 650],
  ["Tio", "Server", 610],
  ["Maya", "GRO", 580],
];

export function RankingScreen() {
  const [tab, setTab] = useState<"Minggu Ini" | "Tim">("Minggu Ini");
  return (
    <main className="pb-28 pt-[max(24px,env(safe-area-inset-top))]">
      <header className="px-5">
        <p className="text-xs font-black uppercase tracking-[0.14em] text-[#BD0100]">Main bareng</p>
        <h1 className="mt-1 text-[28px] font-black">Peringkat</h1>
        <p className="mt-1 text-sm font-semibold text-[#806D6D]">
          Saling semangati, bukan saling menghakimi.
        </p>
      </header>
      <div className="mx-4 mt-4 grid grid-cols-2 rounded-2xl bg-[#F2E4E4] p-1">
        {(["Minggu Ini", "Tim"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`min-h-11 rounded-xl text-sm font-black ${
              tab === item ? "bg-white text-[#BD0100] shadow-sm" : "text-[#816D6D]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>
      <section className="mx-4 mt-5 flex items-end justify-center gap-2 rounded-[28px] bg-[#BD0100] px-3 pb-4 pt-6 text-white">
        {[ranking[1], ranking[0], ranking[2]].map((person, index) => {
          const place = [2, 1, 3][index];
          const height = place === 1 ? "h-28" : place === 2 ? "h-22" : "h-18";
          return (
            <div key={person[0]} className="flex w-24 flex-col items-center">
              <div className="flex size-11 items-center justify-center rounded-full border-2 border-white bg-[#FFE4E4] font-black text-[#850100]">
                {String(person[0]).slice(0, 1)}
              </div>
              <p className="mt-1 text-xs font-black">{person[0]}</p>
              <div
                className={`mt-2 flex ${height} w-full flex-col items-center justify-center rounded-t-xl bg-white/16`}
              >
                <span className="text-xl font-black">{place}</span>
                <span className="text-[10px] font-bold">{person[2]} XP</span>
              </div>
            </div>
          );
        })}
      </section>
      <section className="mx-4 mt-4 space-y-2">
        {ranking.map((person, index) => {
          const current = person[0] === "Rina";
          return (
            <div
              key={person[0]}
              className={`flex min-h-16 items-center gap-3 rounded-2xl border px-3 ${
                current ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#ECDADA] bg-white"
              }`}
            >
              <span className="w-5 text-center text-sm font-black text-[#8D7777]">{index + 1}</span>
              <span className="flex size-10 items-center justify-center rounded-full bg-[#F1DEDE] font-black text-[#8A0100]">
                {String(person[0]).slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">
                  {person[0]} {current && "(Kamu)"}
                </p>
                <span className="rounded-full bg-[#F3E6E6] px-2 py-0.5 text-[9px] font-black text-[#705B5B]">
                  {person[1]}
                </span>
              </div>
              <span className="text-sm font-black text-[#BD0100]">{person[2]} XP</span>
            </div>
          );
        })}
      </section>
    </main>
  );
}

const allIngredientOptions = Array.from(
  new Map(
    [...menus.flatMap((menu) => menu.ingredients), ...distractors].map((item) => [
      item.label,
      item,
    ]),
  ).values(),
);

export function AdminScreen({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<"Menu" | "Laporan">("Menu");
  const [records, setRecords] = useState(menus);
  const [editing, setEditing] = useState<number | null>(null);
  const draft = editing === null ? null : records[editing];
  const toggleIngredient = (ingredient: Ingredient) => {
    if (editing === null || !draft) return;
    const exists = draft.ingredients.some((item) => item.label === ingredient.label);
    setRecords((items) =>
      items.map((item, index) =>
        index === editing
          ? {
              ...item,
              ingredients: exists
                ? item.ingredients.filter((current) => current.label !== ingredient.label)
                : [...item.ingredients, ingredient],
            }
          : item,
      ),
    );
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
      <div className="mx-auto max-w-7xl p-6">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[#BD0100]">
              Dashboard
            </p>
            <h1 className="mt-1 text-3xl font-black">Kelola pelatihan tim</h1>
          </div>
          <div className="flex rounded-xl bg-[#EADDDD] p-1">
            {(["Menu", "Laporan"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`min-h-10 rounded-lg px-5 text-sm font-black ${tab === item ? "bg-white text-[#BD0100] shadow-sm" : "text-[#725F5F]"}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {tab === "Menu" ? (
          <div className="overflow-x-auto rounded-2xl border border-[#E8DADA] bg-white shadow-sm">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-[#FFF2F2] text-xs uppercase tracking-wide text-[#7B6666]">
                <tr>
                  {["Nama", "Kategori", "Ingredient", "Allergen", "Status", ""].map((heading) => (
                    <th key={heading} className="px-4 py-4 font-black">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE2E2]">
                {records.map((menu, index) => (
                  <tr key={menu.id} className="hover:bg-[#FFF9F9]">
                    <td className="px-4 py-4 font-black">
                      {menu.emoji} {menu.name}
                    </td>
                    <td className="px-4 py-4 text-sm font-bold">{menu.category}</td>
                    <td className="max-w-xs px-4 py-4 text-sm font-semibold text-[#765F5F]">
                      {menu.ingredients.map((item) => item.label).join(", ")}
                    </td>
                    <td className="px-4 py-4 text-sm font-bold text-[#A20100]">
                      {menu.allergens.join(", ") || "—"}
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-[#E8F7EB] px-3 py-1 text-xs font-black text-[#28763D]">
                        Aktif
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => setEditing(index)}
                        className="min-h-10 rounded-xl bg-[#FFE6E6] px-4 text-sm font-black text-[#BD0100]"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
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
      </div>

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
            <h3 className="mt-7 font-black">Ingredient</h3>
            <p className="text-sm font-semibold text-[#806C6C]">Pilih semua bahan utama.</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {allIngredientOptions.map((ingredient) => {
                const active = draft.ingredients.some((item) => item.label === ingredient.label);
                return (
                  <button
                    key={ingredient.label}
                    type="button"
                    onClick={() => toggleIngredient(ingredient)}
                    className={`min-h-20 rounded-xl border-2 p-2 text-center ${active ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#E9DADA]"}`}
                  >
                    <span className="block text-2xl">{ingredient.emoji}</span>
                    <span className="mt-1 block text-[10px] font-black">{ingredient.label}</span>
                  </button>
                );
              })}
            </div>
            <h3 className="mt-7 font-black">Allergen</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Kacang", "Udang", "Susu", "Gluten", "Telur"].map((allergen) => {
                const active = draft.allergens.includes(allergen);
                return (
                  <button
                    key={allergen}
                    type="button"
                    onClick={() =>
                      setRecords((items) =>
                        items.map((item, index) =>
                          index === editing
                            ? {
                                ...item,
                                allergens: active
                                  ? item.allergens.filter((value) => value !== allergen)
                                  : [...item.allergens, allergen],
                              }
                            : item,
                        ),
                      )
                    }
                    className={`min-h-11 rounded-full px-4 text-sm font-black ${active ? "bg-[#BD0100] text-white" : "bg-[#F3E6E6] text-[#725D5D]"}`}
                  >
                    {allergen}
                  </button>
                );
              })}
            </div>
            <div className="mt-8">
              <Button onClick={() => setEditing(null)} icon="check">
                Simpan perubahan
              </Button>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
