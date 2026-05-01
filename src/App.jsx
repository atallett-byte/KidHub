import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Home, Calculator, Brain, Link as LinkIcon, Timer as TimerIcon,
  Trophy, Plus, X, Play, Pause, RotateCcw, Star, Zap, Target,
  Sparkles, Trash2, ExternalLink, Edit2, Check, ChevronRight, ChevronLeft,
  Flame, Award, Gamepad2, Coins, Compass, BookOpen, Hash, Mic, Wand2, Crown, Calendar
} from 'lucide-react';

// ──────────────────────────────────────────────────────────
// STORAGE LAYER (localStorage with a namespace prefix)
// ──────────────────────────────────────────────────────────
const STORAGE_PREFIX = 'kidzone:';
const sget = async (key, fallback) => {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const sset = async (key, value) => {
  try { localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value)); }
  catch (e) { console.error('storage set failed', key, e); }
};

// ──────────────────────────────────────────────────────────
// CONSTANTS
// ──────────────────────────────────────────────────────────
const EMOJI_POOL = ['🚀','🌟','🎮','🦄','🐙','🦊','🐳','🦁','🐢','🐝','🦋','🌈','🍕','🍩','🎈','⚡','🔥','💎','🎯','🎨','🎵','⚽','🏀','🌮','🍦','👾','🛸','🦖'];
const PROFILE_COLORS = [
  { bg: 'from-pink-500 to-orange-400', glow: 'shadow-pink-500/50', text: 'text-pink-300', ring: 'ring-pink-400' },
  { bg: 'from-cyan-400 to-blue-500',   glow: 'shadow-cyan-500/50', text: 'text-cyan-300', ring: 'ring-cyan-400' },
  { bg: 'from-lime-400 to-green-500',  glow: 'shadow-lime-500/50', text: 'text-lime-300', ring: 'ring-lime-400' },
];
const DEFAULT_PROFILES = [
  { id: 0, name: 'Player 1', emoji: '🦊', points: 0 },
  { id: 1, name: 'Player 2', emoji: '🐙', points: 0 },
  { id: 2, name: 'Player 3', emoji: '🐢', points: 0 },
];

// ──────────────────────────────────────────────────────────
// TINY UTILITIES
// ──────────────────────────────────────────────────────────
const cls = (...a) => a.filter(Boolean).join(' ');
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ──────────────────────────────────────────────────────────
// MATH PROBLEM GENERATOR
// ──────────────────────────────────────────────────────────
function genMath(difficulty) {
  const r = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
  let a, b, op, answer;
  if (difficulty === 'easy') {
    op = Math.random() < 0.5 ? '+' : '−';
    if (op === '+') { a = r(1, 15); b = r(1, 15); answer = a + b; }
    else { a = r(5, 20); b = r(1, a); answer = a - b; }
  } else if (difficulty === 'medium') {
    const ops = ['+', '−', '×'];
    op = ops[Math.floor(Math.random() * 3)];
    if (op === '×') { a = r(2, 10); b = r(2, 10); answer = a * b; }
    else if (op === '+') { a = r(10, 60); b = r(10, 60); answer = a + b; }
    else { a = r(20, 80); b = r(1, a); answer = a - b; }
  } else {
    const ops = ['+', '−', '×', '÷'];
    op = ops[Math.floor(Math.random() * 4)];
    if (op === '×') { a = r(3, 12); b = r(3, 12); answer = a * b; }
    else if (op === '÷') { b = r(2, 12); answer = r(2, 12); a = b * answer; }
    else if (op === '+') { a = r(20, 99); b = r(20, 99); answer = a + b; }
    else { a = r(40, 99); b = r(1, a); answer = a - b; }
  }
  return { a, b, op, answer, display: `${a} ${op} ${b}` };
}

// ──────────────────────────────────────────────────────────
// FONT INJECTOR
// ──────────────────────────────────────────────────────────
function useGoogleFonts() {
  useEffect(() => {
    if (document.getElementById('kidsapp-fonts')) return;
    const link = document.createElement('link');
    link.id = 'kidsapp-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Bungee&family=Nunito:wght@600;700;800;900&family=Space+Mono:wght@700&display=swap';
    document.head.appendChild(link);
  }, []);
}

