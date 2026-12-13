export type Source = "audius" | "youtube" | "local" | "spotify";

export type Track = {
  source: Source;
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  image: string;
  duration?: number;
  url?: string;
};

export type Artist = {
  source: Source;
  id: string;
  name: string;
  image: string;
  cover?: string;
  followers?: number;
};

export const trackKey = (track: Track) => `${track.source}:${track.id}`;

export const SOURCE_LABEL: Record<Source, string> = {
  audius: "Audio",
  local: "MP3",
  youtube: "Vidéo",
  spotify: "Spotify"
};

export const formatTime = (seconds?: number) => {
  if (!seconds || !Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
};
