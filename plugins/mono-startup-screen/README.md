# Mono 启动动画插件

在两处等待确认时，扫描线会循环，确认后停止循环。

启用后，Mono 的主题列表会新增「Mono 启动风格」。安装或启用不会替你切换；手动选中后才应用。停用或卸载插件后，主题会从列表移除。

当前安装包：`org.mono.startup-screen-1.4.6.mono-plugin`（需重新编译支持包内主题的 Mono 宿主）。在支持第三方 `startup.page` 插槽的 Mono 中，通过插件管理安装并启用，然后重启。Esc 可以跳过动画；启动动画不会更改宿主的窗口栏或授权状态。

动画基于 MIT 授权的 [dsh-startup-screen](https://github.com/6shenhonghong9/dsh-startup-screen)（上游提交 `872ae017ff2183d195495b26111b61f518f7b420`），保留向下扫描、分幕和两次确认，替换为 Mono 标识，去掉黑场片头。许可保留在 `source/LICENSE`，并随安装包分发。

在仓库根目录重新打包：

```powershell
$source = (Resolve-Path plugins/mono-startup-screen/source).Path
$out = Join-Path (Split-Path $source) "org.mono.startup-screen-1.4.6.mono-plugin"
cargo run --manifest-path src-tauri/Cargo.toml --example plugin_pack -- $source $out
```


同一张主题可用 palette.background 设整窗纯色，或设 backdrop 为 startupLight 使用宿主渐变。regionBackgrounds 中的 menu、content、player 接受 #RRGGBB；不填的区域透出整窗背景。示例只覆盖播放栏，不增加主题卡。此配置可在插件声明中修改，不提供设置页色板。
