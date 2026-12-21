# Version compatibility

## Event order

A plugin sends an event kind as a number. Insert a new event before `player-join` and the number an existing plugin uses for joins would now mean something else.

The compiler keeps the order in [abi.lock](https://github.com/Pumpkin-MC/Pumpkin/blob/955d6f395/tools/pumpkin-api-compiler/contracts/v0_2/abi.lock). It appends new entries and checks the published part against `abi.prefix`. Leave the existing entries in place when you regenerate.

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo test --locked -p pumpkin-api-compiler
```

The first command checks the generated files and reports unresolved migrations. You can run it without rewriting anything. The tests also cover cases such as an older handler writing back a record with fewer fields.

## Trying a new version {#versions}

[PR #5138](https://github.com/Pumpkin-MC/Pumpkin/pull/5138) uses `pumpkin:plugin@0.2.1`. The host accepts `0.2.x`. Running `api new` alone won’t let a plugin built for 0.3 load on that server.

When maintainers freeze a contract with `api freeze`, they save its WIT, event order and writeback rules. Then `api new` prepares the next contract and its `migration.json`. Use `api diff` to see what changed and `api draft` to find calls that still need a decision. A rename may only need a rule. If an old call needs different behavior, you can supply a Rust adapter. `api plan` shows how calls pass through those rules. The server still needs to select the new version at runtime.
