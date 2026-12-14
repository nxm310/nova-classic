'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  OBJECT_CATEGORIES,
  ObjectCategoryId,
  ParticleObjectEntry,
  addCustomParticleObject,
  deleteCustomParticleObject,
  getAllParticleObjects,
} from '@/lib/particleObjectDb';
import { X, Search, Plus, Trash2, Sparkles, ImagePlus, Check } from 'lucide-react';

interface ParticleLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectObject: (entry: ParticleObjectEntry) => void;
}

async function compressThumbnailForStorage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 224;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas indisponible'));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Image invalide'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Lecture impossible'));
    reader.readAsDataURL(file);
  });
}

export const ParticleLibraryModal: React.FC<ParticleLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelectObject,
}) => {
  const [objects, setObjects] = useState<ParticleObjectEntry[]>(() => getAllParticleObjects());
  const [selectedCategory, setSelectedCategory] = useState<ObjectCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Formulaire ajout objet personnalisé
  const [newLabel, setNewLabel] = useState('');
  const [newKeywords, setNewKeywords] = useState('');
  const [newEmoji, setNewEmoji] = useState('⭐');
  const [newImageDataUrl, setNewImageDataUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return objects.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!q) return true;
      const normLabel = item.label
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (normLabel.includes(q)) return true;
      return item.keywords.some((k) =>
        k
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .includes(q)
      );
    });
  }, [objects, selectedCategory, searchQuery]);

  const totalSynonyms = useMemo(
    () => objects.reduce((acc, item) => acc + item.keywords.length, 0),
    [objects]
  );

  if (!isOpen) return null;

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressThumbnailForStorage(file);
      setNewImageDataUrl(dataUrl);
    } catch {}
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    if (!label) return;

    const kwList = newKeywords
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!kwList.includes(label.toLowerCase())) {
      kwList.unshift(label.toLowerCase());
    }

    const emojiChar = newEmoji.trim() || '⭐';
    addCustomParticleObject({
      label,
      kind: newImageDataUrl ? 'image' : 'emoji',
      payload: newImageDataUrl || emojiChar,
      previewEmoji: emojiChar,
      keywords: kwList,
    });

    setObjects(getAllParticleObjects());
    setNewLabel('');
    setNewKeywords('');
    setNewEmoji('⭐');
    setNewImageDataUrl(null);
    setIsAddOpen(false);
    setSelectedCategory('custom');
  };

  const handleDeleteCustom = (id: string, ev: React.MouseEvent) => {
    ev.stopPropagation();
    deleteCustomParticleObject(id);
    setObjects(getAllParticleObjects());
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] bg-slate-950/95 border border-white/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
              <span className="truncate">Bibliothèque d&apos;Objets Particules</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-mono text-cyan-200">
                {objects.length} objets · {totalSynonyms} mots-clés
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              Cliquez sur un objet pour le projeter en 3D ou prononcez son nom pendant l&apos;appel.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsAddOpen((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition active:scale-95 ${
                isAddOpen
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-rose-500/20 transition"
              title="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Formulaire d'ajout personnalisé */}
        {isAddOpen && (
          <form
            onSubmit={handleCreateCustom}
            className="px-4 sm:px-5 py-3 bg-slate-900/90 border-b border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
          >
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Nom (ex: Mon Chat, Porsche, Logo...)"
              required
              className="sm:col-span-4 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400/60"
            />
            <input
              type="text"
              value={newKeywords}
              onChange={(e) => setNewKeywords(e.target.value)}
              placeholder="Mots-clés vocaux (séparés par virgule)"
              className="sm:col-span-4 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400/60"
            />
            <div className="sm:col-span-4 flex items-center gap-1.5">
              <input
                type="text"
                value={newEmoji}
                onChange={(e) => setNewEmoji(e.target.value)}
                placeholder="Emoji"
                className="w-12 text-center bg-black/50 border border-white/15 rounded-xl px-1.5 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-400/60"
                title="Emoji associé"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1 transition shrink-0 ${
                  newImageDataUrl
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
                title="Importer une image/photo pour cet objet"
              >
                {newImageDataUrl ? <Check className="w-3.5 h-3.5" /> : <ImagePlus className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">{newImageDataUrl ? 'Photo OK' : 'Photo'}</span>
              </button>
              <button
                type="submit"
                className="flex-1 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}

        {/* Recherche + Filtres Catégories */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-white/10 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un objet, animal, monument, mot-clé (ex: Tour Eiffel, F1, drone, dragon...)"
              className="w-full bg-white/5 border border-white/15 rounded-2xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400/60"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition ${
                selectedCategory === 'all'
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              Tout ({objects.length})
            </button>
            {OBJECT_CATEGORIES.map((cat) => {
              const count = objects.filter((o) => o.category === cat.id).length;
              if (count === 0 && cat.id !== 'custom') return null;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border flex items-center gap-1 transition ${
                    selectedCategory === cat.id
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                  <span className="text-[10px] opacity-70">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grille d'objets */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scrollbar">
          {filtered.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              Aucun objet trouvé pour « {searchQuery} ». Utilisez <strong>Ajouter</strong> pour créer votre propre objet !
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectObject(item);
                    onClose();
                  }}
                  className="group relative flex items-center gap-2.5 p-2.5 rounded-2xl bg-white/[0.04] hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/40 text-left transition active:scale-95"
                >
                  <div className="w-9 h-9 rounded-xl bg-black/50 border border-white/10 flex items-center justify-center text-lg shrink-0 overflow-hidden">
                    {item.kind === 'image' ? (
                      <img src={item.payload} alt={item.label} className="w-full h-full object-cover" />
                    ) : (
                      <span>{item.previewEmoji}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">{item.label}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {item.kind === 'shape3d'
                        ? '3D Volumétrique'
                        : item.kind === 'svg'
                        ? 'Vecteur SVG 3D'
                        : item.kind === 'image'
                        ? 'Photo 3D'
                        : 'Emoji 3D'}
                    </div>
                  </div>
                  {item.isCustom && (
                    <span
                      onClick={(ev) => handleDeleteCustom(item.id, ev)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition"
                      title="Supprimer cet objet"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
