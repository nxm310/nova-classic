// Stockage persistant IndexedDB pour les avatars 3D (.GLB / .GLTF)
// Permet de conserver des modèles Avaturn / KeenTools FaceBuilder (jusqu'à 100 Mo+) localement sans limite localStorage.

const DB_NAME = 'nova_classic_avatar_3d_db';
const DB_VERSION = 1;
const STORE_NAME = 'avatars';
const ACTIVE_KEY = 'active_avatar';

export interface StoredAvatar3D {
  name: string;
  size: number;
  updatedAt: number;
  buffer: ArrayBuffer;
}

export interface StoredAvatarMeta {
  name: string;
  size: number;
  updatedAt: number;
}

function openAvatarDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB indisponible dans ce navigateur.'));
      return;
    }

    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Impossible d'ouvrir IndexedDB."));
  });
}

export async function saveAvatar3DFile(file: File): Promise<StoredAvatar3D> {
  const buffer = await file.arrayBuffer();
  const record: StoredAvatar3D = {
    name: file.name || 'avatar.glb',
    size: file.size || buffer.byteLength,
    updatedAt: Date.now(),
    buffer,
  };

  const db = await openAvatarDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const putReq = store.put(record, ACTIVE_KEY);
    putReq.onsuccess = () => {
      db.close();
      resolve(record);
    };
    putReq.onerror = () => {
      db.close();
      reject(putReq.error || new Error("Échec de l'enregistrement de l'avatar 3D."));
    };
  });
}

export async function loadAvatar3D(): Promise<StoredAvatar3D | null> {
  try {
    const db = await openAvatarDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(ACTIVE_KEY);
      getReq.onsuccess = () => {
        db.close();
        const result = getReq.result as StoredAvatar3D | undefined;
        resolve(result && result.buffer ? result : null);
      };
      getReq.onerror = () => {
        db.close();
        reject(getReq.error);
      };
    });
  } catch {
    return null;
  }
}

export async function clearAvatar3D(): Promise<void> {
  try {
    const db = await openAvatarDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(ACTIVE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {}
}
