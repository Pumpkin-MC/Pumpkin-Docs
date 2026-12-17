# Items

`pumpkin.item` builds item stacks from struct literals, recognizes the plugin's own items later, and gives items to players or takes them away.

## Building an Item

<!-- #region example -->
```zig
const item = pumpkin.item;

const sword = item.build(.{
    .id = "minecraft:diamond_sword",
    .name = &.{.{ .text = "Excalibur", .color = .gold, .bold = true }},
    .lore = &.{
        &.{.{ .text = "Drawn from the stone", .color = .gray }},
        &.{.{ .text = "Right click to heal", .color = .yellow }},
    },
    .enchants = &.{.{ .sharpness, 5 }},
    .modifiers = &.{.{ .attribute = .attack_damage, .amount = 10 }},
    .unbreakable = true,
    .rarity = .epic,
    .data = &.{.{ .key = "id", .value = .{ .string = "excalibur" } }},
});
_ = item.give(player, sword);
```
<!-- #endregion example -->

Only `id` is required. These are the fields of `item.Spec`:

| Field | Sets |
| --- | --- |
| `id`, `count` | The item and how many there are. `count` is 1 unless you set it. |
| `name` | The name, made of [text spans](./text). Unlike vanilla custom names, it isn't italic unless you set `italic`. |
| `lore` | The lines under the name, one list of spans per line. |
| `italic` | The default style for the name and lore, `false` unless set. An explicit style on a span takes precedence. |
| `enchants` | Enchantments and their levels, such as `.{ .sharpness, 5 }`. |
| `custom_enchants` | Enchantments from data packs, by id. |
| `modifiers` | Attribute modifiers. `operation` is `.add` and `slot` is `.main_hand` unless you set them. Set `id` when several modifiers affect the same attribute. |
| `unbreakable` | Whether the item never loses durability. |
| `glint` | Makes the item shimmer as if it were enchanted. |
| `rarity` | `.common`, `.uncommon`, `.rare` or `.epic`, which colors the name. |
| `max_stack_size` | How many fit in one slot. |
| `max_damage`, `damage` | The item's durability, and how much of it is used up. |
| `custom_model_data` | A number a resource pack uses to pick a model. |
| `data` | Values the plugin stores on the item, see below. |

Menu icons are `item.Spec`s too, so a [menu](./menus) button can show anything `build` makes. A modifier without an `id` uses `<plugin>:<attribute>`; modifiers with the same id replace each other.

## Recognizing Your Items

Values in `data` are stored on the item under the plugin's name, so they can't clash with other plugins. They can be strings, integers, floats or booleans, and stay on the item wherever it goes. They are how a plugin tells its own items apart from vanilla ones with the same id:

```zig
fn onInteract(_: pumpkin.Server, ev: *pumpkin.EventData(.player_interact)) void {
    if (ev.action != .right_click_air and ev.action != .right_click_block) return;
    const held = item.held(ev.player) orelse return;
    if (!item.is(held, "id", "excalibur")) return;
    ev.player.setHealth(ev.player.getMaxHealth());
}
```

`item.held(player)` returns the item in the player's main hand. `item.is(stack, key, value)` checks for a string value, `item.get(stack, key)` returns any stored value as an `item.Value`, and `item.set(stack, key, value)` stores one.

`item.setIn(stack, namespace, key, value)` and `item.getIn(stack, namespace, key)` use an explicit namespace instead of the plugin's name. Use them for data shared with another plugin.

## Changing an Item

`item.edit` takes the same kind of literal as `build`, but only changes the fields you give it and keeps everything else:

```zig
fn upgrade(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
    const player = sender.asPlayer() orelse return cmd.fail("only players can upgrade a sword");
    const sword = item.held(player) orelse return cmd.fail("hold Excalibur to upgrade it");
    if (!item.is(sword, "id", "excalibur")) return cmd.fail("hold Excalibur to upgrade it");
    const level = item.enchantLevel(sword, .sharpness);
    item.edit(sword, .{ .enchants = &.{.{ .sharpness, level + 1 }} });
    item.setHeld(player, sword);
    return cmd.ok(1);
}
```

