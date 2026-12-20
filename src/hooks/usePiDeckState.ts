import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_AGENTS_TEMPLATE,
  DEFAULT_MEMORY_TEMPLATE,
  DEFAULT_SOUL_TEMPLATE,
  createDemoState,
  createInitialState,
} from '../data/seed';
import type {
  Agent,
  AgentTask,
  AppState,
  Checkpoint,
  SecretItem,
  SessionNode,
  VpsSettings,
} from '../types';

const STORAGE_KEY = 'pideck_prototype_state_v4';

const FALLBACK_STYLES = ['berry', 'cobalt', 'sage', 'plum', 'amber', 'slate'] as const;
const FALLBACK_SHAPES = ['circle', 'diamond', 'rounded'] as const;

const SCRIPTED_PROGRESS = [
  {
    progress: 62,
    kind: 'edit' as const,
    title: 'Terapkan perubahan file utama',
    detail: 'Menulis patch ringkas dan menjaga kompatibilitas dengan modul lama.',
    diffStat: '+11 / -3',
    stepLabel: 'Menjalankan verifikasi lokal',
  },
  {
    progress: 84,
    kind: 'approval' as const,
    title: 'Butuh izin: jalankan test & build',
    detail: 'Meminta izin menjalankan pengujian unit dan pemeriksaan tipe TypeScript.',
    command: 'npm test -- --runInBand && npm run build',
    riskLevel: 'sedang' as const,
    stepLabel: 'Menunggu izin: npm test & build',
  },
  {
    progress: 100,
    kind: 'done' as const,
    title: 'Task selesai tanpa error',
    detail: 'Semua langkah verifikasi berhasil. Perubahan siap dicek atau dikembalikan.',
    stepLabel: 'Selesai · titik aman tersimpan',
  },
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildMaskedHint(raw: string): string {
  const clean = raw.trim();
  if (clean.length <= 6) return '••••••';
  return `${clean.slice(0, 4)}••••••${clean.slice(-3)}`;
}

function generatePlanPoints(promptText: string, workspace: string): string[] {
  const cleanPrompt =
    promptText.length > 68 ? `${promptText.slice(0, 68).trim()}…` : promptText;
  return [
    `Baca file terkait di ${workspace} untuk mengerjakan: "${cleanPrompt}".`,
    'Perkirakan dampak & buat titik aman (checkpoint) otomatis sebelum menyentuh file.',
    'Kirim ringkasan perubahan untuk dicek di HP sebelum perintah berisiko dijalankan.',
  ];
}

function loadState(): AppState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.agents) || !Array.isArray(parsed.tasks) || !parsed.vps) {
      return createInitialState();
    }
    return {
      agents: parsed.agents.map((ag, idx) => ({
        ...ag,
        avatarStyle: ag.avatarStyle ?? FALLBACK_STYLES[idx % FALLBACK_STYLES.length],
        avatarShape: ag.avatarShape ?? FALLBACK_SHAPES[idx % FALLBACK_SHAPES.length],
        soulMd: ag.soulMd ?? DEFAULT_SOUL_TEMPLATE,
        agentsMd: ag.agentsMd ?? DEFAULT_AGENTS_TEMPLATE,
        memoryMd: ag.memoryMd ?? DEFAULT_MEMORY_TEMPLATE,
        isSleeping: typeof ag.isSleeping === 'boolean' ? ag.isSleeping : false,
        dailyTokenLimit: ag.dailyTokenLimit ?? 150_000,
        tokensUsedToday: ag.tokensUsedToday ?? 0,
      })),
      tasks: parsed.tasks.map((t) => ({
        ...t,
        checkpoints: Array.isArray(t.checkpoints) ? t.checkpoints : [],
        requirePlanFirst: typeof t.requirePlanFirst === 'boolean' ? t.requirePlanFirst : true,
        tokensUsed: typeof t.tokensUsed === 'number' ? t.tokensUsed : 0,
      })),
      secrets: Array.isArray(parsed.secrets) ? parsed.secrets : [],
      vps: {
        ...createInitialState().vps,
        ...parsed.vps,
      },
    };
  } catch {
    return createInitialState();
  }
}

