export interface User { id: string; name: string; email: string }

export interface Patient {
  id: string;
  name: string;
  age: number | null;
  sex: string | null;
  ward: string | null;
  bed: string | null;
  created_at: string;
  visit_count?: number;
  unfinished_count?: number;
  last_visit_at?: string | null;
}

export interface Soap { subjective: string; objective: string; assessment: string; plan: string }
export type SoapKey = keyof Soap;
export const SOAP_KEYS: SoapKey[] = ['subjective', 'objective', 'assessment', 'plan'];

export interface Replacement { heard: string; understood: string; confidence: string }

export interface Visit {
  id: string;
  patient_id: string;
  recording_id: string;
  source: 'groq' | 'sample';
  status: 'transcribed' | 'draft' | 'approved';
  transcript: string;
  normalized: string;
  replaced: Replacement[];
  soap: Soap | null;
  flags: string[];
  created_at: string;
  approved_at: string | null;
}

export interface VisitSummary {
  id: string;
  status: Visit['status'];
  source: 'groq' | 'sample';
  created_at: string;
  approved_at: string | null;
  summary: string | null;
}

export interface GlossaryTerm {
  id: string;
  local_term: string;
  clinical_equivalent: string;
  category: string;
  confidence: string;
}
