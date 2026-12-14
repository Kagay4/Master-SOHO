import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables. Cek file .env kamu!");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ==================== AVATAR OPTIONS (emoji lama, tidak dipakai lagi di UI) ====================
export const AVATAR_OPTIONS = [
  "👤", "😀", "😎", "🤓", "🧑‍🍳", "👨‍🍳", "👩‍🍳", "🧑‍🎓", "👨‍🎓", "👩‍🎓",
  "🦊", "🐱", "🐶", "🐼", "🐨", "🦁", "🐯", "🐸", "🐵", "🦄",
  "🌟", "🔥", "💎", "🎯", "🚀", "⚡", "🌈", "🍀", "🌙", "☀️",
];

// ==================== CHARACTER OPTIONS (maskot kanan) ====================
export const CHARACTER_OPTIONS = [
  { id: "chef", label: "Chef SOHO", emoji: "" },
  { id: "cat", label: "Kucing", emoji: "🐱" },
  { id: "fox", label: "Rubah", emoji: "🦊" },
  { id: "star", label: "Bintang", emoji: "⭐" },
  { id: "fire", label: "Api", emoji: "🔥" },
  { id: "rocket", label: "Roket", emoji: "🚀" },
  { id: "diamond", label: "Diamond", emoji: "💎" },
  { id: "panda", label: "Panda", emoji: "🐼" },
];

// ==================== PLAYER DIFFICULTY & EXP ====================
export type PlayerDifficulty = "normal" | "hard";
export function expPerCorrect(d: PlayerDifficulty): number { return d === "normal" ? 5 : 15; }
export function expPerWrong(d: PlayerDifficulty): number { return d === "normal" ? -5 : -15; }
export function timerSecondsForPlayer(d: PlayerDifficulty): number { return d === "normal" ? 30 : 15; }

// ==================== SAVE MISSION ====================
export async function saveMissionResult(params: {
  userId: string;
  score: number;
  correct: number;
  total: number;
  missedIds: string[];
  difficulty?: PlayerDifficulty;
}) {
  const { error } = await supabase.from("missions").insert({
    user_id: params.userId,
    score: params.score,
    correct_count: params.correct,
    total_questions: params.total,
    missed_ids: params.missedIds,
    difficulty: params.difficulty ?? "normal",
  });
  if (error) throw error;
}

// ==================== UPDATE MASTERY ====================
export async function updateMastery(params: { userId: string; menuId: string; correct: boolean; }) {
  const { data: existing } = await supabase
    .from("mastery").select("level")
    .eq("user_id", params.userId).eq("menu_id", params.menuId).maybeSingle();
  const currentLevel = existing?.level ?? 0;
  const newLevel = params.correct ? Math.min(5, currentLevel + 1) : Math.max(0, currentLevel - 1);
  if (existing) {
    await supabase.from("mastery").update({ level: newLevel, updated_at: new Date().toISOString() })
      .eq("user_id", params.userId).eq("menu_id", params.menuId);
  } else {
    await supabase.from("mastery").insert({ user_id: params.userId, menu_id: params.menuId, level: newLevel });
  }
}

// ==================== LEADERBOARD ====================
export async function fetchLeaderboard() {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const { data, error } = await supabase
    .from("missions")
    .select("user_id, score, created_at, profiles(full_name, border_style, avatar)")
    .gte("created_at", sevenDaysAgo.toISOString())
    .order("score", { ascending: false });
  if (error) throw error;
  if (!data) return [];
  const bestPerUser = new Map<string, { name: string; score: number; border_style: string | null; avatar: string | null }>();
  for (const row of data as any[]) {
    const userId = row.user_id;
    const name = row.profiles?.full_name ?? "Staf";
    const border = row.profiles?.border_style ?? null;
    const avatar = row.profiles?.avatar ?? "👤";
    if (!bestPerUser.has(userId) || bestPerUser.get(userId)!.score < row.score) {
      bestPerUser.set(userId, { name, score: row.score, border_style: border, avatar });
    }
  }
  return Array.from(bestPerUser.entries())
    .map(([id, val]) => ({ id, name: val.name, score: val.score, border_style: val.border_style, avatar: val.avatar }))
    .sort((a, b) => b.score - a.score).slice(0, 10);
}

