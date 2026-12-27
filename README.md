# DSH Host Monitor — Windows + Linux

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

Host resource monitor for the DeepSeek Harness Web UI. It shows CPU, memory, GPU, disk and network state in a dedicated sidebar page and a compact bottom bar. This fork keeps the original Linux implementation and adds a native, read-only Windows backend plus a hardware inventory panel.

Based on [`rusrisotto/dsh-host-monitor`](https://github.com/rusrisotto/dsh-host-monitor) (upstream MIT, Copyright (c) 2026 rusrisotto; preserved in [NOTICE](NOTICE)). This modified edition is distributed under **MITNC-1.0 (MIT + NO CLAUDE)** — see [LICENSE](LICENSE). The upstream GitHub installer still points at the Linux-only version; install this checkout from its local directory to use Windows support.

[Русская версия](#русская-версия) · [中文说明](README.zh-CN.md)

## Features

- **Host Monitor page** in the left sidebar (full width, responsive):
  - summary cards for CPU, RAM, GPU, disks and network with status, usage and sparkline;
  - clickable status details explaining thresholds and missing data; partially unavailable sections keep their computed status and are marked `some data unavailable`;
  - **processor**: aggregate and per-logical-core usage, OS-reported frequency, core count. Linux adds load average, temperature and user/system/iowait/steal/idle breakdown; Windows adds detailed processor information in the hardware inventory;
  - **memory**: used, available, free and cache. Linux shows swap usage and swap-in/out rates; Windows shows commit charge (physical RAM + page file), standby cache and free/zero page list instead of Linux swap metrics;
  - **GPU**: NVIDIA cards via `nvidia-smi` on both platforms (usage, VRAM, temperature, power, fan, clocks, PCIe link/throughput, memory-bus load, codec engines and processes). On Windows, Intel/AMD/other GPUs are also shown through DXGI + Windows GPU performance counters: utilization, dedicated/shared GPU memory, integrated-GPU memory pool (labeled `GPU memory (dedicated + shared)`, not VRAM) and VideoDecode/VideoEncode activity. When `nvidia-smi` works, NVIDIA cards come from it and non-NVIDIA adapters are appended without duplicates. With multiple GPUs, every card starts collapsed to key metrics (usage, reported GPU memory and temperature when available) and a `Show all` button expands its full telemetry; a single GPU is always shown fully expanded;
  - **disks**: physical model, type, size, health, volumes/mount points, usage, read/write rate, IOPS, latency and busy time. Windows also shows bus type and firmware;
  - **network**: interfaces, addresses, speed/MTU/MAC, RX/TX rates, packet rates, link utilization, errors and drops. On Windows, connected physical adapters are selected by default; virtual adapters can be enabled with `includeVirtualInterfaces: true` or listed explicitly;
  - **hardware inventory (Windows)**: computer manufacturer/model/chassis/OS, detailed CPU, motherboard and BIOS, installed memory modules (locator, capacity, type, rated/configured speed, form factor, part number), physical and virtual display adapters, physical disks (bus, firmware, health, volumes) and physical network adapters; virtual network adapters and virtual display drivers are summarized separately;
  - **history**: in-memory charts for CPU/RAM, GPU usage/VRAM, network, disk I/O, and—when sensors expose them—temperatures and GPU PCIe traffic. Empty temperature or GPU-PCIe charts are omitted on Windows machines that do not expose those metrics.
- **Compact status access**: when the single `shell.bottom` slot is free, a full-width bottom bar shows host name, CPU, RAM, GPU usage, GPU memory usage ratio, temperature/load average (when available), network and disk throughput. On DSH builds where another plugin already occupies `shell.bottom` (for example `experimental-inspector`), the monitor never shadows it; it instead registers a compact CPU / RAM / GPU VRAM status button beside Settings at the sidebar foot (for example `CPU 6% · RAM 60% · VRAM 85%`). Both open the monitor page when clicked.
- **Languages**: Chinese (简体中文), Russian and English, following the Web UI language. Plugin manager metadata is available in Chinese, English and Russian under `locale/`.
- **Read-only**: no telemetry, no network requests, no configuration writes. Linux reads `/proc`, `/sys` and optionally invokes `nvidia-smi`/`smartctl`. Windows runs the bundled read-only PowerShell helper (`lib/windows-collector.ps1`) and optionally `nvidia-smi.exe`.
- **Sampling**: every 2 seconds by default; 300 history points (about 10 minutes) kept in memory. The Windows inventory is refreshed every 60 seconds by default.
- **No npm dependencies**; no build step. `index.js`, `client.js` and `lib/` are loaded directly.

## Requirements

- DSH with the Web UI profile. Tested with DSH `0.3.0-rc.3` (Windows 11 24H2/25H2-class build, Node 24) and the original Linux code path.
- **Linux**: `/proc` and `/sys`; optional `smartmontools` for HDD temperatures; optional NVIDIA driver/`nvidia-smi`.
- **Windows 10/11**: built-in Windows PowerShell 5.1 (`%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe`) with the inbox CIM/WMI cmdlets (`Get-CimInstance`, `Get-PhysicalDisk`, `Get-NetAdapter`, `Get-NetAdapterStatistics`, `Get-StorageReliabilityCounter`), performance counters (`Get-Counter`) and .NET Framework C# compiler used by `Add-Type` for the optional DXGI probe. If the machine's WMI repository is broken (`root/cimv2` has no classes and Storage/StandardCimv2 namespaces are missing), the collector detects this automatically and switches to registry, SMBIOS, `.NET NetworkInterface/DriveInfo` and performance-counter fallbacks without requiring admin rights or system repair.
  - Administrator rights are normally **not** required for CPU, memory, GPU counters, disk performance or network statistics.
  - Optional: an NVIDIA driver with `nvidia-smi.exe` (looked up automatically in `System32` when the default `nvidia-smi` is configured) for rich NVIDIA telemetry.
  - Windows without WDDM GPU performance-counter classes or with `Add-Type` disabled still gets the rest of the monitor; GPU cards may appear in the hardware inventory with telemetry marked unavailable.
- Windows PowerShell is part of Windows; nothing needs to be installed via npm or pip.

## Install

### Local checkout (recommended for this fork)

1. Open the DSH Web UI → **Plugins** → **Add plugin**.
2. Choose the local directory of this checkout (`dsh-host-monitor/`, the directory containing `package.json`).
3. Enable the plugin, refresh the page if the sidebar item is not visible yet.
4. Open **DSH-host monitor** in the sidebar.

The plugin manager registers the bundle from `cordis.patch.yml`; external npm dependencies are not needed. Because the plugin is loaded directly from this directory, edits to `index.js`, `client.js` or `lib/` take effect after a DSH profile reload/restart.

### From source / Git

Clone this modified repository (or the upstream repository if you only need Linux), then install the clone's directory as above. `lib/windows-collector.ps1` and `lib/windows.js` must be present next to `index.js`.

## Configuration

The bundle defaults are:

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

To override, add a row with the same Loader id (`host-monitor`) to the active profile's `cordis.patch.yml`. The override replaces the complete `config`, so keep every value you want to set.

| Key | Default | Description |
| --- | --- | --- |
| `intervalMs` | `2000` | Sampling interval in ms (500–60000) |
| `historyPoints` | `300` | Number of history points kept in memory (10–3600) |
| `inventoryIntervalMs` | `60000` | Windows hardware inventory refresh interval in ms (5000–3600000) |
| `diskTemperature` | `auto` | Linux: `auto` (hwmon, then smartctl), `hwmon`, `smartctl`, `off`. Windows: `auto` reads optional Storage reliability temperature; `off` disables it |
| `smartctlCommand` | `smartctl` | Linux path to `smartctl` |
| `smartctlViaSudo` | `false` | Linux: run `smartctl` through `sudo -n` |
| `smartctlIntervalMs` | `30000` | Linux HDD polling interval in ms (5000–3600000) |
| `smartctlDeviceType` | `""` | Linux `-d` argument for `smartctl` |
| `compactBar` | `true` | Show the compact bottom bar |
| `gpuEnabled` | `true` | Collect and show GPU metrics (NVIDIA via nvidia-smi on Linux; NVIDIA + generic WDDM GPUs on Windows) |
| `gpuCommand` | `nvidia-smi` | Path to `nvidia-smi` |
| `gpuIntervalMs` | `2000` | How often to poll `nvidia-smi`, in ms (1000–60000) |
| `windowsPowerShellCommand` | auto | Optional explicit path/name for Windows PowerShell. Default resolves `%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe` |
| `includeVirtualInterfaces` | `false` | Linux and Windows: include virtual network adapters |
| `mounts` | `auto` | List of mount points to display (`/home` on Linux, `C:\` or `D:\data` on Windows), or `auto` |
| `interfaces` | `auto` | List of network interface names to display, or `auto` |
| `thresholds` | built-in | Status thresholds: `[warn, crit]` per metric |

Built-in thresholds: `cpuUsage: [80, 92]`, `memoryUsage: [80, 90]`, `swapUsage: [80, 95]`, `commitUsage: [80, 95]`, `cpuTemp: [80, 90]`, `gpuUsage: [85, 95]`, `gpuMemoryUsage: [85, 95]`, `gpuTemp: [80, 90]`, `diskUsage: [80, 90]`, `diskTemp: [55, 70]`, `diskAwaitMs: [50, 200]`, `diskUtil: [85, 97]`, `netUtil: [80, 95]`.

`commitUsage` applies to Windows commit charge. `gpuCommand` applies to `nvidia-smi` on both platforms.

## GPU monitoring

### NVIDIA via nvidia-smi (Linux and Windows)

GPU metrics are sampled with `nvidia-smi -q` (read-only) every `gpuIntervalMs` milliseconds and cached between polls. Each NVIDIA card gets its own card. On Windows, when `nvidia-smi` is missing, has no permission, or reports no NVIDIA GPU, non-NVIDIA GPUs still come from the generic Windows path, and generic NVIDIA telemetry is used if DXGI reports one. Errors are retried slowly (about once per minute). Set `gpuEnabled: false` to disable GPU collection completely.

### Generic Windows GPUs (Intel, AMD, Qualcomm, other WDDM drivers)

`lib/windows-collector.ps1` calls DXGI (via a small inline C# helper compiled once with `Add-Type`) to enumerate non-software adapters and read real dedicated/shared memory limits and LUIDs. It then samples the Windows GPU performance counters:

- `\GPU Engine(*)\Utilization Percentage` — per-process/per-engine utilization, aggregated by adapter LUID and engine type; overall GPU usage is the busiest engine;
- `\GPU Adapter Memory(*)\Dedicated Usage`, `Shared Usage`, `Total Committed` — dedicated and shared memory usage.

The collector queries these counters directly with `Get-Counter` (falling back to the WMI formatted classes only if the counter query yields no samples), so generic GPU telemetry also works when WMI is unavailable and DXGI still succeeds.

For integrated GPUs (for example Intel UHD with a 128 MiB dedicated region), the main reported pool is dedicated + shared system memory and is labeled `GPU memory (dedicated + shared)` rather than VRAM; the card also shows dedicated and shared usage and their limits separately. `gpuMemoryUsage` thresholds apply to this reported pool on integrated GPUs; on discrete/NVIDIA cards they apply to dedicated VRAM. The generic path does **not** expose GPU temperature, fan, power draw, core/memory clocks, PCIe link or RX/TX throughput, memory-controller busy percentage, or per-process GPU process names. Those values are omitted or shown as unavailable rather than estimated. If only WMI video-controller inventory is available, cards are listed with telemetry marked unavailable.

The older Linux limitation still applies: without `nvidia-smi`, Linux AMD/Intel GPUs are not monitored.

## Windows data sources and limits

| Area | Windows source | Notes |
| --- | --- | --- |
| CPU usage, per-logical-core | Node `os.cpus()` deltas | Same per-core bar grid as Linux; 12 logical CPUs on the test machine |
| CPU inventory (model, sockets, cores, cache, max clock, architecture) | `Win32_Processor`; fallback: `CentralProcessor` registry + SMBIOS Type 4/7 | Shown in **Hardware inventory**; sockets, physical cores, threads, L2/L3 cache and max clock remain available without WMI |
| CPU frequency | Node `os.cpus()[].speed` average | Labeled as frequency; it is the OS-reported value |
| Load average, PSI, CPU temperature | Not available from standard Windows APIs | Kept `null`; load-average item is hidden in the compact bar and temperature chart is omitted when empty. ACPI thermal-zone readings are attempted best-effort through `MSAcpi_ThermalZoneTemperature` and appear if the firmware/driver exposes them |
| Physical memory, available/free/cache, commit | Node `os.totalmem()/freemem()` plus `\Memory\*` performance counters (WMI fallback: `Win32_PerfFormattedData_PerfOS_Memory`) | `available` is available physical memory; `free` is free/zero page list; `commit` is Committed Bytes / Commit Limit |
| GPU | DXGI + `GPUEngine`/`GPUAdapterMemory` counters, or `nvidia-smi -q` | See GPU section for the exact limits |
| Disks (model, size, firmware, bus, health, volumes) | `Get-PhysicalDisk`, `Win32_DiskDrive`, `Win32_DiskDriveToDiskPartition` / `Win32_LogicalDiskToPartition`, Node `statfsSync`; fallback: `disk\Enum`, `Partmgr\PartitionTableCache`, `MountedDevices` | Volume usage is recalculated from the live filesystem each tick. Without WMI, models, capacity, bus type and drive letters remain available; firmware/health/temperature/SMART are unavailable |
| Disk I/O | `\PhysicalDisk(*)\*` performance counters (WMI fallback: `Win32_PerfFormattedData_PerfDisk_PhysicalDisk`) | Read/write bytes and IOPS per second, read/write latency (weighted into average await), busy percentage, queue length |
| Disk temperature | `Get-StorageReliabilityCounter` | Best-effort and often unavailable (the test machine reports none); not `smartctl` on Windows |
| Network adapters | `Get-NetAdapter`, `Get-NetAdapterStatistics`, Node `os.networkInterfaces()`; fallback: .NET `NetworkInterface` + `Control\Network` registry | Cumulative byte/packet counters are differenced in Node to get rates. Without WMI, physical adapters, MAC, MTU, speed, state and live RX/TX rates still work; Wi-Fi Direct/Bluetooth virtual adapters are filtered. Default monitoring shows connected physical adapters; the inventory lists physical adapters and summarizes hidden virtual ones |
| Computer, motherboard, BIOS, memory modules | `Win32_*`; fallback: `HARDWARE\DESCRIPTION\System\BIOS` registry and raw SMBIOS Type 1/2/3/17 data | Displays board manufacturer/model/version, BIOS version/date and each populated DIMM's capacity, type, speed and part number. Serial numbers are included where firmware provides them |
| Voltage/fan/cooling sensors, battery, PCIe full-bus throughput, SSD endurance sensors | No generic inbox WMI source | Not shown; the plugin does not install third-party drivers or agents |

The PowerShell helper keeps a single child process alive and emits NDJSON (`inventory` then periodic `sample` records) on stdout. Startup can take several seconds while `Add-Type` compiles the DXGI helper; later samples are fast (about one second on the test machine with a 2 s requested interval). The process is stopped when the plugin unloads. No files are written by the helper.

Troubleshooting on Windows:

```powershell
powershell.exe -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File .\lib\windows-collector.ps1 -Once
```

That prints one inventory record and one sample record. If your organization blocks PowerShell or C# compilation, the snapshot reports the error; `windowsPowerShellCommand` can point to another Windows PowerShell 5.1-compatible executable. The generic GPU fallback needs `Add-Type`; nvidia-smi and the rest of the monitor still work without DXGI. If `Get-CimInstance` reports invalid class / invalid namespace, the collector automatically switches to `lib/windows-fallback.ps1` (registry, .NET, `Get-Counter`) and parses the raw SMBIOS blob in `lib/smbios.js`. Only Storage-WMI-only details (disk firmware, health, temperature, SMART counters) are then omitted.

## HDD temperature via smartctl (Linux)

NVMe/SSD temperature is usually available via `hwmon` without privileges. HDDs require `smartctl` from `smartmontools` and permission to access the disks. Without permission the disk card shows a `permission` error for temperature; all other metrics keep working.

1. Install `smartmontools` if it is not installed yet.
2. Allow the user running DSH to run `smartctl` without a password, for example in `/etc/sudoers.d/dsh-smartctl`:

```sudoers
<dsh-user> ALL=(root) NOPASSWD: /usr/sbin/smartctl
```

3. Set the options in the profile's `cordis.patch.yml`:

```yaml
- id: host-monitor
  name: dsh-host-monitor
  config:
    diskTemperature: smartctl
    smartctlViaSudo: true
    smartctlCommand: /usr/sbin/smartctl
```

4. Reload the DSH profile or restart DSH.

The plugin never writes to disks and never changes disk settings; `smartctl` is called read-only (`-n standby -j -A`).

## API

Both routes require DSH Web authentication, like the rest of the Web UI:

- `GET /host-monitor/api/snapshot` — current snapshot. On Windows it includes `platform: "win32"`, `hardware` (full inventory), `memory.commit`, generic GPU card objects and `gpu.source` values.
- `GET /host-monitor/api/history?seconds=600` — history for the requested window.

## Development and tests

No build step and no npm dependencies. The plugin entry points are plain files:

- `index.js` — Host collector and snapshot builder for Linux and the Windows integration facade;
- `client.js` — browser UI loaded by the DSH module loader;
- `lib/windows.js` — Windows process manager, Node sampling, normalization and generic GPU mapping;
- `lib/windows-collector.ps1` — read-only Windows PowerShell telemetry helper (CIM/WMI, DXGI, performance counters, net adapter cmdlets);
- `lib/windows-fallback.ps1` — WMI-free fallback (registry, SMBIOS forwarding, .NET network/volume APIs, `Get-Counter`);
- `lib/smbios.js` — RawSMBIOSData parser used to restore CPU topology/cache, board/BIOS/chassis and populated memory modules when WMI is broken;
- `cordis.patch.yml` and `package.json` — bundle manifest;
- `test/` — Node built-in test runner suites (not shipped in the npm package).

Run tests on any platform:

```bash
node --test
# or, when pnpm is available
pnpm test
```

On Windows, the live tests start the real PowerShell helper and `HostMonitor` (they are skipped on other platforms). They take about 15 seconds in total on the development machine.

```bash
node --test test/windows-live.test.js
```

The tests cover Windows identifier/label parsing, DXGI LUID selection, GPU aggregation, disk I/O latency weighting, network/mount selection, inventory normalization, SMBIOS parsing/enrichment, WMI-free fallback normalization, compact-bar GPU VRAM ratio rendering, a synthetic Windows snapshot, NVIDIA merging, a synthetic Linux snapshot regression, client syntax and ZH/RU/EN dictionary parity.

## License

MIT + NO CLAUDE License (MITNC-1.0) — see [LICENSE](LICENSE) for the complete terms, including the Excluded Party definition and reservation of rights. Modifications Copyright (c) 2026 suishixingkong. The upstream project Copyright (c) 2026 rusrisotto and its MIT permission notice are preserved in [NOTICE](NOTICE); the upstream MIT-licensed portions remain under MIT. MITNC-1.0 is a source-available license with a NO CLAUDE exclusion and is not OSI-approved open source.

---

<a id="русская-версия"></a>

# Русская версия

Мониторинг хоста для веб-интерфейса DeepSeek Harness: CPU, память, GPU, диски, сеть и аппаратная конфигурация. Эта версия сохраняет исходную реализацию для Linux и добавляет нативный Windows-бэкенд только для чтения, а также панель аппаратной конфигурации.

Основано на [`rusrisotto/dsh-host-monitor`](https://github.com/rusrisotto/dsh-host-monitor) (исходный проект под MIT, © 2026 rusrisotto; уведомление сохранено в [NOTICE](NOTICE)). Эта изменённая версия распространяется под **MITNC-1.0 (MIT + NO CLAUDE)** — см. [LICENSE](LICENSE). Установка с исходного GitHub-адреса по-прежнему даёт Linux-версию; для Windows установите эту локальную папку.

## Что отображается

- **Страница «Мониторинг хоста»** в левом меню и **компактная строка** внизу окна:
  - сводные карточки CPU / RAM / GPU / диски / сеть и графики истории в памяти (по умолчанию 2 с, 300 точек);
  - статусы и причины: пороги, отсутствующие датчики и ошибки; при неполных данных раздел сохраняет вычисленный статус и помечается «часть данных недоступна»;
  - процессор: общая и поядерная загрузка, частота; в Linux также load average, температура и разбивка user/system/iowait/steal/idle; в Windows подробности процессора — в аппаратной конфигурации;
  - память: использовано, доступно, свободно, кэш; в Linux — swap и скорость подкачки; в Windows — фиксация памяти (ОЗУ + файл подкачки), standby-кэш и свободный список страниц;
  - GPU: NVIDIA через `nvidia-smi` в обеих ОС. В Windows дополнительно GPU Intel/AMD/других производителей через DXGI и счётчики производительности: загрузка, выделенная и общая видеопамять, общий пул для встроенной графики, кодеки VideoDecode/VideoEncode. При работающем `nvidia-smi` карты NVIDIA берутся из него, а остальные адаптеры добавляются без дублей. При нескольких GPU каждая карточка по умолчанию свёрнута до ключевых показателей (загрузка, память GPU и температура при наличии), а кнопка «Показать всё» раскрывает полные данные; единственный GPU всегда показан полностью;
  - диски: модель, тип, объём, здоровье, тома, заполнение, чтение/запись, IOPS, задержка, активность; в Windows также шина и прошивка;
  - сеть: интерфейсы, адреса, скорость, MTU, MAC, RX/TX, ошибки и дропы. В Windows по умолчанию показываются подключённые физические адаптеры; виртуальные можно включить через `includeVirtualInterfaces: true` или явный список `interfaces`;
  - **аппаратная конфигурация (Windows)**: производитель/модель/корпус/ОС, подробности CPU, материнская плата и BIOS, модули памяти (слот, объём, тип, номинальная и фактическая частота, форм-фактор, партномер), физические и виртуальные видеоадаптеры, физические диски и сетевые адаптеры; виртуальные сетевые адаптеры и дисплейные драйверы показываются отдельной сводкой. При повреждённом хранилище WMI/CIM сбор автоматически переключается на реестр, SMBIOS, .NET и счётчики производительности;
  - графики температуры и PCIe GPU скрываются, если платформа не предоставляет эти показатели.
- **Языки**: китайский (简体中文), русский и английский (следуют языку веб-интерфейса). Метаданные менеджера плагинов доступны на китайском, английском и русском в `locale/`.
- **Только чтение**: Linux читает `/proc`, `/sys`, при необходимости вызывает `nvidia-smi`/`smartctl`; Windows запускает встроенный помощник `lib/windows-collector.ps1` (CIM/WMI, DXGI, счётчики производительности) и при наличии `nvidia-smi.exe`. Ничего не записывается на диск и не отправляется по сети.
- **Без зависимостей npm и без сборки**.

## Требования и установка

- DSH с веб-интерфейсом. Проверено на DSH `0.3.0-rc.3`, Windows 11 и Node 24.
- **Windows 10/11**: встроенный Windows PowerShell 5.1 (`%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe`), командлеты CIM/WMI (`Get-CimInstance`, `Get-PhysicalDisk`, `Get-NetAdapter`, `Get-NetAdapterStatistics`, `Get-StorageReliabilityCounter`), счётчики `Get-Counter` и компилятор C# .NET Framework для `Add-Type` (нужен только для DXGI). Обычно права администратора не требуются. Если WMI сообщает «недопустимый класс/пространство имён», сбор автоматически переходит на `lib/windows-fallback.ps1` и разбор SMBIOS в `lib/smbios.js`; отсутствуют только данные дисков, доступные лишь через Storage WMI (прошивка, здоровье, температура, SMART). Для подробной телеметрии NVIDIA желателен драйвер с `nvidia-smi.exe`.
- **Linux**: `/proc`, `/sys`; опционально `smartmontools` и драйвер NVIDIA с `nvidia-smi`.
- Установка: **Плагины** → **Добавить плагин** → локальная папка этого репозитория (`dsh-host-monitor`, где лежит `package.json`). Внешние npm-пакеты не нужны. После изменения файлов перезагрузите профиль DSH или перезапустите DSH.

## Конфигурация

По умолчанию:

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

Ключи: `intervalMs` (500–60000), `historyPoints` (10–3600), `inventoryIntervalMs` (5000–3600000, обновление аппаратной конфигурации Windows), `diskTemperature` (`auto`/`hwmon`/`smartctl`/`off`; в Windows `auto` читает необязательный датчик Storage reliability, `off` отключает), `smartctl*` (только Linux), `compactBar`, `gpuEnabled`, `gpuCommand` (по умолчанию `nvidia-smi`), `gpuIntervalMs` (1000–60000), `windowsPowerShellCommand` (необязательный явный путь к Windows PowerShell), `includeVirtualInterfaces`, `mounts` (пути Linux `/home` или Windows `C:\`, `D:\data`), `interfaces`, `thresholds`.

Встроенные пороги: `cpuUsage [80,92]`, `memoryUsage [80,90]`, `swapUsage [80,95]`, `commitUsage [80,95]`, `cpuTemp [80,90]`, `gpuUsage [85,95]`, `gpuMemoryUsage [85,95]`, `gpuTemp [80,90]`, `diskUsage [80,90]`, `diskTemp [55,70]`, `diskAwaitMs [50,200]`, `diskUtil [85,97]`, `netUtil [80,95]`.

## Ограничения Windows

| Область | Источник | Примечание |
| --- | --- | --- |
| CPU и ядра | Node `os.cpus()` | Загрузка по логическим процессорам |
| Модель, сокеты, ядра, кэш, макс. частота | `Win32_Processor`; резерв: реестр `CentralProcessor` + SMBIOS Type 4/7 | Показано в аппаратной конфигурации |
| Частота | среднее `os.cpus()[].speed` | Значение, которое сообщает ОС |
| Load average, PSI, температура CPU | Стандартные API Windows обычно не предоставляют | Остаётся пустым; load скрыт в компактном индикаторе, пустой график температуры скрыт. Температура ACPI запрашивается по возможности через `MSAcpi_ThermalZoneTemperature` |
| Память и фиксация | Node `os.totalmem()/freemem()`, счётчики `\Memory\*` (резерв: `Win32_PerfFormattedData_PerfOS_Memory`) | Available, free/zero list, cache, Committed Bytes / Commit Limit; swap in/out недоступны |
| GPU | DXGI + `GPUEngine`/`GPUAdapterMemory` либо `nvidia-smi -q` | Обобщённый путь не даёт температуру, вентилятор, питание, частоты, PCIe, занятость шины памяти и имена процессов GPU — эти поля не выдумываются |
| Диски | `Get-PhysicalDisk`, `Win32_DiskDrive`, связи разделов, Node `statfsSync`; резерв: `disk\Enum`, `Partmgr\PartitionTableCache`, `MountedDevices` | Заполнение томов пересчитывается каждый тик; без WMI доступны модель, объём, шина и буквы дисков, но не прошивка/здоровье/температура |
| Ввод-вывод дисков | счётчики `\PhysicalDisk(*)\*` (резерв: `Win32_PerfFormattedData_PerfDisk_PhysicalDisk`) | Байты/с, IOPS, задержка чтения/записи (взвешенная), активность, очередь |
| Температура дисков | `Get-StorageReliabilityCounter` | Необязательно; часто недоступна (на тестовой машине отсутствует). `smartctl` в Windows не используется |
| Сеть | `Get-NetAdapter`, `Get-NetAdapterStatistics`, Node `os.networkInterfaces()`; резерв: .NET `NetworkInterface` + реестр `Control\Network` | Скорость считается по разнице счётчиков; без WMI также доступны физические адаптеры, MAC, MTU и скорость; Wi-Fi Direct/Bluetooth отфильтровываются |
| Компьютер, плата, BIOS, модули памяти | `Win32_*`; резерв: реестр `HARDWARE\DESCRIPTION\System\BIOS` и SMBIOS Type 1/2/3/17 | Серийные номера показываются, если прошивка их сообщает |

Помощник PowerShell работает одним дочерним процессом и выдаёт NDJSON (`inventory`, затем `sample`). Первый запуск может занять несколько секунд из-за компиляции DXGI-помощника через `Add-Type`; последующие выборки быстрые. При выгрузке плагина процесс завершается. Проверка вручную:

```powershell
powershell.exe -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File .\lib\windows-collector.ps1 -Once
```

## API, разработка и лицензия

Если нижний слот `shell.bottom` уже занят другим плагином (например, `experimental-inspector`), плагин не перекрывает его: компактный индикатор CPU / RAM / GPU VRAM появляется рядом с настройками в нижней части левой панели и открывает страницу мониторинга по нажатию. Если слот свободен, нижняя строка также показывает долю занятой видеопамяти.

- `GET /host-monitor/api/snapshot` — текущий снимок (в Windows содержит `platform: "win32"`, `hardware`, `memory.commit`, `gpu.source` и др.).
- `GET /host-monitor/api/history?seconds=600` — история за окно.
- Исходники: `index.js` (Host), `client.js` (UI), `lib/windows.js`, `lib/windows-collector.ps1`, `cordis.patch.yml`.
- Тесты: `node --test` или `pnpm test`; на Windows живые тесты запускают настоящий PowerShell-помощник и `HostMonitor` (около 13 с). На других ОС живые тесты пропускаются.
- Лицензия MIT + NO CLAUDE (MITNC-1.0) — полный текст см. в [LICENSE](LICENSE), включая определение Excluded Party и оговорку о правах. Изменения © 2026 suishixingkong. Исходный проект © 2026 rusrisotto и его уведомление MIT сохранены в [NOTICE](NOTICE); исходные части остаются под MIT. MITNC-1.0 — source-available лицензия с исключением NO CLAUDE, не одобренная OSI как open source.
