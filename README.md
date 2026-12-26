# UYAP Bilirkişi Document Organizer (Chrome Extension — Manifest V3)

Prepared by "The Architect" using an LLM (Gemini).

## How to Load Locally for Testing

1. Extract this `.zip` archive to a folder.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted folder.
5. Sign in to UYAP Bilirkişi Portal with your e-signature, open **Dosya Görüntüleme → Evrak**, and click the extension icon.
6. Accept the one-time Terms of Use, enter a local folder label (e.g., `Case_A_2026`), and click **Start Organizing & Download**.

## Auto-Categorization Folders

Downloaded files are saved under `Downloads/Bilirkisilik/<CaseLabel>/`:

* `01_medical`
* `02_ohs_sgk`
* `03_court_filings`
* `04_financial_fees`
* `05_identity_registry`
* `06_representation_poa`
* `09_unsorted`

## Filename Collision Protection

Files are saved as `YYYY-MM-DD_<Normalized_Name>_01.<ext>` (incrementing `_02`, `_03`, etc.) so duplicate clerk entries on the same date never overwrite each other.

## One-Time Chrome Setup (Avoid Per-File Save Prompts)

Chrome shows a confirmation dialog for every document unless these two browser settings are configured once:

1. Open `chrome://settings/downloads` and turn **OFF** *"Ask where to save each file before downloading"*.
2. Open `chrome://settings/content/automaticDownloads` and add `https://bilirkisi.uyap.gov.tr` under **Allowed to automatically download multiple files**.

---

# UYAP Bilirkişi Document Organizer (Chrome Uzantısı — Manifest V3)

"The Architect" tarafından bir LLM (Gemini) kullanılarak hazırlanmıştır.

## Test Amaçlı Yerel Olarak Yükleme Nasıl Yapılır?

1. Bu `.zip` arşivini bir klasöre açın.
2. Chrome’u açın ve `chrome://extensions/` adresine gidin.
3. Geliştirici modunu etkinleştirin (sağ üstteki anahtar).
4. **Paketsiz yükle** seçeneğine tıklayın ve açılmış klasörü seçin.
5. E-imzanızla UYAP Bilirkişi Portalı’na giriş yapın, **Dosya Görüntüleme → Evrak** seçeneğini açın ve uzantı simgesine tıklayın.
6. Tek seferlik Kullanım Koşullarını kabul edin, yerel bir klasör adı girin (örn., `Case_A_2026`) ve **Düzenlemeye Başla ve İndir** seçeneğine tıklayın.

## Otomatik Sınıflandırma Klasörleri

İndirilen dosyalar `İndirilenler/Bilirkisilik/<DavaEtiketi>/` altında kaydedilir:

* `01_medical`
* `02_ohs_sgk`
* `03_court_filings`
* `04_financial_fees`
* `05_identity_registry`
* `06_representation_poa`
* `09_unsorted`

## Dosya Adı Çakışması Koruması

Dosyalar, `YYYY-MM-DD_<Normalize_Edilmiş_Ad>_01.<uzantı>` biçiminde kaydedilir (`_02`, `_03` vb. şeklinde artar); böylece aynı tarihteki kayıtların birbirinin üzerine yazılması önlenir.

## Chrome için Tek Seferlik Ayar (Dosya Başına Kaydetme İstemlerini Engelleme)

Bu iki tarayıcı ayarı bir kez yapılandırılmadıkça, Chrome her belge için bir onay iletişim kutusu gösterir:

1. `chrome://settings/downloads` adresini açın ve **"İndirmeden önce her dosyanın nereye kaydedileceğini sor"** seçeneğini **KAPALI** konuma getirin.
2. `chrome://settings/content/automaticDownloads` adresini açın ya da **Chrome Ayarları > Gizlilik ve Güvenlik > Site Ayarları > Ek İzinler > Otomatik indirmeler** yolunu izleyerek **"Birden fazla dosyanın otomatik olarak indirilmesine izin verilenler"** bölümüne `https://bilirkisi.uyap.gov.tr` adresini ekleyin (ekli değilse).