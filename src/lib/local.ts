// Les MP3 importés restent dans le navigateur (IndexedDB). Rien n'est envoyé sur un serveur.
import type { Track } from "../types";

type Stored = { id: string; title: string; artist: string; file: Blob; added: number };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("kora", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("tracks", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("tracks", mode);
    const request = action(transaction.objectStore("tracks"));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

const toTrack = ({ id, title, artist }: Stored): Track => ({ source: "local", id, title, artist, image: "" });

export async function listLocal(): Promise<Track[]> {
  const rows = (await run("readonly", (store) => store.getAll())) as Stored[];
  return rows.sort((a, b) => b.added - a.added).map(toTrack);
}

export async function importFiles(files: File[]) {
  for (const file of files) {
    const name = file.name.replace(/\.[^.]+$/, "").replace(/_/g, " ").trim();
    const [first, ...rest] = name.split(" - ");
    const row: Stored = {
      id: `${file.name}-${file.size}`,
      title: rest.length ? rest.join(" - ") : first,
      artist: rest.length ? first : "Mes fichiers",
      file,
      added: Date.now()
    };
    await run("readwrite", (store) => store.put(row));
  }
}

export const removeLocal = (id: string) => run("readwrite", (store) => store.delete(id));

export async function localUrl(id: string) {
  const row = (await run("readonly", (store) => store.get(id))) as Stored | undefined;
  if (!row) throw new Error("Fichier introuvable. Importe-le à nouveau.");
  return URL.createObjectURL(row.file);
}
