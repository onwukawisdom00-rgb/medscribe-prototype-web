import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { useLoad } from '../hooks';
import type { GlossaryTerm } from '../types';
import { ErrorBox, Info, Loading } from '../components/Notice';

type Draft = Omit<GlossaryTerm, 'id'>;
const EMPTY: Draft = { local_term: '', clinical_equivalent: '', category: 'symptom', confidence: 'high' };

export function GlossaryPage() {
  const { data, setData, error, loading, retry } = useLoad(() => api.glossary().then((r) => r.terms), []);
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const terms = (data || []).filter((t) => !filter || `${t.local_term} ${t.clinical_equivalent}`.toLowerCase().includes(filter.toLowerCase()));

  function open(t: GlossaryTerm | null) {
    setFormError('');
    setEditing(t ? t.id : 'new');
    setDraft(t ? { local_term: t.local_term, clinical_equivalent: t.clinical_equivalent, category: t.category, confidence: t.confidence } : EMPTY);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      if (editing === 'new') {
        const { term } = await api.addTerm(draft);
        setData([...(data || []), term]);
      } else if (editing) {
        const { term } = await api.saveTerm(editing, draft);
        setData((data || []).map((t) => (t.id === term.id ? term : t)));
      }
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(t: GlossaryTerm) {
    if (!window.confirm(`Remove "${t.local_term}" from the glossary?`)) return;
    try {
      await api.deleteTerm(t.id);
      setData((data || []).filter((x) => x.id !== t.id));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  return (
    <>
      <h1>Pidgin glossary</h1>
      <Info>Words here are turned into clinical English before the note is written. Your changes apply to the next recording.</Info>
      <div className="row">
        <div className="field grow">
          <label htmlFor="gfilter" className="sr">Search the glossary</label>
          <input id="gfilter" type="search" placeholder="Search words" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <button className="btn small" type="button" onClick={() => open(null)}>Add a word</button>
      </div>

      {editing && (
        <form className="card" onSubmit={save} noValidate>
          <h2>{editing === 'new' ? 'Add a word or phrase' : 'Edit'}</h2>
          <div className="field"><label htmlFor="gterm">Pidgin or ward slang</label><input id="gterm" value={draft.local_term} onChange={(e) => setDraft({ ...draft, local_term: e.target.value })} placeholder="belle dey pain" /></div>
          <div className="field"><label htmlFor="gmean">Clinical meaning</label><input id="gmean" value={draft.clinical_equivalent} onChange={(e) => setDraft({ ...draft, clinical_equivalent: e.target.value })} placeholder="abdominal pain" /></div>
          <div className="two">
            <div className="field"><label htmlFor="gcat">Type</label>
              <select id="gcat" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                <option value="symptom">Symptom</option><option value="condition">Condition</option><option value="shorthand">Shorthand</option><option value="general">General</option>
              </select>
            </div>
            <div className="field"><label htmlFor="gconf">Meaning is</label>
              <select id="gconf" value={draft.confidence} onChange={(e) => setDraft({ ...draft, confidence: e.target.value })}>
                <option value="high">Clear</option><option value="low">Could mean different things: flag it</option>
              </select>
            </div>
          </div>
          {formError && <ErrorBox message={formError} />}
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
          <button className="btn ghost" type="button" onClick={() => setEditing(null)}>Cancel</button>
        </form>
      )}

      {!editing && formError && <ErrorBox message={formError} />}
      {loading && !data && <Loading />}
      {error && <ErrorBox message={error} onRetry={retry} />}
      <p className="muted">{terms.length} word{terms.length === 1 ? '' : 's'}</p>
      <ul className="list cards">
        {terms.map((t) => (
          <li key={t.id}>
            <div className="item">
              <div className="grow">
                <div className="ledger">
                  <span className="term">{t.local_term}</span><span className="dots" aria-hidden="true" /><span className="sr"> means </span><span className="meaning">{t.clinical_equivalent}</span>
                </div>
                <div className="muted small mono">{t.category}{t.confidence === 'low' ? ' · flagged' : ''}</div>
              </div>
              <div className="actions">
                <button className="btn small ghost" type="button" onClick={() => open(t)} aria-label={`Edit ${t.local_term}`}>Edit</button>
                <button className="btn small ghost" type="button" onClick={() => { void remove(t); }} aria-label={`Remove ${t.local_term}`}>Remove</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
