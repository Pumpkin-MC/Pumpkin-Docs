# Dosyalar ve ayarlar

Oyuncu katıldığında sohbete bir karşılama mesajı gönderip ekranda bir başlık gösterelim. İkisini de eklentiyi yeniden derlemeden `config.toml` üzerinden değiştirebilirsiniz.

<!-- @include: @/en_us/plugin-dev/zig/files.md#example -->

Sunucuda `fs.read.data` ve `fs.write.data` izinlerini verin. Komut varsayılan olarak en az ikinci seviye operatör gerektirir. Ayarları yeniden yükledikten sonra eski metinleri kullanmayın. Güncel değerleri `config.value` üzerinden okuyun.

`plugins/data/my-zig-plugin/config.toml` içinde `[title]` altındaki `stay = 60` satırını `stay = 20` yapın. `/welcome reload` yazıp tekrar bağlanın. 20 TPS’de başlık, geçişler hariç bir saniye kalır. Sonra `stay = "20"` deneyin. Tırnaklar sayıyı metne çevirdiği için tür hatası alırsınız. Önceki ayarlar geçerli kalır. Devam etmeden tırnakları kaldırın.

Örnekte `.add_missing = false` seçtik. Dosya ilk açılışta yine oluşturulur. Sonraki yüklemelerde eksik ayarlar için varsayılan değerler bellekte kullanılır. SDK v0.3.0’da eksik ayarların dosyaya yazılması başarısız olursa `config.value` içindeki metinler geçersiz kalabilir. Bu seçenek o yazma adımını atlar.

[İngilizce ayrıntılı rehber](/plugin-dev/zig/files)
