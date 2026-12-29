# Hadi kar oynayalım

Tarayıcıda çalışan 3B kar sahnesi. Telefonda parmakla, bilgisayarda fareyle oynanır. Arkada Kayseri tarafından görünen haliyle Erciyes var.

**Site:** https://umayuslu.github.io/hadi-kar-oynayalim/

## Neler yapılıyor

- Sitenin ev sahibi Mazaka seni karşılar. Adı Kayseri'nin eski adından gelir. Üstüne dokunursan ekrana kartopu atar. Altıncı dokunuşta sayfayı kapatır.
- Yaptığın kardan adamın önündeki tabelaya dokunup adını koy.
- Karı sürükleyip top yuvarla, topları üst üste koyup kardan adam yap.
- Şapka, bere, havuç, kömür, atkı ve kol tak. Dokununca kendisi takılır, sürükleyince istediğin yere gider.
- Süpür aracıyla karı kenara it, altından taş zemin çıksın.
- Çamlara dokun ya da parmağını üstlerinde gezdir: sallanır, karları dökülür, zamanla yeniden karlanır.
- Kulübenin çatısına, çite ve lambaya da dokun.
- Kar yoğunluğunu değiştir: hafif, lapa lapa, tipi.
- Fotoğraf düğmesiyle resmini kaydet ya da paylaş.

Yapılanlar saklanmaz: sayfa her yenilendiğinde sahne sıfırdan başlar. Beğendiğin hali fotoğraf düğmesiyle kaydedebilirsin.

## Bilgisayarında çalıştırma

Kurulum ya da derleme yok. Klasörde bir yerel sunucu başlat:

```
python3 -m http.server 8000
```

Sonra `http://localhost:8000` adresini aç. `index.html` dosyasına çift tıklamak yetmez, tarayıcı dağ resmini engeller.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `index.html` | Sayfa ve düğmeler |
| `css/style.css` | Görünüm |
| `js/kar.js` | Sahne, kar, kartopları, ağaçlar, dokunma |
| `js/foto.js` | Fotoğraf düğmesi |
| `img/erciyes.webp` | Dağ, arazi modelinden üretildi |
| `vendor/three.min.js` | three.js 0.160.0 (MIT lisanslı) |

## Yayınlama

GitHub Pages ile yayınlanır: **Settings → Pages → Deploy from a branch → main / (root)**. `main` dalına gelen her değişiklik siteye kendiliğinden yansır.
