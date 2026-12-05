# SON IŞIK — Storyboard ve Üretim Planı

**Format:** 30,0 sn · 9:16 dikey · iç çözünürlük 270×480 piksel, ×4 tam sayı büyütme → **1080×1920** · 24 fps
**Estetik:** 16-bit retro pixel-art; ışık motor tarafından hesaplanır (boyanmış gölge yok), her kare sabit bir paletle sınırlanır.
**Motor:** pixelcore (`main.js`). Bütün film tek bir sürekli set ve zaman çizelgesidir; her sahne ayrı ayrı üretilebilir.
**Diyalog:** Yok. Yalnızca açılış başlığı ve final mesajı.

---

## Sabitler (bütün sahnelerde aynı)

### Karakter: küçük robot
Bütün sahnelerde aynı `drawRobot()` fonksiyonu kullanılıyor. Tasarım tek bir yerde tanımlı, bu yüzden sahneler arasında değişmiyor:

| Parça | Tasarım | Renk |
|---|---|---|
| Gövde | 18×14 px yuvarlatılmış kutu, göğüste koyu panel ve 2×2 gösterge ışığı | pas turuncusu (`RUST`) |
| Kafa | 17×11 px geniş kutu, baktığı tarafta **tek yuvarlak göz** (koyu halka + parlayan mercek) | açık pas |
| Anten | 1 px çubuk, ucunda 3×2 ışık | metal, uç turuncu (dokunuştan sonra mavi) |
| Bacaklar | iki kısa metal bacak, yürürken iki pozlu ve basamaklı adım, gövde 1 px sallanıyor | koyu metal (`METAL`) |
| Kol | bir çalışan kol: yanda sarkıyor, uzanırken çiçeğe doğru açılıyor | metal |
| Göz ışığı | gerçek bir nokta ışık: önce kehribar, dokunuştan sonra mavi | `EYE_LIN` → `BLUE_LIN` |

