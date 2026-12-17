# 建立你的第一個指令

在[基本邏輯](./basic-logic)的基礎上，用 Go 函式為 `/hello` 和別名 `/hi` 選擇問候語。C SDK 負責管理 WIT 0.2 資源和非同步註冊指令。

## 選擇問候語

在 `plugin.go` 中，用下列程式碼替換 `startupMessage` 函式及其 `//export` 指令，保留 `pluginName` 和 `main`。

```go
//export command_greeting
func commandGreeting(isPlayer uint32) *byte {
	if isPlayer != 0 {
		return unsafe.StringData("Hello from Go, player!\x00")
	}
	return unsafe.StringData("Hello from Go, console!\x00")
}
```

## 註冊指令

在 `main.c` 中，將 `startup_message` 的宣告替換為以下程式碼。

```c
extern const char *command_greeting(uint32_t is_player);
```

保留 `get_meta`，將其下方的所有內容替換為 [C 指令範例](../c/first-command)中從 `enum { HELLO = 1 };` 開始的程式碼。兩個指令名稱共用同一個處理器。請在 `on_load` 中將 `my-c-plugin:hello` 改為 `my-go-plugin:hello`，讓權限命名空間與 `pluginName` 傳回的插件名稱一致。

在 `handle_command` 中，用以下程式碼替換 `plugin_string_set(&message, "Hello from C!");` 這一行。

```c
bool player = pumpkin_plugin_command_method_command_sender_is_player(
    pumpkin_plugin_command_borrow_command_sender(sender));
plugin_string_set(&message, command_greeting(player));
```

保留後面的 `send_message` 呼叫和釋放控制代碼的程式碼。C 程式碼持有傳送者的控制代碼，只將表示傳送者是否為玩家的標誌傳給 Go。

## 測試指令

重新執行 [基本邏輯](./basic-logic) 中的全部建置指令，產生新的 Go 目標檔案和元件。部署後，在遊戲中執行 `/hello`，再到主控台執行 `hi`，檢查兩種問候語。

<img src="/assets/first_command_preview.png" alt="遊戲內指令補全" width="500"/>
