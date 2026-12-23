import { useState, type FormEvent } from 'react'
import { check } from '../github'
import { alertsOn } from '../model'
import { getState, importDoc, notify, setAlerts, setConfig, sync, useStore } from '../store'
import { ConfirmButton, Switch, TabHead } from '../ui/bits'

const host = location.hostname.match(/^(.+)\.github\.io$/)?.[1] ?? ''

export function SettingsPage() {
  const { config, sync: status, syncError, list, doc } = useStore()
  const [form, setForm] = useState({ owner: config?.owner ?? host, repo: config?.repo ?? 'filamenti-data', token: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const connect = async (e: FormEvent) => {
    e.preventDefault()
    const c = { owner: form.owner.trim(), repo: form.repo.trim(), token: form.token.trim() }
    setBusy(true); setError('')
    try {
      const info = await check(c)
      if (!info.private) throw new Error('Questo repository è pubblico: chiunque vedrebbe i dati. Rendilo privato e riprova.')
      setConfig(c)
      setForm({ ...form, token: '' })
    } catch (err) {
      setError(err instanceof TypeError ? 'Senza rete: controlla la connessione e riprova.' : (err as Error).message)
    } finally { setBusy(false) }
  }

  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(getState().doc, null, 1)], { type: 'application/json' }))
    a.download = `filamenti-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  const upload = async (file?: File) => {
    if (!file) return
    try { importDoc(await file.text()) } catch { notify('Questo file non è un backup di Filamenti.') }
  }

  return (
    <div className="narrow settings">
      <TabHead title="Impostazioni" />
      <section className="panel">
        <h2>Avvisi</h2>
        <Switch on={alertsOn(doc)} onChange={setAlerts} hint="Se li spegni, nessun colore viene segnalato. Le soglie restano salvate.">Avvisi di scorta</Switch>
      </section>
      <section className="panel">
        <h2>Sincronizzazione</h2>
        {config ? <>
          <p>Collegato a <b>{config.owner}/{config.repo}</b>.</p>
          <p className={status === 'error' ? 'error' : 'muted'} role="status">{status === 'syncing' ? 'Sincronizzo…' : syncError || 'Tutto sincronizzato.'}</p>
          <div className="actions">
            <button className="btn" disabled={status === 'syncing'} onClick={() => void sync()}>Sincronizza ora</button>
            <ConfirmButton confirm="Tocca ancora per scollegare" onConfirm={() => setConfig(null)}>Scollega e togli il token</ConfirmButton>
          </div>
        </> : (
          <form onSubmit={connect}>
            <p className="muted">Collega il repository privato con i dati per ritrovarli su ogni dispositivo. Il token resta solo in questo browser.</p>
            <label className="field">Utente GitHub<input required value={form.owner} autoCapitalize="none" autoCorrect="off" onChange={(e) => setForm({ ...form, owner: e.target.value })} /></label>
            <label className="field">Repository dei dati<input required value={form.repo} autoCapitalize="none" autoCorrect="off" onChange={(e) => setForm({ ...form, repo: e.target.value })} /></label>
            <label className="field">Token<input required type="password" value={form.token} autoComplete="off" placeholder="github_pat_…" onChange={(e) => setForm({ ...form, token: e.target.value })} /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary wide" disabled={busy}>{busy ? 'Controllo…' : 'Collega'}</button>
          </form>
        )}
      </section>
      <section className="panel">
        <h2>Backup</h2>
        <p className="muted">Un file con tutto l’inventario. Importandolo, i dati si uniscono a quelli presenti.</p>
        <div className="actions">
          <button className="btn" disabled={!list.length} onClick={download}>Scarica backup</button>
          <label className="btn">Importa backup<input type="file" accept="application/json,.json" className="sr" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }} /></label>
        </div>
      </section>
    </div>
  )
}
