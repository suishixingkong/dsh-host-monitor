window.__ModuleLoader__.load({
  id: 'dsh-host-monitor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const SNAPSHOT_URL = '/host-monitor/api/snapshot'
    const HISTORY_URL = '/host-monitor/api/history'

    const DICT = {
      ru: {
        'menu.title': 'DSH-host monitor',
        'panel.title': 'Мониторинг хоста',
        'page.title': 'Мониторинг хоста',
        loading: 'Загрузка показателей…',
        loadingShort: 'Загрузка…',
        'error.title': 'Не удалось получить данные',
        'error.auth': 'Сессия истекла. Обновите страницу и войдите снова.',
        'error.timeout': 'Превышено время ожидания ответа.',
        'error.network': 'Нет связи с сервером мониторинга.',
        'error.stale': 'Показаны последние полученные данные.',
        retry: 'Повторить',
        pause: 'Пауза',
        resume: 'Продолжить',
        refresh: 'Обновить',
        paused: 'Пауза',
        updated: 'Обновлено',
        every: 'каждые {s} с',
        historyFor: 'История за {m} мин',
        readonlyNote: 'Только чтение: данные собираются из /proc, /sys и smartctl и не сохраняются на диск.',
        'status.ok': 'Норма',
        'status.warn': 'Внимание',
        'status.crit': 'Критично',
        'status.unknown': 'Нет данных',
        overall: 'Состояние',
        'status.partial': 'часть данных недоступна',
        'status.okHint': 'Все известные показатели в пределах порогов.',
        'reasons.title': 'Подробности состояния',
        'reasons.open': 'Показать причины',
        'reasons.more': 'ещё {n}',
        'reasons.noRates': 'нет интервала для расчёта',
        'reason.threshold.warn': '{metric} — {value}, выше порога {limit}',
        'reason.threshold.crit': '{metric} — {value}, выше критического порога {limit}',
        'reason.noData': '{metric} — нет данных',
        'reason.noDataDetail': '{metric} — нет данных: {detail}',
        'reason.metric.cpu.usage': 'Загрузка CPU',
        'reason.metric.cpu.temp': 'Температура CPU',
        'reason.metric.mem.usage': 'Использование памяти',
        'reason.metric.mem.swap': 'Использование swap',
        'reason.metric.disk.usage': 'Заполнение',
        'reason.metric.disk.temp': 'Температура',
        'reason.metric.disk.await': 'Задержка ввода-вывода',
        'reason.metric.disk.util': 'Активность диска',
        'reason.metric.net.util': 'Загрузка канала',
        'reason.metric.gpu.usage': 'Загрузка',
        'reason.metric.gpu.memory': 'Видеопамять',
        'reason.metric.gpu.memoryPool': 'Память GPU (выделенная + общая)',
        'reason.metric.gpu.temp': 'Температура',
        'reason.disk.health': 'Диск {target} — сбой состояния',
        'reason.disk.io': 'Ввод-вывод {target} — нет данных',
        'reason.disk.data': 'Диск {target} — нет данных',
        'reason.net.down': 'Интерфейс {target} не активен',
        'reason.net.state': 'Состояние интерфейса {target} неизвестно',
        'reason.net.empty': 'Сетевые интерфейсы не найдены',
        'reason.net.errors': 'Ошибки/дропы {target} — {value}',
        'reason.gpu.pending': 'Проверка GPU…',
        'reason.gpu.recovery': '{target}: рекомендуется восстановление — {detail}',
        'reason.gpu.data': 'Данные GPU недоступны',
        'cpu.title': 'Процессор',
        'cpu.usage': 'Загрузка',
        'cpu.temp': 'Температура',
        'cpu.load': 'Load average',
        'cpu.loadHint': '1 / 5 / 15 мин',
        'cpu.freq': 'Частота',
        'cpu.cores': 'Ядра',
        'cpu.breakdown': 'Распределение',
        'cpu.user': 'user',
        'cpu.system': 'system',
        'cpu.iowait': 'iowait',
        'cpu.steal': 'steal',
        'cpu.idle': 'idle',
        'cpu.perCore': 'По ядрам',
        'cpu.physicalCores': 'Физические ядра',
        'cpu.logicalHint': '{n} логических процессоров',
        'mem.title': 'Память',
        'mem.used': 'Использовано',
        'mem.avail': 'Доступно',
        'mem.cache': 'Кэш',
        'mem.free': 'Свободно',
        'mem.of': 'из {v}',
        'mem.swap': 'Swap',
        'mem.swapNone': 'Swap не настроен',
        'mem.swapIn': 'Подкачка в',
        'mem.swapOut': 'Подкачка из',
        'disks.title': 'Диски',
        'disks.count': 'Накопителей: {n}',
        'net.count': 'Интерфейсов: {n}',
        'disks.empty': 'Накопители не найдены',
        'disks.type.nvme': 'NVMe',
        'disks.type.hdd': 'HDD',
        'disks.type.ssd': 'SSD',
        'disks.type.disk': 'Диск',
        'disks.temp': 'Температура',
        'disks.mounts': 'Тома',
        'disks.noMounts': 'Нет смонтированных томов',
        'disks.read': 'Чтение',
        'disks.write': 'Запись',
        'disks.iops': 'IOPS',
        'disks.iopsHint': 'чтение / запись',
        'disks.await': 'Задержка',
        'disks.util': 'Активность',
        'disks.health.passed': 'Исправен',
        'disks.health.warning': 'Предупреждение',
        'disks.health.failed': 'Сбой состояния',
        'disks.temp.checking': 'проверка…',
        'disks.temp.error.disabled': 'отключено',
        'disks.temp.error.unavailable': 'датчик недоступен',
        'disks.temp.error.permission': 'нужны права (sudo)',
        'disks.temp.error.standby': 'диск в standby',
        'disks.temp.error.timeout': 'таймаут smartctl',
        'disks.temp.error.failed': 'ошибка smartctl',
        'disks.temp.error.no-temperature': 'нет датчика',
        'disks.temp.error.no-data': 'нет данных',
        'disks.source.hwmon': 'hwmon',
        'disks.source.smartctl': 'smartctl',
        'disks.source.windows-storage': 'Windows Storage',
        'net.title': 'Сеть',
        'net.empty': 'Сетевые интерфейсы не найдены',
        'net.state.up': 'активен',
        'net.state.down': 'неактивен',
        'net.state.unknown': 'состояние неизвестно',
        'net.speed': 'Скорость',
        'net.mtu': 'MTU',
        'net.rx': 'Приём',
        'net.tx': 'Передача',
        'net.total': 'всего',
        'net.util': 'Загрузка канала',
        'net.errors': 'Ошибки / дропы',
        'net.noSpeed': 'скорость неизвестна',
        'net.noAddress': 'нет адреса',
        'gpu.title': 'GPU',
        'gpu.count': 'GPU: {n}',
        'gpu.indexZeroHint': 'Значения через /: от GPU 0.',
        'gpu.indexedMetric': 'GPU {index}: {detail}',
        'gpu.usage': 'Загрузка',
        'gpu.memory': 'Видеопамять',
        'gpu.memoryPool': 'Память GPU (выделенная + общая)',
        'gpu.memoryUsed': 'Использовано',
        'gpu.memoryFree': 'Свободно',
        'gpu.io': 'Ввод-вывод',
        'gpu.pcie': 'PCIe',
        'gpu.pcieRx': 'PCIe RX',
        'gpu.pcieTx': 'PCIe TX',
        'gpu.memUtil': 'Шина памяти',
        'gpu.load': 'Нагрузка',
        'gpu.processes': 'Процессы: {n}',
        'gpu.noProcesses': 'Нет активных процессов',
        'gpu.procMem': 'Память процесса',
        'gpu.temp': 'Температура',
        'gpu.memTemp': 'Температура памяти',
        'gpu.power': 'Питание',
        'gpu.fan': 'Вентилятор',
        'gpu.pstate': 'P-state',
        'gpu.clock': 'Частота',
        'gpu.encoder': 'Кодер',
        'gpu.decoder': 'Декодер',
        'gpu.driver': 'Драйвер',
        'gpu.pciBus': 'Шина',
        'gpu.process': 'Процесс',
        'gpu.checking': 'Проверка GPU…',
        'gpu.expandAll': 'Показать всё',
        'gpu.collapse': 'Свернуть',
        'gpu.disabled': 'Сбор данных о GPU отключён',
        'gpu.notFound': 'Поддерживаемые GPU не обнаружены',
        'gpu.error.unavailable': 'Нет источника телеметрии GPU',
        'gpu.error.no-gpu': 'GPU не обнаружены',
        'gpu.error.driver': 'Драйвер GPU недоступен',
        'gpu.error.permission': 'Нужен доступ к телеметрии GPU',
        'gpu.error.timeout': 'Источник телеметрии GPU не ответил вовремя',
        'gpu.error.failed': 'Ошибка телеметрии GPU',
        'gpu.integrated': 'Встроенная',
        'gpu.memorySharedHint': 'Выделенная и общая память GPU',
        'gpu.dedicatedUsed': 'Выделенная',
        'gpu.sharedUsed': 'Общая',
        'gpu.source.nvidia-smi': 'nvidia-smi',
        'gpu.source.windows-perf': 'Счётчики GPU Windows',
        'gpu.source.windows-video-controller': 'Видеоадаптер Windows',
        'hist.title': 'Динамика',
        'hist.cpuMem': 'CPU и память',
        'hist.gpu': 'GPU: загрузка и видеопамять',
        'hist.gpuPool': 'GPU: загрузка и пул памяти',
        'hist.gpuIo': 'GPU: PCIe',
        'hist.temp': 'Температура',
        'hist.net': 'Сеть',
        'hist.disk': 'Диски',
        'chart.cpu': 'CPU',
        'chart.mem': 'Память',
        'chart.cpuTemp': 'CPU',
        'chart.diskTemp': 'Диски',
        'chart.gpu': 'GPU',
        'chart.gpuMem': 'Видеопамять',
        'chart.gpuTemp': 'GPU',
        'chart.gpuRx': 'RX',
        'chart.gpuTx': 'TX',
        'chart.rx': 'RX',
        'chart.tx': 'TX',
        'chart.read': 'Чтение',
        'chart.write': 'Запись',
        'chart.unitTemp': '°C',
        'chart.unitRate': 'МиБ/с',
        noData: 'Нет данных',
        'bar.open': 'Открыть мониторинг хоста',
        'bar.noData': 'нет данных',
        'bar.cpu': 'CPU',
        'bar.ram': 'RAM',
        'bar.gpu': 'GPU',
        'bar.vram': 'VRAM',
        'bar.temp': 'Темп',
        'bar.load': 'Load',
        'bar.net': 'Сеть',
        'bar.io': 'Диск',
        'bar.paused': 'пауза',
        'bar.stale': 'устарело',
        'host.cores': 'Ядра: {n}',
        'host.coresDetailed': 'Ядра: {p} физических / {l} логических',
        'host.uptime': 'Аптайм: {v}',
        'unit.mhz': 'МГц',
        'unit.ghz': 'ГГц',
        'unit.ms': 'мс',
        'unit.mbps': 'Мбит/с',
        'unit.gbps': 'Гбит/с',
        'unit.perSec': '/с',
        'unit.day': 'д',
        'unit.hour': 'ч',
        'unit.min': 'мин',
        'unit.c': '°C',
        'unit.w': 'Вт',
        'mem.commit': 'Фиксация памяти',
        'mem.commitHint': 'Зафиксированная виртуальная память / лимит фиксации (ОЗУ + файл подкачки)',
        'mem.commitUnavailable': 'Данные о фиксации памяти недоступны',
        'reason.metric.mem.commit': 'Фиксация памяти',
        'cpu.loadUnavailable': 'недоступно на этой платформе',
        readonlyNoteWindows:
          'Только чтение: данные собираются через Windows PowerShell (CIM/WMI, DXGI и счётчики производительности), nvidia-smi при наличии; ничего не записывается на диск и не отправляется по сети.',
        'hardware.title': 'Аппаратная конфигурация',
        'hardware.meta': 'Собрано {time} · обновление каждые {s} с',
        'hardware.system': 'Компьютер',
        'hardware.processor': 'Процессор (подробно)',
        'hardware.board': 'Материнская плата и BIOS',
        'hardware.motherboard': 'Материнская плата',
        'hardware.bios': 'BIOS',
        'hardware.memoryModules': 'Модули памяти',
        'hardware.graphics': 'Графические адаптеры',
        'hardware.storage': 'Физические диски',
        'hardware.network': 'Сетевые адаптеры',
        'hw.manufacturer': 'Производитель',
        'hw.model': 'Модель',
        'hw.family': 'Семейство',
        'hw.chassis': 'Корпус',
        'hw.os': 'Операционная система',
        'hw.architecture': 'Архитектура',
        'hw.serial': 'Серийный номер',
        'hw.boardSerial': 'Серийный номер платы',
        'hw.biosDate': 'Дата BIOS',
        'hw.sockets': 'Сокетов',
        'hw.physicalCores': 'Физические ядра',
        'hw.logicalProcessors': 'Логические процессоры',
        'hw.maxClock': 'Макс. частота',
        'hw.cache': 'Кэш',
        'hw.virtualization': 'Аппаратная виртуализация',
        'hw.enabled': 'Включена',
        'hw.disabled': 'Отключена',
        'hw.ratedSpeed': 'номинал {v}',
        'hw.memoryTotal': 'Всего {v}',
        'hw.dedicatedMemory': 'Выделено {v}',
        'hw.sharedMemory': 'Общий лимит {v}',
        'hw.integrated': 'Встроенная',
        'hw.virtualDisplays': 'Виртуальные дисплейные драйверы: {list}',
        'hw.virtualAdapters': 'Скрыто виртуальных сетевых адаптеров: {n}',
        'hw.bus': 'Шина',
        'hw.firmware': 'Прошивка',
        'hw.health': 'Состояние',
        'hw.volumes': 'Тома',
        'hw.mac': 'MAC',
        'hw.mtu': 'MTU',
        'hw.linkSpeed': 'Канал',
        'hw.driver': 'Драйвер',
        'hw.driverDate': 'Дата драйвера',
      },
      zh: {
        'menu.title': '主机监控',
        'panel.title': '主机监控',
        'page.title': '主机监控',
        loading: '正在加载监控指标…',
        loadingShort: '加载中…',
        'error.title': '无法加载数据',
        'error.auth': '会话已过期，请刷新页面并重新登录。',
        'error.timeout': '请求超时。',
        'error.network': '无法连接到监控服务。',
        'error.stale': '正在显示上次收到的数据。',
        retry: '重试',
        pause: '暂停',
        resume: '继续',
        refresh: '刷新',
        paused: '已暂停',
        updated: '更新于',
        every: '每 {s} 秒',
        historyFor: '最近 {m} 分钟历史',
        readonlyNote: '只读：指标采集自 /proc、/sys 与 smartctl，不会写入磁盘。',
        'status.ok': '正常',
        'status.warn': '警告',
        'status.crit': '严重',
        'status.unknown': '无数据',
        overall: '状态',
        'status.partial': '部分数据不可用',
        'status.okHint': '所有已知指标均在阈值内。',
        'reasons.title': '状态详情',
        'reasons.open': '查看原因',
        'reasons.more': '另有 {n} 项',
        'reasons.noRates': '缺少可计算的时间间隔',
        'reason.threshold.warn': '{metric}：{value}，超过警告阈值 {limit}',
        'reason.threshold.crit': '{metric}：{value}，超过严重阈值 {limit}',
        'reason.noData': '{metric}：无数据',
        'reason.noDataDetail': '{metric}：无数据（{detail}）',
        'reason.metric.cpu.usage': 'CPU 使用率',
        'reason.metric.cpu.temp': 'CPU 温度',
        'reason.metric.mem.usage': '内存使用率',
        'reason.metric.mem.swap': 'Swap 使用率',
        'reason.metric.mem.commit': '提交内存',
        'reason.metric.disk.usage': '磁盘占用',
        'reason.metric.disk.temp': '磁盘温度',
        'reason.metric.disk.await': 'I/O 延迟',
        'reason.metric.disk.util': '磁盘活动',
        'reason.metric.net.util': '链路使用率',
        'reason.metric.gpu.usage': 'GPU 使用率',
        'reason.metric.gpu.memory': '显存',
        'reason.metric.gpu.memoryPool': 'GPU 内存（专用 + 共享）',
        'reason.metric.gpu.temp': 'GPU 温度',
        'reason.disk.health': '磁盘 {target}：健康状态异常',
        'reason.disk.io': '磁盘 {target} I/O：无数据',
        'reason.disk.data': '磁盘 {target}：无数据',
        'reason.net.down': '网卡 {target} 已断开',
        'reason.net.state': '网卡 {target} 状态未知',
        'reason.net.empty': '未找到网络接口',
        'reason.net.errors': '网卡 {target} 错误/丢包：{value}',
        'reason.gpu.pending': '正在检测 GPU…',
        'reason.gpu.recovery': '{target}：建议恢复操作 — {detail}',
        'reason.gpu.data': 'GPU 数据不可用',
        'cpu.title': '处理器',
        'cpu.usage': '使用率',
        'cpu.temp': '温度',
        'cpu.load': '平均负载',
        'cpu.loadHint': '1 / 5 / 15 分钟',
        'cpu.freq': '频率',
        'cpu.cores': '核心数',
        'cpu.breakdown': '使用分布',
        'cpu.user': '用户',
        'cpu.system': '系统',
        'cpu.iowait': 'I/O 等待',
        'cpu.steal': '虚拟化占用',
        'cpu.idle': '空闲',
        'cpu.perCore': '各逻辑核心',
        'cpu.physicalCores': '物理核心',
        'cpu.logicalHint': '{n} 个逻辑处理器',
        'mem.title': '内存',
        'mem.used': '已用',
        'mem.avail': '可用',
        'mem.cache': '缓存',
        'mem.free': '空闲',
        'mem.of': '共 {v}',
        'mem.swap': 'Swap',
        'mem.swapNone': '未配置 Swap',
        'mem.swapIn': '换入',
        'mem.swapOut': '换出',
        'disks.title': '磁盘',
        'disks.count': '磁盘：{n}',
        'net.count': '接口：{n}',
        'disks.empty': '未找到磁盘',
        'disks.type.nvme': 'NVMe',
        'disks.type.hdd': 'HDD',
        'disks.type.ssd': 'SSD',
        'disks.type.disk': '磁盘',
        'disks.temp': '温度',
        'disks.mounts': '挂载点',
        'disks.noMounts': '没有已挂载的卷',
        'disks.read': '读取',
        'disks.write': '写入',
        'disks.iops': 'IOPS',
        'disks.iopsHint': '读 / 写',
        'disks.await': '延迟',
        'disks.util': '繁忙度',
        'disks.health.passed': '健康',
        'disks.health.warning': '健康警告',
        'disks.health.failed': '健康状态异常',
        'disks.temp.checking': '检测中…',
        'disks.temp.error.disabled': '已关闭',
        'disks.temp.error.unavailable': '传感器不可用',
        'disks.temp.error.permission': '需要权限（sudo）',
        'disks.temp.error.standby': '磁盘处于待机状态',
        'disks.temp.error.timeout': 'smartctl 超时',
        'disks.temp.error.failed': 'smartctl 执行失败',
        'disks.temp.error.no-temperature': '无温度传感器',
        'disks.temp.error.no-data': '无数据',
        'disks.source.hwmon': 'hwmon',
        'disks.source.smartctl': 'smartctl',
        'disks.source.windows-storage': 'Windows Storage',
        'net.title': '网络',
        'net.empty': '未找到网络接口',
        'net.state.up': '已连接',
        'net.state.down': '未连接',
        'net.state.unknown': '状态未知',
        'net.speed': '速率',
        'net.mtu': 'MTU',
        'net.rx': '接收',
        'net.tx': '发送',
        'net.total': '累计',
        'net.util': '链路使用率',
        'net.errors': '错误 / 丢包',
        'net.noSpeed': '速率未知',
        'net.noAddress': '无地址',
        'gpu.title': 'GPU',
        'gpu.count': 'GPU：{n}',
        'gpu.indexZeroHint': '斜杠分隔，从 GPU 0 起按卡片顺序。',
        'gpu.indexedMetric': 'GPU {index}：{detail}',
        'gpu.usage': '使用率',
        'gpu.memory': '显存',
        'gpu.memoryPool': 'GPU 内存（专用 + 共享）',
        'gpu.memoryUsed': '已用',
        'gpu.memoryFree': '空闲',
        'gpu.io': 'I/O',
        'gpu.pcie': 'PCIe',
        'gpu.pcieRx': 'PCIe 接收',
        'gpu.pcieTx': 'PCIe 发送',
        'gpu.memUtil': '显存总线',
        'gpu.load': '负载',
        'gpu.processes': '进程：{n}',
        'gpu.noProcesses': '无活动进程',
        'gpu.procMem': '进程显存',
        'gpu.temp': '温度',
        'gpu.memTemp': '显存温度',
        'gpu.power': '功耗',
        'gpu.fan': '风扇',
        'gpu.pstate': 'P-state',
        'gpu.clock': '频率',
        'gpu.encoder': '编码器',
        'gpu.decoder': '解码器',
        'gpu.driver': '驱动',
        'gpu.pciBus': '总线',
        'gpu.process': '进程',
        'gpu.checking': '正在检测 GPU…',
        'gpu.expandAll': '展开全部',
        'gpu.collapse': '收起',
        'gpu.disabled': 'GPU 监控已关闭',
        'gpu.notFound': '未找到受支持的 GPU',
        'gpu.error.unavailable': '没有可用的 GPU 遥测数据源',
        'gpu.error.no-gpu': '未检测到 GPU',
        'gpu.error.driver': 'GPU 驱动不可用',
        'gpu.error.permission': 'GPU 遥测需要权限',
        'gpu.error.timeout': 'GPU 遥测数据源超时',
        'gpu.error.failed': 'GPU 遥测失败',
        'gpu.integrated': '核显',
        'gpu.memorySharedHint': '专用 + 共享显存',
        'gpu.dedicatedUsed': '专用显存',
        'gpu.sharedUsed': '共享显存',
        'gpu.source.nvidia-smi': 'nvidia-smi',
        'gpu.source.windows-perf': 'Windows GPU 性能计数器',
        'gpu.source.windows-video-controller': 'Windows 显示适配器',
        'hist.title': '历史趋势',
        'hist.cpuMem': 'CPU 与内存',
        'hist.gpu': 'GPU：使用率与显存',
        'hist.gpuPool': 'GPU：使用率与内存池（专用 + 共享）',
        'hist.gpuIo': 'GPU：PCIe',
        'hist.temp': '温度',
        'hist.net': '网络',
        'hist.disk': '磁盘',
        'chart.cpu': 'CPU',
        'chart.mem': '内存',
        'chart.cpuTemp': 'CPU',
        'chart.diskTemp': '磁盘',
        'chart.gpu': 'GPU',
        'chart.gpuMem': '显存',
        'chart.gpuTemp': 'GPU',
        'chart.gpuRx': '接收',
        'chart.gpuTx': '发送',
        'chart.rx': '接收',
        'chart.tx': '发送',
        'chart.read': '读取',
        'chart.write': '写入',
        'chart.unitTemp': '°C',
        'chart.unitRate': 'MiB/s',
        noData: '无数据',
        'bar.open': '打开主机监控',
        'bar.noData': '无数据',
        'bar.cpu': 'CPU',
        'bar.ram': '内存',
        'bar.gpu': 'GPU',
        'bar.vram': '显存',
        'bar.temp': '温度',
        'bar.load': '负载',
        'bar.net': '网络',
        'bar.io': '磁盘',
        'bar.paused': '已暂停',
        'bar.stale': '已过期',
        'host.cores': '核心：{n}',
        'host.coresDetailed': '核心：{p} 物理 / {l} 逻辑',
        'host.uptime': '运行时间：{v}',
        'unit.mhz': 'MHz',
        'unit.ghz': 'GHz',
        'unit.ms': 'ms',
        'unit.mbps': 'Mbps',
        'unit.gbps': 'Gbps',
        'unit.perSec': '/s',
        'unit.day': '天',
        'unit.hour': '小时',
        'unit.min': '分钟',
        'unit.c': '°C',
        'unit.w': 'W',
        'mem.commit': '提交内存',
        'mem.commitHint': '已提交虚拟内存 / 提交上限（物理内存 + 页面文件）',
        'mem.commitUnavailable': '提交内存信息不可用',
        'cpu.loadUnavailable': '此平台不提供',
        readonlyNoteWindows:
          '只读：指标通过 Windows PowerShell（CIM/WMI、DXGI 和性能计数器）采集，可用时调用 nvidia-smi；不会写入磁盘或发送到网络。',
        'hardware.title': '硬件信息',
        'hardware.meta': '采集于 {time} · 每 {s} 秒刷新',
        'hardware.system': '整机',
        'hardware.processor': '处理器详情',
        'hardware.board': '主板与 BIOS',
        'hardware.motherboard': '主板',
        'hardware.bios': 'BIOS',
        'hardware.memoryModules': '内存条',
        'hardware.graphics': '显卡',
        'hardware.storage': '物理磁盘',
        'hardware.network': '网络适配器',
        'hw.manufacturer': '厂商',
        'hw.model': '型号',
        'hw.family': '系列',
        'hw.chassis': '机箱类型',
        'hw.os': '操作系统',
        'hw.architecture': '架构',
        'hw.serial': '序列号',
        'hw.boardSerial': '主板序列号',
        'hw.biosDate': 'BIOS 日期',
        'hw.sockets': '插槽数',
        'hw.physicalCores': '物理核心',
        'hw.logicalProcessors': '逻辑处理器',
        'hw.maxClock': '最大频率',
        'hw.cache': '缓存',
        'hw.virtualization': '虚拟化固件',
        'hw.enabled': '已启用',
        'hw.disabled': '未启用',
        'hw.ratedSpeed': '标称 {v}',
        'hw.memoryTotal': '总计 {v}',
        'hw.dedicatedMemory': '专用 {v}',
        'hw.sharedMemory': '共享上限 {v}',
        'hw.integrated': '核显',
        'hw.virtualDisplays': '虚拟显示驱动：{list}',
        'hw.virtualAdapters': '默认隐藏 {n} 个虚拟网络适配器',
        'hw.bus': '总线',
        'hw.firmware': '固件',
        'hw.health': '健康状态',
        'hw.volumes': '卷',
        'hw.mac': 'MAC',
        'hw.mtu': 'MTU',
        'hw.linkSpeed': '链路',
        'hw.driver': '驱动',
        'hw.driverDate': '驱动日期',
      },
      en: {
        'menu.title': 'DSH-host monitor',
        'panel.title': 'Host Monitor',
        'page.title': 'Host Monitor',
        loading: 'Loading metrics…',
        loadingShort: 'Loading…',
        'error.title': 'Could not load data',
        'error.auth': 'Session expired. Refresh the page and sign in again.',
        'error.timeout': 'The request timed out.',
        'error.network': 'Cannot reach the monitoring server.',
        'error.stale': 'Showing the last data received.',
        retry: 'Retry',
        pause: 'Pause',
        resume: 'Resume',
        refresh: 'Refresh',
        paused: 'Paused',
        updated: 'Updated',
        every: 'every {s} s',
        historyFor: 'History for {m} min',
        readonlyNote: 'Read-only: metrics are collected from /proc, /sys and smartctl and are not written to disk.',
        'status.ok': 'OK',
        'status.warn': 'Warning',
        'status.crit': 'Critical',
        'status.unknown': 'No data',
        overall: 'Status',
        'status.partial': 'some data unavailable',
        'status.okHint': 'All known metrics are within thresholds.',
        'reasons.title': 'Status details',
        'reasons.open': 'Show reasons',
        'reasons.more': '{n} more',
        'reasons.noRates': 'no interval to calculate',
        'reason.threshold.warn': '{metric}: {value}, above warning threshold {limit}',
        'reason.threshold.crit': '{metric}: {value}, above critical threshold {limit}',
        'reason.noData': '{metric}: no data',
        'reason.noDataDetail': '{metric}: no data ({detail})',
        'reason.metric.cpu.usage': 'CPU usage',
        'reason.metric.cpu.temp': 'CPU temperature',
        'reason.metric.mem.usage': 'Memory usage',
        'reason.metric.mem.swap': 'Swap usage',
        'reason.metric.disk.usage': 'Usage',
        'reason.metric.disk.temp': 'Temperature',
        'reason.metric.disk.await': 'I/O latency',
        'reason.metric.disk.util': 'Disk activity',
        'reason.metric.net.util': 'Link utilization',
        'reason.metric.gpu.usage': 'Usage',
        'reason.metric.gpu.memory': 'VRAM',
        'reason.metric.gpu.memoryPool': 'GPU memory (dedicated + shared)',
        'reason.metric.gpu.temp': 'Temperature',
        'reason.disk.health': 'Disk {target}: health failure',
        'reason.disk.io': 'I/O {target}: no data',
        'reason.disk.data': 'Disk {target}: no data',
        'reason.net.down': 'Interface {target} is down',
        'reason.net.state': 'Interface {target} state is unknown',
        'reason.net.empty': 'No network interfaces found',
        'reason.net.errors': 'Errors/drops {target}: {value}',
        'reason.gpu.pending': 'Checking GPU…',
        'reason.gpu.recovery': '{target}: recovery action recommended — {detail}',
        'reason.gpu.data': 'GPU data unavailable',
        'cpu.title': 'Processor',
        'cpu.usage': 'Usage',
        'cpu.temp': 'Temperature',
        'cpu.load': 'Load average',
        'cpu.loadHint': '1 / 5 / 15 min',
        'cpu.freq': 'Frequency',
        'cpu.cores': 'Cores',
        'cpu.breakdown': 'Breakdown',
        'cpu.user': 'user',
        'cpu.system': 'system',
        'cpu.iowait': 'iowait',
        'cpu.steal': 'steal',
        'cpu.idle': 'idle',
        'cpu.perCore': 'Per core',
        'cpu.physicalCores': 'Physical cores',
        'cpu.logicalHint': '{n} logical processors',
        'mem.title': 'Memory',
        'mem.used': 'Used',
        'mem.avail': 'Available',
        'mem.cache': 'Cache',
        'mem.free': 'Free',
        'mem.of': 'of {v}',
        'mem.swap': 'Swap',
        'mem.swapNone': 'Swap is not configured',
        'mem.swapIn': 'Swap in',
        'mem.swapOut': 'Swap out',
        'disks.title': 'Disks',
        'disks.count': 'Disks: {n}',
        'net.count': 'Interfaces: {n}',
        'disks.empty': 'No disks found',
        'disks.type.nvme': 'NVMe',
        'disks.type.hdd': 'HDD',
        'disks.type.ssd': 'SSD',
        'disks.type.disk': 'Disk',
        'disks.temp': 'Temperature',
        'disks.mounts': 'Mounts',
        'disks.noMounts': 'No mounted volumes',
        'disks.read': 'Read',
        'disks.write': 'Write',
        'disks.iops': 'IOPS',
        'disks.iopsHint': 'read / write',
        'disks.await': 'Latency',
        'disks.util': 'Busy',
        'disks.health.passed': 'Healthy',
        'disks.health.warning': 'Health warning',
        'disks.health.failed': 'Health failed',
        'disks.temp.checking': 'checking…',
        'disks.temp.error.disabled': 'disabled',
        'disks.temp.error.unavailable': 'sensor unavailable',
        'disks.temp.error.permission': 'permission required (sudo)',
        'disks.temp.error.standby': 'disk in standby',
        'disks.temp.error.timeout': 'smartctl timed out',
        'disks.temp.error.failed': 'smartctl failed',
        'disks.temp.error.no-temperature': 'no sensor',
        'disks.temp.error.no-data': 'no data',
        'disks.source.hwmon': 'hwmon',
        'disks.source.smartctl': 'smartctl',
        'disks.source.windows-storage': 'Windows Storage',
        'net.title': 'Network',
        'net.empty': 'No network interfaces found',
        'net.state.up': 'up',
        'net.state.down': 'down',
        'net.state.unknown': 'unknown state',
        'net.speed': 'Speed',
        'net.mtu': 'MTU',
        'net.rx': 'RX',
        'net.tx': 'TX',
        'net.total': 'total',
        'net.util': 'Link utilization',
        'net.errors': 'Errors / drops',
        'net.noSpeed': 'unknown speed',
        'net.noAddress': 'no address',
        'gpu.title': 'GPU',
        'gpu.count': 'GPUs: {n}',
        'gpu.indexZeroHint': 'Slash-separated values follow GPU 0 card order.',
        'gpu.indexedMetric': 'GPU {index}: {detail}',
        'gpu.usage': 'Usage',
        'gpu.memory': 'Video memory',
        'gpu.memoryPool': 'GPU memory (dedicated + shared)',
        'gpu.memoryUsed': 'Used',
        'gpu.memoryFree': 'Free',
        'gpu.io': 'I/O',
        'gpu.pcie': 'PCIe',
        'gpu.pcieRx': 'PCIe RX',
        'gpu.pcieTx': 'PCIe TX',
        'gpu.memUtil': 'Memory bus',
        'gpu.load': 'Load',
        'gpu.processes': 'Processes: {n}',
        'gpu.noProcesses': 'No active processes',
        'gpu.procMem': 'Process memory',
        'gpu.temp': 'Temperature',
        'gpu.memTemp': 'Memory temperature',
        'gpu.power': 'Power',
        'gpu.fan': 'Fan',
        'gpu.pstate': 'P-state',
        'gpu.clock': 'Clock',
        'gpu.encoder': 'Encoder',
        'gpu.decoder': 'Decoder',
        'gpu.driver': 'Driver',
        'gpu.pciBus': 'Bus',
        'gpu.process': 'Process',
        'gpu.checking': 'Checking GPU…',
        'gpu.expandAll': 'Show all',
        'gpu.collapse': 'Collapse',
        'gpu.disabled': 'GPU monitoring is disabled',
        'gpu.notFound': 'No supported GPUs found',
        'gpu.error.unavailable': 'No GPU telemetry source available',
        'gpu.error.no-gpu': 'No GPUs detected',
        'gpu.error.driver': 'GPU driver unavailable',
        'gpu.error.permission': 'GPU telemetry permission required',
        'gpu.error.timeout': 'GPU telemetry source timed out',
        'gpu.error.failed': 'GPU telemetry failed',
        'gpu.integrated': 'Integrated',
        'gpu.memorySharedHint': 'Dedicated + shared GPU memory',
        'gpu.dedicatedUsed': 'Dedicated',
        'gpu.sharedUsed': 'Shared',
        'gpu.source.nvidia-smi': 'nvidia-smi',
        'gpu.source.windows-perf': 'Windows GPU counters',
        'gpu.source.windows-video-controller': 'Windows display adapter',
        'hist.title': 'History',
        'hist.cpuMem': 'CPU & memory',
        'hist.gpu': 'GPU: usage & video memory',
        'hist.gpuPool': 'GPU: usage & memory pool',
        'hist.gpuIo': 'GPU: PCIe',
        'hist.temp': 'Temperature',
        'hist.net': 'Network',
        'hist.disk': 'Disks',
        'chart.cpu': 'CPU',
        'chart.mem': 'Memory',
        'chart.cpuTemp': 'CPU',
        'chart.diskTemp': 'Disks',
        'chart.gpu': 'GPU',
        'chart.gpuMem': 'Video memory',
        'chart.gpuTemp': 'GPU',
        'chart.gpuRx': 'RX',
        'chart.gpuTx': 'TX',
        'chart.rx': 'RX',
        'chart.tx': 'TX',
        'chart.read': 'Read',
        'chart.write': 'Write',
        'chart.unitTemp': '°C',
        'chart.unitRate': 'MiB/s',
        noData: 'No data',
        'bar.open': 'Open host monitor',
        'bar.noData': 'no data',
        'bar.cpu': 'CPU',
        'bar.ram': 'RAM',
        'bar.gpu': 'GPU',
        'bar.vram': 'VRAM',
        'bar.temp': 'Temp',
        'bar.load': 'Load',
        'bar.net': 'Net',
        'bar.io': 'Disk',
        'bar.paused': 'paused',
        'bar.stale': 'stale',
        'host.cores': 'Cores: {n}',
        'host.coresDetailed': 'Cores: {p} physical / {l} logical',
        'host.uptime': 'Uptime: {v}',
        'unit.mhz': 'MHz',
        'unit.ghz': 'GHz',
        'unit.ms': 'ms',
        'unit.mbps': 'Mbps',
        'unit.gbps': 'Gbps',
        'unit.perSec': '/s',
        'unit.day': 'd',
        'unit.hour': 'h',
        'unit.min': 'm',
        'unit.c': '°C',
        'unit.w': 'W',
        'mem.commit': 'Commit charge',
        'mem.commitHint': 'Committed virtual memory / commit limit (RAM + page file)',
        'mem.commitUnavailable': 'Commit information unavailable',
        'reason.metric.mem.commit': 'Commit charge',
        'cpu.loadUnavailable': 'not available on this platform',
        readonlyNoteWindows:
          'Read-only: metrics are collected through Windows PowerShell (CIM/WMI, DXGI and performance counters), with nvidia-smi when available; nothing is written to disk or sent over the network.',
        'hardware.title': 'Hardware inventory',
        'hardware.meta': 'Collected {time} · refresh every {s} s',
        'hardware.system': 'Computer',
        'hardware.processor': 'Processor details',
        'hardware.board': 'Motherboard & BIOS',
        'hardware.motherboard': 'Motherboard',
        'hardware.bios': 'BIOS',
        'hardware.memoryModules': 'Memory modules',
        'hardware.graphics': 'Graphics adapters',
        'hardware.storage': 'Physical disks',
        'hardware.network': 'Network adapters',
        'hw.manufacturer': 'Manufacturer',
        'hw.model': 'Model',
        'hw.family': 'Family',
        'hw.chassis': 'Chassis',
        'hw.os': 'Operating system',
        'hw.architecture': 'Architecture',
        'hw.serial': 'Serial number',
        'hw.boardSerial': 'Board serial',
        'hw.biosDate': 'BIOS date',
        'hw.sockets': 'Sockets',
        'hw.physicalCores': 'Physical cores',
        'hw.logicalProcessors': 'Logical processors',
        'hw.maxClock': 'Max clock',
        'hw.cache': 'Cache',
        'hw.virtualization': 'Virtualization firmware',
        'hw.enabled': 'Enabled',
        'hw.disabled': 'Disabled',
        'hw.ratedSpeed': 'rated {v}',
        'hw.memoryTotal': 'Total {v}',
        'hw.dedicatedMemory': 'Dedicated {v}',
        'hw.sharedMemory': 'Shared limit {v}',
        'hw.integrated': 'Integrated',
        'hw.virtualDisplays': 'Virtual display drivers: {list}',
        'hw.virtualAdapters': '{n} virtual network adapters hidden by default',
        'hw.bus': 'Bus',
        'hw.firmware': 'Firmware',
        'hw.health': 'Health',
        'hw.volumes': 'Volumes',
        'hw.mac': 'MAC',
        'hw.mtu': 'MTU',
        'hw.linkSpeed': 'Link',
        'hw.driver': 'Driver',
        'hw.driverDate': 'Driver date',
      },
    }

    function detectLang() {
      if (typeof document === 'undefined') return 'en'
      const raw = String(document.documentElement.lang || navigator.language || 'en').toLowerCase()
      if (raw.indexOf('ru') === 0) return 'ru'
      if (raw.indexOf('zh') === 0) return 'zh'
      return 'en'
    }

    function translate(lang, key, vars) {
      const table = DICT[lang] || DICT.en
      let text = table[key] !== undefined ? table[key] : DICT.en[key] !== undefined ? DICT.en[key] : key
      if (vars) {
        const names = Object.keys(vars)
        for (let i = 0; i < names.length; i += 1) {
          text = text.split('{' + names[i] + '}').join(String(vars[names[i]]))
        }
      }
      return text
    }

    function makeT(lang) {
      return function t(key, vars) {
        return translate(lang, key, vars)
      }
    }

    function useLang() {
      const [lang, setLang] = useState(detectLang)
      useEffect(() => {
        if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined
        const el = document.documentElement
        const observer = new MutationObserver(() => {
          const next = detectLang()
          setLang((prev) => (prev === next ? prev : next))
        })
        observer.observe(el, { attributes: true, attributeFilter: ['lang'] })
        return () => observer.disconnect()
      }, [])
      return lang
    }

    // ---- shared polling store ----
    const store = {
      listeners: new Set(),
      active: false,
      snap: null,
      history: [],
      error: null,
      paused: false,
      refreshing: false,
      inflight: false,
      requestId: 0,
      snapAt: 0,
      timer: null,
      intervalMs: 2000,
      windowSec: 600,
      lastFetchAt: 0,
    }

    function notifyStore() {
      const listeners = Array.from(store.listeners)
      for (let i = 0; i < listeners.length; i += 1) {
        try {
          listeners[i]()
        } catch (e) {
          // ignore listener errors
        }
      }
    }

    function scheduleStore() {
      if (!store.active || store.paused) return
      if (store.timer) clearTimeout(store.timer)
      store.timer = null
      if (typeof document !== 'undefined' && document.hidden) return
      const delay = Math.max(1000, Number(store.intervalMs) || 2000)
      store.timer = setTimeout(() => {
        store.timer = null
        requestStore()
      }, delay)
    }

    async function requestStore() {
      if (store.inflight) return
      const requestId = store.requestId + 1
      store.requestId = requestId
      store.inflight = true
      store.refreshing = true
      notifyStore()
      const controller = new AbortController()
      store.controller = controller
      const timeout = setTimeout(() => controller.abort(), 8000)
      try {
        const snapRes = await fetch(SNAPSHOT_URL, {
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        })
        if (requestId !== store.requestId) return
        if (!snapRes.ok) {
          throw new Error(snapRes.status === 401 || snapRes.status === 403 ? 'auth' : 'http-' + snapRes.status)
        }
        const snapJson = await snapRes.json()
        if (!snapJson || !snapJson.ok || !snapJson.data) throw new Error('bad-response')
        const data = snapJson.data
        if (data.ui && data.ui.intervalMs) store.intervalMs = data.ui.intervalMs
        if (data.historyWindowSec) store.windowSec = data.historyWindowSec
        let points = null
        try {
          const histRes = await fetch(HISTORY_URL + '?seconds=' + encodeURIComponent(store.windowSec), {
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          })
          if (requestId !== store.requestId) return
          if (histRes.ok) {
            const histJson = await histRes.json()
            if (histJson && histJson.ok && histJson.data && Array.isArray(histJson.data.points)) {
              points = histJson.data.points
            }
          }
        } catch (histError) {
          if (histError && histError.name === 'AbortError') throw histError
        }
        store.snap = data
        store.snapAt = Date.now()
        if (points !== null) store.history = points
        store.error = null
      } catch (err) {
        if (err && err.name === 'AbortError') store.error = 'timeout'
        else store.error = err && err.message ? err.message : 'network'
      } finally {
        if (requestId === store.requestId) {
          clearTimeout(timeout)
          store.controller = null
          store.inflight = false
          store.refreshing = false
          store.lastFetchAt = Date.now()
          notifyStore()
          scheduleStore()
        }
      }
    }

    function onVisibilityChange() {
      if (typeof document === 'undefined') return
      if (document.hidden) {
        if (store.timer) clearTimeout(store.timer)
        store.timer = null
        return
      }
      if (!store.active) return
      if (store.timer) {
        clearTimeout(store.timer)
        store.timer = null
      }
      if (!store.paused) requestStore()
    }

    function startStore() {
      if (store.active) return
      store.active = true
      store.paused = false
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibilityChange)
      requestStore()
    }

    function stopStore() {
      store.active = false
      if (store.timer) clearTimeout(store.timer)
      store.timer = null
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange)
    }

    function subscribeStore(listener) {
      store.listeners.add(listener)
      if (!store.active) startStore()
      return () => {
        store.listeners.delete(listener)
        if (!store.listeners.size) stopStore()
      }
    }

    function pauseStore() {
      if (store.paused) return
      store.paused = true
      if (store.timer) clearTimeout(store.timer)
      store.timer = null
      notifyStore()
    }

    function resumeStore() {
      if (!store.paused) return
      refreshStore()
    }

    function refreshStore() {
      if (!store.active) return
      store.paused = false
      if (store.timer) {
        clearTimeout(store.timer)
        store.timer = null
      }
      notifyStore()
      if (!store.active) {
        startStore()
        return
      }
      if (store.timer) {
        clearTimeout(store.timer)
        store.timer = null
      }
      if (!store.inflight) requestStore()
    }

    function useHostStore() {
      const [, setTick] = useState(0)
      useEffect(() => {
        let alive = true
        const onChange = () => {
          if (alive) setTick((v) => v + 1)
        }
        const unsubscribe = subscribeStore(onChange)
        return () => {
          alive = false
          unsubscribe()
        }
      }, [])
      return {
        snap: store.snap,
        snapAt: store.snapAt,
        history: store.history,
        error: store.error,
        paused: store.paused,
        refreshing: store.refreshing,
        pause: pauseStore,
        resume: resumeStore,
        refresh: refreshStore,
      }
    }

    // ---- formatting helpers ----
    const BYTE_UNITS = {
      ru: ['Б', 'КиБ', 'МиБ', 'ГиБ', 'ТиБ'],
      zh: ['B', 'KiB', 'MiB', 'GiB', 'TiB'],
      en: ['B', 'KiB', 'MiB', 'GiB', 'TiB'],
    }

    function fmtNumber(lang, value, maxDigits) {
      if (value == null || !Number.isFinite(value)) return '—'
      const digits = maxDigits == null ? 1 : maxDigits
      try {
        return new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : lang === 'zh' ? 'zh-CN' : 'en-US', {
          maximumFractionDigits: digits,
        }).format(value)
      } catch (e) {
        return String(value)
      }
    }

    function fmtPct(lang, value, digits) {
      if (value == null || !Number.isFinite(value)) return '—'
      return fmtNumber(lang, value, digits == null ? 1 : digits) + '%'
    }

    function fmtBytes(lang, bytes, digits) {
      if (bytes == null || !Number.isFinite(bytes)) return '—'
      const units = BYTE_UNITS[lang] || BYTE_UNITS.en
      let value = Math.max(0, bytes)
      let index = 0
      while (value >= 1024 && index < units.length - 1) {
        value /= 1024
        index += 1
      }
      const d = digits != null ? digits : index === 0 ? 0 : 1
      return fmtNumber(lang, value, d) + ' ' + units[index]
    }

    function fmtRate(lang, bytesPerSec) {
      if (bytesPerSec == null || !Number.isFinite(bytesPerSec)) return '—'
      return fmtBytes(lang, Math.max(0, bytesPerSec), 1) + (lang === 'ru' ? '/с' : '/s')
    }

    function fmtTemp(lang, valueC) {
      if (valueC == null || !Number.isFinite(valueC)) return '—'
      return fmtNumber(lang, valueC, 1) + ' ' + translate(lang, 'unit.c')
    }

    function fmtSpeed(lang, mbps) {
      if (mbps == null || !Number.isFinite(mbps)) return '—'
      if (mbps >= 1000) return fmtNumber(lang, mbps / 1000, 2) + ' ' + translate(lang, 'unit.gbps')
      return fmtNumber(lang, mbps, 0) + ' ' + translate(lang, 'unit.mbps')
    }

    function fmtFreq(lang, mhz) {
      if (mhz == null || !Number.isFinite(mhz)) return '—'
      if (mhz >= 1000) return fmtNumber(lang, mhz / 1000, 2) + ' ' + translate(lang, 'unit.ghz')
      return fmtNumber(lang, mhz, 0) + ' ' + translate(lang, 'unit.mhz')
    }

    function fmtUptime(lang, seconds) {
      const total = Math.max(0, Math.floor(seconds || 0))
      const days = Math.floor(total / 86400)
      const hours = Math.floor((total % 86400) / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const d = translate(lang, 'unit.day')
      const hh = translate(lang, 'unit.hour')
      const mm = translate(lang, 'unit.min')
      if (days > 0) return days + ' ' + d + ' ' + hours + ' ' + hh
      if (hours > 0) return hours + ' ' + hh + ' ' + minutes + ' ' + mm
      return minutes + ' ' + mm
    }

    function fmtMs(lang, ms) {
      if (ms == null || !Number.isFinite(ms)) return '—'
      return fmtNumber(lang, ms, 2) + ' ' + translate(lang, 'unit.ms')
    }

    function fmtClock(timestamp) {
      if (!timestamp) return '—'
      try {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      } catch (e) {
        return '—'
      }
    }

    function fmtDate(lang, value) {
      if (!value) return '—'
      try {
        const date = new Date(value)
        if (Number.isNaN(date.getTime())) return String(value)
        return date.toLocaleDateString(lang === 'ru' ? 'ru-RU' : lang === 'zh' ? 'zh-CN' : 'en-US')
      } catch (e) {
        return String(value)
      }
    }

    function clampPct(value) {
      if (value == null || !Number.isFinite(value)) return 0
      return Math.min(100, Math.max(0, value))
    }

    function localStatus(value, pair) {
      if (value == null || !Number.isFinite(value) || !Array.isArray(pair) || pair.length < 2) return 'unknown'
      if (value >= pair[1]) return 'crit'
      if (value >= pair[0]) return 'warn'
      return 'ok'
    }

    function valueTone(status) {
      return status === 'warn' || status === 'crit' ? 'hm-value-' + status : ''
    }

    function worstStatus(statuses) {
      let hasWarn = false
      let hasCrit = false
      let hasOk = false
      for (let i = 0; i < statuses.length; i += 1) {
        const s = statuses[i]
        if (s === 'crit') hasCrit = true
        else if (s === 'warn') hasWarn = true
        else if (s === 'ok') hasOk = true
      }
      if (hasCrit) return 'crit'
      if (hasWarn) return 'warn'
      if (hasOk) return 'ok'
      return 'unknown'
    }

    function errorText(error, t) {
      if (error === 'auth') return t('error.auth')
      if (error === 'timeout') return t('error.timeout')
      return t('error.network')
    }

    function tempNote(temp, t) {
      if (temp.valueC != null) return null
      if (temp.pending) return t('disks.temp.checking')
      if (temp.error) {
        const key = 'disks.temp.error.' + temp.error
        const text = t(key)
        return text === key ? t('disks.temp.error.no-data') : text
      }
      return t('disks.temp.error.no-data')
    }

    function gpuErrorText(gpu, t) {
      if (!gpu) return t('gpu.notFound')
      if (gpu.error) {
        const key = 'gpu.error.' + gpu.error
        const text = t(key)
        return text === key ? t('gpu.error.failed') : text
      }
      return t('gpu.notFound')
    }

    function gpuVendorLabel(info) {
      if (!info) return 'GPU'
      if (info.vendorName) return info.vendorName
      const vendor = String(info.vendor || '').toLowerCase()
      if (vendor === 'nvidia') return 'NVIDIA'
      if (vendor === 'amd') return 'AMD'
      if (vendor === 'intel') return 'Intel'
      if (vendor === 'qualcomm') return 'Qualcomm'
      return vendor ? vendor.toUpperCase() : 'GPU'
    }

    function gpuSourceLabel(source, t) {
      if (!source) return ''
      const key = 'gpu.source.' + source
      const text = t(key)
      return text === key ? source : text
    }

    function healthLabel(health, t) {
      if (!health) return null
      const key = 'disks.health.' + health
      const text = t(key)
      return text === key ? health : text
    }

    function diskSourceLabel(source, t) {
      if (!source) return ''
      const key = 'disks.source.' + source
      const text = t(key)
      return text === key ? source : text
    }

    function maxOf(values) {
      let max = null
      if (!Array.isArray(values)) return null
      for (let i = 0; i < values.length; i += 1) {
        const v = values[i]
        if (v != null && Number.isFinite(v) && (max === null || v > max)) max = v
      }
      return max
    }

    function niceMax(value) {
      if (!(value > 0)) return 1
      const exponent = Math.floor(Math.log10(value))
      const base = Math.pow(10, exponent)
      const fraction = value / base
      let nice
      if (fraction <= 1) nice = 1
      else if (fraction <= 2) nice = 2
      else if (fraction <= 2.5) nice = 2.5
      else if (fraction <= 5) nice = 5
      else nice = 10
      return nice * base
    }

    function buildSeriesPath(values, width, height, pad, min, max) {
      const list = Array.isArray(values) ? values : []
      const range = max > min ? max - min : 1
      const n = list.length
      const points = []
      let started = false
      let line = ''
      for (let i = 0; i < n; i += 1) {
        const v = list[i]
        if (v == null || !Number.isFinite(v)) {
          started = false
          continue
        }
        const x = n === 1 ? width / 2 : (i / (n - 1)) * width
        const ratio = Math.min(1, Math.max(0, (v - min) / range))
        const y = pad + (1 - ratio) * (height - pad * 2)
        points.push([x, y])
        line += (started ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2) + ' '
        started = true
      }
      let area = ''
      if (points.length > 1) {
        const baseline = height - pad
        area = 'M' + points[0][0].toFixed(2) + ' ' + baseline
        for (let i = 0; i < points.length; i += 1) {
          area += ' L' + points[i][0].toFixed(2) + ' ' + points[i][1].toFixed(2)
        }
        area += ' L' + points[points.length - 1][0].toFixed(2) + ' ' + baseline + ' Z'
      }
      return { line: line.trim(), area, points, count: points.length }
    }

    // ---- UI primitives ----
    const REASON_ORDER = { unknown: 1, warn: 2, crit: 3 }

    function sortReasonList(reasons) {
      return (Array.isArray(reasons) ? reasons : [])
        .filter(Boolean)
        .map((reason, index) => ({ reason, index }))
        .sort((a, b) => {
          const bySeverity = (REASON_ORDER[b.reason.severity] || 0) - (REASON_ORDER[a.reason.severity] || 0)
          return bySeverity || a.index - b.index
        })
        .map((entry) => entry.reason)
    }

    function combineReasonLists(lists) {
      const merged = []
      for (const list of lists || []) {
        if (Array.isArray(list)) merged.push(...list)
      }
      return sortReasonList(merged)
    }

    function fmtReasonValue(lang, value, unit) {
      if (value == null || !Number.isFinite(value)) return '—'
      if (unit === 'pct') return fmtPct(lang, value, 1)
      if (unit === 'c') return fmtTemp(lang, value)
      if (unit === 'ms') return fmtMs(lang, value)
      if (unit === 'perSec') return fmtNumber(lang, value, 2) + translate(lang, 'unit.perSec')
      return fmtNumber(lang, value, 2)
    }

    function reasonDetailText(reason, t, lang) {
      const code = reason.code || ''
      if (code === 'disk.temp') {
        if (reason.detail === 'checking') return t('disks.temp.checking')
        const key = 'disks.temp.error.' + (reason.detail || 'no-data')
        const text = t(key)
        return text === key ? t('disks.temp.error.no-data') : text
      }
      if (code === 'net.util') {
        if (reason.detail === 'no-speed') return t('net.noSpeed')
        if (reason.detail === 'no-rates') return t('reasons.noRates')
        return reason.detail || t('noData')
      }
      if (code === 'gpu.error') {
        const key = 'gpu.error.' + (reason.detail || 'failed')
        const text = t(key)
        return text === key ? t('gpu.error.failed') : text
      }
      return reason.detail || t('noData')
    }

    function formatReason(reason, t, lang) {
      if (!reason) return ''
      const code = reason.code || ''
      if (code === 'gpu.error') return reasonDetailText(reason, t, lang)
      if (code === 'net.errors') {
        return t('reason.net.errors', {
          target: reason.target || '',
          value: fmtReasonValue(lang, reason.value, reason.unit || 'perSec'),
        })
      }
      if (code === 'gpu.pending' || code === 'net.empty' || code === 'gpu.data') {
        return t('reason.' + code)
      }
      if (code === 'disk.health' || code === 'net.down' || code === 'net.state') {
        return t('reason.' + code, { target: reason.target || '' })
      }
      if (code === 'disk.io' || code === 'disk.data') {
        return t('reason.' + code, { target: reason.target || '' })
      }
      if (code === 'gpu.recovery') {
        return t('reason.gpu.recovery', {
          target: reason.target || '',
          detail: reason.detail || '',
        })
      }
      const metricKey = 'reason.metric.' + code
      const metricText = t(metricKey)
      if (metricText === metricKey) return code || t('noData')
      const metric = metricText + (reason.target ? ' ' + reason.target : '')
      if (reason.severity === 'unknown') {
        const detail = reasonDetailText(reason, t, lang)
        return detail
          ? t('reason.noDataDetail', { metric, detail })
          : t('reason.noData', { metric })
      }
      if (reason.value != null && reason.limit != null) {
        const key = reason.severity === 'crit' ? 'reason.threshold.crit' : 'reason.threshold.warn'
        return t(key, {
          metric,
          value: fmtReasonValue(lang, reason.value, reason.unit),
          limit: fmtReasonValue(lang, reason.limit, reason.unit),
        })
      }
      return t('reason.noData', { metric })
    }

    function ReasonPanel({ reasons, t, lang }) {
      return h(
        'div',
        { className: 'hm-reason-panel', role: 'dialog', 'aria-label': t('reasons.title') },
        h('div', { className: 'hm-reason-title' }, t('reasons.title')),
        h(
          'ul',
          { className: 'hm-reason-list' },
          reasons.map((reason, index) =>
            h(
              'li',
              { className: 'hm-reason-item', key: index },
              h('span', {
                className: 'hm-dot hm-dot-' + (reason.severity || 'unknown'),
                'aria-hidden': true,
              }),
              h('span', { className: 'hm-reason-item-text' }, formatReason(reason, t, lang)),
            ),
          ),
        ),
      )
    }

    function StatusControl({
      status,
      reasons,
      incomplete,
      t,
      lang,
      label,
      showLine,
      className,
    }) {
      const s = status || 'unknown'
      const list = sortReasonList(reasons)
      const hasReasons = list.length > 0
      const partial = s === 'ok' && incomplete === true
      const clickable = hasReasons && (s !== 'ok' || partial)
      const [open, setOpen] = useState(false)
      const rootRef = useRef(null)

      useEffect(() => {
        if (!open || typeof document === 'undefined') return undefined
        const onPointerDown = (event) => {
          if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('mousedown', onPointerDown)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      const tooltip = hasReasons
        ? list.map((reason) => formatReason(reason, t, lang)).join('\n')
        : s === 'ok'
          ? t('status.okHint')
          : ''
      const labelText = label || t('status.' + s)
      const dot = h('span', { className: 'hm-dot hm-dot-' + s, 'aria-hidden': true })
      const pill = clickable
        ? h(
            'button',
            {
              type: 'button',
              className: 'hm-pill hm-pill-button hm-pill-' + s,
              onClick: () => setOpen((value) => !value),
              'aria-expanded': open,
              'aria-haspopup': 'dialog',
              title: tooltip || t('reasons.open'),
            },
            dot,
            labelText,
            h('span', { className: 'hm-pill-caret', 'aria-hidden': true }, '▾'),
          )
        : h(
            'span',
            { className: 'hm-pill hm-pill-' + s, title: tooltip || undefined },
            dot,
            labelText,
          )

      let line = null
      if (showLine !== false) {
        if (s !== 'ok' && hasReasons) {
          const primary = formatReason(list[0], t, lang)
          const more = list.length - 1
          line = h(
            'button',
            {
              type: 'button',
              className: 'hm-reason-line hm-reason-line-' + s,
              onClick: () => setOpen((value) => !value),
              'aria-expanded': open,
              'aria-haspopup': 'dialog',
              title: tooltip,
            },
            h('span', { className: 'hm-reason-text' }, primary),
            more > 0 ? ' ' : null,
            more > 0
              ? h('span', { className: 'hm-reason-more' }, t('reasons.more', { n: more }))
              : null,
          )
        } else if (partial) {
          line = h(
            'button',
            {
              type: 'button',
              className: 'hm-partial',
              onClick: () => setOpen((value) => !value),
              'aria-expanded': open,
              'aria-haspopup': 'dialog',
              title: tooltip,
            },
            t('status.partial'),
          )
        }
      }

      return h(
        'div',
        { className: 'hm-status' + (className ? ' ' + className : ''), ref: rootRef },
        h('div', { className: 'hm-status-head' }, pill),
        line,
        open ? h(ReasonPanel, { reasons: list, t, lang }) : null,
      )
    }

    function Meter({ value, status, label, lang, head }) {
      const pct = clampPct(value)
      const s = status || 'ok'
      const showHead = head !== false
      return h(
        'div',
        { className: 'hm-meter-block' },
        showHead
          ? h(
              'div',
              { className: 'hm-meter-head' },
              h('span', { className: 'hm-meter-label' }, label),
              h('span', { className: 'hm-meter-value' }, fmtPct(lang, value, 1)),
            )
          : null,
        h(
          'div',
          {
            className: 'hm-meter',
            role: 'progressbar',
            'aria-label': label || undefined,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': value == null ? undefined : Math.round(pct),
          },
          h('div', { className: 'hm-meter-fill hm-fill-' + s, style: { width: pct + '%' } }),
        ),
      )
    }

    function Stat({ label, value, hint, tone, compact }) {
      return h(
        'div',
        { className: 'hm-stat' + (compact ? ' hm-stat-compact' : '') },
        h('div', { className: 'hm-stat-label' }, label),
        h('div', { className: 'hm-stat-value ' + (tone || '') }, value),
        hint ? h('div', { className: 'hm-stat-hint' }, hint) : null,
      )
    }

    function SummaryCard({ title, value, sub, status, t, lang, reasons, incomplete, children }) {
      return h(
        'div',
        { className: 'hm-summary' },
        h(
          'div',
          { className: 'hm-summary-head' },
          h('span', { className: 'hm-summary-title' }, title),
          h(StatusControl, { status, t, lang, reasons, incomplete, showLine: true }),
        ),
        h('div', { className: 'hm-summary-value', title: value }, value),
        children ? h('div', { className: 'hm-summary-spark' }, children) : null,
        sub ? h('div', { className: 'hm-summary-sub' }, sub) : null,
      )
    }

    function SectionCard({ title, status, t, lang, reasons, incomplete, meta, children, className }) {
      return h(
        'section',
        { className: 'hm-card ' + (className || '') },
        h(
          'div',
          { className: 'hm-card-head' },
          h(
            'div',
            { className: 'hm-card-head-left' },
            h('h2', { className: 'hm-card-title' }, title),
            meta || null,
          ),
          status
            ? h(StatusControl, { status, t, lang, reasons, incomplete, showLine: true })
            : null,
        ),
        children,
      )
    }

    function Sparkline({ values, tone, max, min, t }) {
      const W = 180
      const H = 40
      const pad = 3
      const peak = maxOf(values)
      const top = max != null ? max : niceMax(peak != null ? peak * 1.1 : 1)
      const path = buildSeriesPath(values, W, H, pad, min || 0, top)
      if (path.count === 0) return h('div', { className: 'hm-spark-empty' }, t('noData'))
      return h(
        'svg',
        {
          className: 'hm-spark',
          viewBox: '0 0 ' + W + ' ' + H,
          preserveAspectRatio: 'none',
          'aria-hidden': true,
        },
        path.area ? h('path', { d: path.area, className: 'hm-area hm-fill-' + (tone || 'brand') }) : null,
        h('path', {
          d: path.line,
          className: 'hm-line hm-stroke-' + (tone || 'brand'),
          vectorEffect: 'non-scaling-stroke',
          fill: 'none',
          strokeWidth: 1.8,
        }),
        path.count === 1
          ? h('circle', {
              cx: path.points[0][0],
              cy: path.points[0][1],
              r: 2.2,
              className: 'hm-point hm-fill-' + (tone || 'brand'),
            })
          : null,
      )
    }

    function LineChart({ title, series, t, lang, max, min, unit, format, axisLeft, axisRight }) {
      const W = 420
      const H = 96
      const pad = 4
      const all = []
      for (let i = 0; i < series.length; i += 1) {
        const values = series[i].values || []
        for (let j = 0; j < values.length; j += 1) all.push(values[j])
      }
      const peak = maxOf(all)
      const top = max != null ? max : niceMax(peak != null ? Math.max(0, peak) * 1.1 : 1)
      const lastValue = (values) => {
        if (!Array.isArray(values)) return null
        for (let i = values.length - 1; i >= 0; i -= 1) {
          if (values[i] != null && Number.isFinite(values[i])) return values[i]
        }
        return null
      }
      const hasData = all.some((v) => v != null && Number.isFinite(v))
      return h(
        'div',
        { className: 'hm-chart' },
        h(
          'div',
          { className: 'hm-chart-head' },
          h('div', { className: 'hm-chart-title' }, title),
          h(
            'div',
            { className: 'hm-chart-legend' },
            series.map((s) =>
              h(
                'span',
                { className: 'hm-legend-item', key: s.label },
                h('span', {
                  className: 'hm-legend-swatch hm-fill-' + (s.tone || 'brand'),
                  'aria-hidden': true,
                }),
                h('span', { className: 'hm-legend-label' }, s.label),
                h('span', { className: 'hm-legend-value' }, format(lastValue(s.values))),
              ),
            ),
          ),
        ),
        hasData
          ? h(
              'div',
              { className: 'hm-chart-canvas' },
              h(
                'div',
                { className: 'hm-chart-gridlines', 'aria-hidden': true },
                [0, 1, 2, 3].map((i) =>
                  h('span', {
                    key: i,
                    className: 'hm-grid-line',
                    style: { top: (i / 3) * 100 + '%' },
                  }),
                ),
              ),
              h(
                'svg',
                {
                  className: 'hm-chart-svg',
                  viewBox: '0 0 ' + W + ' ' + H,
                  preserveAspectRatio: 'none',
                  role: 'img',
                  'aria-label': title,
                },
                series.map((s) => {
                  const path = buildSeriesPath(s.values, W, H, pad, min || 0, top)
                  return h(
                    React.Fragment,
                    { key: s.label },
                    path.area
                      ? h('path', { d: path.area, className: 'hm-area hm-fill-' + (s.tone || 'brand') })
                      : null,
                    h('path', {
                      d: path.line,
                      className: 'hm-line hm-stroke-' + (s.tone || 'brand'),
                      vectorEffect: 'non-scaling-stroke',
                      fill: 'none',
                      strokeWidth: 1.8,
                    }),
                    path.count === 1
                      ? h('circle', {
                          cx: path.points[0][0],
                          cy: path.points[0][1],
                          r: 2.2,
                          className: 'hm-point hm-fill-' + (s.tone || 'brand'),
                        })
                      : null,
                  )
                }),
              ),
              h(
                'div',
                { className: 'hm-chart-top' },
                fmtNumber(lang, top, top < 10 ? 1 : 0) + (unit ? ' ' + unit : ''),
              ),
            )
          : h('div', { className: 'hm-chart-empty' }, t('noData')),
        h(
          'div',
          { className: 'hm-chart-axis' },
          h('span', null, axisLeft || ''),
          h('span', null, axisRight || ''),
        ),
      )
    }

    // ---- page sections ----
    function CpuSection({ cpu, t, lang }) {
      const load = cpu.load || {}
      const loadStr =
        load.load1 != null
          ? fmtNumber(lang, load.load1, 2) +
            ' / ' +
            fmtNumber(lang, load.load5, 2) +
            ' / ' +
            fmtNumber(lang, load.load15, 2)
          : '—'
      const sensorsText =
        cpu.sensors && cpu.sensors.length
          ? cpu.sensors.map((s) => s.label + ': ' + fmtTemp(lang, s.valueC)).join(' · ')
          : null
      const parts = [
        ['cpu.user', cpu.userPct],
        ['cpu.system', cpu.systemPct],
        ['cpu.iowait', cpu.iowaitPct],
        ['cpu.steal', cpu.stealPct],
        ['cpu.idle', cpu.idlePct],
      ].filter((item) => item[1] != null)
      const coreCount = cpu.coreCount || (cpu.cores && cpu.cores.length) || 0
      const physicalCores = cpu.physicalCores != null && cpu.physicalCores > 0 ? cpu.physicalCores : null
      return h(
        SectionCard,
        {
          title: t('cpu.title'),
          status: cpu.status,
          t,
          lang,
          reasons: cpu.reasons,
          incomplete: cpu.incomplete,
        },
        h(
          'div',
          { className: 'hm-big-row' },
          h(
            'div',
            { className: 'hm-big-block' },
            h('div', { className: 'hm-big' }, fmtPct(lang, cpu.usagePct, 1)),
            h('div', { className: 'hm-big-label' }, t('cpu.usage')),
          ),
          h(
            'div',
            { className: 'hm-big-meter' },
            h(Meter, {
              value: cpu.usagePct,
              status: cpu.status,
              label: t('cpu.usage'),
              lang,
              head: false,
            }),
          ),
        ),
        h(
          'div',
          { className: 'hm-stats' },
          h(Stat, {
            label: t('cpu.temp'),
            value: fmtTemp(lang, cpu.temperatureC),
            hint: sensorsText,
            tone: valueTone(cpu.tempStatus),
          }),
          h(Stat, {
            label: t('cpu.load'),
            value: loadStr,
            hint: load.load1 != null ? t('cpu.loadHint') : t('cpu.loadUnavailable'),
          }),
          h(Stat, { label: t('cpu.freq'), value: fmtFreq(lang, cpu.freqMHz) }),
          h(Stat, {
            label: physicalCores ? t('cpu.physicalCores') : t('cpu.cores'),
            value: physicalCores ? String(physicalCores) : coreCount ? String(coreCount) : '—',
            hint:
              physicalCores && coreCount
                ? t('cpu.logicalHint', { n: coreCount })
                : null,
          }),
        ),
        parts.length
          ? h(
              'div',
              { className: 'hm-breakdown' },
              parts.map((item) =>
                h(
                  'span',
                  { className: 'hm-chip', key: item[0] },
                  t(item[0]) + ' ' + fmtPct(lang, item[1], 1),
                ),
              ),
            )
          : null,
        cpu.cores && cpu.cores.length
          ? h(
              'div',
              { className: 'hm-subsection' },
              h('div', { className: 'hm-subtitle' }, t('cpu.perCore')),
              h(
                'div',
                { className: 'hm-cores' },
                cpu.cores.map((core) =>
                  h(
                    'div',
                    { className: 'hm-core', key: core.id, title: 'CPU ' + core.id },
                    h('span', { className: 'hm-core-id' }, '#' + core.id),
                    h(
                      'div',
                      { className: 'hm-core-bar' },
                      h('div', {
                        className: 'hm-core-fill',
                        style: { width: clampPct(core.usagePct) + '%' },
                      }),
                    ),
                    h('span', { className: 'hm-core-val' }, fmtPct(lang, core.usagePct, 0)),
                  ),
                ),
              ),
            )
          : null,
      )
    }

    function MemorySection({ memory, t, lang, thresholds }) {
      const th = thresholds || {}
      const swapTotal = memory.swapTotalBytes || 0
      const swapPct = memory.swapUsagePct
      const swapStatus = localStatus(swapPct, th.swapUsage)
      const commit = memory.commit || null
      const hasCommit = !!(commit && (commit.limitBytes != null || commit.usedBytes != null))
      const commitStatus = localStatus(commit ? commit.usagePct : null, th.commitUsage)
      let bottom
      if (hasCommit) {
        bottom = h(
          React.Fragment,
          null,
          h(Meter, {
            value: commit.usagePct,
            status: commitStatus,
            label:
              t('mem.commit') +
              ' · ' +
              fmtBytes(lang, commit.usedBytes) +
              ' / ' +
              fmtBytes(lang, commit.limitBytes),
            lang,
          }),
          h('div', { className: 'hm-muted' }, t('mem.commitHint')),
        )
      } else if (memory.swapSupported === false) {
        bottom = h('div', { className: 'hm-muted' }, t('mem.commitUnavailable'))
      } else if (swapTotal > 0) {
        bottom = h(
          React.Fragment,
          null,
          h(Meter, {
            value: swapPct,
            status: swapStatus,
            label:
              t('mem.swap') +
              ' · ' +
              fmtBytes(lang, memory.swapUsedBytes) +
              ' / ' +
              fmtBytes(lang, swapTotal),
            lang,
          }),
          h(
            'div',
            { className: 'hm-stats hm-stats-2' },
            h(Stat, { label: t('mem.swapIn'), value: fmtRate(lang, memory.swapInBps), compact: true }),
            h(Stat, { label: t('mem.swapOut'), value: fmtRate(lang, memory.swapOutBps), compact: true }),
          ),
        )
      } else {
        bottom = h('div', { className: 'hm-muted' }, t('mem.swapNone'))
      }
      return h(
        SectionCard,
        {
          title: t('mem.title'),
          status: memory.status,
          t,
          lang,
          reasons: memory.reasons,
          incomplete: memory.incomplete,
        },
        h(
          'div',
          { className: 'hm-big-row' },
          h(
            'div',
            { className: 'hm-big-block' },
            h('div', { className: 'hm-big' }, fmtPct(lang, memory.usagePct, 1)),
            h('div', { className: 'hm-big-label' }, t('mem.used') + ' / ' + fmtBytes(lang, memory.totalBytes)),
          ),
          h(
            'div',
            { className: 'hm-big-meter' },
            h(Meter, {
              value: memory.usagePct,
              status: memory.status,
              label: t('mem.title'),
              lang,
              head: false,
            }),
          ),
        ),
        h(
          'div',
          { className: 'hm-stats' },
          h(Stat, {
            label: t('mem.used'),
            value: fmtBytes(lang, memory.usedBytes),
            hint: t('mem.of', { v: fmtBytes(lang, memory.totalBytes) }),
          }),
          h(Stat, { label: t('mem.avail'), value: fmtBytes(lang, memory.availableBytes) }),
          h(Stat, { label: t('mem.cache'), value: fmtBytes(lang, memory.cachedBytes) }),
          h(Stat, { label: t('mem.free'), value: fmtBytes(lang, memory.freeBytes) }),
        ),
        h(
          'div',
          { className: 'hm-swap-block' },
          bottom,
        ),
      )
    }

    function DisksSection({ disks, t, lang, thresholds }) {
      const th = thresholds || {}
      const status = worstStatus(disks.map((d) => d.status))
      const reasons = combineReasonLists(disks.map((d) => d.reasons))
      const incomplete = disks.some((d) => d.incomplete === true)
      return h(
        SectionCard,
        {
          title: t('disks.title'),
          status,
          t,
          lang,
          reasons,
          incomplete,
          meta: h('span', { className: 'hm-card-meta' }, t('disks.count', { n: disks.length })),
        },
        disks.length === 0
          ? h('div', { className: 'hm-muted' }, t('disks.empty'))
          : h(
              'div',
              { className: 'hm-disk-grid' },
              disks.map((disk) => {
                const temp = disk.temperature || { valueC: disk.temperatureC, status: 'unknown', error: null, pending: false, source: null }
                const note = tempNote(temp, t)
                const modelLine = [disk.model, fmtBytes(lang, disk.sizeBytes)]
                  .filter((v) => v != null && v !== '')
                  .join(' · ')
                const io = disk.io
                const awaitStatus = localStatus(io ? io.awaitMs : null, th.diskAwaitMs)
                const utilStatus = localStatus(io ? io.utilPct : null, th.diskUtil)
                return h(
                  'div',
                  { className: 'hm-disk', key: disk.name },
                  h(
                    'div',
                    { className: 'hm-disk-head' },
                    h(
                      'div',
                      { className: 'hm-disk-name' },
                      h('span', { className: 'hm-mono' }, disk.name),
                      h('span', { className: 'hm-badge' }, t('disks.type.' + disk.type)),
                    ),
                    h(StatusControl, {
                      status: disk.status,
                      t,
                      lang,
                      reasons: disk.reasons,
                      incomplete: disk.incomplete,
                    }),
                  ),
                  h('div', { className: 'hm-disk-model', title: disk.model || '' }, modelLine || t('noData')),
                  disk.health === 'failed'
                    ? h('div', { className: 'hm-temp-note hm-value-crit' }, t('disks.health.failed'))
                    : disk.health === 'warning'
                      ? h('div', { className: 'hm-temp-note hm-value-warn' }, t('disks.health.warning'))
                    : null,
                  h(
                    'div',
                    { className: 'hm-temp-block' },
                    h('div', { className: 'hm-stat-label' }, t('disks.temp')),
                    h(
                      'div',
                      { className: 'hm-temp-row' },
                      h(
                        'span',
                        {
                          className:
                            'hm-temp-value ' + valueTone(temp.valueC != null ? temp.status : 'unknown'),
                        },
                        fmtTemp(lang, temp.valueC),
                      ),
                      temp.source ? h('span', { className: 'hm-tag' }, diskSourceLabel(temp.source, t)) : null,
                      note ? h('span', { className: 'hm-temp-note' }, note) : null,
                    ),
                  ),
                  h(
                    'div',
                    { className: 'hm-mounts' },
                    disk.mounts && disk.mounts.length
                      ? disk.mounts.map((mount) => {
                          const mountStatus = localStatus(mount.usagePct, th.diskUsage)
                          const mountText =
                            mount.usagePct != null
                              ? fmtPct(lang, mount.usagePct, 1) +
                                ' · ' +
                                fmtBytes(lang, mount.usedBytes) +
                                ' / ' +
                                fmtBytes(lang, mount.totalBytes)
                              : '—'
                          return h(
                            'div',
                            { className: 'hm-mount', key: mount.mountPoint },
                            h(
                              'div',
                              { className: 'hm-mount-head' },
                              h('span', { className: 'hm-mount-path', title: mount.mountPoint }, mount.mountPoint),
                              h('span', { className: 'hm-mount-val' }, mountText),
                            ),
                            h(
                              'div',
                              { className: 'hm-mini-bar' },
                              h('div', {
                                className: 'hm-mini-fill hm-fill-' + mountStatus,
                                style: { width: clampPct(mount.usagePct) + '%' },
                              }),
                            ),
                          )
                        })
                      : h('div', { className: 'hm-muted' }, t('disks.noMounts')),
                  ),
                  h(
                    'div',
                    { className: 'hm-io-grid' },
                    h(Stat, {
                      compact: true,
                      label: t('disks.read'),
                      value: fmtRate(lang, io ? io.readBps : null),
                    }),
                    h(Stat, {
                      compact: true,
                      label: t('disks.write'),
                      value: fmtRate(lang, io ? io.writeBps : null),
                    }),
                    h(Stat, {
                      compact: true,
                      label: t('disks.iops'),
                      value:
                        io && io.readIops != null
                          ? fmtNumber(lang, io.readIops, 1) + ' / ' + fmtNumber(lang, io.writeIops, 1)
                          : '—',
                      hint: t('disks.iopsHint'),
                    }),
                    h(Stat, {
                      compact: true,
                      label: t('disks.await'),
                      value: fmtMs(lang, io ? io.awaitMs : null),
                      tone: valueTone(awaitStatus),
                    }),
                  ),
                  io
                    ? h(Meter, {
                        value: io.utilPct,
                        status: utilStatus,
                        label: t('disks.util'),
                        lang,
                      })
                    : null,
                )
              }),
            ),
      )
    }

    function NetworkSection({ network, t, lang, thresholds }) {
      const th = thresholds || {}
      const interfaces = network.interfaces || []
      const stateLabel = (state) => {
        if (state === 'up') return t('net.state.up')
        if (state === 'down' || state === 'lowerlayerdown' || state === 'dormant' || state === 'notpresent') {
          return t('net.state.down')
        }
        return t('net.state.unknown')
      }
      return h(
        SectionCard,
        {
          title: t('net.title'),
          status: network.status,
          t,
          lang,
          reasons: network.reasons,
          incomplete: network.incomplete,
          meta: h('span', { className: 'hm-card-meta' }, t('net.count', { n: interfaces.length })),
        },
        interfaces.length === 0
          ? h('div', { className: 'hm-muted' }, t('net.empty'))
          : h(
              'div',
              { className: 'hm-iface-grid' },
              interfaces.map((iface) => {
                const errors =
                  (iface.rxErrors || 0) + (iface.txErrors || 0) + (iface.rxDrops || 0) + (iface.txDrops || 0)
                const addresses = iface.addresses || []
                const utilStatus = localStatus(iface.utilPct, th.netUtil)
                return h(
                  'div',
                  { className: 'hm-iface', key: iface.name },
                  h(
                    'div',
                    { className: 'hm-iface-head' },
                    h(
                      'div',
                      { className: 'hm-iface-name' },
                      h('span', { className: 'hm-mono' }, iface.name),
                      h('span', { className: 'hm-badge' }, stateLabel(iface.state)),
                    ),
                    h(StatusControl, {
                      status: iface.status,
                      t,
                      lang,
                      reasons: iface.reasons,
                      incomplete: iface.incomplete,
                    }),
                  ),
                  h(
                    'div',
                    { className: 'hm-iface-addr', title: addresses.map((a) => a.address).join(' · ') },
                    addresses.length
                      ? addresses.map((a) => a.address).join(' · ')
                      : t('net.noAddress'),
                  ),
                  h(
                    'div',
                    { className: 'hm-iface-meta' },
                    t('net.speed') +
                      ': ' +
                      (iface.speedMbps != null ? fmtSpeed(lang, iface.speedMbps) : t('net.noSpeed')) +
                      (iface.mtu != null ? ' · ' + t('net.mtu') + ' ' + iface.mtu : ''),
                  ),
                  h(
                    'div',
                    { className: 'hm-net-rates' },
                    h(
                      'div',
                      { className: 'hm-rate' },
                      h('div', { className: 'hm-rate-label' }, t('net.rx')),
                      h('div', { className: 'hm-rate-value' }, fmtRate(lang, iface.rxBps)),
                      h(
                        'div',
                        { className: 'hm-rate-sub' },
                        t('net.total') + ' ' + fmtBytes(lang, iface.rxBytes),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'hm-rate' },
                      h('div', { className: 'hm-rate-label' }, t('net.tx')),
                      h('div', { className: 'hm-rate-value' }, fmtRate(lang, iface.txBps)),
                      h(
                        'div',
                        { className: 'hm-rate-sub' },
                        t('net.total') + ' ' + fmtBytes(lang, iface.txBytes),
                      ),
                    ),
                  ),
                  iface.speedMbps != null && iface.utilPct != null
                    ? h(Meter, {
                        value: iface.utilPct,
                        status: utilStatus,
                        label: t('net.util'),
                        lang,
                      })
                    : null,
                  h(
                    'div',
                    { className: 'hm-net-errors' + (errors > 0 ? ' hm-value-warn' : '') },
                    t('net.errors') + ': ' + fmtNumber(lang, errors, 0),
                  ),
                )
              }),
            ),
      )
    }

    function GpuSection({ gpu, gpus, t, lang, thresholds }) {
      const [expandedCards, setExpandedCards] = useState({})
      if (!gpu || gpu.enabled === false) return null
      const list = gpus || []
      const multiple = list.length > 1
      const metaParts = []
      if (gpu.count) metaParts.push(t('gpu.count', { n: gpu.count }))
      if (gpu.driverVersion) metaParts.push(t('gpu.driver') + ' ' + gpu.driverVersion)
      const meta = metaParts.length
        ? h('span', { className: 'hm-card-meta' }, metaParts.join(' · '))
        : null
      const renderGpu = (info) => {
        const mem = info.memory || {}
        const memoryTerm = mem.integrated ? t('gpu.memoryPool') : t('gpu.memory')
        const io = info.io || {}
        const load = info.load || {}
        const usage = info.usage || {}
        const procs = load.processes || []
        const isNvidia = info.source === 'nvidia-smi'
        const hasSensorStats =
          isNvidia ||
          info.temperatureC != null ||
          info.powerDrawW != null ||
          info.powerLimitW != null ||
          info.fanPct != null ||
          info.clockGraphicsMHz != null ||
          info.clockMemoryMHz != null
        const hasPcieIo =
          io.pcieRxBps != null ||
          io.pcieTxBps != null ||
          io.memoryUtilPct != null ||
          io.pcieGenCurrent != null ||
          io.pcieGenMax != null ||
          io.pcieWidthCurrent != null ||
          io.pcieWidthMax != null
        const hasProcessInfo = isNvidia || load.processCount != null || procs.length > 0
        const sourceLabel = gpuSourceLabel(info.source, t)
        const usageStatus = info.usageStatus || info.status || 'unknown'
        const memoryStatus = info.memoryStatus || 'unknown'
        const tempStatus = info.tempStatus || 'unknown'
        const draw = info.powerDrawW
        const limit = info.powerLimitW
        const powerText =
          draw == null
            ? '—'
            : fmtNumber(lang, draw, 1) +
              (limit != null ? ' / ' + fmtNumber(lang, limit, 0) : '') +
              ' ' +
              t('unit.w')
        const clockText =
          info.clockGraphicsMHz == null && info.clockMemoryMHz == null
            ? '—'
            : fmtFreq(lang, info.clockGraphicsMHz) + ' / ' + fmtFreq(lang, info.clockMemoryMHz)
        const clockHint =
          info.clockGraphicsMaxMHz != null || info.clockMemoryMaxMHz != null
            ? 'max ' +
              fmtFreq(lang, info.clockGraphicsMaxMHz) +
              ' / ' +
              fmtFreq(lang, info.clockMemoryMaxMHz)
            : null
        const gen =
          io.pcieGenCurrent != null || io.pcieGenMax != null
            ? 'Gen ' +
              (io.pcieGenCurrent != null ? io.pcieGenCurrent : '—') +
              (io.pcieGenMax != null && io.pcieGenMax !== io.pcieGenCurrent
                ? ' (max ' + io.pcieGenMax + ')'
                : '')
            : null
        const width =
          io.pcieWidthCurrent != null || io.pcieWidthMax != null
            ? 'x' +
              (io.pcieWidthCurrent != null ? io.pcieWidthCurrent : '—') +
              (io.pcieWidthMax != null && io.pcieWidthMax !== io.pcieWidthCurrent
                ? ' (max x' + io.pcieWidthMax + ')'
                : '')
            : null
        const pcieLink = [gen, width].filter(Boolean).join(' · ')
        const modelLine = [
          info.pciBusId ? t('gpu.pciBus') + ' ' + info.pciBusId : null,
          mem.totalBytes != null ? fmtBytes(lang, mem.totalBytes) : null,
          sourceLabel || null,
        ]
          .filter(Boolean)
          .join(' · ')
        const engineItems = [
          { label: t('gpu.encoder'), value: usage.encoderPct },
          { label: t('gpu.decoder'), value: usage.decoderPct },
          { label: 'JPEG', value: usage.jpegPct },
          { label: 'OFA', value: usage.ofaPct },
        ].filter((item) => item.value != null)
        const cardKey =
          info.index +
          '-' +
          (info.uuid || info.pciBusId || info.luid || info.pnpDeviceId || 'gpu')
        const expanded = expandedCards[cardKey] === true
        const collapsed = multiple && !expanded
        const detailsId = 'hm-gpu-details-' + (info.index != null ? info.index : 0)
        const gpuLabel = info.name || 'GPU ' + ((info.index != null ? info.index : 0) + 1)
        const toggleExpanded = () =>
          setExpandedCards((previous) => ({
            ...previous,
            [cardKey]: !previous[cardKey],
          }))
        const toggleLabel = expanded ? t('gpu.collapse') : t('gpu.expandAll')
        const toggleButton = h(
          'button',
          {
            type: 'button',
            className: 'hm-gpu-toggle',
            onClick: toggleExpanded,
            'aria-expanded': expanded,
            'aria-controls': detailsId,
            'aria-label': toggleLabel + ': ' + gpuLabel,
          },
          h('span', { 'aria-hidden': true }, expanded ? '▾' : '▸'),
          h('span', null, toggleLabel),
        )
        const keyStats = [
          {
            key: 'usage',
            label: t('gpu.usage'),
            value: fmtPct(lang, usage.gpuPct, 1),
          },
          {
            key: 'memory',
            label: memoryTerm,
            value:
              fmtBytes(lang, mem.usedBytes, 1) + ' / ' + fmtBytes(lang, mem.totalBytes, 1),
          },
        ]
        if (info.temperatureC != null) {
          keyStats.push({
            key: 'temperature',
            label: t('gpu.temp'),
            value: fmtTemp(lang, info.temperatureC),
            tone: valueTone(tempStatus),
          })
        }
        return h(
          'div',
          {
            className: 'hm-gpu' + (collapsed ? ' hm-gpu-collapsed' : ''),
            key: cardKey,
          },
          h(
            'div',
            { className: 'hm-disk-head' },
            h(
              'div',
              { className: 'hm-disk-name' },
              h(
                'span',
                { className: 'hm-gpu-name', title: info.name || '' },
                info.name || 'GPU ' + (info.index + 1),
              ),
              h(
                'span',
                { className: 'hm-badge' },
                gpuVendorLabel(info) + (mem.integrated ? ' · ' + t('gpu.integrated') : ''),
              ),
            ),
            h(StatusControl, {
              status: info.status,
              t,
              lang,
              reasons: info.reasons,
              incomplete: info.incomplete,
            }),
          ),
          collapsed
            ? h(
                'div',
                { className: 'hm-gpu-compact' },
                h(
                  'div',
                  { className: 'hm-gpu-compact-stats' },
                  keyStats.map((item) =>
                    h(Stat, {
                      key: item.key,
                      compact: true,
                      label: item.label,
                      value: item.value,
                      tone: item.tone,
                    }),
                  ),
                ),
                toggleButton,
              )
            : null,
          multiple && !collapsed
            ? h('div', { className: 'hm-gpu-toggle-row' }, toggleButton)
            : null,
          !collapsed
            ? h(
                'div',
                { className: 'hm-gpu-details', id: detailsId },
                h(
            'div',
            { className: 'hm-disk-model', title: modelLine },
            modelLine || t('noData'),
          ),
          h(
            'div',
            { className: 'hm-big-row' },
            h(
              'div',
              { className: 'hm-big-block' },
              h('div', { className: 'hm-big' }, fmtPct(lang, usage.gpuPct, 1)),
              h('div', { className: 'hm-big-label' }, t('gpu.usage')),
            ),
            h(
              'div',
              { className: 'hm-big-meter' },
              h(Meter, {
                value: usage.gpuPct,
                status: usageStatus,
                label: t('gpu.usage'),
                lang,
                head: false,
              }),
            ),
          ),
          hasSensorStats
            ? h(
                'div',
                { className: 'hm-stats' },
                h(Stat, {
                  label: t('gpu.temp'),
                  value: fmtTemp(lang, info.temperatureC),
                  hint:
                    info.memoryTemperatureC != null
                      ? t('gpu.memTemp') + ': ' + fmtTemp(lang, info.memoryTemperatureC)
                      : null,
                  tone: valueTone(tempStatus),
                }),
                h(Stat, {
                  label: t('gpu.power'),
                  value: powerText,
                  hint: info.pstate || null,
                }),
                h(Stat, { label: t('gpu.fan'), value: fmtPct(lang, info.fanPct, 0) }),
                h(Stat, {
                  label: t('gpu.clock'),
                  value: clockText,
                  hint: clockHint,
                }),
              )
            : null,
          h(
            'div',
            { className: 'hm-subsection' },
            h(
              'div',
              { className: 'hm-subtitle' },
              memoryTerm,
            ),
            h(Meter, {
              value: mem.usagePct,
              status: memoryStatus,
              label:
                memoryTerm +
                ' · ' +
                fmtBytes(lang, mem.usedBytes) +
                ' / ' +
                fmtBytes(lang, mem.totalBytes),
              lang,
            }),
            h(
              'div',
              { className: 'hm-stats hm-stats-2' },
              h(Stat, {
                compact: true,
                label: t('gpu.memoryUsed'),
                value: fmtBytes(lang, mem.usedBytes),
                hint: t('mem.of', { v: fmtBytes(lang, mem.totalBytes) }),
              }),
              h(Stat, {
                compact: true,
                label: t('gpu.memoryFree'),
                value: fmtBytes(lang, mem.freeBytes),
              }),
            ),
            mem.integrated && (mem.dedicatedUsedBytes != null || mem.sharedUsedBytes != null)
              ? h(
                  'div',
                  { className: 'hm-stats hm-stats-2' },
                  h(Stat, {
                    compact: true,
                    label: t('gpu.dedicatedUsed'),
                    value: fmtBytes(lang, mem.dedicatedUsedBytes),
                    hint: t('hw.dedicatedMemory', { v: fmtBytes(lang, mem.dedicatedTotalBytes) }),
                  }),
                  h(Stat, {
                    compact: true,
                    label: t('gpu.sharedUsed'),
                    value: fmtBytes(lang, mem.sharedUsedBytes),
                    hint: t('hw.sharedMemory', { v: fmtBytes(lang, mem.sharedTotalBytes) }),
                  }),
                )
              : null,
          ),
          hasPcieIo
            ? h(
                'div',
                { className: 'hm-subsection' },
                h('div', { className: 'hm-subtitle' }, t('gpu.io')),
                h(
                  'div',
                  { className: 'hm-io-grid' },
                  h(Stat, {
                    compact: true,
                    label: t('gpu.pcieRx'),
                    value: fmtRate(lang, io.pcieRxBps),
                  }),
                  h(Stat, {
                    compact: true,
                    label: t('gpu.pcieTx'),
                    value: fmtRate(lang, io.pcieTxBps),
                  }),
                  h(Stat, {
                    compact: true,
                    label: t('gpu.memUtil'),
                    value: fmtPct(lang, io.memoryUtilPct, 1),
                  }),
                  h(Stat, {
                    compact: true,
                    label: t('gpu.pcie'),
                    value: pcieLink || '—',
                  }),
                ),
              )
            : null,
          engineItems.length || hasProcessInfo
            ? h(
                'div',
                { className: 'hm-subsection' },
                h(
                  'div',
                  { className: 'hm-gpu-load-head' },
                  h('div', { className: 'hm-subtitle' }, t('gpu.load')),
                  hasProcessInfo
                    ? h('span', { className: 'hm-card-meta' }, t('gpu.processes', { n: procs.length }))
                    : null,
                ),
                engineItems.length
                  ? h(
                      'div',
                      { className: 'hm-breakdown' },
                      engineItems.map((item) =>
                        h(
                          'span',
                          { className: 'hm-chip', key: item.label },
                          item.label + ' ' + fmtPct(lang, item.value, 0),
                        ),
                      ),
                    )
                  : null,
                hasProcessInfo
                  ? procs.length
                    ? h(
                        'div',
                        { className: 'hm-gpu-procs' },
                        procs.map((proc, index) =>
                          h(
                            'div',
                            {
                              className: 'hm-gpu-proc',
                              key: (proc.pid != null ? proc.pid : '?') + '-' + index,
                            },
                            h(
                              'span',
                              { className: 'hm-gpu-proc-pid' },
                              proc.pid != null ? String(proc.pid) : '—',
                            ),
                            h(
                              'span',
                              { className: 'hm-gpu-proc-name', title: proc.name || '' },
                              proc.name || t('noData'),
                            ),
                            proc.type
                              ? h('span', { className: 'hm-tag' }, proc.type)
                              : h('span', { className: 'hm-gpu-proc-type' }, ''),
                            h(
                              'span',
                              { className: 'hm-gpu-proc-mem' },
                              fmtBytes(lang, proc.memoryBytes),
                            ),
                          ),
                        ),
                      )
                    : h('div', { className: 'hm-muted' }, t('gpu.noProcesses'))
                  : null,
              )
            : null,
              )
            : null,
        )
      }
      return h(
        SectionCard,
        {
          title: t('gpu.title'),
          status: gpu.status,
          t,
          lang,
          reasons: gpu.reasons,
          incomplete: gpu.incomplete,
          meta,
        },
        gpu.error && list.length
          ? h('div', { className: 'hm-temp-note hm-value-warn' }, gpuErrorText(gpu, t))
          : null,
        list.length === 0
          ? h(
              'div',
              { className: 'hm-muted' },
              gpu.pending ? t('gpu.checking') : gpuErrorText(gpu, t),
            )
          : h('div', { className: 'hm-gpu-grid' }, list.map(renderGpu)),
      )
    }

    function HardwareSection({ hardware, t, lang, inventoryIntervalMs }) {
      if (!hardware || hardware.available === false) return null
      const hw = hardware
      const osInfo = hw.os || {}
      const sys = hw.system || {}
      const cpu = hw.cpu || {}
      const board = hw.motherboard || {}
      const bios = hw.bios || {}
      const modules = Array.isArray(hw.memoryModules) ? hw.memoryModules : []
      const moduleCapacityTotal = modules.reduce(
        (sum, item) => sum + (Number.isFinite(item.capacityBytes) ? item.capacityBytes : 0),
        0,
      )
      const gpus = Array.isArray(hw.gpus) ? hw.gpus : []
      const controllers = Array.isArray(hw.videoControllers) ? hw.videoControllers : []
      const disks = Array.isArray(hw.disks) ? hw.disks : []
      const adapters = Array.isArray(hw.networkAdapters) ? hw.networkAdapters : []
      const physicalNics = adapters.filter((adapter) => !adapter.virtual)
      const virtualNics = adapters.filter((adapter) => adapter.virtual)
      const virtualControllers = controllers.filter((controller) => controller.virtual)
      const joinParts = (parts, sep) =>
        parts.filter((value) => value != null && value !== '').join(sep || ' · ')
      const row = (label, value) =>
        value == null || value === ''
          ? null
          : h(
              'div',
              { className: 'hm-hw-row', key: label },
              h('span', { className: 'hm-hw-key' }, label),
              h('span', { className: 'hm-hw-val' }, value),
            )
      const block = (key, title, content, options) => {
        const opts = options || {}
        return h(
          'div',
          { className: 'hm-hw-block' + (opts.wide ? ' hm-hw-wide' : ''), key },
          h(
            'div',
            { className: 'hm-hw-block-head' },
            h('h3', { className: 'hm-hw-title' }, title),
            opts.meta ? h('span', { className: 'hm-hw-block-meta' }, opts.meta) : null,
          ),
          content,
        )
      }
      const listBlock = (key, title, items, emptyLabel, meta) =>
        block(
          key,
          title,
          items.length
            ? h('div', { className: 'hm-hw-items' }, items)
            : h('div', { className: 'hm-muted' }, emptyLabel || t('noData')),
          { wide: true, meta },
        )
      const systemVendor = joinParts([sys.manufacturer, sys.model])
      const osText = joinParts([
        osInfo.caption,
        osInfo.version,
        osInfo.build ? 'build ' + osInfo.build : null,
      ])
      const cacheText = joinParts([
        cpu.l2CacheKB != null ? 'L2 ' + fmtBytes(lang, cpu.l2CacheKB * 1024) : null,
        cpu.l3CacheKB != null ? 'L3 ' + fmtBytes(lang, cpu.l3CacheKB * 1024) : null,
      ])
      const virtualization =
        cpu.virtualizationFirmwareEnabled == null
          ? null
          : cpu.virtualizationFirmwareEnabled
            ? t('hw.enabled')
            : t('hw.disabled')
      const boardText = joinParts([board.manufacturer, board.product, board.version])
      const biosText = joinParts([bios.manufacturer, bios.smbiosVersion || bios.version])

      const systemBlock = block(
        'system',
        t('hardware.system'),
        h(
          'div',
          { className: 'hm-hw-rows' },
          row(t('hw.manufacturer'), systemVendor),
          row(t('hw.family'), sys.systemFamily),
          row(t('hw.chassis'), sys.chassis),
          row(t('hw.os'), osText),
          row(t('hw.architecture'), osInfo.architecture || cpu.architecture),
          row(t('hw.serial'), sys.serialNumber),
        ),
      )
      const cpuBlock = block(
        'processor',
        t('hardware.processor'),
        h(
          'div',
          { className: 'hm-hw-rows' },
          row(t('hw.model'), cpu.name),
          row(t('hw.manufacturer'), cpu.manufacturer),
          row(t('hw.architecture'), cpu.architecture),
          row(t('hw.sockets'), cpu.sockets != null ? fmtNumber(lang, cpu.sockets, 0) : null),
          row(
            t('hw.physicalCores'),
            cpu.physicalCores != null ? fmtNumber(lang, cpu.physicalCores, 0) : null,
          ),
          row(
            t('hw.logicalProcessors'),
            cpu.logicalProcessors != null ? fmtNumber(lang, cpu.logicalProcessors, 0) : null,
          ),
          row(t('hw.maxClock'), cpu.maxClockMHz != null ? fmtFreq(lang, cpu.maxClockMHz) : null),
          row(t('hw.cache'), cacheText),
          row(t('hw.virtualization'), virtualization),
        ),
      )
      const boardBlock = block(
        'board',
        t('hardware.board'),
        h(
          'div',
          { className: 'hm-hw-rows' },
          row(t('hardware.motherboard'), boardText),
          row(t('hw.boardSerial'), board.serialNumber),
          row(t('hardware.bios'), biosText),
          row(t('hw.biosDate'), bios.releaseDate ? fmtDate(lang, bios.releaseDate) : null),
        ),
      )

      const moduleItems = modules.map((module, index) => {
        const clock =
          module.configuredClockSpeedMHz != null
            ? module.configuredClockSpeedMHz
            : module.speedMHz
        let speedText =
          clock != null ? fmtNumber(lang, clock, 0) + ' ' + t('unit.mhz') : null
        if (
          speedText &&
          module.configuredClockSpeedMHz != null &&
          module.speedMHz != null &&
          module.speedMHz !== module.configuredClockSpeedMHz
        ) {
          speedText +=
            ' (' +
            t('hw.ratedSpeed', {
              v: fmtNumber(lang, module.speedMHz, 0) + ' ' + t('unit.mhz'),
            }) +
            ')'
        }
        const main = joinParts([
          module.locator || '#' + (index + 1),
          fmtBytes(lang, module.capacityBytes),
        ])
        const sub = joinParts([
          module.type,
          speedText,
          module.formFactor,
          module.manufacturer,
          module.partNumber,
        ])
        return h(
          'div',
          { className: 'hm-hw-item', key: 'module-' + index },
          h('div', { className: 'hm-hw-item-main' }, main),
          sub ? h('div', { className: 'hm-hw-item-sub' }, sub) : null,
        )
      })
      const memoryBlock = listBlock(
        'memory',
        t('hardware.memoryModules'),
        moduleItems,
        t('noData'),
        t('hw.memoryTotal', {
          v: fmtBytes(lang, moduleCapacityTotal > 0 ? moduleCapacityTotal : hw.memory ? hw.memory.totalBytes : null),
        }),
      )

      const gpuItems = gpus.map((gpuInfo, index) => {
        const mem = gpuInfo.memory || {}
        const vendor =
          gpuInfo.vendorName ||
          (gpuInfo.vendor ? String(gpuInfo.vendor).toUpperCase() : 'GPU')
        const bits = []
        if (mem.dedicatedTotalBytes != null) {
          bits.push(t('hw.dedicatedMemory', { v: fmtBytes(lang, mem.dedicatedTotalBytes) }))
        }
        if (mem.sharedLimitBytes != null) {
          bits.push(t('hw.sharedMemory', { v: fmtBytes(lang, mem.sharedLimitBytes) }))
        }
        if (mem.totalBytes != null) {
          bits.push(
            (gpuInfo.integrated || mem.integrated ? t('gpu.memoryPool') : t('gpu.memory')) +
              ': ' +
              fmtBytes(lang, mem.totalBytes),
          )
        }
        if (gpuInfo.driverVersion) bits.push(t('hw.driver') + ' ' + gpuInfo.driverVersion)
        if (gpuInfo.driverDate) bits.push(fmtDate(lang, gpuInfo.driverDate))
        const sub = joinParts(bits)
        return h(
          'div',
          { className: 'hm-hw-item', key: 'gpu-' + index },
          h(
            'div',
            { className: 'hm-hw-item-main' },
            h('span', { className: 'hm-hw-item-name', title: gpuInfo.name || '' }, gpuInfo.name || 'GPU'),
            h(
              'span',
              { className: 'hm-badge' },
              vendor + (gpuInfo.integrated ? ' · ' + t('hw.integrated') : ''),
            ),
          ),
          sub ? h('div', { className: 'hm-hw-item-sub' }, sub) : null,
        )
      })
      const graphicsBlock = block(
        'graphics',
        t('hardware.graphics'),
        h(
          React.Fragment,
          null,
          gpuItems.length
            ? h('div', { className: 'hm-hw-items' }, gpuItems)
            : h('div', { className: 'hm-muted' }, t('noData')),
          virtualControllers.length
            ? h(
                'div',
                { className: 'hm-hw-note' },
                t('hw.virtualDisplays', {
                  list: virtualControllers
                    .map((item) => item.name)
                    .filter(Boolean)
                    .join(' · '),
                }),
              )
            : null,
        ),
        { wide: true },
      )

      const diskItems = disks.map((disk) => {
        const bits = []
        if (disk.sizeBytes != null) bits.push(fmtBytes(lang, disk.sizeBytes))
        if (disk.busType) bits.push(t('hw.bus') + ' ' + disk.busType)
        if (disk.firmware) bits.push(t('hw.firmware') + ' ' + disk.firmware)
        if (disk.serial) bits.push('S/N ' + disk.serial)
        const health = healthLabel(disk.health, t)
        if (health) bits.push(t('hw.health') + ': ' + health)
        const sub = joinParts(bits)
        const volumes = (disk.mounts || [])
          .map((mount) => mount.mountPoint)
          .filter(Boolean)
        return h(
          'div',
          { className: 'hm-hw-item', key: disk.name || 'disk-' + disk.index },
          h(
            'div',
            { className: 'hm-hw-item-main' },
            h('span', { className: 'hm-mono' }, disk.name || 'disk'),
            h('span', { className: 'hm-hw-item-name', title: disk.model || '' }, disk.model || t('noData')),
            h('span', { className: 'hm-badge' }, t('disks.type.' + (disk.type || 'disk'))),
          ),
          sub ? h('div', { className: 'hm-hw-item-sub' }, sub) : null,
          volumes.length
            ? h(
                'div',
                { className: 'hm-hw-item-sub' },
                t('hw.volumes') + ': ' + volumes.join(' · '),
              )
            : null,
        )
      })
      const storageBlock = listBlock(
        'storage',
        t('hardware.storage'),
        diskItems,
        t('disks.empty'),
      )

      const nicItems = physicalNics.map((adapter, index) => {
        const state =
          adapter.state === 'up'
            ? t('net.state.up')
            : adapter.state === 'down'
              ? t('net.state.down')
              : t('net.state.unknown')
        const bits = []
        if (adapter.speedMbps != null) bits.push(t('hw.linkSpeed') + ' ' + fmtSpeed(lang, adapter.speedMbps))
        if (adapter.mtu != null) bits.push(t('hw.mtu') + ' ' + adapter.mtu)
        if (adapter.mac) bits.push(t('hw.mac') + ' ' + adapter.mac)
        return h(
          'div',
          { className: 'hm-hw-item', key: 'nic-' + index },
          h(
            'div',
            { className: 'hm-hw-item-main' },
            h(
              'span',
              { className: 'hm-hw-item-name', title: adapter.description || '' },
              adapter.name || t('noData'),
            ),
            h('span', { className: 'hm-badge' }, state),
          ),
          adapter.description
            ? h('div', { className: 'hm-hw-item-sub' }, adapter.description)
            : null,
          bits.length ? h('div', { className: 'hm-hw-item-sub' }, joinParts(bits)) : null,
        )
      })
      const networkBlock = block(
        'network',
        t('hardware.network'),
        h(
          React.Fragment,
          null,
          nicItems.length
            ? h('div', { className: 'hm-hw-items' }, nicItems)
            : h('div', { className: 'hm-muted' }, t('noData')),
          virtualNics.length
            ? h(
                'div',
                { className: 'hm-hw-note' },
                t('hw.virtualAdapters', { n: virtualNics.length }),
              )
            : null,
        ),
        { wide: true },
      )

      const intervalSec = Math.max(1, Math.round((inventoryIntervalMs || 60000) / 1000))
      const meta = t('hardware.meta', {
        time: fmtClock(hw.collectedAt),
        s: intervalSec,
      })
      const errors = Array.isArray(hw.errors) ? hw.errors.filter(Boolean) : []
      return h(
        SectionCard,
        {
          title: t('hardware.title'),
          t,
          lang,
          meta: h('span', { className: 'hm-card-meta' }, meta),
          className: 'hm-hardware',
        },
        h(
          'div',
          { className: 'hm-hw-grid' },
          systemBlock,
          cpuBlock,
          boardBlock,
          memoryBlock,
          graphicsBlock,
          storageBlock,
          networkBlock,
        ),
        errors.length
          ? h('div', { className: 'hm-hw-note hm-value-warn' }, errors.join(' · '))
          : null,
      )
    }

    function HistorySection({ history, snap, t, lang }) {
      const points = history || []
      const gpuAvailable = !!(snap.gpu && snap.gpu.enabled !== false && snap.gpu.available === true)
      const gpuList = Array.isArray(snap.gpus) ? snap.gpus : []
      const gpuPoolOnly =
        gpuAvailable && gpuList.length > 0 && gpuList.every((item) => item.memory && item.memory.integrated)
      const gpuMemoryTerm = gpuPoolOnly ? t('gpu.memoryPool') : t('gpu.memory')
      const gpuChartTitle = gpuPoolOnly ? t('hist.gpuPool') : t('hist.gpu')
      const first = points.length ? points[0].t : null
      const lastT = points.length ? points[points.length - 1].t : null
      const axisLeft = first ? fmtClock(first) : ''
      const axisRight = lastT ? fmtClock(lastT) : ''
      const frame = (key, values) => values.map((p) => (p[key] == null ? null : p[key]))
      const hasAny = (keys) =>
        points.some((p) => keys.some((key) => p[key] != null && Number.isFinite(p[key])))
      const hasTempChart = hasAny(['temp', 'diskTemp', 'gpuTemp'])
      const hasGpuIoChart = gpuAvailable && hasAny(['gpuRx', 'gpuTx'])
      const pctFmt = (v) => fmtPct(lang, v, 1)
      const tempFmt = (v) => fmtTemp(lang, v)
      const rateFmt = (v) => (v == null ? '—' : fmtNumber(lang, v, 2) + ' ' + t('chart.unitRate'))
      const toMiB = (v) => (v == null ? null : v / 1048576)
      const minutes = Math.max(1, Math.round((snap.historyWindowSec || 600) / 60))
      return h(
        SectionCard,
        {
          title: t('hist.title'),
          t,
          meta: h('span', { className: 'hm-card-meta' }, t('historyFor', { m: minutes })),
        },
        h(
          'div',
          { className: 'hm-chart-grid' },
          h(LineChart, {
            title: t('hist.cpuMem'),
            t,
            lang,
            max: 100,
            unit: '%',
            format: pctFmt,
            axisLeft,
            axisRight,
            series: [
              { label: t('chart.cpu'), tone: 'brand', values: frame('cpu', points) },
              { label: t('chart.mem'), tone: 'success', values: frame('mem', points) },
            ],
          }),
          gpuAvailable
            ? h(LineChart, {
                title: gpuChartTitle,
                t,
                lang,
                max: 100,
                unit: '%',
                format: pctFmt,
                axisLeft,
                axisRight,
                series: [
                  { label: t('chart.gpu'), tone: 'brand', values: frame('gpu', points) },
                  { label: gpuMemoryTerm, tone: 'success', values: frame('gpuMem', points) },
                ],
              })
            : null,
          hasTempChart
            ? h(LineChart, {
                title: t('hist.temp'),
                t,
                lang,
                max: 100,
                unit: t('chart.unitTemp'),
                format: tempFmt,
                axisLeft,
                axisRight,
                series: [
                  { label: t('chart.cpuTemp'), tone: 'warn', values: frame('temp', points) },
                  { label: t('chart.diskTemp'), tone: 'brand', values: frame('diskTemp', points) },
                  ...(gpuAvailable
                    ? [{ label: t('chart.gpuTemp'), tone: 'success', values: frame('gpuTemp', points) }]
                    : []),
                ],
              })
            : null,
          hasGpuIoChart
            ? h(LineChart, {
                title: t('hist.gpuIo'),
                t,
                lang,
                unit: t('chart.unitRate'),
                format: rateFmt,
                axisLeft,
                axisRight,
                series: [
                  { label: t('chart.gpuRx'), tone: 'brand', values: frame('gpuRx', points).map(toMiB) },
                  { label: t('chart.gpuTx'), tone: 'success', values: frame('gpuTx', points).map(toMiB) },
                ],
              })
            : null,
          h(LineChart, {
            title: t('hist.net'),
            t,
            lang,
            unit: t('chart.unitRate'),
            format: rateFmt,
            axisLeft,
            axisRight,
            series: [
              { label: t('chart.rx'), tone: 'brand', values: frame('netRx', points).map(toMiB) },
              { label: t('chart.tx'), tone: 'success', values: frame('netTx', points).map(toMiB) },
            ],
          }),
          h(LineChart, {
            title: t('hist.disk'),
            t,
            lang,
            unit: t('chart.unitRate'),
            format: rateFmt,
            axisLeft,
            axisRight,
            series: [
              { label: t('chart.read'), tone: 'brand', values: frame('diskRead', points).map(toMiB) },
              { label: t('chart.write'), tone: 'success', values: frame('diskWrite', points).map(toMiB) },
            ],
          }),
        ),
      )
    }

    function SummaryGrid({ snap, history, t, lang }) {
      const cpu = snap.cpu
      const memory = snap.memory
      const gpu = snap.gpu || { enabled: false }
      const gpuAvailable = gpu.available === true
      const showGpu = gpu.enabled !== false
      const gpuList = Array.isArray(snap.gpus) ? snap.gpus : []
      const gpuPoolOnly =
        gpuAvailable && gpuList.length > 0 && gpuList.every((item) => item.memory && item.memory.integrated)
      const gpuMemoryTerm = gpuPoolOnly ? t('gpu.memoryPool') : t('gpu.memory')
      const disks = snap.disks || []
      const network = snap.network || { interfaces: [], totals: {} }
      const points = history || []
      const diskUsageValues = disks.map((d) => d.usagePct).filter((v) => v != null)
      const diskUsageMax = diskUsageValues.length ? Math.max(...diskUsageValues) : null
      const diskTempValues = disks.map((d) => d.temperatureC).filter((v) => v != null)
      const diskTempMax = diskTempValues.length ? Math.max(...diskTempValues) : null
      const diskRead = disks.reduce((sum, d) => sum + ((d.io && d.io.readBps) || 0), 0)
      const diskWrite = disks.reduce((sum, d) => sum + ((d.io && d.io.writeBps) || 0), 0)
      const disksStatus = worstStatus(disks.map((d) => d.status))
      const diskReasons = combineReasonLists(disks.map((d) => d.reasons)).filter(
        (reason) => reason && reason.severity !== 'unknown',
      )
      const netRx = network.totals ? network.totals.rxBps : null
      const netTx = network.totals ? network.totals.txBps : null
      const netCombined = netRx != null || netTx != null ? (netRx || 0) + (netTx || 0) : null
      const netTotal = (p) =>
        p.netRx != null || p.netTx != null ? (p.netRx || 0) + (p.netTx || 0) : null
      const cpuLoad1 = cpu.load && cpu.load.load1 != null ? fmtNumber(lang, cpu.load.load1, 2) : '—'
      const isWindows = snap.platform === 'win32' || (snap.ui && snap.ui.platform === 'win32')
      const hwCpu = snap.hardware && snap.hardware.cpu ? snap.hardware.cpu : null
      const cpuSub = isWindows
        ? t('cpu.freq') +
          ': ' +
          fmtFreq(lang, cpu.freqMHz) +
          (hwCpu && hwCpu.physicalCores
            ? ' · ' + t('hw.physicalCores') + ' ' + hwCpu.physicalCores
            : '')
        : t('cpu.temp') +
          ': ' +
          fmtTemp(lang, cpu.temperatureC) +
          ' · ' +
          t('cpu.load') +
          ': ' +
          cpuLoad1
      const usesCommit =
        !!(memory.commit && (memory.commit.limitBytes != null || memory.commit.usedBytes != null)) &&
        memory.swapSupported !== true
      const memorySub =
        fmtBytes(lang, memory.usedBytes) +
        ' / ' +
        fmtBytes(lang, memory.totalBytes) +
        ' · ' +
        (usesCommit
          ? t('mem.commit') + ' ' + fmtPct(lang, memory.commit.usagePct, 0)
          : t('mem.swap') + ' ' + fmtPct(lang, memory.swapUsagePct, 0))
      const diskSubParts = []
      if (diskTempMax != null) diskSubParts.push(t('disks.temp') + ': ' + fmtTemp(lang, diskTempMax))
      diskSubParts.push(fmtRate(lang, diskRead) + ' / ' + fmtRate(lang, diskWrite))
      return h(
        'div',
        { className: 'hm-summary-grid' },
        h(
          SummaryCard,
          {
            title: t('cpu.title'),
            value: fmtPct(lang, cpu.usagePct, 1),
            status: cpu.status,
            t,
            lang,
            reasons: cpu.reasons,
            incomplete: cpu.incomplete,
            sub: cpuSub,
          },
          h(Sparkline, { values: points.map((p) => p.cpu), tone: 'brand', max: 100, min: 0, t }),
        ),
        h(
          SummaryCard,
          {
            title: t('mem.title'),
            value: fmtPct(lang, memory.usagePct, 1),
            status: memory.status,
            t,
            lang,
            reasons: memory.reasons,
            incomplete: memory.incomplete,
            sub: memorySub,
          },
          h(Sparkline, { values: points.map((p) => p.mem), tone: 'success', max: 100, min: 0, t }),
        ),
        showGpu
          ? h(
              SummaryCard,
              {
                title: t('gpu.title'),
                value: gpuAvailable ? fmtPct(lang, gpu.usagePct, 1) : '—',
                status: gpuAvailable ? gpu.status : 'unknown',
                t,
                lang,
                reasons: gpu.reasons,
                incomplete: gpu.incomplete,
                sub: gpuAvailable
                  ? gpuMemoryTerm +
                    ': ' +
                    fmtBytes(lang, gpu.memory ? gpu.memory.usedBytes : null) +
                    ' / ' +
                    fmtBytes(lang, gpu.memory ? gpu.memory.totalBytes : null) +
                    (gpu.temperatureC != null ? ' · ' + fmtTemp(lang, gpu.temperatureC) : '')
                  : gpu.pending
                    ? t('gpu.checking')
                    : gpuErrorText(gpu, t),
              },
              h(Sparkline, {
                values: points.map((p) => p.gpu),
                tone: 'brand',
                max: 100,
                min: 0,
                t,
              }),
            )
          : null,
        h(
          SummaryCard,
          {
            title: t('disks.title'),
            value: diskUsageMax != null ? fmtPct(lang, diskUsageMax, 1) : '—',
            status: disksStatus,
            t,
            lang,
            reasons: diskReasons,
            incomplete: false,
            sub: diskSubParts.join(' · '),
          },
          h(Sparkline, { values: points.map((p) => p.diskUtil), tone: 'brand', max: 100, min: 0, t }),
        ),
        h(
          SummaryCard,
          {
            title: t('net.title'),
            value: netCombined != null ? fmtRate(lang, netCombined) : '—',
            status: network.status,
            t,
            lang,
            reasons: network.reasons,
            incomplete: network.incomplete,
            sub: 'RX ' + fmtRate(lang, netRx) + ' · TX ' + fmtRate(lang, netTx),
          },
          h(Sparkline, { values: points.map(netTotal), tone: 'success', t }),
        ),
      )
    }

    function MonitorPage() {
      const lang = useLang()
      const t = makeT(lang)
      const um = useHostStore()
      const snap = um.snap
      const ready = !!(snap && snap.ready)
      const history = um.history || []
      const generatedAt = snap && snap.generatedAt ? fmtClock(snap.generatedAt) : null
      const isWindowsPlatform =
        !!(snap && (snap.platform === 'win32' || (snap.ui && snap.ui.platform === 'win32')))
      const hwCpuMeta = snap && snap.hardware && snap.hardware.cpu ? snap.hardware.cpu : null
      const header = h(
        'header',
        { className: 'hm-head' },
        h(
          'div',
          { className: 'hm-head-main' },
          h('h1', { className: 'hm-title' }, t('page.title')),
          snap && snap.host
            ? h(
                'div',
                { className: 'hm-subtitle' },
                [snap.host.hostname, snap.host.osName, snap.host.kernel].filter(Boolean).join(' · '),
              )
            : null,
          ready
            ? h(
                'div',
                { className: 'hm-meta' },
                h(
                  'span',
                  { className: 'hm-chip' },
                  hwCpuMeta && hwCpuMeta.physicalCores
                    ? t('host.coresDetailed', {
                        p: hwCpuMeta.physicalCores,
                        l: hwCpuMeta.logicalProcessors || snap.host.cores,
                      })
                    : t('host.cores', { n: snap.host.cores }),
                ),
                h(
                  'span',
                  { className: 'hm-chip' },
                  t('host.uptime', { v: fmtUptime(lang, snap.host.uptimeSec) }),
                ),
                h('span', { className: 'hm-chip' }, t('updated') + ' ' + generatedAt),
                h(
                  'span',
                  { className: 'hm-chip' },
                  t('every', { s: Math.round((snap.intervalMs || 2000) / 1000) }),
                ),
                um.paused ? h('span', { className: 'hm-chip hm-chip-warn' }, t('paused')) : null,
              )
            : null,
        ),
        h(
          'div',
          { className: 'hm-head-actions' },
          ready
            ? h(
                'span',
                { className: 'hm-overall' },
                h('span', { className: 'hm-overall-label' }, t('overall')),
                h(StatusControl, {
                  status: snap.overallStatus,
                  t,
                  lang,
                  reasons: snap.overallReasons,
                  incomplete: snap.incomplete,
                  showLine: false,
                }),
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'hm-btn',
              onClick: um.paused ? um.resume : um.pause,
              disabled: !ready,
            },
            um.paused ? t('resume') : t('pause'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'hm-btn',
              onClick: um.refresh,
              disabled: um.refreshing || !ready,
            },
            t('refresh'),
          ),
        ),
      )

      let body
      if (!snap) {
        body = um.error
          ? h(
              'div',
              { className: 'hm-state' },
              h('div', { className: 'hm-state-title' }, t('error.title')),
              h('div', { className: 'hm-state-text' }, errorText(um.error, t)),
              h(
                'button',
                { type: 'button', className: 'hm-btn', onClick: um.refresh, disabled: um.refreshing },
                t('retry'),
              ),
            )
          : h('div', { className: 'hm-state' }, h('div', { className: 'hm-state-text' }, t('loading')))
      } else if (!ready) {
        body = h('div', { className: 'hm-state' }, h('div', { className: 'hm-state-text' }, t('loading')))
      } else {
        body = [
          um.error
            ? h(
                'div',
                { className: 'hm-banner', role: 'status', key: 'banner' },
                h('span', null, errorText(um.error, t) + ' ' + t('error.stale')),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'hm-btn hm-btn-small',
                    onClick: um.refresh,
                    disabled: um.refreshing,
                  },
                  t('retry'),
                ),
              )
            : null,
          h(SummaryGrid, { key: 'summary', snap, history, t, lang }),
          h(
            'div',
            { className: 'hm-vitals-grid', key: 'vitals' },
            h(CpuSection, { cpu: snap.cpu, t, lang }),
            h(MemorySection, { memory: snap.memory, t, lang, thresholds: snap.thresholds }),
            h(GpuSection, {
              key: 'gpu',
              gpu: snap.gpu,
              gpus: snap.gpus || [],
              t,
              lang,
              thresholds: snap.thresholds,
            }),
            h(NetworkSection, {
              key: 'network',
              network: snap.network || { interfaces: [] },
              t,
              lang,
              thresholds: snap.thresholds,
            }),
          ),
          h(DisksSection, {
            key: 'disks',
            disks: snap.disks || [],
            t,
            lang,
            thresholds: snap.thresholds,
          }),
          snap.hardware && snap.hardware.available !== false
            ? h(HardwareSection, {
                key: 'hardware',
                hardware: snap.hardware,
                t,
                lang,
                inventoryIntervalMs: snap.ui && snap.ui.inventoryIntervalMs,
              })
            : null,
          h(HistorySection, { key: 'history', history, snap, t, lang }),
          h(
            'div',
            { className: 'hm-footer', key: 'footer' },
            t(isWindowsPlatform ? 'readonlyNoteWindows' : 'readonlyNote'),
          ),
        ]
      }

      return h('div', { className: 'hm-root' }, h('div', { className: 'hm-page' }, header, body))
    }

    function sidebarGpuValues(snap) {
      const gpu = snap && snap.gpu
      if (!gpu || gpu.enabled === false || gpu.available !== true) return []
      const read = (values, key) => {
        const value = values[key]
        const n = value != null && typeof value !== 'boolean' ? Number(value) : NaN
        return Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n * 10) / 10 : null
      }
      const gpus = Array.isArray(snap.gpus) && snap.gpus.length > 0 ? snap.gpus : [gpu]
      return gpus.map((card) => ({
        usagePct: read(card.usage || {}, 'gpuPct'),
        memoryPct: read(card.memory || {}, 'usagePct'),
        updatedAt: card.updatedAt,
      }))
    }

    function formatSidebarGpu(values, label, memoryLabel, lang, now) {
      if (!values || values.length === 0) return ''
      const field = (key) => values.map((value) => {
        const timestamp = value.updatedAt
        if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return null
        if (now != null && Number.isFinite(now) && now - timestamp >= 60000) return null
        return value[key]
      })
      const list = (items) => items.map((v) => fmtPct(lang, v, 0)).join(' / ')
      const usage = field('usagePct')
      const memory = field('memoryPct')
      return {
        hasUsage: usage.some((v) => v != null),
        hasMemory: memory.some((v) => v != null),
        usage: 'GPU ' + list(usage),
        memory: memoryLabel + ' ' + list(memory),
        text: list(usage) + ' · ' + list(memory),
      }
    }

    function CompactBar({ ctx }) {
      const lang = useLang()
      const t = makeT(lang)
      const um = useHostStore()
      const snap = um.snap
      if (snap && snap.ui && snap.ui.compactBar === false) return null
      const ready = !!(snap && snap.ready)
      const open = () => {
        try {
          if (ctx && ctx.layout && typeof ctx.layout.selectPanel === 'function') {
            ctx.layout.selectPanel('host-monitor')
          }
        } catch (e) {
          // ignore navigation failure
        }
      }
      let items = null
      if (ready) {
        const cpu = snap.cpu
        const memory = snap.memory
        const gpu = snap.gpu
        const gpus = sidebarGpuValues(snap)
        const multiple = gpus.length > 1
        const vramPercent = gpus.map((card) => card.memoryPct).filter((v) => v != null)
        const separate = multiple ? formatSidebarGpu(gpus, t('bar.gpu'), t('bar.vram'), lang, um.snapAt) : null
        const disks = snap.disks || []
        const net = snap.network || {}
        const netRx = net.totals ? net.totals.rxBps : null
        const netTx = net.totals ? net.totals.txBps : null
        const netCombined = netRx != null || netTx != null ? (netRx || 0) + (netTx || 0) : null
        const diskIo = disks.reduce(
          (sum, d) => sum + ((d.io && d.io.readBps) || 0) + ((d.io && d.io.writeBps) || 0),
          0,
        )
        const gpuItems = multiple
          ? [separate.hasUsage ? h('span', { className: 'hm-bar-item', key: 'gpu', title: separate.text },
              h('span', { className: 'hm-bar-k' }, t('bar.gpu')),
              h('span', { className: 'hm-bar-v' }, separate.usage.slice('GPU '.length))) : null,
            separate.hasMemory ? h('span', { className: 'hm-bar-item', key: 'vram', title: separate.text },
              h('span', { className: 'hm-bar-k' }, t('bar.vram')),
              h('span', { className: 'hm-bar-v' }, separate.memory.slice(t('bar.vram').length + 1))) : null]
          : [
              gpu && gpu.enabled !== false && gpu.available
                ? h('span', { className: 'hm-bar-item', key: 'gpu' },
                    h('span', { className: 'hm-bar-k' }, t('bar.gpu')),
                    h('span', { className: 'hm-bar-v' }, fmtPct(lang, gpu.usagePct, 0)))
                : null,
              vramPercent.length > 0 && vramPercent[0] != null
                ? h('span', { className: 'hm-bar-item', key: 'vram' },
                    h('span', { className: 'hm-bar-k' }, t('bar.vram')),
                    h('span', { className: 'hm-bar-v' }, fmtPct(lang, vramPercent[0], 0)))
                : null,
            ]
        const itemList = [
          h(
            'span',
            { className: 'hm-bar-item', key: 'cpu' },
            h('span', { className: 'hm-bar-k' }, t('bar.cpu')),
            h('span', { className: 'hm-bar-v' }, fmtPct(lang, cpu.usagePct, 0)),
          ),
          h(
            'span',
            { className: 'hm-bar-item', key: 'ram' },
            h('span', { className: 'hm-bar-k' }, t('bar.ram')),
            h('span', { className: 'hm-bar-v' }, fmtPct(lang, memory.usagePct, 0)),
          ),
          ...gpuItems,
        ]
        if (cpu.temperatureC != null) {
          itemList.push(
            h(
            'span',
            { className: 'hm-bar-item hm-bar-opt1', key: 'temp' },
            h('span', { className: 'hm-bar-k' }, t('bar.temp')),
            h('span', { className: 'hm-bar-v' }, fmtTemp(lang, cpu.temperatureC)),
            ),
          )
        }
        if (cpu.load && cpu.load.load1 != null) {
          itemList.push(
            h(
              'span',
              { className: 'hm-bar-item hm-bar-opt2', key: 'load' },
              h('span', { className: 'hm-bar-k' }, t('bar.load')),
              h('span', { className: 'hm-bar-v' }, fmtNumber(lang, cpu.load.load1, 2)),
            ),
          )
        }
        itemList.push(
          h(
            'span',
            { className: 'hm-bar-item hm-bar-opt2', key: 'net' },
            h('span', { className: 'hm-bar-k' }, t('bar.net')),
            h('span', { className: 'hm-bar-v' }, netCombined != null ? fmtRate(lang, netCombined) : '—'),
          ),
          h(
            'span',
            { className: 'hm-bar-item hm-bar-opt2', key: 'io' },
            h('span', { className: 'hm-bar-k' }, t('bar.io')),
            h('span', { className: 'hm-bar-v' }, fmtRate(lang, diskIo)),
          ),
        )
        items = itemList.filter(Boolean)
      }
      const dotStatus = ready ? snap.overallStatus : um.error ? 'warn' : 'unknown'
      let barTitle = t('bar.open')
      if (ready) {
        const list = sortReasonList(snap.overallReasons)
        const statusLabel = t('status.' + (snap.overallStatus || 'unknown'))
        if (list.length) {
          const more = list.length - 1
          barTitle =
            t('bar.open') +
            '\n' +
            statusLabel +
            ': ' +
            formatReason(list[0], t, lang) +
            (more > 0 ? ' ' + t('reasons.more', { n: more }) : '')
        } else if (snap.incomplete) {
          barTitle = t('bar.open') + '\n' + statusLabel + ': ' + t('status.partial')
        }
      }
      return h(
        'button',
        {
          type: 'button',
          className: 'hm-bar',
          onClick: open,
          'aria-label': t('bar.open'),
          title: barTitle,
        },
        h(
          'span',
          { className: 'hm-bar-lead' },
          h('span', { className: 'hm-dot hm-dot-' + dotStatus, 'aria-hidden': true }),
          h(
            'span',
            { className: 'hm-bar-host' },
            snap && snap.host && snap.host.hostname ? snap.host.hostname : t('panel.title'),
          ),
        ),
        items || h('span', { className: 'hm-bar-item hm-bar-muted' }, um.error ? t('bar.noData') : t('loadingShort')),
        um.paused && ready ? h('span', { className: 'hm-bar-paused' }, t('bar.paused')) : null,
        h('span', { className: 'hm-bar-spacer' }),
        h('span', { className: 'hm-bar-open', 'aria-hidden': true }, '→'),
      )
    }

    function SidebarStatus({ ctx }) {
      const lang = useLang()
      const t = makeT(lang)
      const um = useHostStore()
      const snap = um.snap
      if (snap && snap.ui && snap.ui.compactBar === false) return null
      const ready = !!(snap && snap.ready)
      const open = () => {
        try {
          if (ctx && ctx.layout && typeof ctx.layout.selectPanel === 'function') {
            ctx.layout.selectPanel('host-monitor')
          }
        } catch (e) {
          // ignore navigation failure
        }
      }
      const gpus = sidebarGpuValues(snap)
      const multiple = gpus.length > 1
      const gpuLive = multiple ? formatSidebarGpu(gpus, t('bar.gpu'), t('bar.vram'), lang, um.snapAt) : null
      const gpuMemoryPct = (multiple ? gpus.map((card) => card.memoryPct) : [snap && snap.gpu ? snap.gpu.memory?.usagePct ?? null : null])
        .filter((v) => !multiple && typeof v === 'number' || typeof v === 'number' && Number.isFinite(v))
      const liveValues =
        'CPU ' +
        fmtPct(lang, snap && snap.cpu ? snap.cpu.usagePct : null, 0) +
        ' · ' +
        t('bar.ram') +
        ' ' +
        fmtPct(lang, snap && snap.memory ? snap.memory.usagePct : null, 0) +
        (multiple
          ? (gpuLive.hasUsage ? ' · ' + gpuLive.usage : '') + (gpuLive.hasMemory ? ' · ' + gpuLive.memory : '')
          : gpuMemoryPct.length > 0 ? ' · ' + t('bar.vram') + ' ' + fmtPct(lang, gpuMemoryPct[0], 0) : '')
      let dotStatus = 'unknown'
      let label = um.error ? t('bar.noData') : t('loadingShort')
      let statusText = ''
      if (ready) {
        if (um.paused) {
          dotStatus = 'warn'
          label = t('bar.paused')
        } else if (um.error) {
          dotStatus = 'warn'
          label = t('bar.stale') + ' · ' + liveValues
        } else {
          dotStatus = snap.overallStatus || 'unknown'
          label = liveValues
          statusText = t('status.' + dotStatus)
        }
      } else if (um.error) {
        dotStatus = 'warn'
      }
      const accessibleLabel =
        t('bar.open') + ': ' + label + (statusText ? ' · ' + statusText : '')
      const titleParts = [ready ? liveValues : label]
      if (ready && gpus.length > 1 && gpus.some((card) => card.memoryPct != null)) {
        titleParts.push(t('gpu.indexZeroHint'))
        for (const reason of sortReasonList(snap.gpu && snap.gpu.reasons)) {
          if (!['gpu.usage', 'gpu.memory', 'gpu.memoryPool'].includes(reason.code)) continue
          const match = /^GPU (\d+)$/.exec(reason.target || '')
          if (!match) continue
          titleParts.push(t('gpu.indexedMetric', {
            index: match[1],
            detail: formatReason(reason, t, lang),
          }))
        }
      }
      return h(
        'button',
        {
          type: 'button',
          className: 'hm-sb-status',
          onClick: open,
          title: titleParts.join('\n'),
          'aria-label': accessibleLabel,
        },
        h('span', { className: 'hm-dot hm-dot-' + dotStatus, 'aria-hidden': true }),
        h('span', { className: 'hm-sb-status-text' }, label),
      )
    }

    function PanelIcon(props) {
      const size = props && props.size ? props.size : 18
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 3, y: 4, width: 18, height: 12.5, rx: 2 }),
        h('path', { d: 'M8 20h8' }),
        h('path', { d: 'M12 16.5V20' }),
        h('path', { d: 'M6 10h3l1.5-2.8L13 13l1.5-3H18' }),
      )
    }

    const CSS = `
.hm-root { height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--hm-canvas, var(--dsw-alias-bg-base)); color: var(--dsw-alias-label-primary); }
body:not([data-ds-dark-theme]) .hm-root { --hm-canvas: var(--dsw-static-neutral-bluish-75); }
.hm-page { flex: 1; min-height: 0; width: 100%; box-sizing: border-box; overflow: auto; padding: 24px 28px 32px; display: flex; flex-direction: column; gap: 16px; container-type: inline-size; }
.hm-page > * { width: 100%; margin-left: auto; margin-right: auto; box-sizing: border-box; min-width: 0; }
.hm-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.hm-head-main { min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.hm-title { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.3; color: var(--dsw-alias-label-primary); }
.hm-subtitle { font-size: 12.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.hm-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.hm-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); white-space: nowrap; }
.hm-chip-warn { color: var(--dsw-alias-state-warn-label); }
.hm-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hm-overall { display: flex; align-items: flex-start; gap: 8px; margin-right: 4px; }
.hm-overall-label { font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-secondary); }
.hm-btn { height: 30px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; }
.hm-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.hm-btn:disabled { opacity: 0.5; cursor: default; }
.hm-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.hm-btn-small { height: 26px; padding: 0 10px; font-size: 12px; }
.hm-pill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); font-size: 11.5px; line-height: 1.45; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.hm-pill-ok { color: var(--dsw-alias-state-success-primary); }
.hm-pill-warn { color: var(--dsw-alias-state-warn-primary); }
.hm-pill-crit { color: var(--dsw-alias-state-error-primary); }
.hm-pill-unknown { color: var(--dsw-alias-label-tertiary); }
.hm-pill-button { font-family: inherit; cursor: pointer; }
.hm-pill-button:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.hm-pill-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.hm-pill-caret { font-size: 9px; line-height: 1; opacity: 0.75; margin-left: -1px; }
.hm-status { position: relative; display: flex; flex-direction: column; align-items: flex-end; gap: 3px; min-width: 0; }
.hm-status-head { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
.hm-partial { padding: 0; border: 0; background: transparent; font: inherit; font-size: 11px; line-height: 1.35; color: var(--dsw-alias-label-tertiary); text-align: right; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 2px; }
.hm-partial:hover { color: var(--dsw-alias-label-secondary); }
.hm-reason-line { display: block; max-width: 290px; padding: 0; border: 0; background: transparent; font-family: inherit; font-size: 11.5px; line-height: 1.4; text-align: right; cursor: pointer; color: var(--dsw-alias-label-secondary); }
.hm-reason-line:hover .hm-reason-text { text-decoration: underline; text-underline-offset: 2px; }
.hm-reason-line:focus-visible, .hm-partial:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 3px; }
.hm-reason-text { overflow-wrap: anywhere; }
.hm-reason-line-warn .hm-reason-text { color: var(--dsw-alias-state-warn-primary); }
.hm-reason-line-crit .hm-reason-text { color: var(--dsw-alias-state-error-primary); }
.hm-reason-more { margin-left: 2px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.hm-reason-panel { position: absolute; top: calc(100% + 6px); right: 0; z-index: 40; width: min(360px, calc(100vw - 40px)); max-height: 320px; overflow: auto; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18); text-align: left; white-space: normal; cursor: default; }
.hm-reason-title { margin-bottom: 7px; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.hm-reason-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
.hm-reason-item { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-primary); }
.hm-reason-item .hm-dot { margin-top: 5px; }
.hm-reason-item-text { min-width: 0; overflow-wrap: anywhere; }
.hm-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex: none; background: var(--dsw-alias-state-idle-primary); }
.hm-dot-ok { background: var(--dsw-alias-state-success-primary); }
.hm-dot-warn { background: var(--dsw-alias-state-warn-primary); }
.hm-dot-crit { background: var(--dsw-alias-state-error-primary); }
.hm-dot-unknown { background: var(--dsw-alias-state-idle-primary); }
.hm-fill-brand { background: var(--dsw-alias-brand-primary); fill: var(--dsw-alias-brand-primary); }
.hm-stroke-brand { stroke: var(--dsw-alias-brand-primary); }
.hm-fill-success { background: var(--dsw-alias-state-success-primary); fill: var(--dsw-alias-state-success-primary); }
.hm-stroke-success { stroke: var(--dsw-alias-state-success-primary); }
.hm-fill-warn { background: var(--dsw-alias-state-warn-primary); fill: var(--dsw-alias-state-warn-primary); }
.hm-stroke-warn { stroke: var(--dsw-alias-state-warn-primary); }
.hm-fill-error { background: var(--dsw-alias-state-error-primary); fill: var(--dsw-alias-state-error-primary); }
.hm-stroke-error { stroke: var(--dsw-alias-state-error-primary); }
.hm-fill-idle { background: var(--dsw-alias-state-idle-primary); fill: var(--dsw-alias-state-idle-primary); }
.hm-stroke-idle { stroke: var(--dsw-alias-state-idle-primary); }
.hm-fill-ok { background: var(--dsw-alias-brand-primary); }
.hm-fill-crit { background: var(--dsw-alias-state-error-primary); }
.hm-fill-unknown { background: var(--dsw-alias-state-idle-primary); }
.hm-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); gap: 12px; }
.hm-summary { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); min-width: 0; }
.hm-summary-head { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 4px 8px; }
.hm-summary-head .hm-status { display: contents; }
.hm-summary-head .hm-status-head { grid-column: 2; grid-row: 1; justify-self: end; }
.hm-summary-head .hm-reason-line { grid-column: 1 / -1; grid-row: 2; justify-self: stretch; max-width: 100%; }
.hm-summary-head .hm-partial { grid-column: 1 / -1; grid-row: 2; justify-self: end; }
.hm-summary-head .hm-reason-panel { top: calc(100% + 6px); right: 0; }
.hm-summary-title { font-size: 11.5px; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.hm-summary-value { font-size: 25px; font-weight: 650; line-height: 1.1; letter-spacing: -0.02em; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-summary-spark { height: 40px; }
.hm-summary-sub { font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); min-height: 17px; overflow-wrap: anywhere; }
.hm-spark { width: 100%; height: 40px; display: block; }
.hm-spark-empty { height: 40px; display: flex; align-items: center; font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.hm-card { display: flex; flex-direction: column; gap: 14px; padding: 16px 18px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); min-width: 0; }
body:not([data-ds-dark-theme]) .hm-summary, body:not([data-ds-dark-theme]) .hm-card { border-color: var(--dsw-alias-border-l2); box-shadow: var(--dsw-shadow-lv1), var(--dsw-shadow-lv1-blur); }
.hm-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.hm-card-head-left { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.hm-card-title { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.4; color: var(--dsw-alias-label-primary); }
.hm-card-meta { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.hm-vitals-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: stretch; }
.hm-big-row { display: flex; align-items: flex-end; gap: 16px; }
.hm-big-block { display: flex; flex-direction: column; gap: 2px; flex: none; max-width: 60%; }
.hm-big { font-size: 30px; font-weight: 650; line-height: 1.05; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); }
.hm-big-label { font-size: 11.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-big-meter { flex: 1; min-width: 60px; padding-bottom: 6px; }
.hm-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px 14px; }
.hm-stats-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.hm-stat { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.hm-stat-label { font-size: 11.5px; color: var(--dsw-alias-label-secondary); line-height: 1.4; }
.hm-stat-value { font-size: 14px; font-weight: 550; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.hm-stat-hint { font-size: 11px; color: var(--dsw-alias-label-tertiary); line-height: 1.45; overflow-wrap: anywhere; }
.hm-stat-compact .hm-stat-value { font-size: 12.5px; }
.hm-stat-compact .hm-stat-label { font-size: 11px; }
.hm-value-warn { color: var(--dsw-alias-state-warn-primary); }
.hm-value-crit { color: var(--dsw-alias-state-error-primary); }
.hm-breakdown { display: flex; flex-wrap: wrap; gap: 6px; }
.hm-subsection { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 12px; }
.hm-subtitle { font-size: 11.5px; font-weight: 600; color: var(--dsw-alias-label-secondary); letter-spacing: 0.02em; text-transform: uppercase; }
.hm-cores { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 6px 12px; }
.hm-core { display: grid; grid-template-columns: 26px 1fr auto; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.hm-core-id { font-variant-numeric: tabular-nums; }
.hm-core-bar { height: 4px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.hm-core-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); transition: width 0.35s ease; }
.hm-core-val { font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); min-width: 30px; text-align: right; }
.hm-swap-block { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 12px; }
.hm-meter-block { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.hm-meter-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.hm-meter-value { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.hm-meter { height: 7px; width: 100%; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.hm-meter-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; min-width: 0; }
.hm-muted { font-size: 12px; color: var(--dsw-alias-label-tertiary); line-height: 1.5; }
.hm-disk-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; }
.hm-disk { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-disk-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.hm-disk-name { display: flex; align-items: center; gap: 8px; min-width: 0; }
.hm-disk-head > .hm-status, .hm-iface-head > .hm-status { flex: 1 1 0; min-width: 0; max-width: 100%; }
.hm-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-badge { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 5px; border: 1px solid var(--dsw-alias-border-l1); font-size: 10.5px; font-weight: 600; letter-spacing: 0.02em; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); white-space: nowrap; }
.hm-disk-model { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-temp-block { display: flex; flex-direction: column; gap: 2px; }
.hm-temp-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; }
.hm-temp-value { font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); }
.hm-tag { font-size: 10px; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-layer-2); }
.hm-temp-note { font-size: 11px; color: var(--dsw-alias-label-tertiary); line-height: 1.4; }
.hm-mounts { display: flex; flex-direction: column; gap: 8px; }
.hm-mount { display: flex; flex-direction: column; gap: 4px; }
.hm-mount-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 11.5px; }
.hm-mount-path { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.hm-mount-val { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-mini-bar { height: 4px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.hm-mini-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; }
.hm-io-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1); }
.hm-iface-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; }
.hm-iface { display: flex; flex-direction: column; gap: 9px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-iface-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.hm-iface-name { display: flex; align-items: center; gap: 8px; min-width: 0; }
.hm-gpu-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 12px; }
.hm-gpu { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-gpu-name { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-gpu .hm-io-grid { border-top: 0; padding-top: 0; }
.hm-gpu-load-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.hm-gpu-details { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.hm-gpu-compact { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; min-width: 0; }
.hm-gpu-compact-stats { flex: 1 1 170px; min-width: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(88px, 1fr)); gap: 8px 12px; align-items: start; }
.hm-gpu-toggle { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 9px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; line-height: 1; white-space: nowrap; cursor: pointer; }
.hm-gpu-toggle:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.hm-gpu-toggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.hm-gpu-toggle-row { display: flex; justify-content: flex-end; }
.hm-gpu-procs { display: flex; flex-direction: column; gap: 4px; max-height: 160px; overflow: auto; }
.hm-gpu-proc { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto auto; align-items: center; gap: 8px; font-size: 11.5px; }
.hm-gpu-proc-pid { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-gpu-proc-name { color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.hm-gpu-proc-mem { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-iface-addr { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; line-height: 1.5; }
.hm-iface-meta { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.hm-net-rates { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1); }
.hm-rate { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.hm-rate-label { font-size: 11px; color: var(--dsw-alias-label-secondary); letter-spacing: 0.02em; }
.hm-rate-value { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.hm-rate-sub { font-size: 10.5px; color: var(--dsw-alias-label-tertiary); }
.hm-net-errors { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.hm-hw-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.hm-hw-block { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-hw-wide { grid-column: 1 / -1; }
.hm-hw-block-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.hm-hw-title { margin: 0; font-size: 11.5px; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.hm-hw-block-meta { font-size: 11px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.hm-hw-rows { display: flex; flex-direction: column; gap: 6px; }
.hm-hw-row { display: grid; grid-template-columns: minmax(92px, 0.42fr) minmax(0, 1fr); gap: 8px; align-items: baseline; font-size: 11.5px; line-height: 1.5; }
.hm-hw-key { color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.hm-hw-val { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.hm-hw-items { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 10px; }
.hm-hw-item { display: flex; flex-direction: column; gap: 4px; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); min-width: 0; }
.hm-hw-item-main { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary); min-width: 0; }
.hm-hw-item-name { overflow-wrap: anywhere; min-width: 0; }
.hm-hw-item-sub { font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.hm-hw-note { margin-top: 9px; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.hm-chart-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.hm-chart { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); min-width: 0; }
.hm-chart-head { display: flex; flex-direction: column; gap: 4px; }
.hm-chart-title { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.hm-chart-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.hm-legend-item { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.hm-legend-swatch { width: 12px; height: 2px; border-radius: 2px; flex: none; display: inline-block; }
.hm-legend-label { color: var(--dsw-alias-label-secondary); }
.hm-legend-value { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; font-weight: 550; }
.hm-chart-canvas { position: relative; height: 104px; min-width: 0; }
.hm-chart-gridlines { position: absolute; inset: 0; pointer-events: none; }
.hm-grid-line { position: absolute; left: 0; right: 0; height: 1px; background: var(--dsw-alias-border-l1); opacity: 0.65; }
.hm-chart-svg { position: relative; width: 100%; height: 104px; display: block; overflow: visible; }
.hm-chart-top { position: absolute; top: -2px; right: 0; font-size: 10px; color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-base); padding: 0 3px; border-radius: 3px; pointer-events: none; }
.hm-chart-empty { height: 104px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--dsw-alias-label-tertiary); border: 1px dashed var(--dsw-alias-border-l1); border-radius: 8px; }
.hm-chart-axis { display: flex; justify-content: space-between; gap: 8px; font-size: 10.5px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.hm-line { fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.hm-area { opacity: 0.12; stroke: none; }
.hm-point { stroke: none; }
.hm-banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dsw-alias-state-warn-primary); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.hm-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 220px; margin-top: 24px; margin-bottom: 24px; padding: 32px 20px; border: 1px dashed var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); text-align: center; color: var(--dsw-alias-label-secondary); font-size: 13px; max-width: 520px; }
.hm-state-title { font-size: 15px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.hm-state-text { line-height: 1.6; }
.hm-footer { font-size: 11px; color: var(--dsw-alias-label-tertiary); line-height: 1.5; padding-top: 2px; }
.hm-bar { width: 100%; height: 34px; flex: none; display: flex; align-items: center; gap: 16px; box-sizing: border-box; padding: 0 14px; border: 0; border-top: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 11.5px; line-height: 1; white-space: nowrap; overflow: hidden; cursor: pointer; text-align: left; }
.hm-bar:hover { background: var(--dsw-alias-bg-layer-2); }
.hm-bar:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.hm-bar-lead { display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: var(--dsw-alias-label-primary); font-weight: 600; }
.hm-bar-host { overflow: hidden; text-overflow: ellipsis; max-width: 160px; }
.hm-bar-item { display: inline-flex; align-items: baseline; gap: 5px; }
.hm-bar-k { color: var(--dsw-alias-label-tertiary); }
.hm-bar-v { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; font-weight: inherit; }
.hm-bar-muted { color: var(--dsw-alias-label-tertiary); }
.hm-bar-paused { padding: 1px 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-state-warn-primary); font-size: 10.5px; }
.hm-bar-spacer { flex: 1; }
.hm-bar-open { color: var(--dsw-alias-label-tertiary); font-size: 13px; }
.hm-sb-status { display: inline-flex; align-items: center; gap: 6px; min-width: 0; height: 28px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; line-height: 1; white-space: nowrap; cursor: pointer; }
.hm-sb-status:hover { background: var(--dsw-alias-bg-layer-2); }
.hm-sb-status:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.hm-sb-status-text { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
@container (max-width: 560px) { .hm-sb-status-text { white-space: normal; line-height: 1.2; } }
@container (min-width: 720px) { .hm-vitals-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (min-width: 1400px) { .hm-vitals-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); } }
@container (min-width: 1200px) { .hm-chart-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@container (max-width: 719.98px) { .hm-chart-grid { grid-template-columns: 1fr; } }
@container (max-width: 980px) { .hm-hw-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (max-width: 680px) { .hm-hw-grid { grid-template-columns: 1fr; } }
@media (max-width: 1100px) { .hm-bar-item.hm-bar-opt2 { display: none; } }
@media (max-width: 860px) { .hm-bar-item.hm-bar-opt1 { display: none; } .hm-bar { gap: 10px; padding: 0 10px; } .hm-bar-open { display: none; } }
@media (max-width: 720px) { .hm-page { padding: 16px 14px 24px; gap: 12px; } .hm-big { font-size: 26px; } .hm-summary-value { font-size: 22px; } .hm-card { padding: 14px; } .hm-head-actions { width: 100%; } }
@media (max-width: 560px) { .hm-summary-grid { grid-template-columns: 1fr; } .hm-disk-grid { grid-template-columns: 1fr; } .hm-iface-grid { grid-template-columns: 1fr; } .hm-gpu-grid { grid-template-columns: 1fr; } }
@media (max-width: 480px) { .hm-bar-host { max-width: 90px; } .hm-bar { font-size: 11px; gap: 8px; } }
`

    return {
      inject: ['slots', 'layout'],
      apply(ctx) {
        const styleEl = document.createElement('style')
        styleEl.setAttribute('data-dsh-plugin', 'host-monitor')
        styleEl.textContent = CSS
        document.head.appendChild(styleEl)
        ctx.effect(() => () => {
          styleEl.remove()
        })
        ctx.effect(() => () => {
          stopStore()
        })
        function register(name, options, component) {
          const once = () =>
            ctx.slots.register(Object.assign({ name: name }, options || {}), component)
          return typeof ctx.slots.inject === 'function' ? ctx.slots.inject(name, once) : once()
        }
        register(
          'sidebar.panellist',
          { id: 'host-monitor', order: 41, label: () => translate(detectLang(), 'menu.title') },
          (props) => h(PanelIcon, props || {}),
        )
        register('main', { key: 'host-monitor' }, () => h(MonitorPage))
        let compactRegistered = false
        try {
          register('shell.bottom', {}, () => h(CompactBar, { ctx }))
          compactRegistered = true
        } catch (error) {
          compactRegistered = false
        }
        if (!compactRegistered) {
          try {
            register(
              'sidebar.footer.action',
              {
                id: 'host-monitor-status',
                order: 40,
                label: () => translate(detectLang(), 'menu.title'),
              },
              () => h(SidebarStatus, { ctx }),
            )
          } catch (error) {
            // Keep the page available even if optional footer slots are occupied.
          }
        }
      },
    }
  },
})
