# Eventos

Registre o nome do evento em `events` e use o mesmo nome em `EventData`. Experimente cada manipulador separadamente.

<!-- @include: @/en_us/plugin-dev/zig/events.md#example -->

Uma mensagem com `spoiler` é bloqueada. Ao quebrar um bloco, ele desaparece sem soltar itens. O SDK grava as alterações ao final do manipulador. Use `.blocking = false` se quiser apenas observar.

[Guia completo em inglês](/plugin-dev/zig/events)
