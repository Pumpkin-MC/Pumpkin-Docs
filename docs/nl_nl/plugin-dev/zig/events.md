# Events

Zet de naam van het event in `events` en gebruik dezelfde naam bij `EventData`. Probeer beide handlers afzonderlijk uit.

<!-- @include: @/en_us/plugin-dev/zig/events.md#example -->

Een chatbericht met `spoiler` wordt tegengehouden. Een afgebroken blok verdwijnt zonder voorwerpen te laten vallen. De SDK schrijft de wijzigingen terug zodra de handler klaar is. Gebruik `.blocking = false` als je alleen wilt observeren.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/events)
