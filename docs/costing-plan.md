# Giyotin — Maliyet, teklif ve kârlılık taslağı

Durum: **Tartışma taslağı. Henüz uygulama kararı verilmedi.** Fiyatlar temsili; matbaanın gerçek çalışma biçimi öğrenilmeden kodlanmamalı.

## Amaç

- Siparişin tahmini ve gerçekleşen maliyetini, tabaka ve ürün başına maliyetini, satış fiyatını, kârını ve zararını hesaplamak.
- Kesim planlarını yalnızca kağıt tüketimine değil toplam üretim maliyetine göre karşılaştırmak.
- Mevcut hızlı sipariş girişini bozmamak; maliyet alanlarını isteğe bağlı tutmak.
- GitHub Pages üzerinde sunucusuz çalışmayı ve yerel SQLite/IndexedDB saklamayı korumak.

## Kavramlar

- Kesim kalıbı: Giyotin motorunun ürettiği tekrarlanabilir yerleşim.
- Baskı forması: Baskı makinesinde basılan ayrı düzen.
- Fiziksel baskı kalıbı: Renk, yüz ve baskı tekniğine bağlı fiziksel plaka.
- Bu üç kavram eşit değildir. Kesim kalıbı sayısından fiziksel kalıp sayısı otomatik çıkarılmamalı; eşleme kullanıcı tarafından doğrulanmalı.
- Tabaka: Satın alınan ana kağıt ile baskıya giren tabaka farklı ebatlarda olabilir; ana tabakadan çıkan baskı tabakası sayısı, ön kesim ve kayıp ayrı izlenmeli.

## Maliyet kalemleri

| Kalem | Olası hesaplama |
|---|---|
| Kağıt | Tüketilen ana tabaka × alış fiyatı |
| Baskı kalıbı | Fiziksel plaka sayısı × plaka fiyatı veya forma başına sabit bedel |
| Baskı | Tabaka, baskı geçişi, renk, bin baskı veya iş başına fiyat |
| Hazırlık | Forma, renk değişimi veya iş başına sabit bedel |
| Fire | Hazırlık tabakası + üretim firesi; kağıt ve baskı giderleri ayrı |
| Giyotin | İş, kalıp, istif, hamle veya dakika başına |
| İşçilik | Süre × saatlik maliyet |
| Makine | Saatlik amortisman, bakım, enerji veya birleşik makine tarifesi |
| Ek işlemler | Selefon, lak, katlama, kırım, cilt, paketleme, dış hizmet |
| Lojistik | Nakliye, teslimat |
| Genel gider | İsteğe bağlı sabit bedel veya açıkça tanımlanmış yüzde |
| İndirim | Satış veya tedarik indirimi, ayrı satır |
| Vergi | KDV hariç/dahil tutarlar ayrı; indirilebilir KDV maliyete otomatik eklenmemeli |

Tarifeler sabit ücret, adet, tabaka, m², kg, dakika, saat, bin adet, forma, plaka veya yüzde bazlı olabilir. Asgari ücret, kademeli fiyat ve yuvarlama kuralları gerçek işleyişe göre eklenebilir. Aynı gideri iki kez saymamak için birleşik tarife ile ayrı maliyet kalemleri arasında seçim olmalı.

## Kağıt maliyeti

- Mevcut envanter birim maliyetini kullan; siparişe özel fiyat değiştirme imkanı ver.
- Paket, top, kg veya m² alış fiyatından tabaka fiyatı türetme seçeneği.
- Tabaka ağırlığı (kg) = genişlik(mm) × yükseklik(mm) × gramaj(g/m²) / 1.000.000.000.
- Birim fiyat bilinmiyorsa sıfır kabul etme; eksik maliyet uyarısı göster.
- Farklı tarihlerde farklı alış fiyatlı stoklar için parti bazlı fiyat veya ağırlıklı ortalama seçeneği tartışılmalı.
- Artık kağıdın muhasebe değeri: sıfır, kaynak maliyetinden oransal pay veya manuel değer. Artık kredisi ile stok değerini iki kez düşmemek gerekir.
- Satın alma gereksinimi ve fiili tüketim ayrı gösterilmeli (paket halinde alım, mevcut stok, artan kullanılabilir stok).

