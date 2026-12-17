import { IconBookmarkFilled, IconBookmarkOff } from '@tabler/icons-react';
import { useMemo } from 'react';
import { selectPdfViewer, useWorkspaceStore } from '../store/useWorkspaceStore';
import { buildMailOverviewReport } from '../lib/mailOverviewReport';
import type { MailResource, PdfResource, Project, ProjectSecret } from '../types/workspace';
import { detokenizeText, EMPTY_SECRETS, redactTextWithSecrets } from '../lib/secret-box';
import { isSafeMarkdownHref, SafeMarkdown } from './SafeMarkdown';

interface CitationMarkdownProps {
  content: string;
  project: Project;
  targetResourceId?: string;
  referencedSourceNames?: string[];
  compact?: boolean;
}

export interface ExtractedCitation {
  rawLabel: string;
  page: number;
  pdf: PdfResource;
  quote?: string;
  tokenizedQuote?: string;
}

const DAILY_REPORT_NAME = /^Báo cáo tổng quan trong ngày (\d{4}-\d{2}-\d{2})\.pdf$/i;
const CITATION_REGEX = /`?\[(?:((?:\[\[SEC:[A-Z][A-Z0-9_]{2,63}\]\]|[^\]\n|])+?)\s*\|\s*)?tr\.\s*(\d+(?:\s*[–—-]\s*\d+)?(?:\s*[,;]\s*\d+(?:\s*[–—-]\s*\d+)?)*)\s*(?:\|\s*("(?:\\.|[^"\\\n])*"))?\s*\]`?/gi;

// encodeURIComponent leaves parentheses unescaped; source code often contains
// them, and an unmatched ')' would otherwise terminate a Markdown link early.
function citationComponent(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`);
}

function citationQuote(encoded?: string): string | undefined {
  if (!encoded) return undefined;
  try {
    const value: unknown = JSON.parse(encoded);
    return typeof value === 'string' && value.trim().length >= 8 && value.length <= 500
      ? value.trim() : undefined;
  } catch { return undefined; }
}

export function citationPages(spec: string): number[] {
  const pages = new Set<number>();
  for (const part of spec.split(/[,;]/)) {
    const match = part.trim().match(/^(\d+)(?:\s*[–—-]\s*(\d+))?$/);
    if (!match) return [];
    const start = Number(match[1]), end = Number(match[2] || match[1]);
    if (start < 1 || end < start || end > 1000) return [];
    for (let page = start; page <= end; page++) pages.add(page);
  }
  return [...pages];
}

export function findPdfForCitation(
  project: Project,
  page: number,
  targetResourceId?: string,
  referencedSourceNames?: string[],
  sourceName?: string,
  secrets: ProjectSecret[] = EMPTY_SECRETS,
): PdfResource | null {
  const pdfs = project.resources.flatMap((resource): PdfResource[] => {
    if (resource.type === 'pdf') return [resource];
    return resource.attachedPdfs || [];
  });
  const validPage = (pdf: PdfResource) => Boolean(pdf.fileUrl) &&
    Number.isInteger(page) && page >= 1 && page <= pdf.pageCount;

  const sameName = (fileName: string, label: string) => {
    const cleanFile = fileName.trim();
    const cleanLabel = label.trim();
    const detokenized = detokenizeText(cleanLabel, secrets).trim();
    return (
      cleanFile === cleanLabel ||
      redactTextWithSecrets(cleanFile, secrets) === cleanLabel ||
      cleanFile === detokenized ||
      cleanFile.toLowerCase() === cleanLabel.toLowerCase() ||
      cleanFile.toLowerCase() === detokenized.toLowerCase()
    );
  };
  if (project.dailyOverview?.pdf_version && sourceName && DAILY_REPORT_NAME.test(sourceName)) {
    const report = buildMailOverviewReport(project).reportPdf;
    if (sameName(report.fileName, sourceName)) return validPage(report) ? report : null;
  }
  let candidates: PdfResource[];
  if (targetResourceId) {
    const resource = project.resources.find((item) => item.id === targetResourceId);
    candidates = resource?.type === 'pdf' ? [resource] : resource?.attachedPdfs || pdfs.filter((pdf) => pdf.id === targetResourceId);
  } else {
    candidates = referencedSourceNames?.length
      ? pdfs.filter((pdf) => referencedSourceNames.some((name) => sameName(pdf.fileName, name)))
      : project.resources.filter((item) => item.selected).flatMap((resource): PdfResource[] =>
          resource.type === 'pdf' ? [resource] : resource.attachedPdfs || []);
  }
  if (sourceName) {
    const trimmedSource = sourceName.trim();
    candidates = candidates.filter((pdf) => sameName(pdf.fileName, trimmedSource));
    if (candidates.length === 0) {
      candidates = pdfs.filter((pdf) => sameName(pdf.fileName, trimmedSource));
    }
  }
  const validCandidates = candidates.filter(validPage);
  if (validCandidates.length === 1) return validCandidates[0];
  // When an explicit filename matches duplicate uploads of the same PDF, pick
  // the currently selected copy or the most recently uploaded copy.
  if (sourceName && validCandidates.length > 1) {
    const selectedIds = new Set(
      project.resources.filter((item) => item.selected).map((item) => item.id)
    );
    const selectedMatches = validCandidates.filter((pdf) => selectedIds.has(pdf.id));
    const pool = selectedMatches.length > 0 ? selectedMatches : validCandidates;
    return [...pool].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  }
  return null;
}

export function extractCitationEntries(
  content: string,
  project: Project,
  referencedSourceNames?: string[],
  secrets: ProjectSecret[] = EMPTY_SECRETS,
): ExtractedCitation[] {
  const seen = new Set<string>();
  const results: ExtractedCitation[] = [];
  const regex = new RegExp(CITATION_REGEX.source, 'gi');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    const sourceName = match[1]?.trim();
    for (const page of citationPages(match[2])) {
      const rawLabel = sourceName ? `${detokenizeText(sourceName, secrets)} | tr. ${page}` : `tr. ${page}`;
      const pdf = findPdfForCitation(project, page, undefined, referencedSourceNames, sourceName, secrets);
      if (!pdf) continue;
      const tokenizedQuote = citationQuote(match[3]);
      const quote = tokenizedQuote ? detokenizeText(tokenizedQuote, secrets) : undefined;
      const dedupeKey = `${pdf.id}:${page}:${quote || ""}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      results.push({ rawLabel, page, pdf, quote, tokenizedQuote });
    }
  }

  return results;
}

