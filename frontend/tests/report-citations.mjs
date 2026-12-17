// Run from frontend with node --test tests/report-citations.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('report citations work before project resources load and retain each passage', async (t) => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { CitationMarkdown, extractCitationEntries } = await vite.ssrLoadModule('/src/components/CitationMarkdown.tsx');
  const { useWorkspaceStore: store } = await vite.ssrLoadModule('/src/store/useWorkspaceStore.ts');
  const project = { id: 'alpha', title: 'Kho', resources: [], dailyOverview: null };
  const date = '2026-12-17';
  const name = 'Báo cáo tổng quan trong ngày ' + date + '.pdf';
  const quote = 'Chưa có email trong ngày.';
  const content = '[' + name + ' | tr. 2 | "' + quote + '"] [' + name + ' | tr. 2 | "Chưa có lịch đã duyệt."]';
  const html = renderToStaticMarkup(React.createElement(CitationMarkdown, { project, content }));
  assert.equal(html.match(/<button/g)?.length, 1);
  assert.match(html, /Báo cáo 17\/12\/2026 \| tr\. 2/);
  assert.doesNotMatch(html, /disabled|Tài liệu không tồn tại|target="_blank"/);

  const loaded = { ...project, dailyOverview: { date, pdf_version: 'v2', pdf_pages: 2, highlight_ids: [], markdown: quote } };
  store.setState({
    projects: [project], activeProjectId: project.id,
    loadProjectSection: async (id, section) => {
      assert.equal(id, project.id);
      assert.equal(section, 'resources');
      store.setState({ projects: [loaded] });
    },
  });
  await store.getState().openMailOverviewReportPdf(project.id, { date, page: 2, quote });
  const entries = extractCitationEntries(content, loaded);
  assert.equal(entries.length, 2);
  assert.match(entries[0].pdf.fileUrl, /overview\.pdf\?version=v2$/);
  const { sourceViewer, rightTabOpen } = store.getState();
  assert.equal(rightTabOpen, true);
  assert.equal(sourceViewer.resourceId, entries[0].pdf.id);
  assert.equal(sourceViewer.targetPage, 2);
  assert.equal(sourceViewer.citationQuote, quote);
});
