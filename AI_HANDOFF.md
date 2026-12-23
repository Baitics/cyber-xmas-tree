# 🤖 AI Handoff Guide — CyberXmasTree（交接给其他 AI / 开发者的完整上下文）

> **致接手的 AI 助手**：请先通读本文件。它包含本项目的完整软硬件架构、已锁定不可随意改动的硬件引脚与蓝牙协议、当前完成度，以及可以直接安全二次开发的模块边界。

---

## 1. 项目总览（一句话）

**CyberXmasTree** 是一个「**实体黑金沉金电子圣诞树（ESP32-C3 + 15 颗 WS2812B + 0.96" OLED + MAX98357A I2S 八音盒）** + **纯静态 Web 3D 伴生互动网页（GitHub Pages + Web Bluetooth）**」的圣诞节定制礼物项目。

- **在线体验（GitHub Pages）**：`https://baitics.github.io/cyber-xmas-tree/`
- **GitHub 仓库**：`https://github.com/Baitics/cyber-xmas-tree`（`docs/` 目录直接部署为 GitHub Pages）

---

## 2. 仓库目录地图

```text
cyber-xmas-tree/
├── AI_HANDOFF.md                         # ← 本文件：AI/开发者接手总手册
├── README.md                             # 项目主介绍、BOM 采购清单与打样说明
├── pcb_v2_gold_preview.png               # V2 黑油 + 24K 沉金 PCB 渲染预览图
├── .github/workflows/build-firmware.yml  # 云端 CI：双环境自动编译固件并输出 merged.bin
├── docs/                                 # 纯静态前端（GitHub Pages 根目录，零构建步骤！）
│   ├── index.html                        # 苹果毛玻璃折叠 UI + 5 世界切换栏 + 情景连播 + 贺卡 + 蓝牙控制
│   ├── core/engine.js                    # Three.js 原生 MSAA 渲染 + 队列化 BLE GATT + 中文位图投屏 + WebAudio 八音盒
│   └── worlds/                           # 5 套互相独立的 3D 圣诞世界模块（可任意增删/改版）
│       ├── world_voxel.js                # 风格 1：体素雪镇（MC 像素图集 + 4角 AO + 第一人称漫游 + 放太阳灯）
│       ├── world_nordic.js               # 风格 2：北欧雪国（极光雪山 + 教堂木屋 + 冰湖滑冰 + 高架电车）
│       ├── world_onsen.js                # 风格 3：冬夜老街（银山温泉旅馆 + 太鼓桥鸟居 + 江之电与踏切）
│       ├── world_globe.js                # 风格 4：水晶音乐盒（黑金底座蓝宝石 OLED + 钢铁侠 2 PCB 透视模式）
│       ├── world_pinefall.js             # 风格 5：松雪小镇（可分享贺卡邮筒 + 8 情景按曲连播 + 互动狐狸雪鹿/火车）
│       └── pinefall_{animals,card,scenes,wishes}.{js,css}  # 松雪小镇模块化子系统（生物/贺卡分享/情景编排/心愿）
├── firmware/                             # ESP32-C3 固件与一键烧录工具
│   ├── CyberXmasTree/CyberXmasTree.ino   # 主固件（同时兼容 Arduino-ESP32 2.x / 3.x / 4.x！）
│   ├── platformio.ini                    # PlatformIO 配置（src_dir 指向 CyberXmasTree/）
│   ├── flash.ps1 / flash.sh              # Windows / macOS / Linux 一键编译烧录脚本
│   └── FLASH_GUIDE.md                    # 完整烧录、云端下载 .bin、串口调试与排障手册
├── hardware/                             # 嘉立创 EDA 专业版原理图 + PCB 工程源文件
│   └── CyberXmasTree_V2_Gold.epro2       # V2.3 完整工程（EasyEDA Pro v3/v4 `文件 -> 打开` 或拖入导入）
└── manufacturing/                        # 嘉立创直接可打样的生产文件
    ├── CyberXmasTree_V2_Gold_Gerber.zip  # V2.3 终版黑金沉金 84×98mm 双面板 Gerber（0 DRC）
    └── CyberXmasTree_V2_BOM.xlsx         # 完整元件采购 BOM 表
```

---

## 3. 已锁定的硬件规格（修改固件或前端前务必遵守）

### 3.1 核心硬件与引脚映射（PCB V2 已定型，不可更改引脚号）

