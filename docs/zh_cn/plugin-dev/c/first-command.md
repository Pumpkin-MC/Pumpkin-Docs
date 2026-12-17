# 创建你的第一个命令

先按照 [C 快速入门](./quick-start) 配置 Pumpkin 0.3 和 WIT 0.2 所需的环境。保留 `main.c` 中的头文件引用和 `get_meta`，用以下代码替换从 `on_load` 到文件末尾的内容。

## 注册 /hello 和 /hi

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

## 注册流程

Pumpkin 要求权限前缀与元数据中的插件名一致。更改插件名时，也要更新 `my-c-plugin:hello`。

1. `register-permission` 会返回注册结果。如果注册失败，插件会停止加载并返回服务器提供的错误消息。
2. `execute-with-handler-id` 将两个名称绑定到同一个处理器。注册命令时，命令的所有权会转移给 Pumpkin。
3. `register-command` 可能立即完成，也可能挂起。挂起时，SDK 会调用 `on_load_callback`。注册完成前请保留上下文。本例加载时只需等待一次注册。
4. `handle-command` 发送文本组件，释放它持有的三个句柄，并返回成功次数 1。

按照快速入门构建并加载插件，然后运行 `/hello` 或 `/hi`。两者都应输出 `Hello from C!`。

<img src="/assets/first_command_preview.png" alt="游戏内命令补全" width="500"/>
