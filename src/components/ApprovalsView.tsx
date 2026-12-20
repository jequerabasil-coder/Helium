import { useState } from 'react';
import { Check, CheckCircle2, Edit3, X } from 'lucide-react';
import type { Agent, AgentTask } from '../types';
import { formatClockTime, riskLabel, riskTextClass } from '../utils/format';
import { AgentAvatar } from './AgentAvatar';

interface ApprovalsViewProps {
  agents: Agent[];
  tasks: AgentTask[];
  onApprove: (taskId: string, editedCommand?: string) => void;
  onApprovePlan: (taskId: string, editedNote?: string) => void;
  onReject: (taskId: string) => void;
  onSelectTask: (taskId: string) => void;
  onGoBoard: () => void;
}

export function ApprovalsView({
  agents,
  tasks,
  onApprove,
  onApprovePlan,
  onReject,
  onSelectTask,
  onGoBoard,
}: ApprovalsViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const agentMap = new Map(agents.map((a) => [a.id, a]));
  const plansQueue = tasks.filter((t) => t.status === 'needs_plan' && t.pendingPlan);
  const commandQueue = tasks.filter((t) => t.status === 'needs_approval' && t.pendingApproval);
  const isEmpty = plansQueue.length === 0 && commandQueue.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7]">
          Antrean Izin & Rencana
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#8E929C]">
          Setujui rencana 3 poin sebelum agent kerja, dan cek perintah sensitif sekali tap.
        </p>
      </div>

      {isEmpty ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-[#252830] dark:bg-[#181A1F]">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
            Semua rencana & perintah sudah beres
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#8E929C]">
            Nanti kalau ada rencana baru atau perintah sensitif dari agent, langsung muncul di sini.
          </p>
          <button
            type="button"
            onClick={onGoBoard}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-[#F5F5F7] dark:text-[#111214]"
          >
            Kembali ke Agents
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {plansQueue.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-[#E5E7EB]">
                Menunggu Persetujuan Rencana 3 Poin ({plansQueue.length})
              </h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {plansQueue.map((task) => {
                  const agent = agentMap.get(task.agentId);
                  return (
                    <article
                      key={task.id}
                      className="flex flex-col justify-between rounded-2xl border border-sky-200 bg-white p-5 dark:border-sky-900/60 dark:bg-[#181A1F]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <AgentAvatar agent={agent} size="md" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F5F5F7]">
                                {agent?.name ?? 'agent'}
                              </p>
                              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#8E929C]">
                                {formatClockTime(task.updatedAt)}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-medium text-sky-700 dark:text-sky-400">
                            Cek Rencana
                          </span>
                        </div>

                        <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
                          {task.title}
                        </h3>

                        <ol className="mt-3 space-y-1.5 rounded-xl bg-sky-50/70 p-3.5 text-xs leading-relaxed text-slate-800 dark:bg-sky-950/25 dark:text-[#D3D6DD]">
                          {task.pendingPlan!.map((pt, i) => (
                            <li key={i}>
                              <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                                {i + 1}.
                              </span>{' '}
                              {pt}
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4 dark:border-[#24272F]">
                        <button
                          type="button"
                          onClick={() => onApprovePlan(task.id)}
                          className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Setujui Rencana & Mulai
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectTask(task.id)}
                          className="min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 dark:border-[#323640] dark:bg-[#22252D] dark:text-[#E5E7EB]"
                        >
                          Detail
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {commandQueue.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-[#E5E7EB]">
                Menunggu Izin Perintah ({commandQueue.length})
              </h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {commandQueue.map((task) => {
                  const approval = task.pendingApproval!;
                  const agent = agentMap.get(task.agentId);
                  const isEditing = editingId === task.id;
                  const currentCmd = drafts[task.id] ?? approval.command;

                  return (
                    <article
                      key={task.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#252830] dark:bg-[#181A1F]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <AgentAvatar agent={agent} size="md" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F5F5F7]">
                                {agent?.name ?? 'agent'}
                              </p>
                              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#8E929C]">
                                {formatClockTime(task.updatedAt)}
                              </p>
                            </div>
                          </div>
                          <span className={`shrink-0 text-xs font-medium ${riskTextClass(approval.riskLevel)}`}>
                            {riskLabel(approval.riskLevel)}
                          </span>
                        </div>

                        <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
                          {approval.summary}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA0AA]">
                          {approval.reason}
                        </p>

                        <button
                          type="button"
                          onClick={() => onSelectTask(task.id)}
                          className="mt-2 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Buka detail: {task.title}
                        </button>

                        {isEditing ? (
                          <textarea
                            rows={3}
                            value={currentCmd}
                            onChange={(e) =>
                              setDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                            }
                            aria-label="Edit perintah"
                            className="mt-3 w-full rounded-xl border border-blue-500 bg-[#0F1013] px-3 py-2.5 font-mono text-xs text-slate-100 focus:outline-none"
                          />
                        ) : (
                          <pre className="mt-3 overflow-x-auto rounded-xl bg-[#0F1013] px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-100">
                            {approval.command}
                          </pre>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-[#24272F]">
                        <button
                          type="button"
                          onClick={() => {
                            onApprove(task.id, isEditing ? currentCmd : undefined);
                            setEditingId(null);
                          }}
                          className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500 active:scale-[0.98] whitespace-nowrap"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          {isEditing ? 'Jalankan Editan' : 'Setujui'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isEditing) {
                              setDrafts((prev) => ({ ...prev, [task.id]: approval.command }));
                              setEditingId(task.id);
                            } else {
                              setEditingId(null);
                            }
                          }}
                          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#323640] dark:bg-[#22252D] dark:text-[#E5E7EB] whitespace-nowrap"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                          {isEditing ? 'Batal' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onReject(task.id)}
                          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:border-[#323640] dark:bg-[#22252D] dark:text-rose-400 whitespace-nowrap"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          Tolak
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
