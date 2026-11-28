import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage } from '../components/SafeImage';

export function GalleryPage() {
  const { galleryImages, loading } = useApp();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryImages.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + galleryImages.length) % galleryImages.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, galleryImages.length]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-10 sm:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 px-1">
        <h1 className="font-display text-6xl sm:text-8xl font-extrabold text-teal-950 tracking-tighter leading-none">
          Galleria
        </h1>
        <p className="text-base text-slate-600 max-w-sm md:text-right">
          Immagini dal nostro salone di toelettatura a Catania e dei nostri ospiti a quattro zampe.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-[4/3] rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : galleryImages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
          Nessuna foto disponibile al momento.
        </div>
      ) : (
        // Masonry wall with alternating photo heights
        <div className="columns-2 lg:columns-3 gap-3 sm:gap-4">
          {galleryImages.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`group relative mb-3 sm:mb-4 block w-full break-inside-avoid overflow-hidden rounded-3xl bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-700 ${
                ['aspect-[3/4]', 'aspect-[4/3]', 'aspect-square', 'aspect-[4/5]'][idx % 4]
              }`}
            >
              <SafeImage
                src={img.url}
                alt={img.caption || 'Foto salone Animal World Catania'}
                className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
              />
              {img.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pb-3 pt-10 text-xs sm:text-sm font-semibold text-white md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 transition-opacity">
                  {img.caption}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {selectedIndex !== null && galleryImages[selectedIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Visualizzazione foto"
          onClick={() => setSelectedIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              aria-label="Chiudi immagine"
              className="self-end mb-3 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="relative w-full bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center max-h-[75vh]">
              <img
                src={galleryImages[selectedIndex].url}
                alt={galleryImages[selectedIndex].caption || 'Foto ingrandita'}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto precedente"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + galleryImages.length) % galleryImages.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-xl bg-black/50 hover:bg-black/75 text-white flex items-center justify-center"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto successiva"
                    onClick={() => setSelectedIndex((selectedIndex + 1) % galleryImages.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-xl bg-black/50 hover:bg-black/75 text-white flex items-center justify-center"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {galleryImages[selectedIndex].caption && (
              <p className="mt-3 text-sm text-slate-200 text-center">
                {galleryImages[selectedIndex].caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
