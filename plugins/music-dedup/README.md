# 重复歌曲检查

在 Mono 插件页安装 `org.mono.music-dedup-1.1.6.mono-plugin`，按提示授权 Node 后台，从插件卡片的「⋯」菜单选择「打开页面」，再点击「扫描曲库」。

插件读取 Mono 已导入的本地歌曲。它按规范化后的歌名和艺人分组，要求组内任意两首时长相差至多 2 秒。同一路径只算一个文件。结果是基于标签和时长的疑似重复。

音质分档为无损、至少 256 kbps 的有损、其余已知码率的有损。组内按码率、采样率、时长以 60%、25%、15% 加权。音质资料缺失时可能无法推荐最佳版本。

文件大小和创建时间由插件 Node 后台读取。每条结果提供「复制路径」和「定位文件」。

可从仓库根目录运行 `./tooling/pack.ps1 -MonoRoot <Mono> -Source plugins/music-dedup -Output ../org.mono.music-dedup-1.1.6.mono-plugin` 重新打包。
