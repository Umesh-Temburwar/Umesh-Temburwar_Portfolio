import { useMemo } from 'react';
import { usePortfolio } from '../context/PortfolioContext';

export interface ResumeMetadata {
  url: string;
  downloadUrl?: string;
  filename: string;
  size: number | null;
  uploadedAt: string | null;
  exists: boolean;
  isFallback?: boolean;
}

export function useResume() {
  const { data, isLoading, lastSaved } = usePortfolio();
  const pdfUrl = data.resume?.pdfUrl || '';
  const exists = Boolean(data.resume?.exists && pdfUrl);

  const cacheBustedUrl = useMemo(() => {
    if (!pdfUrl) return '';
    if (pdfUrl.startsWith('data:')) return pdfUrl;
    const separator = pdfUrl.includes('?') ? '&' : '?';
    const rawVersion = data.resume?.syncedAt || lastSaved;
    const version = rawVersion ? encodeURIComponent(rawVersion) : 'latest';
    return `${pdfUrl}${separator}v=${version}`;
  }, [pdfUrl, data.resume?.syncedAt, lastSaved]);

  return {
    url: cacheBustedUrl || pdfUrl,
    downloadUrl: cacheBustedUrl || pdfUrl,
    filename: data.resume?.syncedProfile?.roleName
      ? `${data.resume.syncedProfile.fullName}_${data.resume.syncedProfile.roleName}_Resume.pdf`.replace(/\s+/g, '_')
      : 'Umesh_Temburwar_Resume.pdf',
    size: null,
    uploadedAt: lastSaved,
    exists,
    isFallback: false,
    isLoading,
    error: null as string | null,
    refresh: async () => undefined,
  };
}
