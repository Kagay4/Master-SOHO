import { useEffect, useMemo, useState } from "react";
import { Button, Card, Icon, IngredientTile, MenuMascot, type Ingredient } from "./menu-ui";
import { fetchMenus, fetchDistractors, type MenuItem } from "../data/menus";
import {
  supabase,
  fetchLeaderboard,
  fetchDailySettings,
  updateDailySettings,
  fetchAdminStats,
  fetchMostMissedMenus,
  fetchInactiveStaff,
  updateBorderStyle,
  BORDER_LABELS,
  fetchBorderRewards,
  createBorderReward,
  deleteBorderReward,
  type DailySettings,
  type AdminStats,
  type MostMissedMenu,
  type InactiveStaff,
  type TodayProgress,
  type PlayerDifficulty,
  type BorderReward,
  expPerCorrect,
  expPerWrong,
  timerSecondsForPlayer,
  addPointsToProfile,
} from "../lib/supabase";
import { ItemAvatar } from "./ItemAvatar";

export type MissionResult = { score: number; correct: number; total: number; missedIds: string[]; };
type MissionMode = "recipe" | "guess" | "intruder";
type MissionQuestion = { mode: MissionMode; menuIndex: number };
type Feedback = "idle" | "correct" | "wrong";

const DEFAULT_SETTINGS: DailySettings = {
  quest_count: 10,
  mode_recipe: 4,
  mode_guess: 3,
  mode_intruder: 3,
  difficulty: "medium",
  quest_mode: "auto",
  category_filter: "all",
  manual_menu_ids: [],
  missions_per_day: 1,
};

const HINT_PENALTY_EXP = 20;

function buildDailyQuests(menus: MenuItem[], settings: DailySettings): MissionQuestion[] {
  if (!menus.length) return [];
  let poolMenus = menus;
  if (settings.category_filter !== "all") poolMenus = menus.filter((m) => m.category === settings.category_filter);
  if (!poolMenus.length) return [];

  let candidateMenus = poolMenus;
  if (settings.quest_mode === "manual" && settings.manual_menu_ids.length > 0) {
    candidateMenus = poolMenus.filter((m) => settings.manual_menu_ids.includes(m.id));
    if (!candidateMenus.length) candidateMenus = poolMenus;
  }

  const originalIndices = candidateMenus.map((m) => menus.findIndex((orig) => orig.id === m.id)).filter((i) => i >= 0);
  if (!originalIndices.length) return [];

  const shuffle = (arr: number[]) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const picked: number[] = [];
  let pool = shuffle(originalIndices);
  while (picked.length < settings.quest_count) {
    if (!pool.length) pool = shuffle(originalIndices);
    picked.push(pool.pop()!);
  }

  const modes: MissionMode[] = [
    ...Array(settings.mode_recipe).fill("recipe"),
    ...Array(settings.mode_guess).fill("guess"),
    ...Array(settings.mode_intruder).fill("intruder"),
  ];
  while (modes.length < settings.quest_count) modes.push("recipe");
  const trimmedModes = modes.slice(0, settings.quest_count);
  for (let i = trimmedModes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [trimmedModes[i], trimmedModes[j]] = [trimmedModes[j], trimmedModes[i]];
  }

  return picked.map((menuIndex, i) => ({ mode: trimmedModes[i], menuIndex }));
}

function MenuPhoto({ menu, compact = false }: { menu: MenuItem; compact?: boolean }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-2xl ${compact ? "h-20" : "h-28"}`}>
      <ItemAvatar name={menu.name} accent={menu.accent} size="full" className="w-full h-full" />
      <span className="absolute bottom-1.5 right-1.5 rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-black text-[#850100]">Foto</span>
    </div>
  );
}

// ==================== LOGIN SCREEN ====================
export function LoginScreen({ onLoginSuccess }: { onLoginSuccess: (role: "staff" | "manager") => void; }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (expectedRole: "staff" | "manager") => {
    setLoading(true); setError("");
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw new Error("Email atau password salah.");
      const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", authData.user.id).single();
      if (profileError || !profile) throw new Error("Profil tidak ditemukan. Hubungi manajer.");
      if (profile.role !== expectedRole) {
        await supabase.auth.signOut();
        throw new Error(expectedRole === "staff" ? "Akun ini bukan akun staf." : "Akun ini bukan akun manajer.");
      }
      onLoginSuccess(profile.role);
    } catch (err: any) { setError(err.message || "Terjadi kesalahan."); } finally { setLoading(false); }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F3E6E6] p-4">
      <main className="w-full max-w-[390px] overflow-hidden rounded-[32px] bg-white p-6 shadow-[0_24px_70px_rgba(100,0,0,0.16)]">
        <div className="mx-auto flex size-28 items-center justify-center rounded-[30px] bg-[#FFE7E7]"><MenuMascot className="size-32 translate-y-2" /></div>
        <div className="mt-5 text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#BD0100]">MenuMaster</p>
          <h1 className="mt-2 text-3xl font-black text-[#302020]">Siap belajar?</h1>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-[#796666]">Masuk dan lanjutkan latihan menu harianmu.</p>
        </div>
        <label className="mt-7 block text-xs font-extrabold text-[#5E4949]" htmlFor="email">Email staf</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@soho.com" className="mt-2 min-h-14 w-full rounded-2xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" />
        <label className="mt-4 block text-xs font-extrabold text-[#5E4949]" htmlFor="password">Password</label>
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="mt-2 min-h-14 w-full rounded-2xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" />
        {error && <p className="mt-3 text-center text-xs font-bold text-[#BD0100]">{error}</p>}
        <div className="mt-4"><Button onClick={() => handleLogin("staff")} disabled={loading}>{loading ? "Memproses..." : "Masuk sebagai Staf"}</Button></div>
        <button type="button" onClick={() => handleLogin("manager")} disabled={loading} className="mt-4 min-h-12 w-full rounded-xl text-sm font-extrabold text-[#8A0100] hover:bg-[#FFF0F0] disabled:opacity-50">Masuk ke Area Manajer</button>
      </main>
    </div>
  );
}

// ==================== MISSION TOP ====================
function MissionTop({ current, total, time, maxTime, onQuit }: { current: number; total: number; time: number; maxTime: number; onQuit: () => void; }) {
  return (
    <header className="px-4 pt-[max(14px,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onQuit} className="flex size-12 items-center justify-center rounded-full bg-white text-[#6D5757] shadow-sm" aria-label="Keluar misi"><span className="rotate-180"><Icon name="arrow" className="size-5" /></span></button>
        <div className="text-center"><p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#927C7C]">Misi harian</p><p className="text-sm font-black text-[#BD0100]">Soal {current} dari {total}</p></div>
        <div className="flex min-w-12 items-center gap-1 text-sm font-black text-[#BD0100]"><Icon name="clock" className="size-4" />{time}</div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EEDADA]"><div className="h-full rounded-full bg-[#BD0100] transition-[width] duration-500" style={{ width: `${(current / total) * 100}%` }} /></div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#F3E6E6]"><div className={`h-full transition-[width] duration-1000 ${time <= 8 ? "bg-[#BD0100]" : "bg-[#E76867]"}`} style={{ width: `${(time / maxTime) * 100}%` }} /></div>
    </header>
  );
}

// ==================== FEEDBACK PANEL ====================
function FeedbackPanel({ feedback, explanation, onContinue, isLast, expDelta }: { feedback: Exclude<Feedback, "idle">; explanation: string; onContinue: () => void; isLast: boolean; expDelta: number; }) {
  const correct = feedback === "correct";
  return (
    <section className={`mx-4 mt-4 rounded-[24px] border p-4 ${correct ? "border-[#A8DDB3] bg-[#EDFAF0]" : "border-[#E7A9A9] bg-[#FFF0F0]"}`} role="status">
      <div className="flex items-center gap-3">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-full text-white ${correct ? "bg-[#42A85D]" : "bg-[#BD0100]"}`}><Icon name={correct ? "check" : "warning"} className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className={`text-xl font-black ${correct ? "text-[#22743A]" : "text-[#920100]"}`}>{correct ? "Benar!" : "Coba lagi"}</h2>
            <span className={`rounded-full px-2 py-0.5 text-xs font-black ${expDelta >= 0 ? "bg-[#E8F7EB] text-[#28763D]" : "bg-[#FFE6E6] text-[#BD0100]"}`}>
              {expDelta >= 0 ? `+${expDelta}` : expDelta} EXP
            </span>
          </div>
          <p className="text-sm font-semibold leading-snug text-[#695858]">{explanation}</p>
        </div>
      </div>
      <div className="mt-4"><Button onClick={onContinue}>{isLast ? "Lihat Hasil" : "Lanjut"}</Button></div>
    </section>
  );
}

