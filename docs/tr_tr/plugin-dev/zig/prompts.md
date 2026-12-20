# Sohbette soru sorma

`/quantity` ile bir miktar isteyin. Önce `0`, sonra `12` yazın. İlki soruyu tekrar açar, ikincisi yanıtı kabul eder.

<!-- @include: @/en_us/plugin-dev/zig/prompts.md#example -->

Soru 30 saniye sonra kapanır. Oyuncu `cancel` yazarak daha erken çıkabilir. Yanıtın genel sohbete gitmemesi için `prompt.listen` tarafından kaydedilen sohbet işleyicisinin mesajı iptal edebilmesi gerekir.

30 saniyelik soruya 29. saniyede geçersiz bir sayı yazın. `retry` sonrasında yaklaşık bir saniye kalır. Bir sonraki soruya tam süre tanımak için yanıt işleyicisinin içinde yeni soruyu sorun ve `prompt.done()` döndürün. SDK işleyiciyi çağırmadan önce eski soruyu oturumdan çıkarır.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/prompts)
