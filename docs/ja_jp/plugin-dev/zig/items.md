# アイテム

`pumpkin.item` は構造体リテラルからアイテムスタックを構築し、プラグイン独自のアイテムを後から識別し、プレイヤーにアイテムを渡したり取り上げたりします。

## アイテムを構築する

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

必須なのは `id` だけです。`item.Spec` のフィールドは次のとおりです:

| フィールド | 設定する内容 |
| --- | --- |
| `id`, `count` | アイテムとその個数。`count` は設定しない限り 1 です。 |
| `name` | [テキストスパン](./text)で作る名前。バニラのカスタム名と違い、`italic` を設定しない限り斜体になりません。 |
| `lore` | 名前の下の行。1 行につき 1 つのスパンのリストです。 |
| `italic` | 名前と lore のデフォルトスタイル。設定しない限り `false` です。スパンに明示的なスタイルがある場合はそちらが優先されます。 |
| `enchants` | エンチャントとそのレベル（`{ .sharpness, 5 }` など）。 |
| `custom_enchants` | データパックのエンチャントを ID で指定します。 |
| `modifiers` | 属性修飾子。`operation` は `.add`、`slot` は `.main_hand` が設定しない場合の値です。複数の修飾子が同じ属性に影響する場合は `id` を設定してください。 |
| `unbreakable` | アイテムが耐久値を失わないかどうか。 |
| `glint` | エンチャントされたかのようにアイテムを光らせます。 |
| `rarity` | `.common`、`.uncommon`、`.rare`、`.epic`。名前の色を決めます。 |
| `max_stack_size` | 1 スロットに入る個数。 |
| `max_damage`, `damage` | アイテムの耐久値と、そのうち使用済みの量。 |
| `custom_model_data` | リソースパックがモデルを選ぶための数値。 |
| `data` | プラグインがアイテムに保存する値。下記を参照してください。 |

メニューのアイコンも `item.Spec` なので、[メニュー](./menus)のボタンは `build` が作れるものを何でも表示できます。`id` のない修飾子は `<plugin>:<attribute>` を使います。同じ id を持つ修飾子は互いに置き換わります。

## 自分のアイテムを識別する

`data` の値はアイテムにプラグイン名の下で保存されるので、他のプラグインと衝突しません。文字列、整数、浮動小数点数、真偽値にでき、アイテムがどこへ移動してもアイテムに残ります。プラグインが独自のアイテムを、同じ id を持つバニラのアイテムと区別する方法です:

```zig
fn onInteract(_: pumpkin.Server, ev: *pumpkin.EventData(.player_interact)) void {
    if (ev.action != .right_click_air and ev.action != .right_click_block) return;
    const held = item.held(ev.player) orelse return;
    if (!item.is(held, "id", "excalibur")) return;
    ev.player.setHealth(ev.player.getMaxHealth());
}
```

`item.held(player)` はプレイヤーのメインハンドのアイテムを返します。`item.is(stack, key, value)` は文字列値を確認し、`item.get(stack, key)` は保存された任意の値を `item.Value` として返し、`item.set(stack, key, value)` は値を保存します。

`item.setIn(stack, namespace, key, value)` と `item.getIn(stack, namespace, key)` は、プラグイン名の代わりに明示的な名前空間を使います。他のプラグインと共有するデータに使ってください。

## アイテムを変更する

`item.edit` は `build` と同じ種類のリテラルを受け取りますが、指定したフィールドだけを変更し、それ以外はすべて保持します:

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

インベントリから取り出したアイテムはコピーなので、変更したら戻してください。`item.editHeld(player, changes)` はメインハンドのアイテムに対して両方を行います。

`edit` には `build` にないフィールドがいくつかあります。`lore` は lore 全体を置き換え、`add_lore` はその後に行を追加します。レベル 0 のエンチャントは削除されます。`remove_modifiers` は指定した属性の修飾子を削除し、`remove_data` は指定したキーの保存値を削除します。`.damage = 0` はアイテムを修復します。

