# DSH Host Monitor（Windows + Linux）

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

DeepSeek Harness Web UI 的宿主机资源监控插件。它在左侧边栏提供独立监控页，并根据 DSH 槽位占用情况显示底部紧凑栏或侧栏底部 CPU/内存状态按钮。

本仓库基于上游 [`rusrisotto/dsh-host-monitor`](https://github.com/rusrisotto/dsh-host-monitor)（上游 MIT，© 2026 rusrisotto，声明保留在 [NOTICE](NOTICE)）修改：保留原有 Linux 实现，并新增只读的 Windows 原生采集后端和硬件配置面板。本修改版以 **MITNC-1.0（MIT + NO CLAUDE）** 分发，完整条款见 [LICENSE](LICENSE)；上游 MIT 部分继续适用 MIT。

> 注意：上游 GitHub 仓库目前仍是仅支持 Linux 的版本；需要 Windows 支持时请安装本目录这份修改版源码。

## 功能

- **监控页面**（左侧菜单 `主机监控`）：
  - CPU、内存、GPU、磁盘、网络汇总卡片、状态阈值、原因弹层与历史曲线。
  - **处理器**：总体与每个逻辑核使用率、频率、核心数；Linux 额外显示负载均值、温度与 user/system/iowait 等分布；Windows 在硬件面板中显示处理器详细规格。
  - **内存**：已用、可用、空闲、缓存。Linux 显示 Swap 与换入/换出速率；Windows 显示提交内存（物理内存 + 页面文件，Committed Bytes / Commit Limit）、备用缓存、空闲/零页列表替代 Linux Swap 指标。
  - **GPU**：两种平台都支持 `nvidia-smi` 的 NVIDIA 完整遥测。Windows 还通过 DXGI + WDDM 性能计数器支持 Intel/AMD/其他显卡：总体利用率、专用与共享显存、核显内存池、VideoDecode/VideoEncode 引擎活动。核显的合计指标明确标为 **GPU 内存（专用 + 共享）**，不冒充物理显存；`gpuMemoryUsage` 阈值在核显上按此合计池计算，在独显/NVIDIA 上按专用显存计算。`nvidia-smi` 可用时 NVIDIA 卡采用其数据并去重，非 NVIDIA 卡追加显示。存在多张显卡时，每张显卡默认只显示关键指标（使用率、所报告的 GPU 内存、有数据时的温度），点击“展开全部”可查看完整遥测；只有一张显卡时始终完整显示，不折叠。
  - **磁盘**：型号、类型、容量、健康状态、卷/挂载点、占用率、读写吞吐、IOPS、延迟、繁忙度；Windows 额外显示总线、固件。磁盘实时性能来自 Windows 物理磁盘性能计数器。
  - **网络**：接口、IP、速率、MTU、MAC、收发速率/包速率、利用率、错误与丢包。Windows 默认显示已连接的物理网卡；设置 `includeVirtualInterfaces: true` 或显式 `interfaces` 可显示虚拟网卡。
  - **硬件配置（Windows）**：整机厂商/型号/机箱/系统、CPU 详细规格、主板与 BIOS、每条内存（插槽、容量、类型、标称与实际频率、形态、料号）、物理/虚拟显卡、物理硬盘（总线、盘符卷；WMI 可用时还会显示固件、健康与温度）、物理网卡；虚拟网卡和虚拟显示驱动单独汇总。WMI/CIM 仓库损坏时自动回退到注册表、SMBIOS、.NET 与性能计数器，不再显示“无效类/无效命名空间”。
  - **历史曲线**：CPU/内存、GPU 利用率/显存、网络、磁盘 I/O 等；当 Windows 无法取得温度或 GPU PCIe 吞吐时，不显示空白图表并明确标记缺失项。
- **紧凑状态入口**：当全局单占槽位 `shell.bottom` 空闲时，窗口底部显示完整紧凑栏（主机名、CPU、内存、GPU 使用率、GPU 显存占用比例、有数据时的温度和负载、网络、磁盘吞吐）；在 DSH 0.3.0-rc.3 等版本中，`shell.bottom` 已被 `experimental-inspector`（开发者工具底栏）占用，本插件不会覆盖它，而是在左侧栏底部设置旁注册一个紧凑的 `CPU / 内存 / 显存` 占用比例状态按钮（例如 `CPU 6% · 内存 60% · 显存 85%`）。二者点击都可打开监控页。存在多张显卡时，底部紧凑栏和左下角状态按钮均按显卡顺序逐张读取同一次快照中的使用率与显存比例，使用 `GPU 5% / 7% · 显存 3% / 4%` 的形式（从左到右为 GPU 0、GPU 1）。两项各只标一次，数值字重与 CPU、内存一致。单 GPU 保持原显示方式；没有数据的位置以 `—` 占位，不把汇总值当作单卡值。悬停可查看完整的 GPU 序号和对应阈值提示。
- **界面语言**：简体中文（`zh`）、俄语（`ru`）、英语（`en`），跟随 DSH Web 界面语言自动切换；插件管理器的元数据也提供中文、英文、俄文（`locale/zh.json`、`locale/en.json`、`locale/ru.json`）。
- **只读、无遥测**：不写系统配置、不发送网络数据、不安装驱动或第三方程序。
- **无 npm 依赖、无构建步骤**，直接由 DSH 加载 `index.js`、`client.js` 和 `lib/`。

## 支持范围与已知限制

| 项目 | Windows 数据来源 | 缺失/限制说明 |
| --- | --- | --- |
| CPU 总使用率、每逻辑核 | Node `os.cpus()` 时间差 | 与 Linux 同样按逻辑核展示 |
| CPU 型号/厂商/插槽/物理核/缓存/最大频率 | `Win32_Processor`；回退：`CentralProcessor` 注册表 + SMBIOS Type 4/7 | 在硬件配置面板显示；WMI 不可用时仍可取得插槽、物理核、逻辑线程、L2/L3 缓存与最大频率 |
| CPU 频率 | Node `os.cpus()[].speed` 平均值 | 操作系统报告的频率 |
| load average、PSI、CPU 温度 | 标准 Windows API 不提供 | 返回空值；紧凑栏不显示 load，空温度图隐藏。会尽力读取 ACPI 热区，若固件/驱动暴露则显示 |
| 内存与缓存 | Node `os.totalmem()/freemem()` + 性能计数器 `\Memory\*`（WMI 可用时回退到 `Win32_PerfFormattedData_PerfOS_Memory`） | `available` 即可用物理内存；`free` 为空闲/零页列表；`commit` 为 Committed Bytes / Commit Limit |
| GPU | NVIDIA：`nvidia-smi -q`；其他：DXGI + `GPUEngine` / `GPUAdapterMemory` 计数器 | 通用路径**不提供** GPU 温度、风扇、功耗、核心/显存频率、PCIe 代际/宽度/吞吐、显存控制器占用率、GPU 进程名；这些字段隐藏或显示为不可用，不会伪造 |
| 物理磁盘/卷 | `Get-PhysicalDisk`、`Win32_DiskDrive`、分区关联、Node `statfsSync`；回退：`disk\Enum` + `Partmgr\PartitionTableCache` + `MountedDevices` | 卷占用率每轮重新读取文件系统；WMI 损坏时仍可识别每块物理盘、容量、总线类型及盘符（固件/健康/温度/SMART 不可用） |
| 磁盘 I/O | 性能计数器 `\PhysicalDisk(*)\*`（WMI 可用时回退到 `Win32_PerfFormattedData_PerfDisk_PhysicalDisk`） | 读写字节/秒、IOPS、读/写延迟（按 IOPS 加权）、繁忙度、队列 |
| 磁盘温度 | `Get-StorageReliabilityCounter`（尽力而为） | 很多机器不返回（本机即不可用）；Windows 不使用 `smartctl` |
| 网络适配器 | `Get-NetAdapter`、`Get-NetAdapterStatistics`、Node `os.networkInterfaces()`；回退：.NET `NetworkInterface` + `Control\Network` 注册表 | 累计字节/包计数由 Node 做差得到速率；WMI 损坏时仍可识别物理网卡、速率、MAC、MTU 与实时收发速率，并过滤 Wi‑Fi Direct/蓝牙等虚拟适配器 |
| 主板/BIOS/内存条/整机 | `Win32_*`；回退：`HARDWARE\DESCRIPTION\System\BIOS` 与 SMBIOS Type 1/2/3/17 原始数据 | 可显示主板厂商/型号/版本、BIOS 版本与日期以及每条已安装内存的容量、类型、频率和料号；固件提供的序列号会显示在本地页面 |
| 电压/风扇/电池/整条 PCIe 总线/SSD 磨损等 | Windows 自带 WMI 无通用数据源 | 不显示，不安装第三方驱动或代理 |

### 运行依赖

- DSH Web UI；已在 DSH `0.3.0-rc.3`、Windows 11、Node 24 上验证。
- Windows 10/11 自带的 **Windows PowerShell 5.1**：`%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe`。
- 系统自带 CIM/WMI 命令（`Get-CimInstance`、`Get-PhysicalDisk`、`Get-NetAdapter`、`Get-NetAdapterStatistics`、`Get-StorageReliabilityCounter`）与 .NET Framework C# 编译器（`Add-Type`，仅用于 DXGI 探测）。若本机 WMI 仓库损坏（`root/cimv2` 无类、Storage/StandardCimv2 命名空间缺失），采集器会自动改用注册表、SMBIOS、`.NET NetworkInterface/DriveInfo` 与 `Get-Counter`，无需管理员权限或系统修复。
- 通常**不需要管理员权限**。NVIDIA 完整遥测可选：安装显卡驱动后自带的 `nvidia-smi.exe`（默认配置 `nvidia-smi` 时会自动在 `System32` 查找）。
- Windows 首次启动会在后台启动一个只读 PowerShell 子进程，用 `Add-Type` 编译内嵌 DXGI 小工具，因此首个样本约需数秒（本机实测约 5–6 秒，含硬件清单）；之后约 1 秒一个样本。插件卸载时会终止该子进程。
- 如果 `/etc/os-release` 或 Linux `/proc` 不存在（即 Windows 环境），Host 自动走 Windows 分支，不需要额外开关。

## 安装

1. 打开 DSH Web UI → **插件（Plugins）** → **添加插件（Add plugin）**。
2. 选择本仓库目录（包含 `package.json` 的 `dsh-host-monitor` 文件夹）作为本地插件目录。
3. 安装并启用插件，若侧边栏尚未出现 `主机监控` 可刷新页面。
4. 插件直接从本地目录加载，无需 `pnpm install` 或构建。修改 `index.js`、`client.js` 或 `lib/` 后需重新加载 DSH profile 或重启 DSH。

## 配置

默认配置见 `cordis.patch.yml`：

```yaml
- id: host-monitor
  name: dsh-host-monitor
  config:
    intervalMs: 2000
    historyPoints: 300
    diskTemperature: auto
    smartctlViaSudo: false
    smartctlIntervalMs: 30000
    compactBar: true
    gpuEnabled: true
    gpuCommand: nvidia-smi
    gpuIntervalMs: 2000
    inventoryIntervalMs: 60000
```

可在 profile 的 `cordis.patch.yml` 中覆盖同 id 配置（覆盖会替换整个 `config`，请保留需要设置的键）。

| 键 | 默认值 | 说明 |
| --- | --- | --- |
| `intervalMs` | `2000` | 采样间隔，500–60000 ms |
| `historyPoints` | `300` | 内存中历史点数，10–3600 |
| `inventoryIntervalMs` | `60000` | Windows 硬件清单刷新间隔，5000–3600000 ms |
| `diskTemperature` | `auto` | Linux：`auto`/`hwmon`/`smartctl`/`off`；Windows：`auto` 读取可选的 Storage 温度，`off` 关闭 |
| `smartctlCommand` / `smartctlViaSudo` / `smartctlIntervalMs` / `smartctlDeviceType` | 上游默认值 | 仅 Linux 的 `smartctl` 选项 |
| `compactBar` | `true` | 是否显示底部紧凑栏 |
| `gpuEnabled` | `true` | 是否采集并显示 GPU |
| `gpuCommand` | `nvidia-smi` | NVIDIA 命令路径；默认名称在 Windows 下会自动尝试 `System32\nvidia-smi.exe` |
| `gpuIntervalMs` | `2000` | `nvidia-smi -q` 轮询周期，1000–60000 ms |
| `windowsPowerShellCommand` | 自动 | 可选，显式指定 Windows PowerShell 可执行文件 |
| `includeVirtualInterfaces` | `false` | 是否包含虚拟网卡 |
| `mounts` | `auto` | 要显示的挂载点/盘符列表，如 `['/home']`、`['C:\\', 'D:\\data']`，或 `auto` |
| `interfaces` | `auto` | 网络接口名列表，或 `auto` |
| `thresholds` | 内置 | 各指标 `[warn, crit]` 阈值 |

内置阈值：`cpuUsage [80,92]`、`memoryUsage [80,90]`、`swapUsage [80,95]`、`commitUsage [80,95]`、`cpuTemp [80,90]`、`gpuUsage [85,95]`、`gpuMemoryUsage [85,95]`、`gpuTemp [80,90]`、`diskUsage [80,90]`、`diskTemp [55,70]`、`diskAwaitMs [50,200]`、`diskUtil [85,97]`、`netUtil [80,95]`。

## 排查与开发

直接在 PowerShell 中运行采集器（只输出两行 NDJSON：一次 `inventory` + 一次 `sample`）：

```powershell
powershell.exe -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File .\lib\windows-collector.ps1 -Once
```

- 若 PowerShell 被执行策略或安全软件阻止，页面会显示采集错误；可通过 `windowsPowerShellCommand` 指向兼容的 Windows PowerShell 5.1 路径。
- 若 `Add-Type` 被禁止，DXGI 通用 GPU 探测会失败并回退到 WMI 显示适配器清单（遥测显示不可用），其余 CPU/内存/磁盘/网络仍使用 WMI/Node 数据。
- 若 `Get-CimInstance` 报“无效类 / 无效命名空间”，采集器会自动检测并切换到 `lib/windows-fallback.ps1` 的无 WMI 路径，并把原始 SMBIOS 交给 `lib/smbios.js` 解析。此时缺少的仅是由 Storage WMI 才提供的磁盘固件/健康/温度和 SMART 数据，CPU 拓扑、主板/BIOS、内存条、磁盘容量/盘符、网卡与实时速率均正常显示。
- 无 NVIDIA 显卡时 `nvidia-smi` 找不到属于正常情况；Windows 上会自动展示可用的通用 GPU 数据。
- 测试：

```bash
pnpm test          # 或 node --test
node --test test/windows-live.test.js
```

在 Windows 上会运行真实采集器与 `HostMonitor` 实机测试（约 15 秒）；非 Windows 平台自动跳过实机测试。测试同时校验中文、英文、俄文字典键完全一致、SMBIOS 解析、WMI-free 回退归一化以及逐卡 GPU 使用率与显存占比的紧凑状态显示。

## API

与上游一致，需要 DSH Web 鉴权：

- `GET /host-monitor/api/snapshot`：Windows 快照包含 `platform: "win32"`、`hardware`（硬件清单）、`memory.commit`、`gpu.source` 等字段。
- `GET /host-monitor/api/history?seconds=600`：返回指定时间窗历史。

## 许可证

MIT + NO CLAUDE License（MITNC-1.0），完整条款（包括 Excluded Party 定义与权利保留）见 [LICENSE](LICENSE)。修改部分版权 © 2026 suishixingkong；上游项目版权 © 2026 rusrisotto 及其 MIT 许可声明保留在 [NOTICE](NOTICE)，上游 MIT 许可部分继续适用 MIT。MITNC-1.0 是带 NO CLAUDE 排除条款的 source-available 许可，不属于 OSI 认可的开源许可。
