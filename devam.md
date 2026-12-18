# Namaz Takip: devam notları

Bu dosya projeyi yeniden açtığında nerede kalındığını, neyin nasıl çalıştığını ve açık kalan işleri özetler.

## 1. Proje

Türkçe, tek sayfalık PWA (ana ekrana eklenebilen web uygulaması). GitHub Pages üzerinde barındırılması planlanıyor, kullanıcı iPhone'da kullanacak. Veriler yalnızca cihazın tarayıcısında (localStorage) tutulur. Sunucu yok.

## 2. Dosyalar

Yayınlanacak klasör: `/mnt/user-data/outputs/namaz-pwa/`

| Dosya | Görev |
|---|---|
| `index.html` | Uygulamanın tamamı: HTML, JS. Dört sekme. |
| `tema.css` | Görsel tema: renk belirteçleri, yazı tipleri, bileşen stilleri. |
| `sw.js` | Service worker. `VERSION` sabitini her yüklemede artır (şu an `v12`). |
| `manifest.json` | PWA tanımı (ad, simgeler, başlangıç adresi). |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Geçici simgeler (yeşil zemin, beyaz daire). Değiştirilebilir. |
| `quran-uthmani.txt` | **Elle eklenmesi gerekir.** tanzil.net'ten Uthmani metni, düz metin, `sure|ayet|metin` biçiminde. Yoksa Kur'an metni API'den gelir. |

Eski, kullanılmayan dosyalar (silinebilir): `namaz-takvim-pwa/` klasörü, `namaz-halka.html`, `namaz-takvim.html`, `namaz-takvim-2.html`. Bunlar Claude arayüzünde yayınlanmış eski denemelerdir.

## 3. Sekmeler (index.html)

- **Ana sayfa** (`view-anasayfa`): Üstte yarım daire zaman çizelgesi. Sol uç 00:00, sağ uç 24:00, üst orta 12:00. Her vaktin ikonu yayın üzerinde. Şu anki zaman küçük accent renkli nokta. Altta vakit adları ve saatleri, geçerli vakit vurgulu. Daha altta tarih satırı, ilerleme çubuğu ve namaz işaretleme satırları (Sabah, Öğle, İkindi, Akşam, Yatsı, Vitir).
- **Takip** (`view-takip`): Takvim (ay ızgarası, gün tıklanınca ortada büyüyen halka ve vakit durumu değiştirme). Altında Özet (7 ve 30 gün oranı, seri, son 30 gün ızgarası), Kaza namazları (elle artır/azalt), Sıfırla.
- **Kur'an** (`view-quran`): Sure listesi, arama, "kaldığın yer" düğmesi. Sayfa sayfa okuma (Medine mushafı, 604 sayfa), yazı boyutu, harekesiz harfler soluk.
- **Ayarlar** (`view-ayarlar`): Cihaz konumu düğmesi. Ülke ve şehir açılır menüleri (Türkiye 81 il, birkaç yabancı ülke ve şehir).

Sekme düğmeleri: `nav.tabs`, `data-tab` niteliği. Sekme geçişi `showTab(name)` fonksiyonunda. Ana sayfa açılınca başlık ve açıklama gizlenir.

## 4. Veri modeli ve localStorage anahtarları

- `namazTakip`: `{ days: { "YYYY-MM-DD": { <vakitId>: değer } }, kaza: { <vakitId>: sayı } }`
  - Değer: `true` veya `"done"` = kılındı, `"missed"` = kaza, `"qada"` = kaza kılındı (kırmızı çerçeveli yeşil), yoksa işaretsiz.
  - `true` eski kayıt biçimidir, `"done"` takvim tarafından yazılır. İkisi de kılındı sayılır (`isDoneVal`).
  - Vakit kimlikleri: `sabah`, `ogle`, `ikindi`, `aksam`, `yatsi`, `vitir`.
- `konum`: `{ mode: "manual", country, city }` veya `{ mode: "geo", lat, lng }`. Ülke ve şehir görünen adlardır (Türkçe), API adları `ULKELER` ve `asciiTR` ile çevrilir.
- `city`: eski sürümden kalma şehir anahtarı. `getLoc()` okur ve taşır.
- `timesCache`: günün vakit saatleri, `{ key, date, timings }`.
- `lastPage`: son okunan Kur'an sayfası.
- `fontScale`: Kur'an yazı boyutu oranı.
- `hintDismissed`: iOS ana ekran ipucunun kapatıldığı bilgisi.
- `konum`, `namazTakip`, `timesCache` gibi anahtarlar sürüm değişince korunur. Service worker değişikliği bu verilere dokunmaz.

Sıfırla düğmesi yalnızca `namazTakip` içindeki günleri ve kaza sayaçlarını siler.

## 5. Harici servisler

- **Aladhan** (`api.aladhan.com`): Vakit saatleri, `method=13` (Diyanet). Şehir için `timingsByCity`, cihaz konumu için `timings/{GG-AA-YYYY}?latitude&longitude`. Diyanet'in resmi çizelgesiyle birebir karşılaştırılmadı.
- **alquran.cloud** (`api.alquran.cloud`): Sure listesi (`/v1/surah`), bir surenin başladığı sayfa (`/v1/surah/{n}`), sayfa metni (`/v1/page/{p}/quran-uthmani`). Sayfa düzeni buradan gelir.
- **tanzil.net**: Kur'an metni, `quran-uthmani.txt` dosyasından, sure ve ayet numarasıyla eşleşir. Lisans: CC BY 3.0. Sayfa altında kaynak yazılı.
- **Google Fonts**: Newsreader (Latin ve Türkçe), Amiri ve Amiri Quran (Arapça). `index.html` içinde yüklenir.

