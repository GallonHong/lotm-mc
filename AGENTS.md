# Repository instructions

- Keep third-party base models and textures intact.
- Put navigation, HUD, and cross-addon compatibility changes in the consuming add-on instead of Test Guns when possible.
- Firearm bugfixes and balancing requested by the user are permitted.

## 基岩版动作移植与回归检查

以下是本仓库移植时实际遇到的问题。改动哪个环节，就检查相应条目。以后确认了新的移植问题，在这里补充复现条件、根因和验证方法，避免把尚未验证的猜测写成通用规则。

### 资源与骨骼

- 先从原包的 display 或 attachable 追到实际引用的几何、UV、动画、控制器和音效。区分物品栏图标、手持模型和飞行模型。Java 的 Lua 状态机不会随动画 JSON 自动运行。列出实际接入的动作，未接入的原包动作不能算已移植。
- 原始资源保留在参考目录，修改派生副本。删除 Java 占位手臂、相机或辅助骨骼时，检查剩余骨骼的父链、旋转中心、定位点和动画引用。旧资源可能残留望远镜等无关骨骼。模型看起来完整也要查孤立节点。
- 分别核对玩家、人机和手持物骨骼。玩家用 `rightArm/leftArm`，本项目的 `apoc:pvp_bot` 用 `rightarm/leftarm`。人机已有 `imperial_hold` 抬臂动作，移植时按原姿态叠加差值。确认实体启用 attachables，物品根骨骼绑定正确的手部槽位。
- 第一人称和第三人称分别校准。曾出现近战模型落在脚边、盾面横穿肩膀、远景模型垂地。检查手部绑定、父骨骼旋转、比例和握点，避免把第一人称相机偏移复制给第三人称。双持物品分别检查左右手。用正面、背面、侧面和俯视检查待机、移动、潜行与动作结束后的姿态。
- 遇到单手、透明手臂或副手持盾时手臂消失，分别查手臂几何、皮肤 UV、材质透明度、显隐条件和原版手臂隐藏逻辑。空副手与副手持盾都要检查，防止重复渲染或两套手臂同时隐藏。

### 动作触发与时序

- 沿输入事件、脚本分支、动作编号、动画别名、控制器条件、实际骨骼依次核对。破阵者曾因漏登 `gunVisuals.js` 的 `inspectionTicks` 而在满弹左键时走换弹分支。复用已有姿态时核对 `poseIndex`、`visualIndex` 和客户端判断，避免影响共用骨架的其他物品。
- 分开测满弹检视、缺弹换弹、潜行技能、空挥、点击方块和触屏输入。挥手与击中方块可能重复上报，检查去重与延迟回调。检视应可被切槽、使用和换弹中断，取消后清掉旧动作、延迟音效及状态。
- 把动画秒数换算成游戏刻对照脚本。当前三种 PvP 投掷物取出约 3 刻，第 5 刻出手，第 10 刻收尾。曾出现取出长达 0.73 秒、出手时仍在抬手，以及人机提前换回原物品。测试快速使用、连点、切走又切回、倒地、复活和退赛，确保只扣一次物品，延迟回调不会写到新实体或新对局。
- 开镜时分别检查镜框中心、屏幕准星、曳光起点和命中位置。复用骨架不会自动更新模型定位点和 `ordinaryMuzzlePoses.js`。检查腰射、半开镜、完全开镜、近处遮挡，避免多个模型重复发出同一特效。纯显示修复保留原有玩法数值和碰撞规则。
- 绳降曾因持续传送干扰视角，横移输入方向也曾反转。用相对墙面、转头和 A/D 双向测试验证。检查挑檐底面、墙角和连桥高窗台，分别验证开口净高、落脚面、破玻璃时序、途中受阻和中断后状态清理。

### 资源包覆盖与验收

- 世界中同时存在 `test_guns_rp/entity/player.entity.json` 和 `apocalypse_test_guns_pose_compatibility/entity/player.entity.json`。修改共享玩家动作时同步两份描述并比较实际打包内容。保持本项目测试要求的 `scripts.animate.length < 256`，接近上限时将同组动作放入动画控制器，检查共用姿态的旧物品。
- 针对改动运行 `addons/development/test_guns_2d_addon/tests/` 下的 `test_ea_visuals.mjs`、`test_holo_view.mjs` 以及 `addons/development/sapi_server_addon/tests/` 下的 `test_pvp_rope.mjs`、`test_pvp_depots.mjs` 等相关测试。模拟环境要覆盖真实的事件顺序、延迟任务和实体有效性，保留原断言。
- 发布时核对行为包与资源包版本、依赖、世界启用清单、压缩包完整性和修改文件的内容。新导入后查看本次 `ContentLog`，旧存档不会自动更新。静态检查和模拟测试无法证明原生渲染正确，未进游戏时明确说明尚未实测。

## Git / GitHub access (this Windows host)

- `origin` is SSH: `git@github.com:GallonHong/lotm-mc.git`. Push access is verified: `ssh -T git@github.com` answers `Hi GallonHong/lotm-mc!` (the key is a repo-scoped GitHub deploy key with write access).
- GitHub auth uses the dedicated key `~/.ssh/id_ed25519_github`; `~/.ssh/config` already has its `Host github.com` block (`IdentitiesOnly yes`). Never regenerate, replace, or overwrite it, and do not touch any other key in `~/.ssh` (`id_ed25519` belongs to Gitee).
- Repo-local `core.sshCommand` is set to `C:/Windows/System32/OpenSSH/ssh.exe`. Git's bundled msys ssh cannot start under the DSH Windows sandbox (`couldn't create signal pipe`), so keep git on native OpenSSH. Do not append ssh options to that setting: git then runs it through msys `sh.exe`, which fails the same way.
- `hostfile_replace_entries: mkstemp: Permission denied` / `update_known_hosts ... Permission denied` warnings on git and ssh calls are harmless (the sandbox cannot write `~/.ssh/known_hosts`). Ignore them; they do not affect fetch/push.
- `~/.ssh` is outside the workspace, so the confined agent cannot write there. Any key or ssh-config change needs one approved full-access command.
- Sandbox quirk: files created by `ssh-keygen` inside the workspace get a protected ACL (user has Modify but not Delete), so the confined agent cannot delete them or edit their permissions. If one must be removed, ask the user to delete it from Explorer.
