import { Alert, Autocomplete, Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/CheckCircleOutline';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_SETTINGS, type CuttingSettings } from '../../engine';
import { marginText } from '../labels';
import { materialLabelOf, type OrderDto, type RunDto } from '../../shared/api';
import { api } from '../api';
import { ErrorNote, PageHeader } from '../components/common';
import { ConfirmPlanDialog } from '../components/ConfirmPlanDialog';
import { fromDto, isValid, newLine, OrderEditor, toDto, type DraftLine } from '../components/OrderEditor';
import { PlanComparison, planName } from '../components/PlanComparison';
import { PlanView } from '../components/PlanView';
import { SettingsStep } from '../components/SettingsStep';
import { StockPicker } from '../components/StockPicker';
import { fmtDuration, fmtNum } from '../format';
import { useLoad, useMachine, useToast } from '../hooks';
import { issueText } from '../labels';

/** Search effort is not a user setting: a wide beam and a generous time limit always apply. */
const SEARCH = { searchWidth: 6, maxRuntimeMs: 8000 } as const;

interface JobDraft {
  key: string;
  orderId: number | null;
  name: string;
  notes: string;
  lines: DraftLine[];
  settings: CuttingSettings;
  skipped: number[];
}
const DRAFT_KEY = 'giyotin.job-drafts.v1';
function readDrafts(): { active: string | null; drafts: JobDraft[] } {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') ?? { active: null, drafts: [] }; }
  catch { return { active: null, drafts: [] }; }
}

export function NewJobPage(): ReactElement {
  const navigate = useNavigate();
  const toast = useToast();
  const stock = useLoad(api.stock.list);
  const orders = useLoad(api.orders.list);
  const profiles = useLoad(api.profiles.list);
  const printMachines = useLoad(api.printMachines.list);

  const [initial] = useState(readDrafts);
  const restored = initial.drafts.find(d => d.key === initial.active);
  const [draftKey, setDraftKey] = useState(() => restored?.key ?? crypto.randomUUID());
  const [drafts, setDrafts] = useState(initial.drafts);
  const [saveStatus, setSaveStatus] = useState('Henüz değişiklik yok');
  const [settings, setSettings] = useState<CuttingSettings>(restored?.settings ?? DEFAULT_SETTINGS);
  const [orderId, setOrderId] = useState<number | null>(restored?.orderId ?? null);
  const [orderName, setOrderName] = useState(restored?.name ?? '');
  const [orderNotes, setOrderNotes] = useState(restored?.notes ?? '');
  const [lines, setLines] = useState<DraftLine[]>(restored?.lines ?? [newLine()]);
  const undo = useRef<DraftLine[][]>([]);
  const redo = useRef<DraftLine[][]>([]);
  const editLines = (next: DraftLine[]): void => {
    undo.current = [...undo.current.slice(-99), lines];
    redo.current = [];
    setLines(next);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      const forward = k === 'y' || e.shiftKey;
      const source = forward ? redo.current : undo.current;
      const target = forward ? undo.current : redo.current;
      const previous = source.pop();
      if (!previous) return;
      e.preventDefault();
      target.push(lines);
      setLines(previous);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [lines]);
  const [skippedStock, setSkippedStock] = useState<Set<number>>(new Set(restored?.skipped ?? []));
  const [run, setRun] = useState<RunDto | null>(null);
  const [selectedPlan, setSelectedPlan] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!restored) api.settings.get().then(setSettings).catch(() => undefined);
  }, []);

  // The blade length is a property of the machine (Ayarlar), not of the job.
  const { machine } = useMachine();
  const blade = machine?.bladeLength;
  const effective = useMemo<CuttingSettings>(() => ({ ...settings, bladeLength: blade }), [settings, blade]);

  const materials = useMemo(() => {
    const m = new Map<string, string>();
    (stock.data ?? []).filter(s => s.status === 'active' && s.quantity > 0).forEach((s) => m.set(s.materialKey, materialLabelOf(s)));
    return [...m.entries()].map(([key, label]) => ({ key, label })).sort((a, b) => a.label.localeCompare(b.label, 'tr'));
  }, [stock.data]);

  const usableStock = useMemo(() => (stock.data ?? []).filter((s) => s.status === 'active' && s.quantity > 0), [stock.data]);
  const chosenStock = useMemo(() => usableStock.filter((s) => !skippedStock.has(s.id)), [usableStock, skippedStock]);
  // Left out when everything is chosen, so paper added elsewhere is never missed.
  const stockIds = chosenStock.length === usableStock.length ? undefined : chosenStock.map((s) => s.id);

  const valid = lines.length > 0 && lines.every(isValid) && (usableStock.length === 0 || chosenStock.length > 0);

  // Any change to the order or the settings makes a shown result out of date.
  const signature = JSON.stringify([lines.map(toDto), effective, stockIds]);
  const ranSignature = useRef<string | null>(null);
  const optimizeRef = useRef<() => Promise<void>>(async () => undefined);
  const outdated = run !== null && ranSignature.current !== signature;
  // Plans are calculated as soon as the order is valid and again whenever the order or a setting changes.
  useEffect(() => {
    if (!valid || ranSignature.current === signature) return;
    const t = setTimeout(() => void optimizeRef.current(), run ? 900 : 150);
    return () => clearTimeout(t);
  }, [signature, valid, run]);

  const currentDraft = useMemo<JobDraft>(() => ({ key: draftKey, orderId, name: orderName, notes: orderNotes, lines, settings, skipped: [...skippedStock] }), [draftKey, orderId, orderName, orderNotes, lines, settings, skippedStock]);
  const meaningful = orderId !== null || !!orderName.trim() || !!orderNotes.trim() || lines.some(l => l.name.trim() || l.width !== null || l.height !== null || l.quantity !== null || l.notes.trim() || l.artworkId);
  useEffect(() => {
    try {
      const next = readDrafts().drafts.filter(d => d.key !== draftKey);
      if (meaningful) next.push(currentDraft);
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ active: meaningful ? draftKey : null, drafts: next }));
      setDrafts(next);
      if (!meaningful) setSaveStatus('Henüz değişiklik yok');
    } catch { setSaveStatus('Kaydedilemedi'); }
  }, [currentDraft, meaningful, draftKey]);

  const loadOrder = (o: OrderDto | null, draft?: JobDraft): void => {
    flushSave.current();
    abortRef.current?.abort();
    setRun(null);
    ranSignature.current = null;
    const saved = draft ?? (o ? drafts.find(d => d.orderId === o.id) ?? (o.draft ? { ...o.draft, orderId: o.id } : undefined) : undefined);
    setDraftKey(saved?.key ?? crypto.randomUUID());
    setOrderId(saved?.orderId ?? o?.id ?? null);
    setOrderName(saved?.name ?? o?.name ?? '');
    setOrderNotes(saved?.notes ?? o?.notes ?? '');
    setSkippedStock(new Set(saved?.skipped ?? []));
    if (saved) setSettings(saved.settings);
    undo.current = [];
    redo.current = [];
    setLines(saved?.lines ?? (o ? o.lines.map(fromDto) : [newLine()]));
  };

  const optimize = async (): Promise<void> => {
    if (!valid) {
      setError(lines.every(isValid) ? 'Hesaplama için en az bir kağıt seçin.' : 'Önce sipariş satırlarındaki hataları düzeltin (ürün adı, ölçüler ve adet gerekli).');
      return;
    }
    ranSignature.current = signature;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setError(null);
    try {
      flushSave.current();
      await syncQueue.current;
      if (controller.signal.aborted) return;
      const persistedId = readDrafts().drafts.find(d => d.key === draftKey)?.orderId ?? orderId;
      const result = await api.optimize({ orderId: persistedId, lines: lines.map(toDto), settings: { ...effective, ...SEARCH }, stockIds }, controller.signal);
      if (controller.signal.aborted) return;
      setRun(result);
      setSelectedPlan(result.result.plans[0]?.id ?? '');
      // The last used settings become the starting point of the next job.
      api.settings.save(settings).catch(() => undefined);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setError(e instanceof Error ? e.message : 'Optimizasyon başarısız oldu.');
    } finally {
      if (abortRef.current === controller) {
        setRunning(false);
        abortRef.current = null;
      }
    }
  };

  // Complete orders are also synchronized to the existing order API. Incomplete
  // edits remain losslessly available in the local draft collection.
  const syncQueue = useRef<Promise<void>>(Promise.resolve());
  const flushSave = useRef<() => void>(() => undefined);
  const cancelSave = useRef<() => void>(() => undefined);
  const revision = useRef(0);
  const activeKey = useRef(draftKey);
  activeKey.current = draftKey;
  useEffect(() => {
    if (!meaningful) return;
    const body = { name: orderName.trim() || 'İsimsiz sipariş', notes: orderNotes.trim() || null, lines: lines.map(toDto), draft: currentDraft };
    setSaveStatus('Kaydediliyor…');
    const version = ++revision.current;
    let pending = true;
    const flush = (): void => {
      if (!pending) return;
      pending = false;
      clearTimeout(timer);
      syncQueue.current = syncQueue.current.catch(() => undefined).then(async () => {
        const stored = readDrafts();
        const draft = stored.drafts.find(d => d.key === draftKey);
        if (!draft) return;
        const id = draft.orderId;
        try {
          const saved = id ? await api.orders.update(id, body) : await api.orders.create(body);
          const latest = readDrafts();
          const next = latest.drafts.map(d => d.key === draftKey ? { ...d, orderId: saved.id } : d);
          localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...latest, drafts: next }));
          setDrafts(next);
          if (activeKey.current === draftKey) { setOrderId(saved.id); if (revision.current === version) setSaveStatus('Kaydedildi'); }
          orders.reload();
        } catch { if (activeKey.current === draftKey && revision.current === version) setSaveStatus('Taslak kaydedildi · Sipariş eşitlenemedi'); }
      });
    };
    const timer = setTimeout(flush, 700);
    flushSave.current = flush;
    cancelSave.current = () => { pending = false; clearTimeout(timer); };
    return () => { pending = false; clearTimeout(timer); };
  }, [draftKey, orderName, orderNotes, lines, settings, skippedStock, meaningful]);

  const deleteOrder = async (): Promise<void> => {
    cancelSave.current();
    try {
      await syncQueue.current;
      const stored = readDrafts();
      const id = stored.drafts.find(d => d.key === draftKey)?.orderId ?? orderId;
      if (id) await api.orders.remove(id);
      const next = stored.drafts.filter(d => d.key !== draftKey);
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ active: null, drafts: next }));
      setDrafts(next);
      loadOrder(null);
      orders.reload();
    } catch (e) { setError(e instanceof Error ? e.message : 'Silinemedi.'); }
  };

  optimizeRef.current = optimize;

  const plan = run?.result.plans.find((p) => p.id === selectedPlan) ?? run?.result.plans[0];
  const pieceNames = new Map(run?.input.pieces.map((p) => [p.id, p.name]) ?? []);

  const confirm = async (approved: string[]): Promise<void> => {
    if (!run || !plan) return;
    setConfirming(true);
    try {
      const job = await api.runs.confirm(run.id, { planId: plan.id, approvedOffcuts: approved });
      toast('İş onaylandı; stok güncellendi.');
      navigate(`/gecmis/${job.id}`);
    } catch (e) {
      setConfirmOpen(false);
      setError(e instanceof Error ? e.message : 'Onaylanamadı.');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <>
      <PageHeader title="Yeni Kesim İşi" subtitle="Siparişi girin, kesim ayarlarını örnek kalıpta görerek belirleyin ve planları karşılaştırın. Önizleme stoğu değiştirmez; yalnızca onayladığınızda stok düşülür." />
      <ErrorNote message={error} />

      <Stack spacing={3}>
        <SettingsStep
          canRun={valid}
          stockPicker={<StockPicker stock={usableStock} skipped={skippedStock} onChange={setSkippedStock} />}
          editor={<Stack spacing={2} sx={{ minWidth: 0 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
            <Autocomplete
              sx={{ minWidth: 180, flex: 1 }}
              options={orders.data ?? []}
              value={orders.data?.find((o) => o.id === orderId) ?? null}
              getOptionLabel={(o) => o.name}
              onChange={(_, o) => loadOrder(o)}
              renderInput={(params) => <TextField {...params} label="Kayıtlı siparişler" placeholder="Seçin veya aşağıdan yeni girin" inputProps={{ ...params.inputProps, 'data-testid': 'order-select' }} />}
              noOptionsText="Kayıtlı sipariş yok"
            />
            <TextField label="Sipariş adı" value={orderName} onChange={(e) => setOrderName(e.target.value)} sx={{ flex: 1 }} inputProps={{ 'data-testid': 'order-name' }} />
            <TextField label="Not" value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} sx={{ flex: 1 }} />
            <Button startIcon={<AddIcon />} onClick={() => loadOrder(null)}>Yeni</Button>
            {meaningful && <Button startIcon={<DeleteIcon />} color="error" onClick={deleteOrder}>Sil</Button>}
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <CheckIcon fontSize="small" color={saveStatus === 'Kaydedildi' ? 'success' : 'disabled'} />
            <Typography variant="caption" color="text.secondary">{saveStatus}</Typography>
            {drafts.filter(d => d.orderId === null && d.key !== draftKey).map(d => <Button key={d.key} size="small" onClick={() => loadOrder(null, d)}>{d.name || 'İsimsiz sipariş'}</Button>)}
          </Stack>
          <OrderEditor lines={lines} onChange={editLines} stock={chosenStock} materials={materials} settings={effective} />
          <Stack direction="row" justifyContent="space-between">
            <Button startIcon={<AddIcon />} onClick={() => editLines([...lines, newLine()])} data-testid="add-line">Ürün satırı ekle</Button>
          </Stack>
        </Stack>}
          settings={effective}
          machineName={machine?.name ?? null}
          onChange={({ bladeLength: _, ...s }) => setSettings(s)}
          profiles={profiles.data ?? []}
          printMachines={printMachines.data ?? []}
          onProfilesChanged={profiles.reload}
          running={running}
          onRun={() => void optimize()}
          onCancel={() => abortRef.current?.abort()}
          planCount={run?.result.plans.length ?? 0}
          results={
            run && plan ? (
              <Box data-testid="results" sx={{ position: 'relative' }}>
                {running && (
                  <Box sx={{ position: 'absolute', inset: 0, zIndex: 20, bgcolor: 'rgba(255,255,255,0.65)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', pt: 14, borderRadius: 1 }} data-testid="results-loading">
                    <Paper elevation={4} sx={{ px: 3, py: 2, display: 'flex', gap: 1.5, alignItems: 'center', position: 'sticky', top: 120, height: 'fit-content' }}>
                      <CircularProgress size={22} />
                      <Typography sx={{ fontWeight: 600 }}>Planlar hesaplanıyor…</Typography>
                    </Paper>
                  </Box>
                )}
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  Kerf {fmtNum(run.settings.kerf)} mm · kenar payı {marginText(run.settings)}{run.settings.bladeLength ? ` · bıçak ${fmtNum(run.settings.bladeLength)} mm` : ''} · hesaplama {fmtDuration(run.result.runtimeMs)}
                </Typography>
                {outdated && !running && <Alert severity="info" sx={{ mb: 2 }}>Sipariş veya ayarlar değişti; gösterilen plan güncel değil.</Alert>}
                {run.result.issues.length > 0 && (
                  <Alert severity="warning" sx={{ mb: 2 }} data-testid="issues">
                    <b>Siparişte sorunlar var:</b>
                    <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                      {run.result.issues.map((i) => <li key={`${i.pieceId}-${i.kind}`}>{issueText(i, pieceNames.get(i.pieceId) ?? i.pieceId)}</li>)}
                    </ul>
                  </Alert>
                )}
                <PlanComparison plans={run.result.plans} selectedId={plan.id} onSelect={setSelectedPlan} horizontal />
                <Box sx={{ mt: 2, minWidth: 0 }} data-testid="plan-detail">
                  <Typography variant="h6" sx={{ mb: 1 }}>{planName(run.result.plans, plan.id)} — nasıl kesilecek?</Typography>
                  <PlanView
                    plan={plan}
                    title={orderName.trim() || run.orderName}
                    input={run.input}
                    settings={run.settings}
                    meta={run.result}
                    stacked
                    actions={
                      <Paper sx={{ p: 2, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                        <Button variant="contained" onClick={() => setConfirmOpen(true)} disabled={plan.sheets.length === 0 || outdated || running || run.confirmedJobId !== null} data-testid="open-confirm">Bu planı onayla…</Button>
                        <Typography variant="body2" color="text.secondary">Onaylamadan önce stok değişmez.</Typography>
                      </Paper>
                    }
                  />
                </Box>
                <ConfirmPlanDialog open={confirmOpen} plan={plan} input={run.input} busy={confirming} onClose={() => setConfirmOpen(false)} onConfirm={(a) => void confirm(a)} />
              </Box>
            ) : null
          }
        />
      </Stack>
    </>
  );
}