Hiçbir kişisel veri bu servislere gönderilmez. Konum yalnızca vakit hesabı için kullanılır, cihazda saklanır.

## 6. Tema

`tema.css` başındaki `:root` belirteçleri: `--bg`, `--surface`, `--ink`, `--ink-soft`, `--line`, `--accent`, `--done`, `--missed`, `--none`. Eski değişken adları (`--card`, `--text`, `--muted`, `--border`, `--gold` gibi) bu belirteçlere eşlenir. Karanlık tema `prefers-color-scheme` ile otomatik.

Kavram: sakin kâğıt zemin, lacivert mürekkep, çini mavisi etkileşim, çam yeşili (kılındı), nar kırmızısı (kaza), taş gri (işaretsiz). Yazı tipi Newsreader. Kartsız, kenarlıksız bölümler, emoji ve büyük harfli etiket yok, "·" yerine virgül.

## 7. Service worker ve güncelleme

- Aynı kaynaktan gelen dosyalar ağdan (`cache: 'no-store'`) alınır. Çevrimdışıysa önbellekten.
- API istekleri önce önbellekten gösterilir, arka planda güncellenir.
- `VERSION` her yüklemede artırılmalı, eski önbellek silinir.
- Kullanıcı tarafında: yüklemeden sonra uygulamayı kapatıp aç. Olmazsa ana ekrandan sil, Safari'de yeniden açıp ekle.

## 8. Yükleme ve kurulum (kullanıcı)

1. GitHub'da repo aç (örn. `namaz-takip`), Pages'i `main` dalı, kök klasör olarak etkinleştir.
2. `index.html`, `tema.css`, `sw.js`, `manifest.json` ve PNG simgeleri kök dizine yükle.
3. `quran-uthmani.txt` dosyasını tanzil.net'ten indirip aynı kök dizine ekle.
4. iPhone'da Safari'de adresi aç, Paylaş > Ana Ekrana Ekle.
5. Güncellemelerde: dosyaları yüklemek, bekleyip uygulamayı kapatıp açmak.

## 9. Kararlar (geçmişten)

- Kâbe çizimi denendi, kullanıcının yüklediği mockup'a göre cami silueti kullanıldı. Kâbe'ye dönmek mümkün.
- Ana sayfa tasarımı sırasıyla: sahne (gece/gündüz evreleri), kart, saat kadranı, yarım daire. Son hali yarım daire.
- Yatsı'nın yayının son üçte biri Vitir. (Önce iki halka denendi, kullanıcı değiştirdi.)
- Kaza kılındı: dolgu yeşil, çerçeve kırmızı.
- Akşam, ana sayfa yayında ve işaretleme satırlarında var. Bir kart listesinde (İmsak, Güneş, Öğle, İkindi, Yatsı) Akşam bilerek yoktu, daha sonra kadranda eklendi.
- Ana sayfada gece/gündüz evresi yok, yalnızca geçerli vakit gösterilir.
- Sabah evresi: imsak ile güneş arası. Öğle: güneşten ikindiye (ikindi = ikindiden akşama).
- Takip sekmesi: takvim içeriği, işaretleme yerine geçti. Takvim ayrı sekme olarak kaldırıldı.
- Ayarlarda ilçe alanı kaldırıldı (il listesi açılır menüde). İlçe listesi yok.
- Sayfa başlığı yalnızca Ana sayfada gizli.

## 10. Açık işler ve sorular

- **İlçe seçimi.** Kullanıcı ilçe istedi, ama açılır menü için liste yok. Kaynak verilirse eklenebilir.
- **Bildirimler.** Kullanıcı "şimdilik PWA, bildirim sonra" dedi. Kapalıyken bildirim için: Cloudflare Worker (cron ile vakit kontrolü) + Web Push. iOS 16.4+ ve ana ekrana eklenmiş uygulama gerekir. Bildirimdeki "kıldım/kılmadım" düğmeleri iOS web bildirimlerinde desteklenmez. Bu iş ertelendi.
- **Kaza sayacı ile takvim bağlantısı yok.** "Kaza kılındı" işareti takip ekranındaki kaza sayacını azaltmaz. Bağlamak istenirse sorulmalı.
- **Vakit doğruluğu.** Aladhan + Diyanet yöntemi (13). Diyanet resmi çizelgesiyle karşılaştırılmadı.
- **Veri senkronu yok.** Kayıtlar cihaz başına. Dışa aktar / içe aktar eklenebilir (kullanıcı istemedi, sonra düşünülebilir).
- **PIN ya da kilit yok.** Tarayıcı içi kilit gerçek güvenlik sağlamaz. Sorulmadı.
- **Tarayıcıda denenmedi.** Tüm değişiklikler kod incelemesi ve `node --check` ile doğrulandı. Görsel kontroller ve iOS davranışı (konum izni, ana ekran, yazı tipleri) henüz test edilmedi.
- **Görsel kontrol noktaları:** yarım daire üzerinde ikon çakışması (Akşam–Yatsı ya da İkindi–Akşam yakınken), takvim hücrelerinde halka kalınlığı (küçük halkada kaza kılındı çerçevesi ince kalabilir), 6 sütunlu vakit listesinin dar ekranda sığması.

## 11. Konuşma biçimi (kullanıcı tercihi)

- Yanıtlar Türkçe.
- Dosyalar hem `/mnt/user-data/outputs/namaz-pwa/` altında hem `present_files` ile sunulur.
- Kullanıcı kodu istediğinde metin içinde ver dediğinde dosya olarak da sunulmalı (önceki bir istekte bu gözden kaçmıştı).
- Görsel değişiklikler mümkünse ekran görüntüsüyle tarif edilir. Kod incelemesinden önce "denemedim" notu düşülür.
