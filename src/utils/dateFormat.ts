/**
 * Formatea un período ISO "YYYY-MM" a notación latina "MM-YYYY" para mostrar al usuario.
 */
export function formatPeriodoLatino(periodoIso?: string | null): string {
  if (!periodoIso) return '';
  const parts = periodoIso.split('-');
  if (parts.length === 2 && parts[0].length === 4) {
    return `${parts[1]}-${parts[0]}`;
  }
  return periodoIso;
}

/**
 * Formatea una fecha ISO "YYYY-MM-DD..." a notación latina "DD-MM-YYYY".
 */
export function formatFechaLatina(fechaIso?: string | null): string {
  if (!fechaIso) return '';
  const datePart = fechaIso.split('T')[0];
  const parts = datePart.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return fechaIso;
}
