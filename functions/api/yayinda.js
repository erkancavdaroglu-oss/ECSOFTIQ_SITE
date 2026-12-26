// Yeni bir uygulamanın Google Play'de açılıp açılmadığını söyler: /api/yayinda?id=com.ecsoft.videoduzenleme
// Ana sayfadaki "yakında" kartı buna sorar; Google onay verince indirme düğmesi kendiliğinden açılır.
// Uygulama yayına girip kart kalıcı olarak düzeltildikten sonra İZİNLİ listesinden çıkarılabilir.
const IZINLI = ["com.ecsoft.videoduzenleme", "com.ecsoft.kolajiq"]; // kolajiq yayında: denetimin çalıştığını sınamak için

export async function onRequestGet({ request, waitUntil }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  const yanit = (yayinda, saniye) => new Response(JSON.stringify({ id, yayinda }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${saniye}` },
  });
  if (!IZINLI.includes(id)) return new Response(JSON.stringify({ error: "Bilinmeyen uygulama" }), { status: 400, headers: { "content-type": "application/json; charset=utf-8" } });
  const anahtar = new Request("https://ecsoftiq.com/api/yayinda?id=" + id);
  const hazir = await caches.default.match(anahtar);
  if (hazir) return hazir;
  let acik = false;
  try {
    const r = await fetch(`https://play.google.com/store/apps/details?id=${id}&hl=tr&gl=TR`, { headers: { "accept-language": "tr-TR,tr", "user-agent": "Mozilla/5.0 (compatible; ecsoftiq.com)" } });
    // Yayında olmayan uygulamada Play 404 döner; yalnız 200 ve sayfada paket adı varsa "yayında" denir.
    acik = r.status === 200 && (await r.text()).includes(id);
  } catch (e) { acik = false; }
  const cevap = yanit(acik, acik ? 3600 : 300);
  waitUntil(caches.default.put(anahtar, cevap.clone()));
  return cevap;
}
