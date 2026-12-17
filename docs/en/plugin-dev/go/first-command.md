# Creating Your First Command

Extend [Basic Logic](./basic-logic) with a Go function that chooses a greeting for `/hello` and its alias `/hi`. The C SDK handles the WIT 0.2 resources and asynchronous command registration.

## Choose the greeting

In `plugin.go`, replace the `startupMessage` function and its `//export` directive with the following code. Keep `pluginName` and `main`.

```go
//export command_greeting
func commandGreeting(isPlayer uint32) *byte {
	if isPlayer != 0 {
		return unsafe.StringData("Hello from Go, player!\x00")
	}
	return unsafe.StringData("Hello from Go, console!\x00")
}
```

## Register the command

In `main.c`, replace the `startup_message` declaration with this one.

```c
extern const char *command_greeting(uint32_t is_player);
```

Keep `get_meta` and replace everything below it with the [C command example](../c/first-command), starting at `enum { HELLO = 1 };`. Both names share one handler. In `on_load`, replace `my-c-plugin:hello` with `my-go-plugin:hello` so that the permission namespace matches the name returned by `pluginName`.

In `handle_command`, replace the line `plugin_string_set(&message, "Hello from C!");` with these lines.

```c
bool player = pumpkin_plugin_command_method_command_sender_is_player(
    pumpkin_plugin_command_borrow_command_sender(sender));
plugin_string_set(&message, command_greeting(player));
```

Leave the call to `send_message` and the handle cleanup in place. The sender stays in C, and only the player flag crosses into Go.

## Test the command

Repeat all the build commands in [Basic Logic](./basic-logic) to rebuild the Go object and component. Run `/hello` in game and `hi` in the console to check both greetings.

<img src="/assets/first_command_preview.png" alt="Command completion in Minecraft" width="500"/>