// ==================== DAILY SETTINGS ====================
export type DailySettings = {
  quest_count: number;
  mode_recipe: number;
  mode_guess: number;
  mode_intruder: number;
  difficulty: "easy" | "medium" | "hard";
  quest_mode: "auto" | "manual";
  category_filter: "all" | "Makanan" | "Minuman";
  manual_menu_ids: string[];
  missions_per_day: number;
};

export async function fetchDailySettings(): Promise<DailySettings> {
  const { data, error } = await supabase.from("daily_settings").select("*").eq("id", 1).single();
  if (error) throw error;
  return {
    quest_count: data.quest_count,
    mode_recipe: data.mode_recipe,
    mode_guess: data.mode_guess,
    mode_intruder: data.mode_intruder,
    difficulty: data.difficulty,
    quest_mode: data.quest_mode ?? "auto",
    category_filter: data.category_filter ?? "all",
    manual_menu_ids: data.manual_menu_ids ?? [],
    missions_per_day: data.missions_per_day ?? 1,
  };
}

export async function updateDailySettings(settings: DailySettings) {
  const { error } = await supabase.from("daily_settings")
    .update({ ...settings, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) throw error;
}

export function difficultyToSeconds(difficulty: "easy" | "medium" | "hard"): number {
  if (difficulty === "easy") return 45;
  if (difficulty === "medium") return 30;
  return 15;
}

// ==================== WEAKEST MENUS ====================
export type WeakestMenu = { id: string; name: string; accent: string; errorCount: number; percentage: number; };
export async function fetchWeakestMenus(userId: string): Promise<WeakestMenu[]> {
  const { data, error } = await supabase.from("missions").select("missed_ids").eq("user_id", userId);
  if (error) throw error;
  const countMap = new Map<string, number>();
  for (const row of (data ?? []) as { missed_ids: string[] | null }[]) {
    for (const id of row.missed_ids ?? []) countMap.set(id, (countMap.get(id) ?? 0) + 1);
  }
  if (countMap.size === 0) return [];
  const ids = Array.from(countMap.keys());
  const { data: menusData, error: menusError } = await supabase.from("menus").select("id, name, accent").in("id", ids);
  if (menusError) throw menusError;
  const menuMap = new Map<string, { name: string; accent: string }>();
  for (const m of (menusData ?? []) as { id: string; name: string; accent: string }[]) menuMap.set(m.id, { name: m.name, accent: m.accent });
  const all: WeakestMenu[] = Array.from(countMap.entries()).filter(([id]) => menuMap.has(id))
    .map(([id, count]) => {
      const m = menuMap.get(id)!;
      return { id, name: m.name, accent: m.accent, errorCount: count, percentage: Math.min(100, Math.round((count / 3) * 100)) };
    })
    .sort((a, b) => b.errorCount - a.errorCount);
  const strongWeak = all.filter((m) => m.errorCount >= 3);
  if (strongWeak.length > 0) return strongWeak.slice(0, 5);
  return all.slice(0, 2);
}

// ==================== EXP / POINTS ====================
export async function addPointsToProfile(userId: string, points: number) {
  const { data, error } = await supabase.from("profiles").select("total_points").eq("id", userId).single();
  if (error) throw error;
  const current = data?.total_points ?? 0;
  const newTotal = Math.max(0, current + points);
  const { error: updateError } = await supabase.from("profiles").update({ total_points: newTotal }).eq("id", userId);
  if (updateError) throw updateError;
  return newTotal;
}

// ==================== TODAY PROGRESS ====================
export type TodayProgress = { completedToday: number; totalToday: number; lastScore: number | null; questPerMission: number; difficulty: "easy" | "medium" | "hard"; };
export async function fetchTodayProgress(userId: string): Promise<TodayProgress> {
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
  const settings = await fetchDailySettings().catch(() => null);
  const questPerMission = settings?.quest_count ?? 10;
  const totalToday = settings?.missions_per_day ?? 1;
  const difficulty = settings?.difficulty ?? "medium";
  const { data, error } = await supabase.from("missions")
    .select("score, correct_count, total_questions, created_at")
    .eq("user_id", userId).gte("created_at", startOfDay.toISOString()).lte("created_at", endOfDay.toISOString())
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as { score: number; correct_count: number; total_questions: number; created_at: string }[];
  if (rows.length === 0) return { completedToday: 0, totalToday, lastScore: null, questPerMission, difficulty };
  return { completedToday: Math.min(totalToday, rows.length), totalToday, lastScore: rows[0].score, questPerMission, difficulty };
}

// ==================== TODAY LEADERBOARD ====================
export type TodayLeaderboardEntry = { id: string; name: string; score: number; border_style?: string | null; avatar?: string | null; };
export async function fetchTodayLeaderboard(limit = 3): Promise<TodayLeaderboardEntry[]> {
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
  const { data, error } = await supabase.from("missions")
    .select("user_id, score, profiles(full_name, border_style, avatar)")
    .gte("created_at", startOfDay.toISOString()).lte("created_at", endOfDay.toISOString())
    .order("score", { ascending: false });
  if (error) throw error;
  if (!data) return [];
  const bestPerUser = new Map<string, { name: string; score: number; border_style?: string | null; avatar?: string | null }>();
  for (const row of data as any[]) {
    const userId = row.user_id;
    const name = row.profiles?.full_name ?? "Staf";
    const border = row.profiles?.border_style ?? null;
    const avatar = row.profiles?.avatar ?? "👤";
    if (!bestPerUser.has(userId) || bestPerUser.get(userId)!.score < row.score) bestPerUser.set(userId, { name, score: row.score, border_style: border, avatar });
  }
  return Array.from(bestPerUser.entries()).map(([id, val]) => ({ id, name: val.name, score: val.score, border_style: val.border_style, avatar: val.avatar }))
    .sort((a, b) => b.score - a.score).slice(0, limit);
}

// ==================== ADMIN REPORT ====================
export type AdminStats = { totalStaff: number; totalSessionsToday: number; averageScoreToday: number; completionRateToday: number; };
export async function fetchAdminStats(): Promise<AdminStats> {
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
  const [profilesRes, missionsRes, settings] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "staff"),
    supabase.from("missions").select("score, correct_count, total_questions", { count: "exact" })
      .gte("created_at", startOfDay.toISOString()).lte("created_at", endOfDay.toISOString()),
    fetchDailySettings().catch(() => null),
  ]);
  const totalStaff = profilesRes.count ?? 0;
  const missionsToday = missionsRes.data ?? [];
  const totalSessionsToday = missionsToday.length;
  const averageScoreToday = totalSessionsToday > 0 ? Math.round(missionsToday.reduce((s, m: any) => s + m.score, 0) / totalSessionsToday) : 0;
  const questPerMission = settings?.quest_count ?? 10;
  const totalQuestToday = questPerMission * Math.max(1, totalSessionsToday);
  const totalCorrect = missionsToday.reduce((s: number, m: any) => s + m.correct_count, 0);
  const completionRateToday = totalQuestToday > 0 ? Math.round((totalCorrect / totalQuestToday) * 100) : 0;
  return { totalStaff, totalSessionsToday, averageScoreToday, completionRateToday: Math.min(100, completionRateToday) };
}

