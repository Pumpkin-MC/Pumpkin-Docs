# Oyuncu verileri

Oyuncunun kaç kez katıldığını UUID’sine göre saklayın. İlk girişte sayaç 1 olur. Sunucuyu düzgün kapatıp yeniden başlattıktan sonra aynı hesapla bağlanın.

<!-- @include: @/en_us/plugin-dev/zig/player-data.md#example -->

Varsayılan JSON dosyası `players/<uuid>.json` yolundadır. `profiles.player` sonucunu başka bir çağrı için saklamayın. Kayıt bellekten çıkarılmış olabilir. Ödemenin diske yazıldığını doğrulamanız gerekiyorsa açıkça kaydedip hatayı kontrol edin.

**Dosya yokken `exists(key)` neden doğru dönüyor?** Yeni bir anahtarla `get` çağırıp hiçbir alanı değiştirmeden `save` deneyin. Varsayılan değer bellektedir. SDK ilk okuduğu değerin kodlanmış hâlinin özetini saklar. Özet aynıysa dosya yazmaz. Bir alanı değiştirip tekrar kaydedin. İlk girişi tespit etmek için `get` öncesinde kontrol yapın. Dosya erişim hatalarında da `exists` yanlış dönebilir.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/player-data)
