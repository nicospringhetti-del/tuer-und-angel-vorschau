(() => {
  const feld = document.getElementById('passwort'), meldung = document.getElementById('meldung'), knopf = document.querySelector('#tor button');
  const MERK = 'tuer-passwort';
  const zeigen = () => { document.body.style.visibility = ''; };
  let paket;
  async function oeffnen(wort, still) {
    if (!crypto.subtle) { location.replace('https://' + location.host + location.pathname + location.search + location.hash); return; }
    knopf.disabled = true; meldung.textContent = 'Einen Moment …';
    let klar;
    try {
      paket ||= await fetch('inhalt.bin', { cache: 'no-cache' }).then(a => { if (!a.ok) throw new Error('laden'); return a.arrayBuffer(); });
    } catch { paket = null; knopf.disabled = false; zeigen(); meldung.textContent = 'Die Seite konnte nicht geladen werden. Bitte versuchen Sie es noch einmal.'; return; }
    try {
      const grund = await crypto.subtle.importKey('raw', new TextEncoder().encode(wort), 'PBKDF2', false, ['deriveKey']);
      const schluessel = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(paket, 0, 16), iterations: 600000 }, grund, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(paket, 16, 12) }, schluessel, new Uint8Array(paket, 28));
    } catch {
      sessionStorage.removeItem(MERK); knopf.disabled = false; zeigen();
      meldung.textContent = still ? '' : 'Das Passwort stimmt nicht.'; feld.select(); return;
    }
    sessionStorage.setItem(MERK, wort);
    const n = new DataView(klar).getUint32(0);
    const kopf = JSON.parse(new TextDecoder().decode(new Uint8Array(klar, 4, n)));
    const name = location.pathname.split('/').pop();
    let ab = 4 + n, html = kopf.seiten[name] || kopf.seiten[name + '.html'] || kopf.seiten['index.html'];
    for (const [name, laenge] of kopf.bilder) {
      if (html.includes(name)) html = html.replaceAll(name, URL.createObjectURL(new Blob([new Uint8Array(klar, ab, laenge)], { type: 'image/webp' })));
      ab += laenge;
    }
    document.open(); document.write(html); document.close();
  }
  document.getElementById('tor').addEventListener('submit', e => { e.preventDefault(); oeffnen(feld.value.trim().toLowerCase()); });
  const gemerkt = sessionStorage.getItem(MERK);
  if (gemerkt) { document.body.style.visibility = 'hidden'; oeffnen(gemerkt, true); } else feld.focus();
})();
