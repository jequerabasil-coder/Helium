import { useMemo, useState } from 'react';
import { Check, Columns3, List, Plus, Search, X } from 'lucide-react';
import type { Agent, AgentTask, VpsSettings } from '../types';
import { formatClockTime, formatRamGb, statusLabel, statusTextClass } from '../utils/format';
import { AgentAvatar } from './AgentAvatar';
import { TaskCard } from './TaskCard';

type MobileFilter = 'all' | 'needs_approval' | 'running' | 'queued' | 'done';
type ViewMode = 'list' | 'kanban';

interface BoardViewProps {
  agents: Agent[];
  tasks: AgentTask[];
  vps: VpsSettings;
  metrics: {
    runningCount: number;
    approvalsCount: number;
    plansCount: number;
    inboxCount: number;
    queuedCount: number;
    pausedCount: number;
    doneCount: number;
    usedRamMb: number;
    savedRamMb: number;
  };
  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;
  onApprove: (taskId: string) => void;
  onApprovePlan: (taskId: string) => void;
  onReject: (taskId: string) => void;
  onToggleRun: (taskId: string) => void;
  onOpenNewTask: (agentId?: string) => void;
  onOpenApprovalsTab: () => void;
}

export function BoardView({
  agents,
  tasks,
  vps,
  metrics,
  selectedTaskId,
  onSelectTask,
  onApprove,
  onApprovePlan,
  onReject,
  onToggleRun,
  onOpenNewTask,
  onOpenApprovalsTab,
}: BoardViewProps) {
  const [filter, setFilter] = useState<MobileFilter>('all');
  const [query, setQuery] = useState('');
  const [mobileMode, setMobileMode] = useState<ViewMode>('list');
  const [desktopMode, setDesktopMode] = useState<ViewMode>('kanban');

  const agentMap = useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);

  const showMentionPicker = query.startsWith('@');
  const mentionFilter = showMentionPicker ? query.slice(1).trim().toLowerCase() : '';
  const mentionAgents = useMemo(() => {
    return agents.filter(
      (a) =>
        a.enabled &&
        (!mentionFilter ||
          a.name.toLowerCase().includes(mentionFilter) ||
          a.role.toLowerCase().includes(mentionFilter))
    );
  }, [agents, mentionFilter]);

  const filteredTasks = useMemo(() => {
    const q = showMentionPicker ? '' : query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (q) {
        const agentName = agentMap.get(t.agentId)?.name.toLowerCase() ?? '';
        const match =
          t.title.toLowerCase().includes(q) ||
          t.currentStepLabel.toLowerCase().includes(q) ||
          agentName.includes(q);
        if (!match) return false;
      }
      if (filter === 'all') return true;
      if (filter === 'needs_approval') {
        return t.status === 'needs_approval' || t.status === 'needs_plan';
      }
      if (filter === 'queued') return t.status === 'queued' || t.status === 'paused';
      return t.status === filter;
    });
  }, [tasks, filter, query, showMentionPicker, agentMap]);

  const columns = useMemo(
    () => [
      {
        key: 'needs_approval',
        title: 'Izin & Rencana',
        items: filteredTasks.filter(
          (t) => t.status === 'needs_approval' || t.status === 'needs_plan'
        ),
        emptyText: 'Tidak ada perintah atau rencana menunggu.',
      },
      {
        key: 'running',
        title: 'Berjalan',
        items: filteredTasks.filter((t) => t.status === 'running'),
        emptyText: 'Belum ada agent berjalan.',
      },
      {
        key: 'queued',
        title: 'Antre & Dijeda',
        items: filteredTasks.filter((t) => t.status === 'queued' || t.status === 'paused'),
        emptyText: 'Antrean kosong.',
      },
      {
        key: 'done',
        title: 'Selesai',
        items: filteredTasks.filter((t) => t.status === 'done'),
        emptyText: 'Belum ada task selesai.',
      },
    ],
    [filteredTasks]
  );

  const filterButtons: { key: MobileFilter; label: string; count: number }[] = [
    { key: 'all', label: 'Semua', count: tasks.length },
    { key: 'needs_approval', label: 'Izin', count: metrics.inboxCount },
    { key: 'running', label: 'Jalan', count: metrics.runningCount },
    { key: 'queued', label: 'Antre', count: metrics.queuedCount + metrics.pausedCount },
    { key: 'done', label: 'Selesai', count: metrics.doneCount },
  ];

  const ramPercent = Math.min(100, Math.round((metrics.usedRamMb / vps.ramTotalMb) * 100));

  const renderCleanList = () => {
    if (filteredTasks.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-12 text-center dark:border-[#2C2F38]">
          <p className="text-sm font-medium text-slate-700 dark:text-[#E5E7EB]">
            Tidak ada percakapan atau task yang cocok
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#8E929C]">
            Ketik @ di bawah atau tekan Task Baru untuk mulai.
          </p>
          <button
            type="button"
            onClick={() => onOpenNewTask()}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
          >
            Buat Task Baru
          </button>
        </div>
      );
    }

    return (
      <div className="divide-y divide-slate-200/80 dark:divide-[#22252C]">
        {filteredTasks.map((task) => {
          const agent = agentMap.get(task.agentId);
          return (
            <div key={task.id} className="py-1">
              <div
                className={`flex items-start gap-3.5 rounded-2xl px-2 py-3 transition-colors ${
                  selectedTaskId === task.id
                    ? 'bg-slate-100 dark:bg-[#1C1E24]'
                    : 'hover:bg-slate-100/70 dark:hover:bg-[#181A1F]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTask(task.id)}
                  className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
                >
                  <AgentAvatar agent={agent} size="lg" />
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[16px] font-semibold leading-tight text-slate-900 dark:text-[#F5F5F7]">
                        {agent?.name ?? 'agent'}
                      </span>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-slate-400 dark:text-[#7F838D]">
                        {formatClockTime(task.updatedAt)}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-[14px] text-slate-700 dark:text-[#D3D6DD]">
                      {task.title}
                    </p>

                    <div className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-500 dark:text-[#8E929C]">
                      <span className={`shrink-0 font-medium ${statusTextClass(task.status)}`}>
                        {statusLabel(task.status)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{task.currentStepLabel}</span>
                    </div>
                  </div>
                </button>
              </div>

              {task.status === 'needs_plan' && (
                <div className="ml-[68px] mr-2 mb-2.5">
                  <button
                    type="button"
                    onClick={() => onApprovePlan(task.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-500 active:scale-[0.98]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Setujui Rencana 3 Poin
                  </button>
                </div>
              )}

              {task.status === 'needs_approval' && (
                <div className="ml-[68px] mr-2 mb-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApprove(task.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-500 active:scale-[0.98]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Setujui
                  </button>
                  <button
                    type="button"
                    onClick={() => onReject(task.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-[#30343E] dark:bg-[#1E2026] dark:text-[#D3D6DD] dark:hover:bg-[#272A32]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Tolak
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top heading row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7]">
            Agents
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#8E929C]">
            {vps.vcpu} vCPU · RAM {formatRamGb(metrics.usedRamMb)} / {formatRamGb(vps.ramTotalMb)} ({ramPercent}%)
            {metrics.savedRamMb > 0 ? ` · hemat ${metrics.savedRamMb} MB` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Desktop view switcher */}
          <div className="hidden lg:flex items-center rounded-xl bg-slate-200/70 p-1 dark:bg-[#1C1E24]">
            <button
              type="button"
              onClick={() => setDesktopMode('list')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                desktopMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Daftar
            </button>
            <button
              type="button"
              onClick={() => setDesktopMode('kanban')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                desktopMode === 'kanban'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              Papan
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenNewTask()}
            className="hidden sm:inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Task Baru
          </button>
        </div>
      </div>

      {/* Compact unboxed metrics strip */}
      <div className="grid grid-cols-4 gap-3 border-y border-slate-200/80 py-3.5 dark:border-[#22252C]">
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#8E929C]">Jalan</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900 dark:text-[#F5F5F7]">
            {metrics.runningCount}
            <span className="ml-0.5 text-xs font-normal text-slate-400">/{vps.maxConcurrent}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenApprovalsTab}
          className="text-left focus-visible:outline-2 focus-visible:outline-blue-500 rounded"
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#8E929C]">Izin</p>
          <p
            className={`mt-0.5 text-xl font-semibold tabular-nums ${
              metrics.inboxCount > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-900 dark:text-[#F5F5F7]'
            }`}
          >
            {metrics.inboxCount}
          </p>
        </button>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#8E929C]">Antre</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900 dark:text-[#F5F5F7]">
            {metrics.queuedCount + metrics.pausedCount}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#8E929C]">Selesai</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900 dark:text-[#F5F5F7]">
            {metrics.doneCount}
          </p>
        </div>
      </div>

      {/* Rounded OpenBot-style search / @agent command bar */}
      <div className="relative">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#7F838D]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari task atau ketik @ untuk mulai cepat…"
            className="min-h-[48px] w-full rounded-full border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-[#2A2D36] dark:bg-[#1E2026] dark:text-[#F5F5F7] dark:placeholder:text-[#7F838D]"
          />
        </div>

        {/* @ mention quick agent picker */}
        {showMentionPicker && (
          <div className="absolute left-0 right-0 top-[54px] z-20 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-[#2C303A] dark:bg-[#191B20]">
            <p className="px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-[#8E929C]">
              Pilih agent untuk langsung kirim task
            </p>
            {mentionAgents.length === 0 ? (
              <p className="px-3 py-3 text-xs text-slate-500 dark:text-[#7F838D]">
                Agent tidak ditemukan.
              </p>
            ) : (
              mentionAgents.map((ag) => (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => {
                    setQuery('');
                    onOpenNewTask(ag.id);
                  }}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 text-left transition-colors hover:bg-slate-100 dark:hover:bg-[#242730]"
                >
                  <AgentAvatar agent={ag} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F5F5F7]">
                      @{ag.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-[#8E929C]">{ag.role}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Mobile filter + list/card switch */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <div
          className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-[#1C1E24]"
          role="tablist"
          aria-label="Filter status task"
        >
          {filterButtons.map((btn) => {
            const active = filter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(btn.key)}
                className={`min-h-[38px] shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
                }`}
              >
                {btn.label} ({btn.count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMobileMode((m) => (m === 'list' ? 'kanban' : 'list'))}
          aria-label={mobileMode === 'list' ? 'Ganti ke tampilan kartu' : 'Ganti ke tampilan daftar'}
          className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-[#2A2D36] dark:bg-[#1E2026] dark:text-[#D3D6DD]"
        >
          {mobileMode === 'list' ? (
            <Columns3 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <List className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile view */}
      <div className="lg:hidden">
        {mobileMode === 'list' ? (
          renderCleanList()
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                agent={agentMap.get(task.agentId)}
                selected={selectedTaskId === task.id}
                onSelect={onSelectTask}
                onApprove={onApprove}
                onApprovePlan={onApprovePlan}
                onReject={onReject}
                onToggleRun={onToggleRun}
              />
            ))}
          </div>
        )}
      </div>

      {/* Desktop view */}
      <div className="hidden lg:block">
        {desktopMode === 'list' ? (
          <div className="max-w-3xl">{renderCleanList()}</div>
        ) : (
          <div className="grid grid-cols-4 gap-4 xl:gap-5 items-start">
            {columns.map((col) => (
              <section key={col.key} className="min-w-0 space-y-3">
                <header className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-[#24272F]">
                  <h2 className="text-sm font-semibold text-slate-800 dark:text-[#E5E7EB]">
                    {col.title}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#7F838D]">
                    {col.items.length}
                  </span>
                </header>

                <div className="space-y-3">
                  {col.items.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-500 dark:border-[#2A2D36] dark:text-[#7F838D]">
                      {col.emptyText}
                    </p>
                  ) : (
                    col.items.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        agent={agentMap.get(task.agentId)}
                        selected={selectedTaskId === task.id}
                        onSelect={onSelectTask}
                        onApprove={onApprove}
                        onApprovePlan={onApprovePlan}
                        onReject={onReject}
                        onToggleRun={onToggleRun}
                      />
                    ))
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
