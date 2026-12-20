import { useState } from 'react';
import { Check, Copy, Moon, RotateCcw, Sun } from 'lucide-react';
import type { Agent, SecretItem, VpsSettings } from '../types';
import { formatRamGb } from '../utils/format';
import { VaultBudgetSection } from './VaultBudgetSection';

type BlueprintKey = 'daemon' | 'systemd' | 'tunnel' | 'telegram';

const BLUEPRINTS: Record<BlueprintKey, { label: string; title: string; note: string; code: string }> = {
  daemon: {
    label: 'Pi Daemon',
    title: 'Struktur ringkas daemon Node + Pi CLI',
    note: 'Jalankan beberapa proses `pi --mode json` secara terkontrol lewat antrean supaya RAM 4 GB tetap lega.',
    code: `# Pasang Pi CLI di VPS Tencent SGP
npm install -g @mariozechner/pi-coding-agent

# Cek versi & login / set API key
pi --version
export GEMINI_API_KEY="isi_key_kamu"

# Contoh menjalankan Pi non-interaktif per task
pi --mode json --print "Cek log nginx 50 baris terakhir"

# Rekomendasi swap 2 GB untuk jaga-jaga lonjakan build
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile`,
  },
  systemd: {
    label: 'Systemd',
    title: 'Service background agar tahan putus SSH',
    note: 'Daemon tetap jalan 24/7 walau HP lock screen atau ganti sinyal WiFi ↔ 4G.',
    code: `# /etc/systemd/system/pideck.service
[Unit]
Description=PiDeck Multi-Agent Daemon
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/srv/pideck
EnvironmentFile=/srv/pideck/.env
ExecStart=/usr/bin/node /srv/pideck/dist/server.js
Restart=always
RestartSec=3
MemoryMax=2800M

[Install]
WantedBy=multi-user.target`,
  },
  tunnel: {
    label: 'Akses Aman',
    title: 'Akses dari HP tanpa buka port publik',
    note: 'Pakai Cloudflare Tunnel atau Tailscale agar dashboard HP langsung HTTPS tanpa IP publik terbuka.',
    code: `# Opsi ringan: Tailscale (paling praktis buat HP sendiri)
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up

# Atau Cloudflare Tunnel ke port lokal 3080
cloudflared tunnel --url http://localhost:3080

# Selalu aktifkan auth token / passkey di daemon
# Jangan pernah ekspos port runner tanpa login.`,
  },
  telegram: {
    label: 'Notif HP',
    title: 'Kirim alert saat butuh izin atau selesai',
    note: 'Kirim tombol Setuju/Tolak ke Telegram saat HP sedang di kantong.',
    code: `// Contoh webhook notifikasi ringkas ke Bot Telegram
await fetch(\`https://api.telegram.org/bot\${process.env.TG_TOKEN}/sendMessage\`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    chat_id: process.env.TG_CHAT_ID,
    text: \`[\${agentName}] Butuh izin:\\n\${command}\`,
    reply_markup: {
      inline_keyboard: [[
        { text: 'Setujui', callback_data: \`approve:\${taskId}\` },
        { text: 'Tolak', callback_data: \`reject:\${taskId}\` }
      ]]
    }
  })
});`,
  },
};

interface VpsViewProps {
  vps: VpsSettings;
  agents: Agent[];
  secrets: SecretItem[];
  avgPerAgentMb: number;
  runningCount: number;
  savedRamMb: number;
  sleepingCount: number;
  totalTokensToday: number;
  totalTokenLimit: number;
  onUpdateVps: (patch: Partial<VpsSettings>) => void;
  onUpdateAgentLimit: (agentId: string, limit: number) => void;
  onResetDailyTokens: () => void;
  onAddSecret: (keyName: string, rawValue: string, allowedAgentIds: string[]) => void;
  onToggleSecretAgent: (secretId: string, agentId: string) => void;
  onDeleteSecret: (secretId: string) => void;
  onLoadDemo: () => void;
  onResetPrototype: () => void;
  onNotify: (msg: string) => void;
}

