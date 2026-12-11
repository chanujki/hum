import type { WallpaperPresetId } from "../types/humu";
import { DEFAULT_HUMU_AVATAR_SRC } from "./HumuAvatar";

interface WallpaperBackdropProps {
  wallpaperId: WallpaperPresetId;
  customWallpaperDataUrl?: string;
}

export function WallpaperBackdrop({
  wallpaperId,
  customWallpaperDataUrl,
}: WallpaperBackdropProps) {
  if (wallpaperId === "custom" && customWallpaperDataUrl) {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden transform-gpu">
        <img
          src={customWallpaperDataUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#080713]/75 via-[#090818]/72 to-[#06050f]/92" />
      </div>
    );
  }

  if (wallpaperId === "reference_full") {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden transform-gpu">
        <img
          src={DEFAULT_HUMU_AVATAR_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top scale-105 opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#080713]/82 via-[#090818]/76 to-[#06050f]/94" />
      </div>
    );
  }

  if (wallpaperId === "midnight_neon") {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 humu-bg-canvas transform-gpu" />
    );
  }

  // Default: sleek deep obsidian-violet ambient backdrop
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transform-gpu"
      style={{
        background:
          "radial-gradient(circle at 50% 16%, rgba(124, 58, 237, 0.22) 0%, rgba(49, 46, 129, 0.12) 42%, rgba(8, 7, 19, 1) 78%), linear-gradient(180deg, #0b091c 0%, #080713 52%, #06050e 100%)",
      }}
    >
      <div
        className="absolute left-1/2 top-[22%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[540px] sm:h-[540px] rounded-full opacity-35"
        style={{
          background:
            "radial-gradient(circle, rgba(139, 92, 246, 0.16) 0%, rgba(79, 70, 229, 0.06) 50%, transparent 74%)",
        }}
      />
    </div>
  );
}
