"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";

type DemoKind = "image" | "video" | "youtube" | "link" | "none";

function youtubeId(url: string): string | null {
  const m =
    url.match(/youtu\.be\/([\w-]{6,})/) ??
    url.match(/[?&]v=([\w-]{6,})/) ??
    url.match(/youtube\.com\/(?:embed|shorts)\/([\w-]{6,})/);
  return m ? m[1] : null;
}

export function demoKind(url: string): DemoKind {
  const u = url.trim();
  if (!u) return "none";
  if (youtubeId(u)) return "youtube";
  const path = u.split("?")[0].toLowerCase();
  if (/\.(gif|webp|apng)$/.test(path)) return "image";
  if (/\.(mp4|webm|mov|m4v)$/.test(path)) return "video";
  return "link";
}

/** Muestra la demostración real del ejercicio o el aviso de "pendiente". */
export function Demo({ url, compact = false, searchQuery }: { url: string; compact?: boolean; searchQuery?: string }) {
  const [failed, setFailed] = useState(false);
  const kind = demoKind(url);
  const box = compact ? "h-40" : "aspect-video";

  if (kind === "none" || failed) {
    return (
      <div className={`flex ${box} w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 p-3 text-center text-zinc-400`}>
        <ImageOff size={28} />
        <span className="text-sm font-semibold">
          {failed ? "No se pudo cargar la demostración" : "Demostración visual pendiente"}
        </span>
        {searchQuery && (
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery + " técnica correcta")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-bold text-lime-400 underline"
          >
            Buscar video en YouTube
          </a>
        )}
      </div>
    );
  }
  if (kind === "youtube") {
    const id = youtubeId(url)!;
    return (
      <iframe
        className={`${box} w-full rounded-xl bg-black`}
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&loop=1&playlist=${id}`}
        title="Demostración del ejercicio"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }
  if (kind === "video") {
    return (
      <video
        className={`${box} w-full rounded-xl bg-black object-contain`}
        src={url}
        autoPlay
        loop
        muted
        playsInline
        controls
        onError={() => setFailed(true)}
      />
    );
  }
  if (kind === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={`${box} w-full rounded-xl bg-white object-contain`}
        src={url}
        alt="Demostración del ejercicio"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex ${box} w-full items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-center font-semibold text-lime-400 underline`}
    >
      Abrir demostración en otra pestaña
    </a>
  );
}