// ==================== MISSION FLOW ====================
export function MissionFlow({
  onFinish,
  onQuit,
  onlyMenuIds,
  playerDifficulty,
}: {
  onFinish: (result: MissionResult) => void;
  onQuit: () => void;
  onlyMenuIds?: string[];
  playerDifficulty: PlayerDifficulty;
}) {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [distractors, setDistractors] = useState<Ingredient[]>([]);
  const [settings, setSettings] = useState<DailySettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchMenus(), fetchDistractors(), fetchDailySettings().catch(() => DEFAULT_SETTINGS)])
      .then(([m, d, s]) => { setMenus(m); setDistractors(d); setSettings(s); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const maxTime = timerSecondsForPlayer(playerDifficulty);
  const rewardCorrect = expPerCorrect(playerDifficulty);
  const rewardWrong = expPerWrong(playerDifficulty);

  const questions = useMemo<MissionQuestion[]>(() => {
    if (!menus.length) return [];
    if (onlyMenuIds?.length) {
      const indices = menus.map((m, i) => ({ id: m.id, i })).filter(({ id }) => onlyMenuIds.includes(id)).map(({ i }) => i);
      if (!indices.length) return buildDailyQuests(menus, settings);
      const out: MissionQuestion[] = [];
      const modes: MissionMode[] = ["recipe", "guess", "intruder"];
      for (let k = 0; k < Math.min(settings.quest_count, indices.length); k++) {
        out.push({ mode: modes[k % modes.length], menuIndex: indices[k % indices.length] });
      }
      return out;
    }
    return buildDailyQuests(menus, settings);
  }, [menus, onlyMenuIds, settings]);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>("idle");
  const [time, setTime] = useState(maxTime);
  const [selected, setSelected] = useState<Ingredient[]>([]);
  const [picked, setPicked] = useState("");
  const [hintCount, setHintCount] = useState(0);
  const [hintPenalty, setHintPenalty] = useState(0);
  const [totalExpDelta, setTotalExpDelta] = useState(0);
  const [results, setResults] = useState<{ correct: boolean; id: string }[]>([]);
  const [quitOpen, setQuitOpen] = useState(false);
  const [expDelta, setExpDelta] = useState(0);

  const question = questions[index];
  const menu = question ? menus[question.menuIndex] : null;
  const correctLabels = menu ? menu.ingredients.map((i) => i.label) : [];
  const intruder = question && distractors.length ? distractors[(question.menuIndex + 1) % distractors.length] : null;

  useEffect(() => {
    if (feedback !== "idle" || time <= 0 || quitOpen || !menu) return;
    const timer = window.setInterval(() => setTime((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [feedback, time, quitOpen, menu]);

  useEffect(() => {
    if (time === 0 && feedback === "idle") {
      setFeedback("wrong");
      finishAnswer(false);
    }
  }, [time, feedback]);

  const applyExp = async (delta: number) => {
    if (delta === 0) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) await addPointsToProfile(user.id, delta);
    } catch (err) { console.error("Gagal apply exp:", err); }
  };

  const finishAnswer = (correct: boolean) => {
    const base = correct ? rewardCorrect : rewardWrong;
    const net = base - hintPenalty;
    setExpDelta(net);
    setTotalExpDelta((prev) => prev + net);
    applyExp(net);
  };

  const resetQuestion = () => {
    setFeedback("idle");
    setTime(maxTime);
    setSelected([]);
    setPicked("");
    setHintCount(0);
    setHintPenalty(0);
    setExpDelta(0);
  };

  const answerNow = (correct: boolean, value: string) => {
    if (feedback !== "idle") return;
    setPicked(value);
    setFeedback(correct ? "correct" : "wrong");
    finishAnswer(correct);
  };

  const useHint = () => {
    if (!menu || feedback !== "idle") return;
    const missing = menu.ingredients.find((i) => !selected.some((s) => s.label === i.label));
    if (!missing || selected.length >= menu.ingredients.length) return;
    setSelected((items) => [...items, missing]);
    setHintCount((v) => v + 1);
    setHintPenalty((p) => p + HINT_PENALTY_EXP);
    setTotalExpDelta((prev) => prev - HINT_PENALTY_EXP);
    applyExp(-HINT_PENALTY_EXP);
  };

  const continueMission = () => {
    if (!menu) return;
    const correct = feedback === "correct";
    const nextResults = [...results, { correct, id: menu.id }];
    setResults(nextResults);
    if (index === questions.length - 1) {
      onFinish({
        score: totalExpDelta,
        correct: nextResults.filter((r) => r.correct).length,
        total: questions.length,
        missedIds: nextResults.filter((r) => !r.correct).map((r) => r.id),
      });
      return;
    }
    setIndex((v) => v + 1);
    resetQuestion();
  };

  if (loading) return <div className="flex min-h-dvh items-center justify-center bg-[#F6F1F1] font-black text-[#BD0100]">Memuat misi...</div>;
  if (!menu || !question) return <div className="flex min-h-dvh items-center justify-center bg-[#F6F1F1] font-black text-[#BD0100]">Tidak ada menu tersedia.</div>;

  const recipeTray = [...menu.ingredients, ...distractors.slice(0, menu.ingredients.length < 5 ? 4 : 3)].sort((a, b) => a.label.localeCompare(b.label)).slice(0, 10);
  const guessOptions = [question.menuIndex, (question.menuIndex + 1) % menus.length, (question.menuIndex + 2) % menus.length, (question.menuIndex + 3) % menus.length].sort((a, b) => menus[a].name.localeCompare(menus[b].name));
  const explanation = question.mode === "intruder" && intruder
    ? feedback === "correct" ? `${intruder.label} bukan bahan ${menu.name}.` : `${picked || intruder.label} kurang tepat. Penyusupnya adalah ${intruder.label}.`
    : question.mode === "guess"
    ? feedback === "correct" ? `Bahan-bahan itu memang milik ${menu.name}.` : `Jawaban yang benar adalah ${menu.name}.`
    : feedback === "correct" ? "Semua bahan utama sudah pas." : `Resep benar: ${correctLabels.join(", ")}.`;

  return (
    <main className="relative min-h-dvh pb-6">
      {feedback === "correct" && (<div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-around text-xl text-[#BD0100]">{["◆", "●", "★", "■", "●"].map((shape, i) => (<span key={`${shape}-${i}`} className="animate-confetti" style={{ animationDelay: `${i * 80}ms` }}>{shape}</span>))}</div>)}
      <MissionTop current={index + 1} total={questions.length} time={time} maxTime={maxTime} onQuit={() => setQuitOpen(true)} />

      {question.mode === "guess" && (
        <section className="px-4 pt-5">
          <p className="text-center text-xs font-black uppercase tracking-[0.13em] text-[#BD0100]">Tebak Menu</p>
          <h1 className="mx-auto mt-2 max-w-xs text-center text-3xl font-black leading-tight text-[#302020]">Bahan ini milik menu apa?</h1>
          <div className="mx-auto mt-4 grid max-w-[310px] grid-cols-4 gap-2">{menu.ingredients.slice(0, 4).map((ingredient) => (<IngredientTile key={ingredient.label} ingredient={ingredient} />))}</div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {guessOptions.map((menuOption) => {
              const option = menus[menuOption]; if (!option) return null;
              const isCorrect = menuOption === question.menuIndex; const chosen = picked === option.id;
              return (
                <button key={option.id} type="button" disabled={feedback !== "idle"} onClick={() => answerNow(isCorrect, option.id)} className={`rounded-[20px] border-2 bg-white p-2 text-left transition-all active:scale-[0.98] ${feedback !== "idle" && isCorrect ? "glow-success border-[#42A85D]" : chosen ? "animate-shake border-[#BD0100]" : "border-[#EBD5D5]"}`}>
                  <MenuPhoto menu={option} compact />
                  <p className="mt-2 min-h-9 text-xs font-black leading-tight text-[#453232]">{option.name}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {question.mode === "intruder" && intruder && (
        <section className="px-4 pt-5">
          <p className="text-center text-xs font-black uppercase tracking-[0.13em] text-[#BD0100]">Cari yang Salah</p>
          <h1 className="mt-2 text-center text-3xl font-black leading-tight text-[#302020]">{menu.name}</h1>
          <p className="mt-2 text-center text-base font-bold text-[#796767]">Tap satu bahan yang menyusup.</p>
          <ItemAvatar name={menu.name} accent={menu.accent} size="full" className="mx-auto mt-4 h-24 w-32" />
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[...menu.ingredients, intruder].sort((a, b) => a.label.localeCompare(b.label)).map((ingredient) => {
              const isIntruder = ingredient.label === intruder.label; const chosen = picked === ingredient.label;
              return (
                <button key={ingredient.label} type="button" disabled={feedback !== "idle"} onClick={() => answerNow(isIntruder, ingredient.label)} className={`relative flex min-h-24 flex-col items-center justify-center rounded-2xl border-2 bg-white p-2 ${feedback !== "idle" && isIntruder ? "glow-success border-[#42A85D] bg-[#EDFAF0]" : chosen ? "animate-shake border-[#BD0100] bg-[#FFF0F0]" : "border-[#EBD5D5]"}`}>
                  <ItemAvatar name={ingredient.label} size="lg" />
                  <span className="mt-1 text-center text-[11px] font-black leading-tight text-[#4C3838]">{ingredient.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {question.mode === "recipe" && (
        <section className="px-4 pt-5">
          <p className="text-center text-xs font-black uppercase tracking-[0.13em] text-[#BD0100]">Susun Resep</p>
          <h1 className="mt-2 text-center text-3xl font-black leading-tight text-[#302020]">{menu.name}</h1>
          <p className="mt-2 text-center text-sm font-bold italic text-[#BD0100]">← Slide untuk menyusun resep →</p>
          <div className="mt-4 rounded-[30px] border-4 border-dashed border-[#E4CACA] bg-white p-3">
            <p className="mb-2 text-center text-base font-extrabold text-[#806B6B]">{menu.category === "Minuman" ? "Isi gelasnya" : "Isi piringnya"}</p>
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: menu.ingredients.length }).map((_, slot) => {
                const ingredient = selected[slot]; const wrong = ingredient && !correctLabels.includes(ingredient.label);
                return (
                  <button key={slot} type="button" onClick={() => feedback === "idle" && ingredient && setSelected((items) => items.filter((item) => item.label !== ingredient.label))} className={`flex min-h-16 flex-col items-center justify-center rounded-xl border-2 ${wrong && feedback === "wrong" ? "animate-shake border-[#BD0100] bg-[#FFE8E8]" : feedback === "correct" ? "glow-success border-[#42A85D] bg-[#EDFAF0]" : "border-dashed border-[#E2CDCD] bg-[#FAF7F7]"}`}>
                    {ingredient ? (<><ItemAvatar name={ingredient.label} size="md" /><span className="text-[10px] font-black">{ingredient.label}</span></>) : (<span className="text-xl font-black text-[#D3BFBF]">+</span>)}
                  </button>
                );
              })}
            </div>
          </div>
          {feedback === "idle" && (
            <>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-base font-black text-[#4A3737]">Pilih bahan</p>
                <button type="button" onClick={useHint} className="min-h-10 rounded-full bg-[#FFE5E5] px-4 text-xs font-black text-[#BD0100]">Petunjuk −20 EXP</button>
              </div>
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-3">
                {recipeTray.map((ingredient) => {
                  const used = selected.some((i) => i.label === ingredient.label);
                  return (
                    <button key={ingredient.label} type="button" disabled={used || selected.length >= menu.ingredients.length} onClick={() => setSelected((items) => [...items, ingredient])} className="flex min-h-[74px] w-[74px] shrink-0 flex-col items-center justify-center rounded-2xl border border-[#EBD3D3] bg-white p-1 disabled:opacity-25">
                      <ItemAvatar name={ingredient.label} size="md" />
                      <span className="mt-1 text-center text-[9px] font-black leading-tight">{ingredient.label}</span>
                    </button>
                  );
                })}
              </div>
              <Button icon="check" disabled={!selected.length} onClick={() => {
                const correct = selected.length === correctLabels.length && selected.every((i) => correctLabels.includes(i.label));
                setFeedback(correct ? "correct" : "wrong");
                finishAnswer(correct);
              }}>Cek Jawaban</Button>
            </>
          )}
        </section>
      )}

      {feedback !== "idle" && (<FeedbackPanel feedback={feedback} explanation={explanation} onContinue={continueMission} isLast={index === questions.length - 1} expDelta={expDelta} />)}

      {quitOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C1717]/55 p-4 backdrop-blur-sm sm:items-center">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-[28px] bg-white p-5 shadow-2xl">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#FFE6E6] text-[#BD0100]"><Icon name="warning" className="size-6" /></div>
            <h2 className="mt-3 text-center text-xl font-black">Keluar dari misi?</h2>
            <p className="mt-1 text-center text-sm font-semibold text-[#776464]">Progres misi ini belum akan tersimpan.</p>
            <div className="mt-5 space-y-2">
              <Button variant="secondary" onClick={() => setQuitOpen(false)}>Lanjut main</Button>
              <button type="button" onClick={onQuit} className="min-h-12 w-full rounded-xl text-sm font-black text-[#BD0100]">Ya, keluar</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

// ==================== RESULT SCREEN ====================
export function ResultScreen({
  result,
  menus,
  todayProgress,
  onRetry,
  onHome,
  playerDifficulty,
}: {
  result: MissionResult;
  menus: MenuItem[];
  todayProgress?: TodayProgress | null;
  onRetry: () => void;
  onHome: () => void;
  playerDifficulty: PlayerDifficulty;
}) {
  const accuracy = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;
  const stars = accuracy >= 80 ? 3 : accuracy >= 60 ? 2 : 1;
  const missed = menus.filter((m) => result.missedIds.includes(m.id));
  const completed = todayProgress?.completedToday ?? 0;
  const total = todayProgress?.totalToday ?? 1;
  const allDone = completed >= total;
  const scorePositive = result.score >= 0;
  const scoreDisplay = scorePositive ? `+${result.score}` : `${result.score}`;

  return (
    <main className="min-h-dvh px-4 pb-8 pt-[max(26px,env(safe-area-inset-top))]">
      <div className="text-center">
        <div className="animate-streak mx-auto flex size-20 items-center justify-center rounded-full bg-[#FFE5E5] text-[#BD0100]"><Icon name="flame" className="size-11 fill-[#BD0100]/15" /></div>
        <p className="mt-4 text-xs font-black uppercase tracking-[0.16em] text-[#BD0100]">Misi selesai</p>
        <h1 className="mt-1 text-3xl font-black text-[#302020]">
          {allDone ? "Semua misi selesai! 🎉" : `Misi ${completed}/${total} selesai`}
        </h1>
        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-[#897777]">
          Difficulty: <span className="capitalize">{playerDifficulty}</span>
        </p>
        <div className="mt-3 flex justify-center gap-2 text-4xl" aria-label={`${stars} bintang`}>{[1, 2, 3].map((star) => (<span key={star} className={star <= stars ? "text-[#F5B51B]" : "text-[#E7DADA]"} aria-hidden="true">★</span>))}</div>
      </div>
      <Card className="mt-6 grid grid-cols-3 divide-x divide-[#EEDADA] p-4 text-center">
        <div>
          <p className={`text-2xl font-black ${scorePositive ? "text-[#42A85D]" : "text-[#BD0100]"}`}>{scoreDisplay}</p>
          <p className="text-[10px] font-bold text-[#816E6E]">EXP didapat</p>
        </div>
        <div><p className="text-2xl font-black text-[#BD0100]">{accuracy}%</p><p className="text-[10px] font-bold text-[#816E6E]">Akurasi</p></div>
        <div><p className="text-2xl font-black text-[#BD0100]">{total}</p><p className="text-[10px] font-bold text-[#816E6E]">Misi/hari</p></div>
      </Card>
      <section className="mt-5 rounded-[24px] border border-[#EFD3D3] bg-white p-4">
        <h2 className="font-black text-[#402E2E]">Menu yang perlu diulang</h2>
        {missed.length ? (<div className="mt-3 flex flex-wrap gap-2">{missed.map((menu) => (<span key={menu.id} className="rounded-full bg-[#FFE5E5] px-3 py-2 text-xs font-black text-[#A20100]">{menu.name}</span>))}</div>) : (<p className="mt-2 text-sm font-semibold text-[#2B7A41]">Semua menu sudah tepat!</p>)}
      </section>
      <div className="mt-6 space-y-3">
        <Button variant="secondary" onClick={onRetry} disabled={!missed.length} icon="target">Ulangi yang salah</Button>
        {allDone ? (
          <Button onClick={onHome} icon="home">Kembali ke Beranda</Button>
        ) : (
          <Button onClick={onRetry} icon="target">Lanjut Misi Berikutnya</Button>
        )}
      </div>
    </main>
  );
}

// ==================== RANKING SCREEN ====================
const BORDER_RING: Record<string, string> = {
  none: "",
  gold: "ring-4 ring-[#F5B51B] shadow-[0_0_12px_rgba(245,181,27,0.6)]",
  silver: "ring-4 ring-[#C0C0C0] shadow-[0_0_12px_rgba(192,192,192,0.6)]",
  bronze: "ring-4 ring-[#CD7F32] shadow-[0_0_12px_rgba(205,127,50,0.6)]",
  diamond: "ring-4 ring-[#5BC0EB] shadow-[0_0_14px_rgba(91,192,235,0.7)]",
  fire: "ring-4 ring-[#FF6B00] shadow-[0_0_14px_rgba(255,107,0,0.7)]",
};

export function RankingScreen({ menus }: { menus: MenuItem[] }) {
  const [tab, setTab] = useState<"Minggu Ini" | "Tim">("Minggu Ini");
  const [leaderboard, setLeaderboard] = useState<{ id: string; name: string; score: number; border_style?: string | null; avatar?: string | null }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchLeaderboard().then(setLeaderboard).catch(console.error).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="flex min-h-dvh items-center justify-center bg-[#F6F1F1] font-black text-[#BD0100]">Memuat peringkat...</div>;

  const safeBoard = leaderboard.length ? leaderboard : [{ id: "empty", name: "Belum ada data", score: 0, border_style: "none", avatar: "👤" }];
  const formatted = safeBoard.map((p) => [p.name, "Staf", p.score, p.border_style ?? "none", p.avatar ?? "👤"]);

  return (
    <main className="pb-28 pt-[max(24px,env(safe-area-inset-top))]">
      <header className="px-5">
        <p className="text-xs font-black uppercase tracking-[0.14em] text-[#BD0100]">Main bareng</p>
        <h1 className="mt-1 text-[28px] font-black">Peringkat</h1>
        <p className="mt-1 text-sm font-semibold text-[#806D6D]">Saling semangati, bukan saling menghakimi.</p>
      </header>
      <div className="mx-4 mt-4 grid grid-cols-2 rounded-2xl bg-[#F2E4E4] p-1">
        {(["Minggu Ini", "Tim"] as const).map((item) => (<button key={item} type="button" onClick={() => setTab(item)} className={`min-h-11 rounded-xl text-sm font-black ${tab === item ? "bg-white text-[#BD0100] shadow-sm" : "text-[#816D6D]"}`}>{item}</button>))}
      </div>
      <section className="mx-4 mt-5 flex items-end justify-center gap-2 rounded-[28px] bg-[#BD0100] px-3 pb-4 pt-6 text-white">
        {[formatted[1], formatted[0], formatted[2]].filter(Boolean).map((person, index) => {
          const place = [2, 1, 3][index]; const height = place === 1 ? "h-28" : place === 2 ? "h-22" : "h-18";
          const border = BORDER_RING[String(person[3])] || "";
          return (
            <div key={`${person[0]}-${place}`} className="flex w-24 flex-col items-center">
              <div className={`flex size-11 items-center justify-center rounded-full border-2 border-white bg-[#FFE4E4] text-xl font-black text-[#850100] ${border}`}>{person[4]}</div>
              <p className="mt-1 text-xs font-black">{person[0]}</p>
              <div className={`mt-2 flex ${height} w-full flex-col items-center justify-center rounded-t-xl bg-white/16`}><span className="text-xl font-black">{place}</span><span className="text-[10px] font-bold">{person[2]} XP</span></div>
            </div>
          );
        })}
      </section>
      <section className="mx-4 mt-4 space-y-2">
        {formatted.map((person, index) => {
          const current = person[0] === "Rina";
          const border = BORDER_RING[String(person[3])] || "";
          return (
            <div key={`${person[0]}-${index}`} className={`flex min-h-16 items-center gap-3 rounded-2xl border px-3 ${current ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#ECDADA] bg-white"}`}>
              <span className="w-5 text-center text-sm font-black text-[#8D7777]">{index + 1}</span>
              <span className={`flex size-10 items-center justify-center rounded-full bg-[#F1DEDE] text-xl font-black text-[#8A0100] ${border}`}>{person[4]}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-black">{person[0]} {current && "(Kamu)"}</p><span className="rounded-full bg-[#F3E6E6] px-2 py-0.5 text-[9px] font-black text-[#705B5B]">{person[1]}</span></div>
              <span className="text-sm font-black text-[#BD0100]">{person[2]} XP</span>
            </div>
          );
        })}
      </section>
    </main>
  );
}

// ==================== ADMIN SCREEN ====================
type NewMenuDraft = Omit<MenuItem, "mastery"> & { mastery?: number };

export function AdminScreen({ onLogout }: { onLogout: () => void }) {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [distractors, setDistractors] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"Menu" | "Laporan" | "Pengaturan" | "Staf" | "Reward">("Menu");
  const [editing, setEditing] = useState<number | null>(null);
  const [newDraft, setNewDraft] = useState<NewMenuDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [settings, setSettings] = useState<DailySettings>(DEFAULT_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsSuccess, setSettingsSuccess] = useState(false);
  const [menuSearch, setMenuSearch] = useState("");

  const [reportStats, setReportStats] = useState<AdminStats | null>(null);
  const [reportMissed, setReportMissed] = useState<MostMissedMenu[]>([]);
  const [reportInactive, setReportInactive] = useState<InactiveStaff[]>([]);
  const [loadingReport, setLoadingReport] = useState(false);

  const [staffList, setStaffList] = useState<{ id: string; full_name: string; total_points: number; border_style: string | null }[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);

  // Reward border
  const [rewards, setRewards] = useState<BorderReward[]>([]);
  const [rewardForm, setRewardForm] = useState({ name: "", description: "", borderStyle: "gold", requiredCompletedMissions: 5 });
  const [rewardLoading, setRewardLoading] = useState(false);

  useEffect(() => {
    Promise.all([fetchMenus(), fetchDistractors(), fetchDailySettings().catch(() => DEFAULT_SETTINGS)])
      .then(([m, d, s]) => { setMenus(m); setDistractors(d); setSettings(s); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (tab !== "Laporan") return;
    setLoadingReport(true);
    Promise.all([fetchAdminStats().catch(() => null), fetchMostMissedMenus(5).catch(() => []), fetchInactiveStaff(3).catch(() => [])])
      .then(([stats, missed, inactive]) => { setReportStats(stats); setReportMissed(missed); setReportInactive(inactive); })
      .finally(() => setLoadingReport(false));
  }, [tab]);

  useEffect(() => {
    if (tab !== "Staf") return;
    setLoadingStaff(true);
    supabase.from("profiles").select("id, full_name, total_points, border_style").eq("role", "staff").order("total_points", { ascending: false })
      .then(({ data, error }) => {
        if (error) console.error(error);
        setStaffList((data ?? []) as any);
      })
      .finally(() => setLoadingStaff(false));
  }, [tab]);

  useEffect(() => {
    if (tab !== "Reward") return;
    fetchBorderRewards().then(setRewards).catch(console.error);
  }, [tab]);

  const draft: NewMenuDraft | null = editing === -1 ? newDraft : editing !== null ? menus[editing] : null;

  const openAddMenu = () => {
    setError("");
    setNewDraft({ id: `menu-${Date.now()}`, name: "", category: "Makanan", emoji: "🍽️", accent: "#FFE4D6", description: "", ingredients: [], allergens: [], is_new: true });
    setEditing(-1);
  };
  const closePanel = () => { setEditing(null); setNewDraft(null); };

  const updateDraft = (patch: Partial<NewMenuDraft>) => {
    if (editing === null) return;
    if (editing === -1) setNewDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    else setMenus((items) => items.map((item, index) => (index === editing ? { ...item, ...patch } : item)));
  };

  const toggleIngredient = (ingredient: Ingredient) => {
    if (editing === null || !draft) return;
    const exists = draft.ingredients.some((i) => i.label === ingredient.label);
    const updatedIngredients = exists ? draft.ingredients.filter((cur) => cur.label !== ingredient.label) : [...draft.ingredients, ingredient];
    updateDraft({ ingredients: updatedIngredients });
  };

  const [newIngredient, setNewIngredient] = useState({ label: "", emoji: "🍅", allergen: false });
  const [showNewIngredientForm, setShowNewIngredientForm] = useState(false);

  const handleAddNewIngredient = () => {
    if (!newIngredient.label.trim()) return;
    const ingredient: Ingredient = { label: newIngredient.label.trim(), emoji: newIngredient.emoji || "🍅", allergen: newIngredient.allergen };
    if (editing !== null && draft) { if (!draft.ingredients.some((i) => i.label === ingredient.label)) updateDraft({ ingredients: [...draft.ingredients, ingredient] }); }
    setDistractors((items) => items.some((i) => i.label === ingredient.label) ? items : [...items, ingredient]);
    setNewIngredient({ label: "", emoji: "🍅", allergen: false }); setShowNewIngredientForm(false);
  };

  const handleSave = async () => {
    if (!draft) return;
    if (!draft.name.trim()) { setError("Nama menu wajib diisi."); return; }
    if (draft.ingredients.length === 0) { setError("Minimal pilih 1 ingredient."); return; }
    setSaving(true); setError("");
    try {
      if (editing === -1) {
        const { error: insertError } = await supabase.from("menus").insert({ id: draft.id, name: draft.name, category: draft.category, emoji: draft.emoji, accent: draft.accent, description: draft.description, ingredients: draft.ingredients, allergens: draft.allergens, is_new: draft.is_new ?? false });
        if (insertError) throw insertError;
        setMenus((items) => [...items, { ...draft, mastery: 0 } as MenuItem]);
      } else {
        const { error: updateError } = await supabase.from("menus").update({ name: draft.name, category: draft.category, emoji: draft.emoji, accent: draft.accent, description: draft.description, ingredients: draft.ingredients, allergens: draft.allergens }).eq("id", draft.id);
        if (updateError) throw updateError;
      }
      const existingDistractorLabels = distractors.map((d) => d.label);
      const existingMenuIngredientLabels = menus.flatMap((m) => m.ingredients.map((i) => i.label));
      const brandNewIngredients = draft.ingredients.filter((i) => !existingDistractorLabels.includes(i.label) && !existingMenuIngredientLabels.includes(i.label));
      if (brandNewIngredients.length > 0) {
        const { error: distError } = await supabase.from("distractors").insert(brandNewIngredients.map((d) => ({ label: d.label, emoji: d.emoji, allergen: d.allergen ?? false })));
        if (distError) console.warn("Gagal simpan distractor baru:", distError.message); else setDistractors((items) => [...items, ...brandNewIngredients]);
      }
      closePanel();
    } catch (err: any) { console.error("Save menu error:", err); setError(err.message || err.details || "Gagal menyimpan menu."); } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    setDeleteLoading(true); setError("");
    try {
      const { error: deleteError } = await supabase.from("menus").delete().eq("id", deletingId);
      if (deleteError) throw deleteError;
      setMenus((items) => items.filter((m) => m.id !== deletingId)); setDeletingId(null);
    } catch (err: any) { setError(err.message || "Gagal menghapus menu."); } finally { setDeleteLoading(false); }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true); setSettingsError(""); setSettingsSuccess(false);
    try {
      const totalModes = settings.mode_recipe + settings.mode_guess + settings.mode_intruder;
      if (totalModes !== settings.quest_count) throw new Error(`Total mode (${totalModes}) harus sama dengan jumlah quest (${settings.quest_count}).`);
      if (settings.quest_mode === "manual" && settings.manual_menu_ids.length === 0) throw new Error("Mode manual: pilih minimal 1 menu.");
      if (settings.missions_per_day < 1 || settings.missions_per_day > 5) throw new Error("Misi per hari harus antara 1 dan 5.");
      await updateDailySettings(settings);
      setSettingsSuccess(true);
    } catch (err: any) { setSettingsError(err.message || "Gagal menyimpan pengaturan."); } finally { setSavingSettings(false); }
  };

  const toggleManualMenu = (menuId: string) => {
    setSettings((prev) => {
      const exists = prev.manual_menu_ids.includes(menuId);
      return { ...prev, manual_menu_ids: exists ? prev.manual_menu_ids.filter((id) => id !== menuId) : [...prev.manual_menu_ids, menuId] };
    });
  };

  const resetManualMenus = () => { setSettings((prev) => ({ ...prev, manual_menu_ids: [], quest_mode: "auto" })); };

  const filteredMenusForManual = useMemo(() => {
    const base = settings.category_filter === "all" ? menus : menus.filter((m) => m.category === settings.category_filter);
    if (!menuSearch.trim()) return base;
    const q = menuSearch.toLowerCase();
    return base.filter((m) => m.name.toLowerCase().includes(q));
  }, [menus, settings.category_filter, menuSearch]);

  const allIngredientOptions = useMemo(() => Array.from(new Map([...menus.flatMap((m) => m.ingredients), ...distractors].map((i) => [i.label, i])).values()), [menus, distractors]);

  const handleSetBorder = async (userId: string, border: string) => {
    try {
      await updateBorderStyle(userId, border as any);
      setStaffList((items) => items.map((s) => s.id === userId ? { ...s, border_style: border } : s));
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex min-h-dvh items-center justify-center bg-[#F6F1F1] font-black text-[#BD0100]">Memuat data...</div>;

  return (
    <div className="min-h-dvh bg-[#F6F1F1]">
      <header className="flex min-h-20 items-center justify-between border-b border-[#E8DADA] bg-white px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#BD0100] font-black text-white">M</div>
          <div><p className="font-black">MenuMaster Admin</p><p className="text-xs font-bold text-[#887373]">Area Manajer</p></div>
        </div>
        <button type="button" onClick={onLogout} className="min-h-11 rounded-xl px-4 text-sm font-black text-[#BD0100] hover:bg-[#FFF0F0]">Keluar</button>
      </header>
      <div className="mx-auto max-w-7xl p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-black uppercase tracking-[0.14em] text-[#BD0100]">Dashboard</p><h1 className="mt-1 text-3xl font-black">Kelola pelatihan tim</h1></div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={openAddMenu} className="min-h-10 rounded-xl bg-[#BD0100] px-5 text-sm font-black text-white shadow-sm hover:bg-[#A20100]">+ Tambah Menu</button>
            <div className="flex rounded-xl bg-[#EADDDD] p-1">
              {(["Menu", "Laporan", "Pengaturan", "Staf", "Reward"] as const).map((item) => (<button key={item} type="button" onClick={() => setTab(item)} className={`min-h-10 rounded-lg px-5 text-sm font-black ${tab === item ? "bg-white text-[#BD0100] shadow-sm" : "text-[#725F5F]"}`}>{item}</button>))}
            </div>
          </div>
        </div>

        {tab === "Menu" ? (
          <div className="overflow-x-auto rounded-2xl border border-[#E8DADA] bg-white shadow-sm">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-[#FFF2F2] text-xs uppercase tracking-wide text-[#7B6666]">
                <tr>{["Nama", "Kategori", "Ingredient", "Allergen", "Status", "Aksi"].map((h) => (<th key={h} className="px-4 py-4 font-black">{h}</th>))}</tr>
              </thead>
              <tbody className="divide-y divide-[#EFE2E2]">
                {menus.map((menu, index) => (
                  <tr key={menu.id} className="hover:bg-[#FFF9F9]">
                    <td className="px-4 py-4 font-black"><div className="flex items-center gap-2"><ItemAvatar name={menu.name} accent={menu.accent} size="sm" />{menu.name}</div></td>
                    <td className="px-4 py-4 text-sm font-bold">{menu.category}</td>
                    <td className="max-w-xs px-4 py-4 text-sm font-semibold text-[#765F5F]">{menu.ingredients.map((i) => i.label).join(", ")}</td>
                    <td className="px-4 py-4 text-sm font-bold text-[#A20100]">{menu.allergens.join(", ") || "—"}</td>
                    <td className="px-4 py-4"><span className="rounded-full bg-[#E8F7EB] px-3 py-1 text-xs font-black text-[#28763D]">Aktif</span></td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => { setError(""); setEditing(index); }} className="min-h-10 rounded-xl bg-[#FFE6E6] px-4 text-sm font-black text-[#BD0100]">Edit</button>
                        <button type="button" onClick={() => setDeletingId(menu.id)} className="min-h-10 rounded-xl bg-[#F3E6E6] px-4 text-sm font-black text-[#A20100] hover:bg-[#FFE6E6]">Hapus</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tab === "Laporan" ? (
          loadingReport ? (
            <div className="flex min-h-[300px] items-center justify-center text-sm font-black text-[#BD0100]">Memuat laporan...</div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="p-5"><p className="text-sm font-bold text-[#806B6B]">Total staf terdaftar</p><p className="mt-2 text-4xl font-black text-[#BD0100]">{reportStats?.totalStaff ?? 0}</p><p className="mt-2 text-xs font-bold text-[#2E7A43]">Semua akun staf</p></Card>
              <Card className="p-5"><p className="text-sm font-bold text-[#806B6B]">Sesi misi hari ini</p><p className="mt-2 text-4xl font-black text-[#BD0100]">{reportStats?.totalSessionsToday ?? 0}</p><p className="mt-2 text-xs font-bold text-[#2E7A43]">Rata-rata skor: {reportStats?.averageScoreToday ?? 0}</p></Card>
              <Card className="p-5"><p className="text-sm font-bold text-[#806B6B]">Completion rate hari ini</p><p className="mt-2 text-4xl font-black text-[#BD0100]">{reportStats?.completionRateToday ?? 0}%</p><div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F0DDDD]"><div className="h-full rounded-full bg-[#BD0100]" style={{ width: `${reportStats?.completionRateToday ?? 0}%` }} /></div></Card>
              <Card className="p-5 lg:col-span-2">
                <h2 className="font-black">5 menu paling sering salah</h2>
                {reportMissed.length === 0 ? (<p className="mt-4 text-sm font-semibold text-[#897777]">Belum ada data kesalahan.</p>) : (
                  <div className="mt-4 space-y-3">{reportMissed.map((item) => (<div key={item.id}><div className="flex justify-between text-xs font-bold"><span>{item.name}</span><span>{item.percentage}%</span></div><div className="mt-1 h-2 rounded-full bg-[#F0DDDD]"><div className="h-full rounded-full bg-[#BD0100]" style={{ width: `${item.percentage}%` }} /></div></div>))}</div>
                )}
              </Card>
              <Card className="p-5 lg:col-span-3">
                <h2 className="font-black">Belum bermain dalam 3 hari</h2>
                {reportInactive.length === 0 ? (<p className="mt-4 text-sm font-semibold text-[#2B7A41]">Semua staf aktif! 🎉</p>) : (
                  <div className="mt-4 grid gap-3 md:grid-cols-3">{reportInactive.map((person) => (<div key={person.id} className="flex items-center gap-3 rounded-xl bg-[#FFF2F2] p-3"><span className="flex size-10 items-center justify-center rounded-full bg-[#E9D5D5] font-black text-[#850100]">{person.name[0]}</span><div><p className="text-sm font-black">{person.name}</p><p className="text-xs font-bold text-[#806B6B]">Tidak aktif {person.daysInactive >= 999 ? "belum pernah" : `${person.daysInactive} hari`}</p></div></div>))}</div>
                )}
              </Card>
            </div>
          )
        ) : tab === "Pengaturan" ? (
          <div className="max-w-2xl">
            <Card className="p-6">
              <h2 className="text-xl font-black">Pengaturan Misi Harian</h2>
              <p className="mt-1 text-sm font-semibold text-[#806B6B]">Atur jumlah soal, komposisi mode, dan tingkat kesulitan (timer) untuk misi harian staf.</p>
              {settingsError && <p className="mt-4 rounded-xl bg-[#FFE6E6] p-3 text-sm font-bold text-[#BD0100]">{settingsError}</p>}
              {settingsSuccess && <p className="mt-4 rounded-xl bg-[#E8F7EB] p-3 text-sm font-bold text-[#28763D]">Pengaturan berhasil disimpan!</p>}

              <label className="mt-6 block text-xs font-extrabold text-[#5E4949]">Misi per Hari (1–5)</label>
              <input type="number" min={1} max={5} value={settings.missions_per_day} onChange={(e) => setSettings({ ...settings, missions_per_day: Math.max(1, Math.min(5, Number(e.target.value) || 1)) })} className="mt-2 min-h-12 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" />

              <label className="mt-6 block text-xs font-extrabold text-[#5E4949]">Soal per Misi (1–20)</label>
              <input type="number" min={1} max={20} value={settings.quest_count} onChange={(e) => setSettings({ ...settings, quest_count: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} className="mt-2 min-h-12 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" />

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div><label className="block text-xs font-extrabold text-[#5E4949]">Mode Resep</label><input type="number" min={0} value={settings.mode_recipe} onChange={(e) => setSettings({ ...settings, mode_recipe: Math.max(0, Number(e.target.value) || 0) })} className="mt-2 min-h-12 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" /></div>
                <div><label className="block text-xs font-extrabold text-[#5E4949]">Mode Tebak</label><input type="number" min={0} value={settings.mode_guess} onChange={(e) => setSettings({ ...settings, mode_guess: Math.max(0, Number(e.target.value) || 0) })} className="mt-2 min-h-12 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" /></div>
                <div><label className="block text-xs font-extrabold text-[#5E4949]">Mode Penyusup</label><input type="number" min={0} value={settings.mode_intruder} onChange={(e) => setSettings({ ...settings, mode_intruder: Math.max(0, Number(e.target.value) || 0) })} className="mt-2 min-h-12 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" /></div>
              </div>
              <p className="mt-2 text-xs font-semibold text-[#8B7777]">Total mode saat ini: {settings.mode_recipe + settings.mode_guess + settings.mode_intruder} (harus sama dengan soal per misi).</p>

              <div className="mt-8 border-t border-[#E9DADA] pt-6">
                <h3 className="text-lg font-black">Sumber Menu Misi</h3>
                <p className="mt-1 text-sm font-semibold text-[#806B6B]">Pilih apakah misi diacak otomatis atau pilih menu manual.</p>

                <label className="mt-4 block text-xs font-extrabold text-[#5E4949]">Filter Kategori</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(["all", "Makanan", "Minuman"] as const).map((cat) => (<button key={cat} type="button" onClick={() => setSettings({ ...settings, category_filter: cat })} className={`min-h-12 rounded-xl border-2 font-black ${settings.category_filter === cat ? "border-[#BD0100] bg-[#FFF0F0] text-[#BD0100]" : "border-[#E9DADA] text-[#725D5D]"}`}>{cat === "all" ? "Semua" : cat}</button>))}
                </div>

                <label className="mt-4 block text-xs font-extrabold text-[#5E4949]">Mode Pemilihan Menu</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(["auto", "manual"] as const).map((mode) => (<button key={mode} type="button" onClick={() => setSettings({ ...settings, quest_mode: mode })} className={`min-h-12 rounded-xl border-2 font-black ${settings.quest_mode === mode ? "border-[#BD0100] bg-[#FFF0F0] text-[#BD0100]" : "border-[#E9DADA] text-[#725D5D]"}`}>{mode === "auto" ? "Acak Otomatis" : "Pilih Manual"}</button>))}
                </div>

                {settings.quest_mode === "manual" && (
                  <div className="mt-4 rounded-2xl border border-[#E9DADA] bg-[#FFF9F9] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-black text-[#382727]">Menu terpilih: {settings.manual_menu_ids.length}</p>
                      <button type="button" onClick={resetManualMenus} className="min-h-9 rounded-full bg-[#FFE6E6] px-3 text-xs font-black text-[#BD0100]">Acak Ulang (Kosongkan)</button>
                    </div>
                    <input type="text" value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)} placeholder="Cari menu..." className="mt-3 min-h-10 w-full rounded-xl border-2 border-[#EBD3D3] bg-white px-3 text-sm font-bold outline-none focus:border-[#BD0100]" />
                    <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
                      {filteredMenusForManual.map((menu) => {
                        const checked = settings.manual_menu_ids.includes(menu.id);
                        return (
                          <button key={menu.id} type="button" onClick={() => toggleManualMenu(menu.id)} className={`flex w-full items-center gap-2 rounded-xl border-2 px-3 py-2 text-left ${checked ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#E9DADA] bg-white"}`}>
                            <span className={`flex size-5 items-center justify-center rounded-md border-2 ${checked ? "border-[#BD0100] bg-[#BD0100] text-white" : "border-[#E9DADA]"}`}>{checked ? "✓" : ""}</span>
                            <ItemAvatar name={menu.name} accent={menu.accent} size="sm" />
                            <span className="text-sm font-extrabold text-[#382727]">{menu.name}</span>
                            <span className="ml-auto text-[10px] font-bold text-[#897777]">{menu.category}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8"><Button onClick={handleSaveSettings} icon="check" disabled={savingSettings}>{savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}</Button></div>
            </Card>
          </div>
        ) : tab === "Staf" ? (
          loadingStaff ? (
            <div className="flex min-h-[300px] items-center justify-center text-sm font-black text-[#BD0100]">Memuat staf...</div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#E8DADA] bg-white shadow-sm">
              <table className="w-full min-w-[700px] text-left">
                <thead className="bg-[#FFF2F2] text-xs uppercase tracking-wide text-[#7B6666]">
                  <tr>{["#", "Nama Staf", "Total EXP", "Border Saat Ini", "Pilih Border"].map((h) => (<th key={h} className="px-4 py-4 font-black">{h}</th>))}</tr>
                </thead>
                <tbody className="divide-y divide-[#EFE2E2]">
                  {staffList.map((staff, idx) => (
                    <tr key={staff.id} className="hover:bg-[#FFF9F9]">
                      <td className="px-4 py-4 text-sm font-black text-[#8D7777]">{idx + 1}</td>
                      <td className="px-4 py-4 font-black">{staff.full_name || "Staf"}</td>
                      <td className="px-4 py-4 text-sm font-bold text-[#BD0100]">{staff.total_points ?? 0} EXP</td>
                      <td className="px-4 py-4 text-sm font-bold">{BORDER_LABELS[(staff.border_style ?? "none") as keyof typeof BORDER_LABELS] || "Tanpa Border"}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {(Object.keys(BORDER_LABELS) as (keyof typeof BORDER_LABELS)[]).map((b) => (
                            <button key={b} type="button" onClick={() => handleSetBorder(staff.id, b)} className={`min-h-9 rounded-lg px-2.5 text-xs font-black ${staff.border_style === b ? "bg-[#BD0100] text-white" : "bg-[#F3E6E6] text-[#725D5D]"}`}>{BORDER_LABELS[b]}</button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          /* TAB REWARD */
          <div className="max-w-2xl">
            <Card className="p-6">
              <h2 className="text-xl font-black">🎖️ Reward Border</h2>
              <p className="mt-1 text-sm font-semibold text-[#806B6B]">Buat reward border untuk player yang menyelesaikan sejumlah misi.</p>
              <div className="mt-4 grid gap-2 md:grid-cols-2">
                <input type="text" placeholder="Nama Reward" value={rewardForm.name} onChange={(e) => setRewardForm({ ...rewardForm, name: e.target.value })} className="min-h-10 rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-3 text-sm font-bold outline-none focus:border-[#BD0100]" />
                <input type="text" placeholder="Deskripsi" value={rewardForm.description} onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })} className="min-h-10 rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-3 text-sm font-bold outline-none focus:border-[#BD0100]" />
                <select value={rewardForm.borderStyle} onChange={(e) => setRewardForm({ ...rewardForm, borderStyle: e.target.value })} className="min-h-10 rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-3 text-sm font-bold outline-none focus:border-[#BD0100]">
                  {Object.entries(BORDER_LABELS).filter(([k]) => k !== "none").map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
                </select>
                <input type="number" min={1} placeholder="Syarat misi selesai" value={rewardForm.requiredCompletedMissions} onChange={(e) => setRewardForm({ ...rewardForm, requiredCompletedMissions: Math.max(1, Number(e.target.value) || 1) })} className="min-h-10 rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-3 text-sm font-bold outline-none focus:border-[#BD0100]" />
              </div>
              <button type="button" onClick={async () => {
                if (!rewardForm.name.trim()) return;
                setRewardLoading(true);
                try { await createBorderReward({ ...rewardForm }); const list = await fetchBorderRewards(); setRewards(list); setRewardForm({ name: "", description: "", borderStyle: "gold", requiredCompletedMissions: 5 }); }
                catch (err) { console.error(err); }
                finally { setRewardLoading(false); }
              }} className="mt-3 min-h-10 rounded-xl bg-[#BD0100] px-5 text-sm font-black text-white" disabled={rewardLoading}>{rewardLoading ? "Menyimpan..." : "Tambah Reward"}</button>
            </Card>
            <div className="mt-4 space-y-2">
              {rewards.map((r) => (
                <Card key={r.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-black text-[#382727]">{r.name}</p>
                    <p className="text-xs text-[#897777]">{r.description}</p>
                    <p className="text-[10px] font-bold text-[#897777]">Butuh {r.required_completed_missions} misi · Border: {BORDER_LABELS[r.border_style as keyof typeof BORDER_LABELS]}</p>
                  </div>
                  <button type="button" onClick={async () => { await deleteBorderReward(r.id); setRewards((items) => items.filter((x) => x.id !== r.id)); }} className="min-h-9 rounded-lg bg-[#FFE6E6] px-3 text-xs font-black text-[#BD0100]">Hapus</button>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>

      {draft && (
        <>
          <button type="button" aria-label="Tutup panel edit" onClick={closePanel} className="fixed inset-0 z-40 bg-[#2D1717]/35" />
          <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div><p className="text-xs font-black uppercase tracking-wide text-[#BD0100]">{editing === -1 ? "Tambah menu" : "Edit menu"}</p><h2 className="mt-1 text-2xl font-black">{editing === -1 ? "Menu Baru" : draft.name}</h2></div>
              <button type="button" onClick={closePanel} className="flex size-11 items-center justify-center rounded-full bg-[#F4E7E7] font-black">×</button>
            </div>
            {error && <p className="mt-3 rounded-xl bg-[#FFE6E6] p-3 text-sm font-bold text-[#BD0100]">{error}</p>}

            <label className="mt-6 block text-xs font-extrabold text-[#5E4949]">Nama Menu</label>
            <input type="text" value={draft.name} onChange={(e) => updateDraft({ name: e.target.value })} placeholder="Contoh: Nasi Uduk" className="mt-2 min-h-12 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" />

            {editing === -1 && (
              <>
                <label className="mt-4 block text-xs font-extrabold text-[#5E4949]">Kategori</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(["Makanan", "Minuman"] as const).map((cat) => (<button key={cat} type="button" onClick={() => updateDraft({ category: cat })} className={`min-h-12 rounded-xl border-2 font-black ${draft.category === cat ? "border-[#BD0100] bg-[#FFF0F0] text-[#BD0100]" : "border-[#E9DADA] text-[#725D5D]"}`}>{cat}</button>))}
                </div>
                <label className="mt-4 block text-xs font-extrabold text-[#5E4949]">Emoji</label>
                <input type="text" value={draft.emoji} onChange={(e) => updateDraft({ emoji: e.target.value })} placeholder="🍽️" maxLength={4} className="mt-2 min-h-12 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" />
                <label className="mt-4 block text-xs font-extrabold text-[#5E4949]">Deskripsi</label>
                <textarea value={draft.description} onChange={(e) => updateDraft({ description: e.target.value })} placeholder="Deskripsi singkat menu..." className="mt-2 min-h-24 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-4 py-3 font-bold text-[#3E2A2A] outline-none focus:border-[#BD0100]" />
              </>
            )}

            <div className="mt-7 flex items-center justify-between">
              <div><h3 className="font-black">Ingredient</h3><p className="text-sm font-semibold text-[#806C6C]">Pilih semua bahan utama.</p></div>
              <button type="button" onClick={() => setShowNewIngredientForm((v) => !v)} className="min-h-9 rounded-full bg-[#FFE6E6] px-3 text-xs font-black text-[#BD0100]">+ Bahan Baru</button>
            </div>
            {showNewIngredientForm && (
              <div className="mt-3 rounded-xl border-2 border-dashed border-[#E9DADA] bg-[#FFF9F9] p-3">
                <div className="grid grid-cols-3 gap-2">
                  <input type="text" value={newIngredient.label} onChange={(e) => setNewIngredient({ ...newIngredient, label: e.target.value })} placeholder="Nama bahan" className="col-span-2 min-h-10 rounded-lg border border-[#EBD3D3] bg-white px-3 text-sm font-bold outline-none focus:border-[#BD0100]" />
                  <input type="text" value={newIngredient.emoji} onChange={(e) => setNewIngredient({ ...newIngredient, emoji: e.target.value })} placeholder="🍅" maxLength={4} className="min-h-10 rounded-lg border border-[#EBD3D3] bg-white px-3 text-center text-lg font-bold outline-none focus:border-[#BD0100]" />
                </div>
                <label className="mt-2 flex items-center gap-2 text-xs font-bold text-[#5E4949]"><input type="checkbox" checked={newIngredient.allergen} onChange={(e) => setNewIngredient({ ...newIngredient, allergen: e.target.checked })} className="size-4 accent-[#BD0100]" />Mengandung alergen</label>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={handleAddNewIngredient} className="min-h-9 flex-1 rounded-lg bg-[#BD0100] text-xs font-black text-white">Tambah</button>
                  <button type="button" onClick={() => setShowNewIngredientForm(false)} className="min-h-9 rounded-lg bg-[#F3E6E6] px-3 text-xs font-black text-[#725D5D]">Batal</button>
                </div>
              </div>
            )}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {allIngredientOptions.map((ingredient) => {
                const active = draft.ingredients.some((i) => i.label === ingredient.label);
                return (
                  <button key={ingredient.label} type="button" onClick={() => toggleIngredient(ingredient)} className={`min-h-20 rounded-xl border-2 p-2 text-center ${active ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#E9DADA]"}`}>
                    <ItemAvatar name={ingredient.label} size="lg" className="mx-auto mb-1" />
                    <span className="mt-1 block text-[10px] font-black">{ingredient.label}</span>
                  </button>
                );
              })}
            </div>
            <h3 className="mt-7 font-black">Allergen</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Kacang", "Udang", "Susu", "Gluten", "Telur"].map((allergen) => {
                const active = draft.allergens.includes(allergen);
                return (<button key={allergen} type="button" onClick={() => updateDraft({ allergens: active ? draft.allergens.filter((v) => v !== allergen) : [...draft.allergens, allergen] })} className={`min-h-11 rounded-full px-4 text-sm font-black ${active ? "bg-[#BD0100] text-white" : "bg-[#F3E6E6] text-[#725D5D]"}`}>{allergen}</button>);
              })}
            </div>
            <div className="mt-8"><Button onClick={handleSave} icon="check" disabled={saving}>{saving ? "Menyimpan..." : "Simpan perubahan"}</Button></div>
          </aside>
        </>
      )}

      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C1717]/55 p-4 backdrop-blur-sm sm:items-center">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-[28px] bg-white p-5 shadow-2xl">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#FFE6E6] text-[#BD0100]"><Icon name="warning" className="size-6" /></div>
            <h2 className="mt-3 text-center text-xl font-black">Hapus menu ini?</h2>
            <p className="mt-1 text-center text-sm font-semibold text-[#776464]">Menu akan dihapus permanen dan tidak bisa dikembalikan.</p>
            <div className="mt-5 space-y-2">
              <Button variant="secondary" onClick={() => setDeletingId(null)} disabled={deleteLoading}>Batal</Button>
              <button type="button" onClick={handleDelete} disabled={deleteLoading} className="min-h-12 w-full rounded-xl text-sm font-black text-[#BD0100] disabled:opacity-50">{deleteLoading ? "Menghapus..." : "Ya, hapus"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}