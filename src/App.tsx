import { useEffect, useState } from 'react';
import { getToken, getUser } from './storage';
import { useRoute } from './hooks';
import { startAutoSync } from './sync';
import type { User } from './types';
import { Shell } from './components/Shell';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { PatientPage } from './pages/PatientPage';
import { RecordPage } from './pages/RecordPage';
import { VisitPage } from './pages/VisitPage';
import { GlossaryPage } from './pages/GlossaryPage';

export default function App() {
  const [user, setUser] = useState<User | null>(getToken() ? getUser() : null);
  const route = useRoute();

  useEffect(() => {
    const out = () => setUser(null);
    window.addEventListener('medscribe:signed-out', out);
    return () => window.removeEventListener('medscribe:signed-out', out);
  }, []);

  // While signed in, recordings waiting on the phone are sent whenever the internet is there.
  useEffect(() => (user ? startAutoSync() : undefined), [user]);

  if (!user) return <AuthPage onSignedIn={setUser} />;

  const [page, id] = route;
  if (page === 'patient' && id) return <Shell active="patients"><PatientPage key={id} id={id} /></Shell>;
  if (page === 'record' && id) return <Shell active="patients"><RecordPage key={id} patientId={id} /></Shell>;
  if (page === 'visit' && id) return <Shell active="patients"><VisitPage key={id} id={id} /></Shell>;
  if (page === 'glossary') return <Shell active="glossary"><GlossaryPage /></Shell>;
  return <Shell active="patients"><Dashboard /></Shell>;
}
