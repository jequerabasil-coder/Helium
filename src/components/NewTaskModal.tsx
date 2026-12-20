import { useEffect, useState } from 'react';
import { Mic, MicOff, X } from 'lucide-react';
import { QUICK_PROMPTS } from '../data/seed';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { Agent } from '../types';
import { AgentAvatar } from './AgentAvatar';

interface NewTaskModalProps {
  open: boolean;
  agents: Agent[];
  defaultAgentId?: string;
  defaultRequirePlan: boolean;
  onClose: () => void;
  onSubmit: (
    agentId: string,
    prompt: string,
    startImmediately: boolean,
    requirePlanFirst: boolean
  ) => void;
}

export function NewTaskModal({
  open,
  agents,
  defaultAgentId,
  defaultRequirePlan,
  onClose,
  onSubmit,
}: NewTaskModalProps) {
  const enabledAgents = agents.filter((a) => a.enabled);
  const [agentId, setAgentId] = useState(defaultAgentId || enabledAgents[0]?.id || '');
  const [prompt, setPrompt] = useState('');
  const [startNow, setStartNow] = useState(true);
  const [planFirst, setPlanFirst] = useState(defaultRequirePlan);

  const voice = useVoiceInput((transcript) => {
    setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
  });

  useEffect(() => {
    if (open) {
      setAgentId(defaultAgentId || enabledAgents[0]?.id || agents[0]?.id || '');
      setPlanFirst(defaultRequirePlan);
      voice.clearNotice();
    }
  }, [open, defaultAgentId, defaultRequirePlan]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || !agentId) return;
    onSubmit(agentId, prompt, startNow, planFirst);
    setPrompt('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-task-title"
    >
      <button
        type="button"
        aria-label="Tutup dialog"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div className="relative z-10 w-full max-w-lg rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:bg-[#181A1F] border border-slate-200 dark:border-[#2A2D36] pb-safe">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-[#3A3E4A]" />
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-[#24272F]">
          <h2 id="new-task-title" className="text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
            Kirim Task Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-[#9CA0AA] dark:hover:bg-[#242730]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Tactile horizontal avatar selector */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
              Pilih Agent
            </p>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {agents.map((ag) => {
                const active = ag.id === agentId;
                return (
                  <button
                    key={ag.id}
                    type="button"
                    disabled={!ag.enabled}
                    onClick={() => setAgentId(ag.id)}
                    className={`flex min-w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-center transition-colors disabled:opacity-40 ${
                      active
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-[#2A2D36] dark:bg-[#1E2026]'
                    }`}
                  >
                    <AgentAvatar agent={ag} size="md" />
                    <span className="max-w-[68px] truncate text-[11px] font-medium text-slate-800 dark:text-[#E5E7EB]">
                      {ag.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="task-prompt" className="text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                Mau dibantu apa?
              </label>
              <button
                type="button"
                onClick={voice.toggle}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  voice.listening
                    ? 'bg-rose-600 text-white'
                    : 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/35'
                }`}
              >
                {voice.listening ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Berhenti
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    Dikte suara
                  </>
                )}
              </button>
            </div>
            <textarea
              id="task-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Cek error 502 di nginx lalu beri saran perbaikannya…"
              className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              required
            />
            {voice.voiceNotice && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                {voice.voiceNotice}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setPrompt(chip)}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-[#2C303A] dark:bg-[#1E2026] dark:text-[#D3D6DD]"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <label className="flex min-h-[38px] cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-[#D3D6DD]">
              <input
                type="checkbox"
                checked={planFirst}
                onChange={(e) => setPlanFirst(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-blue-600"
              />
              Kirim rencana 3 poin dulu sebelum edit file
            </label>
            <label className="flex min-h-[38px] cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-[#D3D6DD]">
              <input
                type="checkbox"
                checked={startNow}
                onChange={(e) => setStartNow(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-blue-600"
              />
              Langsung jalankan kalau slot VPS masih longgar
            </label>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#323640] dark:bg-[#22252D] dark:text-[#E5E7EB]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!prompt.trim() || !agentId}
              className="min-h-[46px] flex-1 rounded-xl bg-blue-600 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              Kirim Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
