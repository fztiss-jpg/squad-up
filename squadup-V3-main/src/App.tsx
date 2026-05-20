/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  useNavigate, 
  useLocation 
} from 'react-router-dom';
import { 
  Plus, 
  Home as HomeIcon, 
  Users, 
  Settings, 
  LogOut, 
  CheckCircle2, 
  Circle, 
  MessageSquare, 
  Moon,
  Sun,
  Flame,
  Sword,
  ShieldCheck,
  AlertCircle,
  Search,
  Lock,
  Globe,
  Users2,
  MessageCircle,
  Trophy,
  Send,
  XCircle,
  ChevronRight,
  UserPlus,
  Camera,
  Timer,
  ThumbsUp,
  ThumbsDown,
  Crown,
  Zap,
  Trash2,
  BarChart3,
  Award,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence, useAnimation } from 'motion/react';
import confetti from 'canvas-confetti';
import { 
  signInWithPopup, 
  onAuthStateChanged, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  setDoc, 
  serverTimestamp, 
  orderBy,
  getDoc,
  getDocs,
  where,
  or,
  deleteDoc,
  increment,
  Timestamp,
  limit,
  writeBatch,
  arrayUnion
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage, googleProvider } from './firebase';
import { cn } from './lib/utils';
import { format, formatDistanceToNow, isAfter, addDays, startOfWeek } from 'date-fns';

// --- Error Handling ---

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Constants ---

// --- Constants ---

const DAILY_QUEST_TEMPLATES = [
  { title: "The Morning Run", description: "Run for at least 15 minutes and post a selfie.", difficulty: "medium", xp: 50 },
  { title: "Hydration Master", description: "Drink 2L of water today and post a photo of your empty bottle.", difficulty: "easy", xp: 20 },
  { title: "Bookworm", description: "Read 10 pages of a book and post a photo of the page.", difficulty: "easy", xp: 20 },
  { title: "Cold Shower", description: "Take a 2-minute cold shower. Post a photo of the shower head.", difficulty: "hard", xp: 100 },
];

const ALLOWED_EMAILS = [
  "ayoubbichri2009@gmail.com",
  "zizzo.benkhadir@gmail.com",
  "fz.tiss@gmail.com", // Current user for testing
  "beta1@example.com",
  "beta2@example.com"
];

const ADMIN_EMAIL = "ayoubbichri2009@gmail.com";

const THEMES: Record<string, { 
  name: string, 
  color: string, 
  bg: string, 
  text: string, 
  border: string, 
  shadow: string,
  glow: string,
  accent: string,
  card: string
}> = {
  dark: {
    name: 'Default Dark',
    color: '#ffffff',
    bg: 'bg-zinc-950',
    text: 'text-white',
    border: 'border-white/10',
    shadow: 'shadow-white/5',
    glow: 'bg-white/5',
    accent: 'bg-white',
    card: 'bg-white/5'
  },
  neon: {
    name: 'Neon Blue',
    color: '#3b82f6',
    bg: 'bg-blue-950',
    text: 'text-blue-400',
    border: 'border-blue-500/30',
    shadow: 'shadow-blue-500/20',
    glow: 'bg-blue-500/10',
    accent: 'bg-blue-500',
    card: 'bg-blue-500/5'
  },
  cyber: {
    name: 'Purple Cyber',
    color: '#a855f7',
    bg: 'bg-purple-950',
    text: 'text-purple-400',
    border: 'border-purple-500/30',
    shadow: 'shadow-purple-500/20',
    glow: 'bg-purple-500/10',
    accent: 'bg-purple-500',
    card: 'bg-purple-500/5'
  },
  gold: {
    name: 'Gold Elite',
    color: '#fbbf24',
    bg: 'bg-amber-950',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
    shadow: 'shadow-amber-500/20',
    glow: 'bg-amber-500/10',
    accent: 'bg-amber-500',
    card: 'bg-amber-500/5'
  },
  danger: {
    name: 'Red Danger',
    color: '#ef4444',
    bg: 'bg-red-950',
    text: 'text-red-400',
    border: 'border-red-500/30',
    shadow: 'shadow-red-500/20',
    glow: 'bg-red-500/10',
    accent: 'bg-red-500',
    card: 'bg-red-500/5'
  }
};

// --- Types ---

interface UserData {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  friends: string[];
  lastSeen: any;
  lastLoginDate?: string;
  role: 'admin' | 'beta';
  createdAt: any;
  xp: number;
  weeklyXp: number;
  level: number;
  badges: string[];
  activeQuestIds?: string[];
  banned?: boolean;
  banExpiresAt?: any;
  streak?: number;
  lastDailyQuestDate?: string;
}

interface Quest {
  id: string;
  title: string;
  description: string;
  creatorId: string;
  creatorName: string;
  creatorPhoto: string;
  status: 'pending' | 'accepted' | 'completed' | 'rejected' | 'expired';
  difficulty: 'easy' | 'medium' | 'hard';
  xp: number;
  visibility: 'public' | 'squad' | 'private';
  isPublic: boolean;
  createdAt: any;
  deadline: any;
  completedBy?: string[];
  rejectedBy?: string[];
}

interface Comment {
  id: string;
  questId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  text: string;
  createdAt: any;
}

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: any;
  chatId: string;
}

interface Proof {
  id: string;
  imageUrl: string;
  uploaderId: string;
  uploaderName: string;
  votes: {
    approves: string[];
    rejects: string[];
  };
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

interface Squad {
  id: string;
  name: string;
  creatorId: string;
  memberIds: string[];
  streak: number;
  logoUrl: string;
  createdAt: any;
}

// --- Local Storage Helpers ---

const saveToLocalStorage = (key: string, value: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Error saving to localStorage", e);
  }
};

const loadFromLocalStorage = (key: string, defaultValue: any) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch (e) {
    console.error("Error loading from localStorage", e);
    return defaultValue;
  }
};

// --- Context/State Management ---