export type MostMissedMenu = { id: string; name: string; errorCount: number; percentage: number; };
export async function fetchMostMissedMenus(limit = 5): Promise<MostMissedMenu[]> {
  const { data, error } = await supabase.from("missions").select("missed_ids");
  if (error) throw error;
  const countMap = new Map<string, number>();
  for (const row of (data ?? []) as { missed_ids: string[] | null }[]) {
    for (const id of row.missed_ids ?? []) countMap.set(id, (countMap.get(id) ?? 0) + 1);
  }
  if (countMap.size === 0) return [];
  const ids = Array.from(countMap.keys());
  const { data: menusData, error: menusError } = await supabase.from("menus").select("id, name").in("id", ids);
  if (menusError) throw menusError;
  const menuMap = new Map<string, string>();
  for (const m of (menusData ?? []) as { id: string; name: string }[]) menuMap.set(m.id, m.name);
  const totalErrors = Array.from(countMap.values()).reduce((s, c) => s + c, 0) || 1;
  return Array.from(countMap.entries()).filter(([id]) => menuMap.has(id))
    .map(([id, count]) => ({ id, name: menuMap.get(id)!, errorCount: count, percentage: Math.round((count / totalErrors) * 100) }))
    .sort((a, b) => b.errorCount - a.errorCount).slice(0, limit);
}

