import { changeSelection, isSourceSelected } from '../lib/resource-selection';
import * as llmApi from '../lib/llm-api';
import * as emailReplyApi from '../lib/email-reply-api';
import { ApiError, isConnectionError } from '../lib/api-client';
import * as calendarApi from '../lib/calendar-api';
import * as workspaceApi from '../lib/workspace-api';
import { ChatStreamInterrupted, streamChat } from '../lib/chat-stream';
import { clipTokenizedText, detokenizeText, EMPTY_SECRETS, redactChatInput } from '../lib/secret-box';
import { create } from 'zustand';
import {
  resolvePdfCitationTarget,
} from '../data/mockPdfDocuments';
import { buildMailOverviewReport, MAIL_OVERVIEW_REPORT_ID } from '../lib/mailOverviewReport';
import type {
  CalendarEvent,
  ChatAttachments,
  ChatEmailDraft,
  ChatMessage,
  ChatSession,
  LocalLlmConfig,
  MailboxLabel,
  ModelProviderConfig,
  SourceViewerState,
  Project,
  ProjectConfig,
  ProjectIconCode,
  ProjectMember,
  ProjectSecret,
  ProjectSecretInput,
  ReplyAttachmentFile,
  ReplyAttachmentLink,
  ResourceItem,
  ResourceViewMode,
  SentMailRecord,
  SortMode,
  MailUrgency,
  PendingMailRoute,
  ThemeMode,
  ToastItem,
  ToastVariant,
  ToolbarTab,
} from '../types/workspace';

type WorkspaceLoad = 'loading' | 'ready' | 'error';
type ProjectSection = 'resources' | 'sessions';

interface WorkspaceState {
  isLoadingProjects: boolean;
  workspaceLoaded: boolean;
  workspaceError: string | null;
  providerLoad: WorkspaceLoad;
  projectLoads: Record<string, Partial<Record<ProjectSection, WorkspaceLoad>>>;
  currentUser: { name: string; email: string; role: string; avatarUrl: string };
  initializeWorkspace: () => Promise<void>;
  loadWorkspaceProviders: () => Promise<void>;
  projectSecrets: Record<string, ProjectSecret[]>;
  projectSecretLoads: Record<string, 'loading' | 'ready' | 'error'>;
  projectSecretScanning: Record<string, boolean>;
  loadProjectSecrets: (projectId: string) => Promise<void>;
  createSecret: (projectId: string, payload: ProjectSecretInput) => Promise<boolean>;
  updateSecret: (projectId: string, secretId: string, payload: Partial<ProjectSecretInput>) => Promise<boolean>;
  deleteSecret: (projectId: string, secretId: string) => Promise<boolean>;
  scanSecrets: (projectId: string) => Promise<boolean>;
  loadProjectSection: (projectId: string, section: ProjectSection) => Promise<void>;
  refreshCalendarData: (projectId: string) => Promise<void>;

  // Navigation & shell state
  sidebarOpen: boolean;
  activeView: 'projects' | 'project-detail';
  activeProjectId: string | null;
  activeSessionId: string | null;
  rightTabOpen: boolean;
  isLoggedOut: boolean;
  themeMode: ThemeMode;

  // Project list controls
  projectSearch: string;
  projectSort: SortMode;

  // Resource panel & PDF View Mode controls
  resourceSort: SortMode;
  resourceViewMode: ResourceViewMode;
  resourceInputSubTab: 'mail' | 'pdf';
  expandedToolbarByResourceId: Record<string, ToolbarTab | null>;
  sourceViewer: SourceViewerState | null;
  isSyncingMail: boolean;
  syncingMailProjectIds: string[];
  needsGmailReconnect: boolean;
  pendingMailRoutes: Record<string, PendingMailRoute[]>;
  uploadingPdfProjectId: string | null;
  updatingDailyOverviewProjectIds: string[];
  draftsDialogTarget: {
    projectId: string;
    resourceId?: string;
    solutionId?: string;
    tab?: 'proposals' | 'calendar';
  } | null;

  // Chat & Local LLM state
  selectedModelId: string;
  modelProviders: ModelProviderConfig[];
  localLlmConfig: LocalLlmConfig;
  isAgentResponding: boolean;
  regeneratingSolutionsResourceId: string | null;

  // Entities
  projects: Project[];
  mailboxLabels: MailboxLabel[];
  isFetchingMailboxLabels: boolean;
  chatSessions: ChatSession[];
  calendarEvents: CalendarEvent[];
  sentMails: SentMailRecord[];
  toasts: ToastItem[];

