import { Mic, MicOff, Radio, Square, Volume2 } from "lucide-react";
import type { AssistantState } from "../types/humu";

interface LiveListeningBarProps {
  state: AssistantState;
  speechLang: "bn-BD" | "en-US";
  alwaysOnMode: boolean;
  audioLevels: number[];
  interimTranscript: string;
  lastReplyPreview?: string;
  micError?: string | null;
  onChangeSpeechLang: (lang: "bn-BD" | "en-US") => void;
  onToggleAlwaysOn: () => void;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onOpenChat?: () => void;
  onOpenPermissions?: () => void;
  onOpenApiConnection?: () => void;
}

export function LiveListeningBar({
  state,
  speechLang,
  alwaysOnMode,
  audioLevels,
  interimTranscript,
  lastReplyPreview,
  micError,
  onChangeSpeechLang,
  onToggleAlwaysOn,
  onToggleListening,
  onStopSpeaking,
  onOpenChat,
  onOpenPermissions,
  onOpenApiConnection,
}: LiveListeningBarProps) {
  const isListening = state === "listening";
  const isProcessing = state === "processing";
  const isSpeaking = state === "speaking";
  const isUnavailable = state === "mic_unavailable";

  const statusText = isUnavailable
    ? "Microphone unavailable"
    : isListening
    ? alwaysOnMode
      ? "24/7 Listening..."
      : "Listening..."
    : isProcessing
    ? "Thinking..."
    : isSpeaking
    ? "হুমু কথা বলছে..."
    : alwaysOnMode
    ? "24/7 প্রস্তুত · ট্যাপ করুন"
    : "কথা বলতে ট্যাপ করুন";

  return (
    <div
      className={`w-full rounded-2xl p-3.5 transition-colors duration-200 border ${
        isListening
          ? "bg-[#141432] border-sky-400/45"
          : isSpeaking
          ? "bg-[#171232] border-violet-400/45"
          : isUnavailable
          ? "bg-[#1b1122] border-rose-400/35"
          : "bg-[#121024]/95 border-white/[0.08]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Mic Trigger */}
        <button
          type="button"
          onClick={isSpeaking ? onStopSpeaking : onToggleListening}
          aria-label={isListening ? "Stop listening" : isSpeaking ? "Stop speaking" : "Tap to speak"}
          className={`shrink-0 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full flex items-center justify-center text-white transition-transform active:scale-95 cursor-pointer ${
            isListening
              ? "bg-sky-500"
              : isSpeaking
              ? "bg-violet-600"
              : isUnavailable
              ? "bg-rose-500/20 border border-rose-400/40 text-rose-200"
              : "bg-violet-600 hover:bg-violet-500"
          }`}
        >
          {isListening ? (
            <Square className="w-4 h-4 fill-current" />
          ) : isSpeaking ? (
            <Volume2 className="w-5 h-5" />
          ) : isUnavailable ? (
            <MicOff className="w-5 h-5" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </button>

        {/* Center Status + Language Switch + Sound Waves */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {statusText}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleAlwaysOn}
                title="24/7 Hands-Free Continuous Listening"
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
                  alwaysOnMode
                    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                    : "bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white"
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>24/7</span>
              </button>

              {!isListening && !isSpeaking && (
                <div className="flex items-center rounded-lg bg-[#090816] border border-white/[0.08] p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeSpeechLang("bn-BD")}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                      speechLang === "bn-BD"
                        ? "bg-violet-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSpeechLang("en-US")}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                      speechLang === "en-US"
                        ? "bg-violet-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    EN
                  </button>
                </div>
              )}

              {isListening && (
                <button
                  type="button"
                  onClick={onToggleListening}
                  className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/20 text-rose-200 border border-rose-400/35 hover:bg-rose-500/30 transition-colors cursor-pointer"
                >
                  Stop
                </button>
              )}
              {isSpeaking && (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium bg-violet-500/20 text-violet-100 border border-violet-400/35 hover:bg-violet-500/30 transition-colors cursor-pointer"
                >
                  Stop
                </button>
              )}
            </div>
          </div>

          <div className="mt-2 h-5 flex items-center gap-1" aria-hidden="true">
            {audioLevels.map((lvl, idx) => {
              const activeHeight = isListening
                ? Math.max(20, Math.round(lvl * 100))
                : isSpeaking
                ? 30 + ((idx * 19 + 35) % 65)
                : isProcessing
                ? 25 + ((idx % 3) * 20)
                : 18;
              return (
                <span
                  key={idx}
                  className={`flex-1 rounded-full transition-all duration-100 ${
                    isListening
                      ? "bg-sky-400"
                      : isSpeaking
                      ? "bg-violet-400"
                      : isProcessing
                      ? "bg-violet-400/50"
                      : "bg-white/[0.1]"
                  }`}
                  style={{ height: `${activeHeight}%` }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {interimTranscript && (
        <p className="mt-2.5 text-xs text-sky-300 italic truncate">
          “{interimTranscript}”
        </p>
      )}
      {micError && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-500/10 border border-rose-400/25 px-3 py-2">
          <p className="text-xs text-rose-200 leading-relaxed">{micError}</p>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenApiConnection && (
              <button
                type="button"
                onClick={onOpenApiConnection}
                className="shrink-0 min-h-[34px] px-3 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-semibold text-emerald-100 cursor-pointer"
              >
                API Connection →
              </button>
            )}
            {onOpenPermissions && (micError.includes("পারমিশন") || micError.toLowerCase().includes("permission")) && (
              <button
                type="button"
                onClick={onOpenPermissions}
                className="shrink-0 min-h-[34px] px-3 rounded-lg bg-violet-600/30 border border-violet-400/40 text-[11px] font-semibold text-white cursor-pointer"
              >
                পারমিশন চেক করুন →
              </button>
            )}
          </div>
        </div>
      )}
      {!interimTranscript && !micError && lastReplyPreview && (
        <button
          type="button"
          onClick={onOpenChat}
          className="mt-2.5 w-full text-left text-xs text-slate-300 hover:text-white line-clamp-2 cursor-pointer"
        >
          {lastReplyPreview}
        </button>
      )}
    </div>
  );
}
