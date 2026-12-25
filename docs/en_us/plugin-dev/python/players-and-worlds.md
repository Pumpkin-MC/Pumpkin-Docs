# Players, Worlds, and Entities

The script API wraps Pumpkin's server resources with Python properties and
methods. You can get a `Player` from an [event](./events), a
[command](./first-command), or a server lookup such as `ctx.server.player(name)`.
A lookup returns `None` if the player is offline.

## Working with players

Add this `main.py` to the script plugin from the [Quick Start](./quick-start).
It registers an operator-only `/restore` command:

```python [main.py]
from pumpkin_api.simple import Player, Sound, register_command


def on_load():
    register_command(restore, default="op")


async def restore(player: Player):
    player.health = player.max_health
    await player.set_food(20)
    player.title("Restored!", "Health and hunger refilled")
    player.play_sound(Sound.ENTITY_PLAYER_LEVELUP)
```

Players also expose their current world, position, and [inventory](./items).

## When to use `await`

An SDK method declared with `async def` returns a coroutine when called.
Use `await` to run it and get its result. Make the enclosing callback
`async def` too. Properties and synchronous methods are used directly.

| Operation | Use |
| --- | --- |
| Read a name or set health | `player.name`, `player.health = player.max_health` |
| Set food | `await player.set_food(20)` |
| Create and give an item | `item = await Item.create("diamond")`, then `await player.give(item)` |
| Read an inventory slot or a menu slot | `player.inventory[slot]`, `await menu.get(slot)` |

## Changing a world and spawning entities

To try this helper as a command, add `register_command(place_marker, default="op")`
to `on_load` in the example above:

```python
async def place_marker(player: Player):
    world = player.world
    position = player.position.offset(x=2).block()
    if not await world.set_block(position, "oak_log", properties={"axis": "x"}):
        player.send_message("Could not place the marker block.")
        return

    x, y, z = position
    marker = await world.spawn_entity("armor_stand", (x + 0.5, y + 1, z + 0.5))
    marker.custom_name = "Marker"
    marker.name_visible = True
```

`Position` has `x`, `y`, and `z` fields plus helpers such as `offset()` and
`distance(other)`. `Position.block()` floors each coordinate, so `-0.5`
becomes `-1`. World block operations also floor coordinates.

`Entity` exposes shared properties such as position and custom name.
Use `entity.living` for health and equipment or `entity.mob` for AI and
navigation. These views are `None` when unavailable.
For operations outside the script API, wrappers expose the generated
resource through `.raw`.
