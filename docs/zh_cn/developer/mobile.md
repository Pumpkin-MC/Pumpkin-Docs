# 在移动设备上开发 Pumpkin

你可以直接在 Android 设备上编辑 Pumpkin 的源代码。
本页就是用 Android 上的 Helix 编写的。

先安装一个终端应用。
推荐使用 [Termux](https://github.com/termux/termux-app/releases)，它稳定且开源。
请根据设备的处理器架构选择对应的 APK 文件，下载并安装 Termux。

打开 Termux，更新软件包并安装开发工具。本教程使用易于上手的 Helix 编辑器。

```bash
  pkg update && pkg upgrade
  pkg install build-essential git rust rust-analyzer taplo helix helix-grammar nodejs
```

如果你打算提交代码，还需要安装 GitHub 命令行工具（GitHub CLI）。

```bash
  pkg install gh
```

如果你希望命令行比 Bash 更容易上手，可以安装 fish 并将它设为默认 shell。

```bash
  pkg install fish
  chsh -s fish
```

接下来配置开发环境。
如果你打算提交代码，请先登录 GitHub。

```bash
  gh auth login
```

配置 Git 的身份凭据和默认编辑器，例如将编辑器设为 Vim。

克隆 Pumpkin 仓库前，你可以先用 `mkdir proj` 创建项目目录。

```bash
  git clone --branch 0.3.0+26.4-26.70 https://github.com/Pumpkin-MC/Pumpkin.git
```

如果你打算提交代码，请先在 GitHub 上复刻仓库，再将上述命令中的 `Pumpkin-MC` 替换为你的 GitHub 用户名。

克隆完成后，就可以在 Helix 中编辑源代码了。

## 常见问题

### 如何使用文本编辑器？

输入 `hx <path>`，将尖括号及其中的内容替换为文件路径。

### 如何浏览项目？

在终端中，用 `ls` 列出目录内容，用 `cd` 切换目录。
也可以用 `hx <dir>` 启动 Helix，直接浏览指定目录。

### 如何在编辑器中输入？

在普通模式下按 `i` 进入插入模式。

### 如何退出编辑器？

按 Esc 返回普通模式。输入 `:q!` 放弃更改并退出，或输入 `:wq` 保存后退出。

### 在哪里可以学习如何使用这个编辑器？

运行 `hx --tutor` 打开交互式教程，或访问 Helix 官网。

### 为什么不使用 VS Code？

1) 在移动设备上配置 VS Code 较复杂，网页版的功能也有限。
2) rust-analyzer 在这个环境中无法运行。模拟器或许能解决这个问题，但会拖慢编译速度。
3) 使用 VS Code 时最好配合鼠标。Helix 的操作只需键盘即可完成。
4) 部分设备运行 VS Code 时响应较慢。

### 如何让输入更方便？

如果用触摸屏输入代码不方便，可以试试外接蓝牙键盘。入门款就能满足日常编辑需要。