Yükseklik yaklaşık 40 px (kadrajın %8'i). Karanlık şehirde tek sıcak renk robottur, tek mavi ışık da çiçek.

### Renk paleti
- **Şehir:** soğuk, doygunluğu düşük beton maviler (`CITY`, 16 ton)
- **Robot:** pas turuncusu (`RUST`) ve koyu metal (`METAL`)
- **Çiçek ve enerji:** camgöbeği-mavi (`BLUE`); dokunuşa kadar sahnedeki tek mavi ışık
- **Pencereler ve güneş:** sıcak altın (`WARM`)
- **Gökyüzü:** gece (`NIGHT`) → şafak (`DAWN`: mor, gül, turuncu, altın)
- Işığın ürettiği ara tonlar: ışık rengi × malzeme karışımları (`mixRamps`), lamba havuzları halka halka görünmesin diye.

### Çevre: tek set, 6 düzlem
| Düzlem | İçerik | Paralaks |
|---|---|---|
| sky | boyanmış gökyüzü (gece → şafak tonlama saati), yıldızlar, güneş | 0,05 |
| skyline | uzak kuleler, antenler, 1×2 px pencereler | 0,25 |
| far | orta kuleler, yan yüzleri dönük düzlem | 0,44 |
| mid | yakın bloklar, kırık panel cepheler | 0,69 |
| surface (oyun düzlemi) | cadde (eğik düzlem, çatlak beton), cepheler, moloz yığınları, paslı araba, 3 sokak lambası, çiçek, robot | 1 |
| fore | alt köşelerde kırık beton silüeti (çerçeve mürekkebi) | 1,1 |

Set boyutu 900×760 dünya pikseli. Cadde üstü y=700, çiçek x=600.

### Işık
- **Gece:** sol üstten soğuk ay ışığı (azimut 118°, yükseklik 52°), çok düşük dolgu ışığı, mavi-mor sis
- **Şafak:** şehrin arkasından alçak, sıcak güneş (azimut 70°, yükseklik 20°), sıcak kenar ışığı
- Geçiş: `blendEnv(NIGHT_ENV, DAWN_ENV)`, 21–29 sn arasında; gökyüzü tonlama saati 20,5–28,5 sn arasında aşağıdan yukarı doğru değişiyor
- Tüm pencereler, lambalar ve çatlaklar gerçek yayıcılar (emissive + bloom); çiçek ve lambalar nokta ışık

---

## Sahneler

Her sahne tek başına üretilebilir:
```sh
node $S/scripts/record.mjs index.html --out clips/shotN.mp4 --from <başlangıç> --seconds <süre> --fps 24 --hud --upscale 4
```
Tarayıcıda önizleme: `index.html?shot=N`

### SAHNE 1 · Ölü şehir · 0,0–5,0 sn (5 sn)
- **Kamera:** yıldızlı gökyüzünden caddeye doğru yavaş, yumuşak eğimli bir **dikey iniş** (tilt-down, y 0 → 280, smoothstep). Paralaks katmanları farklı hızlarda kayarak derinlik veriyor.
- **Karakter:** robot caddede hareketsiz ve kapalı duruyor (göz sönük). 3,6 sn'de göz iki kez kırpışarak kehribar renkte yanıyor: robot uyanıyor.
- **Arka plan:** karanlık kule silüetleri, bütün pencereler sönük ve kırık, moloz, paslı araba, ölü sokak lambaları. Yıldızlar parlayıp sönüyor, havada kül süzülüyor.
- **Işık:** soğuk ay ışığı, mavi sis. Sıcak tek nokta robotun gözü.
- **Ses:** rüzgâr yatağı, düşük A minör drone pad + bas. 3,6 ve 3,9 sn'de servo "blip"leri, 4,3 sn'de açılış sesi.
- **Metin:** 0,9–4,4 sn arası başlık **"SON IŞIK"** (kalın, ×3), içeri ve dışarı soluyor.
- **Geçiş:** 0–0,8 sn karadan açılış. Kamera inişi bitince kesme olmadan Sahne 2'ye akıyor.

### SAHNE 2 · Yalnız yürüyüş · 5,0–11,0 sn (6 sn)
- **Kamera:** robotu yandan izleyen yatay **takip kaydırması** (truck), robot kadrajın soluna yakın.
- **Karakter:** robot sağa doğru yürüyor (x 100 → 430, adım 0,42 sn, iki pozlu basamaklı adım, gövde ve kol sallanıyor).
- **Arka plan:** cepheler, paslı araba ve moloz önünden geçiyor. Uzak düzlemler daha yavaş kayıyor (paralaks).
- **Işık:** robotun göz ışığı yakın cepheyi hafifçe aydınlatıyor. Kadrajın sağından mavi bir parıltı sezilmeye başlıyor.
- **Ses:** metalik ayak sesleri (her adımda, ±%12 değişken), rüzgâr, F tonunda pad.
- **Geçiş:** aynı kamera hareketi kesintisiz devam ediyor.

### SAHNE 3 · Mavi ışık · 11,0–16,0 sn (5 sn)
- **Kamera:** robot durunca kamera da duruyor, sonra temkinli yürüyüşü takip ediyor. 14,6 sn'den itibaren hafif bir ilerleme (drift-in). 15,2 sn'de **×2 yakın plana kesme** (tam sayı punch-in, piksel bozulmuyor): robot ve çiçek kadrajın alt üçte birinde.
- **Karakter:** 11,25–11,75 sn arası robot durup arkasına bakıyor (göz kafanın öbür tarafına geçiyor), sonra çiçeği fark ediyor. Yavaş ve temkinli adımlarla yaklaşıyor (x 430 → 572), başını çiçeğe doğru eğiyor.
- **Arka plan:** kaldırımdaki çatlaktan çıkan ince yeşil sap, iki yaprak, beş mavi taç yaprak ve beyaz bir öz. Çiçek saniyede 6 basamakla hafifçe sallanıyor.
- **Işık:** çiçeğin mavi nokta ışığı nefes alır gibi atıyor ve yaklaştıkça güçleniyor. Robotun gövdesini aşağıdan, cepheyi ve kaldırımı mavi boyuyor.
- **Ses:** cam gibi çan notaları (E6, B5, G6, E6), C pad. Robot fark edince merakla bir "blip".
- **Geçiş:** yakın plan Sahne 4'e taşıyor.

### SAHNE 4 · Dokunuş · 16,0–20,0 sn (4 sn)
- **Kamera:** 16–18 sn arası yakın planda sabit. **18,0 sn'deki flaşla geniş plana kesme**: flaş kesmeyi gizliyor. Ardından 0,9 sn sönümlenen sarsıntı.
- **Karakter:** robot çömeliyor (16,0–16,9), kolunu çiçeğe uzatıyor (16,9–18,0), **18,0 sn'de dokunuyor**. Gözü ve anteni kehribardan maviye dönüyor. 19,4–20,4 sn arası doğrulup başını kaldırıyor.
- **Arka plan:** dokunuş anında beyaz-mavi flaş, cadde boyunca yayılan elips şok dalgası, çiçekten yukarı açılan ikinci halka. Kaldırım çatlaklarında mavi enerji iki yöne koşuyor.
- **Işık:** büyük, kısa bir parıltı ışığı (1,2 sn sönüm). Çatlaklar yayıcı oluyor. İlk pencereler ve lambalar kırpışarak yanmaya başlıyor.
- **Ses:** sessizlikten önce düşük bir "whoosh", servo sesleri. 18,0 sn'de patlama (yüksek perdeli), tutuşma, üç notalı çan akoru (E5, B5, E6) ve yükselen bir "whoosh".
- **Geçiş:** flaş kesmesi, ardından enerji dalgası Sahne 5'in hareketini başlatıyor.

### SAHNE 5 · Uyanış · 20,0–25,0 sn (5 sn)
- **Kamera:** caddeden kulelere doğru yavaş bir **yukarı eğim** (tilt-up, y 280 → 30, hafif sola kayma).
- **Karakter:** robot başını kaldırmış, şehrin uyanışını izliyor.
- **Arka plan:** enerji cephesi çiçekten dışarı doğru ilerliyor. Pencereler önce yakın sonra uzak binalarda, her binada aşağıdan yukarıya bant bant yanıyor; her biri yanarken kısa bir kırpışma yapıyor. 3 sokak lambası sırayla yanıyor. Gökyüzü aşağıdan şafak rengine dönmeye başlıyor, yıldızlar soluyor.
- **Işık:** binlerce sıcak pencere ışığı, lamba havuzları. Ortam ışığı geceden şafağa geçiyor.
- **Ses:** lamba tutuşmaları, yanan ışıklarla bir arpej (pickup), C majör pad, yaylı E4, bas C2.
- **Geçiş:** kamera kulelerin tepesinde dönüp kesintisiz Sahne 6'ya iniyor.

### SAHNE 6 · Gün doğumu · 25,0–30,0 sn (5 sn)
- **Kamera:** kulelerden robota doğru yavaş **iniş** (y 30 → 280), robot sol alt üçte birde, güneş sağda kulelerin arasında.
- **Karakter:** robot ayakta, mavi gözüyle güneşe bakıyor. Çiçek yanında hâlâ ışıldıyor.
- **Arka plan:** şafak gökyüzü (mor, gül, turuncu, altın bantlar), güneş diski kulelerin arkasından yükseliyor, pencereler hâlâ yanık, havadaki kül sıcak renkte parlıyor.
- **Işık:** alçak, sıcak güneş anahtar ışığı, binalarda sıcak kenar ışığı, sıcak ortam ışığı.
- **Ses:** F majör akor (F3, A3, C5, bas F2), yükselen çan notaları (C6, G6, E6).
- **Metin:** 26,4 sn'den itibaren beliriyor, dört satır:
  **"BAZEN BİR / DÜNYAYI DEĞİŞTİRMEK / İÇİN TEK BİR / KIVILCIM YETER."**
- **Geçiş:** 29,5–30,0 sn karaya kararma. Film tam 30,0 sn'de bitiyor.

---

## Süre kontrolü
| Sahne | Başlangıç | Bitiş | Süre |
|---|---|---|---|
| 1 Ölü şehir | 0,0 | 5,0 | 5,0 |
| 2 Yalnız yürüyüş | 5,0 | 11,0 | 6,0 |
| 3 Mavi ışık | 11,0 | 16,0 | 5,0 |
| 4 Dokunuş | 16,0 | 20,0 | 4,0 |
| 5 Uyanış | 20,0 | 25,0 | 5,0 |
| 6 Gün doğumu | 25,0 | 30,0 | 5,0 |
| **Toplam** | | | **30,0 sn** |

## Geçiş özeti
Tüm film tek bir sürekli kamera hareketi (one-take). Gerçek kesme yalnızca iki tane var ve ikisi de motive edilmiş:
1. 15,2 sn: çiçeği keşfetme anında ×2 yakın plana kesme
2. 18,0 sn: dokunuş flaşının içinde geniş plana geri kesme

Diğer bütün geçişler kamera hareketiyle (iniş, takip, eğim) akıyor.

## Üretim
- `main.js` içindeki `SHOTS` tablosu bütün zaman çizelgesini tutuyor. Robot, çiçek, kamera, ışık ve ses saf `t` fonksiyonları olduğu için her sahne ayrı kaydedilip birleştirilebiliyor.
- Ses: `createScore` (motorun sentezleyicisi). 30 sn'lik ses tek parça render ediliyor ve videoya ekleniyor.
- Birleştirme: `ffmpeg concat` (6 sahne) + `score.wav` → `out/son-isik.mp4`
