# Saat Ustası — sesli ders sürümü

Onay: 30 Kasım 2026 (beş parçanın tamamı; önce cihaz sesi, sonra Sakine'nin kayıtları). Yayından önce telefonda denenecek.

## Parçalar
1. **Sesli 6 ders** (sırayla açılır): akrep-yelkovan · tam · buçuk · çeyrek geçiyor/var · beşer dakikalar · dijital saat. Her ders: anlatım (kol hareket eder/parlar) → "Sıra sende" → 3 soru. Serbest çevirme dersler ekranında kalır.
2. **Bağlı kollar:** yelkovan 12'den geçince akrep bir saat ilerler/geriler.
3. **Hataya özel açıklama:** kollar karışmış · akrep sonraki sayıya varmamış · geçiyor/var ters · yalnız akrep/yelkovan yanlış.
4. **Dinle düğmeleri:** soru, seçenekler, açıklama. Yazı her zaman ekranda.
5. **Günüm:** 6 günlük olayı saate yerleştirme.

## Ses
`speak(metin)`: `SES_KAYIT[metin]` varsa kayıt dosyası, yoksa cihazın tr-TR sesi. Türkçe ses yoksa başka dilde okunmaz, uyarı gösterilir. "Sesli anlatım" ayrı anahtar. Ekran değişince ses ve animasyon durur.

## Dosyalar
`public/oyunlar/saat-ustasi.html` (mevcut oyun) + `public/oyunlar/saat-dersler.js` (ses, dersler, geri bildirim, Günüm).

## Doğrulama
Gerçek tarayıcıda: 6 ders ve Günüm uçtan uca, eski modlar, bağlı kol, hata açıklaması örnekleri, JS hatası yok.