アイテムを読むには、`item.enchantLevel` と `item.customEnchantLevel` がエンチャントのレベルを返し、なければ 0 を返します。`item.damage` は使用済みの耐久量を返します。`item.maxDamage` は `max_damage` で設定した耐久値を返し、デフォルトの耐久値を維持するアイテムでは `null` を返します。

## 付与と回収

```zig
const left = item.give(player, item.build(.{ .id = "minecraft:bread", .count = 100 }));
if (left > 0) sender.sendMessage(msg.fmt(.yellow, "{d} bread didn't fit.", .{left}));

if (!item.take(player, .{ .id = "minecraft:bread" }, 5)) return cmd.fail("you need 5 bread");
```

`item.give` はバニラの `/give` と同じ順序でプレイヤーのインベントリにアイテムを入れます。まずメインハンド、オフハンド、残りのインベントリにある同じアイテムのスタックを満たし、次に空きスロットをホットバーから埋めます。スタックサイズを超える個数は複数のスロットに分散されます。渡されたスタックを消費し、入らなかった個数を返します。その結果は数値であり、アイテムのハンドルではありません。残りはドロップもスタックとして返却もされません。プラグインが残りを返す必要がある場合は、独立したコピーを保持してください。

`item.room(player, stack)` はインベントリとオフハンドの一致する空き容量を数えます。空のオフハンドも数えますが、`give` は占有された一致するオフハンドしか補充しません。そのため結果は `give` が挿入する量を過大に見積もることがあり、取引全体が収まる保証にはなりません。

`item.take(player, match, amount)` はバニラの `/clear` と同じ順序でアイテムを取ります。プレイヤーの所持数が `amount` より少ない場合は何も取らず `false` を返すので、取引が中途半端に終わることはありません。`item.count(player, match)` は一致するアイテムを数え、`item.has(player, match, amount)` は少なくとも `amount` 個あるかを確認します。

`match` は `.{ .id = "minecraft:bread" }` のように id で、または `.{ .data = .{ .key = "id", .value = .{ .string = "excalibur" } } }` のように保存値でアイテムを選びます。id は `minecraft:` 名前空間の有無どちらでも書けます。

**ほぼ満杯のインベントリで試してください。** 空きが 3 個分ある状態で、一致するアイテムを 10 個渡します。`give` は `7` を返し、スタックを消費します。元の 10 個で再試行すると最初の 3 個が重複します。残りの 7 個を保存するか、購入のその部分を返金してください。対照的に、`take` は何かを取り除く前に全量を確認します。

## アイテム API を直接使う

`build` はプラグイン API のアイテムハンドルである `pumpkin.item.ItemStack` を返します。`getRegistryKey`、`getCount`、`getEnchantments`、`getLore` などのメソッドは、イベントやインベントリを含むどこから来たスタックでも動作します。

`item.copy(stack)` はホストの `clone()` を呼びます。`item.canStack(a, b)` は、生のメソッドが引数を消費するため `a.isSimilar(b.clone())` を呼びます。どちらのヘルパーも元のハンドルを使えるままにします。

`examples/items.zig` はこれらをまとめています。認識して強化する剣、複数のスロットに分散されるパン、そして取引です。

## アイテムデータのスタイルと共有

名前と lore のデフォルトには仕様の `italic` を設定し、個別の上書きにはスパンのスタイルを使ってください。2 つのボーナスが同じ属性に影響する場合は、修飾子に異なる ID を付けてください:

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

`item.edit` の `remove_modifiers` は、他のプラグインが書いた ID も含め、要求した属性のすべての修飾子を削除します。明示的な ID は修飾子を追加するときの置き換えの衝突を防ぎますが、その削除操作の対象を狭めはしません。

別のコピーを変更せずに 1 つのコピーを編集するには、`item.copy(original)` を呼び、返されたスタックを編集して、そのコピーを対象のインベントリに入れます。Zig のハンドル値をコピーするだけでは新しいスタックはできません。[ハンドルとメモリ](./memory)はリソースの所有権と消費されるハンドルを扱っています。
