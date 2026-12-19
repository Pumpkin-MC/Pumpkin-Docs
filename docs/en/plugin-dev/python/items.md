# Items, Inventories, and Recipes

Use `Item` to create stacks and customize them before giving them to a
player or placing them in a menu. The examples use the script plugin from
the [Quick Start](./quick-start).

## Creating and giving items

This operator-only command gives the player a named item. If their
inventory is full, it drops the leftovers:

```python [main.py]
from pumpkin_api.simple import Item, Player, register_command


def on_load():
    register_command(reward, default="op")


async def reward(player: Player):
    diamond = await Item.create("diamond", count=3, name="Reward", glint=True)
    await diamond.set_lore("A shiny reward")
    await player.give(diamond, drop_leftover=True)
```

By default, `await player.give(item)` returns a leftover `Item`, or `None`
if the entire stack fit. The SDK copies items when handing them to
inventories or menus, so you can reuse the original stack.

Read a slot with `player.inventory[slot]` (`None` if empty). The returned
item is detached from the slot. After editing it, call
`await inventory.set(slot, item)` to apply your changes. Use
`inventory.count("diamond")` to count matching items or
`await inventory.take(slot)` to remove and return a stack.
The player inventory also exposes `main_hand`, `off_hand`, `armor`, and
`selected_slot`. See [When to use `await`](./players-and-worlds#when-to-use-await)
for the difference between reading an inventory slot and reading a menu slot.

## Opening a menu

Add `Menu` to the imports above and register `showcase` with
`register_command(showcase)` in `on_load`:

```python
async def showcase(player: Player):
    menu = Menu("Rewards", rows=3)
    filler = await Item.create("gray_stained_glass_pane", name=" ")
    await menu.fill(filler)
    await menu.set(13, await Item.create("diamond", name="Example reward"))
    await menu.lock()
    await menu.open(player)
```

Chest menus can have one to six rows. Slots start at zero, so slot 13
is the center of a three-row menu. `lock()` prevents taking or placing
items. Create a new menu for each open; opening it hands the menu to Pumpkin.

To respond to clicks or closes, register `on_inventory_click` or
`on_inventory_close` with [`listen`](./events). Click events provide a
screen type (`event.window_type`) when available, a slot, and the
clicked item (`event.clicked_item`) when present. Neither the wrapper nor
`event.raw` identifies which menu instance was clicked. A screen type and
slot number can match multiple menus, so they cannot reliably identify a
button in a particular menu.

## Registering recipes

Use `ctx.recipes` from an async `on_load` to add recipes:

```python [main.py]
async def on_load(ctx):
    await ctx.recipes.shaped(
        "extra_torches",
        ["C", "S"],
        {"C": ["coal", "charcoal"], "S": "stick"},
        "torch",
        count=5,
    )
    await ctx.recipes.shapeless("wheat_to_bread", ["wheat"] * 3, "bread")
    await ctx.recipes.cooking(
        "roasted_potato", "potato", "baked_potato",
        station="smoking", ticks=100, experience=0.35,
    )
```

A shaped recipe uses one character per ingredient and a space for each
empty slot. Ingredients accept item names, tags such as
`"#minecraft:logs"`, or lists of alternative item names. Recipe IDs without
a namespace use the plugin's normalized name; bare item names use
`minecraft`. Recipe outputs specify an item type and a count.
