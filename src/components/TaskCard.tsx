import { Check, Pause, Play, X } from 'lucide-react';
import type { Agent, AgentTask } from '../types';
import {
  formatClockTime,
  formatDuration,
  formatTokens,
  riskLabel,
  riskTextClass,
  statusLabel,
  statusTextClass,
  totalDiffStats,
} from '../utils/format';
import { AgentAvatar } from './AgentAvatar';

interface TaskCardProps {
  task: AgentTask;
  agent?: Agent;
  selected?: boolean;
  onSelect: (taskId: string) => void;
  onApprove: (taskId: string) => void;
  onApprovePlan: (taskId: string) => void;
  onReject: (taskId: string) => void;
  onToggleRun: (taskId: string) => void;
}

export function TaskCard({
  task,
  agent,
  selected,
  onSelect,
  onApprove,
  onApprovePlan,
  onReject,
  onToggleRun,
}: TaskCardProps) {
  const diffStats = totalDiffStats(task);
  const activeBranch = task.branches.find((b) => b.id === task.activeBranchId);

  return (
    <article
      className={`rounded-2xl border transition-colors ${
        selected
          ? 'border-blue-500/80 bg-blue-50/50 dark:border-blue-400/70 dark:bg-[#1E222B]'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-[#252830] dark:bg-[#181A1F] dark:hover:border-[#323640]'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(task.id)}
        className="w-full p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500 rounded-2xl"
      >
        <div className="flex items-start gap-3">
          <AgentAvatar agent={agent} size="md" className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500 dark:text-[#989CA6]">
                <span className="truncate font-semibold text-slate-800 dark:text-[#E5E7EB]">
                  {agent?.name ?? 'agent'}
                </span>
                <span aria-hidden="true">·</span>
                <span className={`shrink-0 font-medium whitespace-nowrap ${statusTextClass(task.status)}`}>
                  {statusLabel(task.status)}
                </span>
              </div>
              <span className="shrink-0 text-xs font-mono tabular-nums text-slate-400 dark:text-[#7A7E88]">
                {formatClockTime(task.updatedAt)}
              </span>
            </div>

            <h3 className="mt-1 text-[15px] font-semibold leading-snug text-slate-900 dark:text-[#F5F5F7]">
              {task.title}
            </h3>

            <p className="mt-1 text-[13px] leading-relaxed text-slate-600 dark:text-[#9CA0AA] line-clamp-2">
              {task.currentStepLabel}
            </p>
          </div>
        </div>

        {task.status === 'needs_plan' && task.pendingPlan && (
          <ol className="mt-3 space-y-1 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2.5 text-xs text-slate-700 dark:border-sky-900/60 dark:bg-sky-950/25 dark:text-[#D3D6DD]">
            {task.pendingPlan.slice(0, 3).map((pt, i) => (
              <li key={i} className="leading-snug">
                <span className="font-mono text-sky-700 dark:text-sky-400">{i + 1}.</span> {pt}
              </li>
            ))}
          </ol>
        )}

        {task.status === 'needs_approval' && task.pendingApproval && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 dark:border-amber-800/50 dark:bg-amber-950/25">
            <p className={`text-xs font-medium ${riskTextClass(task.pendingApproval.riskLevel)}`}>
              {riskLabel(task.pendingApproval.riskLevel)}
            </p>
            <code className="mt-1 block truncate font-mono text-xs text-slate-800 dark:text-[#E5E7EB]">
              {task.pendingApproval.command}
            </code>
          </div>
        )}

        {(task.status === 'running' || task.status === 'paused') && (
          <div className="mt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#262932]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  task.status === 'running' ? 'bg-blue-600 dark:bg-blue-500' : 'bg-slate-400 dark:bg-slate-600'
                }`}
                style={{ width: `${Math.max(4, task.progress)}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#888C96]">
          <div className="flex min-w-0 items-center gap-1.5 tabular-nums truncate">
            {task.tokensUsed > 0 && (
              <>
                <span className="font-mono text-[11px]">{formatTokens(task.tokensUsed)} tok</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {task.durationSec > 0 && <span>{formatDuration(task.durationSec)}</span>}
            {activeBranch && task.branches.length > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate font-medium text-blue-700 dark:text-blue-400">
                  {activeBranch.label}
                </span>
              </>
            )}
            {task.checkpoints.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[11px]">{task.checkpoints.length} titik aman</span>
              </>
            )}
          </div>
          {diffStats.files > 0 && (
            <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-400">+{diffStats.added}</span>
              <span className="text-rose-700 dark:text-rose-400">-{diffStats.removed}</span>
            </div>
          )}
        </div>
      </button>

      {task.status === 'needs_plan' && (
        <div className="border-t border-slate-100 px-4 py-3 dark:border-[#24272F]">
          <button
            type="button"
            onClick={() => onApprovePlan(task.id)}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:scale-[0.98] whitespace-nowrap"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Setujui Rencana & Mulai
          </button>
        </div>
      )}

      {task.status === 'needs_approval' && (
        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 px-4 py-3 dark:border-[#24272F]">
          <button
            type="button"
            onClick={() => onApprove(task.id)}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:scale-[0.98] whitespace-nowrap"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Setujui
          </button>
          <button
            type="button"
            onClick={() => onReject(task.id)}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-[#323640] dark:bg-[#21242B] dark:text-[#E5E7EB] dark:hover:bg-[#292D36] whitespace-nowrap"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Tolak
          </button>
        </div>
      )}

      {(task.status === 'running' || task.status === 'queued' || task.status === 'paused') && (
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 dark:border-[#24272F]">
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#888C96]">
            {task.progress}%
          </span>
          <button
            type="button"
            onClick={() => onToggleRun(task.id)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-[#D1D5DB] dark:hover:bg-[#262932] whitespace-nowrap"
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
        </div>
      )}
    </article>
  );
}
