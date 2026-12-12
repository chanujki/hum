import { useRef, useState } from "react";
import {
  Activity,
  AudioLines,
  BatteryCharging,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  Ear,
  Gauge,
  Globe,
  Image,
  ImagePlus,
  Info,
  Layers,
  MapPin,
  Mic,
  RefreshCw,
  Search,
  Server,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Trash2,
  User,
  Volume2,
  Waves,
} from "lucide-react";
import {
  checkAvailableModels,
  checkBackendHealth,
  getActiveBackendBaseUrl,
  isNativeAppContext,
  normalizeBackendUrl,
  searchWeatherCities,
  setConfiguredBackendUrl,
} from "../services/api";
import type {
  AvatarPresetId,
  UserSettings,
  WallpaperPresetId,
} from "../types/humu";
import { DEFAULT_HUMU_AVATAR_SRC } from "./HumuAvatar";
import { PermissionControlPanel } from "./PermissionControlPanel";

interface SettingsScreenProps {
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  availableVoices: SpeechSynthesisVoice[];
  onRefreshWeather: () => void;
  onClearHistory: () => void;
  onClearChat: () => void;
  onTestVoice: () => void;
  onPreviewHumuVoice: (voiceId: string) => void;
  onTriggerCheckInNow: () => void;
  onOpenCamera?: () => void;
}

type SettingsTab = "all" | "permissions" | "voice_ai" | "appearance";

type EditorKey =
  | "yourName"
  | "personalMemory"
  | "personality"
  | "language"
  | "responseStyle"
  | "voice"
  | "liveVoiceModel"
  | "speechSpeed"
  | "voiceVolume"
  | "checkIn"
  | "wallpaper"
  | "avatar"
  | "clockTemp"
  | "weatherCity"
  | "backupServer"
  | "brainModel"
  | "facebook"
  | null;

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: "all", label: "সব সেটিংস" },
  { id: "permissions", label: "পারমিশন" },
  { id: "voice_ai", label: "ভয়েস ও এআই" },
  { id: "appearance", label: "থিম ও অ্যাপ" },
];

const PERSONALITY_OPTIONS: Array<{
  id: NonNullable<UserSettings["personality"]>;
  title: string;
  desc: string;
}> = [
  { id: "friendly", title: "Friendly", desc: "আন্তরিক, বন্ধুভাবাপন্ন ও সহজ কথাবার্তা" },
  { id: "sweet", title: "Sweet & Caring", desc: "নরম, মিষ্টি ও যত্নশীল কণ্ঠে কথা বলবে" },
  { id: "playful", title: "Playful", desc: "হাসিখুশি, প্রাণবন্ত ও হালকা মজার টোন" },
  { id: "professional", title: "Professional", desc: "সংক্ষিপ্ত, গুছানো ও কাজের উত্তর" },
];

const AI_DEPTH_OPTIONS: Array<{
  id: NonNullable<UserSettings["aiResponseDepth"]>;
  title: string;
  desc: string;
}> = [
  { id: "fast", title: "Fast", desc: "দ্রুত ও সংক্ষিপ্ত উত্তর" },
  { id: "balanced", title: "Balanced", desc: "স্বাভাবিক, মিষ্টি ও পরিষ্কার উত্তর" },
  { id: "deep", title: "Deep Smart", desc: "গভীর ও বিস্তারিত বিশ্লেষণসহ উত্তর" },
];

const HUMU_FEMALE_VOICES = [
  { id: "Sulafat", title: "Sulafat · Warm & Sweet", desc: "উষ্ণ, মিষ্টি ও স্বাভাবিক মেয়ের কণ্ঠ" },
  { id: "Achernar", title: "Achernar · Soft & Soothing", desc: "শান্ত, নরম ও সুরেলা কণ্ঠ" },
  { id: "Leda", title: "Leda · Youthful & Lively", desc: "উচ্ছ্বল ও সতেজ তরুণীর কণ্ঠ" },
  { id: "Aoede", title: "Aoede · Breezy & Natural", desc: "হালকা, প্রাণখোলা ঘরোয়া কণ্ঠ" },
  { id: "Despina", title: "Despina · Smooth & Polished", desc: "মসৃণ ও পরিশীলিত কণ্ঠ" },
  { id: "Callirrhoe", title: "Callirrhoe · Casual & Friendly", desc: "সহজ-সরল, হাসিখুশি টোন" },
];

const AVATAR_PRESETS: Array<{ id: AvatarPresetId; label: string; desc: string }> = [
  { id: "humu_portrait", label: "HUMU Portrait", desc: "Signature photo halo" },
  { id: "celestial_halo", label: "Celestial Halo", desc: "Purple energy ring" },
  { id: "cyber_butterfly", label: "Neon Butterfly", desc: "Violet butterfly core" },
  { id: "quantum_prism", label: "Quantum Prism", desc: "Geometric crystal" },
];

const WALLPAPER_PRESETS: Array<{ id: WallpaperPresetId; label: string; desc: string }> = [
  { id: "screenshot_bloom", label: "Neon Blossom", desc: "Sakura & purple-blue aura" },
  { id: "reference_full", label: "Reference Artwork", desc: "Original photo backdrop" },
  { id: "midnight_neon", label: "Deep Midnight", desc: "Minimal obsidian gradient" },
];

function NativeSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="min-h-[44px] min-w-[52px] flex items-center justify-end cursor-pointer shrink-0"
    >
      <span
        className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
          checked
            ? "bg-violet-500 justify-end"
            : "bg-[#1a153a] border border-purple-400/25 justify-start"
        }`}
      >
        <span
          className={`w-5 h-5 rounded-full transition-colors ${
            checked ? "bg-white" : "bg-purple-300/60"
          }`}
        />
      </span>
    </button>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 px-1 text-xs font-semibold tracking-wider text-purple-200/85">
      <Sparkles className="w-4 h-4 text-violet-300 shrink-0" />
      <span>{title}</span>
    </div>
  );
}

export function SettingsScreen({
  settings,
  setSettings,
  availableVoices,
  onRefreshWeather,
  onClearHistory,
  onClearChat,
  onTestVoice,
  onPreviewHumuVoice,
  onTriggerCheckInNow,
  onOpenCamera,
}: SettingsScreenProps) {
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const wallpaperFileRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<SettingsTab>("all");
  const [openEditor, setOpenEditor] = useState<EditorKey>(null);

  const [cityQuery, setCityQuery] = useState("");
  const [cityResults, setCityResults] = useState<
    Array<{ id: number; name: string; label: string; latitude: number; longitude: number }>
  >([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [serverDraftUrl, setServerDraftUrl] = useState(settings.backendServerUrl || "");
  const [testingServer, setTestingServer] = useState(false);
  const [serverCheckResult, setServerCheckResult] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [checkingModels, setCheckingModels] = useState(false);
  const [modelCheckReport, setModelCheckReport] = useState<{
    ok: boolean;
    brainModel: { id: string; status: string; detail: string };
    liveVoiceModel: { id: string; status: string; detail: string };
    naturalTtsModel: { id: string; status: string; detail: string };
  } | null>(null);
  const [modelCheckError, setModelCheckError] = useState<string | null>(null);

  const [updatingApp, setUpdatingApp] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);

  const toggleEditor = (key: Exclude<EditorKey, null>) => {
    setOpenEditor((prev) => (prev === key ? null : key));
  };

  const handleCheckAndApplyUpdate = async () => {
    setUpdatingApp(true);
    setUpdateMessage(null);
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          await reg.update().catch(() => undefined);
          if (reg.waiting) {
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
          }
        }
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      await checkBackendHealth().catch(() => undefined);
      setUpdateMessage("সর্বশেষ সংস্করণ লোড হচ্ছে...");
      window.setTimeout(() => {
        window.location.reload();
      }, 450);
    } catch {
      setUpdateMessage("আপডেট চেক সম্পন্ন! রিলোড করা হচ্ছে...");
      window.setTimeout(() => {
        window.location.reload();
      }, 450);
    }
  };

  const handleCheckModels = async () => {
    setCheckingModels(true);
    setModelCheckError(null);
    try {
      const report = await checkAvailableModels();
      setModelCheckReport(report);
    } catch (err) {
      setModelCheckReport(null);
      setModelCheckError(
        err instanceof Error ? err.message : "মডেল পরীক্ষা করা যায়নি।"
      );
    } finally {
      setCheckingModels(false);
    }
  };

  const handleSaveAndTestServer = async (overrideUrl?: string) => {
    const raw = overrideUrl !== undefined ? overrideUrl : serverDraftUrl;
    const trimmed = raw.trim();
    const normalized = normalizeBackendUrl(trimmed);
    if (trimmed && !normalized) {
      setServerCheckResult({
        ok: false,
        text: "সঠিক https:// বা http:// সার্ভার লিংক দিন (যেমন: https://your-app.run.app)।",
      });
      return;
    }

    setTestingServer(true);
    setServerCheckResult(null);
    try {
      await checkBackendHealth(normalized ? normalized : undefined);
      if (normalized) {
        const diag = await checkAvailableModels(normalized);
        if (diag.brainModel?.status === "error") {
          const detail = diag.brainModel.detail || "";
          const is401 =
            detail.includes("401") ||
            detail.includes("UNAUTHENTICATED") ||
            detail.includes("API key not valid") ||
            detail.includes("ACCESS_TOKEN_TYPE_UNSUPPORTED");
          throw new Error(
            is401
              ? "সার্ভার চালু আছে, তবে সার্ভারের GEMINI_API_KEY কাজ করছে না (401 Invalid Key)। Vercel Environment Variables থেকে আসল AIza... Key কোটেশন ছাড়া বসিয়ে Redeploy করুন।"
              : detail || "মডেল প্রস্তুত নয়।"
          );
        }
      }
      setConfiguredBackendUrl(normalized);
      setSettings((prev) => ({ ...prev, backendServerUrl: normalized }));
      setServerDraftUrl(normalized);
      setServerCheckResult({
        ok: true,
        text: normalized
          ? `সার্ভার সংযোগ সফল হয়েছে! (${normalized}) — চ্যাট ও ভয়েস চলবে।`
          : "বিল্ট-ইন সার্ভার সম্পূর্ণ সক্রিয় আছে — আলাদা কী বা URL ছাড়াই সব ফিচার চলবে!",
      });
    } catch (err) {
      setServerCheckResult({
        ok: false,
        text:
          err instanceof Error
            ? `সার্ভার সমস্যা: ${err.message}`
            : "সার্ভারের সাথে সংযোগ পাওয়া যায়নি। ইন্টারনেট বা সার্ভার URL পরীক্ষা করুন।",
      });
    } finally {
      setTestingServer(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSettings((prev) => ({
          ...prev,
          avatarId: "custom",
          customAvatarDataUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSettings((prev) => ({
          ...prev,
          wallpaperId: "custom",
          customWallpaperDataUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cityQuery.trim().length < 2) return;
    setSearchingCity(true);
    try {
      const results = await searchWeatherCities(cityQuery.trim());
      setCityResults(results);
    } catch {
      setCityResults([]);
    } finally {
      setSearchingCity(false);
    }
  };

  const currentPersonality =
    PERSONALITY_OPTIONS.find((p) => p.id === (settings.personality || "friendly"))
      ?.title || "Friendly";
  const currentDepth =
    AI_DEPTH_OPTIONS.find((d) => d.id === (settings.aiResponseDepth || "balanced"))
      ?.title || "Balanced";
  const currentVoice =
    HUMU_FEMALE_VOICES.find((v) => v.id === (settings.humuVoiceId || "Sulafat"))
      ?.title || "Sulafat · Warm & Sweet";
  const languageLabel =
    settings.language === "bn"
      ? "বাংলা (Always Bangla)"
      : settings.language === "en"
      ? "English"
      : "Auto (বাংলা & English)";
  const volumePercent = Math.round((settings.voiceVolume ?? 0.9) * 100);
  const keepAwake = settings.keepScreenAwake !== false;
  const autoQuotaBackup = settings.autoQuotaBackup !== false;
  const listenOnOpen = Boolean(settings.listenOnOpen);
  const wakeWordEnabled = Boolean(settings.wakeWordEnabled);
  const liveVoiceModelLabel =
    settings.liveVoiceModel === "standard"
      ? "Natural Clear Voice"
      : "Auto - always the newest";
  const brainModelLabel =
    settings.brainModel === "lite"
      ? "Quota Backup · Flash Lite"
      : "Auto - always the newest";

  const showAboutHer = activeTab === "all" || activeTab === "voice_ai";
  const showSoundsAndListening = activeTab === "all" || activeTab === "voice_ai";
  const showPermissions = activeTab === "all" || activeTab === "permissions";
  const showAppearanceAndApp = activeTab === "all" || activeTab === "appearance";

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-28 space-y-6">
      {/* Compact Category Filter Strip */}
      <div
        role="tablist"
        aria-label="Settings Categories"
        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {SETTINGS_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={selected}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-all ${
                selected
                  ? "bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 border-violet-300/60 text-white shadow-[0_6px_18px_rgba(139,92,246,0.35)]"
                  : "bg-[#0d0924]/90 border-purple-400/20 text-purple-200 hover:border-purple-400/45 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: ABOUT HER */}
      {showAboutHer && (
        <section className="space-y-2.5">
          <SectionHeading title="About Her" />
          <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
            {/* Assistant Name */}
            <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Assistant name</p>
                  <p className="text-xs text-purple-200/75 truncate">হুমাইরা (হুমু)</p>
                </div>
              </div>
              <img
                src={
                  settings.avatarId === "custom" && settings.customAvatarDataUrl
                    ? settings.customAvatarDataUrl
                    : DEFAULT_HUMU_AVATAR_SRC
                }
                alt="HUMU AI"
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover object-top border border-violet-300/60 shrink-0"
              />
            </div>

            {/* Your Name */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("yourName")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Your name</p>
                    <p className="text-xs text-purple-200/75 truncate">
                      {settings.userName || "Friend"}
                    </p>
                  </div>
                </div>
                {openEditor === "yourName" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "yourName" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 space-y-2">
                  <label htmlFor="humu-user-name" className="block text-xs text-purple-200/80">
                    হুমু আপনাকে কী নামে ডাকবে?
                  </label>
                  <input
                    id="humu-user-name"
                    type="text"
                    value={settings.userName}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, userName: e.target.value }))
                    }
                    placeholder="আপনার নাম লিখুন"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0d0924] border border-purple-400/35 text-sm text-white focus:outline-none focus:border-violet-400"
                  />
                </div>
              )}
            </div>

            {/* Personal Memory */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("personalMemory")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <BrainCircuit className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Personal memory</p>
                    <p className="text-xs text-purple-200/75 truncate">
                      {settings.personalMemory?.trim() || "হুমু আপনার পছন্দ ও অভ্যাস মনে রাখবে"}
                    </p>
                  </div>
                </div>
                {openEditor === "personalMemory" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "personalMemory" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 space-y-2">
                  <label htmlFor="humu-personal-memory" className="block text-xs text-purple-200/80">
                    হুমাইরাকে কী কী মনে রাখতে বলবেন? (যেমন: আমার পছন্দ, রুটিন, লক্ষ্য)
                  </label>
                  <textarea
                    id="humu-personal-memory"
                    rows={3}
                    value={settings.personalMemory || ""}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, personalMemory: e.target.value }))
                    }
                    placeholder="যেমন: আমি ফুটবল ভালোবাসি, প্রতিদিন রাতে পড়াশোনা করি, আমাকে রিকু বলে ডেকো..."
                    className="w-full p-3 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs sm:text-sm text-white focus:outline-none focus:border-violet-400"
                  />
                </div>
              )}
            </div>

            {/* Personality */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("personality")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Smile className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Personality</p>
                    <p className="text-xs text-purple-200/75 truncate">{currentPersonality}</p>
                  </div>
                </div>
                {openEditor === "personality" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "personality" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PERSONALITY_OPTIONS.map((opt) => {
                    const selected = (settings.personality || "friendly") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((p) => ({ ...p, personality: opt.id }))
                        }
                        className={`min-h-[48px] p-3 rounded-xl text-left border cursor-pointer transition-colors ${
                          selected
                            ? "bg-violet-500/25 border-violet-300/75 text-white"
                            : "bg-[#0d0924] border-purple-400/20 text-purple-100 hover:border-purple-400/45"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold">{opt.title}</span>
                          {selected && <Check className="w-4 h-4 text-violet-200 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-purple-200/75 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Language */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("language")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Language</p>
                    <p className="text-xs text-purple-200/75 truncate">{languageLabel}</p>
                  </div>
                </div>
                {openEditor === "language" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "language" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-purple-200/80 mb-1">
                      উত্তরের ভাষা (Reply Language)
                    </label>
                    <select
                      value={settings.language}
                      onChange={(e) => {
                        const nextLang = e.target.value as "auto" | "en" | "bn";
                        setSettings((p) => ({
                          ...p,
                          language: nextLang,
                          speechLang:
                            nextLang === "bn"
                              ? "bn-BD"
                              : nextLang === "en"
                              ? "en-US"
                              : p.speechLang || "bn-BD",
                        }));
                      }}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs sm:text-sm text-white"
                    >
                      <option value="auto">Auto (বাংলা & English)</option>
                      <option value="bn">বাংলা (Always Bangla)</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-purple-200/80 mb-1">
                      কথা বোঝার ভাষা (Mic Input)
                    </label>
                    <select
                      value={settings.speechLang || "bn-BD"}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          speechLang: e.target.value as "bn-BD" | "en-US",
                        }))
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs sm:text-sm text-white"
                    >
                      <option value="bn-BD">বাংলা (Bangladesh / India)</option>
                      <option value="en-US">English (US)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Response Style */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("responseStyle")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <SlidersHorizontal className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Response style</p>
                    <p className="text-xs text-purple-200/75 truncate">{currentDepth}</p>
                  </div>
                </div>
                {openEditor === "responseStyle" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "responseStyle" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {AI_DEPTH_OPTIONS.map((opt) => {
                    const active = (settings.aiResponseDepth || "balanced") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((p) => ({ ...p, aiResponseDepth: opt.id }))
                        }
                        className={`min-h-[48px] p-3 rounded-xl text-left border cursor-pointer transition-colors ${
                          active
                            ? "bg-violet-500/25 border-violet-300/75 text-white"
                            : "bg-[#0d0924] border-purple-400/20 text-purple-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold">{opt.title}</span>
                          {active && <Check className="w-4 h-4 text-violet-200 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-purple-200/75 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: HOW SHE SOUNDS */}
      {showSoundsAndListening && (
        <section className="space-y-2.5">
          <SectionHeading title="How She Sounds" />
          <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
            {/* Voice */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("voice")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <AudioLines className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Voice</p>
                    <p className="text-xs text-purple-200/75 truncate">{currentVoice}</p>
                  </div>
                </div>
                {openEditor === "voice" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "voice" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-purple-200/80">
                      হুমাইরার স্বাভাবিক মেয়ের কণ্ঠ বাছাই ও প্রিভিউ করুন
                    </span>
                    <button
                      type="button"
                      onClick={onTestVoice}
                      className="min-h-[38px] px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      কণ্ঠ টেস্ট
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {HUMU_FEMALE_VOICES.map((voice) => {
                      const isSelected = (settings.humuVoiceId || "Sulafat") === voice.id;
                      return (
                        <div
                          key={voice.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                            isSelected
                              ? "bg-violet-500/25 border-violet-300/75"
                              : "bg-[#0d0924] border-purple-400/20"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSettings((p) => ({
                                ...p,
                                humuVoiceId: voice.id,
                                selectedVoiceName: "",
                              }))
                            }
                            className="text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <p className="text-xs font-bold text-white truncate">{voice.title}</p>
                            <p className="text-[11px] text-purple-200/70 truncate">{voice.desc}</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSettings((p) => ({
                                ...p,
                                humuVoiceId: voice.id,
                                selectedVoiceName: "",
                              }));
                              onPreviewHumuVoice(voice.id);
                            }}
                            className="min-h-[36px] px-3 rounded-lg bg-sky-500/20 border border-sky-400/35 text-[11px] font-semibold text-sky-100 cursor-pointer shrink-0"
                          >
                            শুনুন
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div>
                    <label className="block text-xs text-purple-200/80 mb-1">
                      অফলাইন ব্যাকআপ ভয়েস (যদি ডিভাইস স্পিচ চান)
                    </label>
                    <select
                      value={settings.selectedVoiceName}
                      onChange={(e) =>
                        setSettings((p) => ({ ...p, selectedVoiceName: e.target.value }))
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0d0924] border border-purple-400/30 text-xs text-white"
                    >
                      <option value="">Humaira Natural Voice (Recommended)</option>
                      {availableVoices.map((v, idx) => (
                        <option key={`${v.voiceURI}-${v.name}-${idx}`} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Human-like voice in chat */}
            <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Waves className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Human-like voice in chat</p>
                  <p className="text-xs text-purple-200/75 leading-snug">
                    {settings.autoSpeakReplies
                      ? "On - natural voice for replies"
                      : "Off - silent text replies"}
                  </p>
                </div>
              </div>
              <NativeSwitch
                checked={settings.autoSpeakReplies}
                label="Human-like voice in chat"
                onToggle={() =>
                  setSettings((p) => ({ ...p, autoSpeakReplies: !p.autoSpeakReplies }))
                }
              />
            </div>

            {/* Live voice model */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("liveVoiceModel")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Live voice model</p>
                    <p className="text-xs text-purple-200/75 truncate">{liveVoiceModelLabel}</p>
                  </div>
                </div>
                {openEditor === "liveVoiceModel" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "liveVoiceModel" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: "auto" as const,
                      title: "Auto - always the newest",
                      desc: "সর্বশেষ Gemini Live ভয়েস স্ট্রিমিং ব্যবহার করবে",
                    },
                    {
                      id: "standard" as const,
                      title: "Natural Clear Voice",
                      desc: "স্থিতিশীল ও পরিষ্কার মেয়ের কণ্ঠ অগ্রাধিকার দেবে",
                    },
                  ].map((opt) => {
                    const selected = (settings.liveVoiceModel || "auto") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((p) => ({ ...p, liveVoiceModel: opt.id }))
                        }
                        className={`min-h-[48px] p-3 rounded-xl text-left border cursor-pointer ${
                          selected
                            ? "bg-violet-500/25 border-violet-300/75 text-white"
                            : "bg-[#0d0924] border-purple-400/20 text-purple-100"
                        }`}
                      >
                        <p className="text-xs sm:text-sm font-bold">{opt.title}</p>
                        <p className="text-[11px] text-purple-200/75 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Speech speed */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("speechSpeed")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Gauge className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Speech speed</p>
                    <p className="text-xs text-purple-200/75 font-mono-num">
                      {settings.voiceRate.toFixed(2)}x
                    </p>
                  </div>
                </div>
                {openEditor === "speechSpeed" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "speechSpeed" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 space-y-2">
                  <div className="flex justify-between text-xs text-purple-200">
                    <span>কথা বলার গতি (0.70x – 1.40x)</span>
                    <span className="font-mono-num font-bold text-white">
                      {settings.voiceRate.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.4"
                    step="0.05"
                    value={settings.voiceRate}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, voiceRate: Number(e.target.value) }))
                    }
                    className="w-full accent-violet-400"
                  />
                </div>
              )}
            </div>

            {/* Voice volume */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("voiceVolume")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Volume2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Voice volume</p>
                    <p className="text-xs text-purple-200/75 font-mono-num">
                      {volumePercent}%
                    </p>
                  </div>
                </div>
                {openEditor === "voiceVolume" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "voiceVolume" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 space-y-2">
                  <div className="flex justify-between text-xs text-purple-200">
                    <span>হুমাইরার কথার আওয়াজ (10% – 100%)</span>
                    <span className="font-mono-num font-bold text-white">
                      {volumePercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.05"
                    value={settings.voiceVolume ?? 0.9}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, voiceVolume: Number(e.target.value) }))
                    }
                    className="w-full accent-violet-400"
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: LISTENING */}
      {showSoundsAndListening && (
        <section className="space-y-2.5">
          <SectionHeading title="Listening" />
          <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
            {/* Listen when the app opens */}
            <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Ear className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Listen when the app opens</p>
                  <p className="text-xs text-purple-200/75 leading-snug">
                    অ্যাপ খোলার সাথে সাথে মাইক্রোফোন দিয়ে শুনতে শুরু করবে
                  </p>
                </div>
              </div>
              <NativeSwitch
                checked={listenOnOpen}
                label="Listen when the app opens"
                onToggle={() =>
                  setSettings((p) => ({ ...p, listenOnOpen: !listenOnOpen }))
                }
              />
            </div>

            {/* Hey Humu Wake Word */}
            <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Mic className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Hey Humu</p>
                  <p className="text-xs text-purple-200/75 leading-snug">
                    হুমু বা Hey Humu বললে লুপে জেগে উঠে উত্তর দেবে
                  </p>
                </div>
              </div>
              <NativeSwitch
                checked={wakeWordEnabled}
                label="Hey Humu wake word"
                onToggle={() =>
                  setSettings((p) => ({ ...p, wakeWordEnabled: !wakeWordEnabled }))
                }
              />
            </div>

            {/* 24/7 Always-On Voice Loop */}
            <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Activity className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">24/7 Always-on voice loop</p>
                  <p className="text-xs text-purple-200/75 leading-snug">
                    উত্তর বলা শেষ হলে নিজেই আবার পরের কথা শুনবে
                  </p>
                </div>
              </div>
              <NativeSwitch
                checked={Boolean(settings.alwaysOnMode)}
                label="24/7 Always-on voice loop"
                onToggle={() =>
                  setSettings((p) => ({ ...p, alwaysOnMode: !p.alwaysOnMode }))
                }
              />
            </div>

            {/* Keep screen awake */}
            <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <BatteryCharging className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Keep running &amp; screen awake</p>
                  <p className="text-xs text-purple-200/75 leading-snug">
                    {keepAwake ? "On - লাইভ কলের সময় স্ক্রিন অফ হবে না" : "Off - স্বাভাবিক টাইমআউট"}
                  </p>
                </div>
              </div>
              <NativeSwitch
                checked={keepAwake}
                label="Keep running & screen awake"
                onToggle={() =>
                  setSettings((p) => ({ ...p, keepScreenAwake: !keepAwake }))
                }
              />
            </div>

            {/* Proactive Check-Ins */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("checkIn")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Proactive check-ins</p>
                    <p className="text-xs text-purple-200/75 truncate">
                      {settings.proactiveCheckInMinutes > 0
                        ? `প্রতি ${settings.proactiveCheckInMinutes} মিনিট পর খোঁজ নেবে`
                        : "বন্ধ"}
                    </p>
                  </div>
                </div>
                {openEditor === "checkIn" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "checkIn" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={settings.proactiveCheckInMinutes}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        proactiveCheckInMinutes: Number(e.target.value),
                      }))
                    }
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs sm:text-sm text-white"
                  >
                    <option value={0}>বন্ধ</option>
                    <option value={5}>৫ মিনিট</option>
                    <option value={15}>১৫ মিনিট</option>
                    <option value={30}>৩০ মিনিট</option>
                    <option value={60}>১ ঘণ্টা</option>
                  </select>
                  <button
                    type="button"
                    onClick={onTriggerCheckInNow}
                    className="min-h-[44px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    এখনই খোঁজ নিন
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: PHONE CONTROL & ALL PERMISSIONS */}
      {showPermissions && (
        <PermissionControlPanel
          settings={settings}
          setSettings={setSettings}
          onRefreshWeather={onRefreshWeather}
          onOpenCameraScreen={onOpenCamera}
        />
      )}

      {/* SECTION 5: APPEARANCE, TIME & WEATHER */}
      {showAppearanceAndApp && (
        <section className="space-y-2.5">
          <SectionHeading title="Appearance, Time & Weather" />
          <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
            {/* Wallpaper */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("wallpaper")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Image className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Wallpaper &amp; AI Avatar</p>
                    <p className="text-xs text-purple-200/75 truncate">
                      {WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaperId)?.label ||
                        "Custom"}
                      {" · "}
                      {AVATAR_PRESETS.find((a) => a.id === settings.avatarId)?.label || "Custom"}
                    </p>
                  </div>
                </div>
                {openEditor === "wallpaper" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "wallpaper" && (
                <div className="px-4 pb-4 pt-3 bg-[#070518]/80 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-purple-100">Wallpaper</span>
                      <input
                        ref={wallpaperFileRef}
                        type="file"
                        accept="image/*"
                        onChange={handleWallpaperUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => wallpaperFileRef.current?.click()}
                        className="min-h-[38px] px-3 rounded-xl bg-sky-500/20 border border-sky-400/40 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>ওয়ালপেপার আপলোড</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {WALLPAPER_PRESETS.map((wp) => {
                        const active = settings.wallpaperId === wp.id;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() =>
                              setSettings((prev) => ({ ...prev, wallpaperId: wp.id }))
                            }
                            className={`p-3 rounded-xl text-left border cursor-pointer ${
                              active
                                ? "bg-violet-500/25 border-violet-300/75"
                                : "bg-[#0d0924] border-purple-400/20"
                            }`}
                          >
                            <p className="text-xs font-bold text-white">{wp.label}</p>
                            <p className="text-[11px] text-purple-200/70 mt-0.5">{wp.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-purple-400/15">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-purple-100">AI Avatar</span>
                      <input
                        ref={avatarFileRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => avatarFileRef.current?.click()}
                        className="min-h-[38px] px-3 rounded-xl bg-violet-500/25 border border-violet-400/45 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>অ্যাভাটার আপলোড</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {AVATAR_PRESETS.map((preset) => {
                        const active = settings.avatarId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              setSettings((prev) => ({ ...prev, avatarId: preset.id }))
                            }
                            className={`p-3 rounded-xl text-left border cursor-pointer ${
                              active
                                ? "bg-violet-500/25 border-violet-300/75"
                                : "bg-[#0d0924] border-purple-400/20"
                            }`}
                          >
                            <p className="text-xs font-bold text-white">{preset.label}</p>
                            <p className="text-[11px] text-purple-200/70 mt-0.5">{preset.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Clock & Temperature */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("clockTemp")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Clock &amp; Temperature</p>
                    <p className="text-xs text-purple-200/75">
                      {settings.clock24h ? "24h" : "12h"} · °{settings.tempUnit}
                    </p>
                  </div>
                </div>
                {openEditor === "clockTemp" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "clockTemp" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#0d0924] border border-purple-400/20">
                    <span className="text-xs font-semibold text-white">Clock Format</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSettings((p) => ({ ...p, clock24h: false }))}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          !settings.clock24h ? "bg-violet-600 text-white" : "text-purple-300"
                        }`}
                      >
                        12h
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettings((p) => ({ ...p, clock24h: true }))}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          settings.clock24h ? "bg-violet-600 text-white" : "text-purple-300"
                        }`}
                      >
                        24h
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#0d0924] border border-purple-400/20">
                    <span className="text-xs font-semibold text-white">Temperature</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSettings((p) => ({ ...p, tempUnit: "C" }))}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          settings.tempUnit === "C" ? "bg-violet-600 text-white" : "text-purple-300"
                        }`}
                      >
                        °C
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettings((p) => ({ ...p, tempUnit: "F" }))}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          settings.tempUnit === "F" ? "bg-violet-600 text-white" : "text-purple-300"
                        }`}
                      >
                        °F
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Weather City */}
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("weatherCity")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Weather city</p>
                    <p className="text-xs text-purple-200/75 truncate">
                      {settings.manualWeatherCity
                        ? settings.manualWeatherCity.label
                        : "স্বয়ংক্রিয় (GPS / IP Location)"}
                    </p>
                  </div>
                </div>
                {openEditor === "weatherCity" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "weatherCity" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 space-y-2.5">
                  <form onSubmit={handleCitySearch} className="flex gap-2">
                    <input
                      type="text"
                      value={cityQuery}
                      onChange={(e) => setCityQuery(e.target.value)}
                      placeholder="শহর খুঁজুন (যেমন: Rajshahi, Puthia, Dhaka)..."
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs sm:text-sm text-white focus:outline-none focus:border-violet-400"
                    />
                    <button
                      type="submit"
                      disabled={searchingCity}
                      className="min-h-[44px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Search className="w-4 h-4" />
                      <span>{searchingCity ? "..." : "খুঁজুন"}</span>
                    </button>
                  </form>

                  {settings.manualWeatherCity && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettings((p) => ({ ...p, manualWeatherCity: null }));
                        window.setTimeout(onRefreshWeather, 100);
                      }}
                      className="text-xs text-sky-300 underline cursor-pointer"
                    >
                      স্বয়ংক্রিয় GPS লোকেশনে ফিরে যান
                    </button>
                  )}

                  {cityResults.length > 0 && (
                    <div className="rounded-xl bg-[#0d0924] border border-purple-400/30 divide-y divide-purple-500/20 overflow-hidden">
                      {cityResults.map((city) => (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => {
                            setSettings((p) => ({
                              ...p,
                              manualWeatherCity: {
                                label: city.label,
                                latitude: city.latitude,
                                longitude: city.longitude,
                              },
                            }));
                            setCityResults([]);
                            setCityQuery("");
                            window.setTimeout(onRefreshWeather, 100);
                          }}
                          className="w-full min-h-[44px] px-3.5 text-left text-xs sm:text-sm text-purple-100 hover:bg-purple-600/20 cursor-pointer"
                        >
                          {city.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Clear Saved Data */}
            <div className="min-h-[64px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Clear chat &amp; history</p>
                  <p className="text-xs text-purple-200/75">সেভ থাকা চ্যাট ও হিস্ট্রি মুছে ফেলুন</p>
                </div>
              </div>
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs font-semibold text-rose-200 cursor-pointer"
                >
                  মুছুন
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearChat();
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    হ্যাঁ, মুছুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-800 text-slate-200 text-xs cursor-pointer"
                  >
                    বাতিল
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 6: CONNECTIONS & QUOTA BACKUP (Zero API Key Inputs - Server Proxied) */}
      {showAppearanceAndApp && (
        <section className="space-y-2.5">
          <SectionHeading title="Connections & Quota Backup" />
          <p className="px-1 text-xs text-purple-200/75 leading-relaxed">
            নিরাপত্তার জন্য API Key সার্ভারের ভেতরেই সুরক্ষিত থাকে—তাই চ্যাট ও লাইভ ভয়েস চালাতে কোনো কী বসাতে হয় না। লিমিট পূর্ণ হলে ব্যাকআপ মডেল স্বয়ংক্রিয়ভাবে চালু হয়।
          </p>

          <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
            <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Cpu className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Auto quota backup</p>
                  <p className="text-xs text-purple-200/75 leading-snug">
                    {autoQuotaBackup
                      ? "On · লিমিট শেষ হলে ব্যাকআপ মডেলে সুইচ করবে"
                      : "Off · শুধুমাত্র প্রাইমারি মডেল"}
                  </p>
                </div>
              </div>
              <NativeSwitch
                checked={autoQuotaBackup}
                label="Auto quota backup"
                onToggle={() =>
                  setSettings((p) => ({ ...p, autoQuotaBackup: !autoQuotaBackup }))
                }
              />
            </div>

            <div>
              <button
                type="button"
                onClick={() => toggleEditor("backupServer")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Server className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Hosted backup server (APK)</p>
                    <p className="text-xs text-purple-200/75 truncate">
                      {settings.backendServerUrl ||
                        getActiveBackendBaseUrl() ||
                        (isNativeAppContext()
                          ? "APK Mode · সার্ভার লিংক দিন"
                          : "Built-in Cloud Server · Ready")}
                    </p>
                  </div>
                </div>
                {openEditor === "backupServer" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "backupServer" && (
                <div className="px-4 pb-4 pt-3 bg-[#070518]/80 space-y-3">
                  <p className="text-[11px] text-purple-200/75 leading-relaxed">
                    ফোনের APK চালাতে অ্যাপটি Publish করে পাওয়া URL-টি এখানে বসিয়ে Save করুন (অথবা GitHub Variables-এ <span className="text-white font-semibold">API_BASE_URL</span> হিসেবে সেট করুন)।
                  </p>
                  <input
                    id="humu-backend-url"
                    type="url"
                    value={serverDraftUrl}
                    onChange={(e) => setServerDraftUrl(e.target.value)}
                    placeholder="https://your-published-app.run.app"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs sm:text-sm text-white placeholder:text-purple-200/45 focus:outline-none focus:border-violet-400"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={testingServer}
                      onClick={() => handleSaveAndTestServer()}
                      className="min-h-[44px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {testingServer ? "পরীক্ষা হচ্ছে..." : "Save & test server"}
                    </button>
                    <button
                      type="button"
                      disabled={testingServer}
                      onClick={() => handleSaveAndTestServer("")}
                      className="min-h-[44px] px-4 rounded-xl bg-white/[0.04] border border-purple-400/30 text-violet-200 text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      {settings.backendServerUrl ? "বিল্ট-ইন সার্ভারে ফিরুন" : "বিল্ট-ইন সার্ভার চেক"}
                    </button>
                  </div>
                  {serverCheckResult && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                        serverCheckResult.ok
                          ? "bg-emerald-500/12 border-emerald-400/35 text-emerald-100"
                          : "bg-rose-500/12 border-rose-400/35 text-rose-100"
                      }`}
                    >
                      {serverCheckResult.text}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 7: ADVANCED */}
      {(showSoundsAndListening || showAppearanceAndApp) && (
        <section className="space-y-2.5">
          <SectionHeading title="Advanced" />
          <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
            <div>
              <button
                type="button"
                onClick={() => toggleEditor("brainModel")}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <BrainCircuit className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Brain model</p>
                    <p className="text-xs text-purple-200/75 truncate">{brainModelLabel}</p>
                  </div>
                </div>
                {openEditor === "brainModel" ? (
                  <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
                )}
              </button>
              {openEditor === "brainModel" && (
                <div className="px-4 pb-4 pt-2 bg-[#070518]/80 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: "auto" as const,
                      title: "Auto - always the newest",
                      desc: "Gemini 4 Hydrogen + স্বয়ংক্রিয় ব্যাকআপ",
                    },
                    {
                      id: "lite" as const,
                      title: "Quota Backup · Flash Lite",
                      desc: "কম ডাটা ও বেশি কোটা সাশ্রয়ী দ্রুত মডেল",
                    },
                  ].map((opt) => {
                    const selected = (settings.brainModel || "auto") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((p) => ({ ...p, brainModel: opt.id }))
                        }
                        className={`min-h-[48px] p-3 rounded-xl text-left border cursor-pointer ${
                          selected
                            ? "bg-violet-500/25 border-violet-300/75 text-white"
                            : "bg-[#0d0924] border-purple-400/20 text-purple-100"
                        }`}
                      >
                        <p className="text-xs sm:text-sm font-bold">{opt.title}</p>
                        <p className="text-[11px] text-purple-200/75 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={checkingModels}
            onClick={handleCheckModels}
            className="w-full min-h-[50px] px-5 rounded-full bg-[#0d0924]/92 hover:bg-white/[0.06] border border-purple-400/35 text-sm font-semibold text-violet-200 cursor-pointer transition-colors disabled:opacity-60"
          >
            {checkingModels
              ? "মডেল ও ভয়েস পরীক্ষা হচ্ছে..."
              : "Check live and natural voice models"}
          </button>

          {modelCheckError && (
            <div className="rounded-2xl px-4 py-3 bg-rose-500/12 border border-rose-400/35 text-xs text-rose-100">
              {modelCheckError}
            </div>
          )}

          {modelCheckReport && (
            <div className="rounded-2xl p-4 bg-[#0d0924]/92 border border-purple-400/25 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">Brain ({modelCheckReport.brainModel.id})</span>
                <span
                  className={
                    modelCheckReport.brainModel.status === "error"
                      ? "text-rose-300 font-semibold"
                      : "text-emerald-300 font-semibold"
                  }
                >
                  {modelCheckReport.brainModel.status === "ready"
                    ? "Ready"
                    : modelCheckReport.brainModel.status === "fallback"
                    ? "Backup Active"
                    : "Issue"}
                </span>
              </div>
              <p className="text-purple-200/75">{modelCheckReport.brainModel.detail}</p>

              <div className="pt-2 border-t border-purple-400/15 flex items-center justify-between gap-2">
                <span className="font-semibold text-white">
                  Live Voice ({modelCheckReport.liveVoiceModel.id})
                </span>
                <span
                  className={
                    modelCheckReport.liveVoiceModel.status === "ready"
                      ? "text-emerald-300 font-semibold"
                      : "text-rose-300 font-semibold"
                  }
                >
                  {modelCheckReport.liveVoiceModel.status === "ready" ? "Ready" : "Issue"}
                </span>
              </div>
              <p className="text-purple-200/75">{modelCheckReport.liveVoiceModel.detail}</p>

              <div className="pt-2 border-t border-purple-400/15 flex items-center justify-between gap-2">
                <span className="font-semibold text-white">
                  Natural Voice ({modelCheckReport.naturalTtsModel.id})
                </span>
                <span
                  className={
                    modelCheckReport.naturalTtsModel.status === "ready"
                      ? "text-emerald-300 font-semibold"
                      : "text-rose-300 font-semibold"
                  }
                >
                  {modelCheckReport.naturalTtsModel.status === "ready" ? "Ready" : "Issue"}
                </span>
              </div>
              <p className="text-purple-200/75">{modelCheckReport.naturalTtsModel.detail}</p>
            </div>
          )}
        </section>
      )}

      {/* SECTION 8: ABOUT & FOOTER */}
      <section className="space-y-2.5">
        <SectionHeading title="About" />
        <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
          {/* Version & Check Update */}
          <button
            type="button"
            disabled={updatingApp}
            onClick={handleCheckAndApplyUpdate}
            className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors disabled:opacity-60"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                <RefreshCw className={`w-5 h-5 ${updatingApp ? "animate-spin" : ""}`} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Version 1.2.0</p>
                <p className="text-xs text-purple-200/75 truncate">
                  {updateMessage || (updatingApp ? "আপডেট চেক হচ্ছে..." : "Tap to check for updates")}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
          </button>

          {/* Owner Facebook */}
          <div>
            <button
              type="button"
              onClick={() => toggleEditor("facebook")}
              className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                  <Info className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Facebook · Owner Profile</p>
                  <p className="text-xs text-purple-200/75 truncate">
                    {settings.ownerFacebookUrl?.trim() || "রাকিব মাহমুদের ফেসবুক লিংক যোগ করুন"}
                  </p>
                </div>
              </div>
              {openEditor === "facebook" ? (
                <ChevronDown className="w-5 h-5 text-violet-300 shrink-0" />
              ) : (
                <ChevronRight className="w-5 h-5 text-purple-200/70 shrink-0" />
              )}
            </button>
            {openEditor === "facebook" && (
              <div className="px-4 pb-4 pt-2 bg-[#070518]/80 space-y-2.5">
                <label htmlFor="humu-owner-fb" className="block text-xs text-purple-200/80">
                  রাকিব মাহমুদের ফেসবুক প্রোফাইল লিংক বা ইউজারনেম
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="humu-owner-fb"
                    type="text"
                    value={settings.ownerFacebookUrl || ""}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        ownerFacebookUrl: e.target.value,
                      }))
                    }
                    placeholder="https://facebook.com/your.id অথবা username"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs sm:text-sm text-white focus:outline-none focus:border-violet-400"
                  />
                  {settings.ownerFacebookUrl?.trim() && (
                    <a
                      href={
                        settings.ownerFacebookUrl.trim().startsWith("http")
                          ? settings.ownerFacebookUrl.trim()
                          : `https://www.facebook.com/${settings.ownerFacebookUrl
                              .trim()
                              .replace(/^@/, "")}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 rounded-xl bg-sky-500/20 border border-sky-400/45 text-sky-100 text-xs font-semibold flex items-center justify-center shrink-0"
                    >
                      Open Facebook
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-xs sm:text-sm font-medium text-violet-300/90 pt-3 pb-2">
          Made by Rakib Mahmud · Bangladesh
        </p>
      </section>
    </div>
  );
}