/**
 * Render compact citation chips while preserving the source quote in the target.
 * Legacy page lists and ranges remain readable without guessing a passage.
 */
function preprocessCitations(markdown: string) {
  const reports: { date: string; page: number; quote?: string }[] = [];
  let lastReportEnd = -1;
  const text = markdown.replace(CITATION_REGEX, (full, sourceName: string | undefined, spec: string, encodedQuote: string | undefined, offset: number) => {
    const pages = citationPages(spec);
    if (!pages.length) return full;
    const date = sourceName?.trim().match(DAILY_REPORT_NAME)?.[1];
    // Daily reports are generated separately from uploaded documents. Keep the
    // passage outside the URL and retain all quotes in the citations dialog.
    if (date) {
      const previous = reports.at(-1);
      const adjacent = previous && previous.date === date && pages.length === 1 &&
        previous.page === pages[0] && /^[ \t]*$/.test(markdown.slice(lastReportEnd, offset));
      lastReportEnd = offset + full.length;
      if (adjacent) return '';
      return pages.map(page => {
        const index = reports.push({ date, page, quote: citationQuote(encodedQuote) }) - 1;
        return '[Báo cáo ' + date.split('-').reverse().join('/') + ' | tr. ' + page + '](#daily-report:' + index + ')';
      }).join(' ');
    }
    return pages.map((page) => {
      const label = sourceName ? `${sourceName.trim()} | tr. ${page}` : `tr. ${page}`;
      return `[${label}](#cite:${page}:${citationComponent(label)}:${citationComponent(sourceName?.trim() || '')}:${citationComponent(citationQuote(encodedQuote) || '')})`;
    }).join(' ');
  });
  return { text: text.replace(MAIL_MARKER, '[Thư](#mail:$1)'), reports };
}

