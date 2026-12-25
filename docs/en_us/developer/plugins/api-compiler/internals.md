<script setup>
import ApiCompiler from '../../../../.vitepress/components/ApiCompiler.vue'
</script>

# Compiler internals

In [Adding a function](./adding-a-function), we wrote `parse_many` with a slice of strings. The WIT says `list<string>`. If you open the generated host implementation, you’ll find a `Vec<String>`. Where did the slice go?

It’s still there. The compiler keeps the Rust signature around even after it has enough information to write the WIT. Let’s follow that argument through the build.

<ApiCompiler diagram="internals" left="Cargo" right="Codegen" />

## Reading the Rust source {#source}

Start at [`api::collect`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L672). It opens `pumpkin-plugin-host/src/lib.rs` and calls `syn::parse_file`. The result is a Rust syntax tree. A `pub mod uuid;` item tells the collector to open `uuid.rs`. It can also read an inline module or a directory with a `mod.rs`.

Inside the module, `parse_many` is a function item. The collector can see its attributes, documentation, arguments and return type. It doesn’t need to run the function to find out what it returns. Changing `map` to `filter_map` in the body could break our plugin even if the signature never changed.

There’s a limit to what we can learn from syntax. If two modules both define a `Player`, the name alone won’t tell us which resource a function uses. The compiler follows explicit imports and [looks up definitions by Rust path](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/sources.rs). It can follow local workspace dependencies. Use an explicit import for a type in a public signature. The collector doesn’t expand glob imports like rustc does.

Before reading signatures, the compiler [indexes declarations](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L459-L536) by interface and WIT type name. That lets `boss_bar` import `player` even if the collector visits `boss_bar` first. Modules sharing `API_INTERFACE` contribute to the same index. A local handle needs no WIT `use`, even when another module declares it.

## What survives the read? {#ir}

The compiler collects the declarations for an interface into an [`Interface`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L557). Each exported function becomes an [`Operation`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L370). These Rust structs are the intermediate representation, or IR. Here are the fields we care about for `parse_many`, shown as JSON so you can see the nesting.

::: code-group

```rust [Rust]
#[api(since = "0.2.1")]
#[must_use]
pub fn parse_many(entries: &[String]) -> Vec<Option<Uuid>> {
    entries.iter().map(|entry| parse(entry)).collect()
}
```

```json [Operation]
{
  "path": "pumpkin_plugin_host::uuid::parse_many",
  "name": "parse-many",
  "kind": "Function",
  "execution": "Sync",
  "params": [
    { "Guest": ["entries", { "Slice": { "Scalar": "String" } }] }
  ],
  "result": { "List": { "Option": { "Named": "Uuid" } } },
  "gate": { "since": "0.2.1" }
}
```

```wit [WIT]
@since(version = 0.2.1)
parse-many: func(entries: list<string>) -> list<option<uuid>>;
```

:::

Look at `Slice` in the argument and `List` in the result. Both turn into `list` in [operations.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/operations.rs). If we only kept the WIT, we’d have to guess whether to pass the vector into the Rust function or lend it a slice.

`Guest` means the plugin supplies this argument. A [host context](./methods#errors) gets its own `Context` entry. The compiler needs to know where to insert it when calling Rust, even though it never appears in the WIT.

### Events take a different route

[`events::collect`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/events/mod.rs#L133) walks the event modules in `pumpkin-core`. It records the fields of each event, whether a handler can cancel it and how to apply changes after a callback.

Take `PlayerTeleportEvent`. The Rust field is called `from`. The plugin reads `from-position`. And although `yaw` belongs to the same Rust struct, a plugin reads it through [a separate record](./events#teleport).

The active contract decides how those fields fit the published event order and accessors. To see both stages for yourself, compare [`event-ir` and the versioned event output](./commands#inspect). The JSON in the tab above shows an operation. Those commands print events.

## Resolving the package {#resolve}

At this point we have declarations from Rust, event accessors and WIT that already exists in the package. A Rust module can add methods to a resource declared in another file. We have to assemble the interfaces before we know whether all the names line up.

[`resolve_package`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L354) feeds the files into a `wit_parser::SourceMap` and resolves them together. For example, the `uuid` in `option<uuid>` now refers to a specific record. A missing import or a cycle between interfaces can stop the build here.

The host generator [checks each backing handle](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L371-L385) against the resolved package. This catches a misspelled resource even if no generated method uses it. A type with the right name but the wrong kind also fails this check.

A valid WIT package can still disagree with Rust. If we put [`generate_from`](./methods#generating-enum-conversions) on an import, the compiler checks the resolved WIT type before it writes the conversions. A record with the right name still fails this check because the compiler needs enum cases to match against the Rust variants.

## What Cargo builds {#host}

The Wasm host’s [build script](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs) calls [`prepare_bindings`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L402). Open `api_host.rs` under the host’s `OUT_DIR` and search for `fn parse_many` after adding the example. Here’s the generated method with the formatting cleaned up.

```rust
fn parse_many(
    &mut self,
    arg_0: Vec<String>,
) -> wasmtime::Result<Vec<Option<crate::pumpkin::plugin::uuid::Uuid>>> {
    Ok(pumpkin_plugin_host::uuid::parse_many(&arg_0)
        .into_iter()
        .map(|item| item.map(Into::into))
        .collect())
}
```

There’s our slice. The host owns `arg_0` for the duration of the call. It can lend the vector to `parse_many` and drop it afterwards. On the way back, the inner `map` converts each UUID to the bindings’ record and leaves every `None` in place.

You’ll find a few other files beside `api_host.rs`.

| Output | Where it comes into play |
| --- | --- |
| `wit/` | The assembled interfaces for this build. |
| `common.wit` and `wit_path.rs` | The world used by Wasmtime and the macros that give the binding generators their input paths. |
| `event_bindings.rs` | Connects event kinds and accessors to the Rust events on the server. |
| `runtime_tracks.rs` | Contains generated code for [cross-version imports](./compatibility#automatic). |
| `legacy_managers.rs` | Holds generated support for historical manager handles when needed. |

Cargo can reuse `OUT_DIR`. The compiler checks a fingerprint of its inputs and the generated outputs before reusing a build. When regenerating, it also removes WIT files that no longer belong to the package. Leaving one behind could make a deleted interface appear to exist.

## What the plugin builds {#sdk}

A plugin author can install the Rust SDK without ever building Pumpkin. That’s why [`sync_package`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L51) also prepares a copy of the package inside `pumpkin-plugin-api`.

- `wit/plugin.wit` contains all the interfaces under one package header. The compiler resolves the combined file again and checks the full package version.
- `src/generated/bindings.rs` tells `wit_bindgen` which world to generate from that file when the SDK builds.
- `src/generated/sdk.rs` exposes the [SDK’s imports and convenience methods](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/sdk.rs).
- `src/generated/event_bindings.rs` tells the SDK which accessors go with each event.

That gives us a useful way to narrow down a missing function. If `parse-many` exists in the host’s `wit/uuid.wit` but is missing from the SDK’s `wit/plugin.wit`, [regenerate the snapshot](./commands#generate). If it’s in both, check which copy of the SDK the plugin depends on.

<style scoped>
@media (max-width: 420px) {
  th, td, table code { overflow-wrap: anywhere; }
}
</style>
