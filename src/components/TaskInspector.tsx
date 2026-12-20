import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { QUICK_PROMPTS } from '../data/seed';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { Agent, AgentTask, SessionNodeKind } from '../types';
import {
  formatDuration,
  formatRelativeTime,
  getBranchNodes,
  riskLabel,
  riskTextClass,
  statusLabel,
  statusTextClass,
} from '../utils/format';
import { AgentAvatar } from './AgentAvatar';

type InspectorTab = 'tree' | 'diff' | 'reply';

interface TaskInspectorProps {
  task: AgentTask | null;
  agent?: Agent;
  onClose: () => void;
  onApprove: (taskId: string, editedCommand?: string) => void;
  onApprovePlan: (taskId: string, editedNote?: string) => void;
  onRestoreCheckpoint: (taskId: string, checkpointId: string) => void;
  onReject: (taskId: string) => void;
  onToggleRun: (taskId: string) => void;
  onSendFollowUp: (taskId: string, instruction: string) => void;
  onForkFromNode: (taskId: string, nodeId: string, newInstruction: string) => void;
  onSwitchBranch: (taskId: string, branchId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

function nodeKindLabel(kind: SessionNodeKind): string {
  switch (kind) {
    case 'prompt':
      return 'Pesan';
    case 'read':
      return 'Baca file';
    case 'edit':
      return 'Ubah kode';
    case 'bash':
      return 'Perintah';
    case 'approval':
      return 'Butuh izin';
    case 'note':
      return 'Catatan';
    case 'done':
      return 'Selesai';
  }
}

export function TaskInspector({
  task,
  agent,
  onClose,
  onApprove,
  onApprovePlan,
  onRestoreCheckpoint,
  onReject,
  onToggleRun,
  onSendFollowUp,
  onForkFromNode,
  onSwitchBranch,
  onDeleteTask,
}: TaskInspectorProps) {
  const [subTab, setSubTab] = useState<InspectorTab>('tree');
  const [followUp, setFollowUp] = useState('');
  const [forkNodeId, setForkNodeId] = useState<string | null>(null);
  const [forkPrompt, setForkPrompt] = useState('');
  const [editingCmd, setEditingCmd] = useState(false);
  const [cmdDraft, setCmdDraft] = useState('');
  const [expandedFiles, setExpandedFiles] = useState<Record<string, boolean>>({});
  const [confirmCpId, setConfirmCpId] = useState<string | null>(null);

  const voice = useVoiceInput((text) => {
    setFollowUp((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
  });

  useEffect(() => {
    setSubTab('tree');
    setForkNodeId(null);
    setForkPrompt('');
    setEditingCmd(false);
    setConfirmCpId(null);
    setCmdDraft(task?.pendingApproval?.command ?? '');
    if (task?.diffs[0]) {
      setExpandedFiles({ [task.diffs[0].path]: true });
    } else {
      setExpandedFiles({});
    }
    voice.clearNotice();
  }, [task?.id]);

  useEffect(() => {
    if (task?.pendingApproval?.command) {
      setCmdDraft(task.pendingApproval.command);
    }
  }, [task?.pendingApproval?.command]);

  if (!task) return null;

  const branchNodes = getBranchNodes(task, task.activeBranchId);

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp.trim()) return;
    onSendFollowUp(task.id, followUp);
    setFollowUp('');
    setSubTab('tree');
  };

  const handleForkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forkNodeId || !forkPrompt.trim()) return;
    onForkFromNode(task.id, forkNodeId, forkPrompt);
    setForkNodeId(null);
    setForkPrompt('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Detail pekerjaan agent"
    >
      <button
        type="button"
        aria-label="Tutup panel detail"
        onClick={onClose}
        className="flex-1 cursor-default"
      />
      <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200 dark:bg-[#141519] dark:border-[#252830]">
        {/* Header */}
        <header className="shrink-0 border-b border-slate-200 px-5 py-4 dark:border-[#24272F]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <AgentAvatar agent={agent} size="md" className="mt-0.5" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-[#8E929C]">
                  <span className="font-semibold text-slate-800 dark:text-[#E5E7EB]">
                    {agent?.name ?? 'agent'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium ${statusTextClass(task.status)}`}>
                    {statusLabel(task.status)}
                  </span>
                </div>
                <h2 className="mt-1 text-base font-bold leading-snug text-slate-900 dark:text-[#F5F5F7]">
                  {task.title}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-[#9CA0AA] dark:hover:bg-[#23262E]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Version / branch switcher & actions */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <GitBranch className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-[#7F838D]" aria-hidden="true" />
              {task.branches.map((br) => (
                <button
                  key={br.id}
                  type="button"
                  onClick={() => onSwitchBranch(task.id, br.id)}
                  className={`min-h-[34px] shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    br.id === task.activeBranchId
                      ? 'bg-slate-900 text-white dark:bg-[#F5F5F7] dark:text-[#111214]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#22252D] dark:text-[#A1A5B0]'
                  }`}
                >
                  {br.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {(task.status === 'running' || task.status === 'queued' || task.status === 'paused') && (
                <button
                  type="button"
                  onClick={() => onToggleRun(task.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#2F333D] dark:text-[#D3D6DD] dark:hover:bg-[#23262E]"
                >
                  {task.status === 'running' ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      Jeda
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Jalankan
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onDeleteTask(task.id);
                  onClose();
                }}
                aria-label="Hapus task"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#1E2026]">
            <button
              type="button"
              onClick={() => setSubTab('tree')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === 'tree'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
              }`}
            >
              Langkah ({branchNodes.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('diff')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === 'diff'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
              }`}
            >
              Perubahan ({task.diffs.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('reply')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === 'reply'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
              }`}
            >
              Pesan
            </button>
          </div>
        </header>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 pb-safe">
          {task.status === 'needs_plan' && task.pendingPlan && (
            <div className="rounded-2xl border border-sky-300 bg-sky-50/80 p-4 dark:border-sky-800/60 dark:bg-sky-950/25">
              <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F5F7]">
                Rencana 3 Poin Sebelum Kerja
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-[#9CA0AA]">
                Cek dulu rencananya agar tidak salah arah dan hemat kuota token.
              </p>
              <ol className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-800 dark:text-[#D3D6DD]">
                {task.pendingPlan.map((pt, i) => (
                  <li key={i}>
                    <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                      {i + 1}.
                    </span>{' '}
                    {pt}
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => onApprovePlan(task.id)}
                className="mt-3.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Setujui Rencana & Mulai
              </button>
            </div>
          )}

          {task.status === 'needs_approval' && task.pendingApproval && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 dark:border-amber-800/60 dark:bg-amber-950/25">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F5F7]">
                  {task.pendingApproval.summary}
                </p>
                <span className={`shrink-0 text-xs font-medium ${riskTextClass(task.pendingApproval.riskLevel)}`}>
                  {riskLabel(task.pendingApproval.riskLevel)}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-[#C7CBD4]">
                {task.pendingApproval.reason}
              </p>

              {editingCmd ? (
                <textarea
                  rows={2}
                  value={cmdDraft}
                  onChange={(e) => setCmdDraft(e.target.value)}
                  className="mt-3 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-amber-700/60 dark:bg-[#0F1013] dark:text-[#F5F5F7]"
                />
              ) : (
                <pre className="mt-3 overflow-x-auto rounded-xl bg-[#0F1013] px-3 py-2.5 font-mono text-xs text-slate-100">
                  {task.pendingApproval.command}
                </pre>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onApprove(task.id, editingCmd ? cmdDraft : undefined)}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {editingCmd ? 'Jalankan Editan' : 'Setujui'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCmd((v) => !v)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#343843] dark:bg-[#22252D] dark:text-[#E5E7EB] whitespace-nowrap"
                >
                  {editingCmd ? 'Batal Edit' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => onReject(task.id)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:border-[#343843] dark:bg-[#22252D] dark:text-rose-400 whitespace-nowrap"
                >
                  Tolak
                </button>
              </div>
            </div>
          )}

          {subTab === 'tree' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8E929C]">
                <span>Urutan pengerjaan · bisa coba cara lain di tiap langkah</span>
                <span className="shrink-0 tabular-nums">{formatDuration(task.durationSec)}</span>
              </div>

              <ol className="space-y-3">
                {branchNodes.map((node, index) => (
                  <li
                    key={node.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#24272F] dark:bg-[#191B20]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#8E929C]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono tabular-nums text-slate-400 dark:text-[#6D717B]">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700 dark:text-[#D3D6DD]">
                          {nodeKindLabel(node.kind)}
                        </span>
                        {node.diffStat && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px]">{node.diffStat}</span>
                          </>
                        )}
                      </div>
                      <span className="tabular-nums">{formatRelativeTime(node.timestamp)}</span>
                    </div>

                    <h4 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-[#F5F5F7]">
                      {node.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#9CA0AA]">
                      {node.detail}
                    </p>

                    {node.command && (
                      <pre className="mt-2.5 overflow-x-auto rounded-xl bg-[#0F1013] px-3 py-2 font-mono text-[11px] text-slate-100">
                        {node.command}
                      </pre>
                    )}

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-[#24272F]">
                      <span className="text-[11px] text-slate-400 dark:text-[#7F838D]">
                        {node.approvedState === 'approved'
                          ? 'Sudah disetujui'
                          : node.approvedState === 'rejected'
                          ? 'Ditolak'
                          : node.approvedState === 'pending'
                          ? 'Menunggu izin'
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setForkNodeId(forkNodeId === node.id ? null : node.id);
                          setForkPrompt('');
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/35"
                      >
                        <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                        Coba cara lain
                      </button>
                    </div>

                    {forkNodeId === node.id && (
                      <form
                        onSubmit={handleForkSubmit}
                        className="mt-2.5 space-y-2 border-t border-slate-100 pt-3 dark:border-[#24272F]"
                      >
                        <label className="block text-xs leading-relaxed text-slate-600 dark:text-[#A1A5B0]">
                          Mulai percobaan baru dari langkah ini tanpa menghapus hasil sebelumnya:
                        </label>
                        <textarea
                          rows={2}
                          value={forkPrompt}
                          onChange={(e) => setForkPrompt(e.target.value)}
                          placeholder="Contoh: Coba solusi lebih simpel tanpa tambah library baru…"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#0F1013] dark:text-[#F5F5F7]"
                          required
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className="min-h-[38px] rounded-xl bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-500"
                          >
                            Buat Opsi Baru
                          </button>
                          <button
                            type="button"
                            onClick={() => setForkNodeId(null)}
                            className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-600 dark:border-[#323640] dark:text-[#C7CBD4]"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {subTab === 'diff' && (
            <div className="space-y-4">
              {task.checkpoints.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 dark:border-[#262932] dark:bg-[#191B20]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-800 dark:text-[#E5E7EB]">
                      Titik Aman (Undo 1-Tap)
                    </p>
                    <span className="text-[11px] text-slate-500 dark:text-[#8E929C]">
                      {task.checkpoints.length} tersimpan
                    </span>
                  </div>
                  {task.checkpoints.map((cp) => {
                    const confirming = confirmCpId === cp.id;
                    return (
                      <div
                        key={cp.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-[#2C303A] dark:bg-[#121316]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-800 dark:text-[#E5E7EB]">
                            {cp.label}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-[#8E929C]">
                            {cp.summary}
                          </p>
                        </div>
                        {confirming ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onRestoreCheckpoint(task.id, cp.id);
                                setConfirmCpId(null);
                              }}
                              className="min-h-[34px] rounded-lg bg-rose-600 px-2.5 text-xs font-medium text-white hover:bg-rose-500"
                            >
                              Ya, Pulihkan
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCpId(null)}
                              className="min-h-[34px] rounded-lg border border-slate-300 px-2 text-xs text-slate-600 dark:border-[#323640] dark:text-[#D3D6DD]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCpId(cp.id)}
                            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#323640] dark:bg-[#1E2026] dark:text-[#E5E7EB]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Kembalikan
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {task.diffs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center dark:border-[#2C2F38]">
                  <p className="text-sm font-medium text-slate-700 dark:text-[#E5E7EB]">
                    Belum ada file yang berubah
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#8E929C]">
                    Ringkasan perubahan akan muncul setelah agent mengedit file.
                  </p>
                </div>
              ) : (
                task.diffs.map((file) => {
                  const isOpen = expandedFiles[file.path] ?? false;
                  return (
                    <div
                      key={file.path}
                      className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#252830]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFiles((prev) => ({
                            ...prev,
                            [file.path]: !isOpen,
                          }))
                        }
                        className="flex min-h-[48px] w-full items-center justify-between gap-2 bg-slate-50 px-3.5 py-2.5 text-left dark:bg-[#191B20]"
                      >
                        <span className="truncate font-mono text-xs font-medium text-slate-800 dark:text-[#E5E7EB]">
                          {file.path}
                        </span>
                        <div className="flex shrink-0 items-center gap-2 font-mono text-xs tabular-nums">
                          <span className="text-emerald-700 dark:text-emerald-400">+{file.added}</span>
                          <span className="text-rose-700 dark:text-rose-400">-{file.removed}</span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="overflow-x-auto bg-white dark:bg-[#0F1013]">
                          <table className="w-full border-collapse font-mono text-[11px] leading-5">
                            <tbody>
                              {file.lines.map((line, i) => (
                                <tr
                                  key={`${file.path}-${i}`}
                                  className={
                                    line.type === 'add'
                                      ? 'bg-emerald-50 text-emerald-950 dark:bg-emerald-950/35 dark:text-emerald-200'
                                      : line.type === 'del'
                                      ? 'bg-rose-50 text-rose-950 dark:bg-rose-950/35 dark:text-rose-200'
                                      : 'text-slate-700 dark:text-[#B9BDC7]'
                                  }
                                >
                                  <td className="w-9 select-none px-2 py-0.5 text-right tabular-nums text-slate-400">
                                    {line.lineNo}
                                  </td>
                                  <td className="w-5 select-none px-1 py-0.5 text-center text-slate-400">
                                    {line.type === 'add' ? '+' : line.type === 'del' ? '−' : ' '}
                                  </td>
                                  <td className="whitespace-pre pr-3 py-0.5">{line.content}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {subTab === 'reply' && (
            <form onSubmit={handleFollowUpSubmit} className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="followup-input"
                    className="text-xs font-medium text-slate-600 dark:text-[#A1A5B0]"
                  >
                    Kirim pesan lanjutan ke {agent?.name}
                  </label>
                  <button
                    type="button"
                    onClick={voice.toggle}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium ${
                      voice.listening
                        ? 'bg-rose-600 text-white'
                        : 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/35'
                    }`}
                  >
                    {voice.listening ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                        Suara
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="followup-input"
                  rows={4}
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value)}
                  placeholder="Contoh: Tambah pengecekan kalau koneksi timeout, lalu ringkas hasilnya…"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#0F1013] dark:text-[#F5F5F7]"
                  required
                />
                {voice.voiceNotice && (
                  <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                    {voice.voiceNotice}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.slice(0, 4).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setFollowUp(chip)}
                    className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-[#2C303A] dark:bg-[#1E2026] dark:text-[#D3D6DD]"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={!followUp.trim()}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Kirim Pesan
              </button>
            </form>
          )}
        </div>
      </aside>
    </div>
  );
}
