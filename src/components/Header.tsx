import { ArrowLeft, Grid2x2, Menu, PlugZap, Settings } from "lucide-react";
import type { AppScreen } from "../types/humu";
import type { ApiConnectionStatus } from "./ApiConnectionModal";
import { DEFAULT_HUMU_AVATAR_SRC } from "./HumuAvatar";

interface HeaderProps {
  currentScreen: AppScreen;
  avatarSrc?: string;
  apiStatus?: ApiConnectionStatus;
  onOpenApiConnection?: () => void;
  onOpenMenu: () => void;
  onOpenSettings: () => void;
  onOpenMore?: () => void;
  onGoHome: () => void;
}

const SCREEN_TITLES: Partial<Record<AppScreen, string>> = {
  chat: "Chat with HUMU",
  voice: "Voice Assistant",
  camera: "Camera Vision",
  jarvis: "Jarvis Mode",
  notes: "Smart Notes",
  settings: "Settings",
  more: "Explore Tools",
  search: "Internet Search",
  translator: "AI Translator",
  forge: "AI Forge",
  phone_control: "Phone Control",
  history: "History",
  help: "Help & Support",
  about: "About HUMU AI",
};

export function Header({
  currentScreen,
  avatarSrc,
  apiStatus = "connected",
  onOpenApiConnection,
  onOpenMenu,
  onOpenSettings,
  onOpenMore,
  onGoHome,
}: HeaderProps) {
  const isHome = currentScreen === "home";
  const logoSrc = avatarSrc || DEFAULT_HUMU_AVATAR_SRC;

  return (
    <header className="sticky top-0 z-30 w-full pt-[env(safe-area-inset-top)] transform-gpu backdrop-blur-lg bg-[#080713]/85 border-b border-white/[0.06]">
      <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        {/* Left: Menu (Home) or Back (Sub-screens) */}
        <div className="flex items-center min-w-[44px]">
          {!isHome ? (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Back to Home"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open menu"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Center: Compact Brand Wordmark & Small Avatar */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 min-w-0 cursor-pointer focus:outline-none"
        >
          <img
            src={logoSrc}
            alt="HUMU AI"
            referrerPolicy="no-referrer"
            className="w-7 h-7 rounded-full object-cover object-top border border-violet-300/45 shrink-0"
          />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white truncate whitespace-nowrap">
            {isHome ? "HUMU AI" : SCREEN_TITLES[currentScreen] || "HUMU AI"}
          </span>
        </button>

        {/* Right: Direct In-App API Connection Toggle + Quick Tools Grid / Settings */}
        <div className="flex items-center justify-end gap-1.5 min-w-[44px]">
          {onOpenApiConnection && (
            <button
              type="button"
              onClick={onOpenApiConnection}
              aria-label="Open API Connection Control"
              title="API Connection"
              className={`min-h-[36px] px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                apiStatus === "connected"
                  ? "bg-emerald-500/12 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/20"
                  : apiStatus === "checking"
                  ? "bg-amber-500/12 border-amber-400/35 text-amber-200"
                  : "bg-rose-500/18 border-rose-400/50 text-rose-100 hover:bg-rose-500/25"
              }`}
            >
              <PlugZap className="w-3.5 h-3.5 shrink-0" />
              <span>{apiStatus === "offline" ? "API Off" : "API"}</span>
            </button>
          )}

          {onOpenMore && currentScreen !== "more" ? (
            <button
              type="button"
              onClick={onOpenMore}
              aria-label="Explore all tools"
              title="All Tools"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Grid2x2 className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open settings"
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                currentScreen === "settings"
                  ? "bg-violet-600/25 text-violet-200"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
