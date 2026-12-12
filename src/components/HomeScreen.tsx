import { useState, type FormEvent } from "react";
import {
  AlarmClock,
  Camera,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Cpu,
  Grid2x2,
  MapPin,
  MessageSquareText,
  Mic,
  RefreshCw,
  Send,
  Sparkles,
  StickyNote,
  Sun,
  X,
} from "lucide-react";
import type {
  AlarmItem,
  AppScreen,
  AssistantState,
  UserSettings,
  WeatherData,
} from "../types/humu";
import { HumuAvatar } from "./HumuAvatar";
import { LiveListeningBar } from "./LiveListeningBar";

interface HomeScreenProps {
  settings: UserSettings;
  formattedTime: string;
  formattedDate: string;
  weather: WeatherData | null;
  displayTemp: string | null;
  weatherLoading: boolean;
  weatherError: string | null;
  onRefreshWeather: () => void;
  assistantState: AssistantState;
  audioLevels: number[];
  interimTranscript: string;
  lastReplyPreview?: string;
  micError?: string | null;
  alarms: AlarmItem[];
  onToggleAlarm: (id: string) => void;
  onRemoveAlarm: (id: string) => void;
  onChangeSpeechLang: (lang: "bn-BD" | "en-US") => void;
  onToggleAlwaysOn: () => void;
  onNavigate: (screen: AppScreen) => void;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onAvatarTap: () => void;
  onQuickAsk: (text: string) => void;
  onOpenPermissions?: () => void;
  onOpenApiConnection?: () => void;
  pendingNotesCount?: number;
  onDailyBriefing?: () => void;
  briefingLoading?: boolean;
}

function WeatherIcon({ icon }: { icon?: string }) {
  switch (icon) {
    case "sun":
      return <Sun className="w-4 h-4 text-amber-300" />;
    case "sun-cloud":
    case "cloud-sun":
      return <CloudSun className="w-4 h-4 text-sky-300" />;
    case "cloud":
      return <Cloud className="w-4 h-4 text-slate-300" />;
    case "fog":
      return <CloudFog className="w-4 h-4 text-slate-300" />;
    case "drizzle":
      return <CloudDrizzle className="w-4 h-4 text-sky-300" />;
    case "rain":
      return <CloudRain className="w-4 h-4 text-sky-400" />;
    case "snow":
      return <CloudSnow className="w-4 h-4 text-cyan-200" />;
    case "storm":
      return <CloudLightning className="w-4 h-4 text-violet-300" />;
    default:
      return <CloudSun className="w-4 h-4 text-sky-300" />;
  }
}

