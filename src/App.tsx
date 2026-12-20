import { useMemo, useState } from 'react';
import {
  Bot,
  LayoutGrid,
  Moon,
  Plus,
  Server,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { AgentFilesModal } from './components/AgentFilesModal';
import { AgentsView } from './components/AgentsView';
import { ApprovalsView } from './components/ApprovalsView';
import { BoardView } from './components/BoardView';
import { NewTaskModal } from './components/NewTaskModal';
import { OnboardingView } from './components/OnboardingView';
import { TaskInspector } from './components/TaskInspector';
import { VpsView } from './components/VpsView';
import { usePiDeckState } from './hooks/usePiDeckState';
import type { TabKey } from './types';
import { formatRamGb } from './utils/format';

export default function App() {
  const {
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
  } = usePiDeckState();

  const [activeTab, setActiveTab] = useState<TabKey>('board');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [filesAgentId, setFilesAgentId] = useState<string | null>(null);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [launchAgentId, setLaunchAgentId] = useState<string | undefined>(undefined);
  const [openCreateAgentForm, setOpenCreateAgentForm] = useState(false);

  const selectedTask = useMemo(
    () => state.tasks.find((t) => t.id === selectedTaskId) ?? null,
    [state.tasks, selectedTaskId]
  );

  const selectedAgent = useMemo(
    () =>
      selectedTask
        ? state.agents.find((a) => a.id === selectedTask.agentId)
        : undefined,
    [state.agents, selectedTask]
  );

  const filesAgent = useMemo(
    () => state.agents.find((a) => a.id === filesAgentId) ?? null,
    [state.agents, filesAgentId]
  );

  const showOnboarding = !state.vps.setupComplete && state.agents.length === 0;

  const navItems: {
    key: TabKey;
    label: string;
    icon: typeof LayoutGrid;
    count?: number;
  }[] = [
    { key: 'board', label: 'Agents', icon: LayoutGrid },
    {
      key: 'approvals',
      label: 'Izin',
      icon: ShieldAlert,
      count: metrics.inboxCount > 0 ? metrics.inboxCount : undefined,
    },
    { key: 'agents', label: 'Profil', icon: Bot },
    { key: 'vps', label: 'VPS', icon: Server },
  ];

  const openNewTask = (agentId?: string) => {
    if (state.agents.length === 0) {
      startWithoutVps();
      setOpenCreateAgentForm(true);
      setActiveTab('agents');
      notify('Buat agent pertamamu dulu');
      return;
    }
    setLaunchAgentId(agentId);
    setNewTaskOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#111214] dark:text-[#F3F4F6]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white dark:lg:border-[#22252C] dark:lg:bg-[#141519]">
        <div className="flex h-16 items-center px-6 border-b border-slate-100 dark:border-[#22252C]">
          <button
            type="button"
            onClick={() => setActiveTab('board')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7] whitespace-nowrap"
          >
            PiDeck
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 text-slate-900 dark:bg-[#22252E] dark:text-[#F5F5F7]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-[#9CA0AA] dark:hover:bg-[#1C1E24] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-slate-200 p-4 dark:border-[#22252C]">
          <button
            type="button"
            onClick={() => openNewTask()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {state.agents.length === 0 ? 'Buat Agent' : 'Task Baru'}
          </button>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8E929C]">
            <span className="tabular-nums">
              {formatRamGb(metrics.usedRamMb)} / {formatRamGb(state.vps.ramTotalMb)}
            </span>
            <button
              type="button"
              onClick={() =>
                updateVps({ theme: state.vps.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label={state.vps.theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
              className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#22252E]"
            >
              {state.vps.theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile compact top bar (52px) */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md lg:hidden dark:border-[#20232A] dark:bg-[#111214]/92">
        <button
          type="button"
          onClick={() => setActiveTab('board')}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7] whitespace-nowrap shrink-0"
        >
          PiDeck
        </button>

        <button
          type="button"
          onClick={() => openNewTask()}
          aria-label={state.agents.length === 0 ? 'Buat agent pertama' : 'Buat task baru'}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-blue-600 px-3.5 text-xs font-medium text-white active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Baru
        </button>
      </header>

      {/* Main canvas */}
      <main className="lg:pl-60">
        <div className="mx-auto max-w-7xl px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          {activeTab === 'board' &&
            (showOnboarding ? (
              <OnboardingView
                onConnectVps={(code, provider) => {
                  connectVps(code, provider);
                  setOpenCreateAgentForm(true);
                  setActiveTab('agents');
                }}
                onStartEmpty={() => {
                  startWithoutVps();
                  setOpenCreateAgentForm(true);
                  setActiveTab('agents');
                }}
                onLoadDemo={() => {
                  loadDemoData();
                  setActiveTab('board');
                }}
                onNotify={notify}
              />
            ) : (
              <BoardView
                agents={state.agents}
                tasks={state.tasks}
                vps={state.vps}
                metrics={metrics}
                selectedTaskId={selectedTaskId}
                onSelectTask={(id) => setSelectedTaskId(id)}
                onApprove={(id) => approveTask(id)}
                onApprovePlan={(id) => approvePlan(id)}
                onReject={(id) => rejectTask(id)}
                onToggleRun={toggleTaskRun}
                onOpenNewTask={(agentId) => openNewTask(agentId)}
                onOpenApprovalsTab={() => setActiveTab('approvals')}
              />
            ))}

          {activeTab === 'approvals' && (
            <ApprovalsView
              agents={state.agents}
              tasks={state.tasks}
              onApprove={approveTask}
              onApprovePlan={approvePlan}
              onReject={rejectTask}
              onSelectTask={(id) => setSelectedTaskId(id)}
              onGoBoard={() => setActiveTab('board')}
            />
          )}

          {activeTab === 'agents' && (
            <AgentsView
              agents={state.agents}
              tasks={state.tasks}
              defaultOpenForm={openCreateAgentForm}
              onClearDefaultOpenForm={() => setOpenCreateAgentForm(false)}
              onAddAgent={addAgent}
              onUpdateAgent={updateAgent}
              onToggleEnabled={toggleAgentEnabled}
              onToggleSleep={toggleAgentSleep}
              onUpdateModel={updateAgentModel}
              onLaunchForAgent={(agentId) => openNewTask(agentId)}
              onOpenFiles={(agentId) => setFilesAgentId(agentId)}
              onNotify={notify}
            />
          )}

          {activeTab === 'vps' && (
            <VpsView
              vps={state.vps}
              agents={state.agents}
              secrets={state.secrets}
              avgPerAgentMb={metrics.avgPerAgentMb}
              runningCount={metrics.runningCount}
              savedRamMb={metrics.savedRamMb}
              sleepingCount={metrics.sleepingCount}
              totalTokensToday={metrics.totalTokensToday}
              totalTokenLimit={metrics.totalTokenLimit}
              onUpdateVps={updateVps}
              onUpdateAgentLimit={(agentId, limit) =>
                updateAgent(agentId, { dailyTokenLimit: limit }, 'Batas token harian disimpan')
              }
              onResetDailyTokens={resetDailyTokens}
              onAddSecret={addSecret}
              onToggleSecretAgent={toggleSecretAgent}
              onDeleteSecret={deleteSecret}
              onLoadDemo={() => {
                loadDemoData();
                setActiveTab('board');
              }}
              onResetPrototype={() => {
                resetPrototype();
                setActiveTab('board');
              }}
              onNotify={notify}
            />
          )}
        </div>
      </main>

      {/* Mobile bottom thumb-zone tab bar (56px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md lg:hidden dark:border-[#20232A] dark:bg-[#111214]/95 pb-safe"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-blue-600 dark:text-[#F5F5F7]'
                    : 'text-slate-500 hover:text-slate-900 dark:text-[#7F838D] dark:hover:text-[#D3D6DD]'
                }`}
              >
                <span className="flex items-center gap-1">
                  <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                  {item.count !== undefined && (
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                      {item.count}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-medium leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Detail slide-over */}
      <TaskInspector
        task={selectedTask}
        agent={selectedAgent}
        onClose={() => setSelectedTaskId(null)}
        onApprove={approveTask}
        onApprovePlan={approvePlan}
        onRestoreCheckpoint={restoreCheckpoint}
        onReject={rejectTask}
        onToggleRun={toggleTaskRun}
        onSendFollowUp={sendFollowUp}
        onForkFromNode={forkFromNode}
        onSwitchBranch={switchBranch}
        onDeleteTask={deleteTask}
      />

      {/* SOUL.md / AGENTS.md / MEMORY.md editor */}
      <AgentFilesModal
        agent={filesAgent}
        onClose={() => setFilesAgentId(null)}
        onSave={(agentId, patch) =>
          updateAgent(agentId, patch, 'SOUL.md, AGENTS.md & MEMORY.md disimpan')
        }
        onNotify={notify}
      />

      {/* New task sheet / modal */}
      <NewTaskModal
        open={newTaskOpen}
        agents={state.agents}
        defaultAgentId={launchAgentId}
        defaultRequirePlan={state.vps.defaultRequirePlan}
        onClose={() => setNewTaskOpen(false)}
        onSubmit={(agentId, prompt, startNow, planFirst) => {
          const createdId = createTask(agentId, prompt, startNow, planFirst);
          setActiveTab('board');
          if (createdId) {
            setSelectedTaskId(createdId);
          }
        }}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg lg:bottom-6 dark:bg-[#F5F5F7] dark:text-[#111214] whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
