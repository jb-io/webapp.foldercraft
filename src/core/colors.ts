/**
 * Farbrechnung — pur, damit Bildschirm und Druck dieselbe Antwort bekommen.
 */

/**
 * Lesbare Schriftfarbe auf farbigem Grund: heller Grund bekommt dunkle
 * Schrift, dunkler helle. Ohne das verschwindet weißes „A1" auf einem gelben
 * Rücken (Architecture.md, A12).
 */
export function readableOn(background: string): string {
  const hex = /^#([0-9a-fA-F]{6})$/.exec(String(background ?? ''))?.[1];
  if (!hex) return '#ffffff';
  const channel = (value: number): number => (
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  );
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  /*
   * Die Schwelle liegt bei 0.4, nicht beim rechnerischen Gleichstand (0.179):
   * Beschriftet wird ausschließlich sehr große, fette Schrift (Kennung auf
   * dem Rücken, 40 pt), für die 3:1 genügt. Damit bleibt Weiß auf kräftigem
   * Rot oder Blau — wie auf gekauften Etiketten — und Dunkel kommt erst bei
   * wirklich hellen Tönen wie Gelb oder Neongrün.
   */
  return luminance > 0.4 ? '#1a1a1a' : '#ffffff';
}