// ──────────────────────────────────────────────────────────
// MAIN APP
// ──────────────────────────────────────────────────────────
export default function KidsApp() {
  useGoogleFonts();

  const [hydrated, setHydrated] = useState(false);
  const [profiles, setProfiles] = useState(DEFAULT_PROFILES);
  const [activeId, setActiveId] = useState(0);
  const [tab, setTab] = useState('home');
  const [pointFlash, setPointFlash] = useState(null); // { amount, key }
  const [editingProfile, setEditingProfile] = useState(null);

  // Hydrate from storage
  useEffect(() => {
    (async () => {
      const p = await sget('profiles', DEFAULT_PROFILES);
      const a = await sget('activeId', 0);
      setProfiles(p);
      setActiveId(a);
      setHydrated(true);
    })();
  }, []);

  // Persist profile changes
  useEffect(() => {
    if (hydrated) sset('profiles', profiles);
  }, [profiles, hydrated]);
  useEffect(() => {
    if (hydrated) sset('activeId', activeId);
  }, [activeId, hydrated]);

  const active = profiles.find(p => p.id === activeId) || profiles[0];

  const addPoints = useCallback((n) => {
    setProfiles(prev => prev.map(p => p.id === activeId ? { ...p, points: Math.max(0, p.points + n) } : p));
    setPointFlash({ amount: n, key: Date.now() });
    setTimeout(() => setPointFlash(null), 1400);
  }, [activeId]);

  const renameProfile = (id, name, emoji) => {
    setProfiles(prev => prev.map(p => p.id === id ? { ...p, name, emoji } : p));
  };

  if (!hydrated) {
    return (
      <div style={{ background: '#0a0a1f', minHeight: '100vh' }} className="flex items-center justify-center">
        <div className="text-cyan-300 text-xl" style={{ fontFamily: 'Bungee, sans-serif' }}>LOADING…</div>
      </div>
    );
  }

  const profileColor = PROFILE_COLORS[active.id % PROFILE_COLORS.length];

  return (
    <div
      className="min-h-screen w-full text-white relative overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at 20% 0%, #2a0a4a 0%, #0a0a1f 60%), #0a0a1f',
        fontFamily: 'Nunito, sans-serif',
      }}
    >
      {/* Animated stars background */}
      <StarField />

      {/* Embedded styles for bespoke animations */}
      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(0) scale(0.8); opacity: 0; }
          20% { opacity: 1; transform: translateY(-10px) scale(1.1); }
          100% { transform: translateY(-90px) scale(1); opacity: 0; }
        }
        @keyframes pulse-glow {
          0%, 100% { filter: brightness(1) drop-shadow(0 0 8px currentColor); }
          50% { filter: brightness(1.3) drop-shadow(0 0 16px currentColor); }
        }
        @keyframes wobble {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-3deg); }
          75% { transform: rotate(3deg); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-6px); }
          40%, 80% { transform: translateX(6px); }
        }
        @keyframes pop-in {
          0% { transform: scale(0.5); opacity: 0; }
          70% { transform: scale(1.08); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes flip-card {
          0% { transform: rotateY(0deg); }
          100% { transform: rotateY(180deg); }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
        .display-font { font-family: 'Bungee', cursive; letter-spacing: 0.02em; }
        .mono-font { font-family: 'Space Mono', monospace; }
        .point-flash { animation: floatUp 1.4s ease-out forwards; }
        .pop-in { animation: pop-in 0.4s ease-out backwards; }
        .wobble { animation: wobble 0.5s ease-in-out; }
        .shake { animation: shake 0.4s ease-in-out; }
        .neon-cyan { box-shadow: 0 0 20px rgba(34, 211, 238, 0.4), inset 0 0 20px rgba(34, 211, 238, 0.1); }
        .neon-pink { box-shadow: 0 0 20px rgba(236, 72, 153, 0.4), inset 0 0 20px rgba(236, 72, 153, 0.1); }
        .neon-lime { box-shadow: 0 0 20px rgba(163, 230, 53, 0.4), inset 0 0 20px rgba(163, 230, 53, 0.1); }
        .grid-bg {
          background-image:
            linear-gradient(rgba(168, 85, 247, 0.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(168, 85, 247, 0.08) 1px, transparent 1px);
          background-size: 40px 40px;
        }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { scrollbar-width: none; }
      `}</style>

      <div className="relative z-10 max-w-3xl mx-auto px-4 pt-6 pb-32">
        {/* HEADER */}
        <header className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="display-font text-2xl md:text-3xl text-white tracking-wide">
                <span className="text-cyan-300">KID</span>
                <span className="text-pink-400">ZONE</span>
              </div>
              <div className="text-xs uppercase tracking-[0.3em] text-purple-300 mt-1">arcade · links · timers</div>
            </div>
            <div className="flex items-center gap-2">
              <div className={cls(
                "relative px-4 py-2 rounded-2xl bg-gradient-to-br border-2 border-white/20",
                profileColor.bg, profileColor.glow, "shadow-lg"
              )}>
                <div className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-yellow-200" strokeWidth={2.5} />
                  <span className="display-font text-xl text-white">{active.points}</span>
                </div>
                {pointFlash && (
                  <div
                    key={pointFlash.key}
                    className="point-flash absolute right-0 top-0 display-font text-lg pointer-events-none"
                    style={{ color: pointFlash.amount > 0 ? '#bef264' : '#fda4af' }}
                  >
                    {pointFlash.amount > 0 ? '+' : ''}{pointFlash.amount}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Profile switcher */}
          <ProfileSwitcher
            profiles={profiles}
            activeId={activeId}
            onPick={setActiveId}
            onEdit={setEditingProfile}
          />
        </header>

        {/* MAIN CONTENT */}
        <main key={tab} className="pop-in">
          {tab === 'home' && <Dashboard profile={active} profileColor={profileColor} setTab={setTab} />}
          {tab === 'daily' && <Daily addPoints={addPoints} />}
          {tab === 'math' && <MathHub addPoints={addPoints} />}
          {tab === 'strategy' && <StrategyHub addPoints={addPoints} activeId={activeId} />}
          {tab === 'outside' && <ScavengerHunt addPoints={addPoints} />}
          {tab === 'links' && <LinksManager addPoints={addPoints} />}
          {tab === 'timer' && <ActivityTimer addPoints={addPoints} />}
        </main>

        {/* PROFILE EDITOR MODAL */}
        {editingProfile !== null && (
          <ProfileEditor
            profile={profiles.find(p => p.id === editingProfile)}
            onSave={(name, emoji) => {
              renameProfile(editingProfile, name, emoji);
              setEditingProfile(null);
            }}
            onClose={() => setEditingProfile(null)}
          />
        )}
      </div>

      {/* BOTTOM NAV */}
      <BottomNav tab={tab} setTab={setTab} />
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// STAR FIELD (background atmosphere)
// ──────────────────────────────────────────────────────────
function StarField() {
  const stars = Array.from({ length: 40 }, (_, i) => ({
    left: Math.random() * 100,
    top: Math.random() * 100,
    size: Math.random() * 2 + 1,
    delay: Math.random() * 3,
    duration: Math.random() * 3 + 2,
  }));
  return (
    <div className="absolute inset-0 grid-bg pointer-events-none">
      {stars.map((s, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            animation: `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// PROFILE SWITCHER
// ──────────────────────────────────────────────────────────
function ProfileSwitcher({ profiles, activeId, onPick, onEdit }) {
  return (
    <div className="flex gap-2">
      {profiles.map((p, i) => {
        const c = PROFILE_COLORS[p.id % PROFILE_COLORS.length];
        const isActive = p.id === activeId;
        return (
          <button
            key={p.id}
            onClick={() => isActive ? onEdit(p.id) : onPick(p.id)}
            className={cls(
              "flex-1 group relative px-3 py-3 rounded-2xl border-2 transition-all",
              "flex items-center gap-2 overflow-hidden",
              isActive
                ? `bg-gradient-to-br ${c.bg} border-white/40 ${c.glow} shadow-lg scale-100`
                : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10 scale-95'
            )}
          >
            <div className="text-2xl">{p.emoji}</div>
            <div className="flex-1 text-left min-w-0">
              <div className="text-sm font-black truncate">{p.name}</div>
              <div className={cls("text-xs", isActive ? 'text-white/80' : 'text-white/40')}>
                {p.points} pts
              </div>
            </div>
            {isActive && <Edit2 className="w-3.5 h-3.5 text-white/60" />}
          </button>
        );
      })}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// PROFILE EDITOR
// ──────────────────────────────────────────────────────────
function ProfileEditor({ profile, onSave, onClose }) {
  const [name, setName] = useState(profile.name);
  const [emoji, setEmoji] = useState(profile.emoji);
  const choices = ['🦊','🐙','🐢','🦄','🦁','🐳','🐝','🦋','🦖','👾','🚀','⚡','🔥','💎','🌟','🌈','🍕','🎮'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-br from-purple-900 to-indigo-950 border-2 border-purple-400/40 rounded-3xl p-6 w-full max-w-sm shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="display-font text-xl text-cyan-300">EDIT PROFILE</h3>
          <button onClick={onClose} className="text-white/60 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <label className="block text-xs uppercase tracking-widest text-purple-300 mb-2">Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 16))}
          className="w-full px-4 py-3 rounded-xl bg-black/40 border-2 border-purple-400/30 focus:border-cyan-400 outline-none text-white text-lg font-bold mb-4"
          maxLength={16}
        />
        <label className="block text-xs uppercase tracking-widest text-purple-300 mb-2">Pick an emoji</label>
        <div className="grid grid-cols-6 gap-2 mb-6">
          {choices.map(e => (
            <button
              key={e}
              onClick={() => setEmoji(e)}
              className={cls(
                "aspect-square rounded-xl text-2xl transition-all",
                emoji === e
                  ? 'bg-cyan-400/30 ring-2 ring-cyan-400 scale-110'
                  : 'bg-white/5 hover:bg-white/10'
              )}
            >
              {e}
            </button>
          ))}
        </div>
        <button
          onClick={() => onSave(name.trim() || 'Player', emoji)}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-pink-500 display-font text-lg text-white shadow-lg hover:scale-[1.02] transition-transform"
        >
          SAVE
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// BOTTOM NAV
// ──────────────────────────────────────────────────────────
function BottomNav({ tab, setTab }) {
  const items = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'daily', label: 'Daily', icon: Calendar },
    { id: 'math', label: 'Math', icon: Calculator },
    { id: 'strategy', label: 'Games', icon: Gamepad2 },
    { id: 'outside', label: 'Outside', icon: Compass },
    { id: 'links', label: 'Links', icon: LinkIcon },
    { id: 'timer', label: 'Timer', icon: TimerIcon },
  ];
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 px-3 pb-3 pt-2">
      <div
        className="max-w-md mx-auto rounded-3xl border-2 border-purple-400/30 grid grid-cols-7 gap-0.5 p-1.5"
        style={{ background: 'rgba(15, 10, 35, 0.85)', backdropFilter: 'blur(12px)' }}
      >
        {items.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cls(
                "flex flex-col items-center justify-center py-2 px-0.5 rounded-2xl transition-all",
                active
                  ? 'bg-gradient-to-br from-cyan-400 to-pink-500 text-white shadow-lg scale-105'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon className="w-[16px] h-[16px] mb-0.5" strokeWidth={active ? 2.8 : 2} />
              <span className="text-[8px] font-black uppercase tracking-wider">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ──────────────────────────────────────────────────────────
// DASHBOARD
// ──────────────────────────────────────────────────────────
function Dashboard({ profile, profileColor, setTab }) {
  const tiles = [
    { id: 'daily', label: 'Daily', icon: Calendar, color: 'from-orange-400 to-pink-500', desc: 'Animal · fact · joke · puzzle' },
    { id: 'math', label: 'Math', icon: Calculator, color: 'from-cyan-400 to-blue-500', desc: 'Race & Make 24' },
    { id: 'strategy', label: 'Games', icon: Gamepad2, color: 'from-pink-500 to-rose-500', desc: 'Memory · TTT · Stories' },
    { id: 'outside', label: 'Outside', icon: Compass, color: 'from-emerald-500 to-teal-500', desc: 'Scavenger hunt' },
    { id: 'links', label: 'Links', icon: LinkIcon, color: 'from-lime-400 to-green-500', desc: 'Saved spots' },
    { id: 'timer', label: 'Timer', icon: TimerIcon, color: 'from-amber-400 to-orange-500', desc: 'Focus & earn' },
  ];

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="space-y-6">
      <div className={cls(
        "rounded-3xl p-6 bg-gradient-to-br border-2 border-white/20 relative overflow-hidden",
        profileColor.bg, profileColor.glow, "shadow-2xl"
      )}>
        <div className="absolute -right-6 -top-6 text-9xl opacity-20 select-none">{profile.emoji}</div>
        <div className="relative z-10">
          <div className="text-sm uppercase tracking-widest text-white/70">{greeting},</div>
          <div className="display-font text-3xl mb-3">{profile.name}</div>
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-yellow-200" />
            <span className="display-font text-2xl">{profile.points}</span>
            <span className="text-white/70 text-sm font-bold uppercase tracking-wider">points</span>
          </div>
        </div>
      </div>

      <div>
        <div className="display-font text-lg text-purple-200 mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> WHAT'S THE PLAN?
        </div>
        <div className="grid grid-cols-2 gap-3">
          {tiles.map((t, i) => {
            const isLastOdd = i === tiles.length - 1 && tiles.length % 2 === 1;
            return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cls(
                "group relative rounded-3xl bg-gradient-to-br p-4 text-left",
                "border-2 border-white/20 shadow-xl hover:scale-[1.03] transition-transform",
                "flex flex-col justify-between overflow-hidden",
                isLastOdd ? "col-span-2 min-h-[110px]" : "aspect-square",
                t.color
              )}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity">
                <t.icon className="absolute -right-4 -bottom-4 w-32 h-32" strokeWidth={1.5} />
              </div>
              <t.icon className="w-7 h-7 relative z-10" strokeWidth={2.5} />
              <div className="relative z-10">
                <div className="display-font text-xl">{t.label}</div>
                <div className="text-xs font-bold text-white/80 mt-0.5">{t.desc}</div>
              </div>
            </button>
            );
          })}
        </div>
      </div>

      <RewardsCard points={profile.points} />
    </div>
  );
}

function RewardsCard({ points }) {
  const milestones = [
    { at: 50, label: 'Rookie', emoji: '⭐' },
    { at: 200, label: 'Streaker', emoji: '🔥' },
    { at: 500, label: 'Pro', emoji: '🏆' },
    { at: 1000, label: 'Legend', emoji: '👑' },
  ];
  const next = milestones.find(m => m.at > points) || milestones[milestones.length - 1];
  const prev = milestones.filter(m => m.at <= points).slice(-1)[0];
  const base = prev ? prev.at : 0;
  const progress = points >= next.at ? 100 : Math.round(((points - base) / (next.at - base)) * 100);

  return (
    <div className="rounded-3xl p-5 bg-white/5 border-2 border-purple-400/20 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="display-font text-base text-purple-200">NEXT REWARD</div>
        <div className="text-2xl">{next.emoji}</div>
      </div>
      <div className="flex items-baseline justify-between mb-2">
        <div className="display-font text-xl text-white">{next.label}</div>
        <div className="text-sm font-bold text-purple-300">{Math.max(0, next.at - points)} to go</div>
      </div>
      <div className="h-3 bg-black/40 rounded-full overflow-hidden border border-purple-400/20">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 via-pink-500 to-yellow-400 transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// MATH RACE
// ──────────────────────────────────────────────────────────
function MathRace({ onExit, addPoints }) {
  const [phase, setPhase] = useState('setup'); // setup | playing | done
  const [difficulty, setDifficulty] = useState('easy');
  const [problem, setProblem] = useState(null);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong'
  const [timeLeft, setTimeLeft] = useState(60);
  const [highScores, setHighScores] = useState({ easy: 0, medium: 0, hard: 0 });
  const inputRef = useRef(null);

  useEffect(() => {
    sget('mathHighScores', { easy: 0, medium: 0, hard: 0 }).then(setHighScores);
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    if (timeLeft <= 0) {
      setPhase('done');
      addPoints(score);
      const newHighs = { ...highScores };
      if (score > (highScores[difficulty] || 0)) {
        newHighs[difficulty] = score;
        setHighScores(newHighs);
        sset('mathHighScores', newHighs);
      }
      return;
    }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, phase]);

  useEffect(() => {
    if (phase === 'playing') inputRef.current?.focus();
  }, [phase, problem]);

  const start = () => {
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setTimeLeft(60);
    setProblem(genMath(difficulty));
    setInput('');
    setFeedback(null);
    setPhase('playing');
  };

  const submit = () => {
    if (!input.trim()) return;
    const v = parseInt(input, 10);
    if (v === problem.answer) {
      setFeedback('correct');
      const newStreak = streak + 1;
      const bonus = newStreak >= 5 ? 2 : 1;
      setScore(s => s + bonus);
      setStreak(newStreak);
      setBestStreak(b => Math.max(b, newStreak));
      setTimeout(() => {
        setProblem(genMath(difficulty));
        setInput('');
        setFeedback(null);
      }, 250);
    } else {
      setFeedback('wrong');
      setStreak(0);
      setTimeout(() => setFeedback(null), 600);
    }
  };

  const onKey = (e) => {
    if (e.key === 'Enter') submit();
  };

  if (phase === 'setup') {
    const diffs = [
      { id: 'easy', label: 'Easy', desc: 'Add & subtract', color: 'from-lime-400 to-green-500' },
      { id: 'medium', label: 'Medium', desc: '+ × times tables', color: 'from-cyan-400 to-blue-500' },
      { id: 'hard', label: 'Hard', desc: 'All four operations', color: 'from-pink-500 to-rose-600' },
    ];
    return (
      <div className="space-y-4">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Calculator} title="MATH RACE" subtitle="60 seconds. As many as you can." />
        <div className="space-y-3">
          {diffs.map(d => (
            <button
              key={d.id}
              onClick={() => setDifficulty(d.id)}
              className={cls(
                "w-full rounded-2xl p-4 text-left flex items-center justify-between transition-all border-2",
                difficulty === d.id
                  ? `bg-gradient-to-r ${d.color} border-white/40 shadow-lg scale-[1.02]`
                  : 'bg-white/5 border-white/10 hover:border-white/30'
              )}
            >
              <div>
                <div className="display-font text-xl">{d.label}</div>
                <div className="text-xs font-bold text-white/70 mt-0.5">{d.desc}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-widest text-white/60">Best</div>
                <div className="display-font text-lg">{highScores[d.id] || 0}</div>
              </div>
            </button>
          ))}
        </div>
        <button
          onClick={start}
          className="w-full py-5 rounded-2xl bg-gradient-to-r from-yellow-400 via-pink-500 to-purple-500 display-font text-2xl text-white shadow-2xl hover:scale-[1.02] transition-transform"
        >
          ▶ START
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    const isHigh = score === highScores[difficulty] && score > 0;
    return (
      <div className="space-y-4 text-center">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Calculator} title="TIME!" />
        <div className="rounded-3xl p-8 bg-gradient-to-br from-purple-700 to-indigo-900 border-2 border-cyan-400/40 neon-cyan">
          {isHigh && <div className="display-font text-2xl text-yellow-300 mb-2 wobble inline-block">★ NEW HIGH! ★</div>}
          <div className="text-sm uppercase tracking-widest text-purple-200 mb-2">You scored</div>
          <div className="display-font text-7xl text-white mb-3">{score}</div>
          <div className="flex justify-center gap-6 text-sm">
            <div>
              <div className="text-purple-300 uppercase text-[10px] tracking-widest">Best streak</div>
              <div className="display-font text-2xl text-cyan-300">{bestStreak}</div>
            </div>
            <div>
              <div className="text-purple-300 uppercase text-[10px] tracking-widest">Earned</div>
              <div className="display-font text-2xl text-yellow-300">+{score}</div>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={start}
            className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 display-font text-lg shadow-lg hover:scale-[1.02] transition-transform"
          >
            PLAY AGAIN
          </button>
          <button
            onClick={() => setPhase('setup')}
            className="flex-1 py-4 rounded-2xl bg-white/10 border-2 border-white/20 display-font text-lg hover:bg-white/15 transition-colors"
          >
            CHANGE LEVEL
          </button>
        </div>
      </div>
    );
  }

  // playing
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 rounded-xl bg-white/5 border-2 border-purple-400/20 px-4 py-2.5">
          <div className="text-[10px] uppercase tracking-widest text-purple-300">Score</div>
          <div className="display-font text-2xl text-white">{score}</div>
        </div>
        <div className="flex-1 rounded-xl bg-white/5 border-2 border-purple-400/20 px-4 py-2.5">
          <div className="text-[10px] uppercase tracking-widest text-purple-300 flex items-center gap-1">
            <Flame className="w-3 h-3" /> Streak
          </div>
          <div className="display-font text-2xl text-orange-300">{streak}</div>
        </div>
        <div className={cls(
          "flex-1 rounded-xl border-2 px-4 py-2.5",
          timeLeft <= 10 ? 'bg-red-500/20 border-red-400/40 shake' : 'bg-white/5 border-purple-400/20'
        )}>
          <div className="text-[10px] uppercase tracking-widest text-purple-300">Time</div>
          <div className={cls("display-font text-2xl", timeLeft <= 10 ? 'text-red-300' : 'text-cyan-300')}>{timeLeft}s</div>
        </div>
      </div>

      <div className={cls(
        "rounded-3xl p-8 border-2 transition-all",
        feedback === 'correct' && 'bg-lime-500/20 border-lime-400 neon-lime',
        feedback === 'wrong' && 'bg-red-500/20 border-red-400 shake',
        !feedback && 'bg-gradient-to-br from-indigo-800 to-purple-900 border-purple-400/40 neon-cyan'
      )}>
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest text-purple-200 mb-2">Solve it</div>
          <div className="display-font text-6xl md:text-7xl text-white mb-6 mono-font tracking-wider">
            {problem.display} = ?
          </div>
          <input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            className="w-full max-w-[200px] mx-auto block px-4 py-4 rounded-2xl bg-black/40 border-2 border-cyan-400/40 focus:border-cyan-400 outline-none text-center display-font text-4xl text-cyan-200"
            placeholder="?"
          />
          <button
            onClick={submit}
            className="mt-4 px-8 py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-500 display-font text-lg text-white shadow-lg active:scale-95"
          >
            CHECK
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// STRATEGY HUB (Memory + Tic-Tac-Toe)
// ──────────────────────────────────────────────────────────
function StrategyHub({ addPoints, activeId }) {
  const [game, setGame] = useState(null); // null | 'memory' | 'ttt' | 'story'
  const [gameLinks, setGameLinks] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [emoji, setEmoji] = useState('🎮');

  useEffect(() => {
    sget('gameLinks', []).then(l => { setGameLinks(l); setHydrated(true); });
  }, []);
  useEffect(() => {
    if (hydrated) sset('gameLinks', gameLinks);
  }, [gameLinks, hydrated]);

  const addGame = () => {
    if (!name.trim() || !url.trim()) return;
    let normalized = url.trim();
    if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;
    const entry = { id: Date.now(), name: name.trim().slice(0, 30), url: normalized, emoji };
    setGameLinks([entry, ...gameLinks]);
    setName(''); setUrl(''); setEmoji('🎮');
    setAdding(false);
  };
  const removeGame = (id) => setGameLinks(gameLinks.filter(l => l.id !== id));
  const openGame = (link) => window.open(link.url, '_blank', 'noopener,noreferrer');

  const gameEmojis = ['🎮','🕹️','🎯','🧩','🏆','⚔️','🐉','🦖','🚀','👾','🤖','🌟','🔥','⚡','🎲','🎨'];

  if (game === 'memory') return <MemoryGame onExit={() => setGame(null)} addPoints={addPoints} />;
  if (game === 'ttt') return <TicTacToe onExit={() => setGame(null)} addPoints={addPoints} />;
  if (game === 'story') return <StoryBuilder onExit={() => setGame(null)} addPoints={addPoints} activeId={activeId} />;
  if (game === 'cave') return <ColossalCave onExit={() => setGame(null)} addPoints={addPoints} />;
  if (game === 'checkers') return <Checkers onExit={() => setGame(null)} addPoints={addPoints} />;
  if (game === 'chess') return <Chess onExit={() => setGame(null)} addPoints={addPoints} />;
  if (game === 'elements') return <ElementsLab onExit={() => setGame(null)} addPoints={addPoints} />;

  return (
    <div className="space-y-4">
      <SectionTitle icon={Gamepad2} title="STRATEGY GAMES" subtitle="Pick your battle." />
      <button
        onClick={() => setGame('memory')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-pink-500 to-rose-600 border-2 border-white/20 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4 neon-pink"
      >
        <div className="text-5xl">🧠</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Memory Match</div>
          <div className="text-sm font-bold text-white/80">Flip cards. Find pairs. Beat your time.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
      <button
        onClick={() => setGame('ttt')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-cyan-400 to-blue-600 border-2 border-white/20 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4 neon-cyan"
      >
        <div className="text-5xl">⭕</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Tic-Tac-Toe</div>
          <div className="text-sm font-bold text-white/80">Beat the computer. Three difficulty levels.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
      <button
        onClick={() => setGame('story')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 border-2 border-white/20 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
        style={{ boxShadow: '0 0 24px rgba(217, 70, 239, 0.4)' }}
      >
        <div className="text-5xl">📖</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Story Builder</div>
          <div className="text-sm font-bold text-white/80">Write a prompt. Get a magic story.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
      <button
        onClick={() => setGame('cave')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-emerald-600 via-green-700 to-teal-900 border-2 border-green-400/40 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
        style={{ boxShadow: '0 0 24px rgba(34, 197, 94, 0.35)' }}
      >
        <div className="text-5xl">🗺️</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Colossal Cave</div>
          <div className="text-sm font-bold text-white/80">Classic text adventure. AI parses your words.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
      <button
        onClick={() => setGame('checkers')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-red-500 via-rose-600 to-zinc-800 border-2 border-white/20 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
        style={{ boxShadow: '0 0 24px rgba(244, 63, 94, 0.35)' }}
      >
        <div className="text-5xl">🔴</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Checkers</div>
          <div className="text-sm font-bold text-white/80">Jump, capture, crown. Versus computer or friend.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
      <button
        onClick={() => setGame('chess')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-amber-100/20 via-stone-700 to-stone-900 border-2 border-amber-300/40 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
        style={{ boxShadow: '0 0 24px rgba(180, 140, 50, 0.35)' }}
      >
        <div className="text-5xl">♛</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Chess</div>
          <div className="text-sm font-bold text-white/80">Real chess. Computer or hot-seat with a friend.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
      <button
        onClick={() => setGame('elements')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-indigo-500 via-purple-600 to-fuchsia-500 border-2 border-white/20 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
        style={{ boxShadow: '0 0 24px rgba(168, 85, 247, 0.45)' }}
      >
        <div className="text-5xl">🧪</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Elements Lab</div>
          <div className="text-sm font-bold text-white/85">Combine elements. Discover real science.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>

      {/* MY GAMES — kid-managed game links */}
      <div className="pt-3">
        <div className="display-font text-base text-purple-200 mb-2 flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> MY GAMES
        </div>

        {hydrated && gameLinks.length === 0 && !adding && (
          <div className="text-sm text-purple-300/70 mb-2 px-1">
            Save links to your favorite online games.
          </div>
        )}

        <div className="space-y-2">
          {gameLinks.map((link, i) => (
            <div
              key={link.id}
              className="rounded-2xl bg-white/5 border-2 border-purple-400/20 hover:border-purple-300/40 transition-all flex items-center gap-3 p-3 pop-in"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <button
                onClick={() => openGame(link)}
                className="flex-1 flex items-center gap-3 text-left min-w-0"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-2xl flex-shrink-0">
                  {link.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-white truncate">{link.name}</div>
                  <div className="text-xs text-purple-300 mono-font truncate opacity-70">{link.url}</div>
                </div>
                <ExternalLink className="w-4 h-4 text-purple-300 flex-shrink-0" />
              </button>
              <button
                onClick={() => removeGame(link.id)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-red-300 hover:bg-red-500/20 transition-colors flex-shrink-0"
                aria-label="Delete game"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {adding ? (
          <div className="mt-2 rounded-2xl p-4 bg-gradient-to-br from-purple-900 to-indigo-950 border-2 border-pink-400/40 space-y-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-purple-300 block mb-1">Game name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Cool Math Games"
                maxLength={30}
                className="w-full px-3 py-2.5 rounded-xl bg-black/40 border-2 border-purple-400/30 focus:border-pink-400 outline-none text-white font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-purple-300 block mb-1">Web address</label>
              <input
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="coolmathgames.com"
                className="w-full px-3 py-2.5 rounded-xl bg-black/40 border-2 border-purple-400/30 focus:border-pink-400 outline-none text-white mono-font"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-purple-300 block mb-1">Icon</label>
              <div className="grid grid-cols-8 gap-1.5">
                {gameEmojis.map(e => (
                  <button
                    key={e}
                    onClick={() => setEmoji(e)}
                    className={cls(
                      "aspect-square rounded-lg text-xl transition-all",
                      emoji === e ? 'bg-pink-400/30 ring-2 ring-pink-400' : 'bg-white/5 hover:bg-white/10'
                    )}
                  >{e}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => { setAdding(false); setName(''); setUrl(''); setEmoji('🎮'); }}
                className="flex-1 py-2.5 rounded-xl bg-white/10 border-2 border-white/20 font-black text-sm"
              >CANCEL</button>
              <button
                onClick={addGame}
                disabled={!name.trim() || !url.trim()}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 display-font text-sm shadow disabled:opacity-40 disabled:cursor-not-allowed"
              >SAVE</button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="w-full mt-2 py-3 rounded-2xl border-2 border-dashed border-purple-400/40 bg-white/5 hover:bg-white/10 hover:border-purple-300 transition-all flex items-center justify-center gap-2 display-font text-sm text-purple-200"
          >
            <Plus className="w-4 h-4" /> ADD A GAME
          </button>
        )}
      </div>
    </div>
  );
}

// ─── MEMORY GAME ───
function MemoryGame({ onExit, addPoints }) {
  const [size, setSize] = useState(8); // 8 pairs (4x4) or 12 pairs (4x6)
  const [phase, setPhase] = useState('setup');
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState(new Set());
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [bestTimes, setBestTimes] = useState({ 8: null, 12: null });

  useEffect(() => {
    sget('memoryBest', { 8: null, 12: null }).then(setBestTimes);
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const t = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const start = (pairs) => {
    const picks = shuffle(EMOJI_POOL).slice(0, pairs);
    const deck = shuffle([...picks, ...picks].map((e, i) => ({ id: i, emoji: e })));
    setCards(deck);
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setSeconds(0);
    setSize(pairs);
    setPhase('playing');
  };

  const flip = (idx) => {
    if (flipped.length === 2) return;
    if (flipped.includes(idx)) return;
    if (matched.has(cards[idx].emoji)) return;
    const newFlipped = [...flipped, idx];
    setFlipped(newFlipped);
    if (newFlipped.length === 2) {
      setMoves(m => m + 1);
      const [a, b] = newFlipped;
      if (cards[a].emoji === cards[b].emoji) {
        setTimeout(() => {
          const next = new Set(matched);
          next.add(cards[a].emoji);
          setMatched(next);
          setFlipped([]);
          if (next.size === size) {
            const earned = Math.max(5, Math.round((size * 10) - seconds / 2 - moves));
            const best = bestTimes[size];
            const isBest = !best || seconds < best;
            if (isBest) {
              const nb = { ...bestTimes, [size]: seconds };
              setBestTimes(nb);
              sset('memoryBest', nb);
            }
            setTimeout(() => {
              addPoints(earned);
              setPhase('done');
            }, 400);
          }
        }, 400);
      } else {
        setTimeout(() => setFlipped([]), 800);
      }
    }
  };

  if (phase === 'setup') {
    return (
      <div className="space-y-4">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Brain} title="MEMORY MATCH" subtitle="Pick a board size." />
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => start(8)}
            className="rounded-2xl p-5 bg-gradient-to-br from-lime-400 to-green-500 border-2 border-white/20 shadow-lg hover:scale-[1.02] transition-transform"
          >
            <div className="display-font text-2xl">EASY</div>
            <div className="text-sm font-bold text-white/80">4 × 4 board · 8 pairs</div>
            <div className="text-xs text-white/70 mt-2">Best: {bestTimes[8] != null ? `${bestTimes[8]}s` : '—'}</div>
          </button>
          <button
            onClick={() => start(12)}
            className="rounded-2xl p-5 bg-gradient-to-br from-pink-500 to-purple-600 border-2 border-white/20 shadow-lg hover:scale-[1.02] transition-transform"
          >
            <div className="display-font text-2xl">HARD</div>
            <div className="text-sm font-bold text-white/80">4 × 6 board · 12 pairs</div>
            <div className="text-xs text-white/70 mt-2">Best: {bestTimes[12] != null ? `${bestTimes[12]}s` : '—'}</div>
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="space-y-4 text-center">
        <BackBtn onExit={onExit} />
        <div className="rounded-3xl p-8 bg-gradient-to-br from-pink-600 to-purple-800 border-2 border-pink-400/40 neon-pink">
          <div className="display-font text-3xl text-yellow-300 mb-2 wobble inline-block">YOU DID IT!</div>
          <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
            <div className="rounded-xl bg-black/30 p-3">
              <div className="text-purple-200 uppercase text-[10px] tracking-widest">Time</div>
              <div className="display-font text-2xl">{seconds}s</div>
            </div>
            <div className="rounded-xl bg-black/30 p-3">
              <div className="text-purple-200 uppercase text-[10px] tracking-widest">Moves</div>
              <div className="display-font text-2xl">{moves}</div>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => start(size)}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 display-font text-lg shadow-lg"
          >
            AGAIN
          </button>
          <button
            onClick={() => setPhase('setup')}
            className="flex-1 py-3 rounded-2xl bg-white/10 border-2 border-white/20 display-font text-lg"
          >
            CHANGE SIZE
          </button>
        </div>
      </div>
    );
  }

  const cols = size === 8 ? 4 : 4;
  return (
    <div className="space-y-4">
      <BackBtn onExit={onExit} />
      <div className="flex justify-between items-center gap-3">
        <div className="flex-1 rounded-xl bg-white/5 border-2 border-purple-400/20 px-4 py-2">
          <div className="text-[10px] uppercase tracking-widest text-purple-300">Time</div>
          <div className="display-font text-xl text-cyan-300">{seconds}s</div>
        </div>
        <div className="flex-1 rounded-xl bg-white/5 border-2 border-purple-400/20 px-4 py-2">
          <div className="text-[10px] uppercase tracking-widest text-purple-300">Moves</div>
          <div className="display-font text-xl text-pink-300">{moves}</div>
        </div>
        <div className="flex-1 rounded-xl bg-white/5 border-2 border-purple-400/20 px-4 py-2">
          <div className="text-[10px] uppercase tracking-widest text-purple-300">Pairs</div>
          <div className="display-font text-xl text-lime-300">{matched.size}/{size}</div>
        </div>
      </div>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {cards.map((c, i) => {
          const isFlipped = flipped.includes(i) || matched.has(c.emoji);
          const isMatched = matched.has(c.emoji);
          return (
            <button
              key={c.id}
              onClick={() => flip(i)}
              disabled={isFlipped}
              className={cls(
                "aspect-square rounded-2xl text-3xl md:text-4xl border-2 transition-all duration-300",
                "flex items-center justify-center",
                isMatched && 'bg-gradient-to-br from-lime-400 to-green-500 border-lime-300 scale-95 opacity-60',
                isFlipped && !isMatched && 'bg-gradient-to-br from-cyan-400 to-blue-500 border-cyan-300',
                !isFlipped && 'bg-gradient-to-br from-purple-700 to-indigo-900 border-purple-400/40 hover:border-purple-300 hover:scale-105'
              )}
            >
              {isFlipped ? c.emoji : <span className="display-font text-2xl text-purple-300/60">?</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── TIC-TAC-TOE ───
function TicTacToe({ onExit, addPoints }) {
  const [phase, setPhase] = useState('setup');
  const [difficulty, setDifficulty] = useState('medium');
  const [board, setBoard] = useState(Array(9).fill(null));
  const [turn, setTurn] = useState('X'); // X = player
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState({ wins: 0, losses: 0, draws: 0 });

  useEffect(() => {
    sget('tttStats', { wins: 0, losses: 0, draws: 0 }).then(setStats);
  }, []);

  const checkWinner = (b) => {
    const lines = [
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6],
    ];
    for (const [a,b1,c] of lines) {
      if (b[a] && b[a] === b[b1] && b[a] === b[c]) return { winner: b[a], line: [a, b1, c] };
    }
    if (b.every(Boolean)) return { winner: 'draw', line: [] };
    return null;
  };

  // minimax for hard mode
  const minimax = (b, isMax) => {
    const w = checkWinner(b);
    if (w) {
      if (w.winner === 'O') return { score: 10 };
      if (w.winner === 'X') return { score: -10 };
      return { score: 0 };
    }
    let best = isMax ? { score: -Infinity } : { score: Infinity };
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = isMax ? 'O' : 'X';
      const { score } = minimax(b, !isMax);
      b[i] = null;
      if (isMax && score > best.score) best = { score, move: i };
      if (!isMax && score < best.score) best = { score, move: i };
    }
    return best;
  };

  const computerMove = (b, diff) => {
    const empty = b.map((v, i) => v ? null : i).filter(v => v !== null);
    if (empty.length === 0) return -1;

    // try win
    for (const i of empty) {
      const t = [...b]; t[i] = 'O';
      if (checkWinner(t)?.winner === 'O') return i;
    }
    if (diff !== 'easy') {
      // block player
      for (const i of empty) {
        const t = [...b]; t[i] = 'X';
        if (checkWinner(t)?.winner === 'X') return i;
      }
    }
    if (diff === 'hard') {
      const { move } = minimax([...b], true);
      if (move != null) return move;
    }
    return empty[Math.floor(Math.random() * empty.length)];
  };

  const start = (diff) => {
    setDifficulty(diff);
    setBoard(Array(9).fill(null));
    setTurn('X');
    setResult(null);
    setPhase('playing');
  };

  const place = (i) => {
    if (board[i] || result || turn !== 'X') return;
    const nb = [...board]; nb[i] = 'X';
    setBoard(nb);
    const w = checkWinner(nb);
    if (w) { finish(w); return; }
    setTurn('O');
  };

  useEffect(() => {
    if (phase !== 'playing' || turn !== 'O' || result) return;
    const timer = setTimeout(() => {
      const move = computerMove(board, difficulty);
      if (move < 0) return;
      const nb = [...board]; nb[move] = 'O';
      setBoard(nb);
      const w = checkWinner(nb);
      if (w) { finish(w); return; }
      setTurn('X');
    }, 450);
    return () => clearTimeout(timer);
  }, [turn, phase]);

  const finish = (w) => {
    setResult(w);
    let earned = 0;
    const newStats = { ...stats };
    if (w.winner === 'X') {
      earned = difficulty === 'hard' ? 15 : difficulty === 'medium' ? 8 : 3;
      newStats.wins += 1;
    } else if (w.winner === 'O') {
      newStats.losses += 1;
    } else {
      earned = 1;
      newStats.draws += 1;
    }
    if (earned > 0) addPoints(earned);
    setStats(newStats);
    sset('tttStats', newStats);
  };

  if (phase === 'setup') {
    const diffs = [
      { id: 'easy', label: 'Easy', color: 'from-lime-400 to-green-500', desc: 'Random moves · 3 pts' },
      { id: 'medium', label: 'Medium', color: 'from-cyan-400 to-blue-500', desc: 'Smart-ish · 8 pts' },
      { id: 'hard', label: 'Hard', color: 'from-pink-500 to-rose-600', desc: 'Unbeatable · 15 pts' },
    ];
    return (
      <div className="space-y-4">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Target} title="TIC-TAC-TOE" subtitle="You play X. Computer plays O." />
        <div className="rounded-2xl bg-white/5 border-2 border-purple-400/20 p-3 grid grid-cols-3 gap-2 text-center">
          <div><div className="text-[10px] uppercase text-purple-300 tracking-widest">Wins</div><div className="display-font text-xl text-lime-300">{stats.wins}</div></div>
          <div><div className="text-[10px] uppercase text-purple-300 tracking-widest">Losses</div><div className="display-font text-xl text-pink-300">{stats.losses}</div></div>
          <div><div className="text-[10px] uppercase text-purple-300 tracking-widest">Draws</div><div className="display-font text-xl text-cyan-300">{stats.draws}</div></div>
        </div>
        <div className="space-y-3">
          {diffs.map(d => (
            <button
              key={d.id}
              onClick={() => start(d.id)}
              className={cls(
                "w-full rounded-2xl p-4 flex items-center justify-between border-2 border-white/20",
                "bg-gradient-to-r", d.color, "shadow-lg hover:scale-[1.02] transition-transform"
              )}
            >
              <div className="text-left">
                <div className="display-font text-xl">{d.label}</div>
                <div className="text-xs font-bold text-white/80">{d.desc}</div>
              </div>
              <Play className="w-6 h-6" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <BackBtn onExit={onExit} />
      <SectionTitle icon={Target} title="TIC-TAC-TOE" subtitle={`Difficulty: ${difficulty.toUpperCase()}`} />
      <div className="rounded-3xl p-6 bg-gradient-to-br from-indigo-900 to-purple-900 border-2 border-cyan-400/30 neon-cyan">
        <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
          {board.map((v, i) => {
            const winning = result?.line?.includes(i);
            return (
              <button
                key={i}
                onClick={() => place(i)}
                disabled={!!v || !!result || turn !== 'X'}
                className={cls(
                  "aspect-square rounded-2xl border-2 display-font text-5xl transition-all",
                  "flex items-center justify-center",
                  winning && 'bg-gradient-to-br from-yellow-400 to-orange-500 border-yellow-300 scale-105',
                  !winning && v === 'X' && 'bg-cyan-500/20 border-cyan-400 text-cyan-300',
                  !winning && v === 'O' && 'bg-pink-500/20 border-pink-400 text-pink-300',
                  !v && !result && 'bg-white/5 border-purple-400/30 hover:bg-white/10 hover:border-purple-300',
                  !v && result && 'bg-white/5 border-purple-400/20 opacity-50'
                )}
              >
                {v}
              </button>
            );
          })}
        </div>
        {result && (
          <div className="text-center mt-5">
            <div className="display-font text-2xl mb-1">
              {result.winner === 'X' && <span className="text-lime-300">YOU WIN! 🎉</span>}
              {result.winner === 'O' && <span className="text-pink-300">COMPUTER WINS</span>}
              {result.winner === 'draw' && <span className="text-cyan-300">IT'S A DRAW</span>}
            </div>
            <button
              onClick={() => start(difficulty)}
              className="mt-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-pink-500 display-font text-base shadow"
            >
              <RotateCcw className="w-4 h-4 inline mr-1.5" /> AGAIN
            </button>
          </div>
        )}
        {!result && (
          <div className="text-center mt-4 text-sm text-purple-200 font-bold">
            {turn === 'X' ? "YOUR TURN" : "computer thinking…"}
          </div>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// LINKS MANAGER
// ──────────────────────────────────────────────────────────
function LinksManager({ addPoints }) {
  const [links, setLinks] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [emoji, setEmoji] = useState('🌟');

  useEffect(() => {
    sget('links', []).then(l => { setLinks(l); setHydrated(true); });
  }, []);
  useEffect(() => {
    if (hydrated) sset('links', links);
  }, [links, hydrated]);

  const add = () => {
    if (!name.trim() || !url.trim()) return;
    let normalized = url.trim();
    if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;
    const newLink = { id: Date.now(), name: name.trim().slice(0, 30), url: normalized, emoji };
    setLinks([newLink, ...links]);
    setName(''); setUrl(''); setEmoji('🌟');
    setAdding(false);
  };

  const remove = (id) => setLinks(links.filter(l => l.id !== id));

  const open = (link) => {
    window.open(link.url, '_blank', 'noopener,noreferrer');
  };

  const emojis = ['🌟','🎮','🎨','📚','🎵','🎬','⚽','🚀','🦄','🐙','🌈','🍕','🔥','💎','🎯','🧩'];

  return (
    <div className="space-y-4">
      <SectionTitle icon={LinkIcon} title="MY LINKS" subtitle="Save your favorite spots." />

      {!adding && (
        <button
          onClick={() => setAdding(true)}
          className="w-full py-4 rounded-2xl border-2 border-dashed border-purple-400/40 bg-white/5 hover:bg-white/10 hover:border-purple-300 transition-all flex items-center justify-center gap-2 display-font text-base text-purple-200"
        >
          <Plus className="w-5 h-5" /> ADD A LINK
        </button>
      )}

      {adding && (
        <div className="rounded-2xl p-4 bg-gradient-to-br from-purple-900 to-indigo-950 border-2 border-cyan-400/40 space-y-3 neon-cyan">
          <div>
            <label className="text-[10px] uppercase tracking-widest text-purple-300 block mb-1">Name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="My favorite game"
              maxLength={30}
              className="w-full px-3 py-2.5 rounded-xl bg-black/40 border-2 border-purple-400/30 focus:border-cyan-400 outline-none text-white font-bold"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-widest text-purple-300 block mb-1">Web address</label>
            <input
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="example.com"
              className="w-full px-3 py-2.5 rounded-xl bg-black/40 border-2 border-purple-400/30 focus:border-cyan-400 outline-none text-white mono-font"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-widest text-purple-300 block mb-1">Icon</label>
            <div className="grid grid-cols-8 gap-1.5">
              {emojis.map(e => (
                <button
                  key={e}
                  onClick={() => setEmoji(e)}
                  className={cls(
                    "aspect-square rounded-lg text-xl transition-all",
                    emoji === e ? 'bg-cyan-400/30 ring-2 ring-cyan-400' : 'bg-white/5 hover:bg-white/10'
                  )}
                >{e}</button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => { setAdding(false); setName(''); setUrl(''); }}
              className="flex-1 py-2.5 rounded-xl bg-white/10 border-2 border-white/20 font-black text-sm"
            >CANCEL</button>
            <button
              onClick={add}
              disabled={!name.trim() || !url.trim()}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-pink-500 display-font text-sm shadow disabled:opacity-40 disabled:cursor-not-allowed"
            >SAVE</button>
          </div>
        </div>
      )}

      {hydrated && links.length === 0 && !adding && (
        <div className="text-center py-12 text-purple-300">
          <div className="text-5xl mb-3">🔗</div>
          <div className="display-font text-lg">NO LINKS YET</div>
          <div className="text-sm font-bold opacity-70 mt-1">Tap the button above to add one.</div>
        </div>
      )}

      <div className="space-y-2">
        {links.map((link, i) => (
          <div
            key={link.id}
            className="group rounded-2xl bg-white/5 border-2 border-purple-400/20 hover:border-purple-300/40 transition-all flex items-center gap-3 p-3 pop-in"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <button
              onClick={() => open(link)}
              className="flex-1 flex items-center gap-3 text-left min-w-0"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-700 flex items-center justify-center text-2xl flex-shrink-0">
                {link.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-black text-white truncate">{link.name}</div>
                <div className="text-xs text-purple-300 mono-font truncate opacity-70">{link.url}</div>
              </div>
              <ExternalLink className="w-4 h-4 text-purple-300 flex-shrink-0" />
            </button>
            <button
              onClick={() => remove(link.id)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-red-300 hover:bg-red-500/20 transition-colors flex-shrink-0"
              aria-label="Delete link"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// ACTIVITY TIMER
// ──────────────────────────────────────────────────────────
function ActivityTimer({ addPoints }) {
  const [activity, setActivity] = useState('Reading');
  const [duration, setDuration] = useState(15); // minutes
  const [seconds, setSeconds] = useState(15 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [log, setLog] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    sget('timerLog', []).then(l => { setLog(l); setHydrated(true); });
  }, []);

  useEffect(() => {
    if (!running) return;
    if (seconds <= 0) {
      setRunning(false);
      setDone(true);
      const earned = duration; // 1 point per minute
      const entry = { id: Date.now(), activity, minutes: duration, when: new Date().toISOString() };
      const newLog = [entry, ...log].slice(0, 50);
      setLog(newLog);
      sset('timerLog', newLog);
      addPoints(earned);
      return;
    }
    const t = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [running, seconds]);

  const setMinutes = (m) => {
    if (running) return;
    setDuration(m);
    setSeconds(m * 60);
    setDone(false);
  };

  const reset = () => {
    setRunning(false);
    setSeconds(duration * 60);
    setDone(false);
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const progress = ((duration * 60 - seconds) / (duration * 60)) * 100;

  const presets = [5, 15, 25, 30, 60];
  const activities = ['Reading', 'Homework', 'Practice', 'Cleanup', 'Chores', 'Outside'];

  // weekly total
  const weeklyMins = log
    .filter(e => Date.now() - new Date(e.when).getTime() < 7 * 24 * 60 * 60 * 1000)
    .reduce((s, e) => s + e.minutes, 0);

  return (
    <div className="space-y-4">
      <SectionTitle icon={TimerIcon} title="FOCUS TIMER" subtitle="Earn 1 point per minute." />

      <div className="rounded-3xl p-6 bg-gradient-to-br from-amber-500/30 to-orange-600/30 border-2 border-amber-400/40 relative overflow-hidden">
        {/* Progress ring background */}
        <div className="text-center relative">
          <div className="text-xs uppercase tracking-widest text-amber-200 mb-1">{activity}</div>
          <div className={cls(
            "display-font text-6xl md:text-7xl text-white mono-font tracking-wider",
            seconds <= 10 && running && 'wobble text-red-300'
          )}>
            {mm}:{ss}
          </div>
          {done && (
            <div className="display-font text-xl text-yellow-300 mt-2 wobble inline-block">
              🎉 +{duration} POINTS!
            </div>
          )}
        </div>

        <div className="mt-4 h-2 rounded-full bg-black/30 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-yellow-300 to-orange-400 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex gap-2 mt-5 justify-center">
          {!running && !done && (
            <button
              onClick={() => setRunning(true)}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-lime-400 to-green-500 display-font text-base text-white shadow-lg active:scale-95 flex items-center gap-2"
            >
              <Play className="w-5 h-5" /> START
            </button>
          )}
          {running && (
            <button
              onClick={() => setRunning(false)}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 display-font text-base text-white shadow-lg active:scale-95 flex items-center gap-2"
            >
              <Pause className="w-5 h-5" /> PAUSE
            </button>
          )}
          <button
            onClick={reset}
            className="px-5 py-3 rounded-xl bg-white/10 border-2 border-white/20 font-black active:scale-95 flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> RESET
          </button>
        </div>
      </div>

      {!running && (
        <>
          <div>
            <div className="text-xs uppercase tracking-widest text-purple-300 mb-2">Activity</div>
            <div className="flex flex-wrap gap-2">
              {activities.map(a => (
                <button
                  key={a}
                  onClick={() => setActivity(a)}
                  className={cls(
                    "px-3 py-2 rounded-xl border-2 text-sm font-black transition-all",
                    activity === a
                      ? 'bg-gradient-to-r from-cyan-400 to-pink-500 border-white/30 text-white shadow'
                      : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                  )}
                >{a}</button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-widest text-purple-300 mb-2">Duration</div>
            <div className="grid grid-cols-4 gap-2">
              {presets.map(m => (
                <button
                  key={m}
                  onClick={() => setMinutes(m)}
                  className={cls(
                    "py-3 rounded-xl border-2 transition-all",
                    duration === m
                      ? 'bg-gradient-to-br from-amber-400 to-orange-500 border-white/30 shadow scale-105'
                      : 'bg-white/5 border-white/10 hover:border-white/30'
                  )}
                >
                  <div className="display-font text-lg">{m}</div>
                  <div className="text-[10px] uppercase font-bold text-white/70">min</div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="rounded-2xl bg-white/5 border-2 border-purple-400/20 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="display-font text-base text-purple-200">THIS WEEK</div>
          <div className="display-font text-2xl text-amber-300">{weeklyMins} <span className="text-sm">min</span></div>
        </div>
        {log.length === 0 && (
          <div className="text-sm text-purple-300/70 text-center py-3">No sessions yet.</div>
        )}
        {log.length > 0 && (
          <div className="space-y-1.5 max-h-56 overflow-y-auto scrollbar-hide">
            {log.slice(0, 8).map(e => {
              const d = new Date(e.when);
              const day = d.toLocaleDateString(undefined, { weekday: 'short' });
              const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
              return (
                <div key={e.id} className="flex items-center justify-between text-sm py-1.5 px-3 rounded-lg bg-black/20">
                  <div className="font-bold">{e.activity}</div>
                  <div className="text-purple-300 text-xs">{day} · {time}</div>
                  <div className="display-font text-amber-300">{e.minutes}m</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// STORY BUILDER — kids learn to prompt by building one
// ──────────────────────────────────────────────────────────
const STORY_STEPS = [
  {
    key: 'who',
    label: 'WHO',
    title: 'Who is the main character?',
    tip: 'A quirky detail makes them come alive. "A dragon" is OK. "A tiny dragon who collects spoons" is way better.',
    placeholder: 'a curious kid who...',
    options: [
      { emoji: '🐉', text: 'a tiny dragon who collects spoons' },
      { emoji: '🐙', text: 'a scientist who can talk to whales' },
      { emoji: '🤖', text: 'a robot learning how to dance' },
      { emoji: '🦊', text: 'a clever fox who runs a tea shop' },
      { emoji: '🚀', text: 'a kid pilot lost in space' },
      { emoji: '🧙', text: 'a wizard who is afraid of magic' },
    ],
  },
  {
    key: 'where',
    label: 'WHERE',
    title: 'Where does it happen?',
    tip: 'Add a sense — a smell, a sound, a feel. "A jungle where the trees glow at night" beats just "a jungle".',
    placeholder: 'a place where...',
    options: [
      { emoji: '🌋', text: 'an island with three rumbling volcanoes' },
      { emoji: '🌳', text: 'a jungle where the trees glow at night' },
      { emoji: '🏔️', text: 'a mountain cabin in a snowstorm' },
      { emoji: '🏜️', text: 'a busy market in a desert city' },
      { emoji: '🐠', text: 'an underwater coral palace' },
      { emoji: '🛸', text: 'a tiny space station near Saturn' },
    ],
  },
  {
    key: 'problem',
    label: 'PROBLEM',
    title: 'What problem do they face?',
    tip: 'No problem = no story. Pick something that actually matters to your character.',
    placeholder: 'something is...',
    options: [
      { emoji: '🔍', text: 'something important has gone missing' },
      { emoji: '⛈️', text: 'a giant storm is coming fast' },
      { emoji: '🗺️', text: 'they are lost and need to find home' },
      { emoji: '😬', text: 'two friends are not speaking to each other' },
      { emoji: '👻', text: 'a strange noise keeps coming from below' },
      { emoji: '🎁', text: 'they need to plan a perfect surprise' },
    ],
  },
  {
    key: 'twist',
    label: 'TWIST',
    title: 'What is the surprise twist?',
    tip: 'A great story flips your expectation. The bad guy is actually... the good guy?',
    placeholder: 'suddenly...',
    options: [
      { emoji: '🚪', text: 'they discover a secret door no one has seen' },
      { emoji: '🦜', text: 'an animal can suddenly talk' },
      { emoji: '🐛', text: 'they wake up tiny as a bug' },
      { emoji: '⏰', text: 'time starts running backwards' },
      { emoji: '👯', text: 'they meet themselves from the future' },
      { emoji: '🤝', text: 'the villain turns out to be a friend in disguise' },
    ],
  },
  {
    key: 'mood',
    label: 'MOOD',
    title: 'How should it feel?',
    tip: 'Mood changes everything. Same plot, totally different story.',
    placeholder: 'kind of...',
    options: [
      { emoji: '🤣', text: 'funny and silly' },
      { emoji: '⚔️', text: 'adventurous and brave' },
      { emoji: '🔮', text: 'mysterious and curious' },
      { emoji: '☕', text: 'cozy and warm' },
      { emoji: '🌀', text: 'wild and weird' },
      { emoji: '🌸', text: 'sweet and gentle' },
    ],
  },
];

const READING_LEVELS = [
  { id: 'easy',       label: 'Easy',       desc: 'Simpler words', color: 'from-lime-400 to-green-500' },
  { id: 'just-right', label: 'Just Right', desc: 'Most kids',      color: 'from-cyan-400 to-blue-500' },
  { id: 'challenge',  label: 'Challenge',  desc: 'Tricky words',   color: 'from-pink-500 to-rose-500' },
];

const LOADING_MESSAGES = [
  'Stirring up some magic…',
  'Hatching story dragons…',
  'Asking the imagination librarian…',
  'Mixing words and daydreams…',
  'Polishing every sentence…',
  'Wrapping it up nicely…',
];

function StoryBuilder({ onExit, addPoints, activeId }) {
  const [phase, setPhase] = useState('home'); // home | build | review | generating | reading | savedList
  const [stories, setStories] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [step, setStep] = useState(0);
  const [parts, setParts] = useState({ who: '', where: '', problem: '', twist: '', mood: '' });
  const [readingLevel, setReadingLevel] = useState('just-right');
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [currentStory, setCurrentStory] = useState(null);
  const [error, setError] = useState(null);
  const [loadMsgIdx, setLoadMsgIdx] = useState(0);

  useEffect(() => {
    sget('stories', []).then(s => { setStories(s); setHydrated(true); });
  }, []);
  useEffect(() => {
    if (hydrated) sset('stories', stories);
  }, [stories, hydrated]);

  // Cycle loading messages while generating
  useEffect(() => {
    if (phase !== 'generating') return;
    const t = setInterval(() => setLoadMsgIdx(i => (i + 1) % LOADING_MESSAGES.length), 2200);
    return () => clearInterval(t);
  }, [phase]);

  const myStories = stories.filter(s => s.profileId === activeId);

  const buildPrompt = () => {
    const { who, where, problem, twist, mood } = parts;
    const pieces = [];
    pieces.push(mood ? `Tell me a ${mood} story.` : `Tell me a story.`);
    if (who) pieces.push(`The main character is ${who}.`);
    if (where) pieces.push(`It takes place in ${where}.`);
    if (problem) pieces.push(`The problem: ${problem}.`);
    if (twist) pieces.push(`Surprise twist: ${twist}.`);
    return pieces.join(' ');
  };

  const filledCount = Object.values(parts).filter(v => v.trim()).length;
  const power = (() => {
    if (filledCount === 0) return { lvl: 0, label: 'EMPTY',     color: '#a78bfa' };
    if (filledCount <= 2)  return { lvl: filledCount, label: 'SPARKING', color: '#fde047' };
    if (filledCount === 3) return { lvl: 3, label: 'GLOWING',   color: '#fdba74' };
    if (filledCount === 4) return { lvl: 4, label: 'BLAZING',   color: '#f9a8d4' };
    return                       { lvl: 5, label: 'LEGENDARY', color: '#67e8f9' };
  })();

  const startNew = () => {
    setParts({ who: '', where: '', problem: '', twist: '', mood: '' });
    setStep(0);
    setEditingPrompt(false);
    setCustomPrompt('');
    setCurrentStory(null);
    setError(null);
    setPhase('build');
  };

  const finishBuild = () => {
    setCustomPrompt(buildPrompt());
    setPhase('review');
  };

  const generate = async () => {
    const finalPrompt = (editingPrompt ? customPrompt : buildPrompt()).trim();
    if (!finalPrompt) return;

    setError(null);
    setPhase('generating');
    setLoadMsgIdx(0);

    const levelGuide = {
      'easy':       'for an early reader around age 6-7. Use simple words and short sentences.',
      'just-right': 'for a confident reader around age 8-9. Use varied sentence structure and some richer vocabulary.',
      'challenge':  'for an advanced reader (age 10+). Use rich vocabulary and more complex sentences (still age-appropriate).',
    };

    const sys = `You are a wonderful storyteller writing a short story ${levelGuide[readingLevel]}

Format strictly:
- First line: a fun title (plain text only, no #, no asterisks, no quotation marks)
- Then one blank line
- Then the story body, around 250-350 words.

Rules:
- Use vivid sensory details (smells, sounds, textures, colors).
- Keep content age-appropriate, positive, and kind. No scary content, no violence, nothing inappropriate for children.
- Honor the prompt's mood and twist — make them clearly part of the story.
- End with a satisfying resolution that ties up the problem.`;

    try {
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: sys,
          messages: [{ role: "user", content: finalPrompt }],
        }),
      });
      if (!response.ok) throw new Error(`The story bot is napping (${response.status}). Try again in a moment!`);
      const data = await response.json();
      const text = data.content.map(c => c.type === 'text' ? c.text : '').join('').trim();
      if (!text) throw new Error('The story came back empty. Try again!');

      // Parse title (first non-empty line) and body
      const lines = text.split('\n');
      let title = (lines[0] || 'My Story')
        .replace(/^#+\s*/, '')
        .replace(/^\*+|\*+$/g, '')
        .replace(/^["']|["']$/g, '')
        .trim();
      let bodyStart = 1;
      while (bodyStart < lines.length && !lines[bodyStart].trim()) bodyStart++;
      const body = lines.slice(bodyStart).join('\n').trim() || text;

      const story = {
        id: Date.now(),
        title: (title || 'My Story').slice(0, 80),
        body,
        prompt: finalPrompt,
        readingLevel,
        profileId: activeId,
        createdAt: new Date().toISOString(),
      };
      setStories(prev => [story, ...prev].slice(0, 50));
      setCurrentStory(story);
      addPoints(15);
      setPhase('reading');
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again!');
      setPhase('review');
    }
  };

  const deleteStory = (id) => {
    setStories(prev => prev.filter(s => s.id !== id));
    if (currentStory?.id === id) {
      setCurrentStory(null);
      setPhase('savedList');
    }
  };

  // Render story body as paragraphs
  const renderBody = (body) => body.split(/\n\s*\n/).map((para, i) => (
    <p key={i} className={i > 0 ? 'mt-4' : ''}>{para.trim()}</p>
  ));

  // ────────── HOME PHASE ──────────
  if (phase === 'home') {
    return (
      <div className="space-y-4">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Wand2} title="STORY BUILDER" subtitle="Write a prompt. Get a magic story." />

        <button
          onClick={startNew}
          className="w-full rounded-3xl p-6 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 border-2 border-white/30 shadow-2xl hover:scale-[1.02] transition-transform text-left relative overflow-hidden"
          style={{ boxShadow: '0 0 32px rgba(217, 70, 239, 0.4)' }}
        >
          <Sparkles className="absolute right-4 top-4 w-6 h-6 text-white/40" />
          <Sparkles className="absolute right-12 bottom-6 w-4 h-4 text-white/30" />
          <div className="display-font text-3xl mb-1">✨ NEW STORY</div>
          <div className="text-sm font-bold text-white/85">Build a prompt. Read your story. Earn 15 points.</div>
        </button>

        <button
          onClick={() => setPhase('savedList')}
          className="w-full rounded-2xl p-4 bg-white/5 border-2 border-purple-400/30 hover:bg-white/10 transition-colors text-left flex items-center gap-3"
        >
          <BookOpen className="w-6 h-6 text-purple-200" />
          <div className="flex-1">
            <div className="display-font text-lg">My Stories</div>
            <div className="text-xs text-purple-300 font-bold">{myStories.length} saved</div>
          </div>
          <ChevronRight className="w-5 h-5 text-purple-300" />
        </button>

        <div className="rounded-2xl p-4 bg-gradient-to-br from-indigo-900/60 to-purple-900/60 border-2 border-purple-400/20">
          <div className="text-xs uppercase tracking-widest text-cyan-300 mb-2 flex items-center gap-1.5">
            <Brain className="w-3.5 h-3.5" /> WHAT IS A PROMPT?
          </div>
          <div className="text-sm text-white/90 leading-relaxed">
            A prompt is what you tell the story-bot to imagine. The more <span className="text-cyan-300 font-black">specific</span> and <span className="text-pink-300 font-black">surprising</span> your prompt is, the better the story. Build a few and see what happens.
          </div>
        </div>
      </div>
    );
  }

  // ────────── BUILD PHASE ──────────
  if (phase === 'build') {
    const current = STORY_STEPS[step];
    const value = parts[current.key];
    const updatePart = (text) => setParts(p => ({ ...p, [current.key]: text }));

    return (
      <div className="space-y-4">
        <button
          onClick={() => setPhase('home')}
          className="text-sm text-purple-300 font-black uppercase tracking-widest hover:text-cyan-300 transition-colors flex items-center gap-1"
        >
          ← Cancel
        </button>

        {/* Progress bar */}
        <div className="flex items-center gap-2">
          {STORY_STEPS.map((_, i) => (
            <div
              key={i}
              className={cls(
                "flex-1 h-1.5 rounded-full transition-all",
                i < step  && 'bg-gradient-to-r from-cyan-400 to-pink-500',
                i === step && 'bg-gradient-to-r from-amber-300 to-pink-500',
                i > step  && 'bg-white/15'
              )}
            />
          ))}
        </div>
        <div className="flex justify-between items-center">
          <div className="text-[10px] uppercase tracking-widest text-purple-300">
            Step {step + 1} of {STORY_STEPS.length} · {current.label}
          </div>
          <div className="text-[10px] uppercase tracking-widest font-black" style={{ color: power.color }}>
            ⚡ Prompt: {power.label}
          </div>
        </div>

        {/* Question + tip */}
        <div className="rounded-2xl p-4 bg-gradient-to-br from-violet-700/40 to-fuchsia-700/30 border-2 border-fuchsia-400/30">
          <div className="display-font text-xl text-white mb-2">{current.title}</div>
          <div className="text-sm text-white/80 leading-relaxed">
            <span className="text-amber-300 font-black">TIP: </span>{current.tip}
          </div>
        </div>

        {/* Card options */}
        <div>
          <div className="text-[10px] uppercase tracking-widest text-purple-300 mb-2">Pick one or write your own</div>
          <div className="grid grid-cols-2 gap-2">
            {current.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => updatePart(opt.text)}
                className={cls(
                  "rounded-xl p-3 text-left text-sm transition-all border-2",
                  value === opt.text
                    ? 'bg-gradient-to-br from-fuchsia-500 to-violet-600 border-white/40 shadow-lg scale-[1.02]'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/30'
                )}
              >
                <div className="text-2xl mb-1">{opt.emoji}</div>
                <div className="font-bold leading-tight">{opt.text}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Custom input */}
        <div>
          <div className="text-[10px] uppercase tracking-widest text-purple-300 mb-2">Or type your own (best!)</div>
          <input
            value={value}
            onChange={(e) => updatePart(e.target.value)}
            placeholder={current.placeholder}
            maxLength={120}
            className="w-full px-3 py-3 rounded-xl bg-black/40 border-2 border-purple-400/30 focus:border-fuchsia-400 outline-none text-white"
          />
        </div>

        {/* Live prompt preview */}
        <div className="rounded-2xl p-3 bg-black/40 border-2 border-cyan-400/20">
          <div className="text-[10px] uppercase tracking-widest text-cyan-300 mb-1.5">Your prompt so far</div>
          <div className="mono-font text-xs text-cyan-100/90 leading-relaxed">
            {buildPrompt()}
          </div>
        </div>

        {/* Nav */}
        <div className="flex gap-2">
          {step > 0 && (
            <button
              onClick={() => setStep(s => s - 1)}
              className="px-5 py-3 rounded-xl bg-white/10 border-2 border-white/20 font-black text-sm flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          )}
          <button
            onClick={() => {
              if (step === STORY_STEPS.length - 1) finishBuild();
              else setStep(s => s + 1);
            }}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-400 display-font text-base text-white shadow-lg active:scale-95 flex items-center justify-center gap-2"
          >
            {step === STORY_STEPS.length - 1 ? '→ REVIEW' : 'NEXT →'}
          </button>
        </div>
      </div>
    );
  }

  // ────────── REVIEW PHASE ──────────
  if (phase === 'review') {
    const promptText = editingPrompt ? customPrompt : buildPrompt();
    return (
      <div className="space-y-4">
        <button
          onClick={() => setPhase('build')}
          className="text-sm text-purple-300 font-black uppercase tracking-widest hover:text-cyan-300 transition-colors flex items-center gap-1"
        >
          ← Edit choices
        </button>

        <SectionTitle icon={Wand2} title="YOUR PROMPT" subtitle="Look what you built! Edit it if you want." />

        {error && (
          <div className="rounded-xl p-3 bg-red-500/20 border-2 border-red-400/40 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="rounded-2xl p-4 bg-black/40 border-2 border-cyan-400/30 neon-cyan">
          {editingPrompt ? (
            <textarea
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              rows={6}
              className="w-full bg-transparent outline-none text-cyan-100 mono-font text-sm leading-relaxed resize-none"
              autoFocus
            />
          ) : (
            <div className="mono-font text-sm text-cyan-100 leading-relaxed">{promptText}</div>
          )}
          <button
            onClick={() => {
              if (editingPrompt) setEditingPrompt(false);
              else { setCustomPrompt(buildPrompt()); setEditingPrompt(true); }
            }}
            className="mt-3 text-xs uppercase tracking-widest font-black text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
          >
            {editingPrompt
              ? <><Check className="w-3.5 h-3.5" /> Done editing</>
              : <><Edit2 className="w-3.5 h-3.5" /> Edit my prompt</>
            }
          </button>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-widest text-purple-300 mb-2">How tricky should the words be?</div>
          <div className="grid grid-cols-3 gap-2">
            {READING_LEVELS.map(l => (
              <button
                key={l.id}
                onClick={() => setReadingLevel(l.id)}
                className={cls(
                  "rounded-xl p-3 transition-all border-2 text-center",
                  readingLevel === l.id
                    ? `bg-gradient-to-br ${l.color} border-white/40 shadow-lg`
                    : 'bg-white/5 border-white/10 hover:border-white/30'
                )}
              >
                <div className="display-font text-base">{l.label}</div>
                <div className="text-[10px] font-bold text-white/70">{l.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={generate}
          disabled={!promptText.trim()}
          className="w-full py-5 rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400 display-font text-2xl text-white shadow-2xl hover:scale-[1.02] active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Wand2 className="w-6 h-6" /> GENERATE STORY
        </button>
      </div>
    );
  }

  // ────────── GENERATING PHASE ──────────
  if (phase === 'generating') {
    return (
      <div className="space-y-6 text-center pt-8">
        <div className="text-7xl wobble inline-block">📖</div>
        <div>
          <div className="display-font text-2xl text-white mb-2">{LOADING_MESSAGES[loadMsgIdx]}</div>
          <div className="text-sm text-purple-300 font-bold">This usually takes about 10 seconds.</div>
        </div>
        <div className="flex justify-center">
          <div className="relative w-64 h-2 rounded-full bg-black/40 overflow-hidden">
            <div
              className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-fuchsia-500 to-amber-400 rounded-full"
              style={{ animation: 'shimmer 1.4s ease-in-out infinite' }}
            />
          </div>
        </div>
        <style>{`
          @keyframes shimmer {
            0% { left: -33%; }
            100% { left: 100%; }
          }
        `}</style>
      </div>
    );
  }

  // ────────── READING PHASE ──────────
  if (phase === 'reading' && currentStory) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setPhase('home')}
            className="text-sm text-purple-300 font-black uppercase tracking-widest hover:text-cyan-300 flex items-center gap-1"
          >
            ← Done
          </button>
          <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-300" /> Saved
          </div>
        </div>

        <article className="rounded-3xl p-6 bg-gradient-to-br from-indigo-950 to-purple-950 border-2 border-fuchsia-400/30">
          <h1
            className="display-font text-3xl text-white mb-5 leading-tight"
            style={{ textShadow: '0 0 20px rgba(217, 70, 239, 0.3)' }}
          >
            {currentStory.title}
          </h1>
          <div className="text-white/95" style={{ fontSize: '17px', lineHeight: '1.7' }}>
            {renderBody(currentStory.body)}
          </div>
        </article>

        <details className="rounded-xl bg-white/5 border-2 border-purple-400/20 p-3">
          <summary className="text-xs uppercase tracking-widest text-purple-300 font-black cursor-pointer flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> See the prompt I wrote
          </summary>
          <div className="mono-font text-xs text-cyan-100/90 leading-relaxed mt-2 pt-2 border-t border-purple-400/20">
            {currentStory.prompt}
          </div>
        </details>

        <div className="flex gap-2">
          <button
            onClick={startNew}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 display-font text-base shadow-lg"
          >
            ✨ NEW STORY
          </button>
          <button
            onClick={() => setPhase('savedList')}
            className="flex-1 py-3 rounded-xl bg-white/10 border-2 border-white/20 display-font text-base"
          >
            MY STORIES
          </button>
        </div>
      </div>
    );
  }

  // ────────── SAVED LIST PHASE ──────────
  if (phase === 'savedList') {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setPhase('home')}
          className="text-sm text-purple-300 font-black uppercase tracking-widest hover:text-cyan-300 flex items-center gap-1"
        >
          ← Back
        </button>
        <SectionTitle icon={BookOpen} title="MY STORIES" subtitle={`${myStories.length} saved`} />

        {myStories.length === 0 && (
          <div className="text-center py-12 text-purple-300">
            <div className="text-5xl mb-3">📖</div>
            <div className="display-font text-lg">NOTHING HERE YET</div>
            <div className="text-sm font-bold opacity-70 mt-1">Build your first story to save it.</div>
            <button
              onClick={startNew}
              className="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-400 display-font text-sm shadow"
            >
              ✨ START
            </button>
          </div>
        )}

        <div className="space-y-2">
          {myStories.map((s, i) => {
            const date = new Date(s.createdAt);
            const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            const firstPara = s.body.split(/\n\s*\n/)[0] || s.body;
            const preview = firstPara.slice(0, 90) + (firstPara.length > 90 ? '…' : '');
            return (
              <div
                key={s.id}
                className="rounded-2xl bg-white/5 border-2 border-purple-400/20 hover:border-purple-300/40 transition-all flex items-stretch p-3 gap-3 pop-in"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <button
                  onClick={() => { setCurrentStory(s); setPhase('reading'); }}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="display-font text-base text-white truncate">{s.title}</div>
                  <div className="text-xs text-purple-200/80 mt-0.5 line-clamp-2">{preview}</div>
                  <div className="text-[10px] uppercase tracking-widest text-purple-400 mt-1.5 font-bold">{dateStr}</div>
                </button>
                <button
                  onClick={() => deleteStory(s.id)}
                  className="w-9 rounded-lg flex items-center justify-center text-red-300 hover:bg-red-500/20 self-stretch"
                  aria-label="Delete story"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}

// ──────────────────────────────────────────────────────────
// SHARED UI BITS
// ──────────────────────────────────────────────────────────
function SectionTitle({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3 mb-2">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-pink-500 flex items-center justify-center shadow-lg">
        <Icon className="w-5 h-5 text-white" strokeWidth={2.5} />
      </div>
      <div>
        <div className="display-font text-xl text-white leading-none">{title}</div>
        {subtitle && <div className="text-xs text-purple-300 font-bold mt-1">{subtitle}</div>}
      </div>
    </div>
  );
}

function BackBtn({ onExit }) {
  return (
    <button
      onClick={onExit}
      className="text-sm text-purple-300 font-black uppercase tracking-widest hover:text-cyan-300 transition-colors flex items-center gap-1"
    >
      ← Back
    </button>
  );
}

// ──────────────────────────────────────────────────────────
// COLOSSAL CAVE ADVENTURE (AI-parsed text adventure)
// ──────────────────────────────────────────────────────────

const CAVE_ROOMS = {
  road: {
    name: 'End of Road',
    desc: 'You are standing at the end of a road before a small brick building. Around you is a forest. A small stream flows out of the building and down a gully.',
    exits: { north: 'building', in: 'building', east: 'forest', west: 'forest', south: 'valley' },
  },
  forest: {
    name: 'Forest',
    desc: 'You are in a quiet forest. Tall trees stretch up overhead. The road is back to the east.',
    exits: { east: 'road' },
  },
  building: {
    name: 'Well House',
    desc: 'You are inside a building, a well house for a large spring. Light streams through small windows.',
    exits: { south: 'road', out: 'road', xyzzy: 'debris' },
    items: ['keys', 'lamp', 'food', 'bottle'],
    isBase: true,
  },
  valley: {
    name: 'Valley',
    desc: 'You are in a valley in the forest beside a stream tumbling along a rocky bed.',
    exits: { north: 'road', up: 'road', south: 'slit', down: 'slit' },
  },
  slit: {
    name: 'Slit in Streambed',
    desc: 'At your feet all the water of the stream splashes into a 2-inch slit in the rock. Downstream the streambed is bare rock.',
    exits: { north: 'valley', up: 'valley', south: 'grate', down: 'grate' },
  },
  grate: {
    name: 'Outside Grate',
    desc: 'You are in a 20-foot depression floored with bare dirt. Set into the dirt is a strong steel grate mounted in concrete.',
    exits: { up: 'slit', north: 'slit' },
  },
  belowgrate: {
    name: 'Below the Grate',
    desc: 'You are in a small chamber beneath a 3x3 steel grate. A low crawl over cobbles leads west.',
    exits: { up: 'grate', west: 'cobble' },
  },
  cobble: {
    name: 'Cobble Crawl',
    desc: 'You are crawling over cobbles in a low passage. There is a dim light at the east end.',
    exits: { east: 'belowgrate', west: 'debris' },
    items: ['cage'],
  },
  debris: {
    name: 'Debris Room',
    desc: 'You are in a debris room filled with stuff washed in from the surface. A note on the wall reads: MAGIC WORD XYZZY.',
    exits: { east: 'cobble', up: 'canyon', xyzzy: 'building' },
    items: ['rod'],
  },
  canyon: {
    name: 'Awkward Canyon',
    desc: 'You are in an awkward sloping east-west canyon.',
    exits: { down: 'debris', up: 'bird_chamber' },
  },
  bird_chamber: {
    name: 'Bird Chamber',
    desc: 'You are in a splendid chamber thirty feet high. The walls are frozen rivers of orange stone. A cheerful little bird sings here.',
    exits: { east: 'canyon', west: 'pit' },
    items: ['bird'],
  },
  pit: {
    name: 'Top of Small Pit',
    desc: 'At your feet is a small pit breathing traces of white mist. A passage leads east.',
    exits: { east: 'bird_chamber', down: 'mist' },
  },
  mist: {
    name: 'Hall of Mists',
    desc: 'You are at one end of a vast hall stretching forward out of sight. Mist swirls around your ankles.',
    exits: { east: 'pit', up: 'pit', west: 'mtnking', down: 'nugget_room', north: 'giant' },
  },
  nugget_room: {
    name: 'Nugget Room',
    desc: 'This is a low room with a crude note on the wall: "You won\'t get it up the steps."',
    exits: { up: 'mist' },
    items: ['nugget'],
  },
  giant: {
    name: 'Giant Room',
    desc: 'You are in a giant room. Stalactites hang from the ceiling like upside-down icicles.',
    exits: { south: 'mist' },
    items: ['diamonds'],
  },
  mtnking: {
    name: 'Hall of the Mountain King',
    desc: 'You are in the Hall of the Mountain King, with passages off in all directions.',
    exits: { east: 'mist', north: 'jewelry_passage' },
  },
  jewelry_passage: {
    name: 'Low N/S Passage',
    desc: 'You are in a low north-south passage at a hole in the floor.',
    exits: { south: 'mtnking', down: 'dragon_canyon' },
    items: ['jewelry'],
  },
  dragon_canyon: {
    name: 'Secret Canyon',
    desc: 'You are in a secret east-west canyon above a sparkling reflecting pool.',
    exits: { up: 'jewelry_passage' },
    items: ['rug'],
  },
};

const CAVE_ITEMS = {
  keys: { name: 'set of keys', portable: true, desc: 'A heavy ring of brass keys, jangling softly.' },
  lamp: { name: 'brass lamp', portable: true, desc: 'A shiny brass lamp with a soft inner glow.' },
  food: { name: 'tasty food', portable: true, desc: 'Delicious-looking food in a small package.' },
  bottle: { name: 'bottle of water', portable: true, desc: 'A small glass bottle of clear spring water.' },
  rod: { name: 'black rod', portable: true, desc: 'A three-foot black rod with a rusty star on one end.' },
  cage: { name: 'wicker cage', portable: true, desc: 'A small wicker cage, big enough for a bird.' },
  bird: { name: 'little bird', portable: false, desc: 'A cheerful little bird, singing happily.' },
  nugget: { name: 'gold nugget', portable: true, treasure: true, desc: 'A large gleaming gold nugget!' },
  jewelry: { name: 'precious jewelry', portable: true, treasure: true, desc: 'Sparkling jewelry encrusted with gems.' },
  rug: { name: 'persian rug', portable: true, treasure: true, desc: 'A beautiful, ancient Persian rug.' },
  diamonds: { name: 'rare diamonds', portable: true, treasure: true, desc: 'Brilliant cut diamonds, dazzling under any light.' },
};

const CAVE_TOTAL_TREASURES = 4;

const CAVE_DIR_ALIASES = {
  n: 'north', s: 'south', e: 'east', w: 'west', u: 'up', d: 'down',
  north: 'north', south: 'south', east: 'east', west: 'west', up: 'up', down: 'down',
  in: 'in', out: 'out', enter: 'in', xyzzy: 'xyzzy',
};

function caveQuickParse(input) {
  const t = input.toLowerCase().trim();
  if (!t) return null;

  if (CAVE_DIR_ALIASES[t]) return { action: 'move', direction: CAVE_DIR_ALIASES[t] };
  if (t === 'look' || t === 'l') return { action: 'look' };
  if (t === 'inventory' || t === 'inv' || t === 'i') return { action: 'inventory' };
  if (t === 'help' || t === '?') return { action: 'help' };
  if (t === 'hint') return { action: 'hint' };
  if (t === 'xyzzy') return { action: 'magic', word: 'xyzzy' };

  const tokens = t.split(/\s+/);
  const verb = tokens[0];
  const obj = tokens.slice(1).join(' ').replace(/^the\s+/, '');

  if (['take', 'get', 'grab', 'pick'].includes(verb)) return { action: 'take', target: obj };
  if (['drop', 'leave'].includes(verb)) return { action: 'drop', target: obj };
  if (['examine', 'x', 'inspect', 'check'].includes(verb)) return { action: 'examine', target: obj };
  if (['open', 'unlock', 'use'].includes(verb)) return { action: 'use', target: obj };
  if (['attack', 'kill', 'fight', 'hit', 'punch'].includes(verb)) return { action: 'attack', target: obj };
  if (['release', 'free', 'let'].includes(verb)) return { action: 'release', target: obj };
  if (['go', 'move', 'walk', 'run', 'climb'].includes(verb) && CAVE_DIR_ALIASES[obj]) {
    return { action: 'move', direction: CAVE_DIR_ALIASES[obj] };
  }
  return null;
}

async function caveAiParse(input, gameState) {
  const room = CAVE_ROOMS[gameState.roomId];
  const visibleItems = (gameState.roomItems[gameState.roomId] || [])
    .filter(id => !(id === 'rug' && !gameState.flags.dragonSlain))
    .map(id => `${id} (${CAVE_ITEMS[id].name})`);

  const systemPrompt = `You parse player input for a Colossal Cave Adventure game into a structured action.

GAME STATE:
- Room: ${room.name}
- Visible items: ${visibleItems.length ? visibleItems.join(', ') : 'none'}
- Inventory: ${gameState.inventory.length ? gameState.inventory.map(id => `${id} (${CAVE_ITEMS[id].name})`).join(', ') : 'empty'}
- Available exits: ${Object.keys(room.exits).join(', ')}
- Snake blocking mountain king: ${!gameState.flags.snakeChased}
- Dragon alive: ${!gameState.flags.dragonSlain}

Respond with ONLY a JSON object (no markdown, no commentary). Choose ONE action:
{"action": "move", "direction": "north|south|east|west|up|down|in|out|xyzzy"}
{"action": "take", "target": "<short item id: lamp/keys/rod/cage/bird/nugget/jewelry/rug/diamonds/food/bottle>"}
{"action": "drop", "target": "<short item id>"}
{"action": "examine", "target": "<short item id or 'room'>"}
{"action": "use", "target": "<short item id>"}
{"action": "attack", "target": "snake|dragon"}
{"action": "release", "target": "bird"}
{"action": "look"}
{"action": "inventory"}
{"action": "magic", "word": "xyzzy"}
{"action": "help"}
{"action": "hint"}
{"action": "unknown", "narrative": "<one playful line, under 20 words>"}

Always use the SHORT item ID (e.g. "lamp", not "brass lamp"). Map "shiny lamp"→lamp, "the rug"→rug, "shiny thing"→diamonds if visible. Be generous with interpretation.`;

  const response = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 200,
      system: systemPrompt,
      messages: [{ role: 'user', content: input }],
    }),
  });

  const data = await response.json();
  const text = data.content?.find(c => c.type === 'text')?.text || '{}';
  const clean = text.replace(/```json|```/g, '').trim();
  try { return JSON.parse(clean); } catch { return { action: 'unknown', narrative: 'I have no idea what you mean.' }; }
}

async function caveAiHint(gameState) {
  const room = CAVE_ROOMS[gameState.roomId];
  const treasuresHeld = gameState.inventory.filter(id => CAVE_ITEMS[id].treasure).map(id => CAVE_ITEMS[id].name);
  const otherInv = gameState.inventory.filter(id => !CAVE_ITEMS[id].treasure).map(id => CAVE_ITEMS[id].name);
  const treasuresBanked = gameState.treasuresAtBase.map(id => CAVE_ITEMS[id].name);

  const systemPrompt = `You give whimsical, kid-friendly hints for a Colossal Cave Adventure game. ONE hint, under 25 words. Nudge — don't reveal the full solution.

GAME PUZZLES (full knowledge for hint quality):
- Goal: bring all 4 treasures back to the well house and DROP them there.
- Grate is locked → USE keys on grate (keys are in well house).
- Snake in Mountain King → catch bird with cage (cage in cobble crawl, bird in bird chamber), then RELEASE bird in Mountain King.
- Dragon on rug → ATTACK the dragon WITH BARE HANDS (the classic absurd answer).
- XYZZY teleports between well house and debris room — useful shortcut for hauling treasure.
- Treasure locations: gold nugget (down from Hall of Mists), diamonds (Giant Room, north from Hall of Mists), jewelry (north of Mountain King, past snake), persian rug (under dragon).

PLAYER STATE:
- Where: ${room.name}
- Carrying treasure: ${treasuresHeld.length ? treasuresHeld.join(', ') : 'none'}
- Carrying tools: ${otherInv.length ? otherInv.join(', ') : 'nothing'}
- Banked at well house: ${treasuresBanked.length ? treasuresBanked.join(', ') : 'none'}
- Snake gone: ${gameState.flags.snakeChased}
- Dragon slain: ${gameState.flags.dragonSlain}
- Grate unlocked: ${gameState.flags.grateUnlocked}
- Bird captured: ${gameState.flags.birdInCage}`;

  const response = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 80,
      system: systemPrompt,
      messages: [{ role: 'user', content: 'What should I try next?' }],
    }),
  });

  const data = await response.json();
  return data.content?.find(c => c.type === 'text')?.text?.trim() || 'Try looking around or checking your inventory.';
}

function caveDescribe(roomId, state) {
  const room = CAVE_ROOMS[roomId];
  const lines = [room.desc];

  if (roomId === 'grate' && !state.flags.grateUnlocked) lines.push('The grate is locked tight.');
  if (roomId === 'grate' && state.flags.grateUnlocked) lines.push('The grate stands open. A passage leads down.');
  if (roomId === 'mtnking' && !state.flags.snakeChased) lines.push('A huge green snake hisses and bars the way!');
  if (roomId === 'dragon_canyon' && !state.flags.dragonSlain) lines.push('A huge fierce dragon sprawls on a beautiful Persian rug, watching you with one great glittering eye!');
  if (roomId === 'dragon_canyon' && state.flags.dragonSlain) lines.push('The body of a slain dragon lies here. The rug is free for the taking.');

  const items = state.roomItems[roomId] || [];
  items.forEach(itemId => {
    if (itemId === 'rug' && !state.flags.dragonSlain) return;
    if (itemId === 'bird' && roomId === 'bird_chamber') return;
    lines.push(`You see a ${CAVE_ITEMS[itemId].name} here.`);
  });

  if (roomId === 'building' && state.treasuresAtBase.length > 0) {
    lines.push(`Your treasury holds: ${state.treasuresAtBase.map(id => CAVE_ITEMS[id].name).join(', ')}.`);
  }

  return lines.join(' ');
}

function caveFindItem(target, candidates) {
  if (!target) return null;
  const t = target.toLowerCase().replace(/^the\s+/, '').trim();
  if (CAVE_ITEMS[t]) return t;
  const pool = new Set([...candidates, ...Object.keys(CAVE_ITEMS)]);
  for (const id of pool) {
    if (!CAVE_ITEMS[id]) continue;
    const n = CAVE_ITEMS[id].name.toLowerCase();
    if (n === t || n.includes(t) || t.includes(id)) return id;
  }
  return null;
}

const caveLogId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

function caveInitialState() {
  const seed = { roomItems: { road: [] }, flags: {}, treasuresAtBase: [] };
  return {
    roomId: 'road',
    inventory: [],
    roomItems: Object.fromEntries(
      Object.entries(CAVE_ROOMS).map(([id, r]) => [id, [...(r.items || [])]])
    ),
    flags: { grateUnlocked: false, snakeChased: false, dragonSlain: false, birdInCage: false },
    treasuresAtBase: [],
    log: [
      { id: 'init1', type: 'system', text: '◢◣◢◣ COLOSSAL CAVE ADVENTURE ◢◣◢◣' },
      { id: 'init2', type: 'system', text: 'Bring all 4 treasures to the well house. Type plain English — "go inside", "grab the lamp", "look around". Type "hint" if stuck.' },
      { id: 'init3', type: 'narrate', text: caveDescribe('road', seed) },
    ],
    turns: 0,
    won: false,
    awarded: false,
  };
}

function caveApplyAction(g, action) {
  const room = CAVE_ROOMS[g.roomId];
  const roomItems = g.roomItems[g.roomId] || [];
  const newLogs = [];
  const next = {
    ...g,
    turns: g.turns + 1,
    flags: { ...g.flags },
    roomItems: { ...g.roomItems },
    inventory: [...g.inventory],
    treasuresAtBase: [...g.treasuresAtBase],
  };

  switch (action.action) {
    case 'move': {
      let dir = action.direction;
      if (dir === 'enter') dir = 'in';
      let dest = room.exits[dir];
      if (g.roomId === 'grate' && (dir === 'down' || dir === 'south')) {
        if (g.flags.grateUnlocked) dest = 'belowgrate';
        else { newLogs.push({ type: 'narrate', text: 'The grate is locked. You\'ll need a key.' }); break; }
      }
      if (g.roomId === 'mtnking' && dir === 'north' && !g.flags.snakeChased) {
        newLogs.push({ type: 'narrate', text: 'The snake hisses and rears up. No way past.' }); break;
      }
      if (!dest) { newLogs.push({ type: 'narrate', text: "You can't go that way." }); break; }
      next.roomId = dest;
      newLogs.push({ type: 'system', text: `── ${CAVE_ROOMS[dest].name} ──` });
      newLogs.push({ type: 'narrate', text: caveDescribe(dest, next) });
      break;
    }
    case 'look':
      newLogs.push({ type: 'narrate', text: caveDescribe(g.roomId, g) });
      break;
    case 'inventory': {
      if (!g.inventory.length) newLogs.push({ type: 'narrate', text: "You're not carrying anything." });
      else {
        const items = g.inventory.map(id => `· ${CAVE_ITEMS[id].name}${id === 'cage' && g.flags.birdInCage ? ' (with bird inside)' : ''}`).join('\n');
        newLogs.push({ type: 'narrate', text: 'You are carrying:\n' + items });
      }
      break;
    }
    case 'take': {
      const id = caveFindItem(action.target, roomItems);
      if (!id) { newLogs.push({ type: 'narrate', text: "You don't see that here." }); break; }
      if (g.inventory.includes(id)) { newLogs.push({ type: 'narrate', text: 'You already have it.' }); break; }
      if (!roomItems.includes(id)) { newLogs.push({ type: 'narrate', text: "That's not here." }); break; }
      if (id === 'rug' && !g.flags.dragonSlain) {
        newLogs.push({ type: 'narrate', text: 'The dragon is sprawled on the rug, glaring. Not happening.' }); break;
      }
      if (id === 'bird') {
        if (!g.inventory.includes('cage')) {
          newLogs.push({ type: 'narrate', text: 'The bird flutters away. You need something to carry it in.' }); break;
        }
        next.roomItems[g.roomId] = roomItems.filter(x => x !== id);
        next.flags.birdInCage = true;
        newLogs.push({ type: 'narrate', text: 'You catch the bird in the wicker cage. It chirps indignantly.' });
        break;
      }
      if (!CAVE_ITEMS[id].portable) { newLogs.push({ type: 'narrate', text: "You can't pick that up." }); break; }
      next.inventory.push(id);
      next.roomItems[g.roomId] = roomItems.filter(x => x !== id);
      if (CAVE_ITEMS[id].treasure) newLogs.push({ type: 'success', text: `★ TREASURE! You take the ${CAVE_ITEMS[id].name}!` });
      else newLogs.push({ type: 'narrate', text: `Taken: ${CAVE_ITEMS[id].name}.` });
      break;
    }
    case 'drop': {
      const id = caveFindItem(action.target, g.inventory);
      if (!id || !g.inventory.includes(id)) { newLogs.push({ type: 'narrate', text: "You don't have that." }); break; }
      next.inventory = g.inventory.filter(x => x !== id);
      if (g.roomId === 'building' && CAVE_ITEMS[id].treasure) {
        if (!next.treasuresAtBase.includes(id)) next.treasuresAtBase.push(id);
        newLogs.push({ type: 'success', text: `★ The ${CAVE_ITEMS[id].name} joins your treasury! (${next.treasuresAtBase.length}/${CAVE_TOTAL_TREASURES})` });
        if (next.treasuresAtBase.length === CAVE_TOTAL_TREASURES) {
          next.won = true;
          newLogs.push({ type: 'win', text: '◆◆◆ YOU WIN! ◆◆◆\nAll four treasures recovered. The cave will sing your name forever. (+50 bonus pts)' });
        }
      } else {
        next.roomItems[g.roomId] = [...(g.roomItems[g.roomId] || []), id];
        newLogs.push({ type: 'narrate', text: `Dropped: ${CAVE_ITEMS[id].name}.` });
      }
      break;
    }
    case 'release': {
      if (!g.flags.birdInCage || !g.inventory.includes('cage')) {
        newLogs.push({ type: 'narrate', text: "There's nothing to release." }); break;
      }
      if (g.roomId === 'mtnking' && !g.flags.snakeChased) {
        next.flags.birdInCage = false;
        next.flags.snakeChased = true;
        newLogs.push({ type: 'success', text: 'The bird bursts from the cage and dives at the snake! The snake hisses, recoils, and slithers off into the darkness. The way is clear.' });
      } else {
        next.flags.birdInCage = false;
        newLogs.push({ type: 'narrate', text: 'The bird flits out of the cage and vanishes.' });
      }
      break;
    }
    case 'use': {
      const id = caveFindItem(action.target, [...g.inventory, ...roomItems]);
      if (id === 'keys' && g.roomId === 'grate' && !g.flags.grateUnlocked) {
        next.flags.grateUnlocked = true;
        newLogs.push({ type: 'success', text: 'The keys click into the lock. The grate swings open.' });
        break;
      }
      if (id === 'lamp') { newLogs.push({ type: 'narrate', text: 'The lamp glows softly — magic, perhaps. Some light it brings.' }); break; }
      if (id === 'rod') { newLogs.push({ type: 'narrate', text: 'You wave the rod. It does nothing dramatic. Yet.' }); break; }
      newLogs.push({ type: 'narrate', text: 'Nothing useful happens.' });
      break;
    }
    case 'attack': {
      const t = (action.target || '').toLowerCase();
      if (t.includes('dragon') && g.roomId === 'dragon_canyon' && !g.flags.dragonSlain) {
        next.flags.dragonSlain = true;
        newLogs.push({ type: 'success', text: 'With your BARE HANDS?! The dragon, astonished by such cheek, gapes — chokes on its own laughter — and topples. You have slain the dragon. The Persian rug is yours.' });
        break;
      }
      if (t.includes('snake') && g.roomId === 'mtnking' && !g.flags.snakeChased) {
        newLogs.push({ type: 'narrate', text: 'The snake is too fast and toothy to fight directly. Maybe scare it off with something living?' }); break;
      }
      newLogs.push({ type: 'narrate', text: "There's nothing to attack here." });
      break;
    }
    case 'examine': {
      if (!action.target || action.target === 'room') {
        newLogs.push({ type: 'narrate', text: caveDescribe(g.roomId, g) }); break;
      }
      const id = caveFindItem(action.target, [...g.inventory, ...roomItems]);
      if (!id) { newLogs.push({ type: 'narrate', text: "You don't see that to examine." }); break; }
      newLogs.push({ type: 'narrate', text: CAVE_ITEMS[id].desc });
      break;
    }
    case 'magic': {
      if (action.word === 'xyzzy') {
        if (g.roomId === 'building') {
          next.roomId = 'debris';
          newLogs.push({ type: 'success', text: 'A hollow voice says "FOOM!" The world spins...' });
          newLogs.push({ type: 'narrate', text: caveDescribe('debris', next) });
        } else if (g.roomId === 'debris') {
          next.roomId = 'building';
          newLogs.push({ type: 'success', text: 'A hollow voice says "FOOM!" The world spins...' });
          newLogs.push({ type: 'narrate', text: caveDescribe('building', next) });
        } else {
          newLogs.push({ type: 'narrate', text: 'Nothing happens. The magic is fussy about where it works.' });
        }
      } else newLogs.push({ type: 'narrate', text: 'Nothing happens.' });
      break;
    }
    case 'help':
      newLogs.push({ type: 'system', text: 'COMMANDS: directions (n/s/e/w/u/d), look, take X, drop X, examine X, use X, attack X, release X, inventory, hint, xyzzy. Or just type plain English. GOAL: bring all 4 treasures to the well house and drop them there.' });
      break;
    case 'hint':
      break; // handled async in submit
    case 'unknown':
    default:
      newLogs.push({ type: 'narrate', text: action.narrative || "I don't understand that. Try 'help' or 'hint'." });
      break;
  }

  return { ...next, log: [...g.log, ...newLogs.map(l => ({ id: caveLogId(), ...l }))] };
}

function ColossalCave({ onExit, addPoints }) {
  const [game, setGame] = useState(caveInitialState);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const logRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [game.log, thinking]);

  useEffect(() => {
    if (!game.won && !thinking) inputRef.current?.focus();
  }, [game.won, thinking]);

  useEffect(() => {
    if (game.won && !game.awarded) {
      addPoints(50);
      setGame(g => ({ ...g, awarded: true }));
    }
  }, [game.won, game.awarded, addPoints]);

  const submit = async (override) => {
    const text = (override ?? input).trim();
    if (!text || thinking || game.won) return;
    if (override === undefined) setInput('');

    setGame(g => ({ ...g, log: [...g.log, { id: caveLogId(), type: 'input', text }] }));

    let action = caveQuickParse(text);
    if (!action) {
      setThinking(true);
      try {
        action = await caveAiParse(text, game);
      } catch (e) {
        console.error('cave parse error', e);
        setGame(g => ({ ...g, log: [...g.log, { id: caveLogId(), type: 'system', text: '※ The cave is confused. Try simpler words.' }] }));
        setThinking(false);
        return;
      }
      setThinking(false);
    }

    if (action.action === 'hint') {
      setThinking(true);
      try {
        const hint = await caveAiHint(game);
        setGame(g => ({ ...g, log: [...g.log, { id: caveLogId(), type: 'hint', text: '✦ ' + hint }] }));
      } catch {
        setGame(g => ({ ...g, log: [...g.log, { id: caveLogId(), type: 'system', text: '✦ No hint available right now.' }] }));
      }
      setThinking(false);
      return;
    }

    setGame(g => caveApplyAction(g, action));
  };

  const quick = (cmd) => submit(cmd);
  const restart = () => setGame(caveInitialState());

  const treasuresHeld = game.inventory.filter(id => CAVE_ITEMS[id].treasure).length;

  return (
    <div className="space-y-3">
      <BackBtn onExit={onExit} />
      <SectionTitle
        icon={Compass}
        title="COLOSSAL CAVE"
        subtitle={`Turn ${game.turns} · Treasury ${game.treasuresAtBase.length}/${CAVE_TOTAL_TREASURES}${treasuresHeld ? ` · Carrying ${treasuresHeld}` : ''}`}
      />

      {/* Terminal log */}
      <div
        ref={logRef}
        className="rounded-2xl p-4 h-[400px] overflow-y-auto scrollbar-hide border-2 border-green-400/40"
        style={{
          background: 'radial-gradient(ellipse at center, #001a0c 0%, #000 100%)',
          boxShadow: 'inset 0 0 60px rgba(0, 255, 100, 0.08), 0 0 20px rgba(0, 255, 100, 0.15)',
          fontFamily: "'Space Mono', monospace",
          fontSize: '13px',
          lineHeight: '1.65',
        }}
      >
        <div className="space-y-2">
          {game.log.map(entry => (
            <div
              key={entry.id}
              className={cls(
                'whitespace-pre-wrap',
                entry.type === 'input' && 'text-cyan-300 font-bold',
                entry.type === 'narrate' && 'text-green-300',
                entry.type === 'system' && 'text-yellow-200/80',
                entry.type === 'success' && 'text-lime-300 font-bold',
                entry.type === 'hint' && 'text-pink-300 italic',
                entry.type === 'win' && 'text-yellow-300 font-bold',
              )}
              style={entry.type === 'narrate' ? { textShadow: '0 0 6px rgba(0, 255, 100, 0.35)' } : undefined}
            >
              {entry.type === 'input' ? '> ' + entry.text : entry.text}
            </div>
          ))}
          {thinking && (
            <div className="text-purple-300 italic">…the cave thinks…</div>
          )}
        </div>
      </div>

      {/* Quick action grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { cmd: 'north', label: 'N' },
          { cmd: 'up', label: 'UP' },
          { cmd: 'look', label: 'LOOK' },
          { cmd: 'west', label: 'W' },
          { cmd: 'inventory', label: 'INV' },
          { cmd: 'east', label: 'E' },
          { cmd: 'south', label: 'S' },
          { cmd: 'down', label: 'DN' },
          { cmd: 'hint', label: '✦ HINT' },
        ].map(b => (
          <button
            key={b.cmd}
            onClick={() => quick(b.cmd)}
            disabled={thinking || game.won}
            className={cls(
              "py-2 rounded-lg display-font text-sm border-2 transition-all",
              b.cmd === 'hint'
                ? 'bg-gradient-to-br from-pink-500/30 to-fuchsia-500/30 border-pink-400/40 text-pink-200 hover:border-pink-300'
                : 'bg-white/5 border-green-400/30 text-green-200 hover:border-green-300 hover:bg-green-400/10',
              'disabled:opacity-40'
            )}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder={game.won ? 'You won! Tap RETURN HERO below.' : 'What do you do?'}
          disabled={thinking || game.won}
          className="flex-1 px-4 py-3 rounded-xl bg-black/60 border-2 border-green-400/40 focus:border-green-300 outline-none text-green-200 placeholder:text-green-700"
          style={{ fontFamily: "'Space Mono', monospace" }}
        />
        <button
          onClick={() => submit()}
          disabled={!input.trim() || thinking || game.won}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-green-500 to-cyan-500 display-font text-base shadow-lg disabled:opacity-50"
        >
          GO
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={restart}
          className="flex-1 py-2.5 rounded-xl bg-white/5 border-2 border-purple-400/20 text-xs uppercase tracking-widest font-black text-purple-200 hover:border-purple-300/40"
        >
          <RotateCcw className="w-3.5 h-3.5 inline mr-1" /> RESTART
        </button>
        {game.won && (
          <button
            onClick={onExit}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 to-pink-500 display-font text-sm shadow-2xl"
          >
            ◆ RETURN HERO ◆
          </button>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// SCAVENGER HUNT (with AI custom hunt generator)
// ──────────────────────────────────────────────────────────

const SCAV_HUNTS = {
  backyard: {
    id: 'backyard',
    name: 'Backyard',
    emoji: '🏡',
    items: [
      { id: 'rock', emoji: '🪨', name: 'A smooth rock' },
      { id: 'leaf', emoji: '🍃', name: 'A green leaf' },
      { id: 'stick', emoji: '🪵', name: 'A long stick' },
      { id: 'flower', emoji: '🌼', name: 'A flower' },
      { id: 'bug', emoji: '🐛', name: 'A bug or ant trail' },
      { id: 'feather', emoji: '🪶', name: 'A feather' },
      { id: 'cloud', emoji: '☁️', name: 'A funny cloud shape' },
      { id: 'bird', emoji: '🐦', name: 'A bird' },
    ],
  },
  mountain: {
    id: 'mountain',
    name: 'Mountain Trek',
    emoji: '⛰️',
    items: [
      { id: 'pinetree', emoji: '🌲', name: 'A pine or aspen tree' },
      { id: 'wildflower', emoji: '🌸', name: 'A wildflower' },
      { id: 'creek', emoji: '🏞️', name: 'A creek or stream' },
      { id: 'chipmunk', emoji: '🐿️', name: 'A chipmunk or squirrel' },
      { id: 'tracks', emoji: '🦌', name: 'Animal tracks' },
      { id: 'boulder', emoji: '🪨', name: 'A boulder bigger than you' },
      { id: 'pinecone', emoji: '🌰', name: 'A pinecone' },
      { id: 'view', emoji: '🏔️', name: 'A mountain view' },
    ],
  },
  park: {
    id: 'park',
    name: 'City Park',
    emoji: '🌳',
    items: [
      { id: 'swing', emoji: '🛝', name: 'A slide or swing' },
      { id: 'dog', emoji: '🐕', name: 'A dog on a walk' },
      { id: 'bench', emoji: '🪑', name: 'A park bench' },
      { id: 'fountain', emoji: '⛲', name: 'A water fountain' },
      { id: 'flowers', emoji: '🌷', name: 'Pretty planted flowers' },
      { id: 'red', emoji: '🔴', name: 'Something bright red' },
      { id: 'wheels', emoji: '🛴', name: 'Wheels (bike, scooter, stroller)' },
      { id: 'tall', emoji: '🌳', name: 'A tree taller than a house' },
    ],
  },
  beach: {
    id: 'beach',
    name: 'Beach',
    emoji: '🏖️',
    items: [
      { id: 'shell', emoji: '🐚', name: 'A seashell' },
      { id: 'wave', emoji: '🌊', name: 'A really big wave' },
      { id: 'seabird', emoji: '🐦', name: 'A seabird' },
      { id: 'sandcastle', emoji: '🏰', name: 'A sandcastle' },
      { id: 'driftwood', emoji: '🪵', name: 'Driftwood' },
      { id: 'crab', emoji: '🦀', name: 'A crab or sand-skitterer' },
      { id: 'starfish', emoji: '⭐', name: 'A starfish or tide creature' },
      { id: 'smooth', emoji: '🪨', name: 'A wave-smoothed stone' },
    ],
  },
  car: {
    id: 'car',
    name: 'Road Trip',
    emoji: '🚗',
    items: [
      { id: 'cow', emoji: '🐄', name: 'A cow or horse' },
      { id: 'license', emoji: '🪪', name: 'An out-of-state license plate' },
      { id: 'truck', emoji: '🚚', name: 'A big rig truck' },
      { id: 'sign', emoji: '🛑', name: 'A funny road sign' },
      { id: 'mountain', emoji: '⛰️', name: 'Mountains in the distance' },
      { id: 'tunnel', emoji: '🚇', name: 'A tunnel or bridge' },
      { id: 'gas', emoji: '⛽', name: 'A gas station' },
      { id: 'farm', emoji: '🚜', name: 'A farm or barn' },
    ],
  },
};

async function scavGenerateAi(theme) {
  const systemPrompt = `Generate a kid-friendly scavenger hunt with EXACTLY 8 items based on a theme.

Output ONLY valid JSON (no markdown fences, no commentary). Format:
{
  "id": "ai_short_id",
  "name": "Hunt name (3-5 words)",
  "emoji": "🌟",
  "items": [
    {"id": "item1", "emoji": "🍃", "name": "Find description"},
    ... 8 items total
  ]
}

Items should be: findable for kids age 3-9, fun, varied, mix easy + creative. Use ONE emoji per item. Mix concrete things ("a red leaf") with sensory observations ("something that smells nice", "a sound of birds singing"). Keep names under 8 words.`;

  const response = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 800,
      system: systemPrompt,
      messages: [{ role: 'user', content: `Theme: ${theme}` }],
    }),
  });
  const data = await response.json();
  const text = data.content?.find(c => c.type === 'text')?.text || '{}';
  const clean = text.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
}

function ScavengerHunt({ addPoints }) {
  const [activeHunt, setActiveHunt] = useState(null);
  const [foundIds, setFoundIds] = useState([]);
  const [completedLog, setCompletedLog] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [theme, setTheme] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [awarded, setAwarded] = useState(false);

  useEffect(() => {
    Promise.all([
      sget('scavHunt', null),
      sget('scavFound', []),
      sget('scavLog', []),
      sget('scavAwarded', false),
    ]).then(([h, f, l, a]) => {
      if (h) setActiveHunt(h);
      setFoundIds(f);
      setCompletedLog(l);
      setAwarded(a);
      setHydrated(true);
    });
  }, []);

  useEffect(() => { if (hydrated) sset('scavHunt', activeHunt); }, [activeHunt, hydrated]);
  useEffect(() => { if (hydrated) sset('scavFound', foundIds); }, [foundIds, hydrated]);
  useEffect(() => { if (hydrated) sset('scavAwarded', awarded); }, [awarded, hydrated]);

  // Win check
  useEffect(() => {
    if (!activeHunt || awarded) return;
    if (foundIds.length === activeHunt.items.length && activeHunt.items.length > 0) {
      const points = activeHunt.items.length * 5 + 20;
      addPoints(points);
      setAwarded(true);
      const entry = { id: Date.now(), name: activeHunt.name, emoji: activeHunt.emoji, when: new Date().toISOString() };
      const newLog = [entry, ...completedLog].slice(0, 30);
      setCompletedLog(newLog);
      sset('scavLog', newLog);
    }
  }, [foundIds, activeHunt, awarded]);

  const startHunt = (hunt) => {
    setActiveHunt(hunt);
    setFoundIds([]);
    setAwarded(false);
  };

  const startCustom = async () => {
    if (!theme.trim() || generating) return;
    setGenerating(true);
    try {
      const hunt = await scavGenerateAi(theme.trim());
      if (hunt && hunt.items && hunt.items.length > 0) {
        startHunt(hunt);
        setShowCustom(false);
        setTheme('');
      }
    } catch (e) {
      console.error('hunt gen failed', e);
    }
    setGenerating(false);
  };

  const toggleFound = (id) => {
    setFoundIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const exitHunt = () => {
    setActiveHunt(null);
    setFoundIds([]);
    setAwarded(false);
  };

  if (!hydrated) {
    return <div className="text-center text-purple-300 py-12">Loading…</div>;
  }

  // Active hunt view
  if (activeHunt) {
    const allFound = foundIds.length === activeHunt.items.length;
    return (
      <div className="space-y-4">
        <SectionTitle
          icon={Compass}
          title={activeHunt.name?.toUpperCase() || 'HUNT'}
          subtitle={`${foundIds.length}/${activeHunt.items.length} found${allFound ? ' — COMPLETE!' : ''}`}
        />

        {/* Progress bar */}
        <div className="h-3 rounded-full bg-black/30 overflow-hidden border-2 border-emerald-400/30">
          <div
            className="h-full bg-gradient-to-r from-lime-300 to-emerald-400 transition-all duration-500"
            style={{ width: `${(foundIds.length / activeHunt.items.length) * 100}%` }}
          />
        </div>

        {allFound && (
          <div className="rounded-2xl p-4 bg-gradient-to-br from-yellow-400/30 to-pink-500/30 border-2 border-yellow-400/50 text-center wobble">
            <div className="text-4xl mb-1">🎉🏆🎉</div>
            <div className="display-font text-2xl text-yellow-200">HUNT COMPLETE!</div>
            <div className="text-sm font-bold text-yellow-100 mt-1">+{activeHunt.items.length * 5 + 20} points earned!</div>
          </div>
        )}

        {/* Item grid */}
        <div className="grid grid-cols-2 gap-3">
          {activeHunt.items.map(item => {
            const found = foundIds.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggleFound(item.id)}
                className={cls(
                  "rounded-2xl p-4 border-2 text-left transition-all active:scale-95 relative overflow-hidden",
                  found
                    ? 'bg-gradient-to-br from-emerald-500/40 to-teal-600/40 border-emerald-300/60'
                    : 'bg-white/5 border-white/15 hover:border-white/30'
                )}
              >
                <div className={cls("text-4xl mb-1 transition-all", found && 'opacity-50')}>{item.emoji}</div>
                <div className={cls(
                  "text-sm font-black leading-tight",
                  found ? 'text-emerald-100 line-through' : 'text-white/90'
                )}>
                  {item.name}
                </div>
                {found && (
                  <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-emerald-400 flex items-center justify-center shadow-lg">
                    <Check className="w-4 h-4 text-emerald-950" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <button
            onClick={exitHunt}
            className="flex-1 py-3 rounded-xl bg-white/5 border-2 border-purple-400/20 font-black text-purple-200 hover:border-purple-300/40 text-sm uppercase tracking-widest"
          >
            ← Pick another hunt
          </button>
          {!allFound && foundIds.length > 0 && (
            <button
              onClick={() => { setFoundIds([]); setAwarded(false); }}
              className="px-4 py-3 rounded-xl bg-white/5 border-2 border-orange-400/30 font-black text-orange-200 hover:border-orange-300/50 text-sm uppercase tracking-widest"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Hunt picker
  return (
    <div className="space-y-4">
      <SectionTitle icon={Compass} title="OUTSIDE" subtitle="Pick a scavenger hunt." />

      {showCustom ? (
        <div className="rounded-2xl p-4 bg-gradient-to-br from-fuchsia-500/20 to-cyan-400/20 border-2 border-fuchsia-400/40 space-y-3">
          <div className="display-font text-lg text-fuchsia-200">✨ MAKE YOUR OWN HUNT</div>
          <div className="text-xs text-fuchsia-100/80 font-bold">
            Tell us where you'll be hunting and we'll make a custom list.
          </div>
          <textarea
            value={theme}
            onChange={e => setTheme(e.target.value)}
            placeholder="e.g. our backyard in winter, a hike up Mt Olympus, the airport on a rainy day"
            disabled={generating}
            rows={2}
            className="w-full px-3 py-2 rounded-xl bg-black/40 border-2 border-fuchsia-400/40 focus:border-fuchsia-300 outline-none text-white placeholder:text-fuchsia-300/50 font-bold text-sm resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => { setShowCustom(false); setTheme(''); }}
              disabled={generating}
              className="flex-1 py-2.5 rounded-xl bg-white/5 border-2 border-white/10 font-black text-white/70 text-sm uppercase tracking-widest"
            >
              Cancel
            </button>
            <button
              onClick={startCustom}
              disabled={!theme.trim() || generating}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-cyan-500 display-font text-sm shadow-lg disabled:opacity-50"
            >
              {generating ? 'GENERATING…' : '✨ MAKE IT'}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowCustom(true)}
          className="w-full rounded-3xl p-5 bg-gradient-to-br from-fuchsia-500 via-pink-500 to-cyan-400 border-2 border-white/30 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
          style={{ boxShadow: '0 0 24px rgba(217, 70, 239, 0.4)' }}
        >
          <div className="text-5xl">✨</div>
          <div className="flex-1">
            <div className="display-font text-xl">Make Your Own</div>
            <div className="text-sm font-bold text-white/85">Tell us where, get a custom hunt.</div>
          </div>
          <ChevronRight className="w-6 h-6" />
        </button>
      )}

      {Object.values(SCAV_HUNTS).map(hunt => (
        <button
          key={hunt.id}
          onClick={() => startHunt(hunt)}
          className="w-full rounded-2xl p-4 bg-gradient-to-br from-emerald-500/30 to-teal-700/30 border-2 border-emerald-400/30 hover:border-emerald-300/60 transition-all text-left flex items-center gap-3 active:scale-[0.98]"
        >
          <div className="text-4xl">{hunt.emoji}</div>
          <div className="flex-1">
            <div className="display-font text-lg text-emerald-100">{hunt.name}</div>
            <div className="text-xs font-bold text-emerald-200/80">{hunt.items.length} things to find</div>
          </div>
          <ChevronRight className="w-5 h-5 text-emerald-300" />
        </button>
      ))}

      {completedLog.length > 0 && (
        <div className="mt-6">
          <div className="text-xs uppercase tracking-widest text-purple-300 mb-2 font-black">Recent victories</div>
          <div className="rounded-2xl p-3 bg-white/5 border-2 border-white/10 space-y-1.5">
            {completedLog.slice(0, 5).map(e => (
              <div key={e.id} className="flex items-center gap-2 text-sm">
                <span className="text-xl">{e.emoji || '🏆'}</span>
                <span className="font-bold text-white/85 flex-1">{e.name}</span>
                <span className="text-xs text-white/50">{new Date(e.when).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// CHECKERS
// ──────────────────────────────────────────────────────────
// Pieces: 'r' = red man, 'R' = red king, 'b' = black man, 'B' = black king, null = empty
// Red moves up (row decreases), Black moves down (row increases)
// Dark squares (playable): (r + c) % 2 === 1

function checkersInit() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 8; c++)
      if ((r + c) % 2 === 1) board[r][c] = 'b';
  for (let r = 5; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if ((r + c) % 2 === 1) board[r][c] = 'r';
  return board;
}

function checkersPieceMoves(board, r, c) {
  const piece = board[r][c];
  if (!piece) return { jumps: [], simple: [] };
  const isRed = piece === 'r' || piece === 'R';
  const isKing = piece === piece.toUpperCase();
  const dirs = isKing
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : isRed ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  const jumps = [];
  const simple = [];
  for (const [dr, dc] of dirs) {
    const r1 = r + dr, c1 = c + dc;
    const r2 = r + 2 * dr, c2 = c + 2 * dc;
    if (r1 >= 0 && r1 < 8 && c1 >= 0 && c1 < 8) {
      if (board[r1][c1] === null) {
        simple.push({ to: [r1, c1] });
      } else if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && board[r2][c2] === null) {
        const mid = board[r1][c1];
        const midIsRed = mid === 'r' || mid === 'R';
        if (midIsRed !== isRed) jumps.push({ to: [r2, c2], captured: [r1, c1] });
      }
    }
  }
  return { jumps, simple };
}

function checkersAllMoves(board, isRed) {
  const allJumps = [];
  const allSimple = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const pIsRed = p === 'r' || p === 'R';
      if (pIsRed !== isRed) continue;
      const { jumps, simple } = checkersPieceMoves(board, r, c);
      jumps.forEach(j => allJumps.push({ from: [r, c], ...j }));
      simple.forEach(s => allSimple.push({ from: [r, c], ...s }));
    }
  }
  return allJumps.length > 0 ? allJumps : allSimple;
}

function checkersApplyMove(board, move) {
  const nb = board.map(row => [...row]);
  const piece = nb[move.from[0]][move.from[1]];
  nb[move.from[0]][move.from[1]] = null;
  nb[move.to[0]][move.to[1]] = piece;
  if (move.captured) nb[move.captured[0]][move.captured[1]] = null;
  // Promotion
  if (piece === 'r' && move.to[0] === 0) nb[move.to[0]][move.to[1]] = 'R';
  if (piece === 'b' && move.to[0] === 7) nb[move.to[0]][move.to[1]] = 'B';
  return nb;
}

function checkersWinner(board, nextTurnIsRed) {
  let r = 0, b = 0;
  for (const row of board) for (const p of row) {
    if (p === 'r' || p === 'R') r++;
    if (p === 'b' || p === 'B') b++;
  }
  if (r === 0) return 'b';
  if (b === 0) return 'r';
  const moves = checkersAllMoves(board, nextTurnIsRed);
  if (moves.length === 0) return nextTurnIsRed ? 'b' : 'r';
  return null;
}

function checkersAi(board, isRed, difficulty) {
  const moves = checkersAllMoves(board, isRed);
  if (!moves.length) return null;
  if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];

  const scored = moves.map(m => {
    let score = 0;
    if (m.captured) {
      const captured = board[m.captured[0]][m.captured[1]];
      score += captured === 'R' || captured === 'B' ? 150 : 100;
    }
    const piece = board[m.from[0]][m.from[1]];
    const becomesKing = (piece === 'r' && m.to[0] === 0) || (piece === 'b' && m.to[0] === 7);
    if (becomesKing) score += 50;
    if (difficulty === 'hard') {
      const nb = checkersApplyMove(board, m);
      // bonus for chained jump availability
      if (m.captured) {
        const { jumps } = checkersPieceMoves(nb, m.to[0], m.to[1]);
        if (jumps.length > 0) score += 40;
      }
      // penalty if opponent has devastating reply
      const oppMoves = checkersAllMoves(nb, !isRed);
      const oppBestCapture = oppMoves.filter(om => om.captured)
        .reduce((max, om) => {
          const capValue = nb[om.captured[0]][om.captured[1]];
          const v = (capValue === 'R' || capValue === 'B') ? 15 : 10;
          return Math.max(max, v);
        }, 0);
      score -= oppBestCapture;
    }
    score += Math.random() * 5;
    return { move: m, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].move;
}

function Checkers({ onExit, addPoints }) {
  const [phase, setPhase] = useState('setup'); // 'setup' | 'playing' | 'done'
  const [mode, setMode] = useState('ai');
  const [difficulty, setDifficulty] = useState('medium');
  const [board, setBoard] = useState(checkersInit);
  const [turn, setTurn] = useState('r');
  const [selected, setSelected] = useState(null);
  const [legal, setLegal] = useState([]);
  const [chainFrom, setChainFrom] = useState(null); // forced multi-jump
  const [winner, setWinner] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [stats, setStats] = useState({ wins: 0, losses: 0 });

  useEffect(() => {
    sget('checkersStats', { wins: 0, losses: 0 }).then(setStats);
  }, []);

  // AI turn
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'ai' || turn !== 'b' || winner) return;
    setThinking(true);
    let cancelled = false;
    const t = setTimeout(() => {
      if (cancelled) return;
      let cur = board;
      let lastTo = null;
      let safety = 0;
      while (safety++ < 20) {
        let move;
        if (lastTo) {
          const { jumps } = checkersPieceMoves(cur, lastTo[0], lastTo[1]);
          if (jumps.length === 0) break;
          // best continued jump
          move = { from: lastTo, ...jumps.reduce((best, j) => {
            const v = cur[j.captured[0]][j.captured[1]];
            const score = (v === 'R' || v === 'B') ? 2 : 1;
            return (best && best.score >= score) ? best : { ...j, score };
          }, null) };
        } else {
          move = checkersAi(cur, false, difficulty);
          if (!move) break;
        }
        cur = checkersApplyMove(cur, move);
        lastTo = move.to;
        if (!move.captured) break;
        const { jumps } = checkersPieceMoves(cur, lastTo[0], lastTo[1]);
        if (jumps.length === 0) break;
      }
      setBoard(cur);
      setThinking(false);
      const w = checkersWinner(cur, true);
      if (w) endGame(w);
      else setTurn('r');
    }, 700);
    return () => { cancelled = true; clearTimeout(t); };
  }, [turn, phase, mode, winner]);

  const endGame = (w) => {
    setWinner(w);
    setPhase('done');
    if (mode === 'ai') {
      const newStats = { ...stats };
      if (w === 'r') { newStats.wins++; addPoints(30); }
      else newStats.losses++;
      setStats(newStats);
      sset('checkersStats', newStats);
    }
  };

  const startGame = () => {
    setBoard(checkersInit());
    setTurn('r');
    setSelected(null);
    setLegal([]);
    setChainFrom(null);
    setWinner(null);
    setPhase('playing');
  };

  const myTurn = mode === '2p' || turn === 'r';

  const onSquare = (r, c) => {
    if (phase !== 'playing' || winner || thinking || !myTurn) return;
    const piece = board[r][c];
    const myColor = turn;
    const ownPiece = piece && (piece.toLowerCase() === myColor);

    if (chainFrom) {
      const move = legal.find(m => m.to[0] === r && m.to[1] === c);
      if (move) execMove({ from: chainFrom, ...move });
      return;
    }

    if (selected) {
      const move = legal.find(m => m.to[0] === r && m.to[1] === c);
      if (move) {
        execMove({ from: selected, ...move });
        return;
      }
      if (ownPiece) {
        selectPiece(r, c);
        return;
      }
      setSelected(null);
      setLegal([]);
      return;
    }
    if (ownPiece) selectPiece(r, c);
  };

  const selectPiece = (r, c) => {
    const allMoves = checkersAllMoves(board, turn === 'r');
    const hasJumps = allMoves.some(m => m.captured);
    const { jumps, simple } = checkersPieceMoves(board, r, c);
    if (hasJumps && jumps.length === 0) return;
    setSelected([r, c]);
    setLegal(hasJumps ? jumps : simple);
  };

  const execMove = (move) => {
    const nb = checkersApplyMove(board, move);
    if (move.captured) {
      const { jumps } = checkersPieceMoves(nb, move.to[0], move.to[1]);
      if (jumps.length > 0) {
        setBoard(nb);
        setChainFrom(move.to);
        setSelected(move.to);
        setLegal(jumps);
        return;
      }
    }
    setBoard(nb);
    setSelected(null);
    setLegal([]);
    setChainFrom(null);
    const next = turn === 'r' ? 'b' : 'r';
    const w = checkersWinner(nb, next === 'r');
    if (w) endGame(w);
    else setTurn(next);
  };

  if (phase === 'setup') {
    return (
      <div className="space-y-4">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Crown} title="CHECKERS" subtitle="Jump, capture, crown." />

        <div className="rounded-2xl p-4 bg-white/5 border-2 border-white/10 space-y-3">
          <div className="text-xs uppercase tracking-widest text-purple-300 font-black">Mode</div>
          <div className="grid grid-cols-2 gap-2">
            {[{ id: 'ai', label: 'vs Computer', emoji: '🤖' }, { id: '2p', label: 'vs Friend', emoji: '👫' }].map(m => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={cls(
                  "py-3 rounded-xl border-2 text-sm font-black transition-all",
                  mode === m.id
                    ? 'bg-gradient-to-r from-rose-500 to-red-600 border-white/30 text-white'
                    : 'bg-white/5 border-white/10 text-white/70'
                )}
              >
                <div className="text-2xl">{m.emoji}</div>
                <div>{m.label}</div>
              </button>
            ))}
          </div>

          {mode === 'ai' && (
            <>
              <div className="text-xs uppercase tracking-widest text-purple-300 font-black mt-3">Difficulty</div>
              <div className="grid grid-cols-3 gap-2">
                {['easy', 'medium', 'hard'].map(d => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={cls(
                      "py-2.5 rounded-xl border-2 text-sm font-black uppercase tracking-wider transition-all",
                      difficulty === d
                        ? 'bg-gradient-to-r from-rose-500 to-red-600 border-white/30 text-white'
                        : 'bg-white/5 border-white/10 text-white/70'
                    )}
                  >{d}</button>
                ))}
              </div>
            </>
          )}
        </div>

        {mode === 'ai' && (
          <div className="text-center text-sm text-white/70">
            <span className="font-black">{stats.wins}</span> wins · <span className="font-black">{stats.losses}</span> losses
          </div>
        )}

        <button
          onClick={startGame}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 display-font text-xl shadow-2xl active:scale-95"
        >
          START GAME
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <BackBtn onExit={onExit} />
      <SectionTitle
        icon={Crown}
        title="CHECKERS"
        subtitle={
          winner
            ? (mode === 'ai' ? (winner === 'r' ? '🏆 YOU WIN!' : '💀 Computer wins') : (winner === 'r' ? '🔴 RED WINS!' : '⚫ BLACK WINS!'))
            : `${turn === 'r' ? '🔴 Red' : '⚫ Black'}${thinking ? ' is thinking…' : ''}${chainFrom ? ' — keep jumping!' : ''}`
        }
      />

      {/* Board */}
      <div className="aspect-square rounded-xl overflow-hidden border-4 border-amber-900 shadow-2xl bg-amber-900">
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
          {board.map((row, r) => row.map((piece, c) => {
            const dark = (r + c) % 2 === 1;
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const isLegalTarget = legal.some(m => m.to[0] === r && m.to[1] === c);
            return (
              <div
                key={`${r}-${c}`}
                onClick={() => onSquare(r, c)}
                className={cls(
                  "flex items-center justify-center relative cursor-pointer",
                  dark ? 'bg-amber-800' : 'bg-amber-100',
                  isSelected && 'ring-4 ring-yellow-300 ring-inset',
                )}
              >
                {isLegalTarget && (
                  <div className={cls(
                    "absolute rounded-full pointer-events-none",
                    legal.find(m => m.to[0] === r && m.to[1] === c)?.captured
                      ? 'inset-1 ring-4 ring-red-400/70'
                      : 'w-1/3 h-1/3 bg-emerald-400/60'
                  )} />
                )}
                {piece && (
                  <div className={cls(
                    "w-[80%] h-[80%] rounded-full shadow-xl flex items-center justify-center transition-transform",
                    (piece === 'r' || piece === 'R')
                      ? 'bg-gradient-to-br from-red-400 to-red-700 border-[3px] border-red-200'
                      : 'bg-gradient-to-br from-zinc-700 to-zinc-950 border-[3px] border-zinc-400',
                    isSelected && 'scale-110'
                  )}>
                    {(piece === 'R' || piece === 'B') && (
                      <Crown className="w-1/2 h-1/2 text-yellow-300" strokeWidth={2.5} />
                    )}
                  </div>
                )}
              </div>
            );
          }))}
        </div>
      </div>

      {winner && (
        <button
          onClick={() => setPhase('setup')}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 display-font text-lg shadow-lg"
        >
          PLAY AGAIN
        </button>
      )}
      <button
        onClick={() => { if (confirm('Restart?')) startGame(); }}
        className="w-full py-2 rounded-xl bg-white/5 border-2 border-white/10 font-black text-white/70 text-xs uppercase tracking-widest"
      >
        <RotateCcw className="w-3.5 h-3.5 inline mr-1" /> Restart
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// CHESS
// ──────────────────────────────────────────────────────────
// Pieces: uppercase = white (player at bottom), lowercase = black
// K/k = king, Q/q = queen, R/r = rook, B/b = bishop, N/n = knight, P/p = pawn

const CHESS_GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const CHESS_VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };

function chessInit() {
  return [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
  ];
}

const chessIsWhite = (p) => p === p.toUpperCase();
const chessInBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function chessAttackMoves(board, r, c) {
  // Pseudo-moves used for attack detection (no castling, pawns only attack diagonals)
  const piece = board[r][c];
  if (!piece) return [];
  const white = chessIsWhite(piece);
  const type = piece.toUpperCase();
  const moves = [];

  if (type === 'P') {
    const dir = white ? -1 : 1;
    for (const dc of [-1, 1]) {
      if (chessInBounds(r + dir, c + dc)) moves.push([r + dir, c + dc]);
    }
    return moves;
  }
  if (type === 'N') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      if (chessInBounds(r + dr, c + dc)) moves.push([r + dr, c + dc]);
    }
    return moves;
  }
  if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++)
        if ((dr || dc) && chessInBounds(r + dr, c + dc)) moves.push([r + dr, c + dc]);
    return moves;
  }
  // Sliding
  const dirs = type === 'B'
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : type === 'R'
      ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
      : [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of dirs) {
    let nr = r + dr, nc = c + dc;
    while (chessInBounds(nr, nc)) {
      moves.push([nr, nc]);
      if (board[nr][nc] !== null) break;
      nr += dr; nc += dc;
    }
  }
  return moves;
}

function chessSquareAttacked(board, tr, tc, byWhite) {
  // Look outward from the target square in each piece's attack pattern.
  // ~8x faster than iterating all 64 squares and asking "do you attack here?"
  // Pawn attacks: a white pawn attacking (tr,tc) sits at (tr+1, tc±1); black at (tr-1, tc±1).
  const pawnAtkRow = byWhite ? tr + 1 : tr - 1;
  const pawnPiece = byWhite ? 'P' : 'p';
  if (pawnAtkRow >= 0 && pawnAtkRow < 8) {
    if (tc - 1 >= 0 && board[pawnAtkRow][tc - 1] === pawnPiece) return true;
    if (tc + 1 < 8 && board[pawnAtkRow][tc + 1] === pawnPiece) return true;
  }
  // Knights
  const knightPiece = byWhite ? 'N' : 'n';
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    const r = tr + dr, c = tc + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === knightPiece) return true;
  }
  // Kings (adjacent)
  const kingPiece = byWhite ? 'K' : 'k';
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const r = tr + dr, c = tc + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === kingPiece) return true;
  }
  // Sliders: rook/queen along orthogonals, bishop/queen along diagonals
  const rookPiece = byWhite ? 'R' : 'r';
  const bishopPiece = byWhite ? 'B' : 'b';
  const queenPiece = byWhite ? 'Q' : 'q';
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    let r = tr + dr, c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r][c];
      if (p) { if (p === rookPiece || p === queenPiece) return true; break; }
      r += dr; c += dc;
    }
  }
  for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let r = tr + dr, c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r][c];
      if (p) { if (p === bishopPiece || p === queenPiece) return true; break; }
      r += dr; c += dc;
    }
  }
  return false;
}

function chessFindKing(board, white) {
  const k = white ? 'K' : 'k';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c] === k) return [r, c];
  return null;
}

function chessInCheck(board, white) {
  const k = chessFindKing(board, white);
  if (!k) return false;
  return chessSquareAttacked(board, k[0], k[1], !white);
}

function chessPieceMoves(board, r, c, castling) {
  const piece = board[r][c];
  if (!piece) return [];
  const white = chessIsWhite(piece);
  const type = piece.toUpperCase();
  const moves = [];

  if (type === 'P') {
    const dir = white ? -1 : 1;
    const startRow = white ? 6 : 1;
    if (chessInBounds(r + dir, c) && board[r + dir][c] === null) {
      moves.push({ to: [r + dir, c] });
      if (r === startRow && board[r + 2 * dir][c] === null) {
        moves.push({ to: [r + 2 * dir, c] });
      }
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir, nc = c + dc;
      if (chessInBounds(nr, nc) && board[nr][nc] && chessIsWhite(board[nr][nc]) !== white) {
        moves.push({ to: [nr, nc] });
      }
    }
    return moves;
  }

  if (type === 'N') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (!chessInBounds(nr, nc)) continue;
      const t = board[nr][nc];
      if (t === null || chessIsWhite(t) !== white) moves.push({ to: [nr, nc] });
    }
    return moves;
  }

  if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (!chessInBounds(nr, nc)) continue;
      const t = board[nr][nc];
      if (t === null || chessIsWhite(t) !== white) moves.push({ to: [nr, nc] });
    }
    // Castling
    if (castling && !chessSquareAttacked(board, r, c, !white)) {
      const row = white ? 7 : 0;
      const kSide = white ? castling.wK : castling.bK;
      const qSide = white ? castling.wQ : castling.bQ;
      if (kSide && r === row && c === 4 && board[row][5] === null && board[row][6] === null
        && !chessSquareAttacked(board, row, 5, !white)
        && !chessSquareAttacked(board, row, 6, !white)) {
        moves.push({ to: [row, 6], castling: 'K' });
      }
      if (qSide && r === row && c === 4 && board[row][3] === null && board[row][2] === null && board[row][1] === null
        && !chessSquareAttacked(board, row, 3, !white)
        && !chessSquareAttacked(board, row, 2, !white)) {
        moves.push({ to: [row, 2], castling: 'Q' });
      }
    }
    return moves;
  }

  const dirs = type === 'B'
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : type === 'R'
      ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
      : [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of dirs) {
    let nr = r + dr, nc = c + dc;
    while (chessInBounds(nr, nc)) {
      const t = board[nr][nc];
      if (t === null) {
        moves.push({ to: [nr, nc] });
      } else {
        if (chessIsWhite(t) !== white) moves.push({ to: [nr, nc] });
        break;
      }
      nr += dr; nc += dc;
    }
  }
  return moves;
}

function chessApplyMove(board, move, castling) {
  const nb = board.map(row => [...row]);
  const piece = nb[move.from[0]][move.from[1]];
  nb[move.from[0]][move.from[1]] = null;
  nb[move.to[0]][move.to[1]] = piece;

  if (move.castling === 'K') {
    const row = move.to[0];
    nb[row][5] = nb[row][7];
    nb[row][7] = null;
  } else if (move.castling === 'Q') {
    const row = move.to[0];
    nb[row][3] = nb[row][0];
    nb[row][0] = null;
  }

  // Auto-promote pawn to queen
  if (piece === 'P' && move.to[0] === 0) nb[move.to[0]][move.to[1]] = 'Q';
  if (piece === 'p' && move.to[0] === 7) nb[move.to[0]][move.to[1]] = 'q';

  // Update castling rights
  const nc = { ...castling };
  if (piece === 'K') { nc.wK = false; nc.wQ = false; }
  if (piece === 'k') { nc.bK = false; nc.bQ = false; }
  if (piece === 'R' && move.from[0] === 7) {
    if (move.from[1] === 0) nc.wQ = false;
    if (move.from[1] === 7) nc.wK = false;
  }
  if (piece === 'r' && move.from[0] === 0) {
    if (move.from[1] === 0) nc.bQ = false;
    if (move.from[1] === 7) nc.bK = false;
  }
  // Captured rook square also disables castling
  if (move.to[0] === 7 && move.to[1] === 0) nc.wQ = false;
  if (move.to[0] === 7 && move.to[1] === 7) nc.wK = false;
  if (move.to[0] === 0 && move.to[1] === 0) nc.bQ = false;
  if (move.to[0] === 0 && move.to[1] === 7) nc.bK = false;

  return { board: nb, castling: nc };
}

function chessLegalMoves(board, r, c, castling) {
  const piece = board[r][c];
  if (!piece) return [];
  const white = chessIsWhite(piece);
  return chessPieceMoves(board, r, c, castling).filter(m => {
    const { board: nb } = chessApplyMove(board, { from: [r, c], ...m }, castling);
    return !chessInCheck(nb, white);
  });
}

function chessAllMoves(board, white, castling) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || chessIsWhite(p) !== white) continue;
      const ms = chessLegalMoves(board, r, c, castling);
      ms.forEach(m => moves.push({ from: [r, c], ...m }));
    }
  }
  return moves;
}

function chessEval(board) {
  // From white's perspective
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const v = CHESS_VAL[p.toUpperCase()] || 0;
      const sign = chessIsWhite(p) ? 1 : -1;
      score += sign * v * 100;
      // Tiny center bonus
      if (p.toUpperCase() === 'P' || p.toUpperCase() === 'N') {
        const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
        score += sign * (4 - centerDist);
      }
    }
  }
  return score;
}

function chessAiMove(board, white, castling, difficulty) {
  const moves = chessAllMoves(board, white, castling);
  if (!moves.length) return null;
  if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];

  if (difficulty === 'medium') {
    // 1-ply: prefer best capture, then random
    const scored = moves.map(m => {
      let s = 0;
      const cap = board[m.to[0]][m.to[1]];
      if (cap) s += CHESS_VAL[cap.toUpperCase()] * 100;
      if (m.castling) s += 30;
      const piece = board[m.from[0]][m.from[1]];
      if (piece.toUpperCase() === 'P' && (m.to[0] === 0 || m.to[0] === 7)) s += 800;
      s += Math.random() * 5;
      return { move: m, score: s };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].move;
  }

  // Hard: minimax depth 2 with alpha-beta
  const search = (board, depth, white, castling, alpha, beta) => {
    if (depth === 0) return { score: chessEval(board) + (Math.random() - 0.5) };
    const moves = chessAllMoves(board, white, castling);
    if (moves.length === 0) {
      if (chessInCheck(board, white)) return { score: white ? -100000 : 100000 };
      return { score: 0 };
    }
    let best = white ? { score: -Infinity, move: moves[0] } : { score: Infinity, move: moves[0] };
    // Order moves: captures first
    moves.sort((a, b) => {
      const ca = board[a.to[0]][a.to[1]] ? CHESS_VAL[board[a.to[0]][a.to[1]].toUpperCase()] : 0;
      const cb = board[b.to[0]][b.to[1]] ? CHESS_VAL[board[b.to[0]][b.to[1]].toUpperCase()] : 0;
      return cb - ca;
    });
    for (const m of moves) {
      const { board: nb, castling: nc } = chessApplyMove(board, m, castling);
      const r = search(nb, depth - 1, !white, nc, alpha, beta);
      if (white && r.score > best.score) best = { score: r.score, move: m };
      if (!white && r.score < best.score) best = { score: r.score, move: m };
      if (white) alpha = Math.max(alpha, r.score);
      else beta = Math.min(beta, r.score);
      if (beta <= alpha) break;
    }
    return best;
  };
  const result = search(board, 2, white, castling, -Infinity, Infinity);
  return result.move || moves[0];
}

function Chess({ onExit, addPoints }) {
  const [phase, setPhase] = useState('setup');
  const [mode, setMode] = useState('ai');
  const [difficulty, setDifficulty] = useState('medium');
  const [board, setBoard] = useState(chessInit);
  const [castling, setCastling] = useState({ wK: true, wQ: true, bK: true, bQ: true });
  const [turn, setTurn] = useState('w');
  const [selected, setSelected] = useState(null);
  const [legal, setLegal] = useState([]);
  const [result, setResult] = useState(null); // 'wWin' | 'bWin' | 'draw'
  const [thinking, setThinking] = useState(false);
  const [stats, setStats] = useState({ wins: 0, losses: 0, draws: 0 });
  const [lastMove, setLastMove] = useState(null);

  useEffect(() => {
    sget('chessStats', { wins: 0, losses: 0, draws: 0 }).then(setStats);
  }, []);

  // AI turn
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'ai' || turn !== 'b' || result) return;
    setThinking(true);
    let cancelled = false;
    const t = setTimeout(() => {
      if (cancelled) return;
      const move = chessAiMove(board, false, castling, difficulty);
      if (!move) {
        endGame(chessInCheck(board, false) ? 'wWin' : 'draw');
        setThinking(false);
        return;
      }
      const { board: nb, castling: nc } = chessApplyMove(board, move, castling);
      setBoard(nb);
      setCastling(nc);
      setLastMove([move.from, move.to]);
      setThinking(false);
      const wMoves = chessAllMoves(nb, true, nc);
      if (wMoves.length === 0) {
        endGame(chessInCheck(nb, true) ? 'bWin' : 'draw');
      } else {
        setTurn('w');
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [turn, phase, mode, result]);

  const endGame = (r) => {
    setResult(r);
    setPhase('done');
    if (mode === 'ai') {
      const ns = { ...stats };
      if (r === 'wWin') { ns.wins++; addPoints(50); }
      else if (r === 'bWin') ns.losses++;
      else ns.draws++;
      setStats(ns);
      sset('chessStats', ns);
    }
  };

  const startGame = () => {
    setBoard(chessInit());
    setCastling({ wK: true, wQ: true, bK: true, bQ: true });
    setTurn('w');
    setSelected(null);
    setLegal([]);
    setResult(null);
    setLastMove(null);
    setPhase('playing');
  };

  const myTurn = mode === '2p' || turn === 'w';
  const inCheck = phase === 'playing' && chessInCheck(board, turn === 'w');

  const onSquare = (r, c) => {
    if (phase !== 'playing' || result || thinking || !myTurn) return;
    const piece = board[r][c];
    const ownPiece = piece && (turn === 'w' ? chessIsWhite(piece) : !chessIsWhite(piece));

    if (selected) {
      const move = legal.find(m => m.to[0] === r && m.to[1] === c);
      if (move) {
        const { board: nb, castling: nc } = chessApplyMove(board, { from: selected, ...move }, castling);
        setBoard(nb);
        setCastling(nc);
        setLastMove([selected, [r, c]]);
        setSelected(null);
        setLegal([]);
        const next = turn === 'w' ? 'b' : 'w';
        const nextMoves = chessAllMoves(nb, next === 'w', nc);
        if (nextMoves.length === 0) {
          endGame(chessInCheck(nb, next === 'w') ? (next === 'w' ? 'bWin' : 'wWin') : 'draw');
        } else {
          setTurn(next);
        }
        return;
      }
      if (ownPiece) {
        setSelected([r, c]);
        setLegal(chessLegalMoves(board, r, c, castling));
        return;
      }
      setSelected(null);
      setLegal([]);
      return;
    }
    if (ownPiece) {
      setSelected([r, c]);
      setLegal(chessLegalMoves(board, r, c, castling));
    }
  };

  if (phase === 'setup') {
    return (
      <div className="space-y-4">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Crown} title="CHESS" subtitle="Real chess. Auto-queen on promotion." />

        <div className="rounded-2xl p-4 bg-white/5 border-2 border-white/10 space-y-3">
          <div className="text-xs uppercase tracking-widest text-purple-300 font-black">Mode</div>
          <div className="grid grid-cols-2 gap-2">
            {[{ id: 'ai', label: 'vs Computer', emoji: '🤖' }, { id: '2p', label: 'vs Friend', emoji: '👫' }].map(m => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={cls(
                  "py-3 rounded-xl border-2 text-sm font-black transition-all",
                  mode === m.id
                    ? 'bg-gradient-to-r from-amber-600 to-stone-700 border-amber-300/50 text-white'
                    : 'bg-white/5 border-white/10 text-white/70'
                )}
              >
                <div className="text-2xl">{m.emoji}</div>
                <div>{m.label}</div>
              </button>
            ))}
          </div>

          {mode === 'ai' && (
            <>
              <div className="text-xs uppercase tracking-widest text-purple-300 font-black mt-3">Difficulty</div>
              <div className="grid grid-cols-3 gap-2">
                {['easy', 'medium', 'hard'].map(d => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={cls(
                      "py-2.5 rounded-xl border-2 text-sm font-black uppercase tracking-wider transition-all",
                      difficulty === d
                        ? 'bg-gradient-to-r from-amber-600 to-stone-700 border-amber-300/50 text-white'
                        : 'bg-white/5 border-white/10 text-white/70'
                    )}
                  >{d}</button>
                ))}
              </div>
              <div className="text-xs text-white/50 italic mt-1">
                {difficulty === 'easy' && '🐣 Random moves. Friendly.'}
                {difficulty === 'medium' && '🎯 Sees one move ahead. Likes captures.'}
                {difficulty === 'hard' && '🧠 Looks two moves ahead. Slower turns.'}
              </div>
            </>
          )}
        </div>

        {mode === 'ai' && (
          <div className="text-center text-sm text-white/70">
            <span className="font-black">{stats.wins}</span> wins · <span className="font-black">{stats.losses}</span> losses · <span className="font-black">{stats.draws}</span> draws
          </div>
        )}

        <div className="text-xs text-white/50 text-center italic">
          Note: en passant is not supported. Pawns auto-promote to queens.
        </div>

        <button
          onClick={startGame}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-600 via-stone-700 to-stone-900 display-font text-xl shadow-2xl active:scale-95 border-2 border-amber-300/30"
        >
          START GAME
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <BackBtn onExit={onExit} />
      <SectionTitle
        icon={Crown}
        title="CHESS"
        subtitle={
          result === 'wWin' ? (mode === 'ai' ? '🏆 YOU WIN! Checkmate.' : '⚪ WHITE WINS!')
            : result === 'bWin' ? (mode === 'ai' ? '💀 Computer wins.' : '⚫ BLACK WINS!')
              : result === 'draw' ? '🤝 Stalemate'
                : `${turn === 'w' ? '⚪ White' : '⚫ Black'}${thinking ? ' is thinking…' : ''}${inCheck ? ' — CHECK!' : ''}`
        }
      />

      <div className="aspect-square rounded-xl overflow-hidden border-4 border-stone-800 shadow-2xl">
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
          {board.map((row, r) => row.map((piece, c) => {
            const dark = (r + c) % 2 === 1;
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const isLegalTarget = legal.some(m => m.to[0] === r && m.to[1] === c);
            const isLastFrom = lastMove && lastMove[0][0] === r && lastMove[0][1] === c;
            const isLastTo = lastMove && lastMove[1][0] === r && lastMove[1][1] === c;
            const kingInCheck = inCheck && piece && piece.toUpperCase() === 'K' && (chessIsWhite(piece) ? turn === 'w' : turn === 'b');
            return (
              <div
                key={`${r}-${c}`}
                onClick={() => onSquare(r, c)}
                className={cls(
                  "flex items-center justify-center relative cursor-pointer select-none",
                  dark ? 'bg-stone-600' : 'bg-stone-200',
                  (isLastFrom || isLastTo) && (dark ? 'bg-yellow-700' : 'bg-yellow-200'),
                  isSelected && 'ring-4 ring-cyan-300 ring-inset',
                  kingInCheck && 'bg-red-500',
                )}
              >
                {isLegalTarget && (
                  <div className={cls(
                    "absolute pointer-events-none",
                    board[r][c]
                      ? 'inset-0.5 rounded ring-4 ring-red-500/70'
                      : 'w-1/3 h-1/3 rounded-full bg-cyan-400/60'
                  )} />
                )}
                {piece && (
                  <div
                    className={cls(
                      "select-none leading-none flex items-center justify-center w-full h-full",
                      chessIsWhite(piece) ? 'text-stone-50' : 'text-stone-900'
                    )}
                    style={{
                      fontSize: 'clamp(24px, 8vw, 48px)',
                      textShadow: chessIsWhite(piece)
                        ? '0 0 2px #000, 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000'
                        : '0 0 2px rgba(255,255,255,0.4)',
                    }}
                  >
                    {CHESS_GLYPH[piece.toUpperCase()]}
                  </div>
                )}
              </div>
            );
          }))}
        </div>
      </div>

      {result && (
        <button
          onClick={() => setPhase('setup')}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-stone-700 display-font text-lg shadow-lg border-2 border-amber-300/30"
        >
          PLAY AGAIN
        </button>
      )}
      <button
        onClick={() => { if (confirm('Restart?')) startGame(); }}
        className="w-full py-2 rounded-xl bg-white/5 border-2 border-white/10 font-black text-white/70 text-xs uppercase tracking-widest"
      >
        <RotateCcw className="w-3.5 h-3.5 inline mr-1" /> Restart
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// MATH HUB (routes to MathRace and Make24)
// ──────────────────────────────────────────────────────────
function MathHub({ addPoints }) {
  const [game, setGame] = useState(null);

  if (game === 'race') return <MathRace onExit={() => setGame(null)} addPoints={addPoints} />;
  if (game === 'make24') return <Make24 onExit={() => setGame(null)} addPoints={addPoints} />;

  return (
    <div className="space-y-4">
      <SectionTitle icon={Calculator} title="MATH" subtitle="Pick your challenge." />
      <button
        onClick={() => setGame('race')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-cyan-400 to-blue-600 border-2 border-white/20 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
        style={{ boxShadow: '0 0 24px rgba(59, 130, 246, 0.4)' }}
      >
        <div className="text-5xl">⚡</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Math Race</div>
          <div className="text-sm font-bold text-white/85">60 seconds. Answer as many as you can.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
      <button
        onClick={() => setGame('make24')}
        className="w-full rounded-3xl p-5 bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-400 border-2 border-white/20 shadow-xl hover:scale-[1.02] transition-transform text-left flex items-center gap-4"
        style={{ boxShadow: '0 0 24px rgba(245, 158, 11, 0.4)' }}
      >
        <div className="text-5xl">🎯</div>
        <div className="flex-1">
          <div className="display-font text-2xl">Make 24</div>
          <div className="text-sm font-bold text-white/85">Combine 4 numbers to hit exactly 24.</div>
        </div>
        <ChevronRight className="w-6 h-6" />
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// MAKE 24 (classic 4-number arithmetic puzzle)
// ──────────────────────────────────────────────────────────

// Recursive solver: returns a list of steps if solvable, null otherwise.
// Each step: { a, b, op, result }
function make24Solve(nums, target = 24, eps = 1e-6) {
  if (nums.length === 1) {
    return Math.abs(nums[0] - target) < eps ? [] : null;
  }
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < nums.length; j++) {
      if (i === j) continue;
      const a = nums[i], b = nums[j];
      const rest = nums.filter((_, k) => k !== i && k !== j);
      const ops = [['+', a + b], ['−', a - b], ['×', a * b]];
      if (Math.abs(b) > eps) ops.push(['÷', a / b]);
      for (const [op, result] of ops) {
        const sub = make24Solve([result, ...rest], target, eps);
        if (sub !== null) return [{ a, b, op, result }, ...sub];
      }
    }
  }
  return null;
}

// Find a fraction representation if the number is rational with small denominator
function make24Format(n) {
  if (Number.isInteger(n)) return String(n);
  for (let d = 2; d <= 12; d++) {
    const num = n * d;
    if (Math.abs(num - Math.round(num)) < 1e-6) {
      const r = Math.round(num);
      return `${r}/${d}`;
    }
  }
  return n.toFixed(2);
}

function Make24({ onExit, addPoints }) {
  const [phase, setPhase] = useState('setup');
  const [difficulty, setDifficulty] = useState('medium');
  const [original, setOriginal] = useState([]);
  const [solution, setSolution] = useState(null);
  const [tiles, setTiles] = useState([]); // [{ id, value }]
  const [selected, setSelected] = useState(null); // tile id
  const [pendingOp, setPendingOp] = useState(null);
  const [history, setHistory] = useState([]); // [{ tiles, log }]
  const [solved, setSolved] = useState(false);
  const [streak, setStreak] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [stats, setStats] = useState({ solved: 0, bestStreak: 0 });

  useEffect(() => {
    sget('make24Stats', { solved: 0, bestStreak: 0 }).then(setStats);
  }, []);

  const newPuzzle = () => {
    const max = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 9 : 13;
    let nums, sol, attempts = 0;
    do {
      nums = Array.from({ length: 4 }, () => Math.floor(Math.random() * max) + 1);
      sol = make24Solve(nums);
      attempts++;
    } while (!sol && attempts < 200);
    if (!sol) { nums = [3, 8, 8, 3]; sol = make24Solve(nums); }

    setOriginal([...nums]);
    setSolution(sol);
    setTiles(nums.map((v, i) => ({ id: `t_${Date.now()}_${i}_${Math.random()}`, value: v })));
    setSelected(null);
    setPendingOp(null);
    setHistory([]);
    setSolved(false);
    setShowSolution(false);
  };

  const start = () => {
    newPuzzle();
    setStreak(0);
    setPhase('playing');
  };

  const onTileTap = (id) => {
    if (solved || showSolution) return;
    if (selected === id) {
      setSelected(null);
      setPendingOp(null);
      return;
    }
    if (selected !== null && pendingOp !== null) {
      const a = tiles.find(t => t.id === selected);
      const b = tiles.find(t => t.id === id);
      if (!a || !b) return;
      let result;
      switch (pendingOp) {
        case '+': result = a.value + b.value; break;
        case '−': result = a.value - b.value; break;
        case '×': result = a.value * b.value; break;
        case '÷':
          if (b.value === 0) { setSelected(null); setPendingOp(null); return; }
          result = a.value / b.value;
          break;
      }
      const log = `${make24Format(a.value)} ${pendingOp} ${make24Format(b.value)} = ${make24Format(result)}`;
      const newHistory = [...history, { tiles: [...tiles], log }];
      const newTiles = tiles
        .filter(t => t.id !== a.id && t.id !== b.id)
        .concat([{ id: `t_${Date.now()}_${Math.random()}`, value: result }]);
      setTiles(newTiles);
      setHistory(newHistory);
      setSelected(null);
      setPendingOp(null);

      if (newTiles.length === 1 && Math.abs(newTiles[0].value - 24) < 1e-6) {
        setSolved(true);
        const newStreak = streak + 1;
        setStreak(newStreak);
        const points = 5 + Math.min(newStreak * 2, 20);
        addPoints(points);
        const newStats = { solved: stats.solved + 1, bestStreak: Math.max(stats.bestStreak, newStreak) };
        setStats(newStats);
        sset('make24Stats', newStats);
      }
      return;
    }
    setSelected(id);
    setPendingOp(null);
  };

  const onOpTap = (op) => {
    if (selected === null || solved || showSolution) return;
    setPendingOp(op);
  };

  const undo = () => {
    if (!history.length) return;
    const last = history[history.length - 1];
    setTiles(last.tiles);
    setHistory(history.slice(0, -1));
    setSelected(null);
    setPendingOp(null);
    setSolved(false);
  };

  const reset = () => {
    setTiles(original.map((v, i) => ({ id: `t_${Date.now()}_${i}_${Math.random()}`, value: v })));
    setHistory([]);
    setSelected(null);
    setPendingOp(null);
    setSolved(false);
  };

  const giveUp = () => {
    setShowSolution(true);
    setStreak(0);
  };

  // SETUP screen
  if (phase === 'setup') {
    const diffs = [
      { id: 'easy', label: 'Easy', desc: 'Numbers 1–6', color: 'from-lime-400 to-green-500' },
      { id: 'medium', label: 'Medium', desc: 'Numbers 1–9 (classic)', color: 'from-amber-400 to-orange-500' },
      { id: 'hard', label: 'Hard', desc: 'Numbers 1–13 (cards mode)', color: 'from-pink-500 to-rose-600' },
    ];
    return (
      <div className="space-y-4">
        <BackBtn onExit={onExit} />
        <SectionTitle icon={Target} title="MAKE 24" subtitle="Combine 4 numbers to hit exactly 24." />

        <div className="rounded-2xl p-4 bg-white/5 border-2 border-white/10 space-y-2">
          <div className="text-xs uppercase tracking-widest text-purple-300 font-black mb-2">How to play</div>
          <div className="text-sm text-white/85 leading-relaxed">
            Use all 4 numbers exactly once. Tap a number, tap an operator (+ − × ÷), tap another number — they combine. Keep going until one tile remains. Make it 24 to win.
          </div>
        </div>

        <div className="space-y-2">
          {diffs.map(d => (
            <button
              key={d.id}
              onClick={() => setDifficulty(d.id)}
              className={cls(
                "w-full rounded-2xl p-4 border-2 transition-all flex items-center gap-3 text-left",
                difficulty === d.id
                  ? `bg-gradient-to-r ${d.color} border-white/30 shadow-lg`
                  : 'bg-white/5 border-white/10 text-white/70'
              )}
            >
              <div className="display-font text-xl flex-1">{d.label}</div>
              <div className="text-xs font-bold opacity-80">{d.desc}</div>
            </button>
          ))}
        </div>

        <div className="text-center text-sm text-white/70">
          <span className="font-black">{stats.solved}</span> solved · best streak <span className="font-black">{stats.bestStreak}</span>
        </div>

        <button
          onClick={start}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400 display-font text-xl shadow-2xl active:scale-95"
        >
          START
        </button>
      </div>
    );
  }

  // PLAYING screen
  const target = 24;
  const oneLeft = tiles.length === 1;
  const finalValue = oneLeft ? tiles[0].value : null;
  const stuck = oneLeft && !solved;

  return (
    <div className="space-y-3">
      <BackBtn onExit={onExit} />
      <SectionTitle
        icon={Target}
        title="MAKE 24"
        subtitle={solved ? `🎉 Solved! Streak: ${streak}` : showSolution ? 'Solution shown below' : `Make 24 · streak ${streak}`}
      />

      {/* Original numbers reference */}
      <div className="rounded-xl p-3 bg-white/5 border-2 border-white/10 text-center">
        <div className="text-[10px] uppercase tracking-widest text-purple-300 font-black mb-1">Your numbers</div>
        <div className="display-font text-xl text-amber-200 tracking-wider">
          {original.join('  ·  ')}
        </div>
      </div>

      {/* Tiles */}
      <div className={cls(
        "grid gap-3",
        tiles.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
      )}>
        {tiles.map(t => {
          const isSel = selected === t.id;
          const tooBig = String(make24Format(t.value)).length > 4;
          return (
            <button
              key={t.id}
              onClick={() => onTileTap(t.id)}
              disabled={solved || showSolution}
              className={cls(
                "aspect-square rounded-2xl flex items-center justify-center transition-all border-4 active:scale-95",
                isSel
                  ? 'bg-gradient-to-br from-cyan-400 to-blue-500 border-cyan-200 shadow-2xl scale-105'
                  : 'bg-gradient-to-br from-amber-400 to-orange-500 border-amber-200 shadow-lg',
                solved && oneLeft && Math.abs(t.value - 24) < 1e-6 && 'wobble',
              )}
              style={isSel ? { boxShadow: '0 0 30px rgba(34, 211, 238, 0.6)' } : undefined}
            >
              <div className={cls(
                "display-font text-white",
                tooBig ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl'
              )}>
                {make24Format(t.value)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Operator pad */}
      <div className="grid grid-cols-4 gap-2">
        {['+', '−', '×', '÷'].map(op => {
          const isPending = pendingOp === op;
          return (
            <button
              key={op}
              onClick={() => onOpTap(op)}
              disabled={selected === null || solved || showSolution}
              className={cls(
                "py-4 rounded-xl display-font text-3xl border-2 transition-all active:scale-95",
                isPending
                  ? 'bg-gradient-to-br from-pink-500 to-rose-600 border-pink-200 text-white shadow-xl scale-105'
                  : 'bg-white/10 border-white/20 text-white/90 hover:border-white/40',
                'disabled:opacity-30'
              )}
            >
              {op}
            </button>
          );
        })}
      </div>

      {/* Status */}
      <div className="rounded-xl p-3 bg-black/30 border-2 border-white/10 min-h-[3rem] flex items-center justify-center text-center">
        {solved ? (
          <div className="display-font text-2xl text-yellow-300 wobble">🎉 24! +{5 + Math.min(streak * 2, 20)} pts</div>
        ) : stuck ? (
          <div className="text-orange-300 font-bold">
            Got <span className="display-font text-xl">{make24Format(finalValue)}</span>, not 24. Undo or reset.
          </div>
        ) : selected !== null && pendingOp ? (
          <div className="text-cyan-200 font-bold text-sm">Now tap another number…</div>
        ) : selected !== null ? (
          <div className="text-cyan-200 font-bold text-sm">Pick an operator (+ − × ÷)…</div>
        ) : (
          <div className="text-purple-300 font-bold text-sm">Tap a number to start</div>
        )}
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="rounded-xl p-3 bg-white/5 border border-white/10">
          <div className="text-[10px] uppercase tracking-widest text-purple-300 font-black mb-1">Steps</div>
          <div className="space-y-0.5">
            {history.map((h, i) => (
              <div key={i} className="text-sm font-mono text-white/80">{h.log}</div>
            ))}
          </div>
        </div>
      )}

      {/* Solution */}
      {showSolution && solution && (
        <div className="rounded-xl p-3 bg-gradient-to-br from-purple-500/30 to-fuchsia-500/30 border-2 border-purple-400/50">
          <div className="text-xs uppercase tracking-widest text-purple-200 font-black mb-1">One way:</div>
          <div className="space-y-0.5">
            {solution.map((s, i) => (
              <div key={i} className="text-sm font-mono text-purple-100">
                {make24Format(s.a)} {s.op} {make24Format(s.b)} = {make24Format(s.result)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={undo}
          disabled={!history.length || solved || showSolution}
          className="py-2.5 rounded-xl bg-white/5 border-2 border-white/15 font-black text-white/80 text-xs uppercase tracking-widest disabled:opacity-30"
        >
          ↶ Undo
        </button>
        <button
          onClick={reset}
          disabled={!history.length || solved || showSolution}
          className="py-2.5 rounded-xl bg-white/5 border-2 border-orange-400/30 font-black text-orange-200 text-xs uppercase tracking-widest disabled:opacity-30"
        >
          <RotateCcw className="w-3.5 h-3.5 inline" /> Reset
        </button>
        {!solved && !showSolution ? (
          <button
            onClick={giveUp}
            className="py-2.5 rounded-xl bg-white/5 border-2 border-purple-400/30 font-black text-purple-200 text-xs uppercase tracking-widest"
          >
            Give up
          </button>
        ) : (
          <button
            onClick={newPuzzle}
            className="py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 display-font text-sm shadow-lg"
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// ELEMENTS LAB (combine elements to discover new ones)
// ──────────────────────────────────────────────────────────

const ELEM_BASE = ['water', 'fire', 'earth', 'air'];

const ELEM_DATA = {
  // Base
  water:    { name: 'Water',     emoji: '💧',  fact: 'H₂O — two hydrogen atoms, one oxygen.' },
  fire:     { name: 'Fire',      emoji: '🔥',  fact: 'Hot, glowing gas from rapid oxidation.' },
  earth:    { name: 'Earth',     emoji: '🪨',  fact: 'Rock and soil — the ground beneath us.' },
  air:      { name: 'Air',       emoji: '💨',  fact: 'Mostly nitrogen (78%) and oxygen (21%).' },

  // Tier 1
  steam:    { name: 'Steam',     emoji: '♨️',  fact: 'Water as a gas, above 100°C.' },
  mud:      { name: 'Mud',       emoji: '🟫',  fact: 'Wet soil — where many things start.' },
  cloud:    { name: 'Cloud',     emoji: '☁️',  fact: 'Tiny water droplets floating in air.' },
  lava:     { name: 'Lava',      emoji: '🌋',  fact: 'Melted rock at over 1000°C.' },
  dust:     { name: 'Dust',      emoji: '💨',  fact: 'Tiny earth particles carried by air.' },
  energy:   { name: 'Energy',    emoji: '⚡',  fact: 'The capacity to do work or cause change.' },
  sea:      { name: 'Sea',       emoji: '🌊',  fact: 'Salty water covering 71% of Earth.' },
  mountain: { name: 'Mountain',  emoji: '⛰️',  fact: 'Earth pushed up over millions of years.' },
  sun:      { name: 'Sun',       emoji: '☀️',  fact: 'Our star — a 5500°C ball of plasma.' },
  sky:      { name: 'Sky',       emoji: '🌌',  fact: 'The atmosphere stretching above us.' },

  // Weather
  rain:     { name: 'Rain',      emoji: '🌧️',  fact: 'Water droplets falling from clouds.' },
  ice:      { name: 'Ice',       emoji: '🧊',  fact: 'Water frozen below 0°C.' },
  snow:     { name: 'Snow',      emoji: '❄️',  fact: 'Crystallized water — every flake unique.' },
  lightning:{ name: 'Lightning', emoji: '⚡',  fact: 'A 30,000°C electrical spark in the sky.' },
  storm:    { name: 'Storm',     emoji: '⛈️',  fact: 'Clouds full of wind, rain, and lightning.' },
  rainbow:  { name: 'Rainbow',   emoji: '🌈',  fact: 'Sunlight split through raindrops.' },
  wind:     { name: 'Wind',      emoji: '🍃',  fact: 'Air moving from high to low pressure.' },
  fog:      { name: 'Fog',       emoji: '🌫️',  fact: 'A cloud at ground level.' },
  tornado:  { name: 'Tornado',   emoji: '🌪️',  fact: 'A spinning column of air from a storm.' },
  hurricane:{ name: 'Hurricane', emoji: '🌀',  fact: 'A massive storm born over warm seas.' },

  // Geology
  stone:    { name: 'Stone',     emoji: '🗿',  fact: 'Cooled lava becomes igneous rock.' },
  sand:     { name: 'Sand',      emoji: '⏳',  fact: 'Tiny grains of rock weathered by water.' },
  volcano:  { name: 'Volcano',   emoji: '🌋',  fact: 'A mountain that erupts molten rock.' },
  cave:     { name: 'Cave',      emoji: '🕳️',  fact: 'Hollows carved by water through rock.' },
  glacier:  { name: 'Glacier',   emoji: '🏔️',  fact: 'A slow-moving river of ice.' },
  island:   { name: 'Island',    emoji: '🏝️',  fact: 'Land surrounded by water.' },
  salt:     { name: 'Salt',      emoji: '🧂',  fact: 'NaCl — left when seawater evaporates.' },
  glass:    { name: 'Glass',     emoji: '🪟',  fact: 'Sand melted at 1700°C and cooled.' },
  brick:    { name: 'Brick',     emoji: '🧱',  fact: 'Clay hardened by fire — 7000+ years old.' },

  // Chemistry
  metal:    { name: 'Metal',     emoji: '🔩',  fact: 'A shiny solid that conducts heat and electricity.' },
  gold:     { name: 'Gold',      emoji: '🥇',  fact: 'A metal that never tarnishes.' },
  crystal:  { name: 'Crystal',   emoji: '🔮',  fact: 'A solid where atoms line up in patterns.' },
  diamond:  { name: 'Diamond',   emoji: '💎',  fact: 'Carbon under intense heat and pressure.' },

  // Astronomy
  star:     { name: 'Star',      emoji: '⭐',  fact: 'A burning sun, light-years away.' },
  moon:     { name: 'Moon',      emoji: '🌙',  fact: 'Earth\'s rocky companion, 384,000 km away.' },
  planet:   { name: 'Planet',    emoji: '🪐',  fact: 'A world orbiting a star.' },
  galaxy:   { name: 'Galaxy',    emoji: '🌌',  fact: 'Billions of stars held by gravity.' },
  comet:    { name: 'Comet',     emoji: '☄️',  fact: 'An icy body trailing gas near the sun.' },
  space:    { name: 'Space',     emoji: '🌑',  fact: 'The vast emptiness between stars.' },

  // Life
  life:     { name: 'Life',      emoji: '🧬',  fact: 'Self-replicating chemistry — 3.7 billion years old.' },
  bacteria: { name: 'Bacteria',  emoji: '🦠',  fact: 'Single-celled life — Earth\'s first organisms.' },
  plant:    { name: 'Plant',     emoji: '🌱',  fact: 'Living things that turn sunlight into food.' },
  flower:   { name: 'Flower',    emoji: '🌸',  fact: 'A plant\'s organ for making seeds.' },
  tree:     { name: 'Tree',      emoji: '🌳',  fact: 'Plants with woody trunks — some live thousands of years.' },
  forest:   { name: 'Forest',    emoji: '🌲',  fact: 'A community of trees and the life within.' },
  fruit:    { name: 'Fruit',     emoji: '🍎',  fact: 'A plant\'s seed-carrying offering.' },
  grass:    { name: 'Grass',     emoji: '🌿',  fact: 'A flowering plant that took over half the world.' },
  mushroom: { name: 'Mushroom',  emoji: '🍄',  fact: 'Fungi — neither plant nor animal.' },
  algae:    { name: 'Algae',     emoji: '🟢',  fact: 'Aquatic plants that produce most of Earth\'s oxygen.' },

  // Animals
  fish:     { name: 'Fish',      emoji: '🐟',  fact: 'Vertebrates that breathe water through gills.' },
  bird:     { name: 'Bird',      emoji: '🐦',  fact: 'Feathered descendants of dinosaurs.' },
  insect:   { name: 'Insect',    emoji: '🐛',  fact: 'Six-legged invertebrates — most animal species are insects.' },
  bee:      { name: 'Bee',       emoji: '🐝',  fact: 'Pollinators essential to most flowering plants.' },
  animal:   { name: 'Animal',    emoji: '🐾',  fact: 'Multicellular organisms that eat other life.' },
  dinosaur: { name: 'Dinosaur',  emoji: '🦖',  fact: 'Reptiles that ruled Earth for 150 million years.' },
  snake:    { name: 'Snake',     emoji: '🐍',  fact: 'Legless reptile that "smells" with its tongue.' },
  human:    { name: 'Human',     emoji: '🧍',  fact: 'Tool-using primates with very large brains.' },

  // Weather extensions
  thunder:    { name: 'Thunder',     emoji: '🔊',  fact: "Lightning's sound — air heated to 30,000°C creates the boom." },
  atmosphere: { name: 'Atmosphere',  emoji: '🌐',  fact: "Earth's blanket of gases protecting life from space." },
  ozone:      { name: 'Ozone',       emoji: '🛡️',  fact: 'O₃ — protects Earth\'s surface from UV radiation.' },
  aurora:     { name: 'Aurora',      emoji: '🌠',  fact: 'Solar particles painting polar skies green and red.' },
  frost:      { name: 'Frost',       emoji: '🥶',  fact: 'Water vapor freezing directly onto cold surfaces.' },

  // Geology / Hydrology extensions
  magma:      { name: 'Magma',       emoji: '🟠',  fact: 'Underground molten rock — becomes lava when it surfaces.' },
  river:      { name: 'River',       emoji: '🏞️',  fact: 'Flowing water carving its way to the sea.' },
  lake:       { name: 'Lake',        emoji: '🏔️',  fact: 'A body of fresh water surrounded by land.' },
  waterfall:  { name: 'Waterfall',   emoji: '💦',  fact: 'A river plunging over a cliff edge.' },
  swamp:      { name: 'Swamp',       emoji: '🐊',  fact: 'Wetlands where many fossils and oil come from.' },
  jungle:     { name: 'Jungle',      emoji: '🌴',  fact: 'A hot, wet forest dense with life.' },
  valley:     { name: 'Valley',      emoji: '🏞️',  fact: 'Low ground between mountains, often carved by rivers.' },
  coast:      { name: 'Coast',       emoji: '🏖️',  fact: 'Where land and sea meet.' },
  canyon:     { name: 'Canyon',      emoji: '🪨',  fact: 'A deep gorge cut by water over millions of years.' },
  geyser:     { name: 'Geyser',      emoji: '⛲',  fact: 'Underground water heated and erupting upward.' },

  // Plants extensions
  moss:       { name: 'Moss',        emoji: '🌿',  fact: 'Among the first plants to colonize land.' },
  fern:       { name: 'Fern',        emoji: '🌿',  fact: 'Ancient plants — older than dinosaurs.' },
  vine:       { name: 'Vine',        emoji: '🌱',  fact: 'Climbing plants that race for sunlight.' },
  cactus:     { name: 'Cactus',      emoji: '🌵',  fact: 'Plants that store water for desert survival.' },
  herb:       { name: 'Herb',        emoji: '🌿',  fact: 'Plants used for flavor and healing.' },
  seed:       { name: 'Seed',        emoji: '🌰',  fact: 'A tiny package containing instructions for an entire plant.' },
  hay:        { name: 'Hay',         emoji: '🌾',  fact: 'Sun-dried grass — the original animal feed.' },
  leaf:       { name: 'Leaf',        emoji: '🍃',  fact: "A plant's solar panel for photosynthesis." },

  // Astronomy extensions
  nebula:     { name: 'Nebula',      emoji: '🌌',  fact: 'Vast clouds of gas and dust where stars are born.' },
  supernova:  { name: 'Supernova',   emoji: '💥',  fact: "A dying star's brilliant explosion — outshines galaxies." },
  blackhole:  { name: 'Black Hole',  emoji: '⚫',  fact: "Gravity so strong even light can't escape." },
  solarsystem:{ name: 'Solar System', emoji: '☀️',  fact: 'A star with its orbiting worlds.' },
  universe:   { name: 'Universe',    emoji: '🪐',  fact: 'Everything that exists — over 93 billion light-years across.' },
  gravity:    { name: 'Gravity',     emoji: '⬇️',  fact: 'Mass bending the fabric of space.' },
  meteor:     { name: 'Meteor',      emoji: '🌠',  fact: 'A space rock burning up in the atmosphere.' },
  eclipse:    { name: 'Eclipse',     emoji: '🌑',  fact: "When one body's shadow falls on another." },

  // Animals extensions
  dog:        { name: 'Dog',         emoji: '🐕',  fact: "Domesticated wolves — humans' oldest animal companions." },
  cat:        { name: 'Cat',         emoji: '🐈',  fact: 'Domesticated wildcats — they probably domesticated us.' },
  cow:        { name: 'Cow',         emoji: '🐄',  fact: 'Domesticated cattle — they provide milk and meat.' },
  horse:      { name: 'Horse',       emoji: '🐎',  fact: 'Powerful runners — transformed human travel.' },
  pig:        { name: 'Pig',         emoji: '🐖',  fact: 'Smart, social omnivores — domesticated 9000 years ago.' },
  chicken:    { name: 'Chicken',     emoji: '🐔',  fact: 'The most common bird on Earth.' },
  sheep:      { name: 'Sheep',       emoji: '🐑',  fact: 'Domesticated for wool and meat.' },
  whale:      { name: 'Whale',       emoji: '🐋',  fact: 'The largest animals ever — bigger than any dinosaur.' },
  dolphin:    { name: 'Dolphin',     emoji: '🐬',  fact: 'Highly intelligent sea mammals.' },
  frog:       { name: 'Frog',        emoji: '🐸',  fact: 'Amphibians — eggs in water, adults on land.' },

  // Body & Health
  cell:       { name: 'Cell',        emoji: '🔬',  fact: 'The basic unit of all life.' },
  blood:      { name: 'Blood',       emoji: '🩸',  fact: 'Iron-rich liquid that delivers oxygen.' },
  bone:       { name: 'Bone',        emoji: '🦴',  fact: 'Calcium-based scaffolding for animals.' },
  heart:      { name: 'Heart',       emoji: '❤️',  fact: 'A muscle that pumps ~7000 liters of blood daily.' },
  brain:      { name: 'Brain',       emoji: '🧠',  fact: '100 billion neurons running you.' },
  skin:       { name: 'Skin',        emoji: '🧴',  fact: "Your largest organ — about 2 m² unrolled." },
  eye:        { name: 'Eye',         emoji: '👁️',  fact: 'Lens, retina, and brain working together to see.' },
  dna:        { name: 'DNA',         emoji: '🧬',  fact: 'The code of life — about 3 billion letters long.' },
  virus:      { name: 'Virus',       emoji: '🦠',  fact: 'Tiny replicators on the edge of life.' },
  medicine:   { name: 'Medicine',    emoji: '💊',  fact: 'Substances used to prevent or cure illness.' },

  // Civilization basics
  tool:       { name: 'Tool',        emoji: '🔨',  fact: "An object that extends a hand's capability." },
  wheel:      { name: 'Wheel',       emoji: '☸️',  fact: 'Among the most important inventions in history.' },
  house:      { name: 'House',       emoji: '🏠',  fact: "Built shelter — humans' first architecture." },
  village:    { name: 'Village',     emoji: '🏘️',  fact: 'A small community of homes.' },
  city:       { name: 'City',        emoji: '🏙️',  fact: 'Where many thousands live, work, and meet.' },
  farm:       { name: 'Farm',        emoji: '🌾',  fact: 'Where humans grow food deliberately.' },
  food:       { name: 'Food',        emoji: '🍎',  fact: 'Energy and nutrients for living things.' },
  wood:       { name: 'Wood',        emoji: '🪵',  fact: "A tree's structural tissue." },
  paper:      { name: 'Paper',       emoji: '📄',  fact: 'Pressed plant fibers — invented in China ~100 BCE.' },
  ash:        { name: 'Ash',         emoji: '🌫️',  fact: 'What remains after fire fully consumes plants.' },
  charcoal:   { name: 'Charcoal',    emoji: '⬛',  fact: 'Wood burned with little oxygen — fuel and art tool.' },
  road:       { name: 'Road',        emoji: '🛣️',  fact: 'Built paths connecting places.' },

  // Domestication & Food
  wheat:      { name: 'Wheat',       emoji: '🌾',  fact: "The world's most-grown crop." },
  bread:      { name: 'Bread',       emoji: '🍞',  fact: 'Wheat, water, and heat — a 14,000-year-old technology.' },
  milk:       { name: 'Milk',        emoji: '🥛',  fact: 'Mammal nutrition — many cultures drink it as adults.' },
  cheese:     { name: 'Cheese',      emoji: '🧀',  fact: 'Milk preserved by friendly bacteria and time.' },
  egg:        { name: 'Egg',         emoji: '🥚',  fact: 'A self-contained habitat for developing life.' },
  butter:     { name: 'Butter',      emoji: '🧈',  fact: 'Cream churned until fat separates.' },
  sugar:      { name: 'Sugar',       emoji: '🍬',  fact: 'Sweet carbohydrate — most plants make it from sunlight.' },
  honey:      { name: 'Honey',       emoji: '🍯',  fact: 'Concentrated flower nectar made by bees.' },
  leather:    { name: 'Leather',     emoji: '🟫',  fact: 'Treated animal hide.' },
  cloth:      { name: 'Cloth',       emoji: '🧵',  fact: 'Woven plant or animal fibers.' },

  // Energy & Physics
  light:      { name: 'Light',       emoji: '💡',  fact: 'Photons — both wave and particle.' },
  shadow:     { name: 'Shadow',      emoji: '🌑',  fact: 'Where light is blocked.' },
  heat:       { name: 'Heat',        emoji: '🔥',  fact: 'Energy from molecules moving fast.' },
  magnet:     { name: 'Magnet',      emoji: '🧲',  fact: 'Material that creates a magnetic field.' },
  sound:      { name: 'Sound',       emoji: '🔊',  fact: 'Vibrations traveling through matter.' },

  // Tech
  electricity:{ name: 'Electricity', emoji: '⚡',  fact: 'The flow of charged particles.' },
  battery:    { name: 'Battery',     emoji: '🔋',  fact: 'Stored chemical energy converted to electricity.' },
  lightbulb:  { name: 'Light Bulb',  emoji: '💡',  fact: 'Electricity heating a filament until it glows.' },
  radio:      { name: 'Radio',       emoji: '📻',  fact: 'Information carried on electromagnetic waves.' },
  computer:   { name: 'Computer',    emoji: '💻',  fact: 'A machine that processes information.' },
  robot:      { name: 'Robot',       emoji: '🤖',  fact: 'A machine that acts in the physical world.' },
  ai:         { name: 'AI',          emoji: '🧠',  fact: 'Software that learns and reasons.' },
  phone:      { name: 'Phone',       emoji: '📱',  fact: 'A pocket-sized supercomputer.' },
  screen:     { name: 'Screen',      emoji: '🖥️',  fact: 'A grid of tiny lights that can display anything.' },
  internet:   { name: 'Internet',    emoji: '🌐',  fact: 'Billions of devices connected as one.' },

  // Civilization advanced
  boat:       { name: 'Boat',        emoji: '⛵',  fact: 'Floating craft — letting humans cross water.' },
  bridge:     { name: 'Bridge',      emoji: '🌉',  fact: 'Built crossings over water or gaps.' },
  knife:      { name: 'Knife',       emoji: '🔪',  fact: "A sharp blade — humanity's first tool was a stone knife." },
  statue:     { name: 'Statue',      emoji: '🗿',  fact: 'Carved figures — art lasting millennia.' },
  music:      { name: 'Music',       emoji: '🎵',  fact: 'Organized sound across time.' },
  writing:    { name: 'Writing',     emoji: '✍️',  fact: 'Marks that capture language.' },
  book:       { name: 'Book',        emoji: '📚',  fact: 'Bound writing — the original information storage.' },
  art:        { name: 'Art',         emoji: '🎨',  fact: 'Human expression beyond pure function.' },

  // Health
  doctor:     { name: 'Doctor',      emoji: '👨‍⚕️', fact: 'Trained healer.' },
  vaccine:    { name: 'Vaccine',     emoji: '💉',  fact: 'Trained immunity from a harmless bit of disease.' },
  hospital:   { name: 'Hospital',    emoji: '🏥',  fact: 'Where doctors gather to heal.' },
  clock:      { name: 'Clock',       emoji: '🕰️',  fact: 'A device that measures time.' },

  // ===== FUN, FUNNY, AND EASTER-EGG ELEMENTS (40) =====

  // Mythical creatures
  dragon:     { name: 'Dragon',      emoji: '🐲',  fact: 'Mythical fire-breathing reptile — found in stories worldwide.' },
  unicorn:    { name: 'Unicorn',     emoji: '🦄',  fact: 'A mythical horse with a single spiraling horn.' },
  mermaid:    { name: 'Mermaid',     emoji: '🧜‍♀️', fact: 'Half-human, half-fish — sailors swore they were real.' },
  phoenix:    { name: 'Phoenix',     emoji: '🐦‍🔥', fact: 'A mythical bird that bursts into flame and rises again.' },
  ghost:      { name: 'Ghost',       emoji: '👻',  fact: 'A spooky spirit said to haunt the living.' },
  zombie:     { name: 'Zombie',      emoji: '🧟',  fact: 'Reanimated, hungry, and slow.' },
  witch:      { name: 'Witch',       emoji: '🧙‍♀️', fact: 'A spellcaster from countless folktales.' },
  wizard:     { name: 'Wizard',      emoji: '🧙',  fact: 'A wise practitioner of magic.' },
  yeti:       { name: 'Yeti',        emoji: '🦍',  fact: 'A legendary mountain ape — the Abominable Snowman.' },
  werewolf:   { name: 'Werewolf',    emoji: '🐺',  fact: 'A human cursed to transform under the full moon.' },
  pegasus:    { name: 'Pegasus',     emoji: '🐴',  fact: 'A winged horse from Greek myth.' },
  centaur:    { name: 'Centaur',     emoji: '🏹',  fact: 'Half human, half horse, all archer.' },

  // Fantasy items
  magic:      { name: 'Magic',       emoji: '✨',  fact: '"Any sufficiently advanced technology…" — Arthur C. Clarke.' },
  potion:     { name: 'Potion',      emoji: '🧪',  fact: 'A bottled brew with mysterious effects.' },
  treasure:   { name: 'Treasure',    emoji: '💰',  fact: 'Valuables hoarded — sometimes guarded by dragons.' },
  fairy:      { name: 'Fairy',       emoji: '🧚',  fact: 'Tiny magical beings of folklore.' },

  // Pop culture / Space
  alien:      { name: 'Alien',       emoji: '👽',  fact: 'Life from another world. Are we alone?' },
  ufo:        { name: 'UFO',         emoji: '🛸',  fact: 'Unidentified Flying Object.' },
  astronaut:  { name: 'Astronaut',   emoji: '🧑‍🚀', fact: 'A human who has traveled to space.' },
  spaceship:  { name: 'Spaceship',   emoji: '🛰️',  fact: 'A vessel built for space travel.' },
  pirate:     { name: 'Pirate',      emoji: '🏴‍☠️', fact: 'Sea-going outlaws — peak era 1650-1730.' },
  ninja:      { name: 'Ninja',       emoji: '🥷',  fact: 'Master of stealth from feudal Japan.' },

  // Vehicles
  rocket:     { name: 'Rocket',      emoji: '🚀',  fact: 'Vehicle that pushes off its own exhaust to fly.' },
  car:        { name: 'Car',         emoji: '🚗',  fact: 'Wheels + engine = personal transportation.' },
  train:      { name: 'Train',       emoji: '🚂',  fact: 'Linked vehicles running on rails.' },
  airplane:   { name: 'Airplane',    emoji: '✈️',  fact: 'Heavier than air, yet flies — Wright brothers, 1903.' },

  // Foods
  pizza:      { name: 'Pizza',       emoji: '🍕',  fact: 'Naples original. Now a global obsession.' },
  icecream:   { name: 'Ice Cream',   emoji: '🍦',  fact: 'Frozen sweet cream — perfect on a hot day.' },
  chocolate:  { name: 'Chocolate',   emoji: '🍫',  fact: 'Made from the seeds of the cacao tree.' },
  cookie:     { name: 'Cookie',      emoji: '🍪',  fact: 'Sweet baked treat — best slightly underdone.' },
  candy:      { name: 'Candy',       emoji: '🍬',  fact: 'Pure sugar in fun shapes.' },

  // Funny/Gross
  poop:       { name: 'Poop',        emoji: '💩',  fact: 'What animals leave behind. Helps plants grow!' },
  fart:       { name: 'Fart',        emoji: '🌬️',  fact: 'Gas made by the bacteria living in your gut.' },
  slime:      { name: 'Slime',       emoji: '🟢',  fact: 'Goopy, gooey, and very satisfying.' },
  explosion:  { name: 'Explosion',   emoji: '💥',  fact: 'A very fast release of energy. KABOOM.' },
  snowman:    { name: 'Snowman',     emoji: '⛄',  fact: 'Three balls of snow, two stick arms, infinite joy.' },

  // Social/Meta
  baby:       { name: 'Baby',        emoji: '👶',  fact: 'A new human. Tiny but loud.' },
  selfie:     { name: 'Selfie',      emoji: '🤳',  fact: 'A self-portrait. Word of the year, 2013.' },
  meme:       { name: 'Meme',        emoji: '😂',  fact: 'An idea that spreads — today, usually with cat pictures.' },
  mustache:   { name: 'Mustache',    emoji: '🥸',  fact: 'Hair on the upper lip. Very distinguished.' },
};

// Recipe list. Order doesn't matter; both directions are valid.
const ELEM_RECIPES = [
  // Tier 1: pairs of base elements
  ['water', 'fire', 'steam'],
  ['water', 'earth', 'mud'],
  ['water', 'air', 'cloud'],
  ['fire', 'earth', 'lava'],
  ['fire', 'air', 'energy'],
  ['earth', 'air', 'dust'],
  ['water', 'water', 'sea'],
  ['fire', 'fire', 'sun'],
  ['earth', 'earth', 'mountain'],
  ['air', 'air', 'sky'],

  // Weather
  ['cloud', 'water', 'rain'],
  ['cloud', 'cloud', 'storm'],
  ['cloud', 'energy', 'lightning'],
  ['cloud', 'fire', 'lightning'],
  ['rain', 'sun', 'rainbow'],
  ['water', 'sky', 'ice'],
  ['water', 'mountain', 'ice'],
  ['cloud', 'mountain', 'snow'],
  ['cloud', 'ice', 'snow'],
  ['rain', 'ice', 'snow'],
  ['storm', 'storm', 'hurricane'],
  ['storm', 'sea', 'hurricane'],
  ['storm', 'wind', 'tornado'],
  ['wind', 'cloud', 'tornado'],
  ['cloud', 'earth', 'fog'],
  ['cloud', 'mountain', 'fog'],
  ['air', 'energy', 'wind'],

  // Geology
  ['lava', 'water', 'stone'],
  ['lava', 'air', 'stone'],
  ['stone', 'water', 'sand'],
  ['stone', 'wind', 'sand'],
  ['mountain', 'lava', 'volcano'],
  ['mountain', 'fire', 'volcano'],
  ['mountain', 'water', 'cave'],
  ['mountain', 'rain', 'cave'],
  ['mountain', 'ice', 'glacier'],
  ['mountain', 'snow', 'glacier'],
  ['sea', 'earth', 'island'],
  ['sea', 'sun', 'salt'],
  ['sand', 'fire', 'glass'],
  ['sand', 'lava', 'glass'],
  ['mud', 'fire', 'brick'],
  ['mud', 'sun', 'brick'],

  // Chemistry / Materials
  ['stone', 'fire', 'metal'],
  ['stone', 'lava', 'metal'],
  ['metal', 'sun', 'gold'],
  ['metal', 'fire', 'gold'],
  ['stone', 'stone', 'crystal'],
  ['stone', 'energy', 'crystal'],
  ['crystal', 'volcano', 'diamond'],
  ['crystal', 'mountain', 'diamond'],
  ['crystal', 'fire', 'diamond'],

  // Astronomy
  ['sun', 'sun', 'star'],
  ['sky', 'fire', 'star'],
  ['stone', 'sky', 'moon'],
  ['earth', 'sky', 'planet'],
  ['mountain', 'sky', 'planet'],
  ['star', 'star', 'galaxy'],
  ['sky', 'sky', 'space'],
  ['ice', 'star', 'comet'],
  ['ice', 'space', 'comet'],

  // Life — origin
  ['water', 'lightning', 'life'],
  ['sea', 'lightning', 'life'],
  ['sea', 'sun', 'life'],
  ['life', 'water', 'bacteria'],
  ['life', 'earth', 'bacteria'],
  ['life', 'sea', 'algae'],
  ['water', 'plant', 'algae'],

  // Plants
  ['mud', 'sun', 'plant'],
  ['life', 'mud', 'plant'],
  ['plant', 'sun', 'flower'],
  ['plant', 'rainbow', 'flower'],
  ['plant', 'water', 'grass'],
  ['plant', 'plant', 'grass'],
  ['plant', 'earth', 'tree'],
  ['plant', 'mountain', 'tree'],
  ['tree', 'tree', 'forest'],
  ['tree', 'sun', 'fruit'],
  ['tree', 'flower', 'fruit'],
  ['plant', 'cave', 'mushroom'],
  ['plant', 'fog', 'mushroom'],

  // Animals
  ['life', 'sea', 'fish'],
  ['life', 'sky', 'bird'],
  ['life', 'plant', 'insect'],
  ['life', 'flower', 'insect'],
  ['insect', 'flower', 'bee'],
  ['life', 'earth', 'animal'],
  ['life', 'forest', 'animal'],
  ['animal', 'lava', 'dinosaur'],
  ['animal', 'volcano', 'dinosaur'],
  ['animal', 'grass', 'snake'],
  ['animal', 'sand', 'snake'],
  ['animal', 'fire', 'human'],
  ['animal', 'energy', 'human'],

  // === NEW RECIPES (100 new elements) ===

  // Weather extensions
  ['lightning', 'cloud', 'thunder'],
  ['lightning', 'air', 'thunder'],
  ['sky', 'air', 'atmosphere'],
  ['sky', 'planet', 'atmosphere'],
  ['sky', 'sun', 'ozone'],
  ['atmosphere', 'sun', 'ozone'],
  ['sky', 'space', 'aurora'],
  ['lightning', 'space', 'aurora'],
  ['ice', 'grass', 'frost'],
  ['ice', 'plant', 'frost'],

  // Geology / Hydrology
  ['lava', 'earth', 'magma'],
  ['lava', 'mountain', 'magma'],
  ['rain', 'mountain', 'river'],
  ['rain', 'valley', 'river'],
  ['river', 'earth', 'lake'],
  ['water', 'valley', 'lake'],
  ['river', 'mountain', 'waterfall'],
  ['mud', 'plant', 'swamp'],
  ['mud', 'tree', 'swamp'],
  ['forest', 'sun', 'jungle'],
  ['forest', 'rain', 'jungle'],
  ['mountain', 'river', 'valley'],
  ['mountain', 'water', 'valley'],
  ['sea', 'sand', 'coast'],
  ['sea', 'island', 'coast'],
  ['river', 'stone', 'canyon'],
  ['volcano', 'water', 'geyser'],
  ['lava', 'water', 'geyser'],

  // Plants
  ['plant', 'stone', 'moss'],
  ['plant', 'cave', 'moss'],
  ['plant', 'forest', 'fern'],
  ['plant', 'jungle', 'fern'],
  ['plant', 'tree', 'vine'],
  ['plant', 'jungle', 'vine'],
  ['plant', 'sand', 'cactus'],
  ['flower', 'grass', 'herb'],
  ['flower', 'plant', 'herb'],
  ['fruit', 'earth', 'seed'],
  ['fruit', 'plant', 'seed'],
  ['grass', 'sun', 'hay'],
  ['grass', 'fire', 'hay'],
  ['tree', 'plant', 'leaf'],
  ['tree', 'air', 'leaf'],

  // Astronomy
  ['star', 'space', 'nebula'],
  ['star', 'dust', 'nebula'],
  ['dust', 'space', 'nebula'],
  ['star', 'energy', 'supernova'],
  ['star', 'fire', 'supernova'],
  ['supernova', 'space', 'blackhole'],
  ['supernova', 'gravity', 'blackhole'],
  ['galaxy', 'gravity', 'blackhole'],
  ['sun', 'planet', 'solarsystem'],
  ['planet', 'planet', 'solarsystem'],
  ['galaxy', 'galaxy', 'universe'],
  ['space', 'galaxy', 'universe'],
  ['mountain', 'space', 'gravity'],
  ['planet', 'space', 'gravity'],
  ['comet', 'air', 'meteor'],
  ['comet', 'planet', 'meteor'],
  ['sun', 'moon', 'eclipse'],
  ['moon', 'sun', 'eclipse'],

  // Animals
  ['animal', 'human', 'dog'],
  ['animal', 'house', 'cat'],
  ['animal', 'city', 'cat'],
  ['animal', 'farm', 'cow'],
  ['animal', 'milk', 'cow'],
  ['animal', 'hay', 'horse'],
  ['animal', 'road', 'horse'],
  ['animal', 'mud', 'pig'],
  ['animal', 'farm', 'pig'],
  ['bird', 'farm', 'chicken'],
  ['bird', 'egg', 'chicken'],
  ['animal', 'cloud', 'sheep'],
  ['animal', 'snow', 'sheep'],
  ['animal', 'cloth', 'sheep'],
  ['fish', 'animal', 'whale'],
  ['fish', 'mountain', 'whale'],
  ['fish', 'human', 'dolphin'],
  ['fish', 'brain', 'dolphin'],
  ['animal', 'swamp', 'frog'],
  ['animal', 'lake', 'frog'],

  // Body & Health
  ['life', 'water', 'cell'],
  ['bacteria', 'water', 'cell'],
  ['animal', 'life', 'blood'],
  ['heart', 'life', 'blood'],
  ['animal', 'stone', 'bone'],
  ['animal', 'crystal', 'bone'],
  ['animal', 'blood', 'heart'],
  ['life', 'blood', 'heart'],
  ['human', 'lightning', 'brain'],
  ['animal', 'lightning', 'brain'],
  ['human', 'energy', 'brain'],
  ['animal', 'air', 'skin'],
  ['animal', 'sun', 'skin'],
  ['animal', 'light', 'eye'],
  ['life', 'light', 'eye'],
  ['cell', 'cell', 'dna'],
  ['cell', 'life', 'dna'],
  ['bacteria', 'bacteria', 'virus'],
  ['life', 'bacteria', 'virus'],
  ['plant', 'human', 'medicine'],
  ['herb', 'human', 'medicine'],
  ['herb', 'water', 'medicine'],

  // Civilization basics
  ['human', 'stone', 'tool'],
  ['human', 'metal', 'tool'],
  ['tool', 'wood', 'wheel'],
  ['tool', 'stone', 'wheel'],
  ['brick', 'tool', 'house'],
  ['wood', 'tool', 'house'],
  ['stone', 'tool', 'house'],
  ['house', 'house', 'village'],
  ['village', 'village', 'city'],
  ['village', 'human', 'city'],
  ['human', 'grass', 'farm'],
  ['human', 'plant', 'farm'],
  ['fruit', 'fire', 'food'],
  ['animal', 'fruit', 'food'],
  ['tree', 'tool', 'wood'],
  ['tree', 'human', 'wood'],
  ['wood', 'water', 'paper'],
  ['wood', 'tool', 'paper'],
  ['fire', 'plant', 'ash'],
  ['fire', 'tree', 'ash'],
  ['fire', 'forest', 'ash'],
  ['wood', 'fire', 'charcoal'],
  ['fire', 'ash', 'charcoal'],
  ['stone', 'city', 'road'],
  ['stone', 'village', 'road'],

  // Domestication & Food
  ['grass', 'farm', 'wheat'],
  ['grass', 'tool', 'wheat'],
  ['plant', 'farm', 'wheat'],
  ['wheat', 'fire', 'bread'],
  ['wheat', 'water', 'bread'],
  ['cow', 'human', 'milk'],
  ['cow', 'farm', 'milk'],
  ['milk', 'bacteria', 'cheese'],
  ['milk', 'salt', 'cheese'],
  ['chicken', 'farm', 'egg'],
  ['bird', 'grass', 'egg'],
  ['bird', 'house', 'egg'],
  ['milk', 'tool', 'butter'],
  ['milk', 'energy', 'butter'],
  ['fruit', 'sun', 'sugar'],
  ['fruit', 'heat', 'sugar'],
  ['bee', 'flower', 'honey'],
  ['animal', 'tool', 'leather'],
  ['cow', 'tool', 'leather'],
  ['plant', 'tool', 'cloth'],
  ['sheep', 'tool', 'cloth'],

  // Energy & Physics
  ['sun', 'air', 'light'],
  ['fire', 'sky', 'light'],
  ['lightbulb', 'electricity', 'light'],
  ['light', 'earth', 'shadow'],
  ['light', 'animal', 'shadow'],
  ['light', 'human', 'shadow'],
  ['sun', 'sand', 'heat'],
  ['fire', 'energy', 'heat'],
  ['metal', 'electricity', 'magnet'],
  ['metal', 'earth', 'magnet'],
  ['wind', 'tree', 'sound'],
  ['wind', 'cave', 'sound'],
  ['thunder', 'air', 'sound'],

  // Tech
  ['lightning', 'metal', 'electricity'],
  ['energy', 'metal', 'electricity'],
  ['battery', 'metal', 'electricity'],
  ['electricity', 'crystal', 'battery'],
  ['electricity', 'metal', 'battery'],
  ['electricity', 'glass', 'lightbulb'],
  ['electricity', 'fire', 'lightbulb'],
  ['electricity', 'air', 'radio'],
  ['electricity', 'sound', 'radio'],
  ['electricity', 'brain', 'computer'],
  ['electricity', 'crystal', 'computer'],
  ['computer', 'metal', 'robot'],
  ['computer', 'tool', 'robot'],
  ['robot', 'brain', 'ai'],
  ['computer', 'dna', 'ai'],
  ['computer', 'human', 'ai'],
  ['radio', 'computer', 'phone'],
  ['glass', 'computer', 'screen'],
  ['crystal', 'electricity', 'screen'],
  ['computer', 'computer', 'internet'],
  ['computer', 'radio', 'internet'],

  // Civilization advanced
  ['wood', 'sea', 'boat'],
  ['wood', 'water', 'boat'],
  ['stone', 'river', 'bridge'],
  ['wood', 'river', 'bridge'],
  ['tool', 'metal', 'knife'],
  ['stone', 'tool', 'knife'],
  ['stone', 'human', 'statue'],
  ['stone', 'art', 'statue'],
  ['sound', 'human', 'music'],
  ['sound', 'tool', 'music'],
  ['paper', 'human', 'writing'],
  ['paper', 'tool', 'writing'],
  ['paper', 'writing', 'book'],
  ['paper', 'paper', 'book'],
  ['human', 'flower', 'art'],
  ['paper', 'flower', 'art'],
  ['statue', 'human', 'art'],

  // Health
  ['medicine', 'human', 'doctor'],
  ['book', 'medicine', 'doctor'],
  ['virus', 'medicine', 'vaccine'],
  ['virus', 'doctor', 'vaccine'],
  ['doctor', 'house', 'hospital'],
  ['doctor', 'city', 'hospital'],
  ['sun', 'wheel', 'clock'],
  ['wheel', 'tool', 'clock'],

  // ===== FUN/EASTER EGG RECIPES =====

  // Mythical creatures
  ['snake', 'fire', 'dragon'],
  ['dinosaur', 'fire', 'dragon'],
  ['lava', 'snake', 'dragon'],
  ['horse', 'rainbow', 'unicorn'],
  ['horse', 'magic', 'unicorn'],
  ['human', 'fish', 'mermaid'],
  ['human', 'sea', 'mermaid'],
  ['bird', 'fire', 'phoenix'],
  ['bird', 'supernova', 'phoenix'],
  ['bird', 'lava', 'phoenix'],
  ['human', 'space', 'ghost'],
  ['human', 'cave', 'ghost'],
  ['virus', 'human', 'zombie'],
  ['dna', 'virus', 'zombie'],
  ['human', 'magic', 'witch'],
  ['human', 'potion', 'witch'],
  ['human', 'magic', 'wizard'],
  ['human', 'book', 'wizard'],
  ['human', 'ice', 'yeti'],
  ['human', 'glacier', 'yeti'],
  ['human', 'moon', 'werewolf'],
  ['human', 'dog', 'werewolf'],
  ['horse', 'sky', 'pegasus'],
  ['horse', 'bird', 'pegasus'],
  ['horse', 'cloud', 'pegasus'],
  ['horse', 'human', 'centaur'],

  // Fantasy items
  ['rainbow', 'star', 'magic'],
  ['wizard', 'book', 'magic'],
  ['witch', 'book', 'magic'],
  ['water', 'mushroom', 'potion'],
  ['water', 'herb', 'potion'],
  ['gold', 'cave', 'treasure'],
  ['gold', 'pirate', 'treasure'],
  ['diamond', 'cave', 'treasure'],
  ['flower', 'magic', 'fairy'],
  ['flower', 'light', 'fairy'],

  // Pop culture / Space
  ['space', 'life', 'alien'],
  ['space', 'dna', 'alien'],
  ['planet', 'life', 'alien'],
  ['alien', 'boat', 'ufo'],
  ['alien', 'spaceship', 'ufo'],
  ['human', 'space', 'astronaut'],
  ['human', 'rocket', 'astronaut'],
  ['human', 'moon', 'astronaut'],
  ['computer', 'boat', 'spaceship'],
  ['boat', 'space', 'spaceship'],
  ['rocket', 'space', 'spaceship'],
  ['human', 'boat', 'pirate'],
  ['human', 'treasure', 'pirate'],
  ['human', 'shadow', 'ninja'],
  ['human', 'cloth', 'ninja'],

  // Vehicles
  ['fire', 'boat', 'rocket'],
  ['boat', 'energy', 'rocket'],
  ['wheel', 'metal', 'car'],
  ['wheel', 'energy', 'car'],
  ['wheel', 'electricity', 'car'],
  ['metal', 'road', 'train'],
  ['wheel', 'road', 'train'],
  ['boat', 'sky', 'airplane'],
  ['boat', 'air', 'airplane'],
  ['boat', 'bird', 'airplane'],

  // Foods
  ['bread', 'cheese', 'pizza'],
  ['cheese', 'wheat', 'pizza'],
  ['ice', 'milk', 'icecream'],
  ['ice', 'sugar', 'icecream'],
  ['sugar', 'tree', 'chocolate'],
  ['sugar', 'fruit', 'chocolate'],
  ['bread', 'sugar', 'cookie'],
  ['butter', 'sugar', 'cookie'],
  ['sugar', 'fruit', 'candy'],
  ['sugar', 'sugar', 'candy'],

  // Funny/Gross
  ['food', 'animal', 'poop'],
  ['food', 'human', 'poop'],
  ['food', 'dog', 'poop'],
  ['bacteria', 'animal', 'fart'],
  ['bacteria', 'food', 'fart'],
  ['bacteria', 'human', 'fart'],
  ['water', 'algae', 'slime'],
  ['mushroom', 'water', 'slime'],
  ['fire', 'lightning', 'explosion'],
  ['volcano', 'lightning', 'explosion'],
  ['lava', 'lightning', 'explosion'],
  ['snow', 'human', 'snowman'],

  // Social/Meta
  ['human', 'life', 'baby'],
  ['human', 'egg', 'baby'],
  ['phone', 'human', 'selfie'],
  ['phone', 'art', 'selfie'],
  ['cat', 'internet', 'meme'],
  ['dog', 'internet', 'meme'],
  ['computer', 'cat', 'meme'],
  ['human', 'grass', 'mustache'],
  ['human', 'hay', 'mustache'],
];

// Build lookup map at module load. Each pair can map to MULTIPLE results;
// elemCombine prefers an undiscovered one (so the same pair can yield different
// elements on subsequent tries — both snow AND fog from cloud+mountain, etc.)
const ELEM_RECIPE_MAP = (() => {
  const m = {};
  for (const [a, b, r] of ELEM_RECIPES) {
    const k1 = a + '|' + b;
    const k2 = b + '|' + a;
    if (!m[k1]) m[k1] = [];
    if (!m[k1].includes(r)) m[k1].push(r);
    if (k1 !== k2) {
      if (!m[k2]) m[k2] = [];
      if (!m[k2].includes(r)) m[k2].push(r);
    }
  }
  return m;
})();

function elemCombine(a, b, discoveredSet) {
  const results = ELEM_RECIPE_MAP[a + '|' + b];
  if (!results || results.length === 0) return null;
  if (discoveredSet) {
    const fresh = results.find(r => !discoveredSet.has(r));
    if (fresh) return fresh;
  }
  return results[0];
}

// Find a hint: a recipe where both ingredients are discovered but result isn't
function elemHint(discoveredSet) {
  const ids = Array.from(discoveredSet);
  const shuffled = ids.slice().sort(() => Math.random() - 0.5);
  for (const a of shuffled) {
    for (const b of shuffled) {
      const r = elemCombine(a, b, discoveredSet);
      if (r && !discoveredSet.has(r)) return [a, b, r];
    }
  }
  return null;
}

function ElementsLab({ onExit, addPoints }) {
  const [discovered, setDiscovered] = useState(() => new Set(ELEM_BASE));
  const [slotA, setSlotA] = useState(null);
  const [slotB, setSlotB] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [hintHighlight, setHintHighlight] = useState(null); // [a, b]
  const [search, setSearch] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [completionAwarded, setCompletionAwarded] = useState(false);
  const totalElements = Object.keys(ELEM_DATA).length;

  // Load saved progress
  useEffect(() => {
    Promise.all([
      sget('elemDiscovered', null),
      sget('elemCompletionAwarded', false),
    ]).then(([saved, awarded]) => {
      if (saved && Array.isArray(saved)) {
        setDiscovered(new Set([...ELEM_BASE, ...saved.filter(id => ELEM_DATA[id])]));
      }
      setCompletionAwarded(awarded);
      setHydrated(true);
    });
  }, []);

  // Save progress
  useEffect(() => {
    if (hydrated) sset('elemDiscovered', Array.from(discovered));
  }, [discovered, hydrated]);

  // 100% completion bonus
  useEffect(() => {
    if (hydrated && discovered.size === totalElements && !completionAwarded) {
      addPoints(50);
      setCompletionAwarded(true);
      sset('elemCompletionAwarded', true);
    }
  }, [discovered, hydrated, completionAwarded, totalElements]);

  const tryCombine = () => {
    if (!slotA || !slotB) return;
    const result = elemCombine(slotA, slotB, discovered);
    if (!result) {
      setFeedback({ type: 'fail', text: "Those don't combine. Try something else!" });
      setTimeout(() => setFeedback(null), 1800);
      return;
    }
    if (discovered.has(result)) {
      setFeedback({
        type: 'duplicate',
        text: `You already have ${ELEM_DATA[result].name}!`,
        emoji: ELEM_DATA[result].emoji,
      });
      setSlotA(null);
      setSlotB(null);
      setTimeout(() => setFeedback(null), 1800);
      return;
    }
    // New discovery!
    const next = new Set(discovered);
    next.add(result);
    setDiscovered(next);
    addPoints(2);
    setFeedback({
      type: 'success',
      text: `Discovered: ${ELEM_DATA[result].name}`,
      fact: ELEM_DATA[result].fact,
      emoji: ELEM_DATA[result].emoji,
    });
    setSlotA(null);
    setSlotB(null);
  };

  const onElementTap = (id) => {
    setHintHighlight(null);
    // Always add to first empty slot, or replace slot B if both full.
    // Same element can be in both slots (water + water = sea, plant + plant = grass, etc.)
    // To clear a slot, tap the slot itself or use the Clear button.
    if (!slotA) { setSlotA(id); return; }
    if (!slotB) { setSlotB(id); return; }
    setSlotB(id); // replace slot B
  };

  const clearSlots = () => {
    setSlotA(null);
    setSlotB(null);
    setFeedback(null);
  };

  const showHintNow = () => {
    const h = elemHint(discovered);
    if (h) {
      setHintHighlight([h[0], h[1]]);
      setFeedback({ type: 'hint', text: `Try ${ELEM_DATA[h[0]].name} + ${ELEM_DATA[h[1]].name}` });
      setTimeout(() => { setHintHighlight(null); setFeedback(null); }, 5000);
    } else if (discovered.size === totalElements) {
      setFeedback({ type: 'hint', text: '🏆 You\'ve discovered everything!' });
      setTimeout(() => setFeedback(null), 2500);
    } else {
      setFeedback({ type: 'hint', text: 'No more discoveries with what you have. Keep combining new ones!' });
      setTimeout(() => setFeedback(null), 2500);
    }
  };

  const resetProgress = () => {
    if (!confirm('Reset all discoveries? Your starting 4 will stay.')) return;
    setDiscovered(new Set(ELEM_BASE));
    setSlotA(null);
    setSlotB(null);
    setCompletionAwarded(false);
    sset('elemCompletionAwarded', false);
  };

  // Sort: base first, then in discovery order (newest last)
  const visible = Array.from(discovered).filter(id => {
    if (!search.trim()) return true;
    return ELEM_DATA[id].name.toLowerCase().includes(search.toLowerCase());
  }).sort((a, b) => {
    const aBase = ELEM_BASE.includes(a);
    const bBase = ELEM_BASE.includes(b);
    if (aBase && !bBase) return -1;
    if (!aBase && bBase) return 1;
    return ELEM_DATA[a].name.localeCompare(ELEM_DATA[b].name);
  });

  const Slot = ({ id, onClick }) => {
    if (!id) {
      return (
        <div className="w-20 h-20 rounded-2xl bg-white/5 border-2 border-dashed border-white/20 flex items-center justify-center">
          <div className="text-3xl text-white/30">?</div>
        </div>
      );
    }
    const el = ELEM_DATA[id];
    return (
      <button
        onClick={onClick}
        className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-400/40 to-blue-500/40 border-2 border-cyan-300 flex flex-col items-center justify-center active:scale-95 shadow-xl"
      >
        <div className="text-3xl">{el.emoji}</div>
        <div className="text-[9px] font-black text-cyan-100 leading-tight">{el.name}</div>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <BackBtn onExit={onExit} />
      <SectionTitle
        icon={Sparkles}
        title="ELEMENTS LAB"
        subtitle={`${discovered.size}/${totalElements} discovered`}
      />

      {/* Progress bar */}
      <div className="h-2 rounded-full bg-black/30 overflow-hidden border border-purple-400/30">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-yellow-300 transition-all duration-700"
          style={{ width: `${(discovered.size / totalElements) * 100}%` }}
        />
      </div>

      {/* Workspace */}
      <div className="rounded-2xl p-4 bg-gradient-to-br from-indigo-500/30 to-purple-700/30 border-2 border-indigo-400/40 space-y-3">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <Slot id={slotA} onClick={() => setSlotA(null)} />
          <div className="display-font text-3xl text-white/80">+</div>
          <Slot id={slotB} onClick={() => setSlotB(null)} />
          <div className="display-font text-3xl text-white/80">=</div>
          <div className="w-20 h-20 rounded-2xl bg-white/5 border-2 border-white/10 flex items-center justify-center">
            <div className="text-3xl text-white/30">?</div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={clearSlots}
            disabled={!slotA && !slotB}
            className="px-4 py-2.5 rounded-xl bg-white/5 border-2 border-white/15 font-black text-white/70 text-xs uppercase tracking-widest disabled:opacity-30"
          >
            Clear
          </button>
          <button
            onClick={tryCombine}
            disabled={!slotA || !slotB}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-cyan-500 display-font text-base shadow-lg disabled:opacity-50 active:scale-95"
          >
            ✨ Combine
          </button>
        </div>

        {feedback && (
          <div className={cls(
            "rounded-xl p-3 text-center pop-in",
            feedback.type === 'success' && 'bg-gradient-to-r from-yellow-400/30 to-pink-500/30 border-2 border-yellow-400/50',
            feedback.type === 'duplicate' && 'bg-white/10 border-2 border-white/20',
            feedback.type === 'fail' && 'bg-red-500/20 border-2 border-red-400/30',
            feedback.type === 'hint' && 'bg-purple-500/20 border-2 border-purple-400/40',
          )}>
            {feedback.emoji && <div className="text-4xl mb-1 wobble inline-block">{feedback.emoji}</div>}
            <div className={cls(
              "font-black",
              feedback.type === 'success' ? 'display-font text-lg text-yellow-200' : 'text-sm text-white/85'
            )}>
              {feedback.type === 'success' && '✨ '}{feedback.text}
            </div>
            {feedback.fact && (
              <div className="text-xs text-yellow-100/80 mt-1 italic">{feedback.fact}</div>
            )}
          </div>
        )}
      </div>

      {/* Tools */}
      <div className="flex gap-2">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search…"
          className="flex-1 px-3 py-2 rounded-xl bg-white/5 border-2 border-white/10 text-white text-sm font-bold placeholder:text-white/40 outline-none focus:border-purple-300"
        />
        <button
          onClick={showHintNow}
          className="px-4 py-2 rounded-xl bg-gradient-to-br from-pink-500/40 to-fuchsia-500/40 border-2 border-pink-400/50 text-pink-100 text-xs font-black uppercase tracking-widest"
        >
          ✦ Hint
        </button>
        <button
          onClick={resetProgress}
          className="px-3 py-2 rounded-xl bg-white/5 border-2 border-orange-400/30 text-orange-200 text-xs font-black uppercase"
          title="Reset"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Element grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
        {visible.map(id => {
          const el = ELEM_DATA[id];
          const isInSlot = slotA === id || slotB === id;
          const isHint = hintHighlight && hintHighlight.includes(id);
          const isBase = ELEM_BASE.includes(id);
          return (
            <button
              key={id}
              onClick={() => onElementTap(id)}
              className={cls(
                "aspect-square rounded-xl flex flex-col items-center justify-center transition-all p-1 border-2 active:scale-95",
                isInSlot
                  ? 'bg-cyan-500/40 border-cyan-300 shadow-xl scale-105'
                  : isBase
                    ? 'bg-amber-500/20 border-amber-400/40'
                    : 'bg-white/5 border-white/10 hover:border-white/30',
                isHint && 'ring-4 ring-pink-300/70 shake'
              )}
              title={el.fact}
            >
              <div className="text-2xl sm:text-3xl">{el.emoji}</div>
              <div className="text-[9px] sm:text-[10px] font-black text-white/85 leading-tight text-center mt-0.5">
                {el.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer status */}
      {discovered.size === totalElements && (
        <div className="rounded-2xl p-4 bg-gradient-to-br from-yellow-400/30 to-pink-500/30 border-2 border-yellow-400/60 text-center wobble">
          <div className="text-4xl mb-1">🏆🎉🏆</div>
          <div className="display-font text-2xl text-yellow-200">100% COMPLETE!</div>
          <div className="text-sm font-bold text-yellow-100">Master scientist of the elements.</div>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// DAILY (animal, science fact, joke, math puzzle of the day)
// ──────────────────────────────────────────────────────────

function dailyTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dailyPrettyDate() {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

async function dailyApi(systemPrompt, userMsg, maxTokens = 500) {
  const r = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [
        { role: 'user', content: userMsg },
        // PREFILL: forces Claude's response to start with `{`, eliminating any
        // chance of prose preamble breaking JSON parsing.
        { role: 'assistant', content: '{' },
      ],
    }),
  });
  if (!r.ok) {
    const errText = await r.text().catch(() => '');
    console.error(`[Daily API] HTTP ${r.status}:`, errText.slice(0, 300));
    throw new Error(`API HTTP ${r.status}`);
  }
  const data = await r.json();
  if (!data.content) {
    console.error('[Daily API] No content in response:', data);
    throw new Error('Invalid API response');
  }
  const text = data.content.find(c => c.type === 'text')?.text || '';
  if (!text) {
    console.error('[Daily API] Empty text in response');
    throw new Error('Empty response');
  }
  // Re-attach the prefilled '{', then trim to the last closing brace
  let jsonStr = ('{' + text).replace(/```/g, '').trim();
  const lastBrace = jsonStr.lastIndexOf('}');
  if (lastBrace >= 0) jsonStr = jsonStr.slice(0, lastBrace + 1);
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('[Daily API] JSON parse failed. Attempted:', jsonStr.slice(0, 400));
    throw e;
  }
}

async function fetchDailyAnimal() {
  const sys = `Generate a fascinating animal-of-the-day for kids ages 5-9.
Pick weird, surprising, or impressive animals (avoid common dogs, cats, lions). Mix in obscure ones: tardigrade, axolotl, mantis shrimp, pangolin, narwhal, kakapo, naked mole-rat, glass frog, etc.

Output ONLY valid JSON, no markdown:
{
  "emoji": "🐙",
  "name": "Common name (1-3 words)",
  "habitat": "Where they live (short)",
  "fact": "One surprising fact (max 30 words, kid-friendly)",
  "superpower": "Their coolest ability (max 20 words)"
}`;
  return dailyApi(sys, 'Pick a delightful animal for today. Surprise me — choose something most kids haven\'t heard of.');
}

// ────────────────────────────────────────────────
// ANIMAL DETAIL DATA FETCHERS
// ────────────────────────────────────────────────

// Fetches a hero photo from Wikipedia REST API (free, no API key, CORS-enabled).
// Returns [{ url, alt, credit }] or null on failure.
// To swap for richer galleries (Unsplash/Pexels/iNaturalist) later, just replace
// the body — the rest of the UI just consumes the returned array.
async function fetchAnimalImages(animalName) {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(animalName)}`;
    const r = await fetch(url);
    if (!r.ok) {
      console.warn(`[Animal images] Wikipedia returned ${r.status} for "${animalName}"`);
      return null;
    }
    const data = await r.json();
    const src = data.originalimage?.source || data.thumbnail?.source;
    if (!src) {
      console.warn(`[Animal images] No image found for "${animalName}"`);
      return null;
    }
    return [{
      url: src,
      alt: data.title || animalName,
      credit: data.title ? `via Wikipedia · ${data.title}` : 'via Wikipedia',
    }];
  } catch (e) {
    console.warn('[Animal images] Wikipedia fetch failed:', e);
    return null;
  }
}

async function fetchAnimalSummary(animal) {
  const sys = `Generate a longer, kid-friendly profile of an animal for ages 5-9. Be specific, surprising, and conversational — not a textbook.

Output ONLY valid JSON, no markdown:
{
  "summary": "A 3-4 paragraph summary as a single string with \\n\\n between paragraphs. Cover: what they look like, where they live, what they eat, their behavior or family life. Write like you're telling a curious 8-year-old at the dinner table.",
  "didYouKnow": ["3-5 short, surprising fun facts as an array of strings, each under 25 words"]
}

Keep it accurate, exciting, and age-appropriate. Avoid scary/sad details (predation can be mentioned matter-of-factly but skip graphic stuff).`;
  return dailyApi(sys, `Tell me more about the ${animal.name}. Include a longer summary and several fun facts.`, 1000);
}

async function fetchDailyScifact() {
  const sys = `Generate a science fact-of-the-day for kids ages 5-9.
Pick something kid-amazing — the kind of fact that makes them say "WHOA, no way!" Mix categories: space, biology, chemistry, physics, earth, the human body. Avoid scary or sad facts.

Output ONLY valid JSON, no markdown:
{
  "emoji": "🔬",
  "topic": "Short topic (2-5 words)",
  "fact": "1-2 sentence fact (max 50 words). Make it kid-amazing.",
  "category": "Biology/Space/Physics/Earth/Body/etc."
}`;
  return dailyApi(sys, 'Give me today\'s science fact. Make it the kind of thing a kid will tell their friends at school tomorrow.');
}

async function fetchDailyJoke() {
  const sys = `Generate a kid-friendly joke for ages 5-9. Clean, silly, often pun-based — groan-worthy in a good way.

Rules:
- No bathroom humor
- No mean-spirited jokes
- No anything inappropriate
- Knock-knock jokes are fine
- Wordplay/puns are great

Output ONLY valid JSON, no markdown:
{
  "setup": "The question, knock-knock setup, or joke beginning",
  "punchline": "The punchline (1 sentence)"
}`;
  return dailyApi(sys, 'Tell me today\'s joke. Make it a groaner — the kind dads love.', 200);
}

async function fetchDailyPuzzle() {
  const sys = `Generate a math puzzle for kids ages 7-9.
Mix puzzle types: word problems, simple algebra ("If X + 5 = 12, what is X?"), pattern recognition, logic puzzles, counting puzzles. AVOID pure arithmetic drills (no "what is 47 + 28").

The puzzle should be:
- Solvable mentally or with paper (no calculator needed)
- Have ONE clear answer
- Be satisfying when figured out
- Not require advanced math

Output ONLY valid JSON, no markdown:
{
  "question": "The puzzle (max 50 words). Use simple, clear language.",
  "answer": "The answer as a short string (e.g. '12' or '3 cats' or 'red')",
  "explanation": "How to solve it (1-2 sentences)",
  "answerType": "number" or "text"
}`;
  return dailyApi(sys, 'Give me today\'s math puzzle. Make it tricky but doable for a 7-year-old.');
}

// ────────────────────────────────────────────────
// FALLBACK BANKS — if the AI call fails (rate limit, network, parse error),
// pick deterministically from these so kids always see daily content.
// ────────────────────────────────────────────────

const FALLBACK_ANIMALS = [
  { emoji: '🦐', name: 'Mantis Shrimp', habitat: 'Tropical reefs', fact: 'They punch faster than a bullet — fast enough to boil water for a split second.', superpower: 'Eyes that see 16 colors of light (humans only see 3).' },
  { emoji: '🐻', name: 'Tardigrade', habitat: 'Moss, water, even space', fact: 'Tiny "water bears" the size of a grain of sand — and almost impossible to kill.', superpower: 'Survive boiling, freezing, radiation, and the vacuum of space.' },
  { emoji: '🦎', name: 'Axolotl', habitat: 'Lakes in Mexico', fact: 'They keep their cute baby looks their whole life and never grow up like other salamanders.', superpower: 'Regrow legs, tails, and even parts of their hearts and brains.' },
  { emoji: '🦔', name: 'Pangolin', habitat: 'Africa & Asia forests', fact: 'A walking pinecone — covered in scales that are tougher than a rhinoceros\'s skin.', superpower: 'Roll into a ball that even lions can\'t crack open.' },
  { emoji: '🦄', name: 'Narwhal', habitat: 'Arctic waters', fact: 'The "unicorn of the sea" — that long horn is actually a giant tooth that pokes through their lip.', superpower: 'Their tusk has 10 million nerve endings to sense the ocean.' },
  { emoji: '🦜', name: 'Kakapo', habitat: 'New Zealand forests', fact: 'A chubby parrot that forgot how to fly. They climb trees and waddle on the ground.', superpower: 'Can live to be 90 years old — older than most humans.' },
  { emoji: '🐀', name: 'Naked Mole-Rat', habitat: 'Underground in Africa', fact: 'Hairless, wrinkly, and live in colonies like bees — with a queen and workers.', superpower: 'Almost never get cancer and can survive 18 minutes without oxygen.' },
  { emoji: '🐸', name: 'Glass Frog', habitat: 'Central American rainforests', fact: 'Their bellies are see-through — you can watch their tiny heart beating.', superpower: 'Become almost invisible by hiding their blood while they sleep.' },
  { emoji: '🦐', name: 'Pistol Shrimp', habitat: 'Warm ocean reefs', fact: 'They snap a claw so fast it makes a bubble that explodes louder than a gunshot.', superpower: 'Their snap is briefly hotter than the surface of the sun.' },
  { emoji: '🦜', name: 'Lyrebird', habitat: 'Australian forests', fact: 'A bird that can copy almost any sound — chainsaws, car alarms, camera shutters, you name it.', superpower: 'Mimic 20+ other birds in a row with perfect accuracy.' },
];

const FALLBACK_SCIFACTS = [
  { emoji: '🌌', topic: 'A day on Venus', fact: 'A single day on Venus is longer than a whole year on Venus. The planet spins so slowly it laps itself around the sun.', category: 'Space' },
  { emoji: '🐙', topic: 'Octopus hearts', fact: 'Octopuses have THREE hearts and blue blood. Two hearts pump blood to the gills, and one pumps to the rest of the body.', category: 'Biology' },
  { emoji: '🍌', topic: 'Banana botany', fact: 'Bananas are berries, but strawberries aren\'t! Real berries have seeds inside the fruit, not on the outside.', category: 'Biology' },
  { emoji: '🍯', topic: 'Forever honey', fact: 'Honey never spoils. Archaeologists have found 3,000-year-old honey in Egyptian tombs that\'s still good to eat.', category: 'Chemistry' },
  { emoji: '⚡', topic: 'Lightning hot', fact: 'A lightning bolt is about 5 times hotter than the surface of the sun — around 30,000°C (54,000°F).', category: 'Physics' },
  { emoji: '🦈', topic: 'Ancient sharks', fact: 'Sharks have been around for 450 million years — longer than trees, dinosaurs, and even the rings of Saturn.', category: 'Earth' },
  { emoji: '🧲', topic: 'Iron in you', fact: 'Your body has enough iron in it to make a small nail about 3 inches long. It\'s mostly in your blood!', category: 'Body' },
  { emoji: '🌊', topic: 'Pacific giant', fact: 'The Pacific Ocean is so huge you could fit every continent inside it and still have room left over.', category: 'Earth' },
  { emoji: '🌙', topic: 'Moon drift', fact: 'The Moon is slowly moving away from Earth — about 1.5 inches every year, the speed your fingernails grow.', category: 'Space' },
  { emoji: '👁️', topic: 'Eye cameras', fact: 'Your eyes can tell the difference between about 10 million different colors — but you can only name a few hundred of them.', category: 'Body' },
];

const FALLBACK_JOKES = [
  { setup: 'Why don\'t scientists trust atoms?', punchline: 'Because they make up everything!' },
  { setup: 'What do you call a fish wearing a crown?', punchline: 'Your royal haddock!' },
  { setup: 'Why did the math book look sad?', punchline: 'Because it had too many problems.' },
  { setup: 'What do you call a bear with no teeth?', punchline: 'A gummy bear!' },
  { setup: 'Why don\'t eggs tell jokes?', punchline: 'They\'d crack each other up!' },
  { setup: 'What kind of shoes do ninjas wear?', punchline: 'Sneakers!' },
  { setup: 'Why did the cookie go to the doctor?', punchline: 'It was feeling crumby.' },
  { setup: 'What do you call cheese that isn\'t yours?', punchline: 'Nacho cheese!' },
  { setup: 'Why don\'t skeletons fight each other?', punchline: 'They don\'t have the guts.' },
  { setup: 'What do you call a dinosaur that crashes his car?', punchline: 'Tyrannosaurus Wrecks!' },
];

const FALLBACK_PUZZLES = [
  { question: 'A farmer has 17 sheep. All but 9 run away. How many sheep does the farmer have left?', answer: '9', explanation: '"All but 9 ran away" means 9 stayed.', answerType: 'number' },
  { question: 'I have 4 legs in the morning, 2 legs at noon, and 3 legs at night. What am I?', answer: 'a person', explanation: 'A baby crawls on 4, an adult walks on 2, and an elderly person uses a cane (3).', answerType: 'text' },
  { question: 'If you have 3 apples and you take 2 away, how many apples do YOU have?', answer: '2', explanation: 'You took 2, so you have 2!', answerType: 'number' },
  { question: 'What number comes next: 2, 4, 8, 16, ?', answer: '32', explanation: 'Each number doubles the one before it.', answerType: 'number' },
  { question: 'A book costs $7 plus half its price. How much does the book cost?', answer: '14', explanation: 'Half the price is $7, so full price is $14.', answerType: 'number' },
  { question: 'There are 5 birds on a wire. A hunter shoots one. How many are left on the wire?', answer: '0', explanation: 'The loud noise scares the rest away!', answerType: 'number' },
  { question: 'If 2 cats catch 2 mice in 2 minutes, how many cats catch 10 mice in 10 minutes?', answer: '2', explanation: 'Same 2 cats — they can each catch 1 mouse every 2 minutes, so 5 mice each in 10 minutes.', answerType: 'number' },
  { question: 'I am an odd number. Take away one letter and I become even. What number am I?', answer: 'seven', explanation: 'Take away the "s" from "seven" and you get "even".', answerType: 'text' },
  { question: 'A snail climbs up a 10-foot wall. Each day it climbs 3 feet but slides back 2 feet at night. How many days to reach the top?', answer: '8', explanation: 'It gains 1 foot per day for 7 days (7 ft), then climbs 3 more on day 8 to reach the top.', answerType: 'number' },
  { question: 'Mom is 4 times older than her daughter. In 20 years, mom will be twice as old. How old is the daughter now?', answer: '10', explanation: 'Daughter is 10 (mom is 40). In 20 years she\'ll be 30 and mom will be 60 — twice her age.', answerType: 'number' },
];

function pickFallback(arr, today) {
  // Use date string as deterministic index
  const n = parseInt(today.replace(/-/g, ''), 10) || 0;
  return arr[n % arr.length];
}

async function safeFetchDaily(fetcher, fallbackBank, label) {
  try {
    return await fetcher();
  } catch (e) {
    console.warn(`[Daily] ${label} API failed, using fallback:`, e.message || e);
    return pickFallback(fallbackBank, dailyTodayKey());
  }
}

function DailySkeleton({ label, emoji, color }) {
  return (
    <div className={cls("rounded-3xl p-5 border-2 animate-pulse", color)}>
      <div className="text-xs uppercase tracking-widest font-black mb-2 opacity-70">{emoji} {label}</div>
      <div className="text-sm opacity-50">Loading today's pick…</div>
    </div>
  );
}

function DailyError({ label, retry }) {
  return (
    <div className="rounded-3xl p-5 bg-red-500/10 border-2 border-red-400/30">
      <div className="text-sm text-red-200">⚠️ Couldn't load {label}.</div>
      {retry && (
        <button onClick={retry} className="mt-2 px-3 py-1.5 rounded-lg bg-red-500/20 text-red-100 text-xs font-black uppercase">
          Try again
        </button>
      )}
    </div>
  );
}

function DailyAnimalCard({ animal, onOpen }) {
  return (
    <button
      onClick={onOpen}
      className="w-full text-left rounded-3xl p-5 bg-gradient-to-br from-emerald-500/30 to-teal-700/30 border-2 border-emerald-400/40 pop-in hover:border-emerald-300/70 hover:from-emerald-500/40 hover:to-teal-700/40 active:scale-[0.99] transition-all"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-widest text-emerald-200 font-black">🐾 Animal of the day</div>
        <div className="text-[10px] uppercase tracking-widest text-emerald-300/80 font-black flex items-center gap-1">
          Tap for more <span className="text-base">→</span>
        </div>
      </div>
      <div className="flex items-start gap-4">
        <div className="text-6xl flex-shrink-0">{animal.emoji}</div>
        <div className="flex-1 min-w-0">
          <div className="display-font text-2xl text-white mb-1">{animal.name}</div>
          {animal.habitat && <div className="text-xs text-emerald-200/80 italic mb-2">📍 {animal.habitat}</div>}
          <div className="text-sm text-white/95 leading-relaxed mb-2">{animal.fact}</div>
          {animal.superpower && (
            <div className="text-sm text-yellow-200/95 leading-relaxed">
              <span className="font-black">⚡ Superpower:</span> {animal.superpower}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

function AnimalImageGallery({ images, animal }) {
  // Friendly placeholder when no images returned.
  if (!images || images.length === 0) {
    const tiles = ['🌿', '🌎', '✨', '🔍'];
    return (
      <div className="rounded-3xl p-4 bg-emerald-500/10 border-2 border-dashed border-emerald-400/30">
        <div className="grid grid-cols-2 gap-3 mb-3">
          {tiles.map((t, i) => (
            <div
              key={i}
              className="aspect-square rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-700/30 border-2 border-emerald-400/20 flex items-center justify-center relative overflow-hidden"
            >
              <div className="absolute -right-4 -bottom-4 text-7xl opacity-30 select-none">{animal.emoji}</div>
              <div className="text-4xl relative z-10">{t}</div>
            </div>
          ))}
        </div>
        <div className="text-center text-xs text-emerald-200/70 italic">
          📷 No photo found for this one
        </div>
      </div>
    );
  }

  // Single image → hero layout
  if (images.length === 1) {
    const img = images[0];
    return (
      <figure className="rounded-3xl overflow-hidden border-2 border-emerald-400/40 bg-emerald-900/30">
        <img
          src={img.url}
          alt={img.alt || animal.name}
          loading="lazy"
          className="w-full max-h-96 object-cover block"
        />
        {img.credit && (
          <figcaption className="text-xs text-emerald-200/70 italic px-3 py-2 truncate">
            📷 {img.credit}
          </figcaption>
        )}
      </figure>
    );
  }

  // 2-4 images → grid layout
  return (
    <div className="grid grid-cols-2 gap-3">
      {images.slice(0, 4).map((img, i) => (
        <figure key={i} className="rounded-2xl overflow-hidden border-2 border-emerald-400/40 bg-emerald-900/20">
          <img src={img.url} alt={img.alt || animal.name} loading="lazy" className="w-full aspect-square object-cover block" />
          {img.credit && (
            <figcaption className="text-[10px] text-emerald-200/60 px-2 py-1 italic truncate">
              📷 {img.credit}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

function AnimalDetail({ animal, onBack }) {
  const today = dailyTodayKey();
  const CACHE_VERSION = 2; // bump when shape/sources change, invalidates old caches
  const [details, setDetails] = useState(null);
  const [images, setImages] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const cached = await sget('dailyAnimalDetails', null);
        if (cached && cached.date === today && cached.name === animal.name && cached.version === CACHE_VERSION) {
          if (!cancelled) {
            setDetails(cached.details);
            setImages(cached.images);
            setLoading(false);
          }
          return;
        }
        const [summary, imgs] = await Promise.all([
          fetchAnimalSummary(animal),
          fetchAnimalImages(animal.name),
        ]);
        if (cancelled) return;
        setDetails(summary);
        setImages(imgs);
        setLoading(false);
        sset('dailyAnimalDetails', { date: today, name: animal.name, version: CACHE_VERSION, details: summary, images: imgs });
      } catch (e) {
        console.error('animal detail load failed', e);
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    };
    load();
    return () => { cancelled = true; };
  }, [animal.name]);

  return (
    <div className="space-y-4 pop-in">
      <BackBtn onExit={onBack} />

      {/* Hero */}
      <div className="rounded-3xl p-6 bg-gradient-to-br from-emerald-500/30 to-teal-700/40 border-2 border-emerald-400/40 text-center">
        <div className="text-7xl mb-2">{animal.emoji}</div>
        <div className="display-font text-3xl text-white mb-1">{animal.name}</div>
        {animal.habitat && (
          <div className="text-sm text-emerald-200/90 italic">📍 {animal.habitat}</div>
        )}
      </div>

      {/* Image gallery (placeholder until API hooked up) */}
      <AnimalImageGallery images={images} animal={animal} />

      {/* Quick fact + superpower from the daily card */}
      <div className="rounded-3xl p-4 bg-gradient-to-br from-yellow-400/20 to-amber-500/20 border-2 border-yellow-400/40 space-y-2">
        <div className="text-sm text-white/95 leading-relaxed">
          <span className="font-black text-yellow-200">💡 Quick fact:</span> {animal.fact}
        </div>
        {animal.superpower && (
          <div className="text-sm text-white/95 leading-relaxed">
            <span className="font-black text-yellow-200">⚡ Superpower:</span> {animal.superpower}
          </div>
        )}
      </div>

      {/* Longer Claude-generated summary */}
      {loading ? (
        <div className="rounded-3xl p-5 bg-emerald-500/10 border-2 border-emerald-400/20 animate-pulse">
          <div className="text-xs uppercase tracking-widest text-emerald-200 font-black mb-3">📖 Full story</div>
          <div className="space-y-2">
            <div className="h-3 bg-emerald-400/20 rounded w-full" />
            <div className="h-3 bg-emerald-400/20 rounded w-5/6" />
            <div className="h-3 bg-emerald-400/20 rounded w-4/6" />
            <div className="h-3 bg-emerald-400/20 rounded w-full mt-3" />
            <div className="h-3 bg-emerald-400/20 rounded w-3/4" />
          </div>
        </div>
      ) : error ? (
        <div className="rounded-3xl p-5 bg-red-500/10 border-2 border-red-400/30">
          <div className="text-sm text-red-200">⚠️ Couldn't load the longer story. The quick fact above still works!</div>
        </div>
      ) : details && (
        <>
          <div className="rounded-3xl p-5 bg-gradient-to-br from-emerald-500/20 to-teal-700/20 border-2 border-emerald-400/30">
            <div className="text-xs uppercase tracking-widest text-emerald-200 font-black mb-3">📖 Full story</div>
            <div className="text-sm text-white/95 leading-relaxed space-y-3">
              {(details.summary || '').split(/\n\n+/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>

          {Array.isArray(details.didYouKnow) && details.didYouKnow.length > 0 && (
            <div className="rounded-3xl p-5 bg-gradient-to-br from-fuchsia-500/20 to-pink-700/20 border-2 border-fuchsia-400/40">
              <div className="text-xs uppercase tracking-widest text-fuchsia-200 font-black mb-3">✨ Did you know?</div>
              <div className="space-y-2">
                {details.didYouKnow.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-white/95 leading-relaxed">
                    <span className="text-fuchsia-300 flex-shrink-0">▸</span>
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function DailyScienceCard({ fact }) {
  return (
    <div className="rounded-3xl p-5 bg-gradient-to-br from-cyan-500/30 to-blue-700/30 border-2 border-cyan-400/40 pop-in">
      <div className="text-xs uppercase tracking-widest text-cyan-200 font-black mb-2">🔬 Science fact</div>
      <div className="display-font text-lg text-white mb-2">
        <span className="text-2xl mr-2">{fact.emoji}</span>{fact.topic}
      </div>
      <div className="text-sm text-white/95 leading-relaxed">{fact.fact}</div>
      {fact.category && <div className="text-[10px] text-cyan-200/60 italic mt-2 uppercase tracking-widest">{fact.category}</div>}
    </div>
  );
}

function DailyJokeCard({ joke }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="rounded-3xl p-5 bg-gradient-to-br from-amber-500/30 to-orange-600/30 border-2 border-amber-400/40 pop-in">
      <div className="text-xs uppercase tracking-widest text-amber-200 font-black mb-2">😂 Joke of the day</div>
      <div className="text-base text-white leading-relaxed mb-3">{joke.setup}</div>
      {revealed ? (
        <div className="rounded-xl p-3 bg-yellow-400/20 border-2 border-yellow-300/40 text-center">
          <div className="display-font text-lg text-yellow-100 wobble inline-block">{joke.punchline}</div>
        </div>
      ) : (
        <button
          onClick={() => setRevealed(true)}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 display-font text-base shadow-lg active:scale-95"
        >
          🎭 Tap for punchline
        </button>
      )}
    </div>
  );
}

function DailyPuzzleCard({ puzzle, status, onSolve }) {
  const [attempt, setAttempt] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const check = () => {
    if (!attempt.trim() || status.solved) return;
    const norm = (s) => String(s).toLowerCase().replace(/[\s,]/g, '').trim();
    if (norm(attempt) === norm(puzzle.answer)) {
      setFeedback('correct');
      onSolve();
    } else {
      setFeedback('wrong');
      setTimeout(() => setFeedback(null), 1800);
    }
  };

  return (
    <div className="rounded-3xl p-5 bg-gradient-to-br from-pink-500/30 to-fuchsia-700/30 border-2 border-pink-400/40 space-y-3 pop-in">
      <div className="text-xs uppercase tracking-widest text-pink-200 font-black">🧩 Math puzzle</div>
      <div className="text-base text-white leading-relaxed">{puzzle.question}</div>

      {status.solved ? (
        <div className="rounded-xl p-3 bg-gradient-to-r from-yellow-400/30 to-pink-500/30 border-2 border-yellow-400/50 text-center">
          <div className="text-3xl mb-1">🎉</div>
          <div className="display-font text-lg text-yellow-200">SOLVED! +10 pts</div>
          <div className="text-sm text-yellow-100/95 mt-2">Answer: <span className="font-black">{puzzle.answer}</span></div>
          {puzzle.explanation && <div className="text-xs text-yellow-100/75 mt-1 italic">{puzzle.explanation}</div>}
        </div>
      ) : showAnswer ? (
        <div className="rounded-xl p-3 bg-white/10 border-2 border-white/20">
          <div className="text-sm text-white/95 mb-1"><span className="font-black">Answer:</span> {puzzle.answer}</div>
          {puzzle.explanation && <div className="text-xs text-white/70 italic mt-1">{puzzle.explanation}</div>}
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              value={attempt}
              onChange={e => setAttempt(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && check()}
              placeholder="Your answer…"
              inputMode={puzzle.answerType === 'number' ? 'numeric' : 'text'}
              className="flex-1 px-3 py-2.5 rounded-xl bg-black/40 border-2 border-pink-400/40 focus:border-pink-300 outline-none text-white placeholder:text-pink-300/50 font-bold"
            />
            <button
              onClick={check}
              disabled={!attempt.trim()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-500 display-font text-base shadow-lg disabled:opacity-50 active:scale-95"
            >
              Check
            </button>
          </div>
          {feedback === 'wrong' && (
            <div className="text-red-300 text-sm font-bold text-center shake">Not quite — try again!</div>
          )}
          <button
            onClick={() => setShowAnswer(true)}
            className="w-full py-2 rounded-xl bg-white/5 border-2 border-white/10 text-white/60 text-xs uppercase tracking-widest font-black"
          >
            Show me the answer
          </button>
        </>
      )}
    </div>
  );
}

function Daily({ addPoints }) {
  const today = dailyTodayKey();
  const [animal, setAnimal] = useState(null);
  const [scifact, setScifact] = useState(null);
  const [joke, setJoke] = useState(null);
  const [puzzle, setPuzzle] = useState(null);
  const [errors, setErrors] = useState({});
  const [puzzleStatus, setPuzzleStatus] = useState({ solved: false });
  const [animalDetailOpen, setAnimalDetailOpen] = useState(false);

  const loadCard = async (key, fetcher, setter) => {
    try {
      const cached = await sget(`daily${key}`, null);
      if (cached && cached.date === today) {
        setter(cached);
        return;
      }
      const fresh = await fetcher();
      const wrapped = { date: today, ...fresh };
      sset(`daily${key}`, wrapped);
      setter(wrapped);
    } catch (e) {
      console.error(`daily ${key} failed`, e);
      setErrors(prev => ({ ...prev, [key]: true }));
    }
  };

  const retry = (key, fetcher, setter) => () => {
    setErrors(prev => ({ ...prev, [key]: false }));
    loadCard(key, fetcher, setter);
  };

  useEffect(() => {
    // Load puzzle status (solved or not)
    sget('dailyPuzzleStatus', null).then(s => {
      if (s && s.date === today) setPuzzleStatus(s);
      else setPuzzleStatus({ date: today, solved: false });
    });
    // Fetch all 4 cards in parallel; populate as they arrive.
    // Each one falls back to a curated entry if the AI call fails for any reason.
    loadCard('Animal',  () => safeFetchDaily(fetchDailyAnimal,  FALLBACK_ANIMALS,  'Animal'),  setAnimal);
    loadCard('Scifact', () => safeFetchDaily(fetchDailyScifact, FALLBACK_SCIFACTS, 'Scifact'), setScifact);
    loadCard('Joke',    () => safeFetchDaily(fetchDailyJoke,    FALLBACK_JOKES,    'Joke'),    setJoke);
    loadCard('Puzzle',  () => safeFetchDaily(fetchDailyPuzzle,  FALLBACK_PUZZLES,  'Puzzle'),  setPuzzle);
  }, []);

  const onPuzzleSolve = () => {
    const newStatus = { date: today, solved: true };
    setPuzzleStatus(newStatus);
    sset('dailyPuzzleStatus', newStatus);
    addPoints(10);
  };

  if (animalDetailOpen && animal) {
    return <AnimalDetail animal={animal} onBack={() => setAnimalDetailOpen(false)} />;
  }

  return (
    <div className="space-y-4">
      <SectionTitle icon={Calendar} title="DAILY" subtitle={dailyPrettyDate()} />

      {errors.Animal ? <DailyError label="animal" retry={retry('Animal', fetchDailyAnimal, setAnimal)} />
        : animal ? <DailyAnimalCard animal={animal} onOpen={() => setAnimalDetailOpen(true)} />
        : <DailySkeleton label="Animal of the day" emoji="🐾" color="bg-emerald-500/10 border-emerald-400/20 text-emerald-200" />}

      {errors.Scifact ? <DailyError label="science fact" retry={retry('Scifact', fetchDailyScifact, setScifact)} />
        : scifact ? <DailyScienceCard fact={scifact} />
        : <DailySkeleton label="Science fact" emoji="🔬" color="bg-cyan-500/10 border-cyan-400/20 text-cyan-200" />}

      {errors.Joke ? <DailyError label="joke" retry={retry('Joke', fetchDailyJoke, setJoke)} />
        : joke ? <DailyJokeCard joke={joke} />
        : <DailySkeleton label="Joke of the day" emoji="😂" color="bg-amber-500/10 border-amber-400/20 text-amber-200" />}

      {errors.Puzzle ? <DailyError label="puzzle" retry={retry('Puzzle', fetchDailyPuzzle, setPuzzle)} />
        : puzzle ? <DailyPuzzleCard puzzle={puzzle} status={puzzleStatus} onSolve={onPuzzleSolve} />
        : <DailySkeleton label="Math puzzle" emoji="🧩" color="bg-pink-500/10 border-pink-400/20 text-pink-200" />}

      <div className="text-xs text-purple-300/70 text-center italic mt-4">
        New picks every day at midnight ✨
      </div>
    </div>
  );
}