export function usePiDeckState() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.vps.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.vps.theme]);

  // Progressive simulation ticker for running tasks + daily token cap brake
  useEffect(() => {
    const interval = window.setInterval(() => {
      setState((prev) => {
        const hasRunning = prev.tasks.some((t) => t.status === 'running');
        if (!hasRunning) return prev;

        const tokenDeltaByAgent = new Map<string, number>();
        const agentMap = new Map(prev.agents.map((a) => [a.id, a]));
        let changed = false;

        const nextTasks = prev.tasks.map((task): AgentTask => {
          if (task.status !== 'running') return task;
          changed = true;

          const ag = agentMap.get(task.agentId);
          const tokenStep = 1400;
          const prevAdded = tokenDeltaByAgent.get(task.agentId) ?? 0;
          const projectedToday = (ag?.tokensUsedToday ?? 0) + prevAdded + tokenStep;

          // Daily budget brake (Rem Biaya Token)
          if (prev.vps.budgetStopEnabled && ag && projectedToday >= ag.dailyTokenLimit) {
            const branchNodes = task.nodes.filter((n) => n.branchId === task.activeBranchId);
            const parentId = branchNodes[branchNodes.length - 1]?.id ?? null;
            const now = Date.now();
            return {
              ...task,
              status: 'paused',
              currentStepLabel: 'Rem biaya aktif · batas harian token tercapai',
              updatedAt: now,
              nodes: [
                ...task.nodes,
                {
                  id: makeId('nd'),
                  branchId: task.activeBranchId,
                  parentId,
                  kind: 'note',
                  title: 'Dijeda oleh Rem Biaya Token',
                  detail: `Agent ${ag.name} mencapai batas harian. Naikkan batas atau reset di tab VPS untuk lanjut.`,
                  timestamp: now,
                },
              ],
            };
          }

          tokenDeltaByAgent.set(task.agentId, prevAdded + tokenStep);

          const nextDuration = task.durationSec + 6;
          const nextTokens = task.tokensUsed + tokenStep;
          const shouldAdvance = nextDuration % 18 === 0;
          if (!shouldAdvance) {
            return {
              ...task,
              durationSec: nextDuration,
              tokensUsed: nextTokens,
              progress: Math.min(95, task.progress + 3),
            };
          }

          const stepDef = SCRIPTED_PROGRESS[Math.min(task.scriptCursor, SCRIPTED_PROGRESS.length - 1)];
          const branchNodes = task.nodes.filter((n) => n.branchId === task.activeBranchId);
          const parentId = branchNodes[branchNodes.length - 1]?.id ?? null;
          const nodeId = makeId('nd');
          const now = Date.now();

          if (stepDef.kind === 'approval') {
            const newNode: SessionNode = {
              id: nodeId,
              branchId: task.activeBranchId,
              parentId,
              kind: 'approval',
              title: stepDef.title,
              detail: stepDef.detail,
              command: stepDef.command,
              riskLevel: stepDef.riskLevel,
              approvedState: 'pending',
              timestamp: now,
            };
            return {
              ...task,
              status: 'needs_approval',
              progress: stepDef.progress,
              currentStepLabel: stepDef.stepLabel,
              updatedAt: now,
              durationSec: nextDuration,
              tokensUsed: nextTokens,
              scriptCursor: task.scriptCursor + 1,
              nodes: [...task.nodes, newNode],
              pendingApproval: {
                nodeId,
                actionType: 'bash',
                summary: stepDef.title.replace('Butuh izin: ', ''),
                command: stepDef.command ?? 'npm test',
                reason: 'Perintah shell dijalankan langsung di workspace VPS. Setujui jika sudah sesuai.',
                riskLevel: stepDef.riskLevel ?? 'sedang',
              },
            };
          }

          if (stepDef.kind === 'done') {
            const newNode: SessionNode = {
              id: nodeId,
              branchId: task.activeBranchId,
              parentId,
              kind: 'done',
              title: stepDef.title,
              detail: stepDef.detail,
              timestamp: now,
            };
            return {
              ...task,
              status: 'done',
              progress: 100,
              currentStepLabel: stepDef.stepLabel,
              updatedAt: now,
              durationSec: nextDuration,
              tokensUsed: nextTokens,
              scriptCursor: task.scriptCursor + 1,
              nodes: [...task.nodes, newNode],
              pendingApproval: undefined,
            };
          }

          // Save lightweight undo checkpoint before modifying diffs
          const newCheckpoint: Checkpoint = {
            id: makeId('cp'),
            label: `Sebelum ${stepDef.title.toLowerCase()}`,
            createdAt: now,
            diffs: task.diffs,
            summary: 'Titik aman otomatis sebelum perubahan baru diterapkan.',
          };

          const newNode: SessionNode = {
            id: nodeId,
            branchId: task.activeBranchId,
            parentId,
            kind: stepDef.kind,
            title: stepDef.title,
            detail: stepDef.detail,
            diffStat: stepDef.diffStat,
            timestamp: now,
          };

          const updatedDiffs =
            task.diffs.length > 0
              ? task.diffs
              : [
                  {
                    path: 'src/index.ts',
                    added: 11,
                    removed: 3,
                    lines: [
                      { type: 'ctx' as const, lineNo: '12', content: 'export function runHandler(ctx) {' },
                      { type: 'del' as const, lineNo: '13', content: '  return processLegacy(ctx);' },
                      { type: 'add' as const, lineNo: '13', content: '  if (!ctx?.valid) return { ok: false };' },
                      { type: 'add' as const, lineNo: '14', content: '  return processSafely(ctx);' },
                    ],
                  },
                ];

          return {
            ...task,
            progress: Math.max(task.progress, stepDef.progress),
            currentStepLabel: stepDef.stepLabel,
            updatedAt: now,
            durationSec: nextDuration,
            tokensUsed: nextTokens,
            scriptCursor: task.scriptCursor + 1,
            nodes: [...task.nodes, newNode],
            diffs: updatedDiffs,
            checkpoints: [...task.checkpoints, newCheckpoint].slice(-5),
          };
        });

        if (!changed) return prev;

        const nextAgents = prev.agents.map((ag) => {
          const added = tokenDeltaByAgent.get(ag.id) ?? 0;
          if (added === 0) return ag;
          return {
            ...ag,
            isSleeping: false,
            tokensUsedToday: ag.tokensUsedToday + added,
          };
        });

        return { ...prev, agents: nextAgents, tasks: nextTasks };
      });
    }, 6000);

    return () => window.clearInterval(interval);
  }, []);

  const createTask = useCallback(
    (
      agentId: string,
      promptText: string,
      startImmediately = true,
      requirePlanFirst?: boolean
    ) => {
      const trimmed = promptText.trim();
      if (!trimmed) return null;

      const ag = state.agents.find((a) => a.id === agentId);
      const usePlan = requirePlanFirst ?? state.vps.defaultRequirePlan;
      const title =
        trimmed.length > 56 ? `${trimmed.slice(0, 56).trim()}…` : trimmed;
      const now = Date.now();
      const taskId = makeId('task');
      const branchId = makeId('br');
      const firstNodeId = makeId('nd');

      const runningCount = state.tasks.filter((t) => t.status === 'running').length;
      const canRun = startImmediately && runningCount < state.vps.maxConcurrent;

      let status: AgentTask['status'] = 'queued';
      let label = 'Antre · menunggu slot atau klik Jalankan';
      let noticeText = `Masuk antrean (batas paralel ${state.vps.maxConcurrent} agent)`;

      if (usePlan) {
        status = 'needs_plan';
        label = 'Menunggu persetujuan rencana 3 poin';
        noticeText = 'Agent menyiapkan rencana 3 poin dulu';
      } else if (canRun) {
        status = 'running';
        label = 'Membaca konteks workspace…';
        noticeText = ag?.isSleeping
          ? `${ag.name} dibangunkan & mulai kerja`
          : 'Agent mulai bekerja paralel';
      }

      const newTask: AgentTask = {
        id: taskId,
        agentId,
        title,
        prompt: trimmed,
        status,
        progress: status === 'running' ? 12 : 0,
        currentStepLabel: label,
        createdAt: now,
        updatedAt: now,
        activeBranchId: branchId,
        branches: [{ id: branchId, label: 'Utama', createdAt: now }],
        nodes: [
          {
            id: firstNodeId,
            branchId,
            parentId: null,
            kind: 'prompt',
            title: 'Instruksi awal',
            detail: trimmed,
            timestamp: now,
          },
        ],
        pendingPlan: usePlan
          ? generatePlanPoints(trimmed, ag?.workspace ?? '~/projects/app')
          : undefined,
        diffs: [],
        checkpoints: [],
        requirePlanFirst: usePlan,
        tokensUsed: usePlan ? 800 : 0,
        durationSec: 0,
        scriptCursor: 0,
      };

      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((item) =>
          item.id === agentId
            ? {
                ...item,
                isSleeping: false,
                tokensUsedToday: item.tokensUsedToday + (usePlan ? 800 : 0),
              }
            : item
        ),
        tasks: [newTask, ...prev.tasks],
      }));

      notify(noticeText);
      return taskId;
    },
    [notify, state.agents, state.tasks, state.vps.defaultRequirePlan, state.vps.maxConcurrent]
  );

  const approvePlan = useCallback(
    (taskId: string, editedNote?: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target || target.status !== 'needs_plan') return;
      const now = Date.now();
      const runningCount = state.tasks.filter((t) => t.status === 'running').length;
      const canRun = runningCount < state.vps.maxConcurrent;

      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((ag) =>
          ag.id === target.agentId ? { ...ag, isSleeping: false } : ag
        ),
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const branchNodes = task.nodes.filter((n) => n.branchId === task.activeBranchId);
          const parentId = branchNodes[branchNodes.length - 1]?.id ?? null;
          return {
            ...task,
            status: canRun ? 'running' : 'queued',
            progress: canRun ? 14 : 0,
            currentStepLabel: canRun
              ? 'Rencana disetujui · mulai mengerjakan…'
              : 'Rencana disetujui · masuk antrean VPS',
            updatedAt: now,
            pendingPlan: undefined,
            nodes: [
              ...task.nodes,
              {
                id: makeId('nd'),
                branchId: task.activeBranchId,
                parentId,
                kind: 'note',
                title: editedNote?.trim()
                  ? 'Rencana diubah & disetujui'
                  : 'Rencana 3 poin disetujui',
                detail:
                  editedNote?.trim() ||
                  'User menyetujui rencana kerja. Agent membuat titik aman lalu mulai.',
                timestamp: now,
              },
            ],
          };
        }),
      }));
      notify(canRun ? 'Rencana disetujui · agent mulai kerja' : 'Rencana disetujui · masuk antrean');
    },
    [notify, state.tasks, state.vps.maxConcurrent]
  );

  const restoreCheckpoint = useCallback(
    (taskId: string, checkpointId: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      const cp = target?.checkpoints.find((c) => c.id === checkpointId);
      if (!target || !cp) return;
      const now = Date.now();

      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const branchNodes = task.nodes.filter((n) => n.branchId === task.activeBranchId);
          const parentId = branchNodes[branchNodes.length - 1]?.id ?? null;
          return {
            ...task,
            status: 'paused',
            currentStepLabel: `Dikembalikan ke: ${cp.label}`,
            updatedAt: now,
            pendingApproval: undefined,
            diffs: cp.diffs,
            nodes: [
              ...task.nodes,
              {
                id: makeId('nd'),
                branchId: task.activeBranchId,
                parentId,
                kind: 'note',
                title: 'Perubahan dikembalikan (Undo 1-Tap)',
                detail: `File dikembalikan ke titik aman "${cp.label}". Tidak perlu buka SSH.`,
                timestamp: now,
              },
            ],
          };
        }),
      }));
      notify('File dikembalikan ke titik aman');
    },
    [notify, state.tasks]
  );

  const approveTask = useCallback(
    (taskId: string, editedCommand?: string) => {
      const now = Date.now();
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId || !task.pendingApproval) return task;
          const cmd = editedCommand?.trim() || task.pendingApproval.command;
          const approvalNodeId = task.pendingApproval.nodeId;
          const updatedNodes = task.nodes.map((n) =>
            n.id === approvalNodeId
              ? { ...n, approvedState: 'approved' as const, command: cmd }
              : n
          );
          const resumeNode: SessionNode = {
            id: makeId('nd'),
            branchId: task.activeBranchId,
            parentId: approvalNodeId,
            kind: 'bash',
            title: editedCommand ? 'Perintah diedit & disetujui' : 'Izin diberikan dari HP',
            detail: 'Agent melanjutkan eksekusi perintah yang disetujui.',
            command: cmd,
            timestamp: now,
          };
          return {
            ...task,
            status: 'running',
            progress: Math.min(92, task.progress + 10),
            currentStepLabel: 'Menjalankan perintah yang disetujui…',
            updatedAt: now,
            pendingApproval: undefined,
            nodes: [...updatedNodes, resumeNode],
            scriptCursor: Math.max(task.scriptCursor, 2),
          };
        }),
      }));
      notify(editedCommand ? 'Perintah diperbarui & disetujui' : 'Disetujui · agent melanjutkan');
    },
    [notify]
  );

  const rejectTask = useCallback(
    (taskId: string, reason?: string) => {
      const now = Date.now();
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId || !task.pendingApproval) return task;
          const approvalNodeId = task.pendingApproval.nodeId;
          const updatedNodes = task.nodes.map((n) =>
            n.id === approvalNodeId
              ? { ...n, approvedState: 'rejected' as const }
              : n
          );
          const noteNode: SessionNode = {
            id: makeId('nd'),
            branchId: task.activeBranchId,
            parentId: approvalNodeId,
            kind: 'note',
            title: 'Perintah ditolak user',
            detail:
              reason?.trim() ||
              'Dijeda sementara. Kirim pesan baru atau coba cara lain dari langkah sebelumnya.',
            timestamp: now,
          };
          return {
            ...task,
            status: 'paused',
            currentStepLabel: 'Dijeda · perintah ditolak',
            updatedAt: now,
            pendingApproval: undefined,
            nodes: [...updatedNodes, noteNode],
          };
        }),
      }));
      notify('Perintah ditolak · task dijeda');
    },
    [notify]
  );

  const toggleTaskRun = useCallback(
    (taskId: string) => {
      const now = Date.now();
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;

      if (target.status === 'running') {
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  status: 'paused',
                  currentStepLabel: 'Dijeda manual oleh user',
                  updatedAt: now,
                }
              : task
          ),
        }));
        notify('Task dijeda');
        return;
      }

      if (target.status === 'queued' || target.status === 'paused') {
        const runningCount = state.tasks.filter((t) => t.status === 'running').length;
        if (runningCount >= state.vps.maxConcurrent) {
          notify(`Batas paralel VPS (${state.vps.maxConcurrent} agent) sudah penuh`);
          return;
        }
        setState((prev) => ({
          ...prev,
          agents: prev.agents.map((ag) =>
            ag.id === target.agentId ? { ...ag, isSleeping: false } : ag
          ),
          tasks: prev.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  status: 'running',
                  progress: Math.max(task.progress, 12),
                  currentStepLabel: 'Melanjutkan eksekusi…',
                  updatedAt: now,
                }
              : task
          ),
        }));
        notify('Task dijalankan');
      }
    },
    [notify, state.tasks, state.vps.maxConcurrent]
  );

  const sendFollowUp = useCallback(
    (taskId: string, instruction: string) => {
      const trimmed = instruction.trim();
      if (!trimmed) return;
      const now = Date.now();
      const target = state.tasks.find((t) => t.id === taskId);
      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((ag) =>
          target && ag.id === target.agentId ? { ...ag, isSleeping: false } : ag
        ),
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const branchNodes = task.nodes.filter((n) => n.branchId === task.activeBranchId);
          const parentId = branchNodes[branchNodes.length - 1]?.id ?? null;
          const followNode: SessionNode = {
            id: makeId('nd'),
            branchId: task.activeBranchId,
            parentId,
            kind: 'prompt',
            title: 'Pesan lanjutan',
            detail: trimmed,
            timestamp: now,
          };
          return {
            ...task,
            status: 'running',
            progress: task.status === 'done' ? 35 : task.progress,
            currentStepLabel: 'Memproses pesan lanjutan…',
            updatedAt: now,
            pendingApproval: undefined,
            pendingPlan: undefined,
            scriptCursor: task.status === 'done' ? 1 : task.scriptCursor,
            nodes: [...task.nodes, followNode],
          };
        }),
      }));
      notify('Pesan dikirim ke agent');
    },
    [notify, state.tasks]
  );

  const forkFromNode = useCallback(
    (taskId: string, nodeId: string, newInstruction: string) => {
      const trimmed = newInstruction.trim();
      if (!trimmed) return;
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;

      const now = Date.now();
      const newBranchId = makeId('br');
      const letter = String.fromCharCode(65 + target.branches.length);
      const branchLabel = `Opsi ${letter}`;

      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((ag) =>
          ag.id === target.agentId ? { ...ag, isSleeping: false } : ag
        ),
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const promptNode: SessionNode = {
            id: makeId('nd'),
            branchId: newBranchId,
            parentId: nodeId,
            kind: 'prompt',
            title: `Cara lain (${branchLabel})`,
            detail: trimmed,
            timestamp: now,
          };
          return {
            ...task,
            activeBranchId: newBranchId,
            branches: [
              ...task.branches,
              {
                id: newBranchId,
                label: branchLabel,
                createdFromNodeId: nodeId,
                createdAt: now,
              },
            ],
            nodes: [...task.nodes, promptNode],
            status: 'running',
            progress: 40,
            currentStepLabel: `Mencoba ${branchLabel}…`,
            pendingApproval: undefined,
            pendingPlan: undefined,
            updatedAt: now,
            scriptCursor: 0,
          };
        }),
      }));

      notify(`Membuat versi ${branchLabel} dari langkah itu`);
    },
    [notify, state.tasks]
  );

  const switchBranch = useCallback((taskId: string, branchId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? { ...task, activeBranchId: branchId } : task
      ),
    }));
  }, []);

  const deleteTask = useCallback(
    (taskId: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
      notify('Task dihapus dari papan');
    },
    [notify]
  );

  const addAgent = useCallback(
    (
      agent: Omit<Agent, 'id' | 'isSleeping' | 'dailyTokenLimit' | 'tokensUsedToday'> &
        Partial<Pick<Agent, 'isSleeping' | 'dailyTokenLimit' | 'tokensUsedToday'>>
    ) => {
      const newAgent: Agent = {
        ...agent,
        id: makeId('ag'),
        isSleeping: agent.isSleeping ?? false,
        dailyTokenLimit: agent.dailyTokenLimit ?? 150_000,
        tokensUsedToday: agent.tokensUsedToday ?? 0,
      };
      setState((prev) => ({
        ...prev,
        agents: [...prev.agents, newAgent],
        vps: { ...prev.vps, setupComplete: true },
      }));
      notify(`Agent ${agent.name} dibuat`);
    },
    [notify]
  );

  const updateAgent = useCallback(
    (agentId: string, patch: Partial<Omit<Agent, 'id'>>, message?: string) => {
      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((a) => (a.id === agentId ? { ...a, ...patch } : a)),
      }));
      if (message) notify(message);
    },
    [notify]
  );

  const toggleAgentSleep = useCallback(
    (agentId: string) => {
      const target = state.agents.find((a) => a.id === agentId);
      if (!target) return;
      const nextSleep = !target.isSleeping;
      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((a) =>
          a.id === agentId ? { ...a, isSleeping: nextSleep } : a
        ),
        tasks: nextSleep
          ? prev.tasks.map((t) =>
              t.agentId === agentId && t.status === 'running'
                ? {
                    ...t,
                    status: 'paused',
                    currentStepLabel: 'Agent ditidurkan untuk menghemat RAM',
                  }
                : t
            )
          : prev.tasks,
      }));
      notify(
        nextSleep
          ? `${target.name} ditidurkan (hemat ~${target.ramMb} MB RAM)`
          : `${target.name} bangun & siap kerja`
      );
    },
    [notify, state.agents]
  );

  const toggleAgentEnabled = useCallback((agentId: string) => {
    setState((prev) => ({
      ...prev,
      agents: prev.agents.map((a) =>
        a.id === agentId ? { ...a, enabled: !a.enabled } : a
      ),
    }));
  }, []);

  const updateAgentModel = useCallback(
    (agentId: string, model: string) => {
      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((a) => (a.id === agentId ? { ...a, model } : a)),
      }));
      notify(`Model diubah ke ${model}`);
    },
    [notify]
  );

  const addSecret = useCallback(
    (keyName: string, rawValue: string, allowedAgentIds: string[]) => {
      const normalized = keyName.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      if (!normalized || !rawValue.trim()) return;
      const item: SecretItem = {
        id: makeId('sec'),
        keyName: normalized,
        maskedHint: buildMaskedHint(rawValue),
        allowedAgentIds,
        updatedAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        secrets: [item, ...prev.secrets],
      }));
      notify(`${normalized} disimpan di Brankas (tersembunyi)`);
    },
    [notify]
  );

  const toggleSecretAgent = useCallback((secretId: string, agentId: string) => {
    setState((prev) => ({
      ...prev,
      secrets: prev.secrets.map((s) => {
        if (s.id !== secretId) return s;
        const exists = s.allowedAgentIds.includes(agentId);
        return {
          ...s,
          allowedAgentIds: exists
            ? s.allowedAgentIds.filter((id) => id !== agentId)
            : [...s.allowedAgentIds, agentId],
        };
      }),
    }));
  }, []);

  const deleteSecret = useCallback(
    (secretId: string) => {
      setState((prev) => ({
        ...prev,
        secrets: prev.secrets.filter((s) => s.id !== secretId),
      }));
      notify('Kunci dihapus dari Brankas');
    },
    [notify]
  );

  const resetDailyTokens = useCallback(() => {
    setState((prev) => ({
      ...prev,
      agents: prev.agents.map((ag) => ({ ...ag, tokensUsedToday: 0 })),
    }));
    notify('Hitungan token hari ini direset');
  }, [notify]);

  const connectVps = useCallback(
    (pairingCode: string, apiProvider: string) => {
      setState((prev) => ({
        ...prev,
        vps: {
          ...prev.vps,
          setupComplete: true,
          vpsConnected: true,
          pairingCode,
          apiProvider,
        },
      }));
      notify(`Terhubung (simulasi) · ${apiProvider}`);
    },
    [notify]
  );

  const startWithoutVps = useCallback(() => {
    setState((prev) => ({
      ...prev,
      vps: { ...prev.vps, setupComplete: true },
    }));
  }, []);

  const loadDemoData = useCallback(() => {
    const demo = createDemoState();
    setState((prev) => ({
      ...demo,
      vps: { ...demo.vps, theme: prev.vps.theme },
    }));
    notify('4 contoh agent demo dimuat');
  }, [notify]);

  const updateVps = useCallback((patch: Partial<VpsSettings>) => {
    setState((prev) => ({
      ...prev,
      vps: { ...prev.vps, ...patch },
    }));
  }, []);

  const resetPrototype = useCallback(() => {
    const fresh = createInitialState();
    setState((prev) => ({
      ...fresh,
      vps: { ...fresh.vps, theme: prev.vps.theme },
    }));
    notify('Kembali ke ruang kosong awal');
  }, [notify]);

  const metrics = useMemo(() => {
    const running = state.tasks.filter((t) => t.status === 'running');
    const approvals = state.tasks.filter((t) => t.status === 'needs_approval');
    const plans = state.tasks.filter((t) => t.status === 'needs_plan');
    const queued = state.tasks.filter((t) => t.status === 'queued');
    const paused = state.tasks.filter((t) => t.status === 'paused');
    const done = state.tasks.filter((t) => t.status === 'done');

    const agentMap = new Map(state.agents.map((a) => [a.id, a]));
    const activeRamMb = running.reduce((sum, t) => {
      const ag = agentMap.get(t.agentId);
      return sum + (ag?.isSleeping ? 0 : ag?.ramMb ?? 380);
    }, 0);
    const waitingRamMb = approvals.reduce((sum, t) => {
      const ag = agentMap.get(t.agentId);
      return sum + (ag?.isSleeping ? 0 : Math.round((ag?.ramMb ?? 380) * 0.45));
    }, 0);
    const sleepingAgents = state.agents.filter((a) => a.isSleeping);
    const savedRamMb = sleepingAgents.reduce((sum, a) => sum + a.ramMb, 0);
    const usedRamMb = state.vps.osOverheadMb + activeRamMb + waitingRamMb;
    const avgPerAgentMb =
      state.agents.length > 0
        ? Math.round(state.agents.reduce((s, a) => s + a.ramMb, 0) / state.agents.length)
        : 400;
    const totalTokensToday = state.agents.reduce((s, a) => s + a.tokensUsedToday, 0);
    const totalTokenLimit = state.agents.reduce((s, a) => s + a.dailyTokenLimit, 0);

    return {
      runningCount: running.length,
      approvalsCount: approvals.length,
      plansCount: plans.length,
      inboxCount: approvals.length + plans.length,
      queuedCount: queued.length,
      pausedCount: paused.length,
      doneCount: done.length,
      usedRamMb,
      savedRamMb,
      sleepingCount: sleepingAgents.length,
      avgPerAgentMb,
      totalTokensToday,
      totalTokenLimit,
    };
  }, [state]);

  return {
    state,
    metrics,
    toast,
    createTask,
    approvePlan,
    restoreCheckpoint,
    approveTask,
    rejectTask,
    toggleTaskRun,
    sendFollowUp,
    forkFromNode,
    switchBranch,
    deleteTask,
    addAgent,
    updateAgent,
    toggleAgentSleep,
    toggleAgentEnabled,
    updateAgentModel,
    addSecret,
    toggleSecretAgent,
    deleteSecret,
    resetDailyTokens,
    updateVps,
    connectVps,
    startWithoutVps,
    loadDemoData,
    resetPrototype,
    notify,
  };
}