## Baskı ve kalıp

- Baskı makinesi profiline varsayılan maliyet tarifeleri eklenebilir.
- Ön/arka yüz, renk sayısı, spot renk, tek/çift taraf, yeniden kullanılan kalıp, dijital baskı (plaka yok), dışarıda baskı seçenekleri.
- Forma başına sabit fiyat ile plaka başına fiyat alternatifleri.
- Kalıp tekrar kullanımında yalnızca gerçekten yeni üretilen kalıpları ücretlendir.
- Birden çok ürün aynı formadaysa maliyeti alan, adet veya manuel oran ile dağıtma seçeneği.
- Baskı tabakası ve geçiş sayısı kullanıcı tarafından doğrulanmalı.
- Forma başına hazırlık firesi ve baskı geçişine göre fire; toplam fireyi iki kez sayma.

## Kesim maliyeti

- Giyotin makinesinde mevcut bıçak boyuna ek olarak isteğe bağlı istif kapasitesi.
- Kapasite tabaka sayısı veya istif yüksekliği ve kağıt kalınlığıyla belirlenebilir; gramaj tek başına kalınlığı vermez.
- Basit tahmin: her kesim kalıbı için ceil(tabaka sayısı / istif kapasitesi) × kesim adımı.
- Gerçek üretimde alt istifler, taşıma, döndürme ve hazırlık süresi ayrıca etkileyebilir; tahmin gerçek makine davranışıyla doğrulanmalı.
- Sabit iş bedeli, hamle başı bedel veya süreye dayalı maliyet alternatifleri.

## Hesaplama

- Toplam maliyet = etkin maliyet kalemlerinin toplamı.
- Ürün başı maliyet = toplam maliyet / teslim edilebilir ürün adedi (birden fazla ürün varsa dağıtım kuralı gerekir).
- Tabaka başı maliyet = toplam maliyet / tüketilen tabaka; ana tabaka ve baskı tabakası ayrımı açıkça etiketlenmeli.
- Kâr = net satış geliri − toplam maliyet.
- Kâr marjı = kâr / net satış geliri.
- Maliyet üzerine kâr oranı (markup) = kâr / maliyet; marj ile karıştırılmamalı.
- Hedef marjla teklif = maliyet / (1 − hedef marj); hedef marj %100'den küçük olmalı.
- Başabaş fiyatı = toplam maliyet.
- Eksik fiyatlar, sıfır adet, eksik teslim, negatif değerler, farklı para birimleri ve yuvarlama açıkça ele alınmalı.
- Para değerleri kuruş veya uygun sabit hassasiyetle tutulmalı; vergi ve kur dönüşümleri ayrıca tanımlanmalı.

### Temsili plan karşılaştırması

| | Plan A | Plan B |
|---|---:|---:|
| Tabaka | 300 | 400 |
| Baskı forması | 3 | 1 |
| Kağıt (8 TL/tabaka) | 2.400 TL | 3.200 TL |
| Kalıp (1.000 TL/forma) | 3.000 TL | 1.000 TL |
| Toplam | 5.400 TL | 4.200 TL |

B planı daha fazla kağıt tüketmesine rağmen 1.200 TL daha ucuz. Bu yalnızca formaların gerçekten baskıya uygun olduğu doğrulandığında geçerli bir kıyaslamadır.

## Arayüz fikirleri

- Envanter: mevcut tabaka birim maliyeti, alış birimi dönüştürücü.
- Baskı makinesi profili: isteğe bağlı maliyet varsayılanları.
- Yeni kesim işi: mevcut sticky sidebar veya sonuçlarda açılabilir maliyet alanı; ayrı zorunlu adım olmasın.
- Plan karşılaştırma: kağıt, baskı, kalıp, toplam maliyet, tabaka/ürün başına maliyet, tahmini kâr ve eksik maliyet uyarıları.
- Satış fiyatı: toplam veya ürün satırı bazında; hedef marjla teklif oluşturma.
- Maliyet dökümü: kalemleri düzenle, ekle, kaldır; toplamın nasıl hesaplandığını göster.
- Teklif çıktısı: müşteriye özel satış fiyatı ve ürün bilgileri; iç maliyet ve kâr bilgileri varsayılan olarak müşteriye gösterilmemeli.
- Geçmiş: tahmini ve gerçekleşen maliyet yan yana; farkın nedenleri.
- Panel: dönemsel gelir, gider, kâr, fire, kağıt tüketimi, ürün/müşteri bazlı raporlar (yeterli veri olduğunda).

