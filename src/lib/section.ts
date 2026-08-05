// Memoria de la última sección visitada (Periódicos o Podcasts).
export const SECTION_KEY = "infofiltro.section.v1";

export type Section = "news" | "podcasts";

export function rememberSection(section: Section) {
  try {
    localStorage.setItem(SECTION_KEY, section);
  } catch {}
}

export function lastSection(): Section | null {
  try {
    const raw = localStorage.getItem(SECTION_KEY);
    return raw === "podcasts" || raw === "news" ? raw : null;
  } catch {
    return null;
  }
}
