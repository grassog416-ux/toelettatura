import { useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteAdminGalleryImage,
  reorderAdminGallery,
  uploadGalleryImageFile,
} from '../../lib/api';
import { SafeImage } from '../../components/SafeImage';
import { showError } from '../../lib/formatters';

export function AdminGalleryPage() {
  const { galleryImages, refreshPublicData } = useApp();
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Seleziona una foto da caricare.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      await uploadGalleryImageFile(file, caption);
      await refreshPublicData();
      setFile(null);
      setCaption('');
      const input = document.getElementById('gallery-file-input') as HTMLInputElement | null;
      if (input) input.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante il caricamento della foto.');
    } finally {
      setUploading(false);
    }
  };

  const moveImage = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= galleryImages.length) return;
    const copy = [...galleryImages];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    try {
      await reorderAdminGallery(copy);
      await refreshPublicData();
    } catch (err) {
      showError(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAdminGalleryImage(id);
      await refreshPublicData();
    } catch (err) {
      showError(err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Galleria foto</h1>
        <p className="text-sm text-slate-600">
          Carica nuove foto dal telefono o dal computer. Le immagini vengono compresse
          automaticamente prima dell’invio.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="gallery-file-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Scegli immagine *
            </label>
            <input
              id="gallery-file-input"
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-teal-50 file:text-teal-800 file:font-semibold hover:file:bg-teal-100"
            />
          </div>
          <div>
            <label
              htmlFor="gallery-caption"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Didascalia (facoltativa)
            </label>
            <input
              id="gallery-caption"
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Es. Bagno completo Barboncino"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="min-h-[46px] inline-flex items-center gap-2 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold text-sm"
        >
          <ImagePlus className="w-4 h-4" />
          {uploading ? 'Compressione e caricamento...' : 'Carica foto in galleria'}
        </button>
      </form>

      {/* Existing Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {galleryImages.map((img, idx) => (
          <div
            key={img.id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between"
          >
            <div className="aspect-[4/3] bg-slate-100">
              <SafeImage
                src={img.url}
                alt={img.caption || 'Foto galleria'}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3.5 space-y-3">
              <p className="text-xs text-slate-700 font-medium truncate">
                {img.caption || 'Senza didascalia'}
              </p>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImage(idx, -1)}
                    aria-label="Sposta su"
                    className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 disabled:opacity-30 flex items-center justify-center"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === galleryImages.length - 1}
                    onClick={() => moveImage(idx, 1)}
                    aria-label="Sposta giù"
                    className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 disabled:opacity-30 flex items-center justify-center"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>

                {!img.id.startsWith('default-') && (
                  <button
                    type="button"
                    onClick={() => handleDelete(img.id)}
                    aria-label="Elimina foto"
                    className="min-h-[38px] px-3 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Elimina
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
