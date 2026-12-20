import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_AGENTS_TEMPLATE,
  DEFAULT_MEMORY_TEMPLATE,
  DEFAULT_SOUL_TEMPLATE,
  createDemoState,
  createInitialState,
} from '../data/seed';
import type { Agent, AgentTask, AppState, SessionNode, VpsSettings } from '../types';

const STORAGE_KEY = 'pideck_prototype_state_v3';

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
    detail: 'Semua langkah verifikasi berhasil. Diff siap direview sebelum commit.',
    stepLabel: 'Selesai · siap direview',
  },
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadState(): AppState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!Array.isArray(parsed.agents) || !Array.isArray(parsed.tasks) || !parsed.vps) {
      return createInitialState();
    }
    return {
      ...parsed,
      agents: parsed.agents.map((ag, idx) => ({
        ...ag,
        avatarStyle: ag.avatarStyle ?? FALLBACK_STYLES[idx % FALLBACK_STYLES.length],
        avatarShape: ag.avatarShape ?? FALLBACK_SHAPES[idx % FALLBACK_SHAPES.length],
        soulMd: ag.soulMd ?? DEFAULT_SOUL_TEMPLATE,
        agentsMd: ag.agentsMd ?? DEFAULT_AGENTS_TEMPLATE,
        memoryMd: ag.memoryMd ?? DEFAULT_MEMORY_TEMPLATE,
      })),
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
      // Ignore quota errors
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

  // Progressive simulation ticker for running tasks
  useEffect(() => {
    const interval = window.setInterval(() => {
      setState((prev) => {
        const hasRunning = prev.tasks.some((t) => t.status === 'running');
        if (!hasRunning) return prev;

        let changed = false;
        const nextTasks = prev.tasks.map((task): AgentTask => {
          if (task.status !== 'running') return task;
          changed = true;

          const nextDuration = task.durationSec + 6;
          const shouldAdvance = nextDuration % 18 === 0;
          if (!shouldAdvance) {
            return {
              ...task,
              durationSec: nextDuration,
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
              scriptCursor: task.scriptCursor + 1,
              nodes: [...task.nodes, newNode],
              pendingApproval: undefined,
            };
          }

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
            scriptCursor: task.scriptCursor + 1,
            nodes: [...task.nodes, newNode],
            diffs: updatedDiffs,
          };
        });

        return changed ? { ...prev, tasks: nextTasks } : prev;
      });
    }, 6000);

    return () => window.clearInterval(interval);
  }, []);

  const createTask = useCallback(
    (agentId: string, promptText: string, startImmediately = true) => {
      const trimmed = promptText.trim();
      if (!trimmed) return null;

      const title =
        trimmed.length > 56 ? `${trimmed.slice(0, 56).trim()}…` : trimmed;
      const now = Date.now();
      const taskId = makeId('task');
      const branchId = makeId('br');
      const firstNodeId = makeId('nd');

      const runningCount = state.tasks.filter((t) => t.status === 'running').length;
      const canRun = startImmediately && runningCount < state.vps.maxConcurrent;
      const startedStatus: AgentTask['status'] = canRun ? 'running' : 'queued';
      const noticeText = canRun
        ? 'Agent mulai bekerja paralel'
        : `Masuk antrean (batas paralel ${state.vps.maxConcurrent} agent)`;

      const newTask: AgentTask = {
        id: taskId,
        agentId,
        title,
        prompt: trimmed,
        status: startedStatus,
        progress: canRun ? 12 : 0,
        currentStepLabel: canRun
          ? 'Membaca konteks workspace…'
          : 'Antre · menunggu slot atau klik Jalankan',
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
        diffs: [],
        durationSec: 0,
        scriptCursor: 0,
      };

      setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
      notify(noticeText);
      return taskId;
    },
    [notify, state.tasks, state.vps.maxConcurrent]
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
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const branchNodes = task.nodes.filter((n) => n.branchId === task.activeBranchId);
          const parentId = branchNodes[branchNodes.length - 1]?.id ?? null;
          const followNode: SessionNode = {
            id: makeId('nd'),
            branchId: task.activeBranchId,
            parentId,
            kind: 'prompt',
            title: 'Instruksi lanjutan',
            detail: trimmed,
            timestamp: now,
          };
          return {
            ...task,
            status: 'running',
            progress: task.status === 'done' ? 35 : task.progress,
            currentStepLabel: 'Memproses instruksi lanjutan…',
            updatedAt: now,
            pendingApproval: undefined,
            scriptCursor: task.status === 'done' ? 1 : task.scriptCursor,
            nodes: [...task.nodes, followNode],
          };
        }),
      }));
      notify('Instruksi dikirim ke agent');
    },
    [notify]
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
    (agent: Omit<Agent, 'id'>) => {
      const newAgent: Agent = { ...agent, id: makeId('ag') };
      setState((prev) => ({
        ...prev,
        agents: [...prev.agents, newAgent],
        vps: { ...prev.vps, setupComplete: true },
      }));
      notify(`Agent ${agent.name} dibuat`);
    },
    [notify]
  );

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
    const queued = state.tasks.filter((t) => t.status === 'queued');
    const paused = state.tasks.filter((t) => t.status === 'paused');
    const done = state.tasks.filter((t) => t.status === 'done');

    const agentMap = new Map(state.agents.map((a) => [a.id, a]));
    const activeRamMb = running.reduce(
      (sum, t) => sum + (agentMap.get(t.agentId)?.ramMb ?? 380),
      0
    );
    const waitingRamMb = approvals.reduce(
      (sum, t) => sum + Math.round((agentMap.get(t.agentId)?.ramMb ?? 380) * 0.45),
      0
    );
    const usedRamMb = state.vps.osOverheadMb + activeRamMb + waitingRamMb;
    const avgPerAgentMb =
      state.agents.length > 0
        ? Math.round(state.agents.reduce((s, a) => s + a.ramMb, 0) / state.agents.length)
        : 400;

    return {
      runningCount: running.length,
      approvalsCount: approvals.length,
      queuedCount: queued.length,
      pausedCount: paused.length,
      doneCount: done.length,
      usedRamMb,
      avgPerAgentMb,
    };
  }, [state]);

  return {
    state,
    metrics,
    toast,
    createTask,
    approveTask,
    rejectTask,
    toggleTaskRun,
    sendFollowUp,
    forkFromNode,
    switchBranch,
    deleteTask,
    addAgent,
    updateAgent,
    toggleAgentEnabled,
    updateAgentModel,
    updateVps,
    connectVps,
    startWithoutVps,
    loadDemoData,
    resetPrototype,
    notify,
  };
}
