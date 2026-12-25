import { Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { useState, type ReactElement } from 'react';
import type { PrintMachineDto } from '../../shared/api';
import { api } from '../api';
import { useLoad, useToast } from '../hooks';
import { NumberField } from './common';
import { MarginIllustration } from './SettingIllustrations';

const empty = (): PrintMachineDto => ({ name: '', margins: { top: 0, right: 0, bottom: 0, left: 0 } });

export function PrintMachineSettings(): ReactElement {
  const machines = useLoad(api.printMachines.list);
  const toast = useToast();
  const [draft, setDraft] = useState<PrintMachineDto>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (next: PrintMachineDto[]): Promise<void> => {
    setBusy(true);
    try {
      await api.printMachines.save(next);
      machines.reload();
      setDraft(empty());
      setEditing(null);
      toast('Baskı makineleri kaydedildi.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Kaydedilemedi.', 'error');
    } finally { setBusy(false); }
  };
  const list = machines.data ?? [];
  return (
    <Paper sx={{ p: 2.5, maxWidth: 720, my: 2 }}>
      <Typography variant="h6">Baskı makineleri</Typography>
      <Typography color="text.secondary" variant="body2">Makinenizin kenar paylarını kaydedin. Alt ve üst daima uzun kenarlardır.</Typography>
      <Stack spacing={1} sx={{ my: 2 }}>
        {list.map(p => <Stack key={p.name} direction="row" alignItems="center" spacing={1}>
          <Typography sx={{ flex: 1 }}>{p.name} · {p.margins.top}/{p.margins.right}/{p.margins.bottom}/{p.margins.left} mm</Typography>
          <Button disabled={busy} onClick={() => { setEditing(p.name); setDraft(p); }}>Düzenle</Button>
          <Button disabled={busy} color="error" onClick={() => void save(list.filter(x => x.name !== p.name))}>Sil</Button>
        </Stack>)}
        <TextField label="Makine adı" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} />
        <MarginIllustration margins={draft.margins} />
        <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
          {([['top','Üst'],['right','Sağ'],['bottom','Alt'],['left','Sol']] as const).map(([key,label]) =>
            <NumberField key={key} label={label} unit="mm" sx={{ width: 130 }} value={draft.margins[key]} onChange={v => setDraft({ ...draft, margins: { ...draft.margins, [key]: Math.min(100, Math.max(0, v ?? 0)) } })} />)}
        </Stack>
        <Stack direction="row" justifyContent="flex-end" spacing={1}>
          {editing !== null && <Button onClick={() => { setEditing(null); setDraft(empty()); }}>Vazgeç</Button>}
          <Button variant="contained" disabled={busy || !machines.data || !draft.name.trim() || list.some(p => p.name === draft.name.trim() && p.name !== editing)} onClick={() => void save([...list.filter(p => p.name !== editing), { ...draft, name: draft.name.trim() }])}>Kaydet</Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