  // Actions — Navigation & Shell
  setSidebarOpen: (open: boolean) => void;
  openProjectsList: () => void;
  openProjectDetail: (projectId: string, openRightTab?: boolean, sessionId?: string | null) => void;
  openChatSession: (sessionId: string) => void;
  startNewChatInProject: (projectId: string) => void;
  setRightTabOpen: (open: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  logoutUser: () => void;
  signBackIn: () => void;

  // Actions — Project CRUD
  setProjectSearch: (q: string) => void;
  setProjectSort: (sort: SortMode) => void;
  createProject: (payload: {
    title: string;
    icon: ProjectIconCode;
    members: ProjectMember[];
    mailLabelId?: string;
    mailLabelName?: string;
    createNewLabel?: boolean;
  }) => Promise<Project | null>;
  fetchMailboxLabels: () => Promise<MailboxLabel[]>;
  createMailboxLabel: (name: string) => Promise<MailboxLabel | null>;
  renameProject: (projectId: string, newTitle: string) => Promise<boolean>;
  changeProjectIcon: (projectId: string, icon: ProjectIconCode) => void;
  deleteProject: (projectId: string) => Promise<boolean>;
  deleteChatSession: (sessionId: string) => Promise<boolean>;
  updateProjectConfig: (projectId: string, config: ProjectConfig, members: ProjectMember[]) => Promise<boolean>;

  // Actions — Resource Panel
  setResourceSort: (sort: SortMode) => void;
  setResourceViewMode: (mode: ResourceViewMode) => void;
  setResourceInputSubTab: (tab: 'mail' | 'pdf') => void;
  toggleResourceSelection: (projectId: string, resourceId: string) => void;
  toggleAllResources: (projectId: string, selected: boolean) => void;
  toggleResourceToolbar: (resourceId: string) => void;
  toggleAllResourceToolbars: (projectId: string) => void;
  setResourceToolbarTab: (resourceId: string, tab: ToolbarTab) => void;
  openPdfViewer: (
    projectId: string,
    resourceId: string,
    options?: { page?: number; sectionId?: string; citationLabel?: string; citationQuote?: string; citationTokenizedQuote?: string }
  ) => void;
  openMailOverviewReportPdf: (projectId: string, citation?: { date: string; page: number; quote?: string }) => void;
  openMailViewer: (projectId: string, resourceId: string) => void;
  closeSourceViewer: () => void;
  watchDailyOverviewUpdate: (projectId: string) => void;
  syncProjectEmails: (projectId: string, resumeOnly?: boolean) => Promise<void>;
  routeMailToProject: (projectId: string, messageId: string) => Promise<void>;
  updateMailUrgency: (projectId: string, resourceId: string, urgency: MailUrgency) => Promise<void>;
  retryEmailAnalysis: (projectId: string, resourceId: string) => Promise<void>;
  uploadPdfFile: (projectId: string, file: File) => Promise<void>;
  deleteResource: (projectId: string, resource: ResourceItem) => Promise<boolean>;
  openDraftsDialog: (
    projectId: string,
    options?: { resourceId?: string; solutionId?: string; tab?: 'proposals' | 'calendar' }
  ) => void;
  closeDraftsDialog: () => void;
  deleteCalendarDraft: (projectId: string, draftId: string) => Promise<boolean>;
  deleteChatEmailDraft: (projectId: string, messageId: string) => Promise<boolean>;
  deleteResourceSolutions: (projectId: string, resourceId: string) => Promise<boolean>;

  // Actions — Solutions & Schedule
  regenerateSolutions: (
    projectId: string,
    resourceId: string,
    constraint: string
  ) => Promise<boolean>;
  sendSolutionReplyMail: (payload: {
    requestId: string;
    pendingSendId?: string;
    projectId: string;
    resourceId: string;
    solutionId: string;
    toEmails: string[];
    ccEmails: string[];
    subject: string;
    body: string;
    bodyHtml?: string | null;
    files: ReplyAttachmentFile[];
    links: ReplyAttachmentLink[];
    saveNewEmailsToProject: boolean;
  }) => Promise<{ ok: boolean; error?: string; sendId?: string; status?: emailReplyApi.ReplySendRecord['status'] }>;

  // Actions — Chat & Local LLM
  setSelectedModelId: (modelId: string) => void;
  upsertModelProvider: (provider: ModelProviderConfig) => Promise<boolean>;
  deleteModelProvider: (providerId: string) => void;
  setProviderConnectionStatus: (
    providerId: string,
    status: 'connected' | 'unconfigured' | 'error'
  ) => void;
  updateLocalLlmConfig: (patch: Partial<LocalLlmConfig>) => void;
  rollbackRlAdapter: () => void;
  sendChatMessage: (content: string, attachments?: ChatAttachments) => Promise<boolean>;
  updateChatEmailDraft: (projectId: string, messageId: string, draft: ChatEmailDraft) => void;
  setMessageFeedback: (sessionId: string, messageId: string, feedback: 'up' | 'down') => void;

  // Actions — Toasts
  addToast: (variant: ToastVariant, message: string, undoLabel?: string, onUndo?: () => void) => void;
  dismissToast: (id: string) => void;
}

const mailSyncWatchers = new Set<string>();
const observedMailSyncJobs = new Map<string, string>();
let idCounter = 100;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

function loadInitialThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  try {
    const saved = window.localStorage.getItem('soviec-theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function loadLocalLogout(): boolean {
  try { return window.sessionStorage.getItem('soviec-logged-out') === 'true'; } catch { return false; }
}
function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Không thể kết nối backend.';
}

function preserveSelection(projectId: string, previous: ResourceItem[], incoming: ResourceItem[]): ResourceItem[] {
  const existing = new Map(previous.map((r) => [r.id, r]));
  return incoming.map((r) => {
    const prior = existing.get(r.id);
    const newerSolutions = prior && (prior.solutionRevision || 0) > (r.solutionRevision || 0)
      ? { solutions: prior.solutions, constraintHistory: prior.constraintHistory, solutionRevision: prior.solutionRevision } : {};
    const newerReply = prior && (prior.repliedAt || '') > (r.repliedAt || '')
      ? { selectedSolutionId: prior.selectedSolutionId, repliedAt: prior.repliedAt } : {};
    return { ...r, ...newerSolutions, ...newerReply, selected: isSourceSelected(projectId, r) };
  });
}

const secretLoadRequests = new Map<string, symbol>();
const dailyOverviewWatchers = new Set<string>();

export const selectPdfViewer = (state: WorkspaceState) =>
  state.sourceViewer?.kind === 'pdf' ? state.sourceViewer : null;

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  isLoadingProjects: false,
  workspaceLoaded: false,
  workspaceError: null,
  providerLoad: 'loading',
  projectLoads: {},
  currentUser: { name: 'Chủ máy', email: '', role: 'Chủ máy', avatarUrl: '' },
  initializeWorkspace: async () => {
    if (get().isLoadingProjects) return;
    set({ isLoadingProjects: true, workspaceError: null });
    try {
      const projects = await workspaceApi.listProjects();
      set((state) => ({
        projects: projects.map((project) => {
          const previous = state.projects.find((item) => item.id === project.id);
          return previous ? { ...project, resources: previous.resources, dailyOverview: previous.dailyOverview } : project;
        }),
        chatSessions: state.chatSessions.filter((session) => projects.some((project) => project.id === session.projectId)),
        workspaceLoaded: true, isLoadingProjects: false,
        projectLoads: Object.fromEntries(projects.map((project) => [project.id, { resources: 'loading', sessions: 'loading' }])),
        mailboxLabels: projects.flatMap((p) => p.config.mailLabelId ? [{ id: p.config.mailLabelId, name: p.config.mailLabelName || '', source: 'gmail' as const }] : []),
      }));
      const loadIdentity = async () => {
        const [account, email] = await Promise.all([
          workspaceApi.loadAccount().catch(() => null), workspaceApi.loadGmailEmail().catch(() => null),
        ]);
        if (account || email) set((state) => ({ currentUser: { ...state.currentUser, ...account, ...(email ? { email } : {}) } }));
      };
      await Promise.all([
        get().loadWorkspaceProviders(), loadIdentity(),
        ...projects.flatMap(({ id }) => [get().loadProjectSection(id, 'resources'), get().loadProjectSection(id, 'sessions')]),
      ]);
    } catch (error) {
      console.error('Project list failed to load', error);
      set({ isLoadingProjects: false, workspaceError: 'Chưa tải được danh sách dự án.' });
    }
  },
  loadWorkspaceProviders: async () => {
    set({ providerLoad: 'loading' });
    try { set({ ...await llmApi.loadProviderSettings(), providerLoad: 'ready' }); }
    catch (error) { console.error('Model settings failed to load', error); set({ providerLoad: 'error' }); }
  },
  projectSecrets: {},
  projectSecretLoads: {},
  projectSecretScanning: {},

  loadProjectSecrets: async (projectId) => {
    if (get().isLoggedOut || !get().projects.some((project) => project.id === projectId)) return;
    const requestId = Symbol();
    secretLoadRequests.set(projectId, requestId);
    set((state) => ({ projectSecretLoads: { ...state.projectSecretLoads, [projectId]: 'loading' } }));
    try {
      const secrets = await workspaceApi.listProjectSecrets(projectId);
      if (secretLoadRequests.get(projectId) !== requestId) return;
      set((state) => ({
        projectSecrets: { ...state.projectSecrets, [projectId]: secrets },
        projectSecretLoads: { ...state.projectSecretLoads, [projectId]: 'ready' },
      }));
    } catch {
      if (secretLoadRequests.get(projectId) === requestId) {
        set((state) => ({ projectSecretLoads: { ...state.projectSecretLoads, [projectId]: 'error' } }));
      }
    } finally {
      if (secretLoadRequests.get(projectId) === requestId) secretLoadRequests.delete(projectId);
    }
  },
  createSecret: async (projectId, payload) => {
    try {
      await workspaceApi.createProjectSecret(projectId, payload);
      await get().loadProjectSecrets(projectId);
      get().addToast('success', 'Đã thêm biến bảo mật.');
      return true;
    } catch (error) {
      get().addToast('warning', error instanceof ApiError && (error.status === 409 || (error.status === 422 && typeof error.detail === 'string'))
        ? error.message : 'Chưa thêm được biến bảo mật. Hãy kiểm tra các trường và thử lại.');
      return false;
    }
  },
  updateSecret: async (projectId, secretId, payload) => {
    try {
      await workspaceApi.updateProjectSecret(projectId, secretId, payload);
      await get().loadProjectSecrets(projectId);
      get().addToast('success', 'Đã cập nhật biến bảo mật.');
      return true;
    } catch (error) {
      get().addToast('warning', error instanceof ApiError && (error.status === 409 || (error.status === 422 && typeof error.detail === 'string'))
        ? error.message : 'Chưa cập nhật được biến bảo mật. Hãy kiểm tra các trường và thử lại.');
      return false;
    }
  },
  deleteSecret: async (projectId, secretId) => {
    try {
      await workspaceApi.deleteProjectSecret(projectId, secretId);
      await get().loadProjectSecrets(projectId);
      get().addToast('success', 'Đã xóa biến bảo mật.');
      return true;
    } catch {
      get().addToast('warning', 'Chưa xóa được biến bảo mật. Hãy thử lại.');
      return false;
    }
  },
  scanSecrets: async (projectId) => {
    if (get().projectSecretScanning[projectId] || !get().projects.some((project) => project.id === projectId)) return false;
    set((state) => ({ projectSecretScanning: { ...state.projectSecretScanning, [projectId]: true } }));
    try {
      const { addedCount } = await workspaceApi.scanProjectSecrets(projectId);
      await get().loadProjectSecrets(projectId);
      get().addToast('success', addedCount ? `Đã tìm thấy ${addedCount} biến bảo mật mới.` : 'Đã quét xong. Không tìm thấy biến bảo mật mới.');
      return true;
    } catch {
      await get().loadProjectSecrets(projectId);
      get().addToast('warning', 'Chưa quét xong tài nguyên. Hãy thử lại.');
      return false;
    } finally {
      set((state) => ({
        projectSecretScanning: Object.fromEntries(Object.entries(state.projectSecretScanning).filter(([id]) => id !== projectId)),
      }));
    }
  },