export type InactiveStaff = { id: string; name: string; daysInactive: number; };
export async function fetchInactiveStaff(daysThreshold = 3): Promise<InactiveStaff[]> {
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - daysThreshold);
  const { data: staffList, error: staffError } = await supabase.from("profiles").select("id, full_name").eq("role", "staff");
  if (staffError) throw staffError;
  if (!staffList || staffList.length === 0) return [];
  const { data: missionsData, error: missionsError } = await supabase.from("missions").select("user_id, created_at").order("created_at", { ascending: false });
  if (missionsError) throw missionsError;
  const lastMissionByUser = new Map<string, string>();
  for (const row of (missionsData ?? []) as { user_id: string; created_at: string }[]) {
    if (!lastMissionByUser.has(row.user_id)) lastMissionByUser.set(row.user_id, row.created_at);
  }
  const now = Date.now();
  const result: InactiveStaff[] = [];
  for (const s of staffList as { id: string; full_name: string }[]) {
    const last = lastMissionByUser.get(s.id);
    if (!last) result.push({ id: s.id, name: s.full_name || "Staf", daysInactive: 999 });
    else {
      const diffDays = Math.floor((now - new Date(last).getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= daysThreshold) result.push({ id: s.id, name: s.full_name || "Staf", daysInactive: diffDays });
    }
  }
  return result.sort((a, b) => b.daysInactive - a.daysInactive);
}

// ==================== LEVEL SYSTEM ====================
export type LevelInfo = { level: number; totalExp: number; currentExp: number; requiredExp: number; progress: number; };
export function expForLevel(level: number): number { return Math.floor(1000 * Math.pow(1.5, level - 1)); }
export function totalExpForLevel(level: number): number { let total = 0; for (let i = 1; i < level; i++) total += expForLevel(i); return total; }
export function calculateLevel(totalExp: number): LevelInfo {
  let level = 1; let remaining = totalExp;
  while (true) {
    const need = expForLevel(level);
    if (remaining < need) return { level, totalExp, currentExp: remaining, requiredExp: need, progress: need > 0 ? remaining / need : 0 };
    remaining -= need; level++;
  }
}
export async function fetchPlayerLevel(userId: string): Promise<LevelInfo> {
  const { data, error } = await supabase.from("profiles").select("total_points").eq("id", userId).single();
  if (error) throw error;
  return calculateLevel(data?.total_points ?? 0);
}

// ==================== BORDER STYLE ====================
export type BorderStyle = "none" | "gold" | "silver" | "bronze" | "diamond" | "fire";
export const BORDER_LABELS: Record<BorderStyle, string> = {
  none: "Tanpa Border", gold: "🥇 Emas", silver: "🥈 Perak", bronze: "🥉 Perunggu", diamond: "💎 Diamond", fire: "🔥 Rajin",
};
export async function updateBorderStyle(userId: string, border: BorderStyle) {
  const { error } = await supabase.from("profiles").update({ border_style: border }).eq("id", userId);
  if (error) throw error;
}

