# Perguntas no chat

Após `/quantity`, digite `0` e depois `12`. A primeira resposta repete a pergunta. A segunda é aceita.

<!-- @include: @/en_us/plugin-dev/zig/prompts.md#example -->

A pergunta expira em 30 segundos. O jogador pode sair antes com `cancel`. Para manter a resposta privada, o manipulador de `prompt.listen` precisa conseguir cancelar o envio da mensagem.

Digite um número inválido aos 29 segundos de uma pergunta de 30 segundos. Com `retry` sobra cerca de um segundo. Para renovar o prazo, faça uma nova pergunta no handler e retorne `prompt.done()`.

[Guia completo em inglês](/plugin-dev/zig/prompts)
