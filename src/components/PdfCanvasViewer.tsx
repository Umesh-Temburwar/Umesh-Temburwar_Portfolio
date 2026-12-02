import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, FileWarning, Loader2, RefreshCw, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

interface PdfCanvasViewerProps {
  url: string;
  onFallbackText?: () => void;
}

interface PdfLinkRect {
  id: string;
  href: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

interface RenderedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
  links: PdfLinkRect[];
}

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.25;
const BASE_PAGE_WIDTH_PX = 794;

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
 * Converts a data: URI or remote/public PDF URL into raw bytes and a safe
 * Blob URL so both pdfjs-dist and native fallback/open-in-tab work reliably.
 */
async function loadPdfBytes(sourceUrl: string, signal: AbortSignal): Promise<{ bytes: Uint8Array; blobUrl: string }> {
  if (sourceUrl.startsWith('data:')) {
    const commaIdx = sourceUrl.indexOf(',');
    if (commaIdx === -1) throw new Error('Invalid PDF data URI');
    const meta = sourceUrl.slice(0, commaIdx);
    const payload = sourceUrl.slice(commaIdx + 1);
    let bytes: Uint8Array;
    if (meta.includes(';base64')) {
      const binary = atob(payload);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
    } else {
      bytes = new TextEncoder().encode(decodeURIComponent(payload));
    }
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    return { bytes, blobUrl: URL.createObjectURL(blob) };
  }

  const response = await fetch(sourceUrl, { signal, credentials: 'same-origin' });
  if (!response.ok) {
    throw new Error(`Failed to fetch PDF (${response.status})`);
  }
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error('PDF file not found at target URL');
  }
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength < 4) {
    throw new Error('Empty or truncated PDF file');
  }
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  return { bytes, blobUrl: URL.createObjectURL(blob) };
}

