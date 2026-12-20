# Itens

Use este trecho em uma função com acesso a `player`. Identifique a espada pela chave em `data`, mesmo se o jogador mudar o nome dela.

<!-- @include: @/en_us/plugin-dev/zig/items.md#example -->

O retorno de `item.give` indica quantos itens ficaram de fora. Confira esse número ao vender algo. A função assume a propriedade da pilha. Se precisar de uma cópia, chame `item.copy` antes.

Tente entregar dez itens quando só cabem três. `give` consome a pilha e retorna `7`. Entregue apenas os sete restantes ou devolva o valor correspondente. Se faltarem itens, `take` não remove nenhum.

[Guia completo em inglês](/plugin-dev/zig/items)
