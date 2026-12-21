# Adding a function

Suppose our minigame reads a list of player UUIDs from a file. A player reports that they can’t join. We’d like to tell the person who wrote the file which line to fix.

We already have [`uuid.parse`](./methods#free-functions). We could call it once for each line. Let’s add a function that takes the whole list in one call and keeps the line numbers intact. We’ll call it `parse_many`.

## What should a bad line do?

Say we read three lines.

```text
550e8400-e29b-41d4-a716-446655440000
alex
00000000-0000-0000-0000-000000000000
```

If we skip `alex`, the third UUID moves up a line. If we stop at the first error, the person editing the file has to run the plugin again to find the next one.

We can return one [optional UUID](./type-mapping#containers) per line. The plugin gets `[Some(…), None, Some(…)]`. It can decide whether to reject the file or let the other two players join.

## Add it next to parse {#host}

Start with an active development contract. We’ll use the `0.2.1` package in this example. If your contract is frozen, [prepare and activate its successor](./commands#freeze) first. Use the package version that introduces the function for `since`.

Open [uuid.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/955d6f395/crates/pumpkin-plugin-host/src/uuid.rs) in `pumpkin-plugin-host`. The module already imports `api` and defines `Uuid`. Add just the function in the first tab. The second tab shows what you should get after generation.

::: code-group

```rust [uuid.rs]
/// Parses one UUID per entry, keeping invalid entries in place.
#[api(since = "0.2.1")]
#[must_use]
pub fn parse_many(entries: &[String]) -> Vec<Option<Uuid>> {
    entries.iter().map(|entry| parse(entry)).collect()
}
```

```wit [uuid.wit]
/// Parses one UUID per entry, keeping invalid entries in place.
@since(version = 0.2.1)
parse-many: func(entries: list<string>) -> list<option<uuid>>;
```

:::

`parse` already knows which strings make a valid UUID. Using it here keeps both functions in agreement. Notice the `map`. Changing it to `filter_map` would lose the very information we wanted to keep.

Why don’t we have to register the function anywhere? The [plugin world](https://github.com/Pumpkin-MC/Pumpkin/blob/955d6f395/crates/pumpkin-plugin-wit/v0.2/plugin.wit) already imports `uuid`. The compiler picks up public functions marked with `#[api]` in that module. There’s no player handle or server context involved.

## Update the local SDK {#generate}

From the root of Pumpkin, run the following commands.

```sh
cargo run --locked -p pumpkin-codegen -- event-wit-sync
git diff -- crates/pumpkin-plugin-wit crates/pumpkin-plugin-api
```

Look for `parse-many` in `v0.2/uuid.wit` and in the SDK’s `wit/plugin.wit`. In `src/generated/sdk.rs`, look for `parse_many` alongside `parse` and `to_string`. The SDK’s `bindings.rs` can stay exactly the same. Its macro reads the updated WIT when you build the plugin.

The server gets its own [generated implementation](./internals#host). Build it and check that the files you just generated agree with the source.

```sh
cargo check --locked -p pumpkin-wasm-host
cargo run --locked -p pumpkin-codegen -- api check
```

## Do we need a migration? {#compatibility}

An existing plugin still calls `parse` with one string. We’ve left that call alone. There’s no old call to `parse-many` to translate, so there’s nothing to add to `migration.json` for this function.

Now imagine we’d changed `parse` itself to take a list. We’d have to wrap the old string in a list and turn the result back into a single option. A [rename](./compatibility#arguments) alone couldn’t do that.

If your checkout contains two successive contracts, [compare them](./commands#compare). Look for the addition under `pumpkin:plugin/uuid/parse-many`. On a checkout with only one contract, use `api check` and review the diff above.

## Call it from the plugin {#plugin}

Build your plugin against the SDK you just updated. For example, if the plugin and Pumpkin are sibling directories, the dependency in the plugin’s `Cargo.toml` looks like this.

```toml
[dependencies]
pumpkin-plugin-api = { path = "../Pumpkin/crates/pumpkin-plugin-api" }
```

Here’s the part of our plugin that collects the bad line numbers. Pass it the lines in file order, including blank lines.

```rust
use pumpkin_plugin_api::uuid;

pub fn invalid_rows(entries: &[String]) -> Vec<usize> {
    uuid::parse_many(entries)
        .iter()
        .enumerate()
        .filter_map(|(i, id)| id.is_none().then_some(i + 1))
        .collect()
}
```

Now we *can* use `filter_map`. We’ve already paired each result with its position. The first line in a file is line 1, so we add one to the index.

Rebuild the plugin and load it on a server built with the new function. For the three lines above, `invalid_rows` should return `[2]`. Correct the second line and it should return an empty list.

If Rust can’t find `parse_many`, check [which SDK Cargo picked](./methods#sdk). If the plugin builds but the host can’t link `parse-many`, check the server binary. A plugin that imports the new function needs a host that provides it.
