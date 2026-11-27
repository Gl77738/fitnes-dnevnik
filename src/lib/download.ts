// Ponudi datoteko za shranjevanje: v Claudu prek zmožnosti `downloads`, sicer navaden prenos.

interface DownloadsCap {
  save(req: { filename: string; data: string | Blob }): Promise<unknown>;
}

export type SaveResult = { ok: true } | { ok: false; message: string };

export async function saveFile(filename: string, text: string, mime = 'application/json'): Promise<SaveResult> {
  const claude = (window as unknown as { claude?: { use(n: 'downloads'): Promise<DownloadsCap | null> } }).claude;
  if (claude?.use) {
    const dl = await claude.use('downloads').catch(() => null);
    if (dl) {
      try {
        await dl.save({ filename, data: new Blob([text], { type: mime }) });
        return { ok: true };
      } catch (e) {
        const code = (e as { code?: string })?.code;
        if (code === 'declined') return { ok: false, message: 'Shranjevanje preklicano.' };
        if (code === 'host_unavailable')
          return { ok: false, message: 'Ta aplikacija Claude ne zna shraniti datotek. Odpri stran v brskalniku ali na računalniku.' };
        return { ok: false, message: 'Datoteke ni bilo mogoče shraniti.' };
      }
    }
    // v Claudu brez zmožnosti: navaden prenos tam ne deluje
    if (window.parent !== window) return { ok: false, message: 'Shranjevanje datotek tukaj ni na voljo.' };
  }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { ok: true };
}
