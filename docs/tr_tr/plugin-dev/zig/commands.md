# Komutlar

`/hello` ve `/hi` aynı işleyiciyi çalıştırır. `names` dizisinin ilk elemanı komutun asıl adıdır. Diğer adlar kısayol olarak çalışır.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#example -->

Eklentinin adını değiştirirseniz yetki adında iki noktadan önceki kısmı da değiştirin. Varsayılan erişim `.allow`. Komutu ikinci seviye ve üstündeki operatörlerle sınırlamak için `.default = .{ .op = .two }` ekleyin.

## Komutu konsoldan çalıştırırsam ne olur?

Konsolun da bir adı var, bu yüzden selamlama örneği orada da çalışır. Peki oyuncunun deneyim seviyesini göstermek istiyorsanız? Yukarıdaki `hello` fonksiyonunu bununla değiştirin.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#sender -->

Oyunda `/hi` yazın. Mesajdaki sayı deneyim çubuğunuzun üstündeki seviyeyi gösterir. Ardından sunucu konsoluna `hello` yazın. Konsol için `asPlayer()` sonucu `null` olduğu için bu kez hata mesajını görürsünüz.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/commands)