// Older conversations embedded percent-encoded passages in Markdown destinations.
const MAIL_MARKER = /\[Thư \| ([\w-]+)\]/g;

function normalizeMailCitations(content: string): string {
  return content
    .replace(/\[Thư\]\\?\(#mail:([\w-]+)(?::[^()\s]*)?\\?\)/g, '[Thư | $1]')
    .replace(/(\[Thư \| ([\w-]+)\])(?:[ \t]+\[Thư \| \2\])+/g, '$1')
    .replace(/\\\*\\\*([^\n]+?)\\\*\\\*/g, '**$1**');
}

export function copyableAnswer(content: string, project: Project): string {
  return normalizeMailCitations(content).replace(MAIL_MARKER, (_, id: string) => {
    const mail = project.resources.find(r => r.type === 'mail' && r.id === id);
    return mail?.type === 'mail' ? '(Nguồn thư: ' + mail.subject + ')' : '(Nguồn thư không còn trong dự án)';
  });
}

export function CitationMarkdown({
  content,
  project,
  targetResourceId,
  referencedSourceNames,
  compact = false,
}: CitationMarkdownProps) {
  const openPdfViewer = useWorkspaceStore((s) => s.openPdfViewer);
  const pdfViewer = useWorkspaceStore(selectPdfViewer);
  const secrets = useWorkspaceStore((s) => s.projectSecrets[project.id] ?? EMPTY_SECRETS);

  const openMail = useWorkspaceStore(s => s.openMailViewer);
  const openReport = useWorkspaceStore((s) => s.openMailOverviewReportPdf);
  const { text: processedContent, reports } = useMemo(() => {
    // Legacy chats stored only a sanitized subject. Never guess between duplicate mail threads.
    const legacy = normalizeMailCitations(content).replace(/\(Nguồn: ([^\n)]{1,180})\)/g, (full, label: string) => {
      const mails = project.resources.filter(r => r.type === 'mail' &&
        redactTextWithSecrets(r.subject, secrets).replace(/[\[\]|\n\r]/g, '').trim() === label.trim());
      if (mails.length === 1) return `[Thư](#mail:${citationComponent(mails[0].id)}:)`;
      if (project.dailyOverview && label === `Báo cáo tổng quan trong ngày ${project.dailyOverview.date}.md`) {
        return '[Báo cáo tổng quan trong ngày](#daily-report)';
      }
      return full;
    });
    return preprocessCitations(legacy);
  }, [content, project, secrets]);

  return (
    <div className={`markdown-content ${compact ? 'markdown-compact' : ''}`}>
      <SafeMarkdown
        secrets={secrets}
        components={{
          a: ({ href, children, ...rest }) => {
            if (href?.startsWith('#daily-report:')) {
              const report = reports[Number(href.slice('#daily-report:'.length))];
              if (!report) return <span>{children}</span>;
              return (
                <button type="button" title={`Mở báo cáo ngày ${report.date} tại trang ${report.page}`}
                  className="inline-flex items-center gap-1 mx-0.5 rounded-md px-2 py-0.5 text-xs font-semibold bg-[var(--surface-control)] hover:bg-[var(--accent)] cursor-pointer"
                  onClick={() => openReport(project.id, report)}>
                  <IconBookmarkFilled size={12} />{children}
                </button>
              );
            }
            if (href === '#daily-report') {
              return <button type="button" className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs bg-[var(--surface-control)]"
                onClick={() => openReport(project.id)}><IconBookmarkFilled size={12} />{children}</button>;
            }
            if (href?.startsWith('#mail:')) {
              const [, id] = href.split(':');
              const mail = project.resources.find((r): r is MailResource =>
                r.type === 'mail' && citationComponent(r.id) === id);
              if (!mail) return <span className="text-xs text-[var(--text-muted)]">Thư không còn trong dự án</span>;
              return (
                <button type="button" title={`Mở nguồn thư · ${mail.senderEmail} · ${mail.subject}`}
                  onClick={() => openMail(project.id, mail.id)}
                  className="inline-flex max-w-full items-center gap-1 align-baseline mx-0.5 px-2 py-0.5 rounded-[6px] text-xs font-semibold bg-[var(--surface-control)] hover:bg-[var(--accent)] cursor-pointer">
                  <IconBookmarkFilled size={12} className="shrink-0" />
                  <span className="truncate">{mail.subject || mail.senderEmail}</span>
                </button>
              );
            }
            if (href && href.startsWith('#cite:')) {
              const [, pagePart, encodedLabel, encodedSource, encodedQuote] = href.split(':');
              const pageNum = Number(pagePart);
              let label: string, sourceName: string | undefined, quote: string | undefined;
              try {
                label = encodedLabel ? decodeURIComponent(encodedLabel) : `tr. ${pageNum}`;
                sourceName = encodedSource ? decodeURIComponent(encodedSource) : undefined;
                quote = encodedQuote ? decodeURIComponent(encodedQuote) : undefined;
              } catch { return <span>{children}</span>; }
              const targetPdf = findPdfForCitation(
                project,
                pageNum,
                targetResourceId,
                referencedSourceNames,
                sourceName,
                secrets,
              );

              const rangeEnd = Number(label.match(/[–-]\s*(\d+)$/)?.[1] ?? pageNum);
              const resolvedLabel = detokenizeText(label, secrets);
              if (!targetPdf || rangeEnd < pageNum || rangeEnd > targetPdf.pageCount) {
                return (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title={`Tài liệu không tồn tại (${resolvedLabel})`}
                    className="inline-flex items-center gap-1 align-baseline mx-0.5 px-2 py-0.5 rounded-[6px] bg-[var(--surface-recessed)] text-[var(--text-muted)] text-[12px] leading-[16px] font-medium opacity-75 cursor-not-allowed select-none"
                  >
                    <IconBookmarkOff size={12} stroke={1.75} className="shrink-0 opacity-75" />
                    <span>Tài liệu không tồn tại</span>
                  </button>
                );
              }

              const resolvedQuote = quote ? detokenizeText(quote, secrets) : undefined;
              label = resolvedLabel;
              const isCurrentlyFocused =
                Boolean(targetPdf) &&
                pdfViewer?.resourceId === targetPdf?.id &&
                pdfViewer?.targetPage === pageNum &&
                pdfViewer?.citationQuote === resolvedQuote;

              return (
                <button
                  type="button"
                  title={
                    targetPdf
                      ? `Mở ${targetPdf.fileName} tại ${label}`
                      : `Xem trích dẫn ${label}`
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (targetPdf) {
                      openPdfViewer(project.id, targetPdf.id, {
                        page: pageNum,
                        citationLabel: label,
                        citationQuote: resolvedQuote,
                        citationTokenizedQuote: quote,
                      });
                    }
                  }}
                  className={`inline-flex items-center gap-1 align-baseline mx-0.5 px-2 py-0.5 rounded-[6px] text-[12px] leading-[16px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    isCurrentlyFocused
                      ? 'bg-[var(--surface-control)] text-[var(--accent-ink)] hover:bg-[var(--accent)] hover:text-[var(--primary-500)]'
                      : 'bg-[var(--surface-control)] text-[var(--text)] hover:bg-[var(--accent)] hover:text-[var(--primary-500)]'
                  }`}
                >
                  <IconBookmarkFilled
                    size={12}
                    className={`shrink-0 ${isCurrentlyFocused ? 'text-current' : 'opacity-80'}`}
                  />
                  <span>{children}</span>
                </button>
              );
            }

            if (!isSafeMarkdownHref(href)) {
              return <span className="text-[var(--text-muted)]">{children}</span>;
            }

            return (
              <a
                href={href}
                target={href?.startsWith('#') ? undefined : '_blank'}
                rel="noopener noreferrer"
                className="text-[var(--accent-ink)] hover:underline"
                {...rest}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {processedContent}
      </SafeMarkdown>
    </div>
  );
}
