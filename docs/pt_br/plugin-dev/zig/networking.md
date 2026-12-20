# Rede

Substitua a URL pela de um serviço HTTP que forneça o estado do servidor em JSON. A porta do jogo não responde a HTTP. O handler usa `cmd = pumpkin.cmd` e `msg = pumpkin.msg`.

<!-- @include: @/en_us/plugin-dev/zig/networking.md#example -->

Mesmo com HTTP 200, o servidor do jogo pode estar offline. `{"online":true,"players":0}` indica que está online e vazio. `{"online":false}` indica que está offline. `res.ok()` só verifica o status HTTP.

HTTPS síncrono usa `network.dns`, `network.tcp.connect` e `fs.read.data` para os certificados. Se a resposta puder esperar, use [http.getAsync](./async) com `http.outbound`. O Pumpkin cuida do TLS.

[Guia completo em inglês](/plugin-dev/zig/networking)
