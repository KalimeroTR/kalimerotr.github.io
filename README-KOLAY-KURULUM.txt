KALIMEROTR - KOLAY GITHUB KURULUMU

Bu pakette normal dosyalar tek seviyede tutuldu. GitHub'a klasör yüklemen gerekmiyor.

ÖNEMLİ: Önce GitHub depondaki mevcut index.html dosyasını indirerek yedekle.

1) ZIP'i bilgisayarında aç.
2) GitHub deponun ana sayfasında Add file > Upload files seç.
3) Şu ÜÇ dosyayı depo ana dizinine yükle ve Commit changes yap:
   - index.html (mevcut index.html dosyasının yerine)
   - sync_youtube.py
   - youtube.json

4) Workflow dosyası klasör gerektirdiği için bunu GitHub'ın kendisinde oluştur:
   - Depoda Add file > Create new file seç.
   - Dosya adı alanına AYNEN şunu yaz:
     .github/workflows/youtube-sync.yml
   - ZIP içindeki youtube-sync.yml dosyasını metin düzenleyicide aç.
   - İçeriğinin tamamını kopyalayıp GitHub editörüne yapıştır.
   - Commit changes yap.
   GitHub bu klasörleri otomatik oluşturur.

5) GitHub deposunda Settings > Secrets and variables > Actions > New repository secret:
   Name: YOUTUBE_API_KEY
   Secret: Google Cloud'da oluşturduğun API anahtarı
   Kaydet.

6) Actions sekmesinde "Sync KalimeroTR YouTube data" iş akışını açıp Run workflow ile ilk kez çalıştır.

7) İşlem başarılı olursa depo ana dizinindeki youtube.json otomatik güncellenir.

KANAL: UCz7EwgaWNFo_UhhfRgrFXvQ
SITE: https://kalimerotr.github.io

GÜVENLİK:
- API anahtarını index.html içine veya youtube.json içine yazma.
- API anahtarını GitHub Secret olarak sakla.
- İlk yüklemeden önce mevcut index.html dosyanın yedeğini al.
- Workflow dosyasını depo ana dizinine youtube-sync.yml adıyla koymak yeterli değildir;
  mutlaka .github/workflows/youtube-sync.yml yolunda olmalıdır.
