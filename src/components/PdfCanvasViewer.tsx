import { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileWarning, Loader2 } from 'lucide-react';

interface PdfCanvasViewerProps {
  url: string;
  onFallbackText?: () => void;
}

/**
 * Renders every page of a PDF onto responsive high-DPI canvas elements so
 * desktop and mobile browsers alike never hit blank cross-origin PDF iframes.
 */
export function PdfCanvasViewer({ url, onFallbackText }: PdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container || !url) return;

    const renderPdf = async () => {
      setLoading(true);
      setError(null);
      setPageCount(0);
      container.innerHTML = '';

      try {
        const pdfjsLib = await import('pdfjs-dist');
        const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

        const loadingTask = pdfjsLib.getDocument({
          url,
          withCredentials: false,
        });
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        setPageCount(pdf.numPages);

        const targetCssWidth = Math.min(container.clientWidth || 820, 820);
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = targetCssWidth / baseViewport.width;
          const renderViewport = page.getViewport({ scale: fitScale * dpr });
          const displayViewport = page.getViewport({ scale: fitScale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(renderViewport.width);
          canvas.height = Math.floor(renderViewport.height);
          canvas.style.width = `${Math.floor(displayViewport.width)}px`;
          canvas.style.height = 'auto';
          canvas.style.maxWidth = '100%';
          canvas.className = 'block bg-white shadow-2xl rounded-sm border border-zinc-300 mx-auto';

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          await page.render({
            canvasContext: ctx,
            viewport: renderViewport,
            canvas,
          }).promise;

          if (cancelled) return;
          container.appendChild(canvas);
        }
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setLoading(false);
        setError(err instanceof Error ? err.message : 'Unable to preview PDF inline.');
      }
    };

    renderPdf();
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <div className="w-full space-y-3">
      {loading && (
        <div className="flex flex-col items-center justify-center gap-3 py-20 rounded-md border border-white/10 bg-[#111114]/80">
          <Loader2 className="w-6 h-6 text-[#FF7A1A] animate-spin" />
          <p className="font-mono text-xs text-zinc-400">Rendering PDF pages...</p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-5 text-center space-y-3">
          <FileWarning className="w-6 h-6 text-amber-400 mx-auto" />
          <p className="text-xs text-zinc-300">
            Could not render inline PDF preview ({error}).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-lg bg-[#FF7A1A] text-black text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open PDF Directly
            </a>
            {onFallbackText && (
              <button
                type="button"
                onClick={onFallbackText}
                className="px-3.5 py-2 rounded-lg border border-white/15 text-xs text-zinc-200 hover:border-[#FF7A1A]"
              >
                Switch to Text View
              </button>
            )}
          </div>
        </div>
      )}

      <div ref={containerRef} className="w-full flex flex-col items-center gap-4" />

      {!loading && !error && pageCount > 0 && (
        <p className="text-center font-mono text-[11px] text-zinc-500">
          Rendered {pageCount} PDF {pageCount === 1 ? 'page' : 'pages'} • Matches exact downloadable PDF
        </p>
      )}
    </div>
  );
}
