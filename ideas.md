# Matbaa yazılım fikirleri

Durum: Fikir ve ihtiyaç toplama. Henüz uygulama kararı veya kod değişikliği yok.

## 1. Montaj — Otomatik baskı montajı (öncelikli)

### Problem
Matbaada baskı montajı için CorelDRAW, Illustrator ve eski FreeHand sürümleriyle sürekli manuel işlem yapılıyor. Amaç, özellikle Mert'in amcasının günlük montaj işlerini hızlandırmak ve tekrarlanan işlemleri otomatikleştirmek. Genel amaçlı grafik editörünün tamamını yeniden yazmak değil, baskıya hazırlık iş akışını kolaylaştırmak.

### Önerilen iş akışı
1. Tasarım dosyalarını içe aktar.
2. Ürün ölçüsü, adet, kağıt ve baskı makinesini seç.
3. Taşma payı, makas payı, ara boşluk, yön ve ön/arka yüz kurallarını belirle.
4. Otomatik yerleşim alternatifleri oluştur; gerektiğinde elle düzenle.
5. Baskı formalarını ve kesim planını önizle.
6. Baskıya hazır PDF ve Giyotin kesim talimatlarını dışa aktar.

### Özellik fikirleri
- PDF öncelikli içe aktarım; SVG, AI, CDR, EPS ve FreeHand dosyaları için gerçek örneklerle uyumluluk araştırması. Eski kapalı formatların doğrudan ve kayıpsız okunabileceği varsayılmamalı; PDF/EPS dönüştürme iş akışı gerekebilir.
- Tek ürün tekrarı ve farklı ürünleri aynı formaya yerleştirme (gang run).
- Farklı adetler, ebatlar, rotasyon, malzeme ve baskı yönü.
- Giyotin motorundaki mevcut yerleşim ve makine profillerinden yararlanma; baskı ve kesim formalarının eşit olduğunu varsaymama.
- TrimBox, BleedBox, taşma payı, kesim işaretleri, register işaretleri, renk skalası, makas payı ve baskı alanı.
- Ön/arka yüz eşleştirmesi; çevirme yönü ve hizalama önizlemesi.
- Sürükle bırak, hizalama, kopyalama, kilitleme, ölçüyle konumlandırma, undo/redo.
- Sık kullanılan montaj şablonları ve tekrar siparişler.
- Vektör, font, spot renk, CMYK, overprint ve transparanlık özelliklerini mümkün olduğunca koruyan PDF çıktısı; raster önizleme baskı çıktısı yerine kullanılmamalı.
- PDF/X uyumluluğu ve matbaanın RIP/CTP iş akışıyla gerçek çıktı testleri.
- Kalıp, kağıt, baskı maliyeti karşılaştırması; docs/costing-plan.md ile bağlantı.
- Yerel çalışma ve müşteri dosyalarının gizliliği.

### İlk sürüm önerisi
PDF dosyalarından dikdörtgen ürünleri al, mevcut Giyotin yerleşimini kullanarak tek yüzlü montaj oluştur, kesim işaretleri ve makas payıyla PDF dışa aktar. Gerçek matbaa dosyalarıyla ölçü, renk ve baskı çıktısını doğrula. Ardından çift taraf, manuel düzenleme ve eski format desteğini değerlendir.

### Amcayla görüşülecek konular
- CorelDRAW, Illustrator ve FreeHand'de en sık hangi işlemleri yapıyor?
- Hangi dosya formatları, sürümler ve örnek işler kullanılıyor?
- Bir montajı hazırlarken hangi adımlar ne kadar zaman alıyor?
- Makas payı, taşma, ara boşluk ve kesim işaretleri nasıl belirleniyor?
- Ön/arka yüz, baskı forması, renk ve kalıp kuralları neler?
- RIP/CTP hangi PDF türlerini kabul ediyor?
- Mevcut manuel montajların örnek giriş ve çıkış dosyaları alınabilir mi?

## 2. Mihenk — Baskı öncesi dosya kontrolü (preflight)

### Problem
Müşteriden gelen dosyalardaki teknik hatalar baskıdan önce fark edilmezse yeniden hazırlık, kağıt ve kalıp kaybı doğurabilir.

### Özellik fikirleri
- PDF sayfa ölçüleri, TrimBox/BleedBox ve taşma payı kontrolü.
- RGB, CMYK, spot renk ve ICC profili analizi.
- Yerleştirilmiş görsellerin efektif baskı çözünürlüğü.
- Eksik/gömülmemiş fontlar.
- Toplam mürekkep kaplama oranı (TAC), overprint, transparanlık, ince çizgi ve küçük yazı kontrolleri.
- Sayfa sayısı, yönü, tutarsız ebatlar ve bozuk dosya kontrolü.
- Makine ve iş türüne göre düzenlenebilir kontrol profilleri.
- Sayfa ve mümkünse nesne konumuyla hata/uyarı listesi, görsel işaretleme ve rapor.
- Montaj öncesi kaynak PDF ve montaj sonrası çıktı kontrolü.
- Otomatik düzeltmeler ancak güvenli ve kullanıcı onaylı olduğunda; orijinal dosya korunmalı.

### İlk sürüm önerisi
PDF ölçüleri, sayfa kutuları, fontlar ve erişilebilir renk/görsel bilgileriyle salt okunur rapor. İleri renk yönetimi, efektif çözünürlük, overprint ve PDF/X kontrolleri için kütüphane yetenekleri ve gerçek baskı örnekleri araştırılmalı. Önizleme motorunun tek başına güvenilir preflight sağlayacağı varsayılmamalı.

## Ortak yaklaşım
- Montaj öncelikli; Mihenk daha sonra montajın giriş ve çıkış doğrulamasına entegre edilebilir.
- Ayrı uygulama mı, Giyotin içinde modül mü olacağı henüz açık.
- Mevcut kesim motorunu gereksiz yere değiştirmemek.
- Tarayıcıda yerel çalışma tercih edilir; format ve profesyonel PDF gereksinimleri bunu sınırlandırırsa alternatif mimari değerlendirilmeli.
- Önce gerçek operatör iş akışı ve örnek dosyalar, sonra teknik prototip.

## Ek notlar

<!-- Yeni fikirler ve matbaadan gelen ihtiyaçlar buraya eklenebilir. -->