## Tahmin ve gerçekleşen maliyet

- Plan önizlemesi stok veya muhasebe kaydı değiştirmemeli.
- Onay anında kullanılan fiyat ve tarifelerin değişmez bir snapshot'ı saklanmalı.
- İş tamamlandığında gerçek tabaka, fire, baskı, kalıp, süre, dış hizmet ve teslim adedi girilebilmeli.
- Tahmini değerler silinmemeli; gerçekleşen değerler ayrı saklanmalı.
- Gerçek stok tüketimi değişirse mevcut onay işlemiyle çifte düşüm olmaması için ayrı düzeltme akışı tasarlanmalı.
- Satış fiyatı, tahsilat ve kâr farklı kavramlar; ilk sürüm tam muhasebe sistemi olmak zorunda değil.
- Stoktan bağımsız teklif modu: varsayımsal kağıt ve fiyatlarla plan hesapla, gerçek stoğu değiştirme.

## Teknik yaklaşım (öneri, karar değil)

- İlk aşamada saf TypeScript maliyet hesaplama modülü; mevcut engine geometrisini değiştirme.
- Mevcut plan alternatiflerini sonradan maliyetlendir ve sıralamaya izin ver.
- Sonradan sıralama yeni bir optimum plan keşfetmez. Gerekirse ileride baskı forması sabit giderini ve gerçek kesim yükünü arama hedeflerine ekle.
- DTO, SQLite migration, eski veriler, sql.js ve node:sqlite uyumluluğu, IndexedDB, autosave, JSON yedekleme ve snapshot birlikte ele alınmalı.
- Birim testleri: formüller, eksik fiyat, fire, çoklu forma, farklı kağıtlar, çift taraf, sıfır adet, kâr/zarar, marj, yuvarlama.
- Entegrasyon: eski veritabanı migration, yedekleme/geri yükleme, fiyat değişince geçmişin korunması, önizleme stok değiştirmiyor, çift onay engeli.
- E2E: fiyat gir, planları kıyasla, F5, onayla, gerçekleşen maliyeti düzenle.

## Önerilen aşamalar

1. Gerçek matbaa tarifelerini öğren ve kavramları kesinleştir.
2. Kağıt + kalıp + baskı + ek gider + satış fiyatı ile basit hesap.
3. Makine profili varsayılanları ve siparişe özel değişiklikler.
4. Plan bazlı maliyet karşılaştırması ve geçmiş snapshot.
5. Gerçekleşen maliyet, teklif modu ve raporlar.
6. Gerekiyorsa maliyet odaklı optimizasyon motoru geliştirmesi.

## Açık sorular — Mert'in eklemeleri

- Baskı kalıbı nasıl ücretlendiriliyor? Plaka, renk, yüz, forma veya iş başına mı?
- Baskı ücreti nasıl hesaplanıyor? Tabaka, bin baskı, geçiş, minimum iş ücreti?
- Ana kağıt hangi birimle alınıyor? Tabaka, paket, kg?
- Fire sabit mi, yüzdesel mi, forma/renk başına mı?
- Baskı ve kesim yerleşimleri her zaman aynı mı? Ana tabaka önceden bölünüyor mu?
- Giyotin gideri nasıl hesaplanıyor?
- İşçilik, enerji, amortisman dahil edilmeli mi? Birleşik tarife var mı?
- Satış fiyatı ürün, adet veya sipariş başına mı?
- KDV dahil/hariç fiyatlar nasıl kullanılıyor?
- Artık kağıtların maliyet değeri nasıl tutulmalı?
- Birden çok ürünün ortak forma maliyeti nasıl bölünmeli?
- Gerçekleşen maliyet ve stok düzeltmesi gerekli mi?

### Ek notlar

<!-- Mert: gerçek fiyatlandırma örneklerini, iş akışını ve yeni fikirleri buraya ekleyebilirsin. -->
