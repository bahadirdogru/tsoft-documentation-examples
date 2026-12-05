---
title: Bildirim şablonları
description: E-posta şablonlarını okuma ve yazma, değişkenler, koşullu blok, yönetici alıcısı, bilinen sınırlar
---

# Bildirim şablonları

Panel ekranı: Ayarlar → Bildirimler → **Sms ve E-Posta Şablonları** (`/setting/email/notifications`). Panel `v5.0.331`, deneme 5 Aralık 2026. Bu sayfa canlı bir mağazada yaklaşık 50 şablon API üzerinden yeniden yazılırken görülenleri özetler. Genel kurallar [Admin API v3](README.md) sayfasındadır.

## Özet

| İş | Çağrı |
| --- | --- |
| Liste | `GET /api/v3/admin/configuration/notification/templates?page=N` |
| Tek şablon (içerikle) | `GET /api/v3/admin/configuration/notification/templates/{id}?filter[language]=tr&include=sms,email` |
| E-posta içeriğini güncelle | `PUT /api/v3/admin/configuration/notification/templates/email/{emailId}` |
| E-posta içeriği oluştur | `POST /api/v3/admin/configuration/notification/templates/{code}/email` |
| Gönderim geçmişi (ekran) | `/setting/notification-log` |

Başlıklar her panel uçundaki gibidir: `Authorization: Bearer <panel token>`, `Accept: application/json`, yazmada `Content-Type: application/json`.

## Ekran

Şablonlar sekmelere ayrılır: Sipariş, Kargo ve teslimat, İade, Hesap, Kampanya ve özel günler, Tasarım, Ekip (yönetici ve temsilci bildirimleri). Denenen mağazada 126 şablon vardı; 107'sinde e-posta düzenlenebiliyordu (`isEditableMail`). Satırdaki **E-posta** ve **SMS** rozetleri kanalın açık olup olmadığını gösterir; açık rozet yeşildir.

Şablon açılınca sağ çekmecede konu, içerik (görsel editör + HTML kodu penceresi) ve **Kullanabileceğiniz Parametreler** listesi görünür. Parametre listesi şablonun `languageVariables.mail` alanından gelir.

## Liste

`GET .../notification/templates` Laravel sayfalaması döner, sayfa başına **15** kayıt. `per_page=500` yok sayıldı; tüm liste için `page=1..meta.last_page` dolaşılır. Liste satırında içerik yoktur.

| Alan | Not |
| --- | --- |
| `id` | Şablon kimliği (tek şablon uçunda kullanılır) |
| `code` | Sabit kod: `status_T6`, `new_vendor_admin_notification`, `vendor_approve` … |
| `groupCode` | Sekme grubu, ör. `order_status` |
| `orderStatus` | Sipariş durumu şablonlarında `{id, code, name, isStatic}`. Ad buradan okunur (`"Kargoya Verildi"`); `title` çoğunlukla boştur. |
| `isEditableMail`, `isEditableSms` | Kanal düzenlenebilir mi |
| `isMailActive`, `isSmsActive` | Kanal açık mı |
| `mailIsAdmin`, `smsIsAdmin` | Yöneticiye giden şablon |
| `mailTo`, `smsTo` | Alıcı alanı. Denenen mağazada hep boştu. |
| `languageVariables` | `{sms, mail, syntax}`: ekrandaki parametre listesi |
| `compileType` | Çoğunda `null` |

## Tek şablon

İçerik yalnızca `include=sms,email` ile gelir. Parametresiz çağrıda `email` ve `sms` alanları hiç dönmez.

```http
GET /api/v3/admin/configuration/notification/templates/45?filter[language]=tr&include=sms,email
```

`data.email` dizidir, her dil için bir öğe:

| Alan | Not |
| --- | --- |
| `id` | **E-posta kaydının** kimliği. Güncelleme bu kimlikle yapılır, şablon `id`'siyle değil. |
| `language` | `tr` |
| `subject`, `message` | Konu ve HTML gövde |
| `templateCode` | Şablonun `code` değeri |
| `version`, `messageDefault`, `updatedBy` | |

Hiç içeriği girilmemiş bazı şablonlarda `email` boş dizi döndü (e-posta kaydı yok). Bunlar `PUT` ile değil, aşağıdaki `POST` ile oluşturulur.

## Güncelle

`PUT /api/v3/admin/configuration/notification/templates/email/{emailId}`

```json
{
  "id": 37,
  "language": "tr",
  "subject": "Siparişiniz Teslim Edildi - #%SIPARIS_NO%",
  "message": "%HEADER%<table>…</table>%FOOTER%"
}
```

Cevap `{"status": true, "message": "İşleminiz başarıyla gerçekleştirildi", "data": {…}}`. `data.message` kaydedilen gövdedir; gönderilenle karşılaştırılarak doğrulanabilir. Denemede gövde değiştirilmeden saklandı.

## Oluştur

E-posta kaydı olmayan şablon için:

`POST /api/v3/admin/configuration/notification/templates/{code}/email`

```json
{
  "templateCode": "vendor_approve",
  "language": "tr",
  "subject": "Bayilik Başvurunuz Onaylandı",
  "message": "%HEADER%…%FOOTER%"
}
```

Panel de boş bir şablonu ilk kez kaydederken bu çağrıyı yapar. Oluşan kaydın `id`'si tek şablon uçunda `email[0].id` olarak görünür; sonraki değişiklikler `PUT` ile yapılır.

## Değişkenler

Değişkenler `%AD%` biçimindedir. Ekrandaki liste her değişkeni göstermez:

- **Eski adlar da çalışır.** Sipariş durumu şablonlarının listesinde `%ORDER_NUMBER%`, `%NAME%` yazar; aynı şablonların hazır tasarımlarında `%SIPARIS_NO%`, `%AD%`, `%SOYAD%`, `%LINK%` kullanılır ve gönderilen e-postada doludur. Bir şablonu yeniden yazarken mevcut içerikte kullanılan adı korumak en güvenli yoldur.
- **`%HEADER%` ve `%FOOTER%` her şablonda çalışır.** Bazı şablonların listesinde yoktur ama varsayılan içerikleri onları kullanır. İkisi de ayrıca düzenlenebilen birer şablondur (`email_header`, `email_footer`) ve logo ile alt bilgiyi taşır.
- **Ek alanlar e-postaya gelmez.** Bayi başvurusu yönetici bildiriminde (`new_vendor_admin_notification`) Alan4–Alan7 için 14 yazım denendi: `%ALAN6%`, `%Alan6%`, `%FIELD6%`, `%Field6%`, `%field6%`, `%ALAN_6%`, `%FIELD_6%`, `%EK_ALAN6%`, `%CUSTOMER_FIELD6%`, `%UYE_ALAN6%`, `%ALAN4%`, `%FIELD4%`. Hepsi ham kaldı; `[EGER:ALAN6]` ve `[IF:FIELD6]` boş sayıldı. Çözüm olarak e-postaya üye kartına giden bir buton ve hangi `AlanN`'in neyi tuttuğunu anlatan bir tablo konuldu. Bkz. [Üye ek alanları](../developer/uye-ek-alanlari.md).
- Görsel editör stil içindeki `%MARKA_RENK%` gibi değişkenleri kaydederken sildi. Renkler stil içine sabit yazılmalıdır.

### Koşullu blok ve döngü

Ekrandaki "Koşullu içerik" kutusu söz dizimini verir:

| Söz dizimi | Anlam |
| --- | --- |
| `[EGER:KUPON_KODU]…[/EGER]` | Değişken doluysa göster |
| `[EGER:KUPON_KODU]…[DEGILSE]…[/EGER]` | Doluysa / boşsa |
| `[IF:CARGO_NO]…[ELSE]…[/IF]` | İngilizce yazım |
| `[URUNLER_DIZI]%URUN_ADI% %URUN_MIKTAR% …[/URUNLER_DIZI]` | Ürün başına tekrar (sipariş şablonları) |

