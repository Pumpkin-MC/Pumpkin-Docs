# Menüler

`/shop` üç satırlı bir pencere açar. Ortadaki elmasa tıklayınca bir mesaj görürsünüz. Örnek para kesmez veya eşya vermez.

<!-- @include: @/en_us/plugin-dev/zig/menus.md#example -->

Tıklamaları almak için `onLoad` içinde bir kez `menu.listen(ctx)` çağırın. Varsayılan olarak tüm yuvalar kilitlidir. Oyuncunun eşya koyabileceği yuvaları `free` ile seçin. Kapanışta içerikleri `on_close` içinde okuyun.

`on_close` içinde `menu.isOpen(player)` çoktan `false` dönebilir. Yine de `menu.items(player)` ile kapanan menünün içeriğini okuyabilirsiniz. Yeni menüyü açmadan önce yuvaları kaydedin. Yeni oturum açılınca `items` o menüyü döndürür.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/menus)
