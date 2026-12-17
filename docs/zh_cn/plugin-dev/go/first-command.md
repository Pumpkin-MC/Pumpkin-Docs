# 创建你的第一个命令

在[基本逻辑](./basic-logic)的基础上，用 Go 函数为 `/hello` 和别名 `/hi` 选择问候语。C SDK 负责管理 WIT 0.2 资源和异步注册命令。

## 选择问候语

在 `plugin.go` 中，用下列代码替换 `startupMessage` 函数及其 `//export` 指令，保留 `pluginName` 和 `main`。

```go
//export command_greeting
func commandGreeting(isPlayer uint32) *byte {
	if isPlayer != 0 {
		return unsafe.StringData("Hello from Go, player!\x00")
	}
	return unsafe.StringData("Hello from Go, console!\x00")
}
```

## 注册命令

在 `main.c` 中，将 `startup_message` 的声明替换为以下代码。

```c
extern const char *command_greeting(uint32_t is_player);
```

保留 `get_meta`，将其下方的所有内容替换为 [C 命令示例](../c/first-command)中从 `enum { HELLO = 1 };` 开始的代码。两个命令名称共用一个处理器。在 `on_load` 中将 `my-c-plugin:hello` 改为 `my-go-plugin:hello`，使权限命名空间与 `pluginName` 返回的插件名一致。

在 `handle_command` 中，用以下代码替换 `plugin_string_set(&message, "Hello from C!");` 这一行。

```c
bool player = pumpkin_plugin_command_method_command_sender_is_player(
    pumpkin_plugin_command_borrow_command_sender(sender));
plugin_string_set(&message, command_greeting(player));
```

保留后面的 `send_message` 调用和释放句柄的代码。C 代码持有发送者的句柄，只将表示发送者是否为玩家的标志传给 Go。

## 测试命令

重新运行 [基本逻辑](./basic-logic) 中的全部构建命令，產生新的 Go 目标文件和组件。部署后，在游戏中运行 `/hello`，再到控制台运行 `hi`，检查两种问候语。

<img src="/assets/first_command_preview.png" alt="游戏内命令补全" width="500"/>
