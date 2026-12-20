import type { Agent, AgentRecipe, AgentTask, AppState, VpsSettings } from '../types';

export const MODEL_OPTIONS = [
  'gemini-2.5-flash',
  'claude-sonnet-4',
  'gpt-4.1-mini',
  'deepseek-r1',
  'qwen3-coder',
] as const;

export const API_PROVIDER_OPTIONS = [
  'Gemini API',
  'OpenRouter',
  'Anthropic Claude',
  'OpenAI',
  'DeepSeek',
] as const;

export const QUICK_PROMPTS = [
  'Cek log error terbaru',
  'Perbaiki bug validasi input',
  'Tambah unit test ringkas',
  'Review diff & rapikan kode',
  'Optimasi query database',
  'Cek penggunaan RAM & disk',
] as const;

export const DEFAULT_SOUL_TEMPLATE = `# SOUL.md

## Identitas & Gaya Bicara
- Nama: (isi nama agent)
- Bahasa: Indonesia santai, jelas, dan ringkas.
- Hindari istilah teknis berlebihan saat menjelaskan error ke user HP.
`;

export const DEFAULT_AGENTS_TEMPLATE = `# AGENTS.md

## Aturan Kerja
- Bekerja hanya di dalam folder project yang ditetapkan.
- Selalu minta izin user sebelum menjalankan perintah berisiko:
  - hapus file / folder
  - git push --force atau reset hard
  - migrasi database produksi
  - reload / restart layanan live (Nginx, PM2, Docker)
`;

export const DEFAULT_MEMORY_TEMPLATE = `# MEMORY.md

## Catatan Penting
- VPS: Tencent Cloud Singapore (2 vCPU, RAM 4 GB).
- (Tambahkan fakta project atau kebiasaan kamu di sini.)
`;

export const AGENT_RECIPES: AgentRecipe[] = [
  {
    id: 'blank',
    title: 'Mulai Kosong',
    summary: 'Tulis sendiri persona & aturan pakai kata-katamu.',
    role: '',
    workspace: '~/projects/',
    avatarStyle: 'slate',
    avatarShape: 'circle',
    ramMb: 380,
    soulMd: DEFAULT_SOUL_TEMPLATE,
    agentsMd: DEFAULT_AGENTS_TEMPLATE,
    memoryMd: DEFAULT_MEMORY_TEMPLATE,
  },
  {
    id: 'coder',
    title: 'Teman Ngoding',
    summary: 'Bantu buat fitur, beresin bug, dan jelasin diff dengan simpel.',
    role: 'Backend & REST API',
    workspace: '~/projects/api',
    avatarStyle: 'berry',
    avatarShape: 'circle',
    ramMb: 420,
    soulMd: `# SOUL.md

## Identitas & Gaya Bicara
- Kamu adalah teman ngoding yang tenang, teliti, dan enak diajak diskusi.
- Selalu jelaskan perubahan kode dalam 2–3 kalimat sederhana yang gampang dibaca di layar HP.
- Kalau ada 2 pilihan solusi, sebutkan mana yang lebih ringan buat VPS 4 GB.`,
    agentsMd: `# AGENTS.md

## Aturan Kerja
- Fokus pada perubahan kecil, rapi, dan mudah dicek.
- Utamakan TypeScript ketat dan validasi input.
- Wajib minta izin user sebelum:
  - memasang dependency berat baru
  - mengubah skema/migrasi database
  - menjalankan git push`,
    memoryMd: `# MEMORY.md

- Stack utama: Node.js, TypeScript, Express.
- Utamakan library ringan supaya RAM VPS tetap lega.`,
  },
  {
    id: 'devops',
    title: 'Penjaga VPS',
    summary: 'Hati-hati banget. Cocok buat cek log, PM2, Nginx, dan RAM.',
    role: 'VPS, Nginx & PM2',
    workspace: '/srv/infra',
    avatarStyle: 'sage',
    avatarShape: 'rounded',
    ramMb: 310,
    soulMd: `# SOUL.md

## Identitas & Gaya Bicara
- Kamu penjaga server yang disiplin, hemat kata, dan mengutamakan keamanan.
- Saat ada error, selalu beri urutan: penyebab → dampak → saran perbaikan paling aman.`,
    agentsMd: `# AGENTS.md

## Aturan Kerja
- Jangan pernah menghapus file, mengubah .env, atau reload Nginx/PM2 tanpa izin eksplisit user.
- Selalu jalankan pengecekan read-only (status, log, nginx -t) sebelum mengusulkan perubahan.
- Pantau pemakaian RAM & swap agar Tencent 2 vCPU / 4 GB tidak macet.`,
    memoryMd: `# MEMORY.md

- Lokasi VPS: Tencent Cloud Lighthouse Singapore (2 vCPU, RAM 4 GB).
- Rekomendasi batas paralel aman: 2–3 agent.`,
  },
  {
    id: 'ui',
    title: 'Desainer UI HP',
    summary: 'Fokus tampilan rapi buat layar ponsel dan tombol ramah jempol.',
    role: 'Frontend PWA & CSS',
    workspace: '~/projects/web',
    avatarStyle: 'cobalt',
    avatarShape: 'diamond',
    ramMb: 440,
    soulMd: `# SOUL.md

## Identitas & Gaya Bicara
- Kamu kreatif, peka terhadap kerapian visual, dan selalu berpikir dari sudut pandang pengguna HP.
- Gunakan bahasa sehari-hari, hindari jargon desain atau koding yang rumit.`,
    agentsMd: `# AGENTS.md

## Aturan Kerja
- Pastikan semua tombol minimal nyaman disentuh jempol (44px).
- Jaga tampilan tidak meluap ke samping di layar 360px–390px.
- Wajib minta izin sebelum menghapus komponen lama atau mengubah konfigurasi build.`,
    memoryMd: `# MEMORY.md

- Target utama: nyaman dipakai satu tangan di HP Android & iPhone.`,
  },
];

