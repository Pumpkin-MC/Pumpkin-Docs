# Creating Your First Command

Start with the [C Quick Start](./quick-start) for Pumpkin 0.3 and WIT 0.2. Keep the include and `get_meta` in `main.c`. Replace everything from `on_load` to the end of the file with this code.

## Register /hello and /hi

```c [main.c]
enum { HELLO = 1 };
static plugin_own_context_t load_context;
static plugin_waitable_set_t pending;

static plugin_callback_code_t finish_load(plugin_string_t *error) {
    pumpkin_plugin_context_context_drop_own(load_context);
    pumpkin_plugin_enchantments_result_void_string_t result = {0};
    if (error) {
        result.is_err = true;
        result.val.err = *error;
    }
    exports_plugin_on_load_return(result);
    return PLUGIN_CALLBACK_CODE_EXIT;
}

static plugin_callback_code_t on_load(plugin_own_context_t ctx) {
    load_context = ctx;
    pumpkin_plugin_context_borrow_context_t borrowed =
        pumpkin_plugin_context_borrow_context(ctx);
    pumpkin_plugin_context_permission_t permission = {0};
    plugin_string_set(&permission.node, "my-c-plugin:hello");
    plugin_string_set(&permission.description, "Allows /hello");
    permission.default_.tag = PUMPKIN_PLUGIN_PERMISSION_PERMISSION_DEFAULT_ALLOW;

    plugin_string_t error;
    if (!pumpkin_plugin_context_method_context_register_permission(
            borrowed, &permission, &error)) {
        return finish_load(&error);
    }

    plugin_string_t names[2], description;
    plugin_string_set(&names[0], "hello");
    plugin_string_set(&names[1], "hi");
    plugin_string_set(&description, "Greets the sender");
    plugin_list_string_t aliases = {.ptr = names, .len = 2};
    pumpkin_plugin_command_own_command_t cmd =
        pumpkin_plugin_command_constructor_command(&aliases, &description);
    pumpkin_plugin_command_method_command_execute_with_handler_id(
        pumpkin_plugin_command_borrow_command(cmd), HELLO);

    plugin_subtask_status_t status =
        pumpkin_plugin_context_method_context_register_command(
            borrowed, cmd, permission.node);
    if (PLUGIN_SUBTASK_STATE(status) == PLUGIN_SUBTASK_RETURNED)
        return finish_load(NULL);

    pending = plugin_waitable_set_new();
    plugin_waitable_join(PLUGIN_SUBTASK_HANDLE(status), pending);
    return PLUGIN_CALLBACK_CODE_WAIT(pending);
}

static plugin_callback_code_t on_load_callback(plugin_event_t *event) {
    if (event->event != PLUGIN_EVENT_SUBTASK || event->code == PLUGIN_SUBTASK_STARTED)
        return PLUGIN_CALLBACK_CODE_WAIT(pending);

    plugin_subtask_drop(event->waitable);
    plugin_waitable_set_drop(pending);
    if (event->code == PLUGIN_SUBTASK_RETURNED)
        return finish_load(NULL);

    plugin_string_t error;
    plugin_string_dup(&error, "Command registration cancelled");
    return finish_load(&error);
}

static plugin_callback_code_t handle_command(
    uint32_t id, plugin_own_command_sender_t sender,
    plugin_own_server_instance_t server, plugin_own_consumed_args_t args
) {
    plugin_result_s32_command_error_t result = {0};
    if (id == HELLO) {
        plugin_string_t message;
        plugin_string_set(&message, "Hello from C!");
        pumpkin_plugin_command_method_command_sender_send_message(
            pumpkin_plugin_command_borrow_command_sender(sender),
            pumpkin_plugin_text_static_text_component_text(&message));
        result.val.ok = 1;
    }
    pumpkin_plugin_command_command_sender_drop_own(sender);
    pumpkin_plugin_server_server_drop_own(server);
    pumpkin_plugin_command_consumed_args_drop_own(args);
    exports_plugin_handle_command_return(result);
    return PLUGIN_CALLBACK_CODE_EXIT;
}

REGISTER_PUMPKIN_PLUGIN(((pumpkin_plugin_t){
    .get_metadata = get_meta,
    .on_load = on_load,
    .on_load_callback = on_load_callback,
    .handle_command = handle_command,
}))
```

## How registration works

Pumpkin requires the permission prefix to match the plugin name in the metadata. If you rename the plugin, update `my-c-plugin:hello` as well.

1. `register-permission` returns a result. A failure ends the load with the server's error message.
2. `execute-with-handler-id` associates both names with the same handler. Registering the command transfers it to Pumpkin.
3. `register-command` can finish immediately or suspend. In the second case the SDK calls `on_load_callback`. Keep the context alive until the registration finishes. This example needs only one pending registration during load.
4. `handle-command` sends a text component, releases its three owned handles and returns a success count of one.

Build and load as in the Quick Start, then run `/hello` or `/hi`. Both should print `Hello from C!`.

<img src="/assets/first_command_preview.png" alt="Command completion in Minecraft" width="500"/>
