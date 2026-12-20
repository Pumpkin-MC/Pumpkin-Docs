# Eşyalar

Bir oyuncuya özel kılıç vermek için bu kodu `player` bulunan bir işleyiciye ekleyin. Eşyayı daha sonra tanımak için görünen ad yerine `data` içindeki kimliği kullanın.

<!-- @include: @/en_us/plugin-dev/zig/items.md#example -->

Örnekte `item.give` sonucunu atlıyoruz. Mağazada bu sayıyı kontrol edin. Envantere sığmayan miktarı gösterir. Çağrı eşya kaynağını devralır. Gerekirse önceden `item.copy` ile kopyalayın.

**Envanterde üç eşyalık yer varken on tane satmayı deneyin.** `give` elinizdeki yığını tüketir ve `7` döndürür. Tekrar on tane verirseniz ilk üçü iki kez teslim edersiniz. Kalan yediyi kayda alın veya ücretini iade edin. `take` ise yeterli eşya yoksa hiçbirini almaz.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/items)
