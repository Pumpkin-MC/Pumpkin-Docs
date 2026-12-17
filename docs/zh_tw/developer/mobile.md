# 在行動裝置上開發 Pumpkin

你可以直接在 Android 裝置上編輯 Pumpkin 的原始碼。
本頁就是用 Android 上的 Helix 編寫的。

先安裝一個終端機應用程式。
推薦使用 [Termux](https://github.com/termux/termux-app/releases)，它穩定且開源。
請根據裝置的處理器架構選擇對應的 APK 檔案，下載並安裝 Termux。

開啟 Termux，更新套件並安裝開發工具。本教學使用易於上手的 Helix 編輯器。

```bash
  pkg update && pkg upgrade
  pkg install build-essential git rust rust-analyzer taplo helix helix-grammar nodejs
```

如果你打算提交程式碼，還需要安裝 GitHub 命令列工具（GitHub CLI）。

```bash
  pkg install gh
```

如果你希望指令列比 Bash 更容易上手，可以安裝 fish 並將它設為預設 shell。

```bash
  pkg install fish
  chsh -s fish
```

接下來設定開發環境。
如果你打算提交程式碼，請先登入 GitHub。

```bash
  gh auth login
```

設定 Git 的身分憑據和預設編輯器，例如將編輯器設為 Vim。

複製 Pumpkin 儲存庫前，你可以先用 `mkdir proj` 建立專案目錄。

```bash
  git clone --branch 0.3.0+26.4-26.70 https://github.com/Pumpkin-MC/Pumpkin.git
```

如果你打算提交程式碼，請先在 GitHub 上復刻儲存庫，再將上述指令中的 `Pumpkin-MC` 替換為你的 GitHub 使用者名稱。

複製完成後，就可以在 Helix 中編輯原始碼了。

## 常見問題

### 如何使用文字編輯器？

輸入 `hx <path>`，將尖括號及其中的內容替換為檔案路徑。

### 如何瀏覽專案？

在終端中，用 `ls` 列出目錄內容，用 `cd` 切換目錄。
也可以用 `hx <dir>` 啟動 Helix，直接瀏覽指定目錄。

### 如何在編輯器中輸入？

在普通模式下按 `i` 進入插入模式。

### 如何退出編輯器？

按 Esc 返回普通模式。輸入 `:q!` 放棄更改並退出，或輸入 `:wq` 儲存後退出。

### 在哪裡可以學習如何使用這個編輯器？

執行 `hx --tutor` 開啟互動式教學，或造訪 Helix 官網。

### 為什麼不使用 VS Code？

1) 在行動裝置上設定 VS Code 較複雜，網頁版的功能也有限。
2) rust-analyzer 在這個環境中無法執行。模擬器或許能解決這個問題，但會拖慢編譯速度。
3) 使用 VS Code 時最好配合滑鼠。Helix 的操作只需鍵盤即可完成。
4) 部分裝置執行 VS Code 時回應較慢。

### 如何讓輸入更方便？

如果用觸控式螢幕輸入程式碼不方便，可以試試外接藍牙鍵盤。入門款就能滿足日常編輯需要。
