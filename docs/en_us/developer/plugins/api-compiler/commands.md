# Compiler commands

Run these commands from the root of the **Pumpkin server repository**. The API compiler is a Rust library. Cargo calls it when building the host, and `pumpkin-codegen` gives you the commands to inspect and update the files we keep in Git.

If you just pulled a branch and want to check it, start here. Neither command rewrites the contract.

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo test --locked -p pumpkin-api-compiler
```

Run `cargo run --locked -p pumpkin-codegen -- api help` to see the version commands available in your checkout.

| What changed? | Start with |
| --- | --- |
| A Rust method or event | [Regenerate the bindings](#generate) |
| A handler can’t change a field | [Inspect the event](#inspect) |
| A published method moved or disappeared | [Compare two contracts](#compare) |
| You’re preparing a release | [Freeze and stage a successor](#freeze) |
| A check failed | [Find the first failing step](#errors) |

## Regenerating the bindings {#generate}

Say you added a method to [a resource](./methods#resource). Building the server puts the generated host code in Cargo’s `OUT_DIR`. Your local SDK still reads its own copy of the interface. Use the first tab to update it. If the change also touches generated game data or packet mappings, use the second tab instead.

::: code-group

```sh [Rust API changes]
cargo run --locked -p pumpkin-codegen -- event-wit-sync
cargo run --locked -p pumpkin-codegen -- api check
```

```sh [Full WIT generation]
cargo run --locked -p pumpkin-codegen -- wit
cargo run --locked -p pumpkin-codegen -- api check
```

:::

Despite the name, `event-wit-sync` reads the host’s `#[api]` declarations as well as the core events. It updates the generated WIT interfaces, Rust SDK snapshot and bindings, and appends any new event kinds to `abi.lock`. `wit` also runs the data-driven WIT generators and updates packet mappings. Both write to the active development contract.

Review the files that changed. If you only edited a method body and left the signature and documentation alone, an empty WIT diff is expected.

```sh
git status --short
git diff -- crates/pumpkin-plugin-wit crates/pumpkin-plugin-api tools/pumpkin-api-compiler/contracts
cargo check --locked -p pumpkin-wasm-host
```

`event-wit-check` compares the Rust-generated files and event lock with what’s on disk, without writing. `api check` on the active version does that too and also verifies frozen history and migration decisions. You normally only need the latter.

### Testing the generators

Run the generator tests on the build machine with the Pumpkin source tree and `rustfmt` available. Android CI runs these tests on the host before starting the emulator.

```sh
cargo test --locked -p pumpkin-api-compiler -p pumpkin-codegen
```

If the SDK bindings change after a clean checkout, check the line endings of `crates/pumpkin-plugin-api/bindings.rs.in`. Git should check out this template with LF endings. Run `git ls-files --eol crates/pumpkin-plugin-api/bindings.rs.in` and look for `w/lf` before regenerating.

## Inspecting one event {#inspect}