// ==================== AVATAR & PROFILE ====================
export type PlayerProfile = {
  id: string;
  full_name: string;
  avatar: string;
  avatar_character: string;
  border_style: string;
  total_points: number;
  completed_missions: number;
};
export async function fetchPlayerProfile(userId: string): Promise<PlayerProfile> {
  const [profileRes, missionsCountRes] = await Promise.all([
    supabase.from("profiles").select("id, full_name, avatar, avatar_character, border_style, total_points").eq("id", userId).single(),
    supabase.from("missions").select("id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  if (profileRes.error) throw profileRes.error;
  const p = profileRes.data;
  return {
    id: p.id,
    full_name: p.full_name ?? "Staf",
    avatar: p.avatar ?? "👤",
    avatar_character: p.avatar_character ?? "chef",
    border_style: p.border_style ?? "none",
    total_points: p.total_points ?? 0,
    completed_missions: missionsCountRes.count ?? 0,
  };
}
export async function updateAvatar(userId: string, avatar: string) {
  const { error } = await supabase.from("profiles").update({ avatar }).eq("id", userId);
  if (error) throw error;
}
export async function updateAvatarCharacter(userId: string, characterId: string) {
  const { error } = await supabase.from("profiles").update({ avatar_character: characterId }).eq("id", userId);
  if (error) throw error;
}

// ==================== BORDER REWARDS ====================
export type BorderReward = {
  id: string;
  name: string;
  description: string | null;
  border_style: string;
  required_completed_missions: number;
  created_at: string;
};
export async function fetchBorderRewards(): Promise<BorderReward[]> {
  const { data, error } = await supabase.from("border_rewards").select("*").order("required_completed_missions", { ascending: true });
  if (error) throw error;
  return (data ?? []) as BorderReward[];
}
export async function createBorderReward(params: { name: string; description: string; borderStyle: string; requiredCompletedMissions: number; }) {
  const { error } = await supabase.from("border_rewards").insert({
    name: params.name,
    description: params.description,
    border_style: params.borderStyle,
    required_completed_missions: params.requiredCompletedMissions,
  });
  if (error) throw error;
}
export async function deleteBorderReward(id: string) {
  const { error } = await supabase.from("border_rewards").delete().eq("id", id);
  if (error) throw error;
}
export async function claimBorderReward(userId: string, reward: BorderReward) {
  const profile = await fetchPlayerProfile(userId);
  if (profile.completed_missions < reward.required_completed_missions) {
    throw new Error(`Butuh ${reward.required_completed_missions} misi selesai. Kamu baru ${profile.completed_missions}.`);
  }
  await updateBorderStyle(userId, reward.border_style as BorderStyle);
}

// ==================== PVP ====================
export type PvpBet = {
  id: string;
  challenger_id: string;
  opponent_id: string;
  stake: number;
  status: "pending" | "accepted" | "completed" | "cancelled";
  challenger_score: number | null;
  opponent_score: number | null;
  winner_id: string | null;
  created_at: string;
  accepted_at: string | null;
  completed_at: string | null;
};
export async function fetchOtherStaff(excludeUserId: string) {
  const { data, error } = await supabase
    .from("profiles").select("id, full_name, total_points, border_style, avatar")
    .eq("role", "staff").neq("id", excludeUserId)
    .order("total_points", { ascending: false });
  if (error) throw error;
  return (data ?? []) as { id: string; full_name: string; total_points: number; border_style: string | null; avatar: string | null }[];
}
export async function createPvpBet(params: { challengerId: string; opponentId: string; stake: number; }) {
  const { error } = await supabase.from("pvp_bets").insert({ challenger_id: params.challengerId, opponent_id: params.opponentId, stake: params.stake });
  if (error) throw error;
}
export async function fetchPvpIncoming(userId: string): Promise<PvpBet[]> {
  const { data, error } = await supabase.from("pvp_bets").select("*").eq("opponent_id", userId).eq("status", "pending").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PvpBet[];
}
export async function fetchPvpOutgoing(userId: string): Promise<PvpBet[]> {
  const { data, error } = await supabase.from("pvp_bets").select("*").eq("challenger_id", userId).in("status", ["pending", "accepted"]).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PvpBet[];
}
export async function acceptPvpBet(betId: string) {
  const { error } = await supabase.from("pvp_bets").update({ status: "accepted", accepted_at: new Date().toISOString() }).eq("id", betId);
  if (error) throw error;
}
export async function cancelPvpBet(betId: string) {
  const { error } = await supabase.from("pvp_bets").update({ status: "cancelled" }).eq("id", betId);
  if (error) throw error;
}
export async function submitPvpResult(params: { betId: string; role: "challenger" | "opponent"; score: number; }) {
  const col = params.role === "challenger" ? "challenger_score" : "opponent_score";
  const { data: bet, error: fetchErr } = await supabase.from("pvp_bets").select("*").eq("id", params.betId).single();
  if (fetchErr) throw fetchErr;
  const { error: updErr } = await supabase.from("pvp_bets").update({ [col]: params.score }).eq("id", params.betId);
  if (updErr) throw updErr;
  const newChallenger = params.role === "challenger" ? params.score : bet.challenger_score;
  const newOpponent = params.role === "opponent" ? params.score : bet.opponent_score;
  if (newChallenger != null && newOpponent != null) {
    const winner_id = newChallenger >= newOpponent ? bet.challenger_id : bet.opponent_id;
    const { error: finishErr } = await supabase.from("pvp_bets")
      .update({ winner_id, status: "completed", completed_at: new Date().toISOString() }).eq("id", params.betId);
    if (finishErr) throw finishErr;
    await addPointsToProfile(bet.challenger_id, winner_id === bet.challenger_id ? bet.stake : -bet.stake);
    await addPointsToProfile(bet.opponent_id, winner_id === bet.opponent_id ? bet.stake : -bet.stake);
  }
}
export async function fetchPvpHistory(userId: string, limit = 10): Promise<PvpBet[]> {
  const { data, error } = await supabase.from("pvp_bets").select("*")
    .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return (data ?? []) as PvpBet[];
}