---
title: Üye ek alanları ve bayi kaydı
description: Ek alanlar (Field1–15) ile özel veri alanları (meta) arasındaki fark, kayıt formundan ne yazılır, kayıt JS'inin davranışı
---

# Üye ek alanları ve bayi kaydı

Bayi kayıt formuna "satış kanalı" ve "mevcut bayilikler" gibi ek sorular eklenip cevapların üye kartına düşürülmesi denendi. Bu sayfa canlı bir mağazada görülenleri özetler. Panel `v5.0.331`, deneme 5 Aralık 2026. Bulgular gözleme dayanır; T-Soft bu davranışları belgelememiştir.

## Özet

Üye kartına ek bilgi yazmanın iki ayrı sistemi var. Vitrinden yalnızca birincisi yazılabilir.

| | Ek alanlar | Özel veri alanları (meta) |
| --- | --- | --- |
| Panel | Ayarlar → Üye Hesapları → **Üye Bilgi Alan Yönetimi** (`/setting/customer-account/fields`) | Meta → **Özel Veri Alanları** → Üyeler (`/meta/field/section/customer`) |
| Alanlar | Sabit 15 alan: Alan1–Alan15 | Serbest tanım, anahtar `customer.<ad>` |
| Kayıt formundan yazılır mı | Evet, forma eklendiğinde | Hayır (aşağıdaki denemeler) |
| Twig | `CUSTOMER_FIELDS` içinde `LIST.KEY` = `fieldN` | Yok |
| REST1 | `Field1`–`Field15` ([Customer](../rest/customer.md#customer-updatecustomers)) | Yok |
| Storefront API | `customer-form-fields` içinde `alanN` olarak listelenir | Yok |
| Panel API | Üye kaydı | `metaFieldPayload` (aşağıda) |

Vitrinden toplanan veri üye kartında görünecekse ek alanları kullanın.

## Ek alanlar

Üye Bilgi Alan Yönetimi'nde üç sekme var: **Üye Kayıt**, **Bayi Kayıt**, **Hesabım**. Her form için turuncu **+** ile alan eklenir, **Gizle** ile çıkarılır. "Özel Alanlar" başlığı altında Alan1–Alan15 ve Dosya Alanı 1–5 listelenir. Bir alana ad verip tipini seçmek için satırdaki ayar simgesi kullanılır.

Tipler: Metin Kutusu, Metin Alanı, Seçenek Butonu, Açılır Kutu, Onay Kutusu, Not.

- **Ad değişikliği bütün formlara yansır.** Bayi Kayıt sekmesinde verilen ad Üye Kayıt sekmesindeki listede de görünür.
- **Forma eklenen alan Twig'de `CUSTOMER_FIELDS` içine düşer.** `LIST.KEY` değeri `field1`, `field2`… olur.
- **`name` özniteliği tipe göre değişir.** `register_input_attributes(LIST)` makrosu Onay Kutusu tipinde `name="field1[]"`, diğer tiplerde `name="field1"` üretir.
- **REST1 karşılığı aynı numaradır.** `field6` alanı REST1'de `Field6` olarak okunur ve yazılır.

### Panel üye kartı

Üye kartının sağındaki **Ek Alanlar** bölümü alanları kendi tanımına göre gösterir. Bu tanım Üye Bilgi Alan Yönetimi'ndeki ad ve tipten bağımsızdır.

- Başlıklar her zaman `Alan1`, `Alan2`… olarak görünür. Formda verilen ad karta yansımaz.
- Kart tiplerini Veritabanı Alan Yöneticisi (`/setting/tools/db-field-manager`) belirler. Bu ekran ayrı yetki ister; denenen hesapta "Bu bölüme erişim yetkiniz yoktur" uyarısı çıktı.
- Denenen mağazada kart tipleri şöyleydi: Alan1 ve Alan3 onay kutusu, Alan2 açılır kutu, Alan4 ve Alan13 metin alanı, diğerleri metin kutusu. Aynı tipler Storefront API'nin `customer-form-fields` cevabında da görülür (`fieldType`: `CHECK_BOX`, `SELECT_BOX`, `TEXTAREA`, `INPUT`).
- **Kart, Alan1 ve Alan3'ü her üyede işaretli gösterdi.** Buna formdan önce kayıt olmuş, bu alanlara hiç değer gönderilmemiş üyeler de dahil. Evet/hayır bilgisini onay kutusu tipindeki bir alanda tutmak bu yüzden yanıltıcıdır.
- Seçenekleri tanımlı olmayan açılır kutu alanına yazılan değer kartta "Seç" olarak görünür.

### Bildirim e-postaları

Ek alanlar bildirim şablonlarına değişken olarak gelmez. Bayi başvurusu yönetici e-postasında `%ALAN6%`, `%FIELD6%` ve 12 başka yazım ham kaldı. Cevapları yöneticiye ulaştırmanın yolu, e-postaya üye kartına giden bir buton ve `AlanN` → anlam tablosu koymaktır. Ayrıntı: [Bildirim şablonları](../admin-api/bildirim-sablonlari.md#değişkenler).

Evet/hayır bilgisi için en okunur yol, metin kutusu tipinde bir alana seçiliyken `Evet` yazmak, seçili değilken hiçbir şey göndermemektir. Kartta "Evet" ya da boş görünür.

### Kayıt JS'i

Twig temasında kayıt ve bayi kayıt formlarını `customer-register.js` gönderir (`data-toggle="register"`).

1. Formdaki alanları `FormData` ile toplar. Beyaz liste yoktur; gizli alanlar dahil her şey gider.
2. Kayıt yapılandırmasındaki her anahtar için `FormData`'da karşılık yoksa formda `[name="<anahtar>"]` arar:
   - Bulduğu öğe işaretsiz bir onay kutusu ya da seçenek butonuysa değeri `0` olarak ekler.
   - Öğe yoksa hiçbir şey eklemez.
3. İzinleri `email_onay`, `sms_onay`, `telefon_onay`, KVKK onayını `KVKK_APPROVE` olarak eşler. `csrf_token` ve captcha kodunu (`security_code`) ekler.
4. `POST /srv/service/customer/save/?language=tr` adresine gönderir. Başarıda `/uye-kayit-onay` sayfasına yönlendirir.

İşaretsiz bir onay kutusunun hiç gönderilmemesi isteniyorsa `name` özniteliğini kaldırın ve seçilince geri koyun. 2. adımda öğe bulunamadığı için `0` da eklenmez:

```js
function syncChannel(cb) {
    if (cb.dataset.ddName === undefined) cb.dataset.ddName = cb.getAttribute('name') || '';
    if (cb.checked) cb.setAttribute('name', cb.dataset.ddName);
    else cb.removeAttribute('name');
}
```

#### Sunucu hataları

Ucun cevabı HTTP 200'dür; hata gövdede döner:

```json
{ "status": 0, "statusText": "Bu telefon numarası başka bir üye tarafından kullanılmaktadır.", "key": "mobile_phone", "value": "" }
```

- `key` hatalı alanın `name` değeridir.
- **Cep telefonu tekil olmalı.** Başka üyede kayıtlı bir numarayla kayıt reddedildi. Aynı T.C. kimlik ve vergi numarası ikinci kayıtta sorun çıkarmadı.
- Denenen dört adımlı formda kullanıcı son adımdayken bu hata ekranda hiçbir iz bırakmadı: form gönderilmedi, mesaj görünmedi. Tema JS'inin mesajı nerede gösterdiği doğrulanmadı; hatalı alan gizli bir adımda kaldığı için görünmediği düşünülüyor.

Çok adımlı formlarda kayıt isteğinin cevabını dinleyip hatalı alanın adımına dönmek gerekir. `customer-register.js`'e dokunmadan, `customer/save` adresine giden XHR ve `fetch` isteklerinin cevabı okunabilir:

```js
function serverError(res) {
    if (!res || res.status !== 0 || !res.statusText) return;
    var el = res.key ? form.querySelector('[name="' + res.key + '"]') : null;
    var panel = el && el.closest('[data-dd-panel]');
    if (!panel) { showBanner(res.statusText); return; }   // alana bağlanamayan hata
    show(panels.indexOf(panel));                          // alanın adımına dön
    setError(el, res.statusText);                         // mesajı alanın altına yaz
}
var xOpen = XMLHttpRequest.prototype.open, xSend = XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.open = function (m, u) { this.__url = String(u || ''); return xOpen.apply(this, arguments); };
XMLHttpRequest.prototype.send = function () {
    if (String(this.__url || '').indexOf('customer/save') > -1) {
        var xhr = this;
        xhr.addEventListener('load', function () { try { serverError(JSON.parse(xhr.responseText)); } catch (e) {} });
    }
    return xSend.apply(this, arguments);
};
```

Tam hali (fetch dahil, sayfada birden fazla form varsa tek kanca) [örnek şablonda](../examples/twig/bayi-kayit-wizard.twig).

Diğer gözlemler:

- Kısa sürede birkaç kayıt denenince form güvenlik kodu (captcha) istemeye başladı.
- Mağazada zaten kayıtlı bir e-postayla gönderim başarılı görünen bir karşılama sayfası açtı. Ancak yeni üye oluşmadı ve mevcut üyenin bilgileri değişmedi.
- Panel üye kartında bayi kayıt formundan gelenler `UyeGrupId=-1` ile "Bayi Adayı" grubuna düştü.

## Özel veri alanları (meta)

Panel, üye kartındaki "Özel Veri Alanları" kutusunu şöyle kaydeder (gözlenen istek, değerler örnek):

```http
PUT /api/v3/admin/customers/customer/{id}
```

```json
{
  "metaFieldPayload": [
    { "type": "checkbox", "metafield_id": 879, "value": 1, "id": null, "metaDataId": null },
    { "type": "textarea", "metafield_id": 881, "value": "metin", "id": null, "metaDataId": null }
  ]
}
```

- Alanlar `customer.<ad>` anahtarıyla değil, mağazaya özgü sayısal `metafield_id` ile gönderilir.
- Tanımlar `GET /api/v3/admin/configuration/meta/customer/field` ucundan gelir.
- Panel kodu modeli polimorfik `metafields` / `metafieldable` ilişkisiyle tutar.

Vitrinden yazma denemeleri sonuç vermedi:

- `/srv/service/customer/save/` ucuna 12 adlandırma denendi: `diger_bayilikleri`, `customer.diger_bayilikleri`, `meta[...]`, `metafields[...]`, `customer[...]`, `custom_fields[...]`, büyük harfli anahtar ve diğerleri. Ayrıca `metaFieldPayload` hem JSON metni hem de `metaFieldPayload[0][metafield_id]` dizisi olarak gönderildi.
- `/api/v3/storefront/customer/register` ucuna JSON nesnesi ve dizi biçimleri, panelin `metaFieldPayload` yapısı dahil, gönderildi.
- Hepsinde üye oluştu, özel veri alanları boş kaldı.
- REST1 [Customer](../rest/customer.md) modülünde meta alanı yok. [Uygulama platformu](uygulama.md) kapsamlarında da meta kapsamı listelenmiyor.

Vitrinden toplanan bir cevabın özel veri alanına yazılması için panel API'sini sunucu tarafında çağıran bir köprü gerekir. Panel tokenının sürekli yenilenmesi gerektiğini hesaba katın.

## Storefront API kayıt ucu

[Storefront API](storefront-api.md#hesap) sayfasındaki `POST /api/v3/storefront/customer/register` ucu, mağaza sayfasından `Authorization` başlığı olmadan çağrıldığında da çalıştı.

- **Doğrulama hatası (422):** Gövdesiz istek kural listesini döndürür: `name`, `surname`, `password` ve `device_name` zorunlu, `email` biçim kontrolü, `kvkk` true/false. Diğer anahtarlar için kural yok; bilinmeyen anahtarlar hata vermeden kabul edilir.
- **Başarılı kayıt:** Cevapta müşteri tokenı döner (`access_token`, `token_type`, `expires_at`, `scope`, `customer`).
- **`GET /storefront/account/2026-01/customers/me`:** `attributes` içinde `name`, `surname`, `email`, `phone`, `customerGroupId`, `taxOffice`, `taxNumber`, `companyName`, `kvkk` döner. Ek alanlar ve özel veri alanları dönmez.
- **`GET /storefront/account/2026-01/customer-form-fields`:** Üye formu alanlarını `fieldKey` (`name`, `companyName`, `alan1`…), `fieldType`, `isRequired`, `options` ile listeler. Ek alanların kart tipi burada görülür.
- **Olmayan yollar:** JSON:API biçiminde 404 döner ("The route … could not be found"). Örneğin `metafields`, `meta-fields`, `custom-fields` ve `profile/...` varyantları bu şekilde döndü. Yolun var olup olmadığı GET ile 404'e bakılarak anlaşılabilir.

## Şablon kaydı ve önbellek

Section şablonu panel kod düzenleyicisinde kaydedildikten sonra vitrine yansıması bir-üç dakika sürdü. Üst çubuktaki **Ön Bellek Temizle** bağlantısı süreyi kısaltır, ama sonuç hemen görünmeyebilir.

Panel kod düzenleyicisi Monaco'dur. Çok satırlı metni programla yazdırırken (örneğin `execCommand('insertText')`) her satıra otomatik girinti eklenir ve metin bozulur. Gerçek bir yapıştırma (Ctrl+V) girintiyi değiştirmez.

## Örnek: bayi kayıt sihirbazı

[bayi-kayit-wizard.twig](../examples/twig/bayi-kayit-wizard.twig), Bayi Kayıt section'ı için dört adımlı bir form örneğidir:

1. **Temel ve iletişim bilgileri:** zorunlu. T.C. kimlik no ve vergi no istemci tarafında algoritmayla doğrulanır.
2. **Satış kanalı:** okul, internet ve mağaza kartları.
3. **Mevcut bayilikler.**
4. **Şifre, iletişim izinleri ve sözleşmeler:** hepsi zorunlu.

Sunucu bir alanı reddederse (örn. kayıtlı telefon) form o alanın adımına döner ve mesajı alanın altında gösterir. Alana bağlanamayan hatalar butonların üstünde bir uyarı kutusunda çıkar.

Satış kanalları metin kutusu tipindeki ek alanlara yazılır: `field6`, `field7` ve `field5`, seçiliyken `Evet`. Mevcut bayilikler metin alanına (`field4`) yazılır. Eşleme şablonun başındaki `CHANNEL_MAP` dizisindedir; kendi mağazanızda forma eklediğiniz alan numaralarına göre değiştirin.
