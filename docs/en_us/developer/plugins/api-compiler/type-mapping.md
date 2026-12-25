# Type mapping

A plugin asks Pumpkin for a player’s UUID and their current world. It can keep both answers. The UUID is a pair of numbers the plugin now owns. The world is a handle it can pass back to Pumpkin to ask another question.

That distinction is a good place to start when choosing a Rust signature. Should the plugin get a copy of the data, or will it need to use the same object again?

## Numbers, characters and strings {#scalars}

The compiler [recognizes these primitives](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/lib.rs#L91) in `#[api]` declarations. Signed integers change spelling in WIT.

| Rust | WIT |
| --- | --- |
| `bool`, `char` | `bool`, `char` |
| `u8`, `u16`, `u32`, `u64` | Same spelling |
| `i8`, `i16`, `i32`, `i64` | `s8`, `s16`, `s32`, `s64` |
| `f32`, `f64` | `f32`, `f64` |
| `String`, input `&str` | `string` |
| `Vec<u8>`, input `&[u8]` | `list<u8>` |

What about `usize`? A Rust collection uses it for a length, but its width depends on the target. Pick the range the API promises and use a fixed-width type. If you choose `u32`, use `u32::try_from(len)` and decide how to report an out-of-range length. The compiler has no primitive mapping for `usize`, `isize`, `u128` or `i128`. The [UUID record](./methods#free-functions) is one way to carry 128 bits.

### Can I take a slice?

Yes. Say we want a function to look up a block state by name and properties. Here’s how [world_blocks.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/world_blocks.rs) declares its inputs, with the body omitted.

::: code-group

```rust [Rust signature]
pub fn resolve_block_state(
    name: &str,
    properties: Vec<(String, String)>,
) -> Option<u16>
```

```wit [world.wit]
resolve-block-state: func(name: string, properties: list<tuple<string, string>>) -> option<u16>;
```

:::

The host lends `name` to the function and gives it the vector of pairs. Both `&str` and `&[T]` are input forms. A borrowed slice needs scalar or plain named value elements. For a list of tuples like `properties`, use `Vec`. For a list of strings you can take `&[String]`, as we do in [Adding a function](./adding-a-function#host).

The borrow lasts for the call. Return `String` or `Vec<T>` if the plugin needs the data afterwards. A Rust slice here doesn’t promise that the host can read straight from the plugin’s memory. You can see the [vector the host receives](./internals#host) in the generated code.

## Reading nested types {#containers}

Read from the outside in. Where you put `Option` changes which part can be missing.

| Rust | WIT |
| --- | --- |
| `Vec<Option<Uuid>>` | `list<option<uuid>>` |
| `Option<Vec<Uuid>>` | `option<list<uuid>>` |
| `(i32, i32)` | `tuple<s32, s32>` |
| `Vec<(i32, i32)>` | `list<tuple<s32, s32>>` |
| `Result<u32, String>` | `result<u32, string>` |
| `Result<(), String>` | `result<_, string>` |
| `Result<u32, ()>` | `result<u32>` |
| `Result<(), ()>` | `result` |

For a roster, the first row can represent a file with one invalid line between two valid ones. The second row can distinguish a missing file from an empty file, but every entry in a present file must be a UUID.

A tuple needs at least two elements. A function returning `()` has no WIT return value. Inside a `Result`, unit leaves that arm without a payload. You can’t use `()` as an ordinary record field or list element.

### Who handles the error? {#errors}

Suppose our plugin tries to save a world. It can show the player a message if saving fails. The WIT for `save` gives the plugin that choice.

```wit
save: async func() -> result<_, string>;
```

Now look at a permission check. The Rust method takes a host context and returns `HostResult<bool>`. The plugin gets one boolean.

```wit
has-permission: async func(node: string) -> bool;
```

`false` is a successful call. If the host itself fails, there’s no boolean to return. The compiler handles the outer `HostResult` separately. If you need both kinds of failure, `HostResult<Result<T, String>>` keeps the inner result visible to the plugin. See [Host context and errors](./methods#errors) for the allocation case.

## Giving a value a name {#values}

For two chunk coordinates, `(i32, i32)` is usually clear enough. If you have several values of the same type and the order is easy to get wrong, give them field names. A public struct with named public fields becomes a record.

An enum with just unit cases becomes a WIT enum. Give one case a payload and the compiler emits a variant. For instance, a server link can have a built-in label or a custom text component.

::: code-group

```rust [player.rs]
#[api]
pub enum ServerLinkLabel {
    Known(KnownServerLink),
    Custom(TextComponent),
}
```

```wit [player.wit]
variant server-link-label {
    known(known-server-link),
    custom(text-component),
}
```

:::

Each case can carry one value. If a case needs a position and a name, put both in a record and use that record as the payload. For independent options a plugin can combine, use [`#[api(flags)]`](./methods#values) on a struct of booleans.

If another interface already owns the type, [import it](./methods#imports). A second record with the same spelling can give your plugin two different Rust types for what you meant to be the same value.

## Keeping a handle {#handles}

Let’s say we have an imported `Item` resource. The plugin wants to inspect it and then use it again. Compare these two parameter declarations.

| Rust parameter | WIT parameter | After the call |
| --- | --- | --- |
| `item: &Item` | `item: borrow<item>` | The plugin can reuse the handle. |
| `item: Item` | `item: item` | The plugin has transferred the handle. |
| `item: Option<Item>` | `item: option<item>` | A present handle transfers to the host. |
| `items: Vec<Item>` | `items: list<item>` | Every handle in the list transfers to the host. |

The bare resource name in WIT is short for `own<item>`. Transferring a handle doesn’t mean the corresponding game object disappears. It means the caller has given up that handle.

The [compiler’s inventory example](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/tests.rs#L460-L475) allows an absent item too. With `Option<&Item>` the parameter becomes `option<borrow<item>>`. The generated host looks up a present handle before starting the blocking work. It leaves the handle in the resource table.

The same ownership rules apply inside records and variants. For example, [`Text::translate`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs#L46-L51) consumes each substitution in `Vec<TextComponent>`. If a plugin needs to reuse a substitution, it must keep a separate handle.

A method’s `&self` receiver is implicit in the WIT method declaration. Borrowing another handle alongside `&mut self` could give the function two ways to reach the same object. The compiler rejects that combination. If you only read the receiver, use `&self`.

### When a signature is rejected

- **`borrowed resource return is unsupported`**. A borrow ends with the call. Return an owned handle if the plugin needs to make another call, or return a record if it only needs a snapshot.
- **`borrowed strings are supported only as input parameters`**. Use `Vec<String>` for a list of names. A `Vec<&str>` would put borrows inside the list.
- **`nested resource ownership requires an adapter`**. `Option<&Item>` is valid as a parameter, but `Vec<&Item>` and `Vec<Option<&Item>>` are rejected. Use `Vec<Item>` only if the caller can give up every handle. Check the [supported shapes](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L1008) before putting handles inside a container.
- **`expected unit or single-value variant`**. Replace a case like `At(i32, i32)` with `At((i32, i32))` or a case carrying a named record.

Changing a published parameter from `Item` to `&Item` changes what the caller owns after the call. If an old plugin already gives up its handle, see [`take_inputs`](./compatibility#handles) before changing the signature.

<style scoped>
@media (max-width: 420px) {
  th, td, table code { overflow-wrap: anywhere; }
}
</style>