An item taken from an inventory is a copy, so after changing it, put it back. `item.editHeld(player, changes)` does both for the item in the main hand.

`edit` has a few fields `build` doesn't. `lore` replaces the whole lore and `add_lore` adds lines after it. An enchantment with level 0 is removed. `remove_modifiers` removes the modifiers of the given attributes, and `remove_data` the stored values with the given keys. `.damage = 0` repairs the item.

To read an item, `item.enchantLevel` and `item.customEnchantLevel` return the level of an enchantment, or 0 without it. `item.damage` returns how much durability is used up. `item.maxDamage` returns the durability set with `max_damage`, and `null` for items that keep their default durability.

## Giving and Taking

```zig
const left = item.give(player, item.build(.{ .id = "minecraft:bread", .count = 100 }));
if (left > 0) sender.sendMessage(msg.fmt(.yellow, "{d} bread didn't fit.", .{left}));

if (!item.take(player, .{ .id = "minecraft:bread" }, 5)) return cmd.fail("you need 5 bread");
```

`item.give` puts items in the player's inventory in the same order as vanilla's `/give`: it first tops up stacks of the same item in the main hand, the off hand and the rest of the inventory, then fills empty slots, hotbar first. Counts above the stack size are spread over several slots. It consumes the supplied stack and returns how many items did not fit. That result is a count, not an item handle; leftovers are not dropped or returned as stacks. Keep an independent copy when your plugin needs to return leftovers.

`item.room(player, stack)` counts matching capacity in the inventory and offhand. It also counts an empty offhand, while `give` only tops up an occupied matching offhand. Its result can therefore overestimate what `give` will insert; it is not a guarantee that a complete trade will fit.

`item.take(player, match, amount)` takes items in the same order as vanilla's `/clear`. If the player has fewer than `amount`, it takes nothing and returns `false`, so it can't leave a trade half done. `item.count(player, match)` counts the matching items, and `item.has(player, match, amount)` checks for at least `amount` of them.

The `match` selects items either by id, as `.{ .id = "minecraft:bread" }`, or by a stored value, as `.{ .data = .{ .key = "id", .value = .{ .string = "excalibur" } } }`. Ids can be written with or without the `minecraft:` namespace.

**Test a nearly full inventory.** Give ten matching items with room for three. `give` returns `7` and consumes the stack. Retrying the original ten duplicates the first three. Store the seven still owed or refund that part of the purchase. In contrast, `take` checks the full amount before removing anything.

## Using the Item API Directly

`build` returns a `pumpkin.item.ItemStack`, the item handle of the plugin API. Its methods, such as `getRegistryKey`, `getCount`, `getEnchantments` and `getLore`, work on stacks from anywhere, including events and inventories.

`item.copy(stack)` calls the host’s `clone()`. `item.canStack(a, b)` calls `a.isSimilar(b.clone())` because the raw method consumes its argument. Both helpers leave the original handles usable.

`examples/items.zig` puts all of this together: a sword it recognizes and upgrades, bread spread over several slots, and a trade.

## Styling and Sharing Item Data

Set `italic` on the spec for a name and lore default, and use span styles for individual overrides. Give modifiers distinct IDs when two bonuses affect the same attribute:

```zig
const sword = item.build(.{
    .id = "minecraft:diamond_sword",
    .italic = true,
    .name = &.{.{ .text = "Excalibur", .italic = false, .color = .gold }},
    .modifiers = &.{
        .{ .attribute = .attack_damage, .id = "my-zig-plugin:base_damage", .amount = 5 },
        .{ .attribute = .attack_damage, .id = "my-zig-plugin:bonus_damage", .amount = 2 },
    },
});
item.setIn(sword, "shared", "owner", .{ .string = player.getName() });
const owner = item.getIn(sword, "shared", "owner");
```

`remove_modifiers` in `item.edit` removes every modifier for the requested attribute, including IDs written by other plugins. Explicit IDs prevent replacement collisions when adding modifiers; they do not narrow that removal operation.

To edit one copy without changing another, call `item.copy(original)`, edit the returned stack and put that copy into the destination inventory. Copying a Zig handle value alone does not create a new stack. [Handles and Memory](./memory) covers resource ownership and consumed handles.
