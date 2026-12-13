import { useCallback, useEffect, useRef, useState } from "react";
import type { Track } from "../types";
import { audiusStream } from "../lib/sources";
import { localUrl } from "../lib/local";

declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}

let youtubeApi: Promise<any> | null = null;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  youtubeApi ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => { youtubeApi = null; script.remove(); reject(new Error("Lecteur YouTube injoignable.")); };
    document.head.appendChild(script);
  });
  return youtubeApi;
}

export type Player = ReturnType<typeof usePlayer>;

export function usePlayer(onStart: (track: Track) => void) {
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [error, setError] = useState("");
  const [turn, setTurn] = useState(0);
  const track: Track | undefined = queue[index];

  const audio = useRef<HTMLAudioElement | null>(null);
  if (!audio.current && typeof Audio !== "undefined") audio.current = new Audio();
  const youtube = useRef<any>(null);
  const youtubeHost = useRef<HTMLDivElement>(null);
  const ended = useRef<() => void>(() => {});

  const play = useCallback((list: Track[], at = 0) => {
    setQueue(list);
    setIndex(at);
    setTurn((n) => n + 1);
  }, []);

  const jump = (to: number) => { setIndex(to); setTurn((n) => n + 1); };

  const next = () => {
    if (!queue.length) return;
    if (shuffle && queue.length > 1) {
      let random = index;
      while (random === index) random = Math.floor(Math.random() * queue.length);
      return jump(random);
    }
    jump((index + 1) % queue.length);
  };

  const seek = (seconds: number) => {
    setTime(seconds);
    if (track?.source === "youtube") youtube.current?.seekTo?.(seconds, true);
    else if (audio.current) audio.current.currentTime = seconds;
  };

  const previous = () => {
    if (time > 3 || queue.length < 2) return seek(0);
    jump((index - 1 + queue.length) % queue.length);
  };

  const pause = () => {
    audio.current?.pause();
    youtube.current?.pauseVideo?.();
  };

  const toggle = () => {
    if (!track) return;
    if (playing) return pause();
    if (track.source === "youtube") youtube.current?.playVideo?.();
    else audio.current?.play().catch(() => setError("Lecture impossible. Touche à nouveau le bouton."));
  };

  ended.current = () => {
    if (repeat) { seek(0); if (track?.source === "youtube") youtube.current?.playVideo?.(); else audio.current?.play(); }
    else if (index < queue.length - 1 || shuffle) next();
    else setPlaying(false);
  };

  useEffect(() => {
    const element = audio.current!;
    const on = {
      play: () => setPlaying(true),
      pause: () => setPlaying(false),
      timeupdate: () => setTime(element.currentTime),
      durationchange: () => setDuration(Number.isFinite(element.duration) ? element.duration : 0),
      ended: () => ended.current(),
      error: () => { if (element.getAttribute("src")) setError("Ce titre ne peut pas être lu."); }
    };
    Object.entries(on).forEach(([name, handler]) => element.addEventListener(name, handler));
    return () => {
      Object.entries(on).forEach(([name, handler]) => element.removeEventListener(name, handler));
      element.pause();
    };
  }, []);

  // Charge le titre choisi dans le bon lecteur.
  useEffect(() => {
    if (!track) return;
    let cancelled = false;
    let objectUrl = "";
    const element = audio.current!;
    setError(""); setTime(0); setDuration(track.duration || 0); setPlaying(false);
    element.pause(); element.removeAttribute("src");
    if (track.source !== "youtube") youtube.current?.stopVideo?.();
    onStart(track);

    (async () => {
      if (track.source === "youtube") {
        const YT = await loadYouTubeApi();
        if (cancelled) return;
        if (youtube.current?.loadVideoById) return youtube.current.loadVideoById(track.id);
        youtube.current?.destroy?.();
        const node = document.createElement("div");
        youtubeHost.current!.replaceChildren(node);
        youtube.current = new YT.Player(node, {
          width: "100%", height: "100%", videoId: track.id,
          playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
          events: {
            onStateChange: (event: any) => {
              if (event.data === YT.PlayerState.PLAYING) setPlaying(true);
              if (event.data === YT.PlayerState.PAUSED) setPlaying(false);
              if (event.data === YT.PlayerState.ENDED) ended.current();
            },
            onError: () => setError("Cette vidéo ne peut pas être lue ici. Passe au titre suivant.")
          }
        });
        return;
      }
      if (track.source === "spotify") return;
      const source = track.source === "local" ? await localUrl(track.id) : audiusStream(track.id);
      if (track.source === "local") objectUrl = source;
      if (cancelled) return;
      element.src = source;
      await element.play().catch(() => {});
    })().catch((reason) => !cancelled && setError(reason.message));

    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [turn]);

  // YouTube ne donne pas d'événement de progression : on la lit régulièrement.
  useEffect(() => {
    if (track?.source !== "youtube") return;
    const timer = window.setInterval(() => {
      const current = youtube.current?.getCurrentTime?.();
      if (typeof current === "number") { setTime(current); setDuration(youtube.current.getDuration?.() || 0); }
    }, 500);
    // Les règles de YouTube interdisent la lecture en arrière-plan.
    const hidden = () => document.hidden && youtube.current?.pauseVideo?.();
    document.addEventListener("visibilitychange", hidden);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", hidden); };
  }, [track?.source, turn]);

  // Boutons de l'écran verrouillé (audio uniquement).
  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) return;
    const isAudio = track.source === "audius" || track.source === "local";
    navigator.mediaSession.metadata = isAudio
      ? new MediaMetadata({ title: track.title, artist: track.artist, artwork: track.image ? [{ src: track.image }] : [] })
      : null;
    const actions: [MediaSessionAction, (() => void) | null][] = [
      ["play", isAudio ? toggle : null], ["pause", isAudio ? pause : null],
      ["nexttrack", isAudio ? next : null], ["previoustrack", isAudio ? previous : null]
    ];
    actions.forEach(([action, handler]) => navigator.mediaSession.setActionHandler(action, handler));
  });

  return {
    queue, index, track, playing, time, duration, shuffle, repeat, error,
    youtubeHost, play, jump, next, previous, toggle, pause, seek,
    toggleShuffle: () => setShuffle((v) => !v),
    toggleRepeat: () => setRepeat((v) => !v)
  };
}
