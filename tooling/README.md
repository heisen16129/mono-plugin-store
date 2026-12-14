# 构建和目录

使用 Windows PowerShell 时可以复用已安装 Rust 的 Mono 主仓库打包器：

```powershell
./tooling/pack.ps1 -MonoRoot D:/work/rust/mono -Source plugins/ui-language-ja -Output ../org.mono.ui-language-ja-1.0.4.mono-plugin
```

`-Source` 必须是准备好的包源目录，不能含 `node_modules`、缓存或旧安装包。打包器会按 Mono 规则校验并生成包内完整性文件。

本次迁移保留现有构建脚本及相对路径。需要 Mono 主仓库依赖的插件，可先在独立的 Mono 开发工作区用本仓库对应插件源文件进行构建，然后把产物交给这里的发布流程。AMLL、Apple Music 歌词和 MCP 仍引用主项目；MineRadio 仍需其上游源码树，Folia 歌词仍需其上游版本。源码迁移不等于这些插件已经改成独立构建。

## 市场目录

运行 `python tooling/catalog.py releases.json catalog/v1.json`。输入文件由发布人准备，逐条绑定已发布的包与实际 Release 地址：

```json
[
  {
    "package": "../org.mono.ui-language-ja-1.0.4.mono-plugin",
    "downloadUrl": "https://github.com/heisen16129/mono-plugin-store/releases/download/org.mono.ui-language-ja-v1.0.4/org.mono.ui-language-ja-1.0.4.mono-plugin",
    "category": "appearance-tools",
    "channel": "stable"
  }
]
```

可选的 `readmeUrl` 应指向本仓库某个固定提交的原始文件。目录生成工具不上传、不发布、不查询网络：加入条目前先验证附件和文档地址。没有发布内容时，输入 `[]`。同一 ID、同一频道只收录一个可下载版本。
