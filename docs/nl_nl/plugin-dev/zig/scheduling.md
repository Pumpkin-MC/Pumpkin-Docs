# Taken plannen

Na één minuut verschijnt er een aankondiging. De tweede taak schrijft elke vijf minuten een logregel en slaat zelf geen gegevens op.

<!-- @include: @/en_us/plugin-dev/zig/scheduling.md#example -->

De omrekening gaat uit van 20 ticks per seconde. Bij vertraging wacht je langer. Bewaar de `Task` om later `cancel()` te kunnen aanroepen. Gebruik [tasks.then](./async) voor een antwoord dat later binnenkomt.

`.milliseconds(51)` wordt twee ticks, dus 100 ms bij 20 TPS. Een herhalende taak haalt gemiste beurten niet in. Gebruik de verstreken ticks om de duur te bepalen.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/scheduling)
