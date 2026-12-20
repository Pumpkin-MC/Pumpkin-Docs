# Kaynaklar ve bellek

İlk katılan oyuncuya daha sonra haber vermek için UUID’sini saklayın. `notify` çalıştığında oyuncu ayrılmışsa mesaj göndermeden döner.

<!-- @include: @/en_us/plugin-dev/zig/memory.md#example -->

Olaydan aldığınız `Player` değerini kopyalamak ömrünü uzatmaz. Metin dilimini kopyalamak da yalnızca adresi ve uzunluğu taşır. Kalıcı bir kopya için `pumpkin.abi.heap.dupe` kullanın ve işiniz bitince aynı ayırıcıyla serbest bırakın.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/memory)
