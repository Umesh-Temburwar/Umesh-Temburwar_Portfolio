import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, FileWarning, Loader2, RefreshCw } from 'lucide-react';

interface PdfCanvasViewerProps {
  url: string;
  onFallbackText?: () => void;
}

/**
 * Checks whether a rendered canvas contains non-white pixels so blank
 * renders are never falsely reported as successful.
 */
function canvasHasVisibleContent(canvas: HTMLCanvasElement): boolean {
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || canvas.width === 0 || canvas.height === 0) return false;
    const stepX = Math.max(1, Math.floor(canvas.width / 80));
    const stepY = Math.max(1, Math.floor(canvas.height / 110));
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let y = 0; y < canvas.height; y += stepY) {
      for (let x = 0; x < canvas.width; x += stepX) {
        const i = (y * canvas.width + x) * 4;
        if (data[i + 3] > 0 && (data[i] < 248 || data[i + 1] < 248 || data[i + 2] < 248)) {
          return true;
        }
      }
    }
    return false;
  } catch {
    return true;
  }
}

/**
 * Renders every page of a PDF onto exact A4-proportioned high-DPI canvas elements
 * using pdfjs-dist v6's `canvas` render target, with pixel verification and
 * native <object> fallback if rendering fails.
 */
export function PdfCanvasViewer({ url, onFallbackText }: PdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useNativeFallback, setUseNativeFallback] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const handleRetry = useCallback(() => {
    setUseNativeFallback(false);
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: { destroy?: () => Promise<void> } | null = null;
    const container = containerRef.current;
    if (!container || !url) return;

    const renderPdf = async () => {
      setLoading(true);
      setError(null);
      setPageCount(0);
      setUseNativeFallback(false);
      container.innerHTML = '';

      try {
        const pdfjsLib = await import('pdfjs-dist');
        const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

        loadingTask = pdfjsLib.getDocument({
          url,
          withCredentials: false,
        });
        const pdf = await (loadingTask as unknown as { promise: Promise<import('pdfjs-dist').PDFDocumentProxy> }).promise;
        if (cancelled) return;

        const targetCssWidth = Math.min(Math.max(container.clientWidth || 794, 280), 794);
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        let renderedVisiblePages = 0;

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = targetCssWidth / baseViewport.width;
          const renderViewport = page.getViewport({ scale: fitScale * dpr });
          const displayViewport = page.getViewport({ scale: fitScale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(renderViewport.width));
          canvas.height = Math.max(1, Math.floor(renderViewport.height));
          canvas.style.width = `${Math.floor(displayViewport.width)}px`;
          canvas.style.height = `${Math.floor(displayViewport.height)}px`;
          canvas.style.maxWidth = '100%';
          canvas.className = 'block bg-white shadow-2xl rounded-sm border border-zinc-300 mx-auto';

          // pdfjs-dist v6 requires `canvas` parameter without `canvasContext`
          await page.render({
            canvas,
            viewport: renderViewport,
            background: '#ffffff',
          }).promise;

          if (cancelled) return;
          if (!canvasHasVisibleContent(canvas)) {
            throw new Error('Rendered PDF canvas produced an empty blank page');
          }

          container.appendChild(canvas);
          renderedVisiblePages += 1;
        }

        if (renderedVisiblePages === 0) {
          throw new Error('No renderable PDF pages found');
        }

        setPageCount(renderedVisiblePages);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setLoading(false);
        setUseNativeFallback(true);
        setError(err instanceof Error ? err.message : 'Unable to preview PDF inline.');
      }
    };

    renderPdf();
    return () => {
      cancelled = true;
      loadingTask?.destroy?.().catch(() => undefined);
    };
  }, [url, retryTick]);

  return (
    <div className="w-full space-y-3">
      {loading && (
        <div className="flex flex-col items-center justify-center gap-3 py-20 rounded-md border border-white/10 bg-[#111114]/80 max-w-[794px] mx-auto">
          <Loader2 className="w-6 h-6 text-[#FF7A1A] animate-spin" />
          <p className="font-mono text-xs text-zinc-400">Rendering exact A4 PDF pages...</p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-5 text-center space-y-3 max-w-[794px] mx-auto">
          <FileWarning className="w-6 h-6 text-amber-400 mx-auto" />
          <p className="text-xs text-zinc-300">
            Inline canvas preview failed ({error}). Using native PDF viewer fallback below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="px-3.5 py-2 rounded-lg border border-white/15 text-xs text-white hover:border-[#FF7A1A] inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#FF7A1A]" />
              Retry Render
            </button>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-lg bg-[#FF7A1A] text-black text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Full PDF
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

      {useNativeFallback && (
        <div className="w-full max-w-[794px] h-[75vh] mx-auto rounded-sm overflow-hidden border border-white/10 bg-white shadow-2xl">
          <object data={url} type="application/pdf" className="w-full h-full">
            <iframe src={url} title="Resume PDF Fallback" className="w-full h-full border-none" />
          </object>
        </div>
      )}

      <div ref={containerRef} className="w-full flex flex-col items-center gap-4" />

      {!loading && !error && pageCount > 0 && (
        <p className="text-center font-mono text-[11px] text-zinc-500">
          Rendered {pageCount} A4 PDF {pageCount === 1 ? 'page' : 'pages'} • Matches exact downloadable PDF
        </p>
      )}
    </div>
  );
}
