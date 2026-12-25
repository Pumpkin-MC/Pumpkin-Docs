# Version compatibility

Pumpkin’s [Wasm host](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/runtime.rs#L337-L351) accepts `0.2.x` plugins. To check a change against a released plugin, run the [released SDK scenario](./commands#errors).

The examples below walk through a migration from `0.2` to `0.3`. Links to the 0.3 contract, adapters and cross-version tests point to an [example fork](https://github.com/MegalithOfficial/Pumpkin/tree/f3148434337dc93028386ad909ee75c96a2f93ed) where both versions exist.

Suppose we have a plugin that gives the winner of a minigame a gold display name. When the next round starts, the plugin calls `player.clear-display-name()` to put the player’s name back.

Now let’s say we want a single method for both jobs. We make the name in `player.set-display-name` optional and remove `clear-display-name`. New plugins can pass `none` to clear the name. What happens to the plugin that’s already on the server?

It still calls `clear-display-name()`. When we build Pumpkin, the compiler generates a function with that **old signature**. We tell it which method to call and what to pass for the missing argument.

## Following one call {#route}

We’ll use `0.2` and `0.3` as the old and new version numbers in these examples. Compare the two declarations, then look at `migration.json` and the call the compiler plans for the next round.

::: code-group

```wit [0.2 · player.wit]
clear-display-name: func();
```

```wit [0.3 · player.wit]
set-display-name: func(name: option<borrow<text-component>>);
```

```json [migration.json]
{
  "from": "0.2",
  "rules": {
    "renames": {
      "pumpkin:plugin/player/[method]player.clear-display-name": "pumpkin:plugin/player/[method]player.set-display-name"
    },
    "defaults": {
      "pumpkin:plugin/player/[method]player.clear-display-name/name": null
    }
  }
}
```

```json [api plan]
{
  "source": "pumpkin:plugin/player/[method]player.clear-display-name",
  "target": "pumpkin:plugin/player/[method]player.set-display-name",
  "args": [{ "input": 0 }, { "default": null }],
  "adapter": null,
  "callback": false
}
```

:::

Why does a method with empty parentheses have an input? Input zero is the player. The compiler passes it through and supplies `null` for `name`. The new method takes an option, so the host passes `None`. We didn’t have to write any Rust for this change.

Look up the same method in [`api diff`](./commands#compare) and you’ll see `requires_adapter`. The diff sees a missing declaration. The plan takes our rules into account. Here `"adapter": null` means the compiler can generate the call without a Rust helper.

## What the compiler handles {#automatic}

| Change | What you need to do |
| --- | --- |
| The signature and behavior stayed the same | Nothing. For example, `uuid.parse` forwards its string argument unchanged. |
| You added a host function | Old plugins never import it. Check the new SDK with a plugin that uses it. |
| A method moved, a parameter changed names or a new trailing argument needs a value | Give the compiler the [old and new names or the missing value](#arguments). |
| A record changed | The compiler matches fields by name. Describe renames, removals and new inputs in the [type rules](#types). |
| An old call transferred a handle that the new call borrows | Declare the transfer in [`take_inputs`](#handles). |
| The signature still matches but the behavior changed | Keep the old behavior in a [Rust adapter](#adapters). |
| A callback lost its server argument | Use [`callback_context`](#callbacks). Other callback changes have stricter limits. |

The compiler follows nested types. Changing a record inside a list can affect every operation that accepts or returns that list, even if you didn’t edit any of those functions.

### How the example host loads the plugin

At build time the compiler starts with the active contract and follows each `from` back through the frozen contracts. It builds a route from each supported version to the current one. The generated `runtime_tracks.rs` contains the supported versions and the code to register their imports with Wasmtime.

When an old interface has the same functions, types and routes, the host can reuse its current bindings. Otherwise it registers the members of the historical interface individually. An old plugin still sees just the methods its interface declares.

At load time the example host reads the plugin’s metadata. A package version such as `0.2.1` selects the `0.2` contract. For an older supported component, the host [adjusts the outer export names](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/crates/pumpkin-wasm-host/src/runtime/tracks.rs) in memory so the current bindings can find them. The imports still refer to the old version. That’s how a call to `clear-display-name` reaches the generated function above. The plugin file on disk stays untouched.

This path applies to WebAssembly components. The native WIT loader requires the current contract.

## Frozen contracts {#versions}

A contract covers a major and minor version. The WIT package also has a patch number. For our minigame, these are the files we’d look at in the example fork.

- `crates/pumpkin-plugin-wit/v0.2/`\
  The WIT files used to build 0.2 plugins.
- `tools/pumpkin-api-compiler/contracts/v0_2/`\
  The event order, templates and frozen metadata for 0.2.
- `tools/pumpkin-api-compiler/contracts/v0_3/migration.json`\
  Decisions for moving calls from 0.2 to 0.3.
- `crates/pumpkin-wasm-host/src/runtime/migrations.rs`\
  Rust functions referenced by the migration rules.

[Freezing a contract](./commands#freeze) writes `frozen.json`. It stores the event policy and a digest covering the version, policy, WIT files, ABI lock and prefix, contract inputs and any migration file for that version. Even a documentation edit to frozen WIT can change that digest. Put the next change in the successor.

### Event order and writeback {#events}

A plugin sends an event kind as a number. Inserting an event before `player-join` would change the meaning of the number existing plugins send. `abi.lock` keeps that order, including exceptions where the getter and setter order differs from the enum. `abi.prefix` protects the published part. New kinds go at the end.

Now suppose a setter still takes the same record but a field that used to be read-only becomes writable. The WIT signature alone can’t tell you that. The compiler also compares cancellation, replacement, writable fields and defaults. A changed policy for an existing event requires an entry in `adapters` for its **original setter**.

Take [EntityDyeEvent](./events#defaults). Say the old setter always filled in white and we now let plugins choose a color. Passing a color straight through could change what an existing handler does. The [event_set_entity_dye](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/crates/pumpkin-wasm-host/src/runtime/migrations.rs#L2269-L2284) adapter keeps the old setter’s choice of white. Look for `event-policy/entity-dye` in the diff and `pumpkin:plugin/event/[method]event.set-entity-dye` in the rules.

## Reading migration.json {#rules}

The [migration file](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/tools/pumpkin-api-compiler/contracts/v0_3/migration.json) lives with the **destination** contract. `from` names the immediately preceding frozen version. `rules` is required, but each category inside it is optional. For a new contract with no changes yet, `{"from":"0.2","rules":{}}` is enough if 0.2 is the preceding frozen version. Unknown keys are errors.

Copy paths from [`api diff`](./commands#compare). Paths omit the package version. Keep the WIT spelling, including `[method]`, `[static]` or `[constructor]` where present.

- **Interface**\
  `pumpkin:plugin/player`
- **Free function**\
  `pumpkin:plugin/player/get-world-players`
- **Method receiver**\
  `pumpkin:plugin/player/[method]player.is-sneaking/self`
- **Parameter**\
  `pumpkin:plugin/player/[method]player.set-camera/entity`
- **Named type**\
  `pumpkin:plugin/common/type:dye-color`
- **World callback**\
  `pumpkin:plugin/world:plugin/export/handle-event`

### Names and arguments {#arguments}

`renames` maps an old operation path to the destination path. `parameter_renames` maps an old operation **and parameter** to the new parameter name. It keeps the argument in the same position.

`defaults` supplies missing trailing arguments. Use the **old operation path** followed by the **new parameter name**, as in [the display name example](#route). An optional parameter still needs an explicit default. The compiler can’t know whether an old call meant “leave this alone” or “clear it”.

The value must match the destination. Use a JSON boolean, a string, an integer in range, an exact enum case name or `null` for an option. Floats, arrays and record literals aren’t accepted as migration defaults. The same map supplies [record field defaults](#types).

### Resource handles {#handles}

Our minigame also needs a list of everyone in the arena. If `get-world-players` consumes the world handle, we have to get another one before we can use it again. Let’s borrow it instead, shorten the function name to `in-world` and rename the parameter to `world`.

::: code-group

```wit [0.2 · player.wit]
get-world-players: func(world-ref: %world) -> list<player>;
```

```wit [0.3 · player.wit]
in-world: func(%world: borrow<%world>) -> list<player>;
```

```json [rules]
{
  "renames": {
    "pumpkin:plugin/player/get-world-players": "pumpkin:plugin/player/in-world"
  },
  "parameter_renames": {
    "pumpkin:plugin/player/get-world-players/world-ref": "world"
  },
  "take_inputs": [
    "pumpkin:plugin/player/get-world-players/world-ref"
  ]
}
```

:::

`take_inputs` is a list of historical parameter paths. The generated code consumes the old handle and lends the value to the current operation. The resource and optionality must match. This works for `own<T>` to `borrow<T>` and the corresponding pair of options. You can’t reverse the direction.

`resource_projections` handles a different case. The plugin has a borrowed living entity and the new method needs a borrowed entity. We name the current operation that produces an owned entity handle from that borrow.

```json [rules]
{
  "renames": {
    "pumpkin:plugin/world/[method]living-entity.is-gliding": "pumpkin:plugin/world/[method]entity.is-fall-flying"
  },
  "resource_projections": {
    "pumpkin:plugin/world/[method]living-entity.is-gliding/self": "pumpkin:plugin/world/[method]living-entity.as-entity"
  }
}
```

The projection must be synchronous, take just that borrowed input and return the exact target resource by ownership. The generated call borrows the result. You can’t also use `take_inputs` on that parameter. Both conversions require the old and new operations to agree on sync versus async.

### Records and enums {#types}

If we move `dye-color` out of `block-entity` so other interfaces can use it, `type_renames` maps `pumpkin:plugin/block-entity/type:dye-color` to `pumpkin:plugin/common/type:dye-color`. The compiler still checks the members of the two types.

Direction matters. Suppose the current enum gains a case. An old plugin can only send cases it already knows, so the compiler can convert those inputs automatically. If the host can return the new case, you need to decide what the old plugin should receive.

The compiler follows matching list, option, tuple and result shapes recursively. It can map records by field name and variants by matching cases and payloads. Changing the set of variant cases needs an explicit conversion. It won’t guess how to narrow an integer or transfer ownership of a handle inside a changed type.

The following example comes from the [cross-version test](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/tools/pumpkin-api-compiler/tests/cross_minor.py#L149-L194). The test adds a temporary `logging.round-trip` operation. Its input record gains a `stamp`, and `id: u32` becomes `serial: u64`.

```json [rules]
{
  "creates": ["pumpkin:plugin/logging/round-trip"],
  "defaults": {
    "pumpkin:plugin/logging/type:entry/stamp": 7
  },
  "type_adapters": {
    "pumpkin:plugin/logging/type:entry": {
      "fields": {
        "id": {
          "rename": "serial",
          "to_current": "widen",
          "to_legacy": "narrow"
        }
      }
    },
    "pumpkin:plugin/logging/type:action": {
      "to_current": "upgrade",
      "to_legacy": "downgrade"
    }
  }
}
```

`creates` lists the **old operations** allowed to construct new records using missing field defaults. It also applies to nested records. Why ask separately? A new entry can start with stamp 7. An edit to an existing entry with stamp 42 should keep 42. For updates, supply an operation adapter that reads the existing value and preserves fields the old plugin couldn’t see.

`type_adapters` is keyed by the historical type path. All conversion names refer to synchronous Rust functions of one argument.

| Option | Meaning |
| --- | --- |
| `to_current` | Convert the whole legacy value into the value expected by the current host. |
| `to_legacy` | Convert a current result back into a value the old guest can read. |
| `fields` | Map old record field names to individual rules. |
| `fields.<field>.rename` | Give the field’s new name. The reverse conversion restores the old name. |
| `fields.<field>.remove` | Set to `true` to drop an old field. If an old guest still needs it on output, provide its old value in `defaults` under the historical type and field path. |
| `fields.<field>.to_current` | Convert just this input field, such as `id` to a wider integer. |
| `fields.<field>.to_legacy` | Convert just this output field, such as `serial` back to the old width. |

Only declare directions the API uses. A whole-type converter takes precedence over individual field conversions for that direction. `remove` can’t be combined with a rename or converter. Two old fields can’t map to the same new field. The compiler reports unused rules, including defaults and `creates` entries.

### Services and callbacks {#callbacks}

To let an operator end a round early, our plugin asks the server for an operator manager and calls `is-op` on it. Say we move `is-op` into the `operators` interface. The plugin still asks for a manager before it ever gets to `is-op`. We need to handle both calls.

```json [rules]
{
  "services": {
    "pumpkin:plugin/server/type:op-manager": {
      "to": "pumpkin:plugin/operators",
      "getter": "pumpkin:plugin/server/[method]server.get-op-manager"
    },
    "pumpkin:plugin/server/type:server": {
      "to": "pumpkin:plugin/server-status",
      "legacy_marker": "crate::server::Server",
      "suspend": true
    }
  },
  "callback_context": {
    "pumpkin:plugin/world:plugin/export/handle-event": "server"
  }
}
```

`services` maps an old resource type to a group of operations. The generated wrapper still checks the old receiver. It forwards the remaining arguments to the new function. A service rule covers instance methods. It can’t move constructors or static functions this way.

- **`to`** is the destination interface. The default target has the same method name there. Use `renames` for exceptions.
- **`getter`** names the old, removed method that returned an owned manager. It must be synchronous and take only its receiver. One getter can’t supply two managers. The compiler handles this method as part of the service, so leave it out of `adapters` and `renames`.
- **`legacy_marker`** identifies a removed resource that needs custom acquisition. Give it a unique Rust path starting with `crate::`. Use either a getter or a marker for a removed resource. Omit both if the resource remains and only some methods moved.
- **`suspend`** defaults to `false`. Set it to `true` to allow a synchronous legacy service method to call an async target. It doesn’t allow the reverse change or fix mismatched arguments.

Why is `server` in that example twice? If we also drop the server argument from `handle-event`, Pumpkin still has to pass an owned server handle to the old callback.

::: code-group

```wit [0.2 · plugin.wit]
export handle-event: async func(event-id: u32, server: server-instance, event: borrow<event>);
```

```wit [0.3 · plugin.wit]
export handle-event: async func(event-id: u32, event: borrow<event>);
```

:::

`callback_context` maps the historical world export to the name of the removed parameter. The compiler uses the service’s `legacy_marker` to supply that handle when calling the older plugin. Only this one owned parameter may disappear. The remaining parameters, return type and execution mode must match. Don’t combine this rule with a callback rename, `semantics` or a manual adapter. Adding a required export also needs runtime support. An old plugin can’t implement a callback it has never heard of.

### Status returns and removed stubs {#status}

`discard_status` maps an old operation with no return value to one that reports a boolean or `result<_, string>`. The old caller has nowhere to put that status. Host failures still propagate. The arguments must match after any allowed ownership adjustments.

```json [rules]
{
  "discard_status": {
    "pumpkin:plugin/world/[method]entity.add-passenger": "pumpkin:plugin/world/[method]entity.mount"
  },
  "take_inputs": [
    "pumpkin:plugin/world/[method]entity.add-passenger/passenger"
  ]
}
```

The target is already in `discard_status`. Don’t repeat it in `renames` or combine it with a service or manual adapter for that operation.

`retired_stubs` is a list of **whole interface paths**. For example, `["pumpkin:plugin/gametest"]` retires the entire `gametest` interface. Use this only for removed synchronous imports that already reported “not implemented”. The wrapper returns the old error for a result with a string error, or traps if the signature has no such return path. Removing a working feature needs a separate compatibility decision.

## When the signature stays the same {#adapters}

Imagine we let spectators fly after a round. We decide that enabling flight should also reset the player’s fall distance. The declaration still reads `set-flying: func(flying: bool);`, so `api diff` has nothing to report. How do we keep the old plugin’s call from resetting that distance?

::: code-group

```json [rules]
{
  "adapters": {
    "pumpkin:plugin/player/[method]player.set-flying": "player_set_flying"
  },
  "semantics": {
    "pumpkin:plugin/player/[method]player.set-flying": "Keep the player’s fall distance when the old plugin enables flight"
  }
}
```

```rust [migrations.rs]
pub(super) fn player_set_flying(
    state: &PluginHostState,
    player: Resource<Player>,
    flying: bool,
) -> wasmtime::Result<()> {
    let player = state.get(&player)?;
    player.abilities.lock_ignore_poison().flying = flying;
    player.send_abilities_update();
    Ok(())
}
```

:::

`adapters` maps an old operation path to a function name in [runtime/migrations.rs](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/crates/pumpkin-wasm-host/src/runtime/migrations.rs#L1277-L1286). `semantics` records the behavior the compiler can’t infer. A reason alone won’t implement the change. An adapter for a call the compiler could forward automatically will also fail the development check unless you explain why the behavior differs.

Use a unique, unconditional, safe function visible outside its own module. A synchronous operation receives host state first. An asynchronous one receives the store accessor. Match the old operation’s execution mode and arguments. When a borrowed method moves to a free function and needs a custom receiver check, the plan can also pass the target function as the last argument. Check `args` for `"target"`. Always compile the host too. The migration check verifies names, arity and execution mode, while Rust checks the actual types.

### Crossing more than one version {#direct}

Each file describes one step. Suppose 0.2 called `send(string)`, 0.3 changed the argument to an integer, 0.4 renamed the operation to `post`, and 0.5 changed the argument to a boolean. The compiler can carry the first adapter through the rename. It can’t decide how two custom adapters should compose.

The [compiler test](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/compat/tests.rs#L405-L431) keeps every frozen file intact and adds this rule to the last step.

```json [rules]
{
  "direct": {
    "0.2": {
      "fixture:api/chat/send": "legacy_send"
    }
  }
}
```

`direct` uses the original version and the original operation path. The function handles that old call against the final API. You still need the adjacent migration for 0.4 callers. Use this only when the planner reports a composition problem. The immediate predecessor belongs in `adapters`, and unused direct overrides fail validation.

## Checking the result

Use [Compiler commands](./commands#compare) to inspect the route. Then run both plugins against the same server. Win a round, check that the name turns gold and start another round. After the old plugin clears the name, the new one should read back `none`. For flight, check the player’s fall distance as well as the flying flag.