export function VpsView({
  vps,
  agents,
  secrets,
  avgPerAgentMb,
  runningCount,
  savedRamMb,
  sleepingCount,
  totalTokensToday,
  totalTokenLimit,
  onUpdateVps,
  onUpdateAgentLimit,
  onResetDailyTokens,
  onAddSecret,
  onToggleSecretAgent,
  onDeleteSecret,
  onLoadDemo,
  onResetPrototype,
  onNotify,
}: VpsViewProps) {
  const [tab, setTab] = useState<BlueprintKey>('daemon');
  const [copied, setCopied] = useState(false);

  const projectedRamMb = vps.osOverheadMb + vps.maxConcurrent * avgPerAgentMb;
  const projectedPct = Math.min(100, Math.round((projectedRamMb / vps.ramTotalMb) * 100));
  const headroomMb = vps.ramTotalMb - projectedRamMb;

  const healthLabel =
    projectedPct <= 72
      ? 'Aman untuk jalan paralel'
      : projectedPct <= 88
      ? 'Cukup padat — sarankan swap 2 GB'
      : 'Berisiko penuh saat build berat';

  const healthClass =
    projectedPct <= 72
      ? 'text-emerald-700 dark:text-emerald-400'
      : projectedPct <= 88
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-rose-700 dark:text-rose-400';

  const current = BLUEPRINTS[tab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      onNotify('Snippet disalin');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Gagal menyalin otomatis. Pilih teks secara manual.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7]">
          Profil VPS & Blueprint
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Simulasi batas aman paralel untuk {vps.providerLabel} ({vps.vcpu} vCPU · RAM {formatRamGb(vps.ramTotalMb)}) di {vps.region}.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Capacity planner */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5 dark:border-[#252830] dark:bg-[#181A1F]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
                Batas Agent Paralel
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                OS + daemon ~{formatRamGb(vps.osOverheadMb)} · rata-rata {avgPerAgentMb} MB per agent
              </p>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-[#F5F5F7]">
              {vps.maxConcurrent}
            </span>
          </div>

          <div>
            <input
              type="range"
              min={1}
              max={6}
              step={1}
              value={vps.maxConcurrent}
              onChange={(e) => onUpdateVps({ maxConcurrent: Number(e.target.value) })}
              aria-label="Maksimal agent paralel"
              className="w-full accent-blue-700"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4</span>
              <span>5</span>
              <span>6</span>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Puncak estimasi RAM</span>
              <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-[#F5F5F7]">
                {formatRamGb(projectedRamMb)} / {formatRamGb(vps.ramTotalMb)} ({projectedPct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  projectedPct <= 72
                    ? 'bg-emerald-600'
                    : projectedPct <= 88
                    ? 'bg-amber-500'
                    : 'bg-rose-600'
                }`}
                style={{ width: `${projectedPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className={`font-medium ${healthClass}`}>{healthLabel}</span>
              <span className="tabular-nums text-slate-500 dark:text-slate-400">
                {headroomMb >= 0
                  ? `Sisa ${headroomMb} MB`
                  : `Defisit ${Math.abs(headroomMb)} MB`}
              </span>
            </div>
            <p className="pt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Saat ini ada {runningCount} agent berstatus berjalan di prototipe.
            </p>
          </div>
        </section>

        {/* Preferences */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-[#252830] dark:bg-[#181A1F]">
          <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
            Preferensi Prototype
          </h2>

          <div className="flex min-h-[48px] items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Tema tampilan
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nyaman dipakai siang hari atau malam di layar HP
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateVps({ theme: vps.theme === 'dark' ? 'light' : 'dark' })
              }
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {vps.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  Terang
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  Gelap
                </>
              )}
            </button>
          </div>

          <label className="flex min-h-[48px] cursor-pointer items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Konsep notifikasi Telegram
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Untuk tahap produksi di VPS saat butuh izin
              </p>
            </div>
            <input
              type="checkbox"
              checked={vps.autoNotifyTelegram}
              onChange={(e) => onUpdateVps({ autoNotifyTelegram: e.target.checked })}
              className="h-5 w-5 rounded border-slate-300 accent-blue-700"
            />
          </label>

          <div className="flex flex-col gap-3 pt-1">
            <p className="text-xs leading-relaxed text-slate-500 dark:text-[#8E929C]">
              {vps.vpsConnected
                ? `Status prototipe: Pairing simulasi aktif (${vps.apiProvider ?? 'Gemini API'}${vps.pairingCode ? ` · kode ${vps.pairingCode}` : ''}).`
                : 'Ini adalah prototipe interaktif lokal di browser. Belum terhubung langsung ke SSH atau VPS Tencent kamu.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap"
              >
                Muat 4 Agent Demo
              </button>
              <button
                type="button"
                onClick={onResetPrototype}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#323640] dark:text-[#E5E7EB] dark:hover:bg-[#23262E] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Kosong
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Tahap 1: Mode Tidur Otomatis, Rem Biaya Token & Brankas Rahasia */}
      <VaultBudgetSection
        agents={agents}
        secrets={secrets}
        vps={vps}
        savedRamMb={savedRamMb}
        sleepingCount={sleepingCount}
        totalTokensToday={totalTokensToday}
        totalTokenLimit={totalTokenLimit}
        onUpdateVps={onUpdateVps}
        onUpdateAgentLimit={onUpdateAgentLimit}
        onResetDailyTokens={onResetDailyTokens}
        onAddSecret={onAddSecret}
        onToggleSecretAgent={onToggleSecretAgent}
        onDeleteSecret={onDeleteSecret}
      />

      {/* Ready-to-copy blueprint for next step */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-[#252830] dark:bg-[#181A1F]">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#24272F]">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
              Blueprint Implementasi Nyata di VPS
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8E929C]">
              {current.note}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#323640] dark:bg-[#22252D] dark:text-[#E5E7EB] whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Salin Snippet
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-100 bg-slate-50 px-4 py-2 no-scrollbar dark:border-[#24272F] dark:bg-[#141519]">
          {(Object.keys(BLUEPRINTS) as BlueprintKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setCopied(false);
              }}
              className={`min-h-[36px] shrink-0 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === key
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
              }`}
            >
              {BLUEPRINTS[key].label}
            </button>
          ))}
        </div>

        <div className="p-5">
          <p className="mb-2 text-xs font-medium text-slate-700 dark:text-[#C7CBD4]">
            {current.title}
          </p>
          <pre className="overflow-x-auto rounded-xl bg-[#0F1013] p-4 font-mono text-xs leading-relaxed text-slate-100">
            {current.code}
          </pre>
        </div>
      </section>
    </div>
  );
}
