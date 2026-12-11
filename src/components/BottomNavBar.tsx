import { History, Home, MessageSquare, Mic, Settings, Volume2 } from "lucide-react";
import type { AppScreen, AssistantState } from "../types/humu";

interface BottomNavBarProps {
  currentScreen: AppScreen;
  assistantState: AssistantState;
  avatarSrc?: string;
  onNavigate: (screen: AppScreen) => void;
  onOrbTap: () => void;
}

export function BottomNavBar({
  currentScreen,
  assistantState,
  onNavigate,
  onOrbTap,
}: BottomNavBarProps) {
  const isListening = assistantState === "listening";
  const isSpeaking = assistantState === "speaking";
  const isProcessing = assistantState === "processing";

  const isHistoryActive = currentScreen === "history";

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 pb-[max(0.6rem,env(safe-area-inset-bottom))] px-3">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto max-w-md mx-auto rounded-full bg-[#15112c]/95 backdrop-blur-xl border border-white/[0.1] shadow-[0_14px_38px_rgba(0,0,0,0.68)]"
      >
        <div className="px-2 h-[58px] grid grid-cols-5 items-center relative">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              currentScreen === "home"
                ? "text-amber-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Home className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium whitespace-nowrap">Home</span>
            {currentScreen === "home" && (
              <span className="w-4 h-0.5 rounded-full bg-amber-400" aria-hidden="true" />
            )}
          </button>

          {/* 2. Chat */}
          <button
            type="button"
            onClick={() => onNavigate("chat")}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              currentScreen === "chat"
                ? "text-amber-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MessageSquare className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium whitespace-nowrap">Chat</span>
            {currentScreen === "chat" && (
              <span className="w-4 h-0.5 rounded-full bg-amber-400" aria-hidden="true" />
            )}
          </button>

          {/* 3. Center 3D Glowing Orb with Warm Gold Ring */}
          <div className="flex items-center justify-center relative">
            <button
              type="button"
              onClick={onOrbTap}
              aria-label={
                isListening
                  ? "Stop listening"
                  : isSpeaking
                  ? "Stop speaking"
                  : "Activate live voice assistant"
              }
              className={`-mt-6 w-[54px] h-[54px] rounded-full p-[3px] flex items-center justify-center transition-transform duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                isListening
                  ? "bg-[#0d0a20] border-[2.5px] border-sky-300 scale-105 shadow-[0_0_24px_rgba(56,189,248,0.65)]"
                  : isSpeaking
                  ? "bg-[#0d0a20] border-[2.5px] border-violet-300 animate-humu-speak shadow-[0_0_24px_rgba(167,139,250,0.7)]"
                  : isProcessing
                  ? "bg-[#0d0a20] border-[2.5px] border-amber-300 animate-pulse"
                  : "bg-[#0d0a20] border-[2.5px] border-amber-400/90 shadow-[0_8px_24px_rgba(124,58,237,0.45)] hover:scale-105 active:scale-95"
              }`}
            >
              {isListening && (
                <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-sky-300/65 animate-humu-ripple" />
              )}
              <div
                className="w-full h-full rounded-full flex items-center justify-center relative overflow-hidden"
                style={{
                  background: isListening
                    ? "radial-gradient(circle at 35% 28%, #bae6fd 0%, #0284c7 48%, #1e1b4b 100%)"
                    : "radial-gradient(circle at 35% 28%, #ddd6fe 0%, #7c3aed 48%, #312e81 100%)",
                }}
              >
                {/* Specular highlight like reference 3D sphere */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 left-2.5 w-3 h-2 rounded-full bg-white/45 blur-[1px]"
                />
                {isSpeaking ? (
                  <Volume2 className="w-5 h-5 text-white relative z-10" />
                ) : isListening ? (
                  <Mic className="w-5 h-5 text-white relative z-10" />
                ) : null}
              </div>
            </button>
          </div>

          {/* 4. History */}
          <button
            type="button"
            onClick={() => onNavigate("history")}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              isHistoryActive
                ? "text-amber-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <History className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium whitespace-nowrap">History</span>
            {isHistoryActive && (
              <span className="w-4 h-0.5 rounded-full bg-amber-400" aria-hidden="true" />
            )}
          </button>

          {/* 5. Settings */}
          <button
            type="button"
            onClick={() => onNavigate("settings")}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              currentScreen === "settings"
                ? "text-amber-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Settings className="w-[19px] h-[19px]" />
            <span className="text-[10px] font-medium whitespace-nowrap">Settings</span>
            {currentScreen === "settings" && (
              <span className="w-4 h-0.5 rounded-full bg-amber-400" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}
