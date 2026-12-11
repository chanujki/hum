import { useState } from "react";
import type { AssistantState, AvatarPresetId } from "../types/humu";

export const DEFAULT_HUMU_AVATAR_SRC =
  "/assets/aistudio/file_0000000050308208b19926b3a6294270_0094bd3b.png";

interface HumuAvatarProps {
  avatarId: AvatarPresetId;
  customAvatarDataUrl?: string;
  state: AssistantState;
  size?: "md" | "lg";
  onClick?: () => void;
}

export function HumuAvatar({
  avatarId,
  customAvatarDataUrl,
  state,
  size = "lg",
  onClick,
}: HumuAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dimClass =
    size === "lg"
      ? "w-28 h-28 sm:w-36 sm:h-36"
      : "w-24 h-24 sm:w-28 sm:h-28";

  const isListening = state === "listening";
  const isSpeaking = state === "speaking";
  const isProcessing = state === "processing";

  const imageSrc =
    avatarId === "custom" && customAvatarDataUrl
      ? customAvatarDataUrl
      : avatarId === "humu_portrait"
      ? DEFAULT_HUMU_AVATAR_SRC
      : null;

  return (
    <div className="relative flex items-center justify-center py-1 select-none">
      {/* Soft Ambient Violet Glow */}
      <div
        className={`pointer-events-none absolute rounded-full transition-transform duration-500 ${
          size === "lg" ? "w-40 h-40 sm:w-48 sm:h-48" : "w-32 h-32"
        } ${isListening || isSpeaking ? "scale-110" : isProcessing ? "scale-105" : "scale-100"}`}
        style={{
          background: isListening
            ? "radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(124,58,237,0.14) 50%, transparent 74%)"
            : isSpeaking
            ? "radial-gradient(circle, rgba(167,139,250,0.34) 0%, rgba(124,58,237,0.14) 50%, transparent 74%)"
            : "radial-gradient(circle, rgba(124,58,237,0.22) 0%, rgba(49,46,129,0.08) 52%, transparent 74%)",
        }}
      />

      {/* Active Listening Ripple Rings */}
      {isListening && (
        <>
          <span className="pointer-events-none absolute w-32 h-32 sm:w-40 sm:h-40 rounded-full border border-sky-400/55 animate-humu-ripple" />
          <span
            className="pointer-events-none absolute w-32 h-32 sm:w-40 sm:h-40 rounded-full border border-violet-400/50 animate-humu-ripple"
            style={{ animationDelay: "0.75s" }}
          />
        </>
      )}

      {/* Main Frame */}
      <div
        className={`relative ${dimClass} flex items-center justify-center ${
          isSpeaking ? "animate-humu-speak" : "animate-humu-breathe"
        }`}
      >
        <div
          className={`absolute -inset-1.5 rounded-full p-[2px] ${
            isProcessing ? "animate-humu-halo" : ""
          }`}
          style={{
            background: isListening
              ? "conic-gradient(from 0deg, #38bdf8, #8b5cf6, #38bdf8)"
              : isSpeaking
              ? "conic-gradient(from 90deg, #a78bfa, #f59e0b, #7c3aed, #a78bfa)"
              : "linear-gradient(145deg, rgba(167,139,250,0.7), rgba(124,58,237,0.25))",
            boxShadow: "0 12px 32px rgba(88, 28, 135, 0.35)",
          }}
        >
          <div className="w-full h-full rounded-full bg-[#080713]" />
        </div>

        <button
          type="button"
          onClick={onClick}
          aria-label="Activate HUMU AI voice assistant"
          className="relative w-full h-full rounded-full overflow-hidden border border-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer group"
        >
          {imageSrc && !imgFailed ? (
            <img
              src={imageSrc}
              alt="HUMU AI Assistant"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          ) : avatarId === "celestial_halo" ? (
            <div className="w-full h-full bg-gradient-to-b from-[#171236] via-[#120e2b] to-[#080713] flex items-center justify-center">
              <div className="w-24 h-24 rounded-full border-2 border-violet-400/70 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 via-violet-500 to-purple-300" />
              </div>
            </div>
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-[#0f0c24] via-[#1f1647] to-[#312e81] flex items-center justify-center">
              <div
                className="w-16 h-16 rounded-full border border-amber-300/60"
                style={{
                  background:
                    "radial-gradient(circle at 35% 28%, #ddd6fe 0%, #7c3aed 50%, #312e81 100%)",
                }}
              />
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/15 bg-gradient-to-t from-[#080713]/45 via-transparent to-transparent" />
        </button>
      </div>
    </div>
  );
}
