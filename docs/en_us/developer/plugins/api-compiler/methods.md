# Methods and resources

If you’re adding a method to the plugin API, start in [pumpkin-plugin-host](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/crates/pumpkin-plugin-host/src). Import `pumpkin_macros::api` and put `#[api]` on the function you want to expose. For a method on an existing resource, check the `impl` first. It may already export every public method in the block.

| What you’re changing | Macro options |
| --- | --- |
| [Resource and its methods](#resource) | `resource`, `mapped`, `constructor`, `static_method`, `skip` |
| [WIT name and execution](#execution) | `name`, `blocking` |
| [Errors returned to the plugin](#errors) | `guest_allocation_error` |
| [Where a method appears](#method) | `method`, `resource_method` |
| [Types shared by interfaces](#imports) | `import`, `alias`, `generate_from`, `constants`, `owner`, `mapped` |
| [Value types](#values) | `structural`, `mirror`, `flags` |
| [API versions](#source) | `since`, `deprecated` |

## Free functions

Take [uuid.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/uuid.rs). The plugin passes a string to `parse` and gets a UUID back. There’s no receiver, so we expose `parse` as a free function.

::: code-group

```rust [uuid.rs]
#[api]
#[derive(Clone, Copy)]
pub struct Uuid {
    pub high: u64,
    pub low: u64,
}

#[api]
#[must_use]
pub fn parse(s: &str) -> Option<Uuid> {
    uuid::Uuid::parse_str(s).ok().map(Uuid::from)
}
```

```wit [uuid.wit]
record uuid {
    high: u64,
    low: u64,
}

parse: func(s: string) -> option<uuid>;
```

:::

Try the WIT tab. The plugin gets both numbers back if the string is valid. For an invalid string it gets `none`. There’s no UUID to look up on the server afterwards.

## Resource methods {#resource}

A player works differently. Between two calls to `is_sneaking`, the player can get up. The plugin keeps the same handle and Pumpkin checks the player’s current state on each call.

::: code-group

```rust [player.rs]
pub struct Player(pub Arc<CorePlayer>);

#[api(resource, mapped)]
impl Player {
    /// Returns whether the player is currently sneaking.
    #[must_use]
    pub fn is_sneaking(&self) -> bool {
        self.0.living_entity.entity.is_sneaking()
    }
}
```

```wit [player.wit]
resource player {
    /// Returns whether the player is currently sneaking.
    is-sneaking: func() -> bool;
}
```

:::

Why no `#[api]` on `is_sneaking`? The attribute on the `impl` covers it. The compiler takes the resource name from the receiver type and converts it to kebab-case. `Player` becomes `player` and `CommandNode` becomes `command-node`. `mapped` lets the generated host code wrap the value it finds in the resource table in our [Player](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) tuple struct. The plugin sees neither the `Arc` nor the fields of `CorePlayer`.

### When the receiver has a different name

A plugin holds a `text-component`, but the methods in [text.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs#L13-L51) live on `Text`. Here’s how the two names fit together.

```rust
pub type TextComponent = pumpkin_util::text::TextComponent;

#[repr(transparent)]
#[derive(RefCast)]
pub struct Text {
    component: TextComponent,
}

#[api(resource, name = "text-component", mapped)]
impl Text {
    pub fn text(plain: String) -> TextComponent {
        TextComponent::text(plain)
    }
}
```

`name` keeps the published resource name. The plain alias `TextComponent` matches it by spelling, so the compiler treats the return value as an owned handle. The host uses `Text` as a view when a method borrows that handle. See the two `From` implementations in the linked file for shared and mutable borrows.

Keep the alias unannotated when an `impl` already declares the resource. Use `#[api(resource)]` on an alias only when a handwritten WIT fragment already declares the resource and there’s no generated `impl`. For example, [gametest.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/gametest.rs#L8-L14) binds `SimulatedPlayer` to `SimulatedPlayerHandle` this way.

### Constructors, static functions and ownership

Here’s a small example based on the [compiler tests](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/tests.rs). `Meter` only holds a number, so we can store it directly. Change tabs to see which of the five functions make it into WIT.

::: code-group

```rust [meters.rs]
use pumpkin_macros::api;

pub struct Meter(u32);

#[api(resource)]
impl Meter {
    #[api(constructor)]
    pub fn open(value: u32) -> Self {
        Self(value)
    }

    pub fn read(&self) -> u32 {
        self.0
    }

    pub fn reset(&mut self) {
        self.0 = 0;
    }

    #[api(static_method)]
    pub fn combine(first: &Self, second: Self) -> Self {
        Self(first.0.saturating_add(second.0))
    }

    #[api(skip)]
    pub fn into_inner(self) -> u32 {
        self.0
    }
}
```

```wit [meters.wit]
resource meter {
    constructor(value: u32);
    read: func() -> u32;
    reset: func();
    combine: static func(first: borrow<meter>, second: meter) -> meter;
}
```

:::

- `constructor` turns `open` into the WIT constructor. It takes no receiver and must return its own resource synchronously. Naming a function `new` alone won’t make it a constructor.
- `read` borrows the meter. `reset` borrows it mutably. In both cases you can use the handle again. A mutable receiver can’t also take another borrowed resource that might alias it.
- `static_method` makes the intent explicit. The compiler already treats associated functions without a receiver as static unless you mark them as constructors.
- `skip` keeps `into_inner` available to Rust callers only. Removing it here would make the compiler reject the consuming `self`. Private helpers need no annotation.

What happens to the two handles after `combine(a, b)`? You can still call `a.read()`. Passing `b` by value transferred its handle to the host. Use the returned meter to read the sum.

## Names and execution {#execution}

The Rust method that copies an item stack is called `copy`. The published WIT calls it `clone`. We keep the old spelling with `name` in [item_stack.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/item_stack.rs).

::: code-group

```rust [item_stack.rs]
#[api(name = "clone")]
pub async fn copy(&self) -> Self {
    let cloned = self.0.lock().await.clone();
    Self(Arc::new(Mutex::new(cloned)))
}
```

```wit [item-stack.wit]
clone: async func() -> item-stack;
```

:::

With no override, `get_max_count` becomes `get-max-count`. Use kebab-case for WIT names. You can’t rename a constructor or mark it `static_method`.

If a name is a Rust keyword, use a raw identifier on the host. For example, `#[api] pub fn r#move() {}` exports `move: func();` in WIT. Rust plugins call `move_()`. The SDK uses the same trailing underscore for [function re-exports](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/sdk.rs#L411-L424) and generated forwarding methods.

In [boss_bar.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/boss_bar.rs), `get_health` is an `async fn` and `set_health` is a regular `fn` with `#[api(blocking)]`. The plugin can await both.

```wit [boss-bar.wit]
get-health: async func() -> f32;
set-health: async func(health: f32);
```

| Rust | WIT | What the host does |
| --- | --- | --- |
| `fn` | `func` | Runs the call directly. Use this for short reads like `is_sneaking`. |
| `async fn` | `async func` | Awaits the Rust future in the active plugin context. |
| `#[api(blocking)] fn` | `async func` | Runs synchronous work through `run_blocking` and awaits completion. |

Don’t put `blocking` on an `async fn`. For async or blocking methods on a mapped resource, use `&self`. The host prepares an owned copy of the backing handle before it suspends. It can’t keep a mutable borrow into the table while waiting.

## Host context and errors {#errors}

The boss bar constructor needs a server. Where does it get one? Look at the first parameter in Rust and compare it with the first parameter in WIT.

::: code-group

```rust [boss_bar.rs]
#[api(constructor)]
pub fn new(
    ctx: &HostContext<'_>,
    title: TextComponent,
    color: BossBarColor,
    division: BossBarDivision,
) -> HostResult<Self> {
    // …
}
```

```wit [boss-bar.wit]
constructor(title: text-component, color: boss-bar-color, division: boss-bar-division);
```

:::

Pumpkin supplies `ctx`. The plugin starts with `title`. You can take one shared `&HostContext<'_>` per operation. The outer `HostResult` also stays on the host. If `ctx.require_server()?` fails, the call traps.

A plugin can reasonably expect invalid JSON, though. [Text::from_json](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs) gives the caller an error it can handle.

::: code-group

```rust [text.rs]
#[api(guest_allocation_error)]
pub fn from_json(json: &str) -> Result<TextComponent, String> {
    serde_json::from_str(json).map_err(|error| error.to_string())
}
```

```wit [text.wit]
from-json: static func(json: string) -> result<text-component, string>;
```

:::

`Result` already passes the parse error to the plugin. `guest_allocation_error` covers a second failure. Parsing succeeded, but the host couldn’t insert the new resource into the table. The plugin gets that error as a string too. This option requires `Result<T, String>` where `T` is an owned resource handle declared through a resource alias.

## SDK methods and WIT methods {#method}

Say an `actions` module already has a free function called `ping`. You’d like Rust plugins to call `actor.ping()`. Do you want other SDKs to see a method on `actor` too?

These are two **alternatives** for the same function. The example assumes the `actors` interface already owns the `actor` resource and that `InternalActor` is its backing type.

::: code-group

```rust [Rust SDK only]
#[api(import = "actors")]
pub type Actor = InternalActor;

#[api(method)]
pub fn ping(actor: &Actor) -> u32 {
    actor.latency()
}
```

```rust [All SDKs]
#[api(import = "actors")]
pub type Actor = InternalActor;

#[api(resource_method)]
pub fn ping(actor: &Actor) -> u32 {
    actor.latency()
}
```

:::

With `method`, the WIT still has `ping: func(actor: borrow<actor>) -> u32;` in `actions`. The Rust SDK gets a forwarding method. Use `method = "latency_ms"` if you want to call it `actor.latency_ms()` instead. A borrowed first argument gives you `&self`. An owned one gives you `self` and consumes the handle. This also works on a static function.

With `resource_method`, the compiler puts `ping: func() -> u32;` on the `actor` resource in `actors`. The Rust implementation stays in `actions`. Moving a published free function this way changes the [plugin contract](./compatibility).

The compiler skips an injected `HostContext` when looking for the first guest argument. For `resource_method` that argument must be a direct borrow of a resource alias. Neither `Actor` nor `Option<&Actor>` works here. The only other options you can put alongside `resource_method` are `name`, `blocking` and `guest_allocation_error`.

## Sharing types between interfaces {#imports}

Use `import` for both handles and values. The compiler looks up the declaration in the named interface to decide how to pass the argument. For example, a boss bar can show a title to a player. Both the player and the title are resources.

```rust [boss_bar.rs]
#[api(import = "player")]
pub type Player = Arc<pumpkin_core::entity::player::Player>;

#[api(import = "text")]
pub type TextComponent = pumpkin_util::text::TextComponent;
```

The second alias brings in `text-component` from `text`. Put `mapped` on the resource’s defining `impl` only. The host already knows how to look up the imported handle.

If you’re updating older code, replace `resource = "player"` on an importing alias with `import = "player"`. On the defining `impl Player`, use `resource` instead. Keep `name` when the receiver and resource have different names.

### Importing values

The compiler looks up the Rust alias in kebab case. In `item_stack.rs`, `AttributeModifier` gives us `attribute-modifier` even though the Rust type on the right is called `Modifier`.

```rust [item_stack.rs]
#[api(import = "attributes")]
pub type AttributeModifier = pumpkin_core::entity::attributes::Modifier;

#[api(import = "common", name = "nbt-tree")]
pub type NbtOutput = NbtTag;
```

We use `name` for `NbtOutput` because the type in `common` is called `nbt-tree`. If you need `NbtOutput` in another module, import `nbt-tree` from `common` there too. The Rust alias doesn’t add a type called `nbt-output` to `item-stack.wit`. Both imports use existing conversions. You can find the two `From` implementations for `Modifier` in the [Wasm host](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/item_stack.rs).

### Generating enum conversions

When the Rust variants match the WIT cases, we can ask the compiler to write both `From` implementations. Take `Screen`. We need it in event payloads and when a plugin opens a GUI.

::: code-group

```rust [event_types.rs]
#[api(import = "screens", generate_from)]
pub type Screen = pumpkin_data::screen::WindowType;
```

```rust [gui.rs]
#[api(import = "screens")]
pub type Screen = crate::event_types::Screen;
```

:::

Put `generate_from` on just one import of `screens.screen`. The GUI uses the same conversions. We import from `screens` in both files because `event_types.rs` has no WIT interface of its own. Adding `name = "screen"` to either declaration would leave both the WIT and the conversions unchanged.

Some Rust types use associated constants for the cases. In `item_stack.rs` we only need to turn the plugin’s choice into a reference to one of those constants.

```rust [item_stack.rs]
#[api(import = "attributes", constants = pumpkin_data::attributes::Attributes)]
pub type Attribute = &'static pumpkin_data::attributes::Attributes;
```

Pass the path without quotes. Use `constants` for this one-way conversion and `generate_from` for matching enums. Either accepts `name` when the WIT type has a different name.

### Renaming a handle

[GameTest](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/gametest.rs#L8-L9) calls a world a dimension. Compare the source declaration with the generated import.

```rust
#[api(import = "world", name = "world", alias = "dimension")]
pub type Dimension = Arc<World>;
```

```wit
use %world.{%world as dimension};
```

A parameter of type `&Dimension` becomes `borrow<dimension>`. The resource still belongs to `world`. If you use `resource_method` on a function taking this borrow, the method goes on the original resource.

### Two imports with the same name

Both packet interfaces export `clientbound-packet`. In [player.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) we give each import a local name.

::: code-group

```rust [player.rs]
#[api(
    import = "java-packets",
    name = "clientbound-packet",
    alias = "java-packet",
    mapped
)]
pub type JavaPacket = Option<Bytes>;
```

```wit [player.wit]
use java-packets.{clientbound-packet as java-packet};
use bedrock-packets.{clientbound-packet as bedrock-packet};
```

:::

Use `alias` with `import` to change the name inside the importing interface. You can omit `name` when the Rust alias already gives you the source WIT name. The optional `mapped` here selects a host conversion for the packet. The plugin still passes a packet even though the Rust function works with `Option<Bytes>`.

You’ll also see `#[api(import = "forms", mapped)]` when the names already agree, and `#[api(mapped)]` on [CustomEnchantment](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/enchantments.rs) for a type in the current interface. If another module needs the same adapter, repeat the mapped import there. A mapped value passed directly as an argument needs an async or blocking operation. A list of mapped values needs a synchronous one.

### Choosing where a type lives

Imagine `actions` imports `player` to add a `respawn-point` method with `resource_method`. If the result type lives in `actions`, `player` would have to import `actions` in return.

```rust [actions.rs]
#[api(owner = "player")]
pub struct SpawnPoint {
    pub x: i32,
}
```

This [compiler test](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs) puts the WIT record in `player` while keeping the Rust struct in `actions`. Use `owner` by itself on a struct or enum. Omit it for a type in its own interface.

## Records, enums and flags {#values}

Use plain `#[api]` on a struct with public named fields for a WIT record. An enum with unit cases becomes a WIT enum. If a case carries data, use a single unnamed payload per case and the compiler emits a WIT variant.

| Rust | WIT |
| --- | --- |
| `i32`, `u32`, `f64` | `s32`, `u32`, `f64` |
| `&str` argument or `String` | `string` |
| `Vec<u8>` | `list<u8>` |
| `(f64, f64, f64)` | `tuple<f64, f64, f64>` |
| `Option<Uuid>` | `option<uuid>` |
| `Result<(), String>` | `result<_, string>` |

### Reusing an existing Rust type

[common.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/common.rs) already has access to Pumpkin’s RGB color type. We use `structural` to read the fields from that definition. The WIT names are shorter, so we supply the three renames.

::: code-group

```rust [common.rs]
#[api(structural)]
pub type Hand = pumpkin_util::Hand;

#[api(structural(red = "r", green = "g", blue = "b"))]
pub type RgbColor = pumpkin_util::text::color::RGBColor;
```

```wit [common.wit]
record rgb-color {
    r: u8,
    g: u8,
    b: u8,
}
```

:::

The alias must point to a concrete type the compiler can find in the workspace. To use `bounds` from another interface, put `#[api(import = "limits", structural)]` on a Rust alias called `Bounds`. If you call it `Range`, add `name = "bounds"`. Field order matters even when every field has the same type.

### Keeping an existing enum case

When Java 26.4.1 came out, plugins already knew the WIT case `v-26-4`. In [player.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) we map the new Rust variant to that case too.

```rust
#[api(structural(V_26_4_1 = "v-26-4"))]
pub type JavaMinecraftVersion = pumpkin_util::version::JavaMinecraftVersion;
```

A plugin sees `v-26-4` for both versions. If it sends that case back, the host gets `V_26_4`. The [host test](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/events/server.rs#L340-L347) checks all three conversions.

### Mirroring a Rust enum

In `boss_bar.rs` we have two Rust enums. The game uses `BossbarColor` and the plugin API exposes `BossBarColor`. We put `#[api(mirror = BossbarColor)]` on `BossBarColor` so we can convert either way. In `command.rs` the two enums have the same name, so we use the full path, `#[api(mirror = pumpkin_core::world::bossbar::BossbarColor)]`.

Use `mirror` on its own and pass a Rust path without quotes or generic arguments. Both enums must have the same unit variants. The Rust macro writes these two `From` implementations when you build `pumpkin-plugin-host`. The API compiler reads the annotations separately and generates [imported enum conversions](#generating-enum-conversions) when you build `pumpkin-wasm-host`.

### Selecting multiple flags

A world generation overlay can run in several phases. [world_chunks.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/world_chunks.rs) uses `flags` so a plugin can select any combination. Every field must be a public `bool`.

::: code-group

```rust [world_chunks.rs]
#[api(flags, since = "0.2.1")]
#[derive(Clone, Copy)]
pub struct OverlayPhases {
    pub biomes: bool,
    pub noise: bool,
    pub surface: bool,
    pub carvers: bool,
    pub features: bool,
}
```

```wit [world.wit]
@since(version = 0.2.1)
flags overlay-phases {
    biomes,
    noise,
    surface,
    carvers,
    features,
}
```

:::

## Modules and versions {#source}

The compiler starts at [lib.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/lib.rs). If you add a file and forget its `pub mod`, the compiler won’t see it. Usually the file name gives you the interface name. Three module constants let you keep an existing WIT layout.

- `pub const API_INTERFACE: &str = "world";` puts the declarations in `world_chunks.rs` in the same interface as those in `world.rs`.
- `pub const API_SINCE: &str = "0.1.0";` sets the interface’s introduction version. Modules sharing an interface must agree.
- `pub const API_REEXPORTS: &[&str] = &["common.nbt-entry", "common.nbt-tree", "common.nbt-tag"];` keeps the published WIT `use` entries in `item-stack` even if no signature mentions them.

Use `since` and `deprecated` on individual declarations. Both take a three-part version string. Deprecation keeps the declaration available to existing plugins.

::: code-group

```rust [common.rs]
#[api(since = "0.1.0", deprecated = "0.1.0")]
pub type RawTextComponent = Vec<u8>;
```

```wit [common.wit]
@since(version = 0.1.0)
@deprecated(version = 0.1.0)
type raw-text-component = list<u8>;
```

:::

## Checking a change {#check}

Put all options for an item in one `#[api(...)]`. The compiler rejects repeated keys. Keep exported functions public, safe and non-generic. Use named arguments and an inherent `impl` for resources. Avoid conditional exports through `cfg` or `cfg_attr`.

- `expected a kebab-case identifier` – Check WIT names such as `name = "get-count"`. A Rust SDK override uses `method = "get_count"`.
- `import must name another interface` – Check `API_INTERFACE` in both modules. If they share an interface, use a plain local alias.
- `borrowed handle requires a resource declaration in the source interface` – Check the source interface and the name of its resource. Use `name` if the Rust alias has a different spelling.
- `unresolved resource` – For an alias backed by handwritten WIT, check that the resolved interface declares a resource with that name.
- `SDK method collision` – Check for another method with the same name on the resource. The SDK reserves `handle`, `take_handle`, `from_handle` and `drop`.
- `a constructor must synchronously return its own resource` – Check the return type. A fallible factory returning a guest `Result` can be a static function.
- `async functions cannot be blocking` – Remove `blocking` from the `async fn`.
- `flags require bool fields` – Use a record if one field needs to hold a number.

### I built the server. Why is my method missing from the SDK? {#sdk}

Now add a method next to `is_sneaking`. The server builds, but a plugin using your local Rust SDK gets “method not found”. Look for the method in `crates/pumpkin-plugin-api/wit/plugin.wit` first.

When Cargo builds `pumpkin-wasm-host`, its [build script](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs) runs the API compiler. Cargo puts the result in the host’s build directory. The Rust SDK still uses the copy in its own directory.

To update the WIT files and the Rust SDK together, run this from the root of the Pumpkin checkout.

```sh
cargo run --locked -p pumpkin-codegen -- wit
```

Once you see your method in `player.wit`, rebuild the plugin. Still getting the same error? Check the plugin’s `Cargo.toml`. If it depends on a published SDK, editing your local copy won’t affect it.

After regenerating, review the WIT and SDK diff. Run these checks from the same checkout.

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo test --locked -p pumpkin-api-compiler
```
