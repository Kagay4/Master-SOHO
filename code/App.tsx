import { useEffect, useMemo, useRef, useState, type DragEvent, type TouchEvent } from "react";
import {
  BottomNav, Button, Card, Icon, IngredientTile, MenuMascot,
  type Ingredient, type NavItem,
} from "./components/menu-ui";
import {
  LoginScreen, MissionFlow, RankingScreen, ResultScreen, AdminScreen,
  type MissionResult,
} from "./components/flows";
import { fetchMenus, fetchDistractors, type MenuItem } from "./data/menus";
import {
  supabase, saveMissionResult, fetchWeakestMenus,
  fetchTodayProgress, fetchTodayLeaderboard,
  fetchPlayerLevel,
  fetchOtherStaff, createPvpBet, fetchPvpIncoming, fetchPvpOutgoing,
  acceptPvpBet, cancelPvpBet, fetchPvpHistory, submitPvpResult,
  fetchPlayerProfile, updateAvatarCharacter,
  CHARACTER_OPTIONS,
  fetchBorderRewards, claimBorderReward,
  type WeakestMenu, type TodayProgress, type TodayLeaderboardEntry, type LevelInfo,
  type PlayerDifficulty, type PvpBet, type PlayerProfile, type BorderReward,
} from "./lib/supabase";
import { ItemAvatar } from "./components/ItemAvatar";

type View = "home" | "learn" | "detail" | "practice" | "mission" | "result" | "ranking";
type AnswerState = "idle" | "correct" | "wrong";

const navigation: NavItem[] = [
  { label: "Beranda", icon: "home" },
  { label: "Belajar", icon: "book" },
  { label: "Latihan", icon: "target" },
  { label: "Peringkat", icon: "trophy" },
];