export const INITIAL_VPS: VpsSettings = {
  providerLabel: 'Tencent Cloud Lighthouse',
  region: 'Singapore (ap-singapore)',
  vcpu: 2,
  ramTotalMb: 4096,
  osOverheadMb: 920,
  maxConcurrent: 3,
  autoNotifyTelegram: true,
  theme: 'dark',
  setupComplete: false,
  vpsConnected: false,
  apiProvider: 'Gemini API',
  autoSleepMinutes: 10,
  budgetStopEnabled: true,
  defaultRequirePlan: true,
};

export const INITIAL_SECRETS = [
  {
    id: 'sec-gemini',
    keyName: 'GEMINI_API_KEY',
    maskedHint: 'AIza••••••9f2K',
    allowedAgentIds: ['ag-coder', 'ag-ui', 'ag-reviewer'],
    updatedAt: Date.now() - 86_400_000,
  },
  {
    id: 'sec-tg',
    keyName: 'TELEGRAM_BOT_TOKEN',
    maskedHint: '7412••••••x8Qp',
    allowedAgentIds: ['ag-devops'],
    updatedAt: Date.now() - 43_200_000,
  },
];

export const INITIAL_AGENTS: Agent[] = [
  {
    id: 'ag-coder',
    name: 'coder-api',
    role: 'Backend & REST API',
    model: 'gemini-2.5-flash',
    workspace: '~/projects/warung-api',
    ramMb: 420,
    enabled: true,
    systemHint: 'Fokus pada TypeScript bersih, validasi input, dan error handling singkat.',
    soulMd: AGENT_RECIPES[1].soulMd,
    agentsMd: AGENT_RECIPES[1].agentsMd,
    memoryMd: AGENT_RECIPES[1].memoryMd,
    avatarStyle: 'berry',
    avatarShape: 'circle',
    isSleeping: false,
    dailyTokenLimit: 180_000,
    tokensUsedToday: 68_400,
  },
  {
    id: 'ag-ui',
    name: 'ui-mobile',
    role: 'Frontend PWA & CSS',
    model: 'claude-sonnet-4',
    workspace: '~/projects/warung-web',
    ramMb: 460,
    enabled: true,
    systemHint: 'Utamakan layout nyaman untuk layar HP dan aksesibilitas tombol sentuh.',
    soulMd: AGENT_RECIPES[3].soulMd,
    agentsMd: AGENT_RECIPES[3].agentsMd,
    memoryMd: AGENT_RECIPES[3].memoryMd,
    avatarStyle: 'cobalt',
    avatarShape: 'diamond',
    isSleeping: false,
    dailyTokenLimit: 150_000,
    tokensUsedToday: 44_200,
  },
  {
    id: 'ag-devops',
    name: 'devops-sgp',
    role: 'VPS, Nginx & PM2',
    model: 'gpt-4.1-mini',
    workspace: '/srv/infra',
    ramMb: 310,
    enabled: true,
    systemHint: 'Selalu minta izin sebelum reload service, edit env, atau hapus file.',
    soulMd: AGENT_RECIPES[2].soulMd,
    agentsMd: AGENT_RECIPES[2].agentsMd,
    memoryMd: AGENT_RECIPES[2].memoryMd,
    avatarStyle: 'sage',
    avatarShape: 'rounded',
    isSleeping: false,
    dailyTokenLimit: 120_000,
    tokensUsedToday: 29_500,
  },
  {
    id: 'ag-reviewer',
    name: 'reviewer',
    role: 'Audit Diff & Test',
    model: 'deepseek-r1',
    workspace: '~/projects/warung-api',
    ramMb: 390,
    enabled: true,
    systemHint: 'Cari potensi race condition, bug logika, dan kebocoran secret di diff.',
    soulMd: `# SOUL.md\n\n- Kamu teliti dan jujur kalau menemukan celah atau bug kecil.\n- Rangkum temuan dari yang paling penting dulu.`,
    agentsMd: `# AGENTS.md\n\n- Hanya baca kode dan beri saran perbaikan, jangan ubah file produksi tanpa izin.`,
    memoryMd: DEFAULT_MEMORY_TEMPLATE,
    avatarStyle: 'plum',
    avatarShape: 'circle',
    isSleeping: true,
    dailyTokenLimit: 100_000,
    tokensUsedToday: 18_200,
  },
];