| 模块 | ESP32-C3 SuperMini 引脚 | 电路细节与注意事项 |
| :--- | :--- | :--- |
| **15× WS2812B-Mini (3535)** | `GPIO4` | 经 `R1 (330Ω)` 连 `LED_DIN_1`；`LED1` 供电经 `D1 (SS34/SS14)` 降压至 ~4.55V 确保 3.3V 数据逻辑稳定。排布为 `1+2+3+4+5 = 15` 颗（索引 `0` 为顶星，`14` 为右下底角）。 |
| **0.96" SSD1306 OLED (I2C)** | `GPIO6 (SDA)` / `GPIO7 (SCL)` | 128×64 单色屏，默认 I2C 地址 `0x3C`，排针线序 **`GND-VCC-SCL-SDA`**。 |
| **MAX98357A I2S 功放 + 8Ω 1W 喇叭** | `GPIO5 (BCLK)` / `GPIO1 (LRC)` / `GPIO0 (DIN)` | 标准 Philips I2S 16-bit 立体声 @ `22050Hz`；5V 直供，6 复音瑞士八音盒波形合成器。 |
| **物理按键 `SW1` (MODE)** | `GPIO3` (`INPUT_PULLUP`) | 短按切灯效 `0..7`，长按 `>650ms` 开关灯。 |
| **物理按键 `SW2` (MUSIC)** | `GPIO10` (`INPUT_PULLUP`) | 短按切 OLED 页面，长按 `>650ms` 播放/暂停并切换歌曲。 |
| **扩展接口 `J4` (1×5P)** | `3V3, GND, GPIO7, GPIO6, GPIO20` | 预留扩展口（可外接传感器或模块）。 |

### 3.2 15 颗灯珠的 2D 圣诞树坐标映射（`0` = 顶星）

```text
Row 0:          [0]                 (col 2)
Row 1:       [1]   [2]              (col 1, 3)
Row 2:     [3]  [4]  [5]            (col 0, 2, 4)
Row 3:   [6] [7]   [8] [9]          (col 0, 1, 3, 4)
Row 4: [10] [11] [12] [13] [14]     (col 0, 1, 2, 3, 4)
```

---

## 4. BLE GATT 通信协议规范（前端与固件已 100% 对齐）

- **广播名称**：`CyberXmasTree`
- **Service UUID**：`12250001-2026-4c45-4458-4d4153545245`
- **特征值列表**：
  1. `CHAR_CMD_UUID` (`12250002-2026-4c45-4458-4d4153545245`) — `WRITE / WRITE_NR`（UTF-8 文本指令）
  2. `CHAR_STATE_UUID` (`12250003-2026-4c45-4458-4d4153545245`) — `READ / NOTIFY`（JSON 状态同步）
  3. `CHAR_DOODLE_UUID` (`12250004-2026-4c45-4458-4d4153545245`) — `WRITE / WRITE_NR`（128×64 二进制像素图分包）

### 4.1 文本指令表（写入 `CHAR_CMD_UUID`）

| 指令格式 | 参数范围 | 作用 |
| :--- | :--- | :--- |
| `E:<id>` | `0..8` | 切换灯效（0~6 预设，7 自动轮播，8 自定义点涂；自动保存 NVS） |
| `B:<val>` | `10..200` | 设置亮度（建议默认 90~120，兼顾 USB 供电电流安全） |
| `S:<val>` | `1..5`（也兼容 `15..120` 自动映射） | 设置动画速度 |
| `P:<idx>,<r>,<g>,<b>` | `idx:0..14`, `rgb:0..255` | 单颗点涂指定灯珠并自动切入 Custom Paint (`E:8`) |
| `N:<text>` | 最多 16 字符（ASCII） | 修改 OLED 贺卡收礼人标题（自动保存并切回第 0 页） |
| `M:<text>` | 最多 20 字符（ASCII） | 修改 OLED 祝福语（自动保存并切回第 0 页） |
| `G:<page>` | `0..4` | 切换 OLED 页面：`0=贺卡, 1=圣诞树, 2=时钟/BLE, 3=音乐盒, 4=涂鸦` |
| `K:<freqHz>` | `100.0..2400.0` | 实时敲响八音盒单音并点亮对应行灯珠（网页钢琴键） |
| `T:<song>,<0\|1>` | `song:0..3`, `play:0\|1` | 切歌并播放/暂停（0=Jingle Bells, 1=Merry Xmas, 2=Silent Night, 3=Canon） |
| `V:<vol>` | `0..100` | 调节功放音量（自动保存 NVS） |
| `W:<ssid>\|<pass>` | 2.4GHz Wi-Fi | 配网并启用 NTP 自动校时（东八区 UTC+8） |

### 4.2 涂鸦与中文贺卡二进制分包格式（写入 `CHAR_DOODLE_UUID`）
- 128×64 单色位图共 `1024 bytes`（MSB-first，每行 16 字节 × 64 行）。
- 分 **8 包**发送，每包 **129 字节**：`byte[0] = chunkIndex (0..7)`，`byte[1..128] = 128 字节位图数据`（前端 `engine.js` 通过 `_bleWrite` 串行队列顺序发送，支持中文贺卡在浏览器栅格化后经此通道投屏到实体 OLED）。
- 固件使用 `BLECharacteristic::getData()` + `getLength()` 原始字节读取，**不受 `0x00` 截断影响**。
- 注意：网页端 `EFFECTS[0..7]` 与固件 `EFFECT_NAMES[0..7]` 顺序不同，`engine.js` 已内置 `DEVICE_EFFECT = [1, 4, 5, 0, 2, 3, 6, 7]` 自动映射表。

