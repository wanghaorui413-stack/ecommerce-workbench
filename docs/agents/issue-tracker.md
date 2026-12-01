# Issue tracker: GitHub

仓库：`wanghaorui413-stack/ecommerce-workbench`。
规格和任务以 GitHub Issues 为准；本地需求文档作为参考。

## 操作规则

- 发布规格或任务时创建 Issue；读取任务时读取正文、评论和标签。
- 优先使用 GitHub 连接器；能力不足时使用 `gh`，显式指定 `--repo wanghaorui413-stack/ecommerce-workbench`。
- 使用 `gh` 写入多行正文时，以 UTF-8 文件配合 `--body-file`；不把多行正文拼进 shell 命令。
- 标签角色遵循 `triage-labels.md`。已有规格拆出的任务直接标记 `ready-for-agent`，不重复分流。
- 拆分后的任务关联规格父 Issue，优先使用原生子任务和阻塞关系；不支持时在正文记录 `Parent` 和 `Blocked by`。
- 只有阻塞任务全部关闭后才能开始；从未分配且未被阻塞的任务中选择下一项。
- 领取任务时分配给执行者；通过验收后关闭。若通过 PR 交付，在合并后关闭。
- 拆分任务时保留父 Issue 的状态和正文。
- 关闭任务时记录交付结果与验证证据。

## Pull requests as a triage surface

**PRs as a request surface: no.**

## Wayfinding operations

- 地图为父 Issue，子决策任务使用原生子任务关系；不支持时以正文链接关联。
- 按需创建 `wayfinder:map` 和 `wayfinder:<type>` 标签；类型为 research、prototype、grilling 或 task。
- 阻塞关系优先使用原生依赖，回退时在正文列出 `Blocked by`。
- 开始前分配给执行者；解决后记录答案并关闭子任务，将结论链接补充到地图。
