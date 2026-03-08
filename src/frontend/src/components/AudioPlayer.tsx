import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  ExternalLink,
  Headphones,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface AudioPlayerProps {
  url: string;
  label?: string;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || Number.isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Returns true if the URL is a direct audio file that the browser can play
 * natively via <audio>. Returns false for YouTube, Google Drive, Dropbox,
 * SoundCloud, or any other embed/streaming link.
 */
function isDirectAudioUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const pathname = parsed.pathname.toLowerCase();
    const directExtensions = [
      ".mp3",
      ".ogg",
      ".wav",
      ".m4a",
      ".aac",
      ".flac",
      ".opus",
      ".webm",
      ".mp4",
    ];
    if (directExtensions.some((ext) => pathname.endsWith(ext))) return true;

    // Some CDN links embed content-type hints in query params
    const ct = parsed.searchParams.get("content-type") ?? "";
    if (ct.startsWith("audio/")) return true;

    return false;
  } catch {
    return false;
  }
}

// ── External-link card (non-native URLs) ─────────────────────────────────────

function ExternalAudioCard({ url, label }: { url: string; label?: string }) {
  const truncatedUrl = url.length > 60 ? `${url.slice(0, 57)}…` : url;

  return (
    <div className="rounded-xl border border-border bg-card p-6 flex flex-col items-center gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
        <Headphones className="w-7 h-7 text-primary" />
      </div>

      {label && (
        <p className="font-semibold text-foreground text-base">{label}</p>
      )}

      <p className="text-sm text-muted-foreground max-w-xs">
        This audio opens in an external app or browser — tap the button below to
        listen.
      </p>

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full sm:w-auto"
        data-ocid="audio.button"
      >
        <Button className="w-full sm:w-auto gap-2" size="lg">
          <ExternalLink className="w-4 h-4" />
          Open Audio Link
        </Button>
      </a>

      <p
        className="text-xs text-muted-foreground break-all max-w-full px-2"
        title={url}
      >
        {truncatedUrl}
      </p>
    </div>
  );
}

// ── Native HTML5 player ───────────────────────────────────────────────────────

export default function AudioPlayer({ url, label }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Decide upfront — no waiting for an error
  const useNativePlayer = isDirectAudioUrl(url);

  // Reset state when URL changes (setters are stable, url is the real dep)
  // biome-ignore lint/correctness/useExhaustiveDependencies: setters are stable
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [url]);

  const handlePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        /* silently ignore — user can use external link */
      });
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (audio) setCurrentTime(audio.currentTime);
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (audio) setDuration(audio.duration);
  };

  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  const handleVolumeChange = (value: number[]) => {
    const audio = audioRef.current;
    const vol = value[0];
    setVolume(vol);
    if (audio) {
      audio.volume = vol;
      audio.muted = vol === 0;
    }
    setIsMuted(vol === 0);
  };

  const handleMuteToggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const newMuted = !isMuted;
    audio.muted = newMuted;
    setIsMuted(newMuted);
  };

  // For non-native URLs, show the external link card immediately
  if (!useNativePlayer) {
    return <ExternalAudioCard url={url} label={label} />;
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-4">
      {label && (
        <p className="font-semibold text-foreground text-sm">{label}</p>
      )}

      {/* biome-ignore lint/a11y/useMediaCaption: audio lectures do not have caption tracks */}
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        preload="metadata"
      />

      {/* Play / Seek row */}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="default"
          size="icon"
          onClick={handlePlayPause}
          className="shrink-0 rounded-full w-10 h-10"
          data-ocid="audio.button"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
        </Button>

        <div className="flex-1 space-y-1">
          <Slider
            min={0}
            max={duration || 1}
            step={0.1}
            value={[currentTime]}
            onValueChange={handleSeek}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Volume row */}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleMuteToggle}
          className="shrink-0 h-8 w-8"
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </Button>
        <Slider
          min={0}
          max={1}
          step={0.01}
          value={[isMuted ? 0 : volume]}
          onValueChange={handleVolumeChange}
          className="w-28"
        />
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
        >
          <ExternalLink className="w-3 h-3" />
          Open link
        </a>
      </div>
    </div>
  );
}
