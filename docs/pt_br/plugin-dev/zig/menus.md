# Menus

`/shop` abre uma janela de três linhas. Clique no diamante para ver a mensagem. O exemplo não desconta moedas nem entrega o item.

<!-- @include: @/en_us/plugin-dev/zig/menus.md#example -->

Chame `menu.listen(ctx)` uma vez em `onLoad`. Todos os espaços começam bloqueados. Use `free` para liberar os que recebem itens e leia o conteúdo em `on_close` ao fechar o menu.

Dentro de `on_close`, `menu.isOpen(player)` já pode retornar `false`. Leia os slots com `menu.items(player)` antes de abrir outro menu. Depois disso, você receberá o inventário novo.

[Guia completo em inglês](/plugin-dev/zig/menus)
