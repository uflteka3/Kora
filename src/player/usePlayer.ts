import { useCallback, useEffect, useRef, useState } from "react";
import type { Track } from "../types";
import { audiusStream, deezerPreview, jamendoStream } from "../lib/sources";
import { localUrl } from "../lib/local";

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
    if (audio.current) audio.current.currentTime = seconds;
  };

  const previous = () => {
    if (time > 3 || queue.length < 2) return seek(0);
    jump((index - 1 + queue.length) % queue.length);
  };

  const pause = () => audio.current?.pause();

  const resume = () => audio.current?.play().catch(() => setError("Lecture impossible. Touche à nouveau le bouton."));

  const toggle = () => {
    if (!track) return;
    if (playing) pause();
    else resume();
  };

  ended.current = () => {
    if (repeat) { seek(0); resume(); }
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
    onStart(track);

    (async () => {
      let source = "";
      if (track.source === "local") source = objectUrl = await localUrl(track.id);
      else if (track.source === "deezer") source = await deezerPreview(track.id);
      else if (track.source === "jamendo") source = await jamendoStream(track.id);
      else source = audiusStream(track.id);
      if (cancelled) return;
      element.src = source;
      await element.play().catch(() => {});
    })().catch((reason) => !cancelled && setError(reason.message));

    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [turn]);

  // Boutons de l'écran verrouillé.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.artist, artwork: track.image ? [{ src: track.image }] : [] });
    const actions: [MediaSessionAction, () => void][] = [["play", resume], ["pause", pause], ["nexttrack", next], ["previoustrack", previous]];
    actions.forEach(([action, handler]) => navigator.mediaSession.setActionHandler(action, handler));
  });

  return {
    queue, index, track, playing, time, duration, shuffle, repeat, error,
    play, jump, next, previous, toggle, pause, seek,
    toggleShuffle: () => setShuffle((v) => !v),
    toggleRepeat: () => setRepeat((v) => !v)
  };
}
