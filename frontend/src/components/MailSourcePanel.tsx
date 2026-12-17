import { IconFileTypePdf, IconX } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { apiRequest } from '../lib/api-client';
import { detokenizeText, EMPTY_SECRETS } from '../lib/secret-box';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import type { MailResource } from '../types/workspace';

const sourceSchema = z.object({
  sender: z.string(), received: z.string(), body: z.string(), snippet: z.boolean(),
});

export function MailSourcePanel({ projectId, mail }: { projectId: string; mail: MailResource }) {
  const close = useWorkspaceStore(s => s.closeSourceViewer);
  const openPdf = useWorkspaceStore(s => s.openPdfViewer);
  const secrets = useWorkspaceStore(s => s.projectSecrets[projectId] ?? EMPTY_SECRETS);
  const [source, setSource] = useState<z.infer<typeof sourceSchema> | null | undefined>();
  useEffect(() => {
    const controller = new AbortController();
    const path = `/api/projects/${encodeURIComponent(projectId)}/emails/${encodeURIComponent(mail.id)}/source`;
    apiRequest(path, { signal: controller.signal })
      .then(data => sourceSchema.parse(data))
      .then(data => { if (!controller.signal.aborted) setSource(data); })
      .catch(() => { if (!controller.signal.aborted) setSource(null); });
    return () => controller.abort();
  }, [projectId, mail.id]);

  return (
    <section aria-label="Nguồn thư" className="flex min-h-0 flex-1 flex-col text-[var(--text)]">
      <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
        <strong>Nguồn thư</strong>
        <button type="button" aria-label="Đóng thư" onClick={close} className="rounded-md p-2 hover:bg-[var(--surface-control)]"><IconX size={18} /></button>
      </header>
      <article className="overflow-y-auto p-5 break-words">
        <h2 className="mb-2 text-lg font-semibold">{mail.subject}</h2>
        <p className="text-sm">{source?.sender ? detokenizeText(source.sender, secrets) : mail.senderEmail}</p>
        {source?.received && <p className="text-sm text-[var(--text-muted)]">{detokenizeText(source.received, secrets)}</p>}
        <div className="my-5 whitespace-pre-wrap leading-relaxed" aria-live="polite">
          {source === undefined ? 'Đang tải thư…' : source === null ? 'Không tải được thư gốc.' : <>
            {source.snippet && source.body && <p className="text-sm text-[var(--text-muted)]">Chỉ có bản xem trước</p>}
            {detokenizeText(source.body, secrets) || 'Thư không có nội dung văn bản.'}
          </>}
        </div>
        {mail.attachedPdfs?.map(pdf => (
          <button key={pdf.id} type="button" disabled={!pdf.fileUrl} onClick={() => openPdf(projectId, pdf.id)}
            className="mt-2 flex max-w-full items-center gap-2 rounded-lg bg-[var(--surface-control)] px-3 py-2 text-sm disabled:opacity-50">
            <IconFileTypePdf size={18} className="shrink-0" /><span className="truncate">{pdf.fileName}</span>
          </button>
        ))}
      </article>
    </section>
  );
}