These commands print to standard output. Run one mode at a time. The filters below use [jq](https://jqlang.org/) and the [velocity example](./events#writeback).

::: code-group

```sh [Rust fields]
cargo run --locked -p pumpkin-codegen -- event-ir |
  jq '.PlayerVelocityEvent | {cancellable, writeback}'
```

```sh [WIT fields]
cargo run --locked -p pumpkin-codegen -- event-ir-v0.2 |
  jq '.[] | select(.case == "player-velocity") | .fields[] | {name, sources, writable}'
```

```sh [Rendered WIT]
cargo run --locked -p pumpkin-codegen -- event-wit |
  grep -A 6 'record player-velocity-event'
```

```sh [Game code]
cargo run --locked -p pumpkin-codegen -- event-coverage |
  jq '.PlayerVelocityEvent | {dispatch, returned_fields_used}'
```

:::

1. **`event-ir`** shows what the compiler read from Rust. Look for the struct by its Rust name. If it’s missing, check the module declaration and `#[derive(Event)]`.
2. **`event-ir-v0.2`** shows the resolved fields and conversions. The suffix must match the active contract. Use `event-ir-v0.3` if `0.3` is active. This command can’t select an arbitrary frozen version.
3. **`event-wit`** prints the event interface the compiler would generate. Look here for the record and its accessors. The WIT alone won’t tell you which fields are writable.
4. **`event-coverage`** scans source code for construction, dispatch and use of returned values. Follow the reported call site and check the result in game.

```sh
cargo run --locked -p pumpkin-codegen -- event-coverage-check
```

This compares the events with no detected dispatch against [dispatch-gaps.txt](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/tools/pumpkin-api-compiler/contracts/dispatch-gaps.txt). It reports both new and resolved gaps. A resolved gap can fail the check too. Verify the caller and update the list to match what you found.

## Comparing two contracts {#compare}

Say we’ve just replaced `clear-display-name()` with `set-display-name(none)` in the [minigame example](./compatibility#route). We’ll call the frozen contract `0.2` and the one we’re editing `0.3`. To follow along, use [a checkout with both contracts](https://github.com/MegalithOfficial/Pumpkin/tree/f3148434337dc93028386ad909ee75c96a2f93ed). Otherwise check `active_contract!` in [lib.rs](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/tools/pumpkin-api-compiler/src/lib.rs) and substitute your own versions.

Use `MAJOR.MINOR` for command arguments. The package `pumpkin:plugin@0.2.1` lives in `crates/pumpkin-plugin-wit/v0.2/`. Its contract lives in `tools/pumpkin-api-compiler/contracts/v0_2/`. The CLI takes `0.2`.

### 1. Find the change

```sh
cargo run --locked -p pumpkin-codegen -- api diff 0.2 0.3 |
  jq '.["pumpkin:plugin/player/[method]player.clear-display-name"]'
```

```json
["requires_adapter", "operation removed or renamed"]
```

`api diff OLD NEW` compares resolved packages, including changes to nested types and the operations that use them. It reports additions as `compatible`, removed declarations as `incompatible` and operations or layouts that need attention as `requires_adapter`. Changes to event policy appear under `event-policy/<case>` with `before` and `after` values.

A diff can still report a removed method after you’ve written a working migration. Use the next two commands to check your rules.

### 2. Find missing decisions

```sh
cargo run --locked -p pumpkin-codegen -- api draft 0.3
```

`api draft VERSION` reads the migration chain and prints outstanding decisions. It doesn’t create a JSON file. For example, remove the default from the [display name migration](./compatibility#route) in a scratch checkout and you’ll see this line.

```text
pumpkin:plugin/player/[method]player.clear-display-name/name needs a valid explicit default
```

The old call had no `name` argument. Restore the entry in `rules.defaults` with the value `null`. A clean draft prints nothing.

`draft` can exit successfully while printing unresolved decisions. Use `api check [VERSION]` in CI. It fails on those same decisions. Invalid JSON, broken predecessor links and stale active outputs can stop either command before it can list the decisions.

### 3. Inspect the generated call

```sh
cargo run --locked -p pumpkin-codegen -- api plan 0.2 0.3 |
  jq '.[] | select(.source == "pumpkin:plugin/player/[method]player.clear-display-name")'
```

`api plan OLD [INTERMEDIATE ...] NEW` reads each successor’s `migration.json`, composes the steps and checks the destination before printing JSON. Supply every version in order. For a chain through 0.3 to 0.4, use `api plan 0.2 0.3 0.4`. The output describes calls from the first version to the last. To inspect just the final step, use `api plan 0.3 0.4`.

| Field | How to read it |
| --- | --- |
| `source`, `target` | What the guest calls and where the host routes it. |
| `args` | Zero-based input positions, explicit defaults and, when needed, a target function for an adapter. A method’s receiver counts as input zero. |
| `resources`, `receiver` | Handle transfers, projections or a service receiver the old plugin still passes. |
| `adapter` | The Rust operation helper, or `null` when the compiler can generate the call. |
| `callback`, `callback_context` | Whether Pumpkin calls the plugin and which legacy context it must supply. |
| `discard_status`, `retired_stub` | A status the old caller can’t receive or a historical stub. |

Some fields only appear when the route uses them. The plan omits internal type conversions. Check the [type rules](./compatibility#types) and compile the host before assuming a conversion works.

## Freezing a release and staging its successor {#freeze}

These commands **write contract files**. Use them when preparing a version. For routine changes, stay on the active development contract and [regenerate](#generate).

The following example starts with an active, unfrozen 0.3 checkout. It creates a 0.4 contract for development.

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo run --locked -p pumpkin-codegen -- api freeze 0.3
cargo run --locked -p pumpkin-codegen -- api new 0.4
cargo run --locked -p pumpkin-codegen -- api diff 0.3 0.4
```

`api freeze MAJOR.MINOR` only accepts the active version. It checks the generated files and migrations, then writes [frozen.json](./compatibility#versions). Further generation against that contract stops with `v0.3 is frozen`.

`api new MAJOR.MINOR` requires the active version to be the preceding frozen version. It creates both version directories, copies the WIT and templates, updates the package header, protects the inherited event order and creates `migration.json` with empty rules. The first diff should be `{}`.

At this point 0.3 is still active. To work on 0.4, maintainers switch `active_contract!(0, 3)` to `active_contract!(0, 4)`, check the runtime’s version selection and SDK bindings, then regenerate. Changes to an inactive staged contract won’t show a new Rust event policy until activation. The [cross-version test](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/tools/pumpkin-api-compiler/tests/cross_minor.py) demonstrates this sequence in a private workspace.

## Troubleshooting {#errors}

Run `cargo run --locked -p pumpkin-codegen -- api help` to see the accepted version commands. `api` and `api --help` print the same usage. The CLI reads the migration helpers and verifies frozen snapshots before it dispatches any `api` command, even help.

### Generation fails

- **`v… is stale` or `event ABI lock is stale`**. Check which file the error names. Regenerate the active outputs, then inspect the diff. If you changed a data generator, use `wit`.
- **`published event ABI order or method placement changed`**. Compare `abi.lock` with the published order. Restore existing entries and let the compiler append new ones. A missing locked event can also mean a module or event name changed.
- **`unsupported event contract`**. Use the exact suffix printed by the command. A staged folder doesn’t change the active version.
- **`event coverage must run on its own`**. Run coverage separately from generation. The event inspection modes also take one argument each.
- For a Rust attribute or receiver error, start with [Methods and resources](./methods#check). For `extensions need replace writeback`, check the [event policy](./events#teleport).

### The migration won’t validate

- **`frozen v… WIT, ABI or policy changed`**. Compare the frozen package, templates, lock, prefix and historical migration against the release. If it’s still active, check Rust event policy changes too. Put new work in the successor.
- **`must reference the preceding frozen version`**. Check `from` in the destination file. If the error says `v… follows v…`, include the missing intermediate version in the plan.
- **`unknown migration source` or `unused migration default`**. Copy the path from the old package. A trailing default uses the old operation plus the new argument name.
- **`declare creates`**. Check whether the call creates or updates a value. For an update, preserve fields the old guest couldn’t supply. [Record migrations](./compatibility#types) explains the distinction.
- **`missing adapter` or `expected sync adapter`**. Check the function’s name, visibility, argument count and execution mode in `runtime/migrations.rs`. A type converter takes one value. Operation helpers also take host state or an accessor.
- **`redundant manual adapter`**. Remove the unnecessary helper mapping. If behavior really changed, describe it in [`semantics`](./compatibility#adapters) and test that difference.
- **`requires rules.direct`**. Inspect the route from the oldest failing version. Add the [direct rule](./compatibility#direct) to the new step and leave the frozen files intact.
- **`callback signature changes are unsupported`**. Check the exported callback in both worlds. [`callback_context`](./compatibility#callbacks) handles removal of one owned service parameter. Other changes can require runtime work.

### The plan passes but a plugin won’t load

Check the version on the built component, the versions the running host accepts and whether the plugin uses the native WIT loader. A successful plan for a staged contract doesn’t activate it. Two stable minor versions of the same nonzero major also require separate Wasmtime linkers. The generator rejects that overlap.

To test an actual plugin, the [released SDK scenario](https://github.com/MegalithOfficial/Pumpkin/blob/f3148434337dc93028386ad909ee75c96a2f93ed/tools/pumpkin-api-compiler/tests/released.py) builds guests from a historical checkout and the current tree. It needs the release commit in your Git history. The second scenario builds several contracts in a temporary workspace. Both need the `wasm32-wasip3` Rust target and build and start a server.

```sh
python3 tools/pumpkin-api-compiler/tests/released.py
python3 tools/pumpkin-api-compiler/tests/cross_minor.py
```
