# Zamanlanmış görevler

Bu örnekte sunucuya bir dakika sonra tek duyuru gider. Beş dakikada bir çalışan ikinci görev yalnızca günlüğe yazar. Dosyaya kayıt yapmaz.

<!-- @include: @/en_us/plugin-dev/zig/scheduling.md#example -->

Süreler saniyede 20 oyun adımı üzerinden hesaplanır. Sunucu yavaşlarsa gerçek süre uzar. İptal etmek için dönen `Task` değerini saklayıp `cancel()` çağırın. Bir ağ isteğini göreve taşırken bekleme süresinde başka işlerin çalışması için [tasks.then](./async) kullanın.

`.milliseconds(51)` iki oyun adımına yuvarlanır. 20 TPS’de yaklaşık 100 ms sürer. Sunucu yavaşlarsa daha uzun beklersiniz. Tekrarlanan görev üç dönem boyunca yanıt beklerse kaçırdığı çağrılar birikmez. Süreye göre ücret kesiyorsanız kaç kez çağrıldığınızı saymak yerine geçen oyun adımlarını hesaplayın.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/scheduling)
