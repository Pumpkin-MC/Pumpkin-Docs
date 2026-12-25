# イベント

イベントを使用すると、プレイヤーの参加やメッセージの送信など、サーバーで発生するアクションにプラグインが応答できます。

## イベントの登録

プラグインの `on_load` メソッド内で `self.register_event` を使用してイベントハンドラーを登録できます。

```python
def on_load(self, ctx: context.Context) -> None:
    self.register_event(ctx, event.EventType.PLAYER_JOIN_EVENT, self.on_player_join)
```

## イベントハンドラー

イベントハンドラーは、サーバーインスタンスとイベントデータを受け取るメソッドです。（変更された可能性のある）イベントデータを返す必要があります。

```python
def on_player_join(self, srv: server.Server, evt: event.PlayerJoinEventData) -> event.PlayerJoinEventData:
    print(f"Player {evt.player.get_name()} joined!")
    return evt
```

## イベント種別

`event.EventType` 列挙型には、利用可能なすべてのイベントが含まれています。一般的なイベントには次のものがあります:

- `PLAYER_JOIN_EVENT`
- `PLAYER_QUIT_EVENT`
- `PLAYER_CHAT_EVENT`