  loadProjectSection: async (projectId, section) => {
    const updateStatus = (status: WorkspaceLoad) => set((state) => state.projects.some((project) => project.id === projectId)
      ? { projectLoads: { ...state.projectLoads, [projectId]: { ...state.projectLoads[projectId], [section]: status } } } : state);
    updateStatus('loading');
    const secretLoad = section === 'resources' ? get().loadProjectSecrets(projectId) : undefined;
    try {
      if (section === 'resources') {
        const incoming = await workspaceApi.loadResources(projectId);
        set((state) => ({ projects: state.projects.map((project) => project.id === projectId
          ? { ...project, ...incoming, resources: preserveSelection(project.id, project.resources, incoming.resources) } : project) }));
        if (incoming.dailyOverview?.is_updating) {
          get().watchDailyOverviewUpdate(projectId);
        }
      } else {
        const incoming = await workspaceApi.loadSessions(projectId);
        set((state) => {
          if (!state.projects.some((project) => project.id === projectId)) return state;
          const refreshed = new Map(incoming.map((session) => [session.id, session]));
          for (const current of state.chatSessions) {
            if (current.projectId !== projectId) continue;
            const latest = refreshed.get(current.id);
            if (current.isLocal || current.messages.some((message) => message.streamStatus === 'streaming') || (latest && current.updatedAt > latest.updatedAt)) {
              refreshed.set(current.id, current);
            }
          }
          return { chatSessions: [...state.chatSessions.filter((session) => session.projectId !== projectId), ...refreshed.values()] };
        });
      }
      updateStatus('ready');
    } catch (error) {
      console.error('Project section failed to load', { projectId, section, error });
      updateStatus('error');
    } finally {
      await secretLoad;
    }
  },
  refreshCalendarData: async (projectId) => {
    try {
      const [resources, sessions, events] = await Promise.all([
        workspaceApi.loadResources(projectId), workspaceApi.loadSessions(projectId), calendarApi.loadEvents(),
      ]);
      set((state) => state.projects.some((p) => p.id === projectId) ? ({
        projects: state.projects.map((p) => p.id === projectId ? { ...p, dailyOverview: resources.dailyOverview, resources: preserveSelection(p.id, p.resources, resources.resources) } : p),
        chatSessions: [...state.chatSessions.filter((s) => s.projectId !== projectId), ...sessions],
        calendarEvents: events.filter((event) => state.projects.some((p) => p.id === event.projectId)),
      }) : state);
    } catch (error) { get().addToast('warning', 'Thao tác đã được xử lý nhưng chưa tải lại đầy đủ dữ liệu lịch. ' + describeError(error)); }
  },
  sidebarOpen: true,
  activeView: 'projects',
  activeProjectId: null,
  activeSessionId: null,
  rightTabOpen: true,
  isLoggedOut: loadLocalLogout(),
  themeMode: loadInitialThemeMode(),

  projectSearch: '',
  projectSort: 'date_desc',

  resourceSort: 'date_desc',
  resourceViewMode: 'default',
  resourceInputSubTab: 'mail',
  expandedToolbarByResourceId: {},
  sourceViewer: null,
  isSyncingMail: false,
  syncingMailProjectIds: [],
  needsGmailReconnect: false,
  pendingMailRoutes: {},
  uploadingPdfProjectId: null,
  updatingDailyOverviewProjectIds: [],
  draftsDialogTarget: null,

  selectedModelId: '',
  modelProviders: [],
  localLlmConfig: { endpointUrl: '', activeAdapterVersion: 'Chưa có adapter', previousAdapterVersion: '', quantizationFallback: '' },
  isAgentResponding: false,
  regeneratingSolutionsResourceId: null,

  projects: [],
  mailboxLabels: [],
  isFetchingMailboxLabels: false,
  chatSessions: [],
  calendarEvents: [],
  sentMails: [],
  toasts: [],

  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  openProjectsList: () =>
    set({
      activeView: 'projects',
      sourceViewer: null,
    }),

  openProjectDetail: (projectId, openRightTab = true, sessionId = null) => {
    if (!get().projects.some((p) => p.id === projectId)) return;
    if (sessionId && !get().chatSessions.some((s) => s.id === sessionId && s.projectId === projectId)) return;
    set((state) => ({
      activeView: 'project-detail',
      activeProjectId: projectId,
      rightTabOpen: openRightTab,
      activeSessionId: sessionId,
      sourceViewer: state.sourceViewer?.projectId === projectId ? state.sourceViewer : null,
    }));
  },

  openChatSession: (sessionId) => {
    const session = get().chatSessions.find((s) => s.id === sessionId);
    if (!session || !get().projects.some((p) => p.id === session.projectId)) return;
    set((state) => ({
      activeView: 'project-detail',
      activeProjectId: session.projectId,
      activeSessionId: session.id,
      rightTabOpen: true,
      sourceViewer: state.sourceViewer?.projectId === session.projectId ? state.sourceViewer : null,
    }));
  },

  deleteChatSession: async (sessionId) => {
    if (get().isAgentResponding) { get().addToast('warning', 'Chờ câu trả lời hoàn tất trước khi xóa phiên chat.'); return false; }
    const session = get().chatSessions.find((s) => s.id === sessionId);
    if (!session) return false;
    try {
      if (!session.isLocal) await workspaceApi.deleteSession(session.projectId, session.id);
      set((state) => ({ chatSessions: state.chatSessions.filter((s) => s.id !== sessionId),
        activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId }));
      get().addToast('destroy', 'Đã xóa phiên chat và tin nhắn.');
      return true;
    } catch (error) { get().addToast('warning', describeError(error)); return false; }
  },

  startNewChatInProject: async (projectId) => {
    if (!get().projects.some((p) => p.id === projectId)) return;
    set({ activeView: 'project-detail', activeProjectId: projectId, activeSessionId: null });
    try {
      const session = await workspaceApi.createSession(projectId);
      set((state) => state.projects.some((p) => p.id === projectId) ? ({ chatSessions: [session, ...state.chatSessions],
        activeSessionId: state.activeProjectId === projectId ? session.id : state.activeSessionId }) : state);
    } catch (error) { get().addToast('warning', describeError(error)); }
  },