const AppContext = React.createContext<{
  user: FirebaseUser | null;
  userData: UserData | null;
  isAdmin: boolean;
  accentColor: string;
  setAccentColor: (c: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (d: boolean) => void;
  triggerFeedback: (type: 'xp' | 'level' | 'streak', amount?: number) => void;
} | null>(null);

const useApp = () => {
  const context = React.useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};

// --- Components ---

const GlassCard = ({ children, className, onClick, ...props }: any) => (
  <motion.div
    {...props}
    whileHover={onClick ? { scale: 1.02 } : undefined}
    whileTap={onClick ? { scale: 0.98 } : undefined}
    onClick={onClick}
    className={cn(
      "backdrop-blur-xl bg-white/10 dark:bg-black/40 border border-white/20 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 ease-in-out",
      className
    )}
  >
    {children}
  </motion.div>
);

const Button = ({ children, onClick, className, variant = 'primary', icon: Icon, type = 'button', disabled }: any) => {
  const { accentColor } = useApp();
  const theme = THEMES[accentColor];
  
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      type={type}
      disabled={disabled}
      className={cn(
        "flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black transition-all duration-300 ease-in-out",
        variant === 'primary' ? "bg-white text-black shadow-xl" : "bg-white/10 backdrop-blur-xl text-white border border-white/20",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {Icon && <Icon size={22} strokeWidth={2.5} />}
      {children}
    </motion.button>
  );
};

const FeedbackOverlay = ({ feedback }: { feedback: { type: string, amount?: number } | null }) => {
  if (!feedback) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={feedback.type + (feedback.amount || '')}
        initial={{ opacity: 0, y: 50, scale: 0.5 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 1.5 }}
        className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none"
      >
        {feedback.type === 'xp' && (
          <motion.div 
            animate={{ y: [0, -100], opacity: [1, 0] }}
            transition={{ duration: 1.5 }}
            className="bg-purple-500 text-white px-8 py-4 rounded-3xl font-black text-4xl shadow-2xl border-4 border-white/20"
          >
            +{feedback.amount} XP
          </motion.div>
        )}
        {feedback.type === 'level' && (
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-center space-y-4 bg-black/60 backdrop-blur-xl p-10 rounded-[3rem] border-4 border-purple-500/50"
          >
            <h1 className="text-6xl font-black text-white drop-shadow-2xl">LEVEL UP!</h1>
            <p className="text-2xl font-black text-purple-400">You reached level {feedback.amount}</p>
          </motion.div>
        )}
        {feedback.type === 'streak' && (
          <motion.div 
            animate={{ scale: [1, 1.2, 1] }}
            className="flex flex-col items-center gap-2"
          >
            <Flame size={120} fill="#f97316" className="drop-shadow-[0_0_30px_rgba(249,115,22,0.5)]" />
            <h1 className="text-5xl font-black text-white drop-shadow-lg">STREAK +1 🔥</h1>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

// --- Pages ---

const Login = () => {
  const { isDarkMode, accentColor } = useApp();
  const theme = THEMES[accentColor];
  
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className={cn(
      "min-h-screen flex flex-col items-center justify-center p-6 transition-colors duration-500",
      isDarkMode ? "bg-zinc-950 text-white" : "bg-slate-50 text-zinc-900"
    )}>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={cn("absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-20", theme.bg)} />
        <div className={cn("absolute -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-20", theme.bg)} />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 text-center space-y-12 max-w-md w-full"
      >
        <div className="space-y-4">
          <div className={cn("inline-flex p-8 rounded-[3rem] bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl", theme.text)}>
            <Sword size={72} strokeWidth={1.5} />
          </div>
          <h1 className="text-7xl font-black tracking-tighter">SideQuests</h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-bold text-xl">Adventure is better with friends.</p>
        </div>

        <GlassCard className="p-12 space-y-10">
          <div className="space-y-3">
            <h2 className="text-3xl font-black tracking-tight">Welcome</h2>
            <p className="text-sm text-zinc-500 font-medium">Sign in to join the beta squad.</p>
          </div>
          <Button onClick={handleLogin} className="w-full py-6 text-2xl" icon={Plus}>
            Sign in with Google
          </Button>
          <div className="flex items-center justify-center gap-2 text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-black">
            <ShieldCheck size={12} />
            <span>Beta Access Only</span>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
};

const AccessDenied = () => {
  const { isDarkMode } = useApp();
  return (
    <div className={cn(
      "min-h-screen flex flex-col items-center justify-center p-8 text-center",
      isDarkMode ? "bg-zinc-950 text-white" : "bg-slate-50 text-zinc-900"
    )}>
      <div className="bg-red-500/10 p-8 rounded-[2.5rem] mb-8">
        <AlertCircle size={64} className="text-red-500" />
      </div>
      <h1 className="text-4xl font-black mb-4 tracking-tight">Access Denied</h1>
      <p className="text-zinc-500 max-w-xs mb-10 font-medium leading-relaxed">Your email is not on the whitelist for this beta. Please contact the admin for access.</p>
      <Button onClick={() => signOut(auth)} variant="secondary" className="w-full max-w-xs">Return to Login</Button>
    </div>
  );
};

const Home = () => {
  const [quests, setQuests] = useState<Quest[]>([]);
  const { user, userData, accentColor } = useApp();

  useEffect(() => {
    if (!user) return;

    let unsubPublic: (() => void) | null = null;
    let unsubOwn: (() => void) | null = null;
    let unsubFriends: (() => void) | null = null;

    const setMergedQuests = (newQuests: Quest[], source: string) => {
      console.log(`[QuestListener] Source: ${source}, Received: ${newQuests.length} quests`);
      setQuests(prev => {
        const otherQuests = prev.filter(q => {
          // Keep quests that are NOT from the current source to avoid duplicates and incorrect removal
          if (source === 'public') return q.visibility !== 'public';
          if (source === 'own') return q.creatorId !== user.uid;
          if (source === 'friends') return !(q.visibility === 'squad' && q.creatorId !== user.uid);
          return true;
        });
        
        // Use a Map to ensure unique IDs across all sources
        const questMap = new Map();
        [...otherQuests, ...newQuests].forEach(q => questMap.set(q.id, q));
        const merged = Array.from(questMap.values());
        
        console.log(`[QuestListener] Total Quests after merge: ${merged.length}`);
        return merged.sort((a, b) => {
          const timeA = a.createdAt?.toMillis?.() || (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
          const timeB = b.createdAt?.toMillis?.() || (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
          return timeB - timeA;
        });
      });
    };

    // 1. Public Quests
    const qPublic = query(collection(db, 'quests'), where('visibility', '==', 'public'));
    unsubPublic = onSnapshot(qPublic, (snap) => {
      setMergedQuests(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Quest[], 'public');
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'quests/public'));

    // 2. Own Quests
    const qOwn = query(collection(db, 'quests'), where('creatorId', '==', user.uid));
    unsubOwn = onSnapshot(qOwn, (snap) => {
      setMergedQuests(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Quest[], 'own');
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'quests/own'));

    // 3. Friends Quests (via user document listener)
    const userRef = doc(db, 'users', user.uid);
    const unsubUser = onSnapshot(userRef, (userSnap) => {
      const friends = userSnap.data()?.friends || [];
      console.log(`[QuestListener] User friends list updated: ${friends.length} friends`);
      if (unsubFriends) {
        unsubFriends();
        unsubFriends = null;
      }
      if (friends.length > 0) {
        const qFriends = query(
          collection(db, 'quests'), 
          where('creatorId', 'in', friends),
          where('visibility', '==', 'squad')
        );
        unsubFriends = onSnapshot(qFriends, (snap) => {
          setMergedQuests(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Quest[], 'friends');
        }, (err) => handleFirestoreError(err, OperationType.LIST, 'quests/friends'));
      } else {
        setMergedQuests([], 'friends');
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`));

    return () => {
      unsubPublic?.();
      unsubOwn?.();
      unsubFriends?.();
      unsubUser();
    };
  }, [user]);

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-black tracking-tighter">Active Quests</h2>
        <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-orange-500/10 text-orange-500 border border-orange-500/20">
          <Flame size={20} className="fill-orange-500" />
          <span className="font-black text-sm">{userData?.streak || 0}</span>
        </div>
      </div>

      <div className="grid gap-8">
        <AnimatePresence mode="popLayout">
          {quests.map((quest) => (
            <QuestCard key={quest.id} quest={quest} />
          ))}
        </AnimatePresence>
        {quests.length === 0 && (
          <div className="text-center py-40 space-y-6 opacity-20">
            <Sword size={80} strokeWidth={1} className="mx-auto" />
            <p className="font-black text-xl tracking-tight">No quests found. Start the journey!</p>
          </div>
        )}
      </div>
    </div>
  );
};

const CreateQuest = () => {
  const { user, accentColor } = useApp();
  const theme = THEMES[accentColor];
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'squad' | 'private'>('public');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Quest title is required!");
      return;
    }
    if (!description.trim()) {
      setError("Please add some details to your quest.");
      return;
    }
    if (isSubmitting || !user) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, 'quests'), {
        title: title.trim(),
        description: description.trim(),
        creatorId: user.uid,
        creatorName: user.displayName || 'Anonymous',
        creatorPhoto: user.photoURL || '',
        status: 'pending',
        visibility,
        isPublic: visibility === 'public',
        createdAt: serverTimestamp(),
        deadline: Timestamp.fromDate(addDays(new Date(), 14))
      });
      
      setSuccess(true);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      
      setTimeout(() => navigate('/'), 1500);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'quests');
      setError("Failed to create quest. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const VISIBILITY_OPTIONS = [
    { id: 'public', label: 'Public', icon: Globe, desc: 'Everyone can see' },
    { id: 'squad', label: 'Squad', icon: Users2, desc: 'Only your friends' },
    { id: 'private', label: 'Private', icon: Lock, desc: 'Only you' }
  ];

  return (
    <div className="space-y-10">
      <h2 className="text-4xl font-black tracking-tighter">New Quest</h2>
      <GlassCard className="p-10">
        <form onSubmit={handleSubmit} className="space-y-10">
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold"
              >
                <AlertCircle size={18} />
                {error}
              </motion.div>
            )}
            {success && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-green-500/10 border border-green-500/20 text-green-500 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold"
              >
                <CheckCircle2 size={18} />
                Quest Created Successfully!
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-8">
            <div className="space-y-4">
              <label className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500">Quest Title</label>
              <input 
                autoFocus
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Try the new matcha latte" 
                className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 outline-none focus:border-white/30 transition-all font-black text-xl placeholder:text-zinc-600"
              />
            </div>
            <div className="space-y-4">
              <label className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500">Details</label>
              <textarea 
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Add some context or rules..." 
                className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 outline-none focus:border-white/30 transition-all h-48 resize-none font-bold text-lg placeholder:text-zinc-600"
              />
            </div>

            <div className="space-y-4">
              <label className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500">Visibility</label>
              <div className="grid grid-cols-1 gap-4">
                {VISIBILITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVisibility(opt.id as any)}
                    className={cn(
                      "flex items-center gap-4 p-5 rounded-2xl border transition-all text-left",
                      visibility === opt.id 
                        ? cn(theme.border, theme.bg, "bg-opacity-10 border-opacity-100") 
                        : "border-white/10 bg-white/5 opacity-50"
                    )}
                  >
                    <div className={cn("p-3 rounded-xl bg-white/10", visibility === opt.id && theme.text)}>
                      <opt.icon size={20} />
                    </div>
                    <div>
                      <p className="font-black text-sm">{opt.label}</p>
                      <p className="text-[10px] font-bold opacity-50">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Button 
            type="submit" 
            className={cn("w-full py-6 text-2xl", theme.bg, "text-white")}
            disabled={!title.trim() || isSubmitting}
            icon={Plus}
          >
            {isSubmitting ? "Starting..." : "Begin Quest"}
          </Button>
        </form>
      </GlassCard>
    </div>
  );
};

const Leaderboard = () => {
  const { user, accentColor } = useApp();
  const theme = THEMES[accentColor];
  const [leaderboard, setLeaderboard] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'users'),
      orderBy('weeklyXp', 'desc'),
      orderBy('streak', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snap) => {
      const users = snap.docs.map(d => d.data() as UserData);
      setLeaderboard(users);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return unsub;
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-40">
        <div className={cn("w-12 h-12 border-4 border-t-transparent rounded-full animate-spin", theme.border)} />
      </div>
    );
  }

  const top3 = leaderboard.slice(0, 3);
  const others = leaderboard.slice(3);

  const getXpColor = (xp: number) => {
    if (xp > 500) return "text-green-400";
    if (xp > 100) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="space-y-2">
        <h2 className="text-4xl font-black tracking-tighter">Leaderboard</h2>
        <p className="text-zinc-500 font-bold uppercase tracking-[0.2em] text-[10px]">Weekly Reset: Every Monday</p>
      </div>

      {/* Podium */}
      <div className="grid grid-cols-3 gap-2 md:gap-4 items-end pt-10 px-2">
        {/* 2nd Place */}
        {top3[1] && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="relative group transition-all duration-300 hover:scale-105 active:scale-95">
              <div className="absolute inset-0 bg-slate-400 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
              <img 
                src={top3[1].photoURL} 
                className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border-4 border-slate-300 shadow-xl relative z-10" 
                referrerPolicy="no-referrer" 
              />
              <div className="absolute -top-3 -right-3 w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center text-black font-black text-xs border-4 border-zinc-950 z-20">2</div>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black truncate w-20 text-slate-200">{top3[1].displayName}</p>
              <p className="text-xs font-black text-slate-300">{top3[1].weeklyXp} XP</p>
            </div>
            <div className="w-full h-24 bg-gradient-to-t from-slate-400/20 to-slate-400/5 border-t-4 border-slate-300 rounded-t-xl" />
          </motion.div>
        )}

        {/* 1st Place */}
        {top3[0] && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="relative group transition-all duration-300 hover:scale-110 active:scale-95">
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute inset-0 bg-yellow-400 blur-3xl" 
              />
              <img 
                src={top3[0].photoURL} 
                className="w-24 h-24 md:w-32 md:h-32 rounded-[2.5rem] border-4 border-yellow-300 shadow-[0_0_30px_rgba(250,204,21,0.4)] relative z-10" 
                referrerPolicy="no-referrer" 
              />
              <div className="absolute -top-4 -right-4 w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center text-black font-black text-sm border-4 border-zinc-950 z-20 shadow-lg">
                <Crown size={20} className="text-black" />
              </div>
            </div>
            <div className="text-center">
              <p className="text-sm font-black truncate w-24 text-yellow-300">{top3[0].displayName}</p>
              <p className="text-base font-black text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]">{top3[0].weeklyXp} XP</p>
            </div>
            <div className="w-full h-32 bg-gradient-to-t from-yellow-400/30 to-yellow-400/5 border-t-4 border-yellow-300 rounded-t-xl shadow-[0_-10px_30px_rgba(250,204,21,0.1)]" />
          </motion.div>
        )}

        {/* 3rd Place */}
        {top3[2] && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="relative group transition-all duration-300 hover:scale-105 active:scale-95">
              <div className="absolute inset-0 bg-orange-600 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
              <img 
                src={top3[2].photoURL} 
                className="w-14 h-14 md:w-16 md:h-16 rounded-2xl border-4 border-orange-400 shadow-xl relative z-10" 
                referrerPolicy="no-referrer" 
              />
              <div className="absolute -top-3 -right-3 w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center text-black font-black text-xs border-4 border-zinc-950 z-20">3</div>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black truncate w-16 text-orange-300">{top3[2].displayName}</p>
              <p className="text-xs font-black text-orange-400">{top3[2].weeklyXp} XP</p>
            </div>
            <div className="w-full h-16 bg-gradient-to-t from-orange-400/20 to-orange-400/5 border-t-4 border-orange-400 rounded-t-xl" />
          </motion.div>
        )}
      </div>

      {/* List */}
      <div className="space-y-3">
        {others.map((u, i) => {
          const isMe = u.uid === user?.uid;
          const rank = i + 4;
          return (
            <motion.div
              layout
              key={u.uid}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <GlassCard className={cn(
                "p-4 flex items-center justify-between transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]",
                isMe ? cn("border-blue-400 shadow-lg shadow-blue-400/20 scale-105 z-10", theme.glow) : "border-white/10 bg-white/5 backdrop-blur-xl",
                i % 2 === 0 ? "bg-white/[0.02]" : "bg-transparent"
              )}>
                <div className="flex items-center gap-4">
                  <span className="w-6 text-center font-black text-white/70">#{rank}</span>
                  <img 
                    src={u.photoURL} 
                    className="w-10 h-10 rounded-xl border-2 border-white/10" 
                    referrerPolicy="no-referrer" 
                  />
                  <div>
                    <p className="font-black text-sm">{u.displayName}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">LVL {u.level || 1}</span>
                      {u.streak > 0 && (
                        <div className="flex items-center gap-0.5 text-orange-400 animate-pulse">
                          <Flame size={10} fill="currentColor" />
                          <span className="text-[10px] font-black">{u.streak}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn("font-black text-sm", getXpColor(u.weeklyXp))}>
                    {u.weeklyXp} XP
                  </p>
                  <p className="text-[8px] font-black uppercase tracking-widest text-zinc-500">This Week</p>
                </div>
              </GlassCard>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

const Profile = () => {
  const { user, userData, isAdmin, accentColor, setAccentColor, isDarkMode, setIsDarkMode } = useApp();
  const theme = THEMES[accentColor];
  const navigate = useNavigate();

  return (
    <div className="space-y-10">
      <div className="flex items-center gap-8">
        <div className="relative">
          <img src={user?.photoURL || ''} alt="" className="w-28 h-28 rounded-[3rem] border-4 border-white/20 shadow-2xl" referrerPolicy="no-referrer" />
          {isAdmin && (
            <div className="absolute -bottom-2 -right-2 bg-amber-500 text-white p-2 rounded-2xl shadow-xl border-4 border-zinc-950">
              <ShieldCheck size={20} />
            </div>
          )}
        </div>
        <div className="space-y-2">
          <h2 className="text-4xl font-black tracking-tighter">{user?.displayName}</h2>
          <div className="flex flex-wrap gap-2">
            {userData?.badges?.map(badge => (
              <Badge key={badge} type={badge} size={10} />
            ))}
            {!userData?.badges?.includes('admin') && (
              <span className="px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
                Beta Tester
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-8">
        <GlassCard className="p-10 space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-zinc-500 mb-1">Current Level</p>
              <h3 className="text-5xl font-black tracking-tighter">{userData?.level || 1}</h3>
            </div>
            <div className="text-right">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-zinc-500 mb-1">Total XP</p>
              <h3 className="text-2xl font-black tracking-tighter">{userData?.xp || 0}</h3>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-zinc-500">
              <span>Progress to Level {(userData?.level || 1) + 1}</span>
              <span>{(userData?.xp || 0) % 100} / 100 XP</span>
            </div>
            <div className="h-4 w-full bg-white/5 rounded-2xl overflow-hidden p-1 border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(userData?.xp || 0) % 100}%` }}
                className={cn("h-full rounded-xl shadow-lg", theme.bg)}
              />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-10 space-y-10">
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-[0.3em] text-zinc-500">Appearance</h3>
            
            <div className="space-y-6">
              <p className="text-sm font-black">Theme Selection</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Object.entries(THEMES).map(([key, t]) => (
                  <button
                    key={key}
                    onClick={() => setAccentColor(key)}
                    className={cn(
                      "p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-3 group",
                      accentColor === key 
                        ? cn(t.border, t.glow, "scale-105 shadow-xl") 
                        : "border-white/5 bg-white/5 opacity-60 hover:opacity-100"
                    )}
                  >
                    <div className={cn("w-12 h-12 rounded-xl shadow-inner flex items-center justify-center", t.bg)}>
                      <Zap size={20} className="text-white" />
                    </div>
                    <span className={cn("text-[10px] font-black uppercase tracking-widest", accentColor === key ? t.text : "text-zinc-500")}>
                      {t.name}
                    </span>
                    {accentColor === key && (
                      <div className={cn("absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center shadow-lg", t.bg)}>
                        <CheckCircle2 size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-8 border-t border-white/10">
              <p className="text-sm font-black">Dark Mode</p>
              <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={cn(
                  "w-20 h-10 rounded-full p-1.5 transition-colors relative",
                  isDarkMode ? theme.bg : "bg-zinc-700"
                )}
              >
                <div className={cn(
                  "w-7 h-7 bg-white rounded-full transition-transform shadow-xl flex items-center justify-center",
                  isDarkMode ? "translate-x-10" : "translate-x-0"
                )}>
                  {isDarkMode ? <Moon size={14} className="text-black" /> : <Sun size={14} className="text-black" />}
                </div>
              </button>
            </div>
          </div>
        </GlassCard>

        {isAdmin && (
          <Button 
            variant="secondary" 
            onClick={() => navigate('/admin')} 
            className="w-full border-amber-500/20 bg-amber-500/5 text-amber-500 py-6 text-xl"
            icon={ShieldCheck}
          >
            Admin Panel
          </Button>
        )}

        <Button 
          variant="secondary" 
          onClick={() => signOut(auth)} 
          className="w-full text-red-500 border-red-500/20 bg-red-500/5 py-6 text-xl"
          icon={LogOut}
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
};

// --- Pages ---

/**
 * Squad Feature: UI Implementation
 * This component handles friend search, adding friends, and displaying the squad list.
 * Friend data is stored in the 'users' collection, specifically in the 'friends' array of each user document.
 */
const Squad = () => {
  const { user, userData, accentColor } = useApp();
  const theme = THEMES[accentColor];
  const navigate = useNavigate();
  const [friends, setFriends] = useState<UserData[]>([]);
  const [squads, setSquads] = useState<Squad[]>([]);
  const [searchEmail, setSearchEmail] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<UserData | null>(null);
  const [showCreateSquad, setShowCreateSquad] = useState(false);
  const [newSquadName, setNewSquadName] = useState('');
  const [selectedFriendsForSquad, setSelectedFriendsForSquad] = useState<string[]>([]);

  useEffect(() => {
    if (!user || !userData?.friends?.length) {
      setFriends([]);
      return;
    }
    const q = query(collection(db, 'users'), where('uid', 'in', userData.friends));
    return onSnapshot(q, (snap) => {
      setFriends(snap.docs.map(d => d.data() as UserData));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });
  }, [user, userData?.friends]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'squads'), where('memberIds', 'array-contains', user.uid));
    return onSnapshot(q, (snap) => {
      setSquads(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Squad[]);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'squads');
    });
  }, [user]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchEmail.trim() || isSearching) return;

    setIsSearching(true);
    setSearchResult(null);
    try {
      const q = query(collection(db, 'users'), where('email', '==', searchEmail.toLowerCase()));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        setSearchResult(snapshot.docs[0].data() as UserData);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    } finally {
      setIsSearching(false);
    }
  };

  const addFriend = async (friendId: string) => {
    if (!user || !userData) return;
    try {
      const userRef = doc(db, 'users', user.uid);
      const updatedFriends = [...(userData.friends || []), friendId];
      await updateDoc(userRef, { friends: updatedFriends });
      setSearchResult(null);
      setSearchEmail('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const [newSquadLogo, setNewSquadLogo] = useState<File | null>(null);
  const [isCreatingSquad, setIsCreatingSquad] = useState(false);

  const createSquad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSquadName.trim() || !user || !newSquadLogo) return;
    setIsCreatingSquad(true);
    try {
      const storageRef = ref(storage, `squads/${Date.now()}_${newSquadLogo.name}`);
      await uploadBytes(storageRef, newSquadLogo);
      const logoUrl = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'squads'), {
        name: newSquadName.trim(),
        creatorId: user.uid,
        memberIds: [user.uid, ...selectedFriendsForSquad],
        logoUrl,
        streak: 0,
        createdAt: serverTimestamp()
      });

      // Unlock Squad Leader Badge
      if (!userData?.badges.includes('leader')) {
        await updateDoc(doc(db, 'users', user.uid), {
          badges: arrayUnion('leader')
        });
      }

      setShowCreateSquad(false);
      setNewSquadName('');
      setNewSquadLogo(null);
      setSelectedFriendsForSquad([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'squads');
    } finally {
      setIsCreatingSquad(false);
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-black tracking-tighter">My Squad</h2>
        <button 
          onClick={() => setShowCreateSquad(true)}
          className={cn("flex items-center gap-2 px-4 py-2 rounded-2xl text-white font-black text-sm", theme.bg)}
        >
          <UserPlus size={20} />
          <span>Create Squad</span>
        </button>
      </div>

      <GlassCard className="p-8">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
            <input 
              value={searchEmail}
              onChange={e => setSearchEmail(e.target.value)}
              placeholder="Find friends by email..." 
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-6 outline-none focus:border-white/30 transition-all font-bold"
            />
          </div>
          <Button type="submit" disabled={isSearching} className="px-6">
            {isSearching ? "..." : "Search"}
          </Button>
        </form>

        <AnimatePresence>
          {searchResult && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <img src={searchResult.photoURL} alt="" className="w-12 h-12 rounded-xl" referrerPolicy="no-referrer" />
                <div>
                  <p className="font-black">{searchResult.displayName}</p>
                  <p className="text-xs text-zinc-500">{searchResult.email}</p>
                </div>
              </div>
              {userData?.friends?.includes(searchResult.uid) ? (
                <span className="text-xs font-black uppercase tracking-widest text-zinc-500 px-4">Added</span>
              ) : searchResult.uid === user?.uid ? (
                <span className="text-xs font-black uppercase tracking-widest text-zinc-500 px-4">You</span>
              ) : (
                <Button onClick={() => addFriend(searchResult.uid)} className="py-2 px-4 text-sm">Add</Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Squads List */}
      {squads.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-xs font-black uppercase tracking-[0.3em] text-zinc-500">Active Squads</h3>
          <div className="grid gap-4">
            {squads.map(squad => (
              <GlassCard key={squad.id} className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-white/10 overflow-hidden flex items-center justify-center">
                    {squad.logoUrl ? (
                      <img src={squad.logoUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <Users2 size={24} className="opacity-20" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-black text-lg flex items-center gap-2">
                      {squad.name}
                      {squad.streak > 0 && <span className="text-orange-500 flex items-center gap-1 text-xs"><Flame size={14} fill="currentColor" /> {squad.streak}</span>}
                    </h4>
                    <p className="text-xs text-zinc-500 font-bold">{squad.memberIds.length} Members</p>
                  </div>
                </div>
                <div className="flex -space-x-3">
                  {squad.memberIds.slice(0, 3).map(mid => (
                    <div key={mid} className="w-8 h-8 rounded-lg border-2 border-zinc-950 bg-zinc-800 overflow-hidden">
                      <img src={`https://picsum.photos/seed/${mid}/100`} alt="" referrerPolicy="no-referrer" />
                    </div>
                  ))}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* Friends List */}
      <div className="space-y-6">
        <h3 className="text-xs font-black uppercase tracking-[0.3em] text-zinc-500">Friends</h3>
        <div className="grid gap-6">
          {friends.map((friend) => {
            const isOnline = friend.lastSeen && (Date.now() - friend.lastSeen.toMillis() < 60000);
            return (
              <GlassCard key={friend.uid} className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-5">
                  <div className="relative">
                    <img src={friend.photoURL} alt="" className="w-16 h-16 rounded-2xl border-2 border-white/10 shadow-lg" referrerPolicy="no-referrer" />
                    <div className={cn(
                      "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-4 border-zinc-950 shadow-lg",
                      isOnline ? "bg-green-500" : "bg-zinc-600"
                    )} />
                  </div>
                  <div>
                    <h3 className="font-black text-xl tracking-tight">{friend.displayName}</h3>
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
                      {isOnline ? "Exploring Now" : "Resting"}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="secondary" 
                  className="p-3 rounded-xl"
                  onClick={() => navigate('/messages')}
                >
                  <MessageSquare size={20} />
                </Button>
              </GlassCard>
            );
          })}
          {friends.length === 0 && !searchResult && (
            <div className="text-center py-20 opacity-20 space-y-4">
              <Users size={64} strokeWidth={1} className="mx-auto" />
              <p className="font-black text-lg">Your squad is empty. Invite some friends!</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Squad Modal */}
      <AnimatePresence>
        {showCreateSquad && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md"
            >
              <GlassCard className="p-8 space-y-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black tracking-tighter">New Squad</h3>
                  <button onClick={() => setShowCreateSquad(false)} className="text-zinc-500 hover:text-white">
                    <XCircle size={24} />
                  </button>
                </div>
                
                <form onSubmit={createSquad} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Squad Name</label>
                    <input 
                      autoFocus
                      value={newSquadName}
                      onChange={e => setNewSquadName(e.target.value)}
                      placeholder="e.g., Weekend Warriors"
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-white/30 transition-all font-bold"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Squad Logo</label>
                    <div className="relative group">
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => setNewSquadLogo(e.target.files?.[0] || null)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="p-6 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center gap-2 group-hover:border-white/20 transition-all bg-white/5">
                        {newSquadLogo ? (
                          <div className="text-center">
                            <ImageIcon size={24} className={theme.text} />
                            <p className="mt-1 font-black text-[10px]">{newSquadLogo.name}</p>
                          </div>
                        ) : (
                          <>
                            <Camera size={24} className="opacity-20" />
                            <p className="font-black text-[10px] opacity-50">Upload Logo</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Select Members</label>
                    <div className="max-h-40 overflow-y-auto space-y-2 custom-scrollbar pr-2">
                      {friends.map(friend => (
                        <button
                          key={friend.uid}
                          type="button"
                          onClick={() => {
                            if (selectedFriendsForSquad.includes(friend.uid)) {
                              setSelectedFriendsForSquad(selectedFriendsForSquad.filter(id => id !== friend.uid));
                            } else {
                              setSelectedFriendsForSquad([...selectedFriendsForSquad, friend.uid]);
                            }
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 p-2 rounded-xl transition-all border",
                            selectedFriendsForSquad.includes(friend.uid) ? cn(theme.border, "bg-white/10") : "border-transparent bg-white/5"
                          )}
                        >
                          <img src={friend.photoURL} alt="" className="w-8 h-8 rounded-lg" referrerPolicy="no-referrer" />
                          <span className="text-sm font-bold">{friend.displayName}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button 
                    type="submit"
                    disabled={isCreatingSquad || !newSquadName.trim() || !newSquadLogo}
                    className={cn(
                      "w-full py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2 transition-all",
                      (isCreatingSquad || !newSquadName.trim() || !newSquadLogo) ? "bg-zinc-800 opacity-50" : theme.bg
                    )}
                  >
                    {isCreatingSquad ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus size={20} />}
                    {isCreatingSquad ? 'Creating...' : 'Create Squad'}
                  </button>
                </form>
              </GlassCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Messages = () => {
  const { user, userData, accentColor } = useApp();
  const theme = THEMES[accentColor];
  const [friends, setFriends] = useState<UserData[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<UserData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    if (!user || !userData?.friends?.length) return;
    const q = query(collection(db, 'users'), where('uid', 'in', userData.friends));
    return onSnapshot(q, (snap) => {
      setFriends(snap.docs.map(d => d.data() as UserData));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });
  }, [user, userData?.friends]);

  useEffect(() => {
    if (!user || !selectedFriend) return;
    const chatId = [user.uid, selectedFriend.uid].sort().join('_');
    const q = query(
      collection(db, 'messages'),
      where('chatId', '==', chatId),
      where('participants', 'array-contains', user.uid),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Message[]);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'messages');
    });
  }, [user, selectedFriend]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !selectedFriend) return;
    const chatId = [user.uid, selectedFriend.uid].sort().join('_');
    try {
      await addDoc(collection(db, 'messages'), {
        senderId: user.uid,
        receiverId: selectedFriend.uid,
        text: newMessage,
        chatId,
        participants: [user.uid, selectedFriend.uid],
        createdAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'messages');
    }
  };

  return (
    <div className="h-[calc(100vh-180px)] flex flex-col gap-6">
      <h2 className="text-4xl font-black tracking-tighter">Messages</h2>
      
      <div className="flex-1 flex gap-6 overflow-hidden">
        {/* Friend List */}
        <GlassCard className="w-1/3 overflow-y-auto custom-scrollbar p-4 space-y-2">
          {friends.map(friend => (
            <button
              key={friend.uid}
              onClick={() => setSelectedFriend(friend)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-2xl transition-all",
                selectedFriend?.uid === friend.uid ? "bg-white/10" : "hover:bg-white/5"
              )}
            >
              <img src={friend.photoURL} alt="" className="w-10 h-10 rounded-xl" referrerPolicy="no-referrer" />
              <div className="text-left overflow-hidden">
                <p className="font-black text-sm truncate">{friend.displayName}</p>
                <p className="text-[10px] text-zinc-500 font-bold uppercase">Online</p>
              </div>
            </button>
          ))}
          {friends.length === 0 && (
            <p className="text-center py-10 text-xs text-zinc-600 font-bold">No friends to chat with.</p>
          )}
        </GlassCard>

        {/* Chat Area */}
        <GlassCard className="flex-1 flex flex-col overflow-hidden">
          {selectedFriend ? (
            <>
              <div className="p-4 border-b border-white/5 flex items-center gap-3">
                <img src={selectedFriend.photoURL} alt="" className="w-8 h-8 rounded-lg" referrerPolicy="no-referrer" />
                <p className="font-black">{selectedFriend.displayName}</p>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {messages.map(msg => (
                  <div 
                    key={msg.id} 
                    className={cn(
                      "flex",
                      msg.senderId === user?.uid ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn(
                      "max-w-[80%] p-3 rounded-2xl text-sm font-medium",
                      msg.senderId === user?.uid ? cn(theme.bg, "text-white") : "bg-white/10 text-zinc-200"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {messages.length === 0 && (
                  <div className="h-full flex items-center justify-center opacity-20">
                    <p className="font-black text-sm uppercase tracking-widest">Start a conversation</p>
                  </div>
                )}
              </div>

              <form onSubmit={sendMessage} className="p-4 bg-zinc-950/50 flex gap-2">
                <input 
                  type="text"
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-white/30 transition-all"
                />
                <button type="submit" className={cn("p-3 rounded-xl text-white", theme.bg)}>
                  <Send size={20} />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center opacity-20 space-y-4">
              <MessageCircle size={64} strokeWidth={1} />
              <p className="font-black text-lg uppercase tracking-widest">Select a friend to chat</p>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

interface BadgeProps {
  type: string;
  size?: number;
}

const Badge: React.FC<BadgeProps> = ({ type, size = 12 }) => {
  const badges: Record<string, { icon: any, label: string, color: string }> = {
    admin: { icon: Crown, label: 'Admin', color: 'text-yellow-500' },
    og: { icon: Award, label: 'OG Beta Tester', color: 'text-purple-500' },
    top: { icon: Trophy, label: 'Top Player', color: 'text-amber-400' },
    leader: { icon: Users2, label: 'Squad Leader', color: 'text-blue-400' },
    streak: { icon: Flame, label: 'Streak Master', color: 'text-orange-500' },
    gold: { icon: Trophy, label: 'Gold', color: 'text-amber-400' },
    diamond: { icon: Zap, label: 'Diamond', color: 'text-cyan-400' },
    platinum: { icon: ShieldCheck, label: 'Platinum', color: 'text-slate-300' }
  };

  const badge = badges[type];
  if (!badge) return null;

  const Icon = badge.icon;
  return (
    <div className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10", badge.color)}>
      <Icon size={size} />
      <span className="text-[8px] font-black uppercase tracking-tighter">{badge.label}</span>
    </div>
  );
};

const AdminTab = () => {
  const { user, accentColor } = useApp();
  const theme = THEMES[accentColor];
  const [users, setUsers] = useState<UserData[]>([]);
  const [stats, setStats] = useState({ totalQuests: 0, activeUsers: 0 });
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [showBanModal, setShowBanModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const AVAILABLE_BADGES = [
    { id: 'admin', label: 'Admin' },
    { id: 'og', label: 'OG Beta Tester' },
    { id: 'top', label: 'Top Player' },
    { id: 'leader', label: 'Squad Leader' },
    { id: 'streak', label: 'Streak Master' }
  ];

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => d.data() as UserData));
    });

    const unsubQuests = onSnapshot(collection(db, 'quests'), (snap) => {
      setStats(prev => ({ ...prev, totalQuests: snap.size }));
    });

    return () => {
      unsubUsers();
      unsubQuests();
    };
  }, []);

  const updateUserField = async (uid: string, field: string, value: any) => {
    try {
      await updateDoc(doc(db, 'users', uid), { [field]: value });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const toggleBadge = async (u: UserData, badgeId: string) => {
    const currentBadges = u.badges || [];
    const newBadges = currentBadges.includes(badgeId)
      ? currentBadges.filter(b => b !== badgeId)
      : [...currentBadges, badgeId];
    await updateUserField(u.uid, 'badges', newBadges);
  };

  const handleBan = async (duration: string) => {
    if (!selectedUser) return;
    
    let expiresAt: Date | null = null;
    const now = new Date();

    if (duration === '1h') expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
    else if (duration === '24h') expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    else if (duration === '7d') expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    else if (duration === 'perm') expiresAt = null;

    await updateDoc(doc(db, 'users', selectedUser.uid), {
      banned: true,
      banExpiresAt: expiresAt ? Timestamp.fromDate(expiresAt) : null
    });

    setShowBanModal(false);
    setSelectedUser(null);
  };

  const handleUnban = async (uid: string) => {
    await updateDoc(doc(db, 'users', uid), {
      banned: false,
      banExpiresAt: null
    });
  };

  const resetAllStreaks = async () => {
    if (!window.confirm('Are you sure you want to reset ALL streaks?')) return;
    try {
      const batch = writeBatch(db);
      users.forEach(u => {
        batch.update(doc(db, 'users', u.uid), { streak: 0 });
      });
      await batch.commit();
      alert('All streaks reset successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'users');
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <h2 className="text-4xl font-black tracking-tighter">Admin Dashboard</h2>
        <div className="flex flex-wrap gap-4">
          <GlassCard className="px-6 py-3 flex items-center gap-3">
            <BarChart3 size={20} className={theme.text} />
            <div>
              <p className="text-[10px] font-black uppercase opacity-50">Total Quests</p>
              <p className="text-xl font-black">{stats.totalQuests}</p>
            </div>
          </GlassCard>
          <Button onClick={resetAllStreaks} variant="secondary" className="bg-red-500/10 text-red-500 border-red-500/20">
            Reset All Streaks
          </Button>
        </div>
      </div>

      <GlassCard className="p-4 flex items-center gap-4">
        <Search size={20} className="opacity-30" />
        <input 
          type="text"
          placeholder="Search users by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bg-transparent flex-1 font-bold focus:outline-none"
        />
      </GlassCard>

      <div className="grid gap-6">
        {filteredUsers.map(u => (
          <GlassCard key={u.uid} className={cn("p-6 space-y-6", u.banned && "opacity-60")}>
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4 flex-1">
                <img src={u.photoURL} alt="" className="w-12 h-12 rounded-2xl border border-white/10" referrerPolicy="no-referrer" />
                <div>
                    <div className="flex items-center gap-2">
                      <p className="font-black">{u.displayName}</p>
                      {u.banned && <span className="px-2 py-0.5 bg-red-500 text-[8px] font-black text-white rounded-full uppercase">Banned</span>}
                      <div className="flex gap-1">
                        {u.badges?.map(b => <span key={b}><Badge type={b} /></span>)}
                      </div>
                    </div>
                  <p className="text-xs opacity-50">{u.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6">
                <div className="text-center">
                  <p className="text-[10px] font-black uppercase opacity-50">Level</p>
                  <input 
                    type="number" 
                    value={u.level ?? 0} 
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      updateUserField(u.uid, 'level', isNaN(val) ? 0 : val);
                    }}
                    className="w-12 bg-transparent text-center font-black text-lg focus:outline-none"
                  />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black uppercase opacity-50">XP</p>
                  <input 
                    type="number" 
                    value={u.xp ?? 0} 
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      updateUserField(u.uid, 'xp', isNaN(val) ? 0 : val);
                    }}
                    className="w-16 bg-transparent text-center font-black text-lg focus:outline-none"
                  />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black uppercase opacity-50">Streak</p>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-lg">{u.streak ?? 0}</span>
                    <button onClick={() => updateUserField(u.uid, 'streak', 0)} className="p-1 hover:text-red-500 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  {u.banned ? (
                    <Button onClick={() => handleUnban(u.uid)} className="px-4 py-2 text-[10px] bg-green-500/20 text-green-500 border-green-500/20">
                      Unban
                    </Button>
                  ) : (
                    <Button onClick={() => { setSelectedUser(u); setShowBanModal(true); }} className="px-4 py-2 text-[10px] bg-red-500/20 text-red-500 border-red-500/20">
                      Ban
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/5">
              <p className="text-[10px] font-black uppercase opacity-50 mb-3">Manage Badges</p>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_BADGES.map(badge => (
                  <button
                    key={badge.id}
                    onClick={() => toggleBadge(u, badge.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border",
                      u.badges?.includes(badge.id) 
                        ? "bg-white text-black border-white" 
                        : "bg-white/5 text-zinc-500 border-white/10 hover:border-white/30"
                    )}
                  >
                    {badge.label}
                  </button>
                ))}
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      <AnimatePresence>
        {showBanModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-sm bg-black/40">
            <GlassCard className="w-full max-w-sm p-8 space-y-6">
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-black tracking-tighter">Ban User</h3>
                <p className="text-sm text-zinc-400">Select ban duration for {selectedUser?.displayName}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Button onClick={() => handleBan('1h')} variant="secondary" className="text-xs">1 Hour</Button>
                <Button onClick={() => handleBan('24h')} variant="secondary" className="text-xs">24 Hours</Button>
                <Button onClick={() => handleBan('7d')} variant="secondary" className="text-xs">7 Days</Button>
                <Button onClick={() => handleBan('perm')} className="text-xs bg-red-500 text-white">Permanent</Button>
              </div>

              <Button onClick={() => setShowBanModal(false)} variant="secondary" className="w-full">Cancel</Button>
            </GlassCard>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Sub-components ---

const QuestTimer = ({ deadline }: { deadline: any }) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const date = deadline instanceof Timestamp ? deadline.toDate() : new Date(deadline);
      if (isAfter(new Date(), date)) {
        setTimeLeft('Expired');
        setIsExpired(true);
        return;
      }
      setTimeLeft(formatDistanceToNow(date, { addSuffix: true }));
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, [deadline]);

  return (
    <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10", isExpired ? "text-red-500" : "text-zinc-400")}>
      <Timer size={14} />
      <span className="text-[10px] font-black uppercase tracking-wider">{timeLeft}</span>
    </div>
  );
};

const ProofUpload = ({ questId, onComplete }: { questId: string, onComplete: () => void }) => {
  const { user, accentColor } = useApp();
  const theme = THEMES[accentColor];
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!file || !user) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `proofs/${questId}/${user.uid}_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'quests', questId, 'proofs'), {
        imageUrl: url,
        uploaderId: user.uid,
        uploaderName: user.displayName,
        votes: { approves: [], rejects: [] },
        status: 'pending',
        createdAt: serverTimestamp()
      });

      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `quests/${questId}/proofs`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative group">
        <input 
          type="file" 
          accept="image/*" 
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div className="p-10 border-2 border-dashed border-white/10 rounded-[2rem] flex flex-col items-center gap-4 group-hover:border-white/20 transition-all bg-white/5">
          {file ? (
            <div className="text-center">
              <ImageIcon size={40} className={theme.text} />
              <p className="mt-2 font-black text-sm">{file.name}</p>
            </div>
          ) : (
            <>
              <Camera size={40} className="opacity-20" />
              <p className="font-black text-sm opacity-50">Upload Proof Photo</p>
            </>
          )}
        </div>
      </div>
      {file && (
        <button 
          onClick={handleUpload}
          disabled={uploading}
          className={cn("w-full py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2", theme.bg)}
        >
          {uploading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={20} />}
          {uploading ? 'Uploading...' : 'Submit Proof'}
        </button>
      )}
    </div>
  );
};

const ProofSection = ({ quest }: { quest: Quest }) => {
  const { user, userData, accentColor, triggerFeedback } = useApp();
  const theme = THEMES[accentColor];
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [showUpload, setShowUpload] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'quests', quest.id, 'proofs'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setProofs(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Proof[]);
    });
  }, [quest.id]);

  const handleVote = async (proofId: string, type: 'approves' | 'rejects') => {
    if (!user) return;
    try {
      const proofRef = doc(db, 'quests', quest.id, 'proofs', proofId);
      const proof = proofs.find(p => p.id === proofId);
      if (!proof) return;

      const otherType = type === 'approves' ? 'rejects' : 'approves';
      const newVotes = { ...proof.votes };
      
      // Remove from other type if exists
      newVotes[otherType] = newVotes[otherType].filter(id => id !== user.uid);
      
      // Toggle current type
      if (newVotes[type].includes(user.uid)) {
        newVotes[type] = newVotes[type].filter(id => id !== user.uid);
      } else {
        newVotes[type].push(user.uid);
      }

      await updateDoc(proofRef, { votes: newVotes });

      // Check for approval (simple majority or threshold)
      if (type === 'approves' && newVotes.approves.length >= 2) {
        await updateDoc(proofRef, { status: 'approved' });
        await updateDoc(doc(db, 'quests', quest.id), { status: 'completed' });
        
        // Award XP and Streak
        const uploaderRef = doc(db, 'users', proof.uploaderId);
        await updateDoc(uploaderRef, { 
          xp: increment(quest.xp),
          weeklyXp: increment(quest.xp),
          streak: increment(1)
        });

        // Trigger feedback for the uploader if they are the current user
        if (proof.uploaderId === user.uid) {
          triggerFeedback('xp', quest.xp);
          triggerFeedback('streak');
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `quests/${quest.id}/proofs/${proofId}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h4 className="font-black text-sm uppercase tracking-widest opacity-50">Proofs</h4>
        {user?.uid === quest.creatorId && (
          <button 
            onClick={() => setShowUpload(!showUpload)}
            className={cn("p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors", theme.text)}
          >
            <Plus size={20} />
          </button>
        )}
      </div>

      {showUpload && <ProofUpload questId={quest.id} onComplete={() => setShowUpload(false)} />}

      <div className="grid gap-4">
        {proofs.map(proof => (
          <GlassCard key={proof.id} className="p-4 space-y-4">
            <img src={proof.imageUrl} alt="" className="w-full h-48 object-cover rounded-2xl" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <p className="text-xs font-black">{proof.uploaderName}</p>
                {proof.status === 'approved' && <Badge type="gold" />}
              </div>
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => handleVote(proof.id, 'approves')}
                  className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all", 
                    proof.votes.approves.includes(user?.uid || '') ? theme.bg + " text-white" : "bg-white/5 hover:bg-white/10"
                  )}
                >
                  <ThumbsUp size={14} />
                  <span className="text-xs font-black">{proof.votes.approves.length}</span>
                </button>
                <button 
                  onClick={() => handleVote(proof.id, 'rejects')}
                  className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all", 
                    proof.votes.rejects.includes(user?.uid || '') ? "bg-red-500 text-white" : "bg-white/5 hover:bg-white/10"
                  )}
                >
                  <ThumbsDown size={14} />
                  <span className="text-xs font-black">{proof.votes.rejects.length}</span>
                </button>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};

const QuestCard = ({ quest, ...props }: any) => {
  const { user, userData, accentColor, isAdmin } = useApp();
  const theme = THEMES[accentColor];
  const isCompleted = quest.status === 'completed';
  const isRejected = quest.status === 'rejected';
  const isAccepted = quest.status === 'accepted';
  const [showComments, setShowComments] = useState(false);
  const [showProofs, setShowProofs] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    if (!showComments) return;
    const q = query(collection(db, 'quests', quest.id, 'comments'), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Comment[]);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `quests/${quest.id}/comments`);
    });
  }, [showComments, quest.id]);

  const acceptQuest = async () => {
    if (!user || !userData) return;
    try {
      const questRef = doc(db, 'quests', quest.id);
      await updateDoc(questRef, { status: 'accepted' });
      
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, { 
        activeQuestIds: [...(userData.activeQuestIds || []), quest.id] 
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `quests/${quest.id}`);
    }
  };

  const handleReject = async () => {
    try {
      const questRef = doc(db, 'quests', quest.id);
      await updateDoc(questRef, { status: 'rejected' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `quests/${quest.id}`);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;
    try {
      await addDoc(collection(db, 'quests', quest.id, 'comments'), {
        questId: quest.id,
        userId: user.uid,
        userName: user.displayName,
        userPhoto: user.photoURL,
        text: newComment,
        createdAt: serverTimestamp()
      });
      setNewComment('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `quests/${quest.id}/comments`);
    }
  };

  if (isRejected && quest.creatorId !== user?.uid) return null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
    >
      <GlassCard className={cn(
        "p-8 space-y-8 transition-all",
        isCompleted && "opacity-40 grayscale-[0.5]",
        isRejected && "opacity-40 bg-red-500/5"
      )}>
        <div className="flex items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <img 
                src={quest.creatorPhoto} 
                alt="" 
                className="w-14 h-14 rounded-[1.5rem] border-2 border-white/20 shadow-xl"
                referrerPolicy="no-referrer"
              />
              <div className={cn(
                "absolute -bottom-1 -right-1 p-1 rounded-lg bg-zinc-900 border border-white/10 text-[8px]",
                theme.text
              )}>
                {quest.visibility === 'public' ? <Globe size={10} /> : quest.visibility === 'squad' ? <Users2 size={10} /> : <Lock size={10} />}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-xl leading-tight tracking-tight">{quest.title}</h3>
                {isRejected && <span className="text-[8px] font-black uppercase bg-red-500/20 text-red-500 px-2 py-1 rounded-md">Rejected</span>}
                {isAccepted && <span className={cn("text-[8px] font-black uppercase px-2 py-1 rounded-md bg-white/10", theme.text)}>Accepted</span>}
                {isCompleted && <span className="text-[8px] font-black uppercase bg-green-500/20 text-green-500 px-2 py-1 rounded-md">Completed</span>}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-[10px] text-zinc-500 font-black uppercase tracking-[0.2em]">{quest.creatorName}</p>
                <QuestTimer deadline={quest.deadline} />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {!isCompleted && !isRejected && quest.creatorId !== user?.uid && !isAccepted && (
              <button 
                onClick={handleReject}
                className="p-3 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
              >
                <XCircle size={20} />
              </button>
            )}
          </div>
        </div>

        {quest.description && (
          <p className="text-base text-zinc-400 leading-relaxed font-bold">{quest.description}</p>
        )}

        <div className="flex items-center gap-3 pt-4 border-t border-white/5">
          {quest.status === 'pending' && quest.creatorId !== user?.uid && (
            <button 
              onClick={acceptQuest}
              className={cn("flex-1 py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2", theme.bg)}
            >
              <Sword size={20} />
              Accept Quest
            </button>
          )}
          
          <button 
            onClick={() => setShowProofs(!showProofs)}
            className="flex-1 py-4 rounded-2xl bg-white/5 hover:bg-white/10 font-black text-sm flex items-center justify-center gap-2 transition-all"
          >
            <Camera size={18} />
            Proofs
          </button>

          <button 
            onClick={() => setShowComments(!showComments)}
            className="flex-1 py-4 rounded-2xl bg-white/5 hover:bg-white/10 font-black text-sm flex items-center justify-center gap-2 transition-all"
          >
            <MessageSquare size={18} />
            {comments.length}
          </button>

          {(quest.creatorId === user?.uid || isAdmin) && !isRejected && !isCompleted && (
            <button 
              onClick={handleReject}
              className="p-4 rounded-2xl bg-red-500/10 hover:bg-red-500/20 text-red-500 transition-all"
            >
              <XCircle size={20} />
            </button>
          )}
        </div>

        <AnimatePresence>
          {showProofs && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-6 border-t border-white/5">
                <ProofSection quest={quest} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showComments && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden space-y-4"
            >
                <div className="space-y-4 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                  {comments.map(comment => (
                    <div key={comment.id} className="flex gap-3 items-start">
                      <img src={comment.userPhoto} alt="" className="w-8 h-8 rounded-lg" referrerPolicy="no-referrer" />
                      <div className="flex-1 bg-white/5 rounded-2xl p-3">
                        <p className="text-[10px] font-black text-zinc-500 mb-1">{comment.userName}</p>
                        <p className="text-xs text-zinc-200">{comment.text}</p>
                      </div>
                    </div>
                  ))}
                  {comments.length === 0 && (
                    <p className="text-center py-4 text-xs text-zinc-600 font-bold italic">No comments yet. Be the first!</p>
                  )}
                </div>
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input 
                    type="text" 
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-white/30 transition-all"
                  />
                  <button type="submit" className={cn("p-2 rounded-xl text-white", theme.bg)}>
                    <Send size={16} />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>
      </motion.div>
    );
  };

const Layout = ({ children }: { children: React.ReactNode }) => {
  const { isDarkMode, accentColor, isAdmin, userData } = useApp();
  const theme = THEMES[accentColor];
  const navigate = useNavigate();
  const location = useLocation();

  const NAV_ITEMS = [
    { id: '/', icon: HomeIcon, label: 'Home' },
    { id: '/leaderboard', icon: Trophy, label: 'Ranks' },
    { id: '/create', icon: Plus, label: 'New' },
    { id: '/friends', icon: Users, label: 'Squad' },
    { id: '/profile', icon: Settings, label: 'Config' }
  ];

  // Save last tab to localStorage
  useEffect(() => {
    saveToLocalStorage('lastTab', location.pathname);
  }, [location.pathname]);

  return (
    <div className={cn(
      "min-h-screen flex flex-col transition-colors duration-500 pb-24",
      isDarkMode ? "bg-zinc-950 text-white" : "bg-slate-50 text-zinc-900"
    )}>
      {/* Background Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className={cn("absolute top-0 right-0 w-[600px] h-[600px] rounded-full blur-[150px] opacity-10", theme.bg)} />
        <div className={cn("absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full blur-[150px] opacity-10", theme.bg)} />
      </div>

      <header className="sticky top-0 z-40 p-8 backdrop-blur-2xl bg-white/5 dark:bg-black/5 border-b border-white/10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-5">
            <div className={cn("p-4 rounded-2xl shadow-2xl", theme.bg, "bg-opacity-10", theme.text)}>
              <Sword size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">SideQuests</h1>
              {userData && (
                <div className="flex items-center gap-2 mt-1">
                  <div className="h-1 w-24 bg-white/10 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(userData.xp ?? 0) % 100}%` }}
                      className={cn("h-full", theme.bg)}
                    />
                  </div>
                  <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">LVL {userData.level ?? 1}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {userData?.badges?.map(badge => (
              <div key={badge} className={cn(
                "px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border",
                badge === 'admin' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" : "bg-blue-500/10 text-blue-500 border-blue-500/20"
              )}>
                {badge}
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-2xl w-full mx-auto p-4 md:p-8">
        {children}
      </main>

      {/* Modern Mobile-First Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 h-16 backdrop-blur-xl bg-white/10 dark:bg-black/60 border-t border-white/20 dark:border-white/10 rounded-t-2xl shadow-[0_-10px_40px_rgba(0,0,0,0.3)] flex items-center justify-around px-2">
        {NAV_ITEMS.map((item) => {
          const active = location.pathname === item.id;
          return (
            <button 
              key={item.id}
              onClick={() => navigate(item.id)}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all duration-300 ease-in-out relative group",
                active ? "text-white scale-110" : "text-white/60 hover:text-white hover:scale-105",
                "active:scale-95"
              )}
            >
              <item.icon size={22} strokeWidth={active ? 3 : 2} className={cn(active && "drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]")} />
              <span className="text-[9px] font-black uppercase tracking-tight">{item.label}</span>
              
              {active && (
                <motion.div 
                  layoutId="nav-active-indicator"
                  className={cn("absolute bottom-1 w-1 h-1 rounded-full bg-white")} 
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

const BannedView = ({ expiresAt }: { expiresAt?: any }) => {
  const expiryDate = expiresAt instanceof Timestamp ? expiresAt.toDate() : expiresAt ? new Date(expiresAt) : null;
  
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-zinc-950 text-white">
      <GlassCard className="max-w-md w-full p-10 text-center space-y-6 border-red-500/20">
        <div className="w-20 h-20 bg-red-500/10 rounded-[2rem] flex items-center justify-center mx-auto text-red-500">
          <XCircle size={48} />
        </div>
        <div className="space-y-2">
          <h2 className="text-4xl font-black tracking-tighter">Access Revoked</h2>
          <p className="text-zinc-400">Your account has been suspended for violating community guidelines.</p>
        </div>
        
        {expiryDate ? (
          <div className="p-4 bg-white/5 rounded-2xl">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Ban Expires In</p>
            <p className="text-xl font-black text-white">{formatDistanceToNow(expiryDate)}</p>
          </div>
        ) : (
          <div className="p-4 bg-red-500/10 rounded-2xl">
            <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mb-1">Status</p>
            <p className="text-xl font-black text-red-500">Permanent Ban</p>
          </div>
        )}

        <Button onClick={() => signOut(auth)} variant="secondary" className="w-full">
          Sign Out
        </Button>
      </GlassCard>
    </div>
  );
};

// --- Main App Component ---

const InitialNavigator = () => {
  const navigate = useNavigate();
  const [hasNavigated, setHasNavigated] = useState(false);

  useEffect(() => {
    if (!hasNavigated) {
      const lastTab = loadFromLocalStorage('lastTab', '/');
      if (lastTab !== window.location.pathname) {
        navigate(lastTab);
      }
      setHasNavigated(true);
    }
  }, [navigate, hasNavigated]);

  return null;
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isWhitelisted, setIsWhitelisted] = useState(false);
  const [accentColor, setAccentColor] = useState(() => {
    const saved = loadFromLocalStorage('accent', 'dark');
    return THEMES[saved] ? saved : 'dark';
  });
  const [isDarkMode, setIsDarkMode] = useState(() => loadFromLocalStorage('theme', window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') === 'dark');
  const [feedback, setFeedback] = useState<{ type: 'xp' | 'level' | 'streak', amount?: number } | null>(null);

  const isAdmin = user?.email === ADMIN_EMAIL;

  // Weekly Reset Logic
  useEffect(() => {
    if (!user || !userData || !isAdmin) return; // Only admin triggers the global reset for simplicity in this demo

    const checkWeeklyReset = async () => {
      const configRef = doc(db, 'config', 'leaderboard');
      const configSnap = await getDoc(configRef);
      
      const now = new Date();
      const startOfWeekDate = startOfWeek(now, { weekStartsOn: 1 }); // Monday
      const startOfWeekStr = format(startOfWeekDate, 'yyyy-MM-dd');

      let lastResetStr = '';
      if (configSnap.exists()) {
        const lastReset = configSnap.data().lastWeeklyReset;
        lastResetStr = lastReset instanceof Timestamp ? format(lastReset.toDate(), 'yyyy-MM-dd') : lastReset;
      }

      if (lastResetStr !== startOfWeekStr) {
        console.log("Weekly Reset Triggered!");
        const batch = writeBatch(db);
        
        // Reset all users (limited to 500 in a batch)
        const usersSnap = await getDocs(collection(db, 'users'));
        usersSnap.docs.forEach(uDoc => {
          batch.update(uDoc.ref, { weeklyXp: 0 });
        });
        
        batch.set(configRef, { lastWeeklyReset: startOfWeekStr }, { merge: true });
        await batch.commit();
      }
    };

    checkWeeklyReset();
  }, [user, userData, isAdmin]);

  const triggerFeedback = (type: 'xp' | 'level' | 'streak', amount?: number) => {
    setFeedback({ type, amount });
    setTimeout(() => setFeedback(null), 2000);
    
    if (type === 'level') {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  useEffect(() => {
    // Firebase Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      try {
        if (u) {
          // --- Whitelist Check ---
          const allowed = ALLOWED_EMAILS.includes(u.email || '');
          setIsWhitelisted(allowed);
          
          if (allowed) {
            // Sync user to Firestore
            const userRef = doc(db, 'users', u.uid);
            const userSnap = await getDoc(userRef);
            const isAdminEmail = u.email === ADMIN_EMAIL;
            
            if (!userSnap.exists()) {
              const badges = [];
              if (isAdminEmail) badges.push('admin');
              if (u.email === "zizzo.benkhadir@gmail.com") badges.push('og');
              
              await setDoc(userRef, {
                uid: u.uid,
                displayName: u.displayName || 'Anonymous',
                email: u.email || '',
                photoURL: u.photoURL || '',
                friends: [], 
                lastSeen: serverTimestamp(),
                role: isAdminEmail ? 'admin' : 'beta',
                createdAt: serverTimestamp(),
                xp: isAdminEmail ? 9900 : 0, 
                weeklyXp: 0,
                level: isAdminEmail ? 100 : 1,
                badges: badges,
                streak: 0
              });
            } else {
              // Update lastSeen on login
              const updateData: any = { lastSeen: serverTimestamp() };
              // Ensure admin role is correct if email matches
              if (isAdminEmail && userSnap.data().role !== 'admin') {
                updateData.role = 'admin';
                if (!userSnap.data().badges?.includes('admin')) {
                  updateData.badges = [...(userSnap.data().badges || []), 'admin'];
                }
              }
              // Ensure weeklyXp exists
              if (userSnap.data().weeklyXp === undefined) {
                updateData.weeklyXp = 0;
              }
              await updateDoc(userRef, updateData);
            }
          }
        } else {
          setIsWhitelisted(false);
          setUserData(null);
        }
        setUser(u);
      } catch (error) {
        console.error("Auth sync error:", error);
        // We don't use handleFirestoreError here to avoid infinite loops if it fails on the user doc itself
      } finally {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // User Data Listener & Daily Login Check
  useEffect(() => {
    if (!user || !isWhitelisted) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), async (snap) => {
      if (snap.exists()) {
        const data = snap.data() as UserData;
        setUserData(data);

        // Daily Login Check & Daily Quest Generation
        const today = format(new Date(), 'yyyy-MM-dd');
        if (data.lastLoginDate !== today) {
          const updates: any = {
            lastLoginDate: today,
            xp: increment(10),
            weeklyXp: increment(10),
            streak: increment(1)
          };

          // Generate Daily Quest
          if (data.lastDailyQuestDate !== today) {
            const template = DAILY_QUEST_TEMPLATES[Math.floor(Math.random() * DAILY_QUEST_TEMPLATES.length)];
            const questRef = await addDoc(collection(db, 'quests'), {
              title: `DAILY: ${template.title}`,
              description: template.description,
              difficulty: template.difficulty,
              xp: template.xp,
              creatorId: 'system',
              creatorName: 'SideQuest System',
              status: 'accepted',
              visibility: 'private',
              isPublic: false,
              createdAt: serverTimestamp(),
              deadline: Timestamp.fromDate(addDays(new Date(), 1)),
            });
            
            updates.lastDailyQuestDate = today;
            updates.activeQuestIds = [...(data.activeQuestIds || []), questRef.id];
          }

          await updateDoc(doc(db, 'users', user.uid), updates);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });
    return unsub;
  }, [user, isWhitelisted]);

  // Level Up Detection & Badge Unlocking
  useEffect(() => {
    if (!user || !userData) return;
    const nextLevel = Math.floor(userData.xp / 100) + 1;
    
    const updates: any = {};
    
    if (nextLevel > userData.level) {
      updates.level = nextLevel;
      triggerFeedback('level', nextLevel);
    }
    
    // Badge: Top Performer (Level 10)
    if (nextLevel >= 10 && !userData.badges.includes('top')) {
      updates.badges = arrayUnion('top');
    }
    
    // Badge: Streak Master (Streak 10)
    if ((userData.streak || 0) >= 10 && !userData.badges.includes('streak')) {
      updates.badges = arrayUnion('streak');
    }

    if (Object.keys(updates).length > 0) {
      updateDoc(doc(db, 'users', user.uid), updates);
    }
  }, [userData?.xp, userData?.streak, user, userData?.level, userData?.badges]);

  // Deadline Check
  useEffect(() => {
    if (!user || !userData || !userData.activeQuestIds?.length) return;

    const checkDeadlines = async () => {
      const activeQuests = userData.activeQuestIds || [];
      for (const questId of activeQuests) {
        const questSnap = await getDoc(doc(db, 'quests', questId));
        if (questSnap.exists()) {
          const quest = questSnap.data() as Quest;
          const deadline = quest.deadline instanceof Timestamp ? quest.deadline.toDate() : new Date(quest.deadline);
          
          if (isAfter(new Date(), deadline) && quest.status !== 'completed' && quest.status !== 'expired') {
            // Quest Expired
            await updateDoc(doc(db, 'quests', questId), { status: 'expired' });
            
            const punishment = quest.difficulty === 'hard' ? -50 : quest.difficulty === 'medium' ? -25 : -10;
            
            await updateDoc(doc(db, 'users', user.uid), {
              xp: increment(punishment),
              weeklyXp: increment(punishment),
              activeQuestIds: activeQuests.filter(id => id !== questId),
              streak: 0 // Reset personal streak on failure
            });

            // Squad Pressure: Reset squad streaks if a member fails
            const squadQuery = query(collection(db, 'squads'), where('memberIds', 'array-contains', user.uid));
            const squadSnaps = await getDocs(squadQuery);
            for (const squadDoc of squadSnaps.docs) {
              await updateDoc(doc(db, 'squads', squadDoc.id), { streak: 0 });
            }
            
            // Trigger Loser Animation (handled via state in components or global toast)
            confetti({
              particleCount: 50,
              spread: 30,
              origin: { y: 0.3 },
              colors: ['#ff0000', '#000000']
            });
          }
        }
      }
    };

    checkDeadlines();
  }, [user, userData?.activeQuestIds]);

  // Online Status Heartbeat
  useEffect(() => {
    if (!user || !isWhitelisted) return;
    
    const interval = setInterval(async () => {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, { lastSeen: serverTimestamp() });
    }, 30000); // Update every 30s
    
    return () => clearInterval(interval);
  }, [user, isWhitelisted]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    saveToLocalStorage('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    saveToLocalStorage('accent', accentColor);
  }, [accentColor]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          className="text-purple-500"
        >
          <Sword size={64} />
        </motion.div>
      </div>
    );
  }

  if (userData?.banned) {
    const banExpiresAt = userData.banExpiresAt instanceof Timestamp ? userData.banExpiresAt.toDate() : userData.banExpiresAt ? new Date(userData.banExpiresAt) : null;
    if (!banExpiresAt || isAfter(banExpiresAt, new Date())) {
      return <BannedView expiresAt={userData.banExpiresAt} />;
    } else {
      // Auto-unban
      updateDoc(doc(db, 'users', user!.uid), { banned: false, banExpiresAt: null });
    }
  }

  return (
    <AppContext.Provider value={{ 
      user, 
      userData,
      isAdmin, 
      accentColor, 
      setAccentColor, 
      isDarkMode, 
      setIsDarkMode,
      triggerFeedback
    }}>
      <div className={cn(
        "min-h-screen transition-colors duration-500",
        isDarkMode ? "bg-zinc-950 text-white" : "bg-zinc-50 text-zinc-900"
      )}>
        <FeedbackOverlay feedback={feedback} />
        <Router>
        <InitialNavigator />
        <Routes>
          {!user ? (
            <Route path="*" element={<Login />} />
          ) : !isWhitelisted ? (
            <Route path="*" element={<AccessDenied />} />
          ) : (
            <>
              <Route path="/" element={<Layout><Home /></Layout>} />
              <Route path="/leaderboard" element={<Layout><Leaderboard /></Layout>} />
              <Route path="/create" element={<Layout><CreateQuest /></Layout>} />
              <Route path="/profile" element={<Layout><Profile /></Layout>} />
              <Route path="/messages" element={<Layout><Messages /></Layout>} />
              <Route path="/admin" element={isAdmin ? <Layout><AdminTab /></Layout> : <Navigate to="/" />} />
              <Route path="/friends" element={<Layout><Squad /></Layout>} />
              <Route path="*" element={<Navigate to="/" />} />
            </>
          )}
        </Routes>
      </Router>
      </div>
    </AppContext.Provider>
  );
}
