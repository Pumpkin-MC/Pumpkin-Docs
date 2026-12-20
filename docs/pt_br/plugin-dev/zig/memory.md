# Recursos e memória

Guarde o UUID do primeiro jogador. Se ele sair antes de `notify`, a função termina sem enviar a mensagem.

<!-- @include: @/en_us/plugin-dev/zig/memory.md#example -->

Copiar um `Player` não prolonga sua validade. Copiar uma fatia só transfere endereço e tamanho. Para guardar texto, use `pumpkin.abi.heap.dupe` e libere a cópia com o mesmo alocador.

[Guia completo em inglês](/plugin-dev/zig/memory)