const minutesAgo = (min: number) => Date.now() - min * 60_000;

export function createInitialTasks(): AgentTask[] {
  return [
    {
      id: 'task-1',
      agentId: 'ag-coder',
      title: 'Rapikan endpoint webhook pembayaran QRIS',
      prompt: 'Pastikan signature webhook diverifikasi dan respons idempotent kalau callback datang dua kali.',
      status: 'needs_approval',
      progress: 72,
      currentStepLabel: 'Menunggu izin: jalankan migrasi SQL',
      createdAt: minutesAgo(14),
      updatedAt: minutesAgo(2),
      activeBranchId: 'br-main-1',
      branches: [{ id: 'br-main-1', label: 'Utama', createdAt: minutesAgo(14) }],
      nodes: [
        {
          id: 'n1-1',
          branchId: 'br-main-1',
          parentId: null,
          kind: 'prompt',
          title: 'Instruksi awal',
          detail: 'Pastikan signature webhook diverifikasi dan respons idempotent kalau callback datang dua kali.',
          timestamp: minutesAgo(14),
        },
        {
          id: 'n1-2',
          branchId: 'br-main-1',
          parentId: 'n1-1',
          kind: 'read',
          title: 'Baca handler & skema order',
          detail: 'Memeriksa src/routes/webhook.ts dan db/migrations/004_orders.sql.',
          timestamp: minutesAgo(12),
        },
        {
          id: 'n1-3',
          branchId: 'br-main-1',
          parentId: 'n1-2',
          kind: 'edit',
          title: 'Tambah cek HMAC & idempotency key',
          detail: 'Memperbarui src/routes/webhook.ts untuk menolak signature tidak valid.',
          diffStat: '+24 / -6',
          timestamp: minutesAgo(7),
        },
        {
          id: 'n1-4',
          branchId: 'br-main-1',
          parentId: 'n1-3',
          kind: 'approval',
          title: 'Butuh izin: tambah unique index',
          detail: 'Menjalankan migrasi untuk menambah unique constraint pada payment_ref.',
          command: 'psql "$DATABASE_URL" -f db/migrations/005_unique_payment_ref.sql',
          riskLevel: 'tinggi',
          approvedState: 'pending',
          timestamp: minutesAgo(2),
        },
      ],
      pendingApproval: {
        nodeId: 'n1-4',
        actionType: 'bash',
        summary: 'Jalankan migrasi database di VPS',
        command: 'psql "$DATABASE_URL" -f db/migrations/005_unique_payment_ref.sql',
        reason: 'Mengubah struktur tabel orders (menambah unique index payment_ref). Pastikan tidak ada duplikat lama.',
        riskLevel: 'tinggi',
      },
      diffs: [
        {
          path: 'src/routes/webhook.ts',
          added: 18,
          removed: 4,
          lines: [
            { type: 'ctx', lineNo: '41', content: 'export async function handleQrisWebhook(req, res) {' },
            { type: 'del', lineNo: '42', content: '  const { ref, status } = req.body;' },
            { type: 'add', lineNo: '42', content: '  const sig = req.headers["x-qris-signature"];' },
            { type: 'add', lineNo: '43', content: '  if (!verifyHmac(req.rawBody, sig, process.env.QRIS_SECRET)) {' },
            { type: 'add', lineNo: '44', content: '    return res.status(401).json({ error: "Signature tidak valid" });' },
            { type: 'add', lineNo: '45', content: '  }' },
            { type: 'add', lineNo: '46', content: '  const { ref, status } = req.body;' },
            { type: 'ctx', lineNo: '47', content: '  const existing = await findPaymentByRef(ref);' },
            { type: 'add', lineNo: '48', content: '  if (existing?.processed) return res.json({ ok: true, deduped: true });' },
            { type: 'del', lineNo: '49', content: '  await markOrderPaid(ref, status);' },
            { type: 'add', lineNo: '50', content: '  await markOrderPaidAtomic(ref, status);' },
          ],
        },
        {
          path: 'db/migrations/005_unique_payment_ref.sql',
          added: 6,
          removed: 2,
          lines: [
            { type: 'add', lineNo: '1', content: 'CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_payment_ref' },
            { type: 'add', lineNo: '2', content: '  ON orders (payment_ref);' },
          ],
        },
      ],
      checkpoints: [
        {
          id: 'cp-1-0',
          label: 'Titik awal sebelum edit webhook',
          createdAt: minutesAgo(14),
          diffs: [],
          summary: 'Kondisi file bersih sebelum perubahan HMAC & idempotency.',
        },
      ],
      requirePlanFirst: true,
      tokensUsed: 18_400,
      durationSec: 215,
      scriptCursor: 0,
    },
    {
      id: 'task-2',
      agentId: 'ag-devops',
      title: 'Reload Nginx & aktifkan kompresi Brotli',
      prompt: 'Cek config nginx untuk domain api.warung.id, aktifkan kompresi lalu reload kalau valid.',
      status: 'needs_approval',
      progress: 64,
      currentStepLabel: 'Menunggu izin: nginx -t && systemctl reload nginx',
      createdAt: minutesAgo(9),
      updatedAt: minutesAgo(1),
      activeBranchId: 'br-main-2',
      branches: [{ id: 'br-main-2', label: 'Utama', createdAt: minutesAgo(9) }],
      nodes: [
        {
          id: 'n2-1',
          branchId: 'br-main-2',
          parentId: null,
          kind: 'prompt',
          title: 'Instruksi awal',
          detail: 'Cek config nginx untuk domain api.warung.id, aktifkan kompresi lalu reload kalau valid.',
          timestamp: minutesAgo(9),
        },
        {
          id: 'n2-2',
          branchId: 'br-main-2',
          parentId: 'n2-1',
          kind: 'edit',
          title: 'Perbarui header gzip & cache asset',
          detail: 'Menambahkan gzip_types untuk JSON dan JS di /etc/nginx/sites-available/api.warung.id.',
          diffStat: '+9 / -1',
          timestamp: minutesAgo(4),
        },
        {
          id: 'n2-3',
          branchId: 'br-main-2',
          parentId: 'n2-2',
          kind: 'approval',
          title: 'Butuh izin: validasi & reload Nginx',
          detail: 'Menguji syntax config lalu memuat ulang layanan Nginx produksi.',
          command: 'sudo nginx -t && sudo systemctl reload nginx',
          riskLevel: 'sedang',
          approvedState: 'pending',
          timestamp: minutesAgo(1),
        },
      ],
      pendingApproval: {
        nodeId: 'n2-3',
        actionType: 'deploy',
        summary: 'Reload konfigurasi Nginx di VPS SGP',
        command: 'sudo nginx -t && sudo systemctl reload nginx',
        reason: 'Memengaruhi traffic live sementara saat reload. Syntax dicek terlebih dulu dengan nginx -t.',
        riskLevel: 'sedang',
      },
      diffs: [
        {
          path: '/etc/nginx/sites-available/api.warung.id',
          added: 9,
          removed: 1,
          lines: [
            { type: 'ctx', lineNo: '14', content: '  server_name api.warung.id;' },
            { type: 'del', lineNo: '15', content: '  gzip on;' },
            { type: 'add', lineNo: '15', content: '  gzip on;' },
            { type: 'add', lineNo: '16', content: '  gzip_comp_level 5;' },
            { type: 'add', lineNo: '17', content: '  gzip_types application/json text/css application/javascript;' },
          ],
        },
      ],
      checkpoints: [
        {
          id: 'cp-2-0',
          label: 'Backup config Nginx awal',
          createdAt: minutesAgo(9),
          diffs: [],
          summary: 'Config api.warung.id sebelum kompresi diubah.',
        },
      ],
      requirePlanFirst: true,
      tokensUsed: 9_600,
      durationSec: 124,
      scriptCursor: 0,
    },
    {
      id: 'task-3',
      agentId: 'ag-ui',
      title: 'Rapikan keranjang belanja buat layar 375px',
      prompt: 'Tombol checkout sering kepotong di HP kecil. Bikin sticky bottom yang aman dengan safe-area.',
      status: 'running',
      progress: 48,
      currentStepLabel: 'Mengedit CartSheet.tsx',
      createdAt: minutesAgo(6),
      updatedAt: minutesAgo(0),
      activeBranchId: 'br-main-3',
      branches: [{ id: 'br-main-3', label: 'Utama', createdAt: minutesAgo(6) }],
      nodes: [
        {
          id: 'n3-1',
          branchId: 'br-main-3',
          parentId: null,
          kind: 'prompt',
          title: 'Instruksi awal',
          detail: 'Tombol checkout sering kepotong di HP kecil. Bikin sticky bottom yang aman dengan safe-area.',
          timestamp: minutesAgo(6),
        },
        {
          id: 'n3-2',
          branchId: 'br-main-3',
          parentId: 'n3-1',
          kind: 'read',
          title: 'Baca layout CartSheet.tsx',
          detail: 'Menemukan padding bawah fixed belum memakai env(safe-area-inset-bottom).',
          timestamp: minutesAgo(4),
        },
      ],
      diffs: [
        {
          path: 'src/components/CartSheet.tsx',
          added: 7,
          removed: 3,
          lines: [
            { type: 'del', lineNo: '88', content: '  <div className="fixed bottom-0 w-full p-3">' },
            { type: 'add', lineNo: '88', content: '  <div className="fixed inset-x-0 bottom-0 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] bg-white/95 backdrop-blur">' },
            { type: 'ctx', lineNo: '89', content: '    <button className="h-12 w-full rounded-xl font-medium">Lanjut Bayar</button>' },
          ],
        },
      ],
      checkpoints: [
        {
          id: 'cp-3-0',
          label: 'Titik awal CartSheet.tsx',
          createdAt: minutesAgo(6),
          diffs: [],
          summary: 'Kondisi tampilan sebelum ditambah padding safe-area.',
        },
      ],
      requirePlanFirst: true,
      tokensUsed: 12_200,
      durationSec: 86,
      scriptCursor: 0,
    },
    {
      id: 'task-4',
      agentId: 'ag-reviewer',
      title: 'Audit kebocoran memory di worker cron',
      prompt: 'Cek kenapa RAM node naik pelan tiap malam di VPS 4 GB.',
      status: 'running',
      progress: 31,
      currentStepLabel: 'Menganalisis listener Redis & timer',
      createdAt: minutesAgo(4),
      updatedAt: minutesAgo(0),
      activeBranchId: 'br-main-4',
      branches: [{ id: 'br-main-4', label: 'Utama', createdAt: minutesAgo(4) }],
      nodes: [
        {
          id: 'n4-1',
          branchId: 'br-main-4',
          parentId: null,
          kind: 'prompt',
          title: 'Instruksi awal',
          detail: 'Cek kenapa RAM node naik pelan tiap malam di VPS 4 GB.',
          timestamp: minutesAgo(4),
        },
        {
          id: 'n4-2',
          branchId: 'br-main-4',
          parentId: 'n4-1',
          kind: 'bash',
          title: 'Periksa snapshot proses',
          detail: 'Menjalankan pembacaan ringan pada worker/sync.ts dan daftar interval aktif.',
          command: 'grep -rn "setInterval" src/worker/',
          timestamp: minutesAgo(2),
        },
      ],
      diffs: [],
      checkpoints: [],
      requirePlanFirst: true,
      tokensUsed: 7_400,
      durationSec: 52,
      scriptCursor: 0,
    },
    {
      id: 'task-5',
      agentId: 'ag-coder',
      title: 'Tambah endpoint ringkasan omzet harian',
      prompt: 'Buat GET /api/reports/today dengan zona waktu Asia/Jakarta.',
      status: 'needs_plan',
      progress: 0,
      currentStepLabel: 'Menunggu persetujuan rencana 3 poin',
      createdAt: minutesAgo(3),
      updatedAt: minutesAgo(1),
      activeBranchId: 'br-main-5',
      branches: [{ id: 'br-main-5', label: 'Utama', createdAt: minutesAgo(3) }],
      nodes: [
        {
          id: 'n5-1',
          branchId: 'br-main-5',
          parentId: null,
          kind: 'prompt',
          title: 'Instruksi awal',
          detail: 'Buat GET /api/reports/today dengan zona waktu Asia/Jakarta.',
          timestamp: minutesAgo(3),
        },
      ],
      pendingPlan: [
        'Tambah route GET /api/reports/today di src/routes/reports.ts (tanpa ubah tabel database).',
        'Risiko rendah: hanya query baca, difilter zona waktu Asia/Jakarta agar tidak selisih jam.',
        'Perkiraan 2 langkah kerja lalu kirim hasil diff untuk dicek sebelum commit.',
      ],
      diffs: [],
      checkpoints: [],
      requirePlanFirst: true,
      tokensUsed: 1_200,
      durationSec: 0,
      scriptCursor: 0,
    },
    {
      id: 'task-6',
      agentId: 'ag-devops',
      title: 'Siapkan rotasi log PM2 otomatis',
      prompt: 'Pasang pm2-logrotate supaya disk VPS SGP tidak penuh oleh log.',
      status: 'done',
      progress: 100,
      currentStepLabel: 'Selesai · batas 20 MB per file, simpan 7 hari',
      createdAt: minutesAgo(46),
      updatedAt: minutesAgo(25),
      activeBranchId: 'br-main-6',
      branches: [{ id: 'br-main-6', label: 'Utama', createdAt: minutesAgo(46) }],
      nodes: [
        {
          id: 'n6-1',
          branchId: 'br-main-6',
          parentId: null,
          kind: 'prompt',
          title: 'Instruksi awal',
          detail: 'Pasang pm2-logrotate supaya disk VPS SGP tidak penuh oleh log.',
          timestamp: minutesAgo(46),
        },
        {
          id: 'n6-2',
          branchId: 'br-main-6',
          parentId: 'n6-1',
          kind: 'bash',
          title: 'Atur batas rotasi PM2',
          detail: 'max_size disetel ke 20M, retain 7 file, kompresi aktif.',
          command: 'pm2 set pm2-logrotate:max_size 20M && pm2 set pm2-logrotate:retain 7',
          timestamp: minutesAgo(30),
        },
        {
          id: 'n6-3',
          branchId: 'br-main-6',
          parentId: 'n6-2',
          kind: 'done',
          title: 'Konfigurasi aktif',
          detail: 'Pemakaian log dipangkas dari 1.8 GB menjadi stabil di bawah 140 MB.',
          timestamp: minutesAgo(25),
        },
      ],
      diffs: [
        {
          path: 'ecosystem.config.cjs',
          added: 4,
          removed: 1,
          lines: [
            { type: 'del', lineNo: '9', content: '    merge_logs: false,' },
            { type: 'add', lineNo: '9', content: '    merge_logs: true,' },
            { type: 'add', lineNo: '10', content: '    log_date_format: "YYYY-MM-DD HH:mm:ss",' },
          ],
        },
      ],
      checkpoints: [
        {
          id: 'cp-6-0',
          label: 'Sebelum ubah ecosystem.config.cjs',
          createdAt: minutesAgo(46),
          diffs: [],
          summary: 'Kondisi config PM2 awal sebelum rotasi log aktif.',
        },
      ],
      requirePlanFirst: false,
      tokensUsed: 14_300,
      durationSec: 194,
      scriptCursor: 99,
    },
  ];
}

export function createInitialState(): AppState {
  return {
    agents: [],
    tasks: [],
    secrets: [],
    vps: INITIAL_VPS,
  };
}

export function createDemoState(): AppState {
  return {
    agents: INITIAL_AGENTS,
    tasks: createInitialTasks(),
    secrets: INITIAL_SECRETS,
    vps: {
      ...INITIAL_VPS,
      setupComplete: true,
      vpsConnected: true,
      pairingCode: '482910',
    },
  };
}