export function HomeScreen({
  settings,
  formattedTime,
  formattedDate,
  weather,
  displayTemp,
  weatherLoading,
  weatherError,
  onRefreshWeather,
  assistantState,
  audioLevels,
  interimTranscript,
  lastReplyPreview,
  micError,
  alarms,
  onToggleAlarm,
  onRemoveAlarm,
  onChangeSpeechLang,
  onToggleAlwaysOn,
  onNavigate,
  onToggleListening,
  onStopSpeaking,
  onAvatarTap,
  onQuickAsk,
  onOpenPermissions,
  onOpenApiConnection,
  pendingNotesCount = 0,
  onDailyBriefing,
  briefingLoading = false,
}: HomeScreenProps) {
  const [quickInput, setQuickInput] = useState("");
  const activeAlarms = alarms.filter((a) => a.enabled);

  const hour = new Date().getHours();
  const timeGreeting =
    hour >= 5 && hour < 12
      ? "শুভ সকাল"
      : hour >= 12 && hour < 17
      ? "শুভ দুপুর"
      : hour >= 17 && hour < 20
      ? "শুভ সন্ধ্যা"
      : "শুভ রাত্রি";

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = quickInput.trim();
    if (!text) return;
    setQuickInput("");
    onQuickAsk(text);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 pt-3 pb-28">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
        {/* Left Column: Sleek Avatar Stage + Greeting & Weather Card */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Central Sleek Voice Avatar Stage */}
          <section
            aria-label="HUMU AI Voice Stage"
            className="flex flex-col items-center justify-center pt-1 pb-2"
          >
            <HumuAvatar
              avatarId={settings.avatarId}
              customAvatarDataUrl={settings.customAvatarDataUrl}
              state={assistantState}
              size="lg"
              onClick={onAvatarTap}
            />

            <button
              type="button"
              onClick={onAvatarTap}
              className="mt-2.5 min-h-[40px] px-5 py-2 rounded-full bg-violet-600/20 hover:bg-violet-600/35 border border-violet-400/35 text-xs font-semibold text-violet-100 flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Mic className="w-3.5 h-3.5 text-violet-300" />
              <span className="whitespace-nowrap">
                {assistantState === "listening"
                  ? "শুনছি..."
                  : assistantState === "speaking"
                  ? "হুমু কথা বলছে..."
                  : assistantState === "processing"
                  ? "ভাবছি..."
                  : "ট্যাপ করে কথা বলুন"}
              </span>
            </button>
          </section>

          {/* Clean Greeting, Clock & Live Weather Card */}
          <section
            aria-label="Daily Overview"
            className="rounded-3xl bg-[#121024]/95 border border-white/[0.08] p-4 sm:p-5 shadow-[0_12px_32px_rgba(4,3,14,0.45)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  {timeGreeting}, {settings.userName || "Friend"}
                </h1>
                <p className="mt-0.5 text-xs text-slate-400 truncate">
                  {formattedDate}
                </p>
              </div>
              <p className="font-mono-num text-lg sm:text-xl font-semibold text-violet-300 tracking-tight shrink-0">
                {formattedTime}
              </p>
            </div>

            {/* Subtle Weather Row */}
            <div className="mt-3 pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3">
              {weatherLoading && !weather ? (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-violet-400" />
                  <span>আবহাওয়া লোড হচ্ছে...</span>
                </div>
              ) : weatherError && !weather ? (
                <div className="flex flex-wrap items-center justify-between w-full gap-2">
                  <span className="text-xs text-rose-300 leading-snug">
                    {weatherError}
                  </span>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {onOpenPermissions && (
                      <button
                        type="button"
                        onClick={onOpenPermissions}
                        className="text-xs font-medium text-violet-300 hover:text-white underline cursor-pointer"
                      >
                        পারমিশন দেখুন
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onRefreshWeather}
                      className="text-xs font-medium text-slate-200 hover:text-white underline cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : weather ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white/[0.05] flex items-center justify-center shrink-0">
                      <WeatherIcon icon={weather.icon} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                        <span className="font-mono-num">{displayTemp}</span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="truncate text-slate-300">{weather.condition}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400 truncate">
                        <MapPin className="w-3 h-3 shrink-0 text-violet-400" />
                        <span className="truncate">{weather.location}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshWeather}
                    aria-label="Refresh live weather"
                    className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${weatherLoading ? "animate-spin text-violet-300" : ""}`}
                    />
                  </button>
                </>
              ) : null}
            </div>

            {/* Active Alarms */}
            {activeAlarms.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-white/[0.07] flex flex-wrap gap-2">
                {activeAlarms.map((alarm) => (
                  <div
                    key={alarm.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-400/25 text-xs text-violet-100"
                  >
                    <AlarmClock className="w-3.5 h-3.5 text-amber-300" />
                    <button
                      type="button"
                      onClick={() => onToggleAlarm(alarm.id)}
                      className="font-mono-num font-semibold cursor-pointer"
                    >
                      {alarm.time24}
                    </button>
                    {alarm.label && (
                      <span className="text-slate-300 truncate max-w-[100px]">
                        · {alarm.label}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveAlarm(alarm.id)}
                      aria-label="Remove alarm"
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Ask Bar + Sleek Action Grid + Live Mic Bar */}
        <div className="lg:col-span-6 flex flex-col gap-3.5">
          {/* Clean Ask Input */}
          <form
            onSubmit={handleQuickSubmit}
            className="rounded-2xl bg-[#121024]/95 border border-white/[0.09] p-1.5 pl-4 flex items-center gap-2 focus-within:border-violet-400/50 transition-colors"
          >
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="হুমুকে যেকোনো কিছু জিজ্ঞেস করুন..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none py-2.5"
            />
            <button
              type="submit"
              disabled={!quickInput.trim()}
              aria-label="Send quick question"
              className="w-10 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* 4 Clean Obsidian Tiles matching Settings aesthetic */}
          <section
            aria-label="Core Assistant Modes"
            className="grid grid-cols-2 gap-3"
          >
            <button
              type="button"
              onClick={() => onNavigate("chat")}
              className="rounded-2xl bg-[#121024]/95 hover:bg-[#191632] border border-white/[0.08] hover:border-violet-400/35 p-4 text-left flex flex-col justify-between min-h-[100px] cursor-pointer transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(124,58,237,0.3)]">
                <MessageSquareText className="w-5 h-5" />
              </div>
              <div className="mt-3">
                <span className="block font-display text-sm font-semibold text-white">
                  Chat
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  লিখে বা ছবি দিয়ে কথা
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("camera")}
              className="rounded-2xl bg-[#121024]/95 hover:bg-[#191632] border border-white/[0.08] hover:border-violet-400/35 p-4 text-left flex flex-col justify-between min-h-[100px] cursor-pointer transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(124,58,237,0.3)]">
                <Camera className="w-5 h-5" />
              </div>
              <div className="mt-3">
                <span className="block font-display text-sm font-semibold text-white">
                  Camera Vision
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  ছবি ও স্ক্রিন বিশ্লেষণ
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("jarvis")}
              className="rounded-2xl bg-[#121024]/95 hover:bg-[#191632] border border-white/[0.08] hover:border-violet-400/35 p-4 text-left flex flex-col justify-between min-h-[100px] cursor-pointer transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(124,58,237,0.3)]">
                <Cpu className="w-5 h-5" />
              </div>
              <div className="mt-3">
                <span className="block font-display text-sm font-semibold text-white">
                  Jarvis Mode
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  হ্যান্ডস-ফ্রি কমান্ড
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("notes")}
              className="rounded-2xl bg-[#121024]/95 hover:bg-[#191632] border border-white/[0.08] hover:border-violet-400/35 p-4 text-left flex flex-col justify-between min-h-[100px] cursor-pointer transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(124,58,237,0.3)]">
                <StickyNote className="w-5 h-5" />
              </div>
              <div className="mt-3">
                <span className="block font-display text-sm font-semibold text-white">
                  Smart Notes
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  {pendingNotesCount > 0 ? `${pendingNotesCount}টি বাকি কাজ` : "কাজ ও দৈনিক প্ল্যান"}
                </span>
              </div>
            </button>
          </section>

          {/* Two Clean Utility Actions: Daily Smart Briefing & Explore Tools */}
          <div className="grid grid-cols-2 gap-3">
            {onDailyBriefing && (
              <button
                type="button"
                disabled={briefingLoading}
                onClick={onDailyBriefing}
                className="min-h-[46px] px-4 rounded-2xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-400/30 text-xs font-semibold text-violet-100 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 text-violet-300 shrink-0" />
                <span className="truncate">
                  {briefingLoading ? "তৈরি হচ্ছে..." : "আজকের ব্রিফিং"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("more")}
              className={`min-h-[46px] px-4 rounded-2xl bg-[#121024]/95 hover:bg-[#191632] border border-white/[0.08] text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                onDailyBriefing ? "" : "col-span-2"
              }`}
            >
              <Grid2x2 className="w-4 h-4 text-slate-300 shrink-0" />
              <span className="truncate">সব টুলস (Tools)</span>
            </button>
          </div>

          {/* Sleek Live Listening Control Bar */}
          <LiveListeningBar
            state={assistantState}
            speechLang={settings.speechLang || "bn-BD"}
            alwaysOnMode={Boolean(settings.alwaysOnMode)}
            audioLevels={audioLevels}
            interimTranscript={interimTranscript}
            lastReplyPreview={lastReplyPreview}
            micError={micError}
            onChangeSpeechLang={onChangeSpeechLang}
            onToggleAlwaysOn={onToggleAlwaysOn}
            onToggleListening={onToggleListening}
            onStopSpeaking={onStopSpeaking}
            onOpenChat={() => onNavigate("chat")}
            onOpenPermissions={onOpenPermissions}
            onOpenApiConnection={onOpenApiConnection}
          />
        </div>
      </div>
    </div>
  );
}
