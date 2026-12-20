# Olaylar

Eklentiye bir olay eklemek için adını `events` içine yazın. İşleyicinin ikinci parametresindeki `EventData` aynı adı alır. Bu örnekte sohbet filtresi ve blok kırma işleyicisini ayrı ayrı deneyebilirsiniz.

<!-- @include: @/en_us/plugin-dev/zig/events.md#example -->

Sohbete `spoiler` yazdığınızda mesaj görünmemeli. Bir blok kırdığınızda blok kaybolur ama eşya düşmez. SDK, işleyici döndüğünde veriyi geri yazar. Yalnızca günlük tutacaksanız `.blocking = false` seçebilirsiniz. Bu durumda değişiklikler sunucuya gitmez.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/events)