function PhotoPlaceholder({ menu, large = false }: { menu: MenuItem; large?: boolean }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${large ? "h-52 rounded-[28px]" : "h-28 rounded-2xl"}`} role="img" aria-label={`Foto ${menu.name}`}>
      <ItemAvatar name={menu.name} accent={menu.accent} size="full" className={large ? "h-52" : "h-28"} />
      <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-extrabold text-[#7D0000] shadow-sm">Foto menu</span>
    </div>
  );
}

function ProgressRing({ completed, total }: { completed: number; total: number }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? Math.min(1, completed / total) : 0;
  return (
    <div className="relative size-28 shrink-0">
      <svg className="-rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#FFDADA" strokeWidth="9" />
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#BD0100" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} strokeLinecap="round" strokeWidth="9" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <strong className="text-2xl font-black text-[#BD0100]">{completed}/{total}</strong>
        <span className="text-[9px] font-extrabold uppercase tracking-wide text-[#7A6666]">Misi</span>
      </div>
    </div>
  );
}

function HomeScreen({
  menus,
  onStart,
  onLogout,
}: {
  menus: MenuItem[];
  onStart: (difficulty: PlayerDifficulty) => void;
  onLogout: () => void;
}) {
  const [weakest, setWeakest] = useState<WeakestMenu[]>([]);
  const [loadingWeakest, setLoadingWeakest] = useState(true);
  const [todayProgress, setTodayProgress] = useState<TodayProgress | null>(null);
  const [todayBoard, setTodayBoard] = useState<TodayLeaderboardEntry[]>([]);
  const [levelInfo, setLevelInfo] = useState<LevelInfo | null>(null);
  const [loadingHome, setLoadingHome] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [rewards, setRewards] = useState<BorderReward[]>([]);

  const [characterOpen, setCharacterOpen] = useState(false);
  const [characterMsg, setCharacterMsg] = useState("");
  const [rewardOpen, setRewardOpen] = useState(false);
  const [rewardMsg, setRewardMsg] = useState("");

  // PvP
  const [pvpOpen, setPvpOpen] = useState(false);
  const [otherStaff, setOtherStaff] = useState<{ id: string; full_name: string; total_points: number }[]>([]);
  const [incomingBets, setIncomingBets] = useState<PvpBet[]>([]);
  const [outgoingBets, setOutgoingBets] = useState<PvpBet[]>([]);
  const [pvpOpponent, setPvpOpponent] = useState<string>("");
  const [pvpStake, setPvpStake] = useState<number>(50);
  const [pvpMsg, setPvpMsg] = useState("");
  const [pvpHistory, setPvpHistory] = useState<PvpBet[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        if (active) setUserId(user.id);
        const [weakList, progress, board, level, prof, rew] = await Promise.all([
          fetchWeakestMenus(user.id).catch(() => []),
          fetchTodayProgress(user.id).catch(() => null),
          fetchTodayLeaderboard(3).catch(() => []),
          fetchPlayerLevel(user.id).catch(() => null),
          fetchPlayerProfile(user.id).catch(() => null),
          fetchBorderRewards().catch(() => []),
        ]);
        if (!active) return;
        setWeakest(weakList);
        setTodayProgress(progress);
        setTodayBoard(board);
        setLevelInfo(level);
        setProfile(prof);
        setRewards(rew);
      } catch (err) {
        console.error("Gagal load home data:", err);
      } finally {
        if (active) { setLoadingWeakest(false); setLoadingHome(false); }
      }
    })();
    return () => { active = false; };
  }, []);

  const refreshPvp = async () => {
    if (!userId) return;
    try {
      const [others, incoming, outgoing, history] = await Promise.all([
        fetchOtherStaff(userId), fetchPvpIncoming(userId), fetchPvpOutgoing(userId), fetchPvpHistory(userId, 5),
      ]);
      setOtherStaff(others); setIncomingBets(incoming); setOutgoingBets(outgoing); setPvpHistory(history);
    } catch (err) { console.error(err); }
  };

  const openPvp = async () => { setPvpOpen(true); setPvpMsg(""); await refreshPvp(); };
  const openCharacter = () => { setCharacterOpen(true); setCharacterMsg(""); };

  const handlePickCharacter = async (characterId: string) => {
    if (!userId) return;
    try {
      await updateAvatarCharacter(userId, characterId);
      setProfile((p) => p ? { ...p, avatar_character: characterId } : p);
      setCharacterMsg("Karakter diperbarui!");
    } catch (err: any) { setCharacterMsg(err.message || "Gagal update karakter."); }
  };

  const openRewards = async () => {
    setRewardOpen(true); setRewardMsg("");
    try { const list = await fetchBorderRewards(); setRewards(list); } catch (err) { console.error(err); }
  };
  const handleClaimReward = async (reward: BorderReward) => {
    if (!userId) return;
    try {
      await claimBorderReward(userId, reward);
      setRewardMsg(`Border ${reward.name} berhasil dipakai!`);
      const prof = await fetchPlayerProfile(userId).catch(() => null);
      if (prof) setProfile(prof);
    } catch (err: any) { setRewardMsg(err.message || "Gagal klaim reward."); }
  };

  const completedToday = todayProgress?.completedToday ?? 0;
  const totalToday = todayProgress?.totalToday ?? 1;
  const questPerMission = todayProgress?.questPerMission ?? 10;
  const todayDone = completedToday >= totalToday;
  const progressPercent = totalToday > 0 ? Math.min(100, Math.round((completedToday / totalToday) * 100)) : 0;

  const characterId = profile?.avatar_character ?? "chef";
  const characterOpt = CHARACTER_OPTIONS.find((c) => c.id === characterId) ?? CHARACTER_OPTIONS[0];

  return (
    <>
      <header className="relative flex items-center justify-between px-5 pb-5 pt-[max(22px,env(safe-area-inset-top))]">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#BD0100]">MenuMaster</p>
          <h1 className="mt-1 text-[27px] font-black leading-tight text-[#2D2020]">Halo, {profile?.full_name ?? "Rina"}!</h1>
          <div className="mt-1 flex items-center gap-2">
            {levelInfo && <span className="rounded-full bg-[#BD0100] px-2 py-0.5 text-[10px] font-black text-white shadow-sm">Lv {levelInfo.level}</span>}
            <span className="text-[10px] font-bold text-[#897777]">{profile?.completed_missions ?? 0} misi selesai</span>
          </div>
          {levelInfo && (
            <div className="mt-1.5 w-40">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#7A6666]">
                <span>{levelInfo.currentExp}/{levelInfo.requiredExp} EXP</span>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[#F0DADA]">
                <div className="h-full rounded-full bg-[#BD0100] transition-[width] duration-500" style={{ width: `${Math.min(100, Math.round(levelInfo.progress * 100))}%` }} />
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onLogout} className="flex min-h-10 items-center gap-1 rounded-full bg-white px-3 text-xs font-extrabold text-[#BD0100] shadow-sm transition-transform active:scale-95" title="Keluar">
            <Icon name="arrow" className="size-4 rotate-180" />Keluar
          </button>
          {/* Maskot bisa diklik untuk diganti */}
          <button type="button" onClick={openCharacter} className="relative flex size-16 items-center justify-center rounded-2xl bg-[#FFE9E9] shadow-[0_6px_18px_rgba(189,1,0,0.16)] transition-transform active:scale-95" title="Ganti Karakter">
            {characterOpt.id === "chef" ? (
              <MenuMascot className="size-[70px] translate-y-1" />
            ) : (
              <span className="text-[44px] leading-none">{characterOpt.emoji}</span>
            )}
          </button>
        </div>
      </header>

      <main className="relative space-y-4 px-4 pb-28">
        <Card className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#FFE7E7] text-[#BD0100]"><Icon name="flame" className="size-7 fill-[#BD0100]/15" /></span>
            <div>
              <p className="text-xs font-bold text-[#7F6C6C]">Runtunan belajarmu</p>
              <p className="text-xl font-black text-[#382727]">4 hari</p>
            </div>
          </div>
          <span className="rounded-full bg-[#FFF0F0] px-3 py-1.5 text-xs font-extrabold text-[#BD0100]">Terbaik: 7</span>
        </Card>

        <Card className="relative overflow-hidden border-0 p-5 shadow-[0_12px_30px_rgba(189,1,0,0.25)]" style={{ backgroundColor: "#FFF2F2" }}>
          <div className="pointer-events-none absolute -right-8 -top-12 size-36 rounded-full bg-[#BD0100]/8" />
          <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#BD0100]">Misi Hari Ini</span>
          <h2 className="mt-2 max-w-[220px] text-[25px] font-black leading-tight text-[#2D2020]">
            {todayDone ? "Semua misi selesai! 🎉" : completedToday > 0 ? `Misi ${completedToday + 1} dari ${totalToday}` : "Seberapa hafal kamu?"}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-bold text-[#6F5D5D]">
            <span>{questPerMission} soal/misi</span>
            <span aria-hidden="true">·</span>
            <span>{totalToday} misi</span>
          </div>
          <div className="mt-4 max-w-[240px]">
            <div className="flex items-center justify-between text-xs font-bold text-[#6F5D5D]">
              <span>Progress hari ini</span>
              <span>{completedToday}/{totalToday} misi</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#F0DADA]">
              <div className="h-full rounded-full bg-[#BD0100] transition-[width] duration-500" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
          <MenuMascot className="absolute right-3 top-2 size-24" />

          <div className="relative z-10 mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onStart("normal")} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#BD0100] bg-white px-3 text-xs font-black text-[#BD0100] active:scale-95">
              <span>Normal</span><span className="rounded-full bg-[#FFE6E6] px-2 py-0.5 text-[10px]">+5 / -5 · 30s</span>
            </button>
            <button type="button" onClick={() => onStart("hard")} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#BD0100] bg-[#BD0100] px-3 text-xs font-black text-white active:scale-95">
              <span>Hard</span><span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">+15 / -15 · 15s</span>
            </button>
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-black text-[#382727]">🏆 Top 3 Hari Ini</h3>
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#8B7777]">Live</span>
          </div>
          {loadingHome ? <p className="text-xs font-semibold text-[#897777]">Memuat...</p>
            : todayBoard.length === 0 ? <p className="text-xs font-semibold text-[#897777]">Belum ada yang bermain hari ini. Jadi yang pertama!</p>
            : (
              <div className="space-y-2">
                {todayBoard.map((entry, idx) => {
                  const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉";
                  return (
                    <div key={entry.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF5F5] px-3 py-2">
                      <div className="flex items-center gap-2"><span className="text-base">{medal}</span><span className="text-sm font-extrabold text-[#382727]">{entry.name}</span></div>
                      <span className="text-sm font-black text-[#BD0100]">{entry.score} XP</span>
                    </div>
                  );
                })}
              </div>
            )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div><h3 className="text-sm font-black text-[#382727]">🎖️ Reward Border</h3><p className="text-xs font-semibold text-[#897777]">Selesaikan misi untuk buka border!</p></div>
            <Button onClick={openRewards}>Lihat</Button>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div><h3 className="text-sm font-black text-[#382727]">⚔️ Player vs Player</h3><p className="text-xs font-semibold text-[#897777]">Tantang teman, taruhan EXP!</p></div>
            <Button onClick={openPvp}>Main PvP</Button>
          </div>
          {incomingBets.length > 0 && <p className="mt-3 rounded-xl bg-[#FFE6E6] px-3 py-2 text-xs font-bold text-[#BD0100]">Kamu punya {incomingBets.length} tantangan menunggu!</p>}
        </Card>

        <Card className="flex items-center gap-5 p-4.5">
          <ProgressRing completed={completedToday} total={totalToday} />
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#BD0100]">Progresmu</p>
            <h2 className="mt-1 text-xl font-black leading-tight text-[#382727]">Misi selesai</h2>
            <p className="mt-1 text-sm font-semibold leading-snug text-[#7B6A6A]">{todayDone ? "Kerja bagus hari ini!" : "Sedikit lagi, lanjutkan!"}</p>
          </div>
        </Card>

        <section>
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-lg font-black text-[#382727]">Menu terlemahmu</h2>
            <span className="text-xs font-bold text-[#8B7777]">Perlu diulang</span>
          </div>
          <div className="space-y-2.5">
            {loadingWeakest ? <p className="px-1 text-sm font-semibold text-[#897777]">Memuat data...</p>
              : weakest.length === 0 ? <p className="px-1 text-sm font-semibold text-[#897777]">Belum ada menu yang sering salah. Mulai misi dulu!</p>
              : weakest.map((menu) => (
                <Card key={menu.id} className="flex items-center gap-3 p-3">
                  <ItemAvatar name={menu.name} accent={menu.accent} size="lg" className="size-12" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-extrabold text-[#382727]">{menu.name}</p>
                      <span className="text-xs font-black text-[#BD0100]">{menu.percentage}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F2DEDE]">
                      <div className="h-full rounded-full bg-[#BD0100]" style={{ width: `${menu.percentage}%` }} />
                    </div>
                  </div>
                </Card>
              ))}
          </div>
        </section>
      </main>

      {/* CHARACTER MODAL */}
      {characterOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C1717]/55 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-md rounded-[28px] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[#302020]">Ganti Karakter</h2>
              <button type="button" onClick={() => setCharacterOpen(false)} className="flex size-10 items-center justify-center rounded-full bg-[#F4E7E7] text-lg font-black">×</button>
            </div>
            {characterMsg && <p className="mt-3 rounded-xl bg-[#E8F7EB] p-2 text-xs font-bold text-[#28763D]">{characterMsg}</p>}
            <div className="mt-4 grid grid-cols-4 gap-2">
              {CHARACTER_OPTIONS.map((c) => (
                <button key={c.id} type="button" onClick={() => handlePickCharacter(c.id)} className={`flex aspect-square flex-col items-center justify-center rounded-2xl border-2 ${characterId === c.id ? "border-[#BD0100] bg-[#FFF0F0]" : "border-[#E9DADA] bg-[#F9F1F1]"}`}>
                  {c.id === "chef" ? <MenuMascot className="size-14" /> : <span className="text-4xl">{c.emoji}</span>}
                  <span className="mt-1 text-[10px] font-black text-[#382727]">{c.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REWARD MODAL */}
      {rewardOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C1717]/55 p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[#302020]">🎖️ Reward Border</h2>
              <button type="button" onClick={() => setRewardOpen(false)} className="flex size-10 items-center justify-center rounded-full bg-[#F4E7E7] text-lg font-black">×</button>
            </div>
            {rewardMsg && <p className="mt-3 rounded-xl bg-[#E8F7EB] p-2 text-xs font-bold text-[#28763D]">{rewardMsg}</p>}
            <p className="mt-2 text-xs font-semibold text-[#897777]">Kamu sudah menyelesaikan <b>{profile?.completed_missions ?? 0}</b> misi.</p>
            <div className="mt-4 space-y-2">
              {rewards.length === 0 && <p className="text-xs font-semibold text-[#897777]">Belum ada reward dari admin.</p>}
              {rewards.map((r) => {
                const done = (profile?.completed_missions ?? 0) >= r.required_completed_missions;
                return (
                  <div key={r.id} className={`rounded-xl border p-3 ${done ? "border-[#42A85D] bg-[#EDFAF0]" : "border-[#EFE2E2] bg-white"}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-black text-[#382727]">{r.name}</p>
                        <p className="text-xs font-semibold text-[#897777]">{r.description}</p>
                        <p className="text-[10px] font-bold text-[#897777]">Butuh {r.required_completed_missions} misi selesai</p>
                      </div>
                      {done ? (
                        <button type="button" onClick={() => handleClaimReward(r)} className="min-h-9 rounded-lg bg-[#BD0100] px-3 text-xs font-black text-white">Klaim</button>
                      ) : (
                        <span className="text-xs font-bold text-[#BD0100]">{profile?.completed_missions ?? 0}/{r.required_completed_missions}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PVP MODAL */}
      {pvpOpen && userId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C1717]/55 p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[#302020]">⚔️ PvP Taruhan EXP</h2>
              <button type="button" onClick={() => setPvpOpen(false)} className="flex size-10 items-center justify-center rounded-full bg-[#F4E7E7] text-lg font-black">×</button>
            </div>
            {pvpMsg && <p className="mt-3 rounded-xl bg-[#FFE6E6] p-3 text-xs font-bold text-[#BD0100]">{pvpMsg}</p>}

            <div className="mt-4">
              <h3 className="text-sm font-black text-[#382727]">Buat Tantangan Baru</h3>
              <label className="mt-2 block text-[10px] font-extrabold text-[#5E4949]">Pilih Lawan</label>
              <select value={pvpOpponent} onChange={(e) => setPvpOpponent(e.target.value)} className="mt-1 min-h-10 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-3 text-sm font-bold outline-none focus:border-[#BD0100]">
                <option value="">— Pilih Staf —</option>
                {otherStaff.map((s) => (<option key={s.id} value={s.id}>{s.full_name} ({s.total_points} EXP)</option>))}
              </select>
              <label className="mt-2 block text-[10px] font-extrabold text-[#5E4949]">Taruhan EXP (min 10)</label>
              <input type="number" min={10} value={pvpStake} onChange={(e) => setPvpStake(Math.max(10, Number(e.target.value) || 10))} className="mt-1 min-h-10 w-full rounded-xl border-2 border-[#EBD3D3] bg-[#FFF9F9] px-3 text-sm font-bold outline-none focus:border-[#BD0100]" />
              <button type="button" onClick={async () => {
                if (!pvpOpponent) { setPvpMsg("Pilih lawan dulu."); return; }
                try { await createPvpBet({ challengerId: userId, opponentId: pvpOpponent, stake: pvpStake }); setPvpMsg("Tantangan terkirim!"); await refreshPvp(); }
                catch (err: any) { setPvpMsg(err.message || "Gagal membuat tantangan."); }
              }} className="mt-2 min-h-10 w-full rounded-xl bg-[#BD0100] text-xs font-black text-white">Kirim Tantangan</button>
            </div>

            <div className="mt-5 border-t border-[#EFE2E2] pt-4">
              <h3 className="text-sm font-black text-[#382727]">Tantangan Masuk ({incomingBets.length})</h3>
              {incomingBets.length === 0 ? <p className="mt-1 text-xs font-semibold text-[#897777]">Belum ada.</p> : (
                <div className="mt-2 space-y-2">
                  {incomingBets.map((b) => (
                    <div key={b.id} className="rounded-xl border border-[#EFE2E2] p-3">
                      <p className="text-xs font-black text-[#382727]">Taruhan: {b.stake} EXP</p>
                      <div className="mt-2 flex gap-2">
                        <button type="button" onClick={async () => { await acceptPvpBet(b.id); setPvpMsg("Tantangan diterima! Silakan main misi."); await refreshPvp(); }} className="min-h-9 flex-1 rounded-lg bg-[#42A85D] text-xs font-black text-white">Terima</button>
                        <button type="button" onClick={async () => { await cancelPvpBet(b.id); await refreshPvp(); }} className="min-h-9 flex-1 rounded-lg bg-[#F3E6E6] text-xs font-black text-[#725D5D]">Tolak</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-[#EFE2E2] pt-4">
              <h3 className="text-sm font-black text-[#382727]">Tantangan Saya ({outgoingBets.length})</h3>
              {outgoingBets.length === 0 ? <p className="mt-1 text-xs font-semibold text-[#897777]">Belum ada.</p> : (
                <div className="mt-2 space-y-2">
                  {outgoingBets.map((b) => (
                    <div key={b.id} className="rounded-xl border border-[#EFE2E2] p-3">
                      <p className="text-xs font-black text-[#382727]">Status: <span className="capitalize">{b.status}</span> · Taruhan: {b.stake} EXP</p>
                      <p className="text-[10px] text-[#897777]">Skor kamu: {b.challenger_score ?? "—"} | Lawan: {b.opponent_score ?? "—"}</p>
                      {b.status === "accepted" && (
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={async () => { await submitPvpResult({ betId: b.id, role: "challenger", score: Math.floor(Math.random() * 1000) }); setPvpMsg("Skor kamu disubmit!"); await refreshPvp(); }} className="min-h-9 flex-1 rounded-lg bg-[#BD0100] text-xs font-black text-white">Main & Submit Skor</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-[#EFE2E2] pt-4">
              <h3 className="text-sm font-black text-[#382727]">Riwayat Terakhir</h3>
              {pvpHistory.length === 0 ? <p className="mt-1 text-xs font-semibold text-[#897777]">Belum ada.</p> : (
                <div className="mt-2 space-y-1.5">
                  {pvpHistory.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-lg bg-[#FFF5F5] px-2.5 py-1.5 text-[10px] font-bold text-[#6F5D5D]">
                      <span>Taruhan {b.stake} EXP</span><span className="capitalize">{b.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MasteryDots({ value }: { value: number }) {
  return (
    <div className="flex gap-1" aria-label={`Penguasaan ${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((dot) => (<span key={dot} className={`size-2 rounded-full ${dot <= value ? "bg-[#BD0100]" : "bg-[#E8D4D4]"}`} />))}
    </div>
  );
}

function LearnScreen({ menus, onOpen }: { menus: MenuItem[]; onOpen: (index: number) => void }) {
  const [category, setCategory] = useState<"Semua" | "Makanan" | "Minuman">("Semua");
  const filtered = menus.filter((menu) => category === "Semua" || menu.category === category);
  return (
    <>
      <header className="px-5 pb-4 pt-[max(24px,env(safe-area-inset-top))]">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#BD0100]">Kenali menumu</p>
        <h1 className="mt-1 text-[28px] font-black text-[#2D2020]">Belajar</h1>
      </header>
      <main className="pb-28">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4">
          {(["Semua", "Makanan", "Minuman"] as const).map((chip) => (<button key={chip} type="button" onClick={() => setCategory(chip)} className={`min-h-12 shrink-0 rounded-full px-5 text-sm font-extrabold transition-colors ${category === chip ? "bg-[#BD0100] text-white" : "border border-[#EDD4D4] bg-white text-[#6F5B5B]"}`}>{chip}</button>))}
        </div>
        <div className="grid grid-cols-2 gap-3 px-4">
          {filtered.map((menu) => {
            const index = menus.findIndex((item) => item.id === menu.id);
            return (
              <button key={menu.id} type="button" onClick={() => onOpen(index)} className="rounded-[22px] border border-[#F1D8D8] bg-white p-2.5 text-left shadow-[0_7px_22px_rgba(99,0,0,0.07)] transition-transform active:scale-[0.98]">
                <div className="relative">
                  <PhotoPlaceholder menu={menu} />
                  {menu.is_new && <span className="absolute left-2 top-2 rounded-full bg-[#BD0100] px-2.5 py-1 text-[9px] font-black uppercase tracking-wide text-white shadow-sm">Baru</span>}
                </div>
                <p className="mt-3 min-h-10 text-sm font-black leading-tight text-[#382727]">{menu.name}</p>
                <div className="mt-2 flex items-center justify-between pb-1">
                  <MasteryDots value={menu.mastery ?? 0} />
                  <span className="text-[10px] font-bold text-[#897777]">{menu.mastery ?? 0}/5</span>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </>
  );
}

function MenuDetail({ menus, index, onBack, onMove, onPractice }: { menus: MenuItem[]; index: number; onBack: () => void; onMove: (next: number) => void; onPractice: () => void; }) {
  const menu = menus[index];
  const touchStart = useRef(0);
  if (!menu) return null;
  const onTouchStart = (event: TouchEvent) => { touchStart.current = event.touches[0].clientX; };
  const onTouchEnd = (event: TouchEvent) => {
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 55) onMove((index + (distance < 0 ? 1 : -1) + menus.length) % menus.length);
  };
  return (
    <main className="relative px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="mb-4 flex items-center justify-between">
        <button type="button" onClick={onBack} className="flex min-h-12 items-center gap-2 rounded-full bg-white px-4 text-sm font-extrabold text-[#5D4848] shadow-sm">
          <span className="rotate-180"><Icon name="arrow" className="size-5" /></span>Kembali
        </button>
        <span className="rounded-full bg-[#FFE8E8] px-3 py-2 text-xs font-extrabold text-[#BD0100]">{index + 1} / {menus.length}</span>
      </div>
      <PhotoPlaceholder menu={menu} large />
      <div className="px-1">
        <div className="mt-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#BD0100]">{menu.category}</p>
            <h1 className="mt-1 text-[27px] font-black leading-tight text-[#2D2020]">{menu.name}</h1>
          </div>
          <MasteryDots value={menu.mastery ?? 0} />
        </div>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-[#6F5D5D]">{menu.description}</p>
      </div>
      <section className="mt-6">
        <h2 className="mb-3 px-1 text-lg font-black text-[#382727]">Bahan utama</h2>
        <div className="grid grid-cols-3 gap-3">{menu.ingredients.map((ingredient) => (<IngredientTile key={ingredient.label} ingredient={ingredient} />))}</div>
      </section>
      <section className="mt-6 rounded-[22px] border border-[#E8AFAF] bg-[#FFF0F0] p-4">
        <div className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#BD0100] text-white"><Icon name="warning" className="size-5" /></span>
          <div>
            <h2 className="font-black text-[#8A0100]">Peringatan alergen</h2>
            <p className="mt-1 text-sm font-semibold text-[#7B4B4B]">{menu.allergens.length ? menu.allergens.join(" · ") : "Tidak ada alergen utama."}</p>
          </div>
        </div>
      </section>
      <p className="my-4 text-center text-xs font-bold text-[#9A8585]">Geser untuk menu lain</p>
      <Button onClick={onPractice} icon="target">Latihan menu ini</Button>
    </main>
  );
}

function PracticeScreen({ menu, onExit, onContinue, missionStep }: { menu: MenuItem; onExit: () => void; onContinue: () => void; missionStep?: { current: number; total: number }; }) {
  const [selected, setSelected] = useState<Ingredient[]>([]);
  const [answer, setAnswer] = useState<AnswerState>("idle");
  const [time, setTime] = useState(30);
  const [hintCount, setHintCount] = useState(0);
  const correctLabels = useMemo(() => menu.ingredients.map((item) => item.label), [menu]);
  const [distractors, setDistractors] = useState<Ingredient[]>([]);
  useEffect(() => { fetchDistractors().then(setDistractors).catch(console.error); }, []);
  const tray = useMemo(() => {
    const requiredDistractors = menu.ingredients.length <= 4 ? 4 : 3;
    return [...menu.ingredients, ...distractors.slice(0, requiredDistractors)].sort((a, b) => a.label.localeCompare(b.label));
  }, [menu, distractors]);

  useEffect(() => { setSelected([]); setAnswer("idle"); setTime(30); setHintCount(0); }, [menu]);
  useEffect(() => {
    if (answer !== "idle" || time <= 0) return;
    const timer = window.setInterval(() => setTime((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [answer, time]);
  useEffect(() => { if (time === 0 && answer === "idle") setAnswer("wrong"); }, [time, answer]);

  const addIngredient = (ingredient: Ingredient) => {
    if (answer !== "idle" || selected.some((i) => i.label === ingredient.label) || selected.length >= menu.ingredients.length) return;
    setSelected((items) => [...items, ingredient]);
  };
  const removeIngredient = (label: string) => { if (answer === "idle") setSelected((items) => items.filter((i) => i.label !== label)); };
  const useHint = () => {
    const missing = menu.ingredients.find((i) => !selected.some((s) => s.label === i.label));
    if (missing && answer === "idle") { addIngredient(missing); setHintCount((v) => v + 1); }
  };
  const checkAnswer = () => {
    const isCorrect = selected.length === correctLabels.length && selected.every((i) => correctLabels.includes(i.label));
    setAnswer(isCorrect ? "correct" : "wrong");
  };
  const wrongLabels = selected.filter((i) => !correctLabels.includes(i.label)).map((i) => i.label);
  const missingLabels = correctLabels.filter((label) => !selected.some((i) => i.label === label));

  return (
    <main className="relative min-h-dvh overflow-hidden pb-6 pt-[max(14px,env(safe-area-inset-top))]">
      {answer === "correct" && (<div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-around text-2xl">{["◆", "●", "★", "■", "●"].map((shape, i) => (<span key={`${shape}-${i}`} className="animate-confetti text-[#BD0100]" style={{ animationDelay: `${i * 90}ms` }}>{shape}</span>))}</div>)}
      <div className="px-4">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onExit} className="flex size-12 items-center justify-center rounded-full bg-white text-[#5D4848] shadow-sm" aria-label="Keluar latihan"><span className="rotate-180"><Icon name="arrow" className="size-5" /></span></button>
          <div className="flex items-center gap-2 text-sm font-black text-[#BD0100]"><Icon name="clock" className="size-5" />00:{String(time).padStart(2, "0")}</div>
          <span className="rounded-full bg-[#FFE8E8] px-3 py-2 text-xs font-extrabold text-[#BD0100]">{Math.max(0, 100 - hintCount * 20)} poin</span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#F0DADA]"><div className={`h-full rounded-full transition-[width] duration-1000 ${time <= 8 ? "bg-[#BD0100]" : "bg-[#E85655]"}`} style={{ width: `${(time / 30) * 100}%` }} /></div>
      </div>
      <div className="mt-4 px-4 text-center">
        <div className="flex items-center justify-center gap-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#BD0100]">Susun Resep</p>
          {missionStep && <span className="rounded-full bg-[#FFE6E6] px-2 py-1 text-[10px] font-black text-[#BD0100]">Soal {missionStep.current}/{missionStep.total}</span>}
        </div>
        <h1 className="mt-1 text-[24px] font-black text-[#2D2020]">{menu.name}</h1>
        <p className="mt-1 text-sm font-bold italic text-[#BD0100]">← Slide untuk menyusun resep →</p>
        <ItemAvatar name={menu.name} accent={menu.accent} size="full" className="mx-auto mt-2 h-20 w-28" />
      </div>
      <section className={`mx-4 mt-4 rounded-[34px] border-4 border-dashed p-4 transition-colors ${menu.category === "Minuman" ? "border-[#E7B7B7] bg-[#FFF7F7]" : "border-[#E4CACA] bg-white"}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const label = e.dataTransfer.getData("text/plain"); const ingredient = tray.find((i) => i.label === label); if (ingredient) addIngredient(ingredient); }}>
        <div className="mb-3 flex items-center justify-center gap-2 text-xs font-extrabold text-[#806B6B]">
          <span className={`text-2xl ${menu.category === "Minuman" ? "" : "rotate-12"}`}>{menu.category === "Minuman" ? "🥛" : "🍽️"}</span>
          {menu.category === "Minuman" ? "Isi gelasnya" : "Isi piringnya"}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: menu.ingredients.length }).map((_, slot) => {
            const ingredient = selected[slot];
            const isWrong = ingredient && wrongLabels.includes(ingredient.label);
            return (
              <button type="button" key={slot} onClick={() => ingredient && removeIngredient(ingredient.label)} className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 text-center transition-all ${ingredient ? isWrong && answer === "wrong" ? "animate-shake border-[#BD0100] bg-[#FFE1E1]" : answer === "correct" ? "glow-success border-[#42A85D] bg-[#E6F7EA]" : "border-[#E9C9C9] bg-[#FFF2F2]" : "border-dashed border-[#E2CDCD] bg-[#FAF7F7]"}`}>
                {ingredient ? (<><ItemAvatar name={ingredient.label} size="md" /><span className="mt-0.5 text-[10px] font-extrabold text-[#4A3535]">{ingredient.label}</span></>) : (<span className="text-xl font-black text-[#D9C4C4]">+</span>)}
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
              <button type="button" onClick={useHint} disabled={selected.length >= menu.ingredients.length} className="min-h-10 rounded-full bg-[#FFE5E5] px-4 text-xs font-extrabold text-[#BD0100] disabled:opacity-40">Petunjuk −20</button>
            </div>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 pb-3">
              {tray.map((ingredient) => {
                const used = selected.some((i) => i.label === ingredient.label);
                return (
                  <button key={ingredient.label} type="button" draggable={!used} onDragStart={(e: DragEvent<HTMLButtonElement>) => e.dataTransfer.setData("text/plain", ingredient.label)} disabled={used} onClick={() => addIngredient(ingredient)} className="relative flex min-h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-2xl border border-[#ECD3D3] bg-white px-1 shadow-sm transition-transform active:scale-95 disabled:opacity-25">
                    <ItemAvatar name={ingredient.label} size="md" />
                    <span className="mt-1 line-clamp-2 text-center text-[10px] font-extrabold leading-tight text-[#4B3838]">{ingredient.label}</span>
                    {ingredient.allergen && <span className="absolute right-1 top-1 size-2.5 rounded-full bg-[#BD0100]" />}
                  </button>
                );
              })}
            </div>
          </section>
          <div className="px-4"><Button onClick={checkAnswer} disabled={selected.length === 0} icon="check">Cek Jawaban</Button></div>
        </>
      ) : (
        <section className={`mx-4 mt-4 rounded-[24px] border p-4 ${answer === "correct" ? "border-[#A8DDB3] bg-[#EDFAF0]" : "border-[#E7A9A9] bg-[#FFF0F0]"}`} role="status">
          <div className="flex items-center gap-3">
            <span className={`flex size-11 items-center justify-center rounded-full text-white ${answer === "correct" ? "bg-[#42A85D]" : "bg-[#BD0100]"}`}><Icon name={answer === "correct" ? "check" : "warning"} className="size-6" /></span>
            <div>
              <h2 className={`text-xl font-black ${answer === "correct" ? "text-[#22743A]" : "text-[#920100]"}`}>{answer === "correct" ? "Benar!" : "Coba lagi"}</h2>
              <p className="text-sm font-semibold text-[#695858]">{answer === "correct" ? "Resepnya pas banget." : "Ini susunan yang benar:"}</p>
            </div>
          </div>
          {answer === "wrong" && (<div className="mt-3 flex flex-wrap gap-1.5">{menu.ingredients.map((ingredient) => (<span key={ingredient.label} className={`rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#7D0100] ${missingLabels.includes(ingredient.label) ? "animate-pulse ring-2 ring-[#BD0100]/30" : ""}`}>{ingredient.emoji} {ingredient.label}</span>))}</div>)}
          <div className="mt-4"><Button onClick={onContinue}>{missionStep && missionStep.current < missionStep.total ? "Lanjut" : "Selesai"}</Button></div>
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
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [todayProgress, setTodayProgress] = useState<TodayProgress | null>(null);
  const [playerDifficulty, setPlayerDifficulty] = useState<PlayerDifficulty>("normal");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        supabase.from("profiles").select("role").eq("id", session.user.id).single().then(({ data }) => {
          if (data?.role) setSession(data.role);
        });
      }
    });
  }, []);

  useEffect(() => {
    if (session !== "none") {
      setLoadingMenus(true);
      fetchMenus().then(setMenus).catch(console.error).finally(() => setLoadingMenus(false));
    }
  }, [session]);

  const refreshTodayProgress = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const p = await fetchTodayProgress(user.id).catch(() => null);
      setTodayProgress(p);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession("none");
    setView("home");
    setActiveTab("Beranda");
  };

  const openPractice = (index = menuIndex) => { setMenuIndex(index); setActiveTab("Latihan"); setView("practice"); };
  const handleNavigation = (label: string) => {
    setActiveTab(label);
    if (label === "Beranda") setView("home");
    if (label === "Belajar") setView("learn");
    if (label === "Latihan") openPractice(0);
    if (label === "Peringkat") setView("ranking");
  };

  if (session === "none") return <LoginScreen onLoginSuccess={(role) => setSession(role)} />;
  if (session === "manager") return <AdminScreen onLogout={handleLogout} />;

  if (loadingMenus) return <div className="flex min-h-dvh items-center justify-center bg-[#F6F1F1] font-black text-[#BD0100]">Memuat data...</div>;

  const showNavigation = view === "home" || view === "learn" || view === "ranking";
  return (
    <div className="min-h-dvh bg-[#F3E6E6] sm:py-6">
      <div className="relative mx-auto min-h-dvh max-w-[430px] overflow-hidden bg-[#FFF9F9] sm:min-h-[844px] sm:rounded-[32px] sm:shadow-[0_24px_70px_rgba(100,0,0,0.16)]">
        <div key={view} className="animate-page">
          {view === "home" && (
            <HomeScreen
              menus={menus}
              onStart={(difficulty) => {
                setPlayerDifficulty(difficulty);
                setRetryIds(undefined);
                setView("mission");
              }}
              onLogout={handleLogout}
            />
          )}
          {view === "learn" && <LearnScreen menus={menus} onOpen={(index) => { setMenuIndex(index); setView("detail"); }} />}
          {view === "detail" && <MenuDetail menus={menus} index={menuIndex} onBack={() => setView("learn")} onMove={setMenuIndex} onPractice={() => openPractice(menuIndex)} />}
          {view === "practice" && <PracticeScreen menu={menus[menuIndex]} onExit={() => { setActiveTab("Belajar"); setView("learn"); }} onContinue={() => { setActiveTab("Belajar"); setView("learn"); }} />}
          {view === "mission" && (
            <MissionFlow
              onlyMenuIds={retryIds}
              playerDifficulty={playerDifficulty}
              onQuit={() => { setRetryIds(undefined); setActiveTab("Beranda"); setView("home"); }}
              onFinish={async (missionResult) => {
                setResult(missionResult);
                setView("result");
                try {
                  const { data: { user } } = await supabase.auth.getUser();
                  if (user) {
                    await saveMissionResult({
                      userId: user.id,
                      score: missionResult.score,
                      correct: missionResult.correct,
                      total: missionResult.total,
                      missedIds: missionResult.missedIds,
                      difficulty: playerDifficulty,
                    });
                  }
                  await refreshTodayProgress();
                } catch (err) {
                  console.error("Gagal simpan misi:", err);
                }
              }}
            />
          )}
          {view === "result" && result && (
            <ResultScreen
              result={result}
              menus={menus}
              todayProgress={todayProgress}
              playerDifficulty={playerDifficulty}
              onRetry={() => { setRetryIds(result.missedIds); setView("mission"); }}
              onHome={() => { setRetryIds(undefined); setActiveTab("Beranda"); setView("home"); }}
            />
          )}
          {view === "ranking" && <RankingScreen menus={menus} />}
        </div>
        {showNavigation && <BottomNav items={navigation} active={activeTab} onChange={handleNavigation} />}
      </div>
    </div>
  );
}
