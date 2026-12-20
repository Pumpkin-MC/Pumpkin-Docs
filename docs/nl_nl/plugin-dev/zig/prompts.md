# Vragen in de chat

Typ na `/quantity` eerst `0` en daarna `12`. De eerste invoer herhaalt de vraag. De tweede wordt geaccepteerd.

<!-- @include: @/en_us/plugin-dev/zig/prompts.md#example -->

De vraag verloopt na 30 seconden. Met `cancel` kan de speler eerder stoppen. De handler van `prompt.listen` moet het chatbericht kunnen tegenhouden om het antwoord privé te houden.

Geef na 29 van de 30 seconden een ongeldig getal op. Na `retry` blijft ongeveer één seconde over. Stel in de handler een nieuwe vraag en geef `prompt.done()` terug voor een nieuwe termijn.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/prompts)
