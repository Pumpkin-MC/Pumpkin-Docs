# Ağ işlemleri

Başka bir Minecraft sunucusunda kaç kişi olduğunu öğrenmek için o sunucunun durumunu JSON olarak veren bir web servisi kullanın. Örnek adresi bu servisin adresiyle değiştirin. Minecraft’ın oyun portu HTTP isteğine cevap vermez. İşleyici `cmd = pumpkin.cmd` ve `msg = pumpkin.msg` tanımlarını kullanır.

<!-- @include: @/en_us/plugin-dev/zig/networking.md#example -->

HTTP durum kodu 200 olsa bile oyun sunucusu kapalı olabilir. `{"online":true,"players":0}` sunucunun açık ve boş olduğunu, `{"online":false}` ise kapalı olduğunu gösterir. `res.ok()` yalnızca HTTP durumunu kontrol eder.

Senkron HTTPS için `network.dns`, `network.tcp.connect` ve sertifika dosyasını okumak için `fs.read.data` gerekir. Yanıtı sonra gösterebiliyorsanız [http.getAsync](./async) kullanın. Bu yol `http.outbound` izniyle çalışır ve TLS’i Pumpkin yönetir.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/networking)