  setRightTabOpen: (open) =>
    set((state) => ({
      rightTabOpen: open,
      sourceViewer: open ? null : state.sourceViewer,
    })),

  setThemeMode: (mode) => {
    set({ themeMode: mode });
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('soviec-theme', mode);
      } catch {
        // ignore storage errors
      }
    }
  },

  logoutUser: () => {
    secretLoadRequests.clear();
    set({ isLoggedOut: true, projectSecrets: {}, projectSecretLoads: {}, sourceViewer: null });
    try { window.sessionStorage.setItem('soviec-logged-out', 'true'); } catch { /* Local UI preference only. */ }
    get().addToast('info', 'Đã đăng xuất khỏi phiên làm việc cục bộ.');
  },

  signBackIn: () => {
    set({ isLoggedOut: false });
    try { window.sessionStorage.removeItem('soviec-logged-out'); } catch { /* Local UI preference only. */ }
    get().addToast('success', 'Đã kết nối Google. Đang mở không gian làm việc.');
  },

  setProjectSearch: (q) => set({ projectSearch: q }),
  setProjectSort: (sort) => set({ projectSort: sort }),

  fetchMailboxLabels: async () => {
    if (get().isFetchingMailboxLabels) return get().mailboxLabels;
    set({ isFetchingMailboxLabels: true });
    try {
      const labels = await workspaceApi.listMailboxLabels();
      set({ mailboxLabels: labels });
      return labels;
    } catch (error) {
      get().addToast('warning', describeError(error));
      return [];
    } finally { set({ isFetchingMailboxLabels: false }); }
  },

  createMailboxLabel: async (name) => {
    try {
      const label = await workspaceApi.createMailboxLabelRecord(name.trim());
      set((state) => ({ mailboxLabels: [label, ...state.mailboxLabels.filter((l) => l.id !== label.id)] }));
      return label;
    } catch (error) { get().addToast('warning', describeError(error)); return null; }
  },

  createProject: async ({ title, icon, members, mailLabelId, mailLabelName, createNewLabel }) => {
    try {
      const label = createNewLabel ? await get().createMailboxLabel(mailLabelName || title)
        : get().mailboxLabels.find((l) => l.id === mailLabelId);
      if (!label) return null;
      const project = await workspaceApi.createProjectRecord({ title, icon, members, config: {
        imapFolder: label.name, mailLabelId: label.id, mailLabelName: label.name,
        mailSyncIntervalMinutes: 60, defaultReminderMinutes: 30, collectRlFeedback: true,
      } });
      set((state) => ({ projects: [project, ...state.projects] }));
      get().addToast('success', `Đã lưu dự án "${project.title}".`);
      return project;
    } catch (error) { get().addToast('warning', describeError(error)); return null; }
  },

  renameProject: async (projectId, newTitle) => {
    try {
      const updated = await workspaceApi.updateProjectRecord(projectId, { title: newTitle });
      set((state) => ({ projects: state.projects.map((p) => p.id === projectId ? { ...p, title: updated.title } : p) }));
      get().addToast('success', `Đã đổi tên dự án thành "${updated.title}".`);
      return true;
    } catch (error) { get().addToast('warning', describeError(error)); return false; }
  },

  changeProjectIcon: async (projectId, icon) => {
    try {
      const updated = await workspaceApi.updateProjectRecord(projectId, { icon });
      set((state) => ({ projects: state.projects.map((p) => p.id === projectId ? { ...p, icon: updated.icon } : p) }));
      get().addToast('success', 'Đã lưu nhãn biểu tượng dự án.');
    } catch (error) { get().addToast('warning', describeError(error)); }
  },

  deleteProject: async (projectId) => {
    const target = get().projects.find((p) => p.id === projectId);
    if (!target) return false;
    if (get().isAgentResponding && get().chatSessions.some((s) => s.projectId === projectId && s.messages.some((m) => m.streamStatus === 'streaming'))) {
      get().addToast('warning', 'Chờ câu trả lời hoàn tất trước khi xóa dự án.'); return false;
    }
    try {
      await workspaceApi.deleteProjectRecord(projectId);
      secretLoadRequests.delete(projectId);
      set((state) => ({ projects: state.projects.filter((p) => p.id !== projectId),
        projectSecrets: Object.fromEntries(Object.entries(state.projectSecrets).filter(([id]) => id !== projectId)),
        projectSecretLoads: Object.fromEntries(Object.entries(state.projectSecretLoads).filter(([id]) => id !== projectId)),
        projectSecretScanning: Object.fromEntries(Object.entries(state.projectSecretScanning).filter(([id]) => id !== projectId)),
        chatSessions: state.chatSessions.filter((s) => s.projectId !== projectId),
        activeView: state.activeProjectId === projectId ? 'projects' : state.activeView,
        activeProjectId: state.activeProjectId === projectId ? null : state.activeProjectId,
        activeSessionId: state.activeProjectId === projectId ? null : state.activeSessionId,
        sourceViewer: state.sourceViewer?.projectId === projectId ? null : state.sourceViewer,
        calendarEvents: state.calendarEvents.filter((e) => e.projectId !== projectId),
        sentMails: state.sentMails.filter((m) => m.projectId !== projectId),
        pendingMailRoutes: Object.fromEntries(Object.entries(state.pendingMailRoutes)
          .filter(([id]) => id !== projectId).map(([id, routes]) => [id, routes.map((route) => ({ ...route,
            candidateProjectIds: route.candidateProjectIds.filter((candidate) => candidate !== projectId) })).filter((route) => route.candidateProjectIds.length)])),
        expandedToolbarByResourceId: Object.fromEntries(Object.entries(state.expandedToolbarByResourceId)
          .filter(([id]) => !target.resources.some((r) => r.id === id))),
      }));
      mailSyncWatchers.delete(projectId);
      observedMailSyncJobs.delete(projectId);
      set((state) => ({ isSyncingMail: mailSyncWatchers.size > 0, syncingMailProjectIds: state.syncingMailProjectIds.filter((id) => id !== projectId) }));
      get().addToast('destroy', `Đã xóa vĩnh viễn dự án "${target.title}" và dữ liệu trong ứng dụng.`);
      return true;
    } catch (error) { get().addToast('warning', describeError(error)); return false; }
  },

  updateProjectConfig: async (projectId, config, members) => {
    try {
      const updated = await workspaceApi.updateProjectRecord(projectId, { config, members });
      const roles = new Map(updated.members.map((m) => [m.email, m.role]));
      set((state) => ({ projects: state.projects.map((p) => p.id !== projectId ? p : { ...p, config: updated.config,
        members: updated.members, resources: p.resources.map((r) => r.type === 'mail'
          ? { ...r, senderRole: roles.get(r.senderEmail.toLowerCase()) || 'khách' } : r) }) }));
      get().addToast('success', 'Đã lưu cấu hình dự án và thành viên.');
      return true;
    } catch (error) { get().addToast('warning', describeError(error)); return false; }
  },

  setResourceSort: (sort) => set({ resourceSort: sort }),
  setResourceViewMode: (mode) => set({ resourceViewMode: mode }),
  setResourceInputSubTab: (tab) => set({ resourceInputSubTab: tab }),

  toggleResourceSelection: (projectId, resourceId) => {
    const resource = get().projects.find(p => p.id === projectId)?.resources.find(r => r.id === resourceId);
    if (!resource) return;
    set(state => ({ projects: state.projects.map(p => p.id !== projectId ? p : {
      ...p, resources: changeSelection(projectId, p.resources, !resource.selected, resourceId),
    }) }));
  },

  toggleAllResources: (projectId, selected) => {
    set(state => ({ projects: state.projects.map(p => p.id !== projectId ? p : {
      ...p, resources: changeSelection(projectId, p.resources, selected),
    }) }));
  },

  toggleResourceToolbar: (resourceId) => {
    set((state) => {
      const current = state.expandedToolbarByResourceId[resourceId];
      return {
        expandedToolbarByResourceId: {
          ...state.expandedToolbarByResourceId,
          [resourceId]: current ? null : 'summarize',
        },
      };
    });
  },

  toggleAllResourceToolbars: (projectId) => {
    const state = get();
    const project = state.projects.find((p) => p.id === projectId);
    if (!project || project.resources.length === 0) return;

    const anyExpanded = project.resources.some((r) =>
      Boolean(state.expandedToolbarByResourceId[r.id])
    );

    const nextMap = { ...state.expandedToolbarByResourceId };
    if (anyExpanded) {
      for (const r of project.resources) {
        nextMap[r.id] = null;
      }
      set({ expandedToolbarByResourceId: nextMap });
      get().addToast('info', 'Đã thu gọn toàn bộ thanh công cụ tài nguyên.');
    } else {
      const selectedList = project.resources.filter((r) => r.selected);
      const targets = selectedList.length > 0 ? selectedList : project.resources;
      for (const r of targets) {
        nextMap[r.id] = 'summarize';
      }
      set({ expandedToolbarByResourceId: nextMap });
      get().addToast(
        'info',
        selectedList.length > 0
          ? `Đã mở thanh công cụ cho ${targets.length} nguồn đang chọn.`
          : `Đã mở thanh công cụ cho toàn bộ ${targets.length} nguồn.`
      );
    }
  },

  setResourceToolbarTab: (resourceId, tab) => {
    set((state) => ({
      expandedToolbarByResourceId: {
        ...state.expandedToolbarByResourceId,
        [resourceId]: tab,
      },
    }));
  },

  openMailViewer: (projectId, resourceId) => {
    const project = get().projects.find(p => p.id === projectId);
    if (!project?.resources.some(r => r.type === 'mail' && r.id === resourceId)) return;
    set(state => ({
      rightTabOpen: true,
      sourceViewer: { kind: 'mail', projectId, resourceId, focusNonce: (state.sourceViewer?.focusNonce ?? 0) + 1 },
    }));
  },

  openPdfViewer: (projectId, resourceId, options) => {
    const project = get().projects.find((p) => p.id === projectId);
    const pdf = project && resourceId === MAIL_OVERVIEW_REPORT_ID
      ? buildMailOverviewReport(project).reportPdf
      : project?.resources.flatMap((r) => r.type === 'pdf' ? [r] : r.attachedPdfs || [])
      .find((r) => r.id === resourceId || project?.resources.some((parent) => parent.id === resourceId && parent.type === 'mail' && parent.attachedPdfs?.length === 1 && parent.attachedPdfs[0].id === r.id));
    if (!pdf?.fileUrl) { get().addToast('warning', 'Không có file PDF gốc để mở.'); return; }
    if (options?.page && (!Number.isInteger(options.page) || options.page < 1 || options.page > pdf.pageCount)) {
      get().addToast('warning', 'Trích dẫn nằm ngoài số trang của PDF.'); return;
    }

    let targetPage = options?.page ?? pdf.pages?.[0]?.pageNumber ?? 1;
    let highlightSectionId = options?.sectionId;

    if (options?.page && !highlightSectionId) {
      const resolved = resolvePdfCitationTarget(pdf, options.page);
      targetPage = resolved.pageNumber;
      highlightSectionId = resolved.sectionId;
    }

    set((state) => ({
      rightTabOpen: true,
      sourceViewer: {
        kind: 'pdf',
        projectId,
        resourceId: pdf.id,
        targetPage,
        highlightSectionId,
        citationLabel: options?.citationLabel,
        citationQuote: options?.citationQuote,
        citationTokenizedQuote: options?.citationTokenizedQuote,
        focusNonce: (state.sourceViewer?.focusNonce ?? 0) + 1,
      },
    }));
  },

  openMailOverviewReportPdf: async (projectId, citation) => {
    if (citation) {
      const overview = () => get().projects.find(p => p.id === projectId)?.dailyOverview;
      const current = overview();
      if (!current?.pdf_version || current.date !== citation.date || citation.page > (current.pdf_pages ?? 0)) {
        await get().loadProjectSection(projectId, 'resources');
        if (get().activeProjectId !== projectId) return;
      }
      const report = overview();
      if (!report?.pdf_version || report.date !== citation.date) {
        get().addToast('warning', 'Chưa tải được báo cáo ngày ' + citation.date + '.');
        return;
      }
      get().openPdfViewer(projectId, MAIL_OVERVIEW_REPORT_ID, {
        page: citation.page,
        citationLabel: 'Báo cáo ngày ' + citation.date + ' | tr. ' + citation.page,
        citationQuote: citation.quote && detokenizeText(citation.quote, get().projectSecrets[projectId] ?? EMPTY_SECRETS),
        citationTokenizedQuote: citation.quote,
      });
      return;
    }
    void get().loadProjectSection(projectId, 'resources');
    set((state) => ({
      rightTabOpen: true,
      sourceViewer: {
        kind: 'pdf',
        projectId,
        resourceId: MAIL_OVERVIEW_REPORT_ID,
        targetPage: 1,
        focusNonce: (state.sourceViewer?.focusNonce ?? 0) + 1,
      },
    }));
  },

  closeSourceViewer: () =>
    set((state) => ({
      sourceViewer: null,
      rightTabOpen:
        state.sourceViewer?.resourceId === MAIL_OVERVIEW_REPORT_ID ? false : state.rightTabOpen,
    })),

  watchDailyOverviewUpdate: (projectId) => {
    set((state) => ({
      updatingDailyOverviewProjectIds: state.updatingDailyOverviewProjectIds.includes(projectId)
        ? state.updatingDailyOverviewProjectIds
        : [...state.updatingDailyOverviewProjectIds, projectId],
    }));
    if (dailyOverviewWatchers.has(projectId)) return;
    dailyOverviewWatchers.add(projectId);
    void (async () => {
      try {
        for (let attempt = 0; attempt < 30; attempt += 1) {
          await new Promise((resolve) => window.setTimeout(resolve, attempt === 0 ? 900 : 1500));
          if (!get().projects.some((p) => p.id === projectId)) return;
          const incoming = await workspaceApi.loadResources(projectId);
          set((state) => ({
            projects: state.projects.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    dailyOverview: incoming.dailyOverview,
                    resources: preserveSelection(p.id, p.resources, incoming.resources),
                  }
                : p
            ),
          }));
          if (!incoming.dailyOverview?.is_updating) break;
        }
      } catch {
        // leave current report intact on transient network failure
      } finally {
        dailyOverviewWatchers.delete(projectId);
        set((state) => ({
          updatingDailyOverviewProjectIds: state.updatingDailyOverviewProjectIds.filter(
            (id) => id !== projectId
          ),
        }));
      }
    })();
  },

  syncProjectEmails: async (projectId, resumeOnly = false) => {
    if (mailSyncWatchers.has(projectId)) return;
    if (resumeOnly && get().syncingMailProjectIds.includes(projectId)) return;
    mailSyncWatchers.add(projectId);
    const activate = () => set((state) => ({ isSyncingMail: true,
      syncingMailProjectIds: [...new Set([...state.syncingMailProjectIds, projectId])] }));
    if (!resumeOnly) activate();
    try {
      let job = resumeOnly ? await workspaceApi.readEmailSync(projectId) : await workspaceApi.startEmailSync(projectId);
      if (resumeOnly && (job.status === 'idle' || (job.id && observedMailSyncJobs.get(projectId) === job.id && ['complete', 'error'].includes(job.status)))) return;
      if (job.status === 'queued' || job.status === 'running') activate();
      while (true) {
        if (!get().projects.some((p) => p.id === projectId)) return;
        const resources = await workspaceApi.loadResources(projectId);
        if (!get().projects.some((p) => p.id === projectId)) return;
        const result = job.result;
        set((state) => ({ projects: state.projects.map((p) => p.id === projectId ? { ...p, dailyOverview: resources.dailyOverview, resources: preserveSelection(p.id, p.resources, resources.resources) } : p),
          ...(result ? { pendingMailRoutes: { ...state.pendingMailRoutes, [projectId]: result.ambiguous_messages.map((m) => ({
            messageId: m.message_id, senderEmail: m.sender_email, subject: m.subject, candidateProjectIds: m.candidate_project_ids,
          })) } } : {}) }));
        if (job.status === 'complete' || job.status === 'error' || job.status === 'idle') break;
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        job = await workspaceApi.readEmailSync(projectId);
      }
      if (job.id) observedMailSyncJobs.set(projectId, job.id);
      if (job.status === 'complete') set({ needsGmailReconnect: false });
      if (job.error_code === 'gmail_auth' && !resumeOnly) set({ needsGmailReconnect: true });
      if (job.status !== 'idle') await get().loadProjectSecrets(projectId);
      if (job.status === 'error') get().addToast('warning', job.error || 'Đồng bộ bị gián đoạn; nội dung đã nhận vẫn được giữ lại.');
      else if (job.result?.failed || job.result?.errors.length) get().addToast('warning', job.result.errors[0]?.message || 'Một số email chưa xử lý xong.');
      else if (job.result?.ambiguous_messages.length) get().addToast('info', 'Có email chờ bạn chọn dự án.');
      else if (job.status === 'complete' && (job.result?.new_processed || !resumeOnly)) {
        get().addToast('success', job.result?.new_processed
          ? `Đã nhập và phân tích ${job.result.new_processed} email mới.`
          : 'Chưa có thư mới trong nhãn dự án. Xem thư chờ phân loại ở biểu tượng chuông.');
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        set({ needsGmailReconnect: true });
        get().addToast('warning', 'Hãy kết nối lại với Google để đồng bộ Gmail.');
        return;
      }
      if (get().projects.some((p) => p.id === projectId)) get().addToast('warning', describeError(error) + ' Nếu lượt đồng bộ đã bắt đầu, backend vẫn tiếp tục; mở lại dự án để xem trạng thái.');
    } finally {
      mailSyncWatchers.delete(projectId);
      set((state) => ({ isSyncingMail: mailSyncWatchers.size > 0,
        syncingMailProjectIds: state.syncingMailProjectIds.filter((id) => id !== projectId) }));
    }
  },

  routeMailToProject: async (projectId, messageId) => {
    if (get().syncingMailProjectIds.includes(projectId)) return;
    set((state) => ({ isSyncingMail: true, syncingMailProjectIds: [...state.syncingMailProjectIds, projectId] }));
    let routed = false;
    try {
      await workspaceApi.routeMailToProject(projectId, messageId);
      routed = true;
      set((state) => ({ pendingMailRoutes: Object.fromEntries(Object.entries(state.pendingMailRoutes)
        .map(([id, items]) => [id, items.filter((item) => item.messageId !== messageId)])) }));
    } catch (error) { get().addToast('warning', describeError(error)); }
    finally { set((state) => ({ isSyncingMail: state.syncingMailProjectIds.some((id) => id !== projectId), syncingMailProjectIds: state.syncingMailProjectIds.filter((id) => id !== projectId) })); }
    if (routed) await get().syncProjectEmails(projectId);
  },

  updateMailUrgency: async (projectId, resourceId, urgency) => {
    try {
      await workspaceApi.updateMailUrgency(projectId, resourceId, urgency);
      set((state) => ({ projects: state.projects.map((p) => p.id !== projectId ? p : { ...p,
        resources: p.resources.map((r) => r.id === resourceId && r.type === 'mail' ? { ...r, urgency } : r) }) }));
      get().addToast('success', 'Đã lưu mức ưu tiên email.');
    } catch (error) { get().addToast('warning', describeError(error)); }
  },

  retryEmailAnalysis: async (projectId, resourceId) => {
    try {
      await workspaceApi.retryEmailAnalysis(projectId, resourceId);
      const resources = await workspaceApi.loadResources(projectId);
      set((state) => ({ projects: state.projects.map((p) => p.id === projectId ? { ...p, dailyOverview: resources.dailyOverview, resources: preserveSelection(p.id, p.resources, resources.resources) } : p) }));
      get().addToast('success', 'Đã phân tích lại email từ nội dung đã lưu.');
    } catch (error) { get().addToast('warning', describeError(error)); }
    finally { await get().loadProjectSecrets(projectId); }
  },

  uploadPdfFile: async (projectId, file) => {
    if (get().uploadingPdfProjectId) { get().addToast('info', 'Đang xử lý một PDF. Hãy chờ hoàn tất trước khi tải tệp tiếp theo.'); return; }
    set({ uploadingPdfProjectId: projectId });
    let uploaded = false;
    try {
      await workspaceApi.uploadProjectPdf(projectId, file);
      uploaded = true;
      const resources = await workspaceApi.loadResources(projectId);
      set((state) => ({ projects: state.projects.map((p) => p.id === projectId ? { ...p, dailyOverview: resources.dailyOverview, resources: preserveSelection(p.id, p.resources, resources.resources) } : p) }));
      get().watchDailyOverviewUpdate(projectId);
      get().addToast('success', `Đã lưu ${file.name} vào dự án.`);
    } catch (error) {
      if (!uploaded && isConnectionError(error)) {
        await get().loadProjectSection(projectId, 'resources');
        get().addToast('warning', 'Kết nối bị ngắt khi chờ xử lý PDF. Kiểm tra tài nguyên đã tải lại trước khi gửi lại tệp.');
      } else {
        get().addToast('warning', uploaded ? 'PDF đã lưu nhưng chưa tải lại được danh sách. Mở lại dự án để xem tệp.' : describeError(error));
      }
    } finally {
      await get().loadProjectSecrets(projectId);
      set({ uploadingPdfProjectId: null });
    }
  },

  deleteResource: async (projectId, resource) => {
    try {
      if (resource.type === 'pdf') {
        await workspaceApi.deleteDocument(projectId, resource.id);
      } else {
        await workspaceApi.deleteProcessedEmail(projectId, resource.id);
      }
      set((state) => {
        const nextToolbars = { ...state.expandedToolbarByResourceId };
        delete nextToolbars[resource.id];
        const viewingDeleted =
          state.sourceViewer?.projectId === projectId &&
          (state.sourceViewer.resourceId === resource.id ||
            state.sourceViewer.resourceId.startsWith(`${resource.id}:pdf:`));
        return {
          projects: state.projects.map((p) =>
            p.id === projectId
              ? { ...p, resources: p.resources.filter((r) => r.id !== resource.id) }
              : p
          ),
          expandedToolbarByResourceId: nextToolbars,
          sourceViewer: viewingDeleted ? null : state.sourceViewer,
        };
      });
      const label = resource.type === 'pdf' ? resource.fileName : resource.subject;
      get().addToast('success', `Đã xóa tài nguyên “${label}”.`);
      return true;
    } catch (error) {
      get().addToast('warning', describeError(error));
      return false;
    }
  },

  openDraftsDialog: (projectId, options) => {
    set({
      draftsDialogTarget: {
        projectId,
        resourceId: options?.resourceId,
        solutionId: options?.solutionId,
        tab: options?.tab,
      },
    });
  },

  closeDraftsDialog: () => {
    set({ draftsDialogTarget: null });
  },

  deleteCalendarDraft: async (projectId, draftId) => {
    try {
      await calendarApi.deleteDraft(projectId, draftId);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                resources: p.resources.map((r) => ({
                  ...r,
                  scheduleDrafts: (r.scheduleDrafts || []).filter((item) => item.id !== draftId),
                })),
              }
        ),
        chatSessions: state.chatSessions.map((session) =>
          session.projectId !== projectId
            ? session
            : {
                ...session,
                messages: session.messages.map((msg) => ({
                  ...msg,
                  calendarDrafts: (msg.calendarDrafts || []).filter((item) => item.id !== draftId),
                })),
              }
        ),
      }));
      return true;
    } catch (error) {
      get().addToast('warning', describeError(error));
      return false;
    }
  },

  deleteChatEmailDraft: async (projectId, messageId) => {
    try {
      await workspaceApi.deleteChatEmailDraft(projectId, messageId);
      set((state) => ({
        chatSessions: state.chatSessions.map((session) =>
          session.projectId !== projectId
            ? session
            : {
                ...session,
                messages: session.messages.map((msg) =>
                  msg.id === messageId ? { ...msg, emailDraft: undefined } : msg
                ),
              }
        ),
      }));
      return true;
    } catch (error) {
      get().addToast('warning', describeError(error));
      return false;
    }
  },

  deleteResourceSolutions: async (projectId, resourceId) => {
    try {
      await workspaceApi.deleteResourceSolutions(projectId, resourceId);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                resources: p.resources.map((r) =>
                  r.id !== resourceId
                    ? r
                    : { ...r, solutions: [], selectedSolutionId: undefined }
                ),
              }
        ),
      }));
      return true;
    } catch (error) {
      get().addToast('warning', describeError(error));
      return false;
    }
  },

  regenerateSolutions: async (projectId, resourceId, constraint) => {
    if (get().regeneratingSolutionsResourceId) return false;
    const resource = get().projects.find((p) => p.id === projectId)?.resources.find((r) => r.id === resourceId);
    if (!resource) return false;
    const revision = resource.solutionRevision || 0;
    set({ regeneratingSolutionsResourceId: resourceId });
    try {
      const result = await workspaceApi.refineSolutions(projectId, resourceId, constraint.trim(), revision);
      set((state) => ({ projects: state.projects.map((p) => p.id === projectId ? {
        ...p, resources: p.resources.map((r) => r.id === resourceId ? { ...r, ...result, selectedSolutionId: undefined } : r),
      } : p) }));
      get().watchDailyOverviewUpdate(projectId);
      get().addToast('success', 'Đã cập nhật phương án và lưu ràng buộc.');
      return true;
    } catch (error) {
      const connectionLost = isConnectionError(error);
      if (connectionLost || (error instanceof ApiError && error.status === 409)) {
        await get().loadProjectSection(projectId, 'resources');
        const latest = get().projects.find((p) => p.id === projectId)?.resources.find((r) => r.id === resourceId);
        if (latest && (latest.solutionRevision || 0) > revision) {
          get().addToast('info', 'Đã tải lại phương án mới nhất đã lưu cho tài nguyên.');
          return false;
        }
      }
      if (connectionLost) {
        get().addToast('warning', 'Kết nối bị ngắt khi chờ đề xuất. Hãy kiểm tra phương án đã lưu trước khi gửi lại.');
        return false;
      }
      get().addToast('warning', describeError(error));
      return false;
    } finally { set({ regeneratingSolutionsResourceId: null }); }
  },

  sendSolutionReplyMail: async (payload) => {
    if (!payload.pendingSendId && payload.files.some((file) => file.source === 'upload' && !file.file)) {
      return { ok: false, error: 'Có tệp tải lên chưa có dữ liệu. Gỡ rồi chọn lại tệp trước khi gửi.' };
    }
    try {
      const result = payload.pendingSendId
        ? await emailReplyApi.reconcileReply(payload.projectId, payload.pendingSendId, payload)
        : await emailReplyApi.sendReply(payload);
      if (result.status !== 'sent') return { ok: false, error: result.error || 'Lượt gửi chưa được xác nhận. Bấm Kiểm tra kết quả.', sendId: result.id, status: result.status };
      set((state) => ({ sentMails: [result, ...state.sentMails.filter((m) => m.id !== result.id)],
        projects: state.projects.map((p) => p.id === result.projectId ? { ...p, resources: p.resources.map((r) => r.id === result.resourceId
          ? { ...r, selectedSolutionId: result.solutionId, repliedAt: result.sentAt } : r) } : p) }));
      get().watchDailyOverviewUpdate(payload.projectId);
      get().addToast('success', 'Gmail đã xác nhận gửi email.');
      // Refresh members independently; a failed refresh must not turn a confirmed
      // send into a failure that encourages the user to send another copy.
      try {
        const project = (await workspaceApi.listProjects()).find((p) => p.id === payload.projectId);
        if (project) set((state) => ({ projects: state.projects.map((p) => p.id === project.id ? { ...p, members: project.members } : p) }));
      } catch { get().addToast('warning', 'Email đã gửi; chưa tải lại được thành viên dự án. Không cần gửi lại.'); }
      return { ok: true, sendId: result.id, status: result.status };
    } catch (error) {
      const uncertain = !(error instanceof ApiError) || error.status >= 500;
      return { ok: false, error: describeError(error), sendId: uncertain ? payload.pendingSendId || payload.requestId : undefined,
        status: uncertain ? 'uncertain' : undefined };
    }
  },

  setSelectedModelId: async (modelId) => {
    try {
      set(await llmApi.selectModel(modelId));
      get().addToast('info', 'Đã lưu lựa chọn model.');
    } catch (error) { get().addToast('warning', describeError(error)); }
  },

  upsertModelProvider: async (provider) => {
    try {
      set(await llmApi.saveProvider(provider));
      get().addToast('success', `Đã lưu provider "${provider.displayName}". Chưa gọi thử model.`);
      return true;
    } catch (error) { get().addToast('warning', describeError(error)); return false; }
  },

  deleteModelProvider: async (providerId) => {
    try {
      set(await llmApi.removeProvider(providerId));
      get().addToast('info', 'Đã xóa provider. Nếu model đang dùng bị xóa, hãy chọn model khác.');
    } catch (error) { get().addToast('warning', describeError(error)); }
  },

  setProviderConnectionStatus: (providerId, status) => {
    set((state) => ({
      modelProviders: state.modelProviders.map((p) =>
        p.id === providerId ? { ...p, connectionStatus: status } : p
      ),
    }));
  },

  updateLocalLlmConfig: async (patch) => {
    if (patch.quantizationFallback === undefined) return;
    try {
      set(await llmApi.selectFallback(patch.quantizationFallback));
      get().addToast('success', 'Đã lưu model dự phòng VRAM. Chỉ áp dụng cho lỗi thiếu bộ nhớ trên máy chủ cục bộ.');
    } catch (error) { get().addToast('warning', describeError(error)); }
  },

  rollbackRlAdapter: () => {
    get().addToast('info', 'Chưa có adapter RL được triển khai để rollback.');
  },

  sendChatMessage: async (content, attachments) => {
    const rawText = content.trim();
    let state = get();
    if (!rawText || state.isAgentResponding || state.isLoggedOut || !state.activeProjectId) return false;
    const projectId = state.activeProjectId;
    if (state.projectSecretLoads[projectId] !== 'ready') {
      await get().loadProjectSecrets(projectId);
      state = get();
      if (state.activeProjectId !== projectId || state.isAgentResponding || state.isLoggedOut) return false;
    }
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return false;
    const secrets = state.projectSecrets[project.id] ?? EMPTY_SECRETS;
    const text = redactChatInput(rawText, secrets);
    const inlineReferences = attachments?.inlineReferences?.map((reference) => redactChatInput(reference, secrets));
    if (!state.selectedModelId) { get().addToast('warning', 'Hãy lưu provider và chọn model trước khi chat.'); return false; }
    const availableIds = new Set(project.resources.filter(r => r.selected).flatMap((resource) => resource.type === 'mail'
      ? [resource.id, ...(resource.attachedPdfs || []).map((pdf) => pdf.id)] : [resource.id]));
    const mentionedIds = (attachments?.resourceIds || []).filter((id) => availableIds.has(id));
    if (mentionedIds.length !== (attachments?.resourceIds || []).length) {
      get().addToast('warning', 'Hãy chọn lại nguồn được nhắc bằng @ hoặc gỡ nguồn đó khỏi tin nhắn.');
      return false;
    }
    const resourceIds = [...new Set([...mentionedIds, ...project.resources.filter((r) => r.selected).map((r) => r.id)])];
    if (resourceIds.length > 30) {
      get().addToast('warning', 'Một lượt chat hỗ trợ tối đa 30 tài nguyên. Hãy bỏ bớt tài nguyên đã chọn.');
      return false;
    }
    const session = state.chatSessions.find((s) => s.id === state.activeSessionId && s.projectId === project.id);
    const localId = session?.id || nextId('pending-session');
    const replyId = nextId('stream-reply'), now = new Date().toISOString();
    const turnId = crypto.randomUUID();
    const chosenModel = state.modelProviders.flatMap((p) => p.models).find((m) => m.id === state.selectedModelId);
    const messages: ChatMessage[] = [
      { id: nextId('pending-user'), role: 'user', content: text, timestamp: now, inlineReferences },
      { id: replyId, role: 'agent', content: '', timestamp: now, streamStatus: 'streaming',
        modelId: chosenModel?.modelId || chosenModel?.name, providerId: chosenModel?.providerId,
        processingSteps: ['Đang gửi yêu cầu…'] },
    ];
    set((current) => ({ isAgentResponding: true, activeSessionId: localId,
      chatSessions: session ? current.chatSessions.map((s) => s.id === localId ? { ...s, messages: [...s.messages, ...messages] } : s)
        : [...current.chatSessions, { id: localId, projectId: project.id, title: clipTokenizedText(text, 80), updatedAt: now, messages, isLocal: true }] }));
    const patchReply = (patch: (message: ChatMessage) => Partial<ChatMessage>) => set((current) => ({
      chatSessions: current.chatSessions.map((s) => s.id === localId ? { ...s, messages: s.messages.map((m) => m.id === replyId ? { ...m, ...patch(m) } : m) } : s),
    }));
    let posted = false;
    let savedSessionId: string | null = null;
    let recoveredSession: ChatSession | null = null;
    try {
      await streamChat(project.id, session && !session.isLocal ? session.id : null, turnId, text,
        resourceIds, state.selectedModelId, (event) => {
          if (event.type === 'delta') patchReply((m) => ({ content: m.content + event.text }));
          else if (event.type === 'summary') patchReply((m) => ({ reasoning: (m.reasoning || '') + event.text }));
          else if (event.type === 'status') patchReply((m) => ({ processingSteps: [...(m.processingSteps || []), event.text] }));
          else if (event.type === 'model') patchReply(() => ({ modelId: event.model_id, providerId: event.provider_id, fallbackUsed: event.fallback_used }));
          else if (event.type === 'done') {
            posted = true; savedSessionId = event.session_id;
            patchReply(() => ({ content: event.response, reasoning: event.thinking_process, modelId: event.model_id || undefined,
              providerId: event.provider_id || undefined, fallbackUsed: event.fallback_used, streamStatus: 'complete',
              referencedSourceNames: event.referenced_source_names, processingSteps: event.processing_steps, reasoningDurationSec: event.duration_seconds ?? undefined,
              calendarDrafts: (event.calendar_data?.drafts || []).map(calendarApi.toCalendarDraftItem),
              emailDraft: event.email_draft ?? undefined }));
          }
        }, { ...attachments, inlineReferences, resourceIds: mentionedIds }).catch(async (error: unknown) => {
          if (!(error instanceof ChatStreamInterrupted)) throw error;
          patchReply((message) => ({ processingSteps: [...(message.processingSteps || []), 'Đang tìm câu trả lời đã lưu…'] }));
          recoveredSession = await workspaceApi.recoverChatTurn(project.id, turnId);
          if (!recoveredSession) {
            throw new Error('Kết nối bị ngắt. Mở lại lịch sử để kiểm tra kết quả trước khi gửi lại.');
          }
          posted = true;
          savedSessionId = recoveredSession.id;
        });
      if (!savedSessionId) throw new Error('Chưa nhận được định danh phiên đã lưu.');
      const realId = savedSessionId;
      set((current) => ({ chatSessions: current.chatSessions.map((s) => s.id === localId ? recoveredSession ?? { ...s, id: realId, isLocal: false } : s),
        activeSessionId: current.activeSessionId === localId ? realId : current.activeSessionId }));
      // The streamed answer remains visible even if the refresh below fails.
      const [savedSession, resources] = await Promise.all([recoveredSession ?? workspaceApi.loadSession(project.id, realId), workspaceApi.loadResources(project.id)]);
      set((current) => current.projects.some((p) => p.id === project.id) ? ({
        projects: current.projects.map((p) => p.id === project.id ? { ...p, dailyOverview: resources.dailyOverview, resources: preserveSelection(p.id, p.resources, resources.resources) } : p),
        chatSessions: current.chatSessions.map((s) => s.id === realId ? savedSession : s),
      }) : current);
      return true;
    } catch (error) {
      if (!posted) patchReply(() => ({ streamStatus: 'error', streamError: describeError(error) }));
      get().addToast('warning', posted ? 'Câu trả lời đã lưu ở BE nhưng chưa tải lại lịch sử. Hãy mở lại dự án; không cần gửi lại câu hỏi.' : describeError(error));
      return posted;
    }
    finally { set({ isAgentResponding: false }); }
  },

  updateChatEmailDraft: (projectId, messageId, draft) => {
    set((state) => ({
      chatSessions: state.chatSessions.map((session) =>
        session.projectId !== projectId
          ? session
          : {
              ...session,
              messages: session.messages.map((message) =>
                message.id === messageId || message.emailDraft?.id === draft.id
                  ? { ...message, emailDraft: draft }
                  : message
              ),
            }
      ),
    }));
  },

  setMessageFeedback: async (sessionId, messageId, feedback) => {
    const session = get().chatSessions.find((s) => s.id === sessionId);
    const project = get().projects.find((p) => p.id === session?.projectId);
    const index = session?.messages.findIndex((m) => m.id === messageId) ?? -1;
    if (!session || !project?.config.collectRlFeedback || index < 0) return;
    const message = session.messages[index];
    try {
      await workspaceApi.postFeedback(project.id, session.messages[index - 1]?.content || '', message.content, feedback);
      set((state) => ({ chatSessions: state.chatSessions.map((s) => s.id === sessionId
        ? { ...s, messages: s.messages.map((m) => m.id === messageId ? { ...m, feedback } : m) } : s) }));
      get().addToast('info', 'Đã lưu phản hồi vào dự án.');
    } catch (error) { get().addToast('warning', describeError(error)); }
  },

  addToast: (variant, message, undoLabel, onUndo) => {
    const id = nextId('toast');
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, variant, message, undoLabel, onUndo }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, undoLabel ? 6500 : 3800);
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));
