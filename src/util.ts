/** crypto.randomUUID() only exists on https pages; a phone on Wi-Fi uses plain http, so build our own id. */
export function newId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function when(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export const flagText = (flag: string) => flag.replace(/_/g, ' ');

export function patientLine(p: { age: number | null; sex: string | null; ward: string | null; bed: string | null }): string {
  return [p.age !== null ? `${p.age} yrs` : '', p.sex || '', p.ward ? `${p.ward}${p.bed ? `, bed ${p.bed}` : ''}` : ''].filter(Boolean).join(' · ');
}