function PdfPageCard({ page, zoom }: { page: RenderedPdfPage; zoom: number }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';
    host.appendChild(page.canvas);
  }, [page]);

  const targetWidthPx = Math.round(BASE_PAGE_WIDTH_PX * zoom);

  return (
    <div
      className="relative mx-auto bg-white shadow-2xl rounded-sm border border-zinc-300/90 overflow-hidden transition-[width] duration-200"
      style={{
        width: zoom <= 1 ? '100%' : `${targetWidthPx}px`,
        maxWidth: zoom <= 1 ? `${targetWidthPx}px` : 'none',
        aspectRatio: `${page.width} / ${page.height}`,
      }}
    >
      <div ref={hostRef} className="w-full h-full" />

      {page.links.length > 0 && (
        <div className="absolute inset-0 pointer-events-none">
          {page.links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Open ${link.href}`}
              title={link.href}
              className="pointer-events-auto absolute rounded-[2px] transition-colors hover:bg-[#FF6A00]/15 focus:outline-none focus:ring-1 focus:ring-[#FF6A00]"
              style={{
                left: `${link.leftPct}%`,
                top: `${link.topPct}%`,
                width: `${link.widthPct}%`,
                height: `${link.heightPct}%`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Renders every page of a PDF onto exact A4-proportioned high-DPI canvas elements
 * with clickable link annotations, zoom controls, pixel verification, and
 * native <object> fallback if rendering fails.
 */
export function PdfCanvasViewer({ url, onFallbackText }: PdfCanvasViewerProps) {
  const [pages, setPages] = useState<RenderedPdfPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useNativeFallback, setUseNativeFallback] = useState(false);
  const [safeUrl, setSafeUrl] = useState<string>(url);
  const [zoom, setZoom] = useState(1);
  const [retryTick, setRetryTick] = useState(0);

  const handleRetry = useCallback(() => {
    setUseNativeFallback(false);
    setRetryTick((t) => t + 1);
  }, []);

  const zoomPercent = useMemo(() => Math.round(zoom * 100), [zoom]);

  useEffect(() => {
    let cancelled = false;
    let objectUrlToRevoke: string | null = null;
    let loadingTask: { destroy?: () => Promise<void> } | null = null;
    const abortController = new AbortController();

    if (!url) return;

    const renderPdf = async () => {
      setLoading(true);
      setError(null);
      setPages([]);
      setUseNativeFallback(false);

      try {
        const [{ bytes, blobUrl }, pdfjsLib] = await Promise.all([
          loadPdfBytes(url, abortController.signal),
          import('pdfjs-dist'),
        ]);

        if (cancelled) {
          URL.revokeObjectURL(blobUrl);
          return;
        }

        objectUrlToRevoke = blobUrl;
        setSafeUrl(blobUrl);

        pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

        loadingTask = pdfjsLib.getDocument({
          data: bytes,
        });
        const pdf = await (loadingTask as unknown as { promise: Promise<import('pdfjs-dist').PDFDocumentProxy> }).promise;
        if (cancelled) return;

        // Render at high resolution so zooming up to 200% and Retina displays remain sharp
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const renderScaleBoost = Math.max(dpr, 2);
        const renderedPages: RenderedPdfPage[] = [];

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = BASE_PAGE_WIDTH_PX / baseViewport.width;
          const displayViewport = page.getViewport({ scale: fitScale });
          const renderViewport = page.getViewport({ scale: fitScale * renderScaleBoost });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(renderViewport.width));
          canvas.height = Math.max(1, Math.floor(renderViewport.height));
          canvas.style.width = '100%';
          canvas.style.height = 'auto';
          canvas.style.display = 'block';

          await page.render({
            canvas,
            viewport: renderViewport,
            background: '#ffffff',
          }).promise;

          if (cancelled) return;
          if (!canvasHasVisibleContent(canvas)) {
            throw new Error('Rendered PDF canvas produced an empty blank page');
          }

          // Extract clickable link annotations and map PDF rects to percentage coordinates
          let links: PdfLinkRect[] = [];
          try {
            const annotations = await page.getAnnotations();
            links = annotations
              .filter((ann: { subtype?: string; url?: string; rect?: number[] }) => ann.subtype === 'Link' && ann.url && Array.isArray(ann.rect))
              .map((ann: { url?: string; rect?: number[] }, idx: number) => {
                const [x1, y1] = displayViewport.convertToViewportPoint(ann.rect![0], ann.rect![1]);
                const [x2, y2] = displayViewport.convertToViewportPoint(ann.rect![2], ann.rect![3]);
                const left = Math.min(x1, x2);
                const top = Math.min(y1, y2);
                const width = Math.abs(x2 - x1);
                const height = Math.abs(y2 - y1);
                return {
                  id: `${pageNum}-${idx}`,
                  href: ann.url!,
                  leftPct: (left / displayViewport.width) * 100,
                  topPct: (top / displayViewport.height) * 100,
                  widthPct: (width / displayViewport.width) * 100,
                  heightPct: (height / displayViewport.height) * 100,
                };
              })
              .filter((l: PdfLinkRect) => l.widthPct > 0 && l.heightPct > 0);
          } catch {
            links = [];
          }

          renderedPages.push({
            pageNumber: pageNum,
            width: displayViewport.width,
            height: displayViewport.height,
            canvas,
            links,
          });
        }

        if (renderedPages.length === 0) {
          throw new Error('No renderable PDF pages found');
        }

        setPages(renderedPages);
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
      abortController.abort();
      loadingTask?.destroy?.().catch(() => undefined);
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [url, retryTick]);

  return (
    <div className="w-full space-y-3">
      {!loading && !error && pages.length > 0 && (
        <div className="no-print flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111114]/90 px-3 py-2 text-xs">
          <span className="font-mono text-[11px] text-zinc-400">
            {pages.length} {pages.length === 1 ? 'Page' : 'Pages'} • A4
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              className="p-1.5 rounded-lg border border-white/10 text-zinc-300 hover:border-[#FF7A1A] hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom to 100%"
              className="px-2.5 py-1 rounded-lg font-mono text-[11px] text-zinc-200 hover:text-white hover:bg-white/5 transition-colors min-w-[52px]"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              className="p-1.5 rounded-lg border border-white/10 text-zinc-300 hover:border-[#FF7A1A] hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="p-1.5 rounded-lg border border-white/10 text-zinc-300 hover:border-[#FF7A1A] hover:text-white transition-colors ml-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center gap-3 py-24 rounded-xl border border-white/10 bg-[#111114]/80 max-w-[794px] mx-auto">
          <Loader2 className="w-6 h-6 text-[#FF7A1A] animate-spin" />
          <p className="font-mono text-xs text-zinc-400">Rendering A4 PDF...</p>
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
              href={safeUrl}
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
          <object data={safeUrl} type="application/pdf" className="w-full h-full">
            <iframe src={safeUrl} title="Resume PDF Fallback" className="w-full h-full border-none" />
          </object>
        </div>
      )}

      {!loading && !error && pages.length > 0 && (
        <div className="w-full overflow-x-auto pb-2">
          <div className="flex flex-col items-center gap-4 min-w-full">
            {pages.map((page) => (
              <PdfPageCard key={page.pageNumber} page={page} zoom={zoom} />
            ))}
          </div>
        </div>
      )}

      {!loading && !error && pages.length > 0 && (
        <p className="text-center font-mono text-[11px] text-zinc-500">
          Rendered {pages.length} A4 PDF {pages.length === 1 ? 'page' : 'pages'} • Interactive links enabled
        </p>
      )}
    </div>
  );
}