### 4.3 状态同步 JSON（`CHAR_STATE_UUID` Notify）
```json
{"e":0,"b":90,"s":3,"p":0,"m":0,"t":0,"v":65,"n":"FOR YOU","g":"Merry Christmas!"}
```

---

## 5. 前端 3D 架构与扩展方式（给接手 AI 的开发指南）

前端位于 `docs/`，**纯原生 ES Modules + CDN Three.js r170**，无需 `npm install` 或打包器，本地任意 HTTP 服务器即可预览（如 `npx serve docs` 或 `python -m http.server -d docs 8765`），推送到 `main` 即自动发布 GitHub Pages。

### 如何新增一个新 3D 风格（或重构某个世界）
1. 在 `docs/worlds/` 新建 `world_xxx.js`，导出 `export function createXxxWorld(engine)`，返回约定对象：
   - `group`: `THREE.Group`
   - `views`: 预设相机数组 `[{ name, theta, phi, dist, tx, ty, tz, chaseFn?, fpStart? }]`
   - `clickables`: 可射线点击的 Mesh 数组（设置 `userData.kind` 为 `'treeLed' | 'treeStar' | 'lamp' | 'oledScreen'` 即可自动接入引擎交互与蓝牙同步！）
   - `ledMeshes`: 长度为 **15** 的 Mesh 数组（引擎自动按灯效/点涂实时驱动颜色）
   - `lamps`: 路灯数组（引擎自动驱动 4 种差异化点击魔法特效）
   - `oledBounceLight`: 可选，OLED 屏幕反射补光灯（屏幕本体材质直接复用 `engine.oled.mat`！）
   - 可选回调：`onInteraction(hit)`、`onMusicNote(stepIdx, freq, dur)`、`constrainOrbit(goal, dt, auto)`、`update(dt, t, ef, briK)`
2. 在 `docs/index.html` 注册 `engine.registerWorld('xxx', createXxxWorld)` 并在顶部 `.world-switcher` 加一个按钮即可。

> **重要美术经验教训（避坑！）**：
> - **不要**加激进的全屏 Bloom 泛光（容易造成整体发糊“散光”），当前 `engine.js` 使用原生 MSAA + 局部受控光晕贴图（`createHaloSprite`），画面最锐利通透。
> - **不要**混搭不同美术风格与比例的外部免费 `.glb` 资产，容易风格撕裂或穿模；统一程序化/体素 PBR 材质 + 严格占位检查效果最稳。

---

## 6. 当前状态与待办建议

- ✅ **硬件 PCB V2.3**：已完成 0 DRC 审定，仓库同时包含可编辑工程源文件（`hardware/CyberXmasTree_V2_Gold.epro2`）与嘉立创沉金生产 Gerber（`manufacturing/CyberXmasTree_V2_Gold_Gerber.zip`）。
- ✅ **固件 V2.1**：支持 Arduino-ESP32 2.x / 3.x / 4.x 全版本自动适配、I2S 6 复音八音盒、BLE 双向同步、二进制安全涂鸦、串口测试命令，并配有一键脚本与 GitHub Actions 自动编译（产出 `CyberXmasTree.ino.merged.bin`）。
- ✅ **3D 伴生网页**：5 套独立风格（含最新 **Pinefall 松雪小镇** 情景连播与可分享中文贺卡）均可无硬件独立运行，且 BLE UUID / 队列写入 / 中文位图投屏与固件完全对齐。
- 💡 **接手后可优先做的定制方向**：
  1. **改送礼人名字**：可在网页 `巨幕` 面板直接改（蓝牙写入 NVS 永久生效），或修改 `CyberXmasTree.ino` 中 `recipientName` / `blessingText` 默认值。
  2. **加歌 / 改音色**：在 `CyberXmasTree.ino` 的 `SONG_0..3` 与 `docs/core/engine.js` 的 `SONGS` 同步新增圣诞或对方喜欢的曲目。
  3. **深度打磨某一套 3D 场景**：例如把「体素雪镇」升级为更丰富的小镇（增加可进入小屋、更多动物/烟花/自定义建造），或者完全按自己的审美重写 `docs/worlds/`。

---

## 7. 直接复制发给下一个 AI 的开场白（Starter Prompt）

> 你好，请先阅读仓库根目录的 `AI_HANDOFF.md` 和 `firmware/FLASH_GUIDE.md` 了解这个 CyberXmasTree 软硬件一体化圣诞树项目的全部架构、硬件引脚、BLE GATT 协议和前端 4 世界结构。
>
> 阅读完后，请先简要确认你已理解的关键约束（ESP32-C3 引脚、BLE UUID 与指令集、docs/ 纯静态结构），然后帮我做接下来的任务：
> **[在这里填你的具体需求，例如：帮我把固件烧录到 ESP32-C3 / 帮我重做更精致的 3D 场景 / 帮我加一首《告白气球》八音盒旋律]**
