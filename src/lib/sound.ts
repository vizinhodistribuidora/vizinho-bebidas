const MUTE_KEY = "vizinho-sound-muted";
let context: AudioContext | null = null;

export function isSoundMuted(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; }
}

export function setSoundMuted(muted: boolean) {
  try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch { /* Preference is optional. */ }
}

/** Som sintetizado: "tintim" de vidro, duas notas agudas com decay curto. */
function synthClink() {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    context ??= new Ctor();
    if (context.state === "suspended") void context.resume();
    const audio = context;
    const notes = [{ freq: 2400, at: 0 }, { freq: 3150, at: 0.09 }];
    for (const { freq, at } of notes) {
      const start = audio.currentTime + at;
      // Parcial principal + sobretom inarmônico dá o timbre de vidro.
      for (const [ratio, peak] of [[1, 0.14], [2.76, 0.05]] as const) {
        const oscillator = audio.createOscillator();
        const volume = audio.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(freq * ratio, start);
        volume.gain.setValueAtTime(0.0001, start);
        volume.gain.linearRampToValueAtTime(peak, start + 0.005);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);
        oscillator.connect(volume);
        volume.connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.28);
      }
    }
  } catch {
    // Áudio é opcional e pode estar indisponível no navegador.
  }
}

/** Toca /sounds/clink.mp3 (volume 0.35); se o arquivo não existir, sintetiza o tintim. */
export function playBottleClink() {
  if (typeof window === "undefined" || isSoundMuted()) return;
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    synthClink();
  };
  try {
    const audio = new Audio("/sounds/clink.mp3");
    audio.volume = 0.35;
    audio.addEventListener("error", fallback, { once: true });
    audio.play().catch(fallback);
  } catch {
    fallback();
  }
}