Döngüyü tablo satırları (`<tr>`) arasına koymayın. Görsel editör tablo içindeki çıplak metni tablonun dışına taşır. Her ürün için ayrı bir `<table>` üretip döngüyü tabloların arasına yazmak hem e-postada hem editörde bozulmadan kalır:

```html
[URUNLER_DIZI]<table width="100%"><tr>
  <td>[EGER:URUN_RESIM]<img src="%URUN_RESIM%" width="52">[/EGER]</td>
  <td><strong>%URUN_ADI%</strong><br>%URUN_MIKTAR% x %URUN_BIRIM_FIYAT% %URUN_FIYAT_BIRIM%</td>
  <td align="right">%URUN_TOPLAM_FIYAT% %URUN_FIYAT_BIRIM%</td>
</tr></table>[/URUNLER_DIZI]
```

### Smarty şablonları

Üye ve bayi aktivasyon/onay şablonlarının bir kısmı (`member_manual_activation`, `vendor_manual_activation`, `*_after_admin_approval*`) HTML değil Smarty kodu içerir. Konu alanında dil anahtarı (`uye_manuel_onaylama_mail_konu`) durur, gövde `{#uye_manuel_onaylama_mail#|replace:$find:$repl}` ile dil çevirisini çağırır. Bu şablonların metni dil anahtarından gelir; gövdeye HTML yazmak çeviriyi devre dışı bırakır. Anahtarın panelde nereden düzenlendiği denenmedi (aday: Çeviri Merkezi).

## Yönetici bildirimlerinin alıcısı

Şablon ekranında alıcı alanı yoktur. Yöneticiye giden e-postalar (`mailIsAdmin: 1`) mağaza e-postasına gider: Ayarlar → **Genel** → Mağaza bilgileri. Sipariş, bayi başvurusu ve iletişim formu bildirimlerinin hepsi aynı adrese düşer. Ayrı bir kişiye yönlendirmek için posta kutusunda konuya göre iletme kuralı kurmak gerekir; mağaza e-postasını değiştirmek bütün yönetici bildirimlerini taşır.

## Gönderim geçmişi

Ayarlar → Bildirimler → **Gönderim geçmişi** (`/setting/notification-log`) her gönderimin konusunu, alıcısını, saatini ve durumunu listeler. Denenen mağazada satırlar `legacy` etiketiyle görünüyordu. Gövde bu ekranda görünmez; içeriği doğrulamak için alıcı kutusuna bakmak gerekir.

## Toplu düzenleme notları

- İşe başlamadan bütün şablonların `subject` ve `message` değerlerini yedekleyin. Liste + tek şablon uçlarıyla 107 şablon birkaç saniyede okunur.
- Yeniden yazılan her şablonda eski içerikte geçen değişkenlerin yenisinde de bulunduğunu kontrol edin (`/%[A-Za-z0-9_]+%/g` ile iki kümeyi karşılaştırmak yeterli). Değişken adlarında küçük harf de olabilir: `%MagazaAdi%`.
- `PUT` cevabındaki `data.message` gönderilenle aynı mı diye bakın; ardından tek şablon uçuyla tekrar okuyun.
- Ortak tasarım için mağazada zaten iyi görünen bir şablonu referans alın ve kap, başlık kutusu, bilgi tablosu, buton ve alt not parçalarını aynı stil değerleriyle üretin. Gmail ve Outlook için düzen tablo ile kurulur, stiller satır içi yazılır.
- Yeni kullanılan değişkenleri (örn. ürün döngüsü, IBAN) ilk gerçek gönderimde kontrol edin; test ortamı olmadığı için doğrulama ancak canlı gönderimle yapılabilir.
