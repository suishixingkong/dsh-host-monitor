import os from 'node:os'
import path from 'node:path'
import { existsSync, statfsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { applySmbiosToInventory, parseSmbios } from './smbios.js'

const MIB = 1024 ** 2
const GIB = 1024 ** 3
const DXGI_ADAPTER_FLAG_SOFTWARE = 0x2
const INTEGRATED_DEDICATED_LIMIT = 512 * MIB

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function asArray(value) {
  if (Array.isArray(value)) return value
  if (value == null) return []
  return [value]
}

function finite(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function text(value) {
  if (value === null || value === undefined) return null
  const s = String(value).trim()
  return s || null
}

function round(value, digits = 1) {
  if (value == null || !Number.isFinite(value)) return null
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function normalizeLuid(value) {
  const match = /0x([0-9a-f]{1,8})_0x([0-9a-f]{1,8})/i.exec(String(value || ''))
  if (!match) return null
  return `0x${match[1].toLowerCase().padStart(8, '0')}_0x${match[2].toLowerCase().padStart(8, '0')}`
}

function luidFromParts(high, low) {
  const h = Number(high)
  const l = Number(low)
  if (!Number.isFinite(h) || !Number.isFinite(l)) return null
  return `0x${(h >>> 0).toString(16).padStart(8, '0')}_0x${(l >>> 0).toString(16).padStart(8, '0')}`
}

export function normalizeMac(value) {
  const s = text(value)
  return s ? s.toLowerCase().replace(/-/g, ':') : null
}

export function parseLinkSpeedMbps(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? round(value, 3) : null
  }
  const s = text(value)
  if (!s) return null
  const match = /^([\d.]+)\s*([kmgt]?bps)$/i.exec(s)
  if (!match) return null
  const amount = Number(match[1])
  if (!Number.isFinite(amount) || amount <= 0) return null
  switch (match[2].toLowerCase()) {
    case 'bps':
      return round(amount / 1e6, 3)
    case 'kbps':
      return round(amount / 1e3, 3)
    case 'mbps':
      return round(amount, 3)
    case 'gbps':
      return round(amount * 1e3, 3)
    case 'tbps':
      return round(amount * 1e6, 3)
    default:
      return null
  }
}

export function memoryTypeLabel(code) {
  const n = finite(code)
  if (n == null) return null
  const names = {
    2: 'DRAM',
    3: 'SDRAM',
    7: 'VRAM',
    8: 'SRAM',
    11: 'Flash',
    20: 'DDR',
    21: 'DDR2',
    22: 'DDR2 FB-DIMM',
    24: 'DDR3',
    26: 'DDR4',
    27: 'LPDDR',
    28: 'LPDDR2',
    29: 'LPDDR3',
    30: 'LPDDR4',
    34: 'DDR5',
    35: 'LPDDR5',
    36: 'HBM3',
  }
  return names[n] || `Type ${n}`
}

export function formFactorLabel(code) {
  const n = finite(code)
  if (n == null) return null
  const names = { 8: 'DIMM', 12: 'SODIMM' }
  return names[n] || `Form factor ${n}`
}

export function cpuArchitectureLabel(code) {
  const n = finite(code)
  if (n == null) return null
  const names = { 0: 'x86', 5: 'ARM', 9: 'x64', 12: 'ARM64' }
  return names[n] || `Architecture ${n}`
}

export function chassisTypeLabel(code) {
  const n = finite(code)
  if (n == null) return null
  const names = {
    3: 'Desktop',
    4: 'Low-profile desktop',
    5: 'Pizza box',
    6: 'Mini tower',
    7: 'Tower',
    8: 'Portable',
    9: 'Laptop',
    10: 'Notebook',
    11: 'Handheld',
    12: 'Docking station',
    13: 'All-in-one',
    14: 'Sub-notebook',
    15: 'Space-saving',
    16: 'Lunch box',
    17: 'Main system chassis',
    23: 'Rack mount',
    30: 'Tablet',
    31: 'Convertible',
    32: 'Detachable',
    35: 'Mini PC',
  }
  return names[n] || `Chassis ${n}`
}

export function gpuVendorInfo(vendorId) {
  const id = finite(vendorId)
  if (id === 0x10de) return { id: 'nvidia', name: 'NVIDIA' }
  if (id === 0x1002 || id === 0x1022) return { id: 'amd', name: 'AMD' }
  if (id === 0x8086) return { id: 'intel', name: 'Intel' }
  if (id === 0x5143) return { id: 'qualcomm', name: 'Qualcomm' }
  if (id === 0x1414) return { id: 'microsoft', name: 'Microsoft' }
  return { id: 'unknown', name: id != null ? `PCI ${id.toString(16).padStart(4, '0')}` : 'Unknown' }
}

export function parseCollectorMessage(line) {
  const raw = String(line || '').trim()
  if (!raw.startsWith('{')) return null
  try {
    const message = JSON.parse(raw)
    if (!message || typeof message !== 'object') return null
    if (message.type !== 'inventory' && message.type !== 'sample') return null
    if (!message.data || typeof message.data !== 'object') return null
    return message
  } catch {
    return null
  }
}

export function parseGpuAdapterMemory(instances) {
  const out = new Map()
  for (const item of asArray(instances)) {
    const entry = asObject(item)
    const luid = normalizeLuid(entry.name)
    if (!luid) continue
    const dedicated = finite(entry.dedicatedUsedBytes)
    const shared = finite(entry.sharedUsedBytes)
    const committed = finite(entry.totalCommittedBytes)
    const old = out.get(luid)
    out.set(luid, {
      dedicatedUsedBytes: dedicated == null && !old ? null : (old?.dedicatedUsedBytes ?? 0) + (dedicated ?? 0),
      sharedUsedBytes: shared == null && !old ? null : (old?.sharedUsedBytes ?? 0) + (shared ?? 0),
      totalCommittedBytes: committed == null && !old ? null : (old?.totalCommittedBytes ?? 0) + (committed ?? 0),
    })
  }
  return out
}

export function parseGpuEngineSummary(entries) {
  const out = new Map()
  for (const item of asArray(entries)) {
    const entry = asObject(item)
    const luid = normalizeLuid(entry.luid)
    if (!luid) continue
    const engines = {}
    for (const [key, value] of Object.entries(asObject(entry.engines))) {
      const n = finite(value)
      if (n != null) engines[key] = round(clamp(n, 0, 100), 1)
    }
    const util = finite(entry.utilizationPct)
    out.set(luid, {
      utilizationPct: util == null ? null : round(clamp(util, 0, 100), 1),
      engines,
    })
  }
  return out
}

function normalizeDxgiEntry(item) {
  const entry = asObject(item)
  if (!text(entry.name)) return null
  const luid = normalizeLuid(entry.luid) || luidFromParts(entry.luidHigh, entry.luidLow)
  const vendorId = finite(entry.vendorId)
  const deviceId = finite(entry.deviceId)
  if (vendorId == null || deviceId == null) return null
  return {
    name: text(entry.name),
    vendorId,
    deviceId,
    dedicatedVideoMemoryBytes: finite(entry.dedicatedVideoMemoryBytes) ?? 0,
    dedicatedSystemMemoryBytes: finite(entry.dedicatedSystemMemoryBytes) ?? 0,
    sharedSystemMemoryBytes: finite(entry.sharedSystemMemoryBytes) ?? 0,
    luid,
    flags: finite(entry.flags) ?? 0,
  }
}

function luidHighNumber(luid) {
  const match = /^0x([0-9a-f]{8})_/i.exec(String(luid || ''))
  return match ? parseInt(match[1], 16) : Number.MAX_SAFE_INTEGER
}

export function selectDxgiAdapters(rawAdapters, memoryMap = new Map()) {
  const all = asArray(rawAdapters)
    .map(normalizeDxgiEntry)
    .filter(
      (item) =>
        item &&
        (item.flags & DXGI_ADAPTER_FLAG_SOFTWARE) === 0 &&
        item.vendorId !== 0x1414 &&
        item.luid,
    )
  const seenLuid = new Set()
  const active = []
  for (const item of all) {
    if (!memoryMap.has(item.luid) || seenLuid.has(item.luid)) continue
    seenLuid.add(item.luid)
    active.push(item)
  }
  if (active.length) return active

  // Before the first performance sample (or without WMI GPU counters), DXGI
  // can list the same physical adapter under several session LUIDs. Keep one
  // entry per hardware identity, preferring a LUID with high part zero.
  const sorted = all.slice().sort((a, b) => luidHighNumber(a.luid) - luidHighNumber(b.luid))
  const seenHardware = new Set()
  const fallback = []
  for (const item of sorted) {
    const key = `${item.vendorId}:${item.deviceId}:${item.name.toLowerCase()}`
    if (seenHardware.has(key)) continue
    seenHardware.add(key)
    fallback.push(item)
  }
  return fallback
}

function findVideoController(videoControllers, name) {
  if (!name) return null
  const target = name.toLowerCase()
  return (
    asArray(videoControllers).find((item) => {
      const entry = asObject(item)
      return !entry.virtual && text(entry.name)?.toLowerCase() === target
    }) || null
  )
}

function sumEngineKinds(engines, pattern) {
  let sum = 0
  let found = false
  for (const [key, value] of Object.entries(asObject(engines))) {
    if (!pattern.test(key)) continue
    const n = finite(value)
    if (n == null) continue
    sum += n
    found = true
  }
  return found ? round(clamp(sum, 0, 100), 1) : null
}

export function buildGenericGpus(rawAdapters, sample, videoControllers = []) {
  const sampleObj = asObject(sample)
  const memoryMap = parseGpuAdapterMemory(sampleObj.gpuAdapterMemory)
  const engineMap = parseGpuEngineSummary(sampleObj.gpuEngines)
  const selected = selectDxgiAdapters(rawAdapters, memoryMap)
  const gpus = []

  for (const adapter of selected) {
    const index = gpus.length
    const luid = adapter.luid
    const memCounters = memoryMap.get(luid) || null
    const engineInfo = engineMap.get(luid) || null
    const vendor = gpuVendorInfo(adapter.vendorId)
    const vc = findVideoController(videoControllers, adapter.name)
    const dedicatedLimit = adapter.dedicatedVideoMemoryBytes
    const sharedLimit = adapter.sharedSystemMemoryBytes
    const dedicatedUsed = memCounters ? memCounters.dedicatedUsedBytes : null
    const sharedUsed = memCounters ? memCounters.sharedUsedBytes : null
    const integrated =
      sharedLimit > 0 && (dedicatedLimit <= INTEGRATED_DEDICATED_LIMIT || vendor.id === 'intel')
    let totalBytes = null
    let usedBytes = null
    let memoryPool = 'dedicated'
    if (integrated) {
      memoryPool = 'dedicated+shared'
      totalBytes = dedicatedLimit + sharedLimit
      if (dedicatedUsed != null || sharedUsed != null) {
        usedBytes = (dedicatedUsed ?? 0) + (sharedUsed ?? 0)
      }
    } else if (dedicatedLimit > 0) {
      totalBytes = dedicatedLimit
      usedBytes = dedicatedUsed
    } else if (sharedLimit > 0) {
      memoryPool = 'shared'
      totalBytes = sharedLimit
      usedBytes = sharedUsed
    }
    const usagePct =
      totalBytes != null && totalBytes > 0 && usedBytes != null
        ? round(clamp((usedBytes / totalBytes) * 100, 0, 100), 1)
        : null
    const freeBytes =
      totalBytes != null && usedBytes != null ? Math.max(0, totalBytes - usedBytes) : null
    const engineKinds = engineInfo?.engines || {}

    gpus.push({
      index,
      name: adapter.name,
      vendor: vendor.id,
      vendorName: vendor.name,
      source: 'windows-perf',
      luid,
      pciBusId: null,
      uuid: null,
      driverVersion: vc?.driverVersion || null,
      pnpDeviceId: vc?.pnpDeviceId || null,
      usage: {
        gpuPct: engineInfo?.utilizationPct ?? null,
        memoryPct: null,
        encoderPct: sumEngineKinds(engineKinds, /videoencode/i),
        decoderPct: sumEngineKinds(engineKinds, /videodecode/i),
        jpegPct: sumEngineKinds(engineKinds, /jpeg/i),
        ofaPct: null,
      },
      memory: {
        totalBytes,
        usedBytes,
        freeBytes,
        usagePct,
        integrated,
        memoryPool,
        dedicatedTotalBytes: dedicatedLimit,
        dedicatedUsedBytes: dedicatedUsed,
        dedicatedSystemBytes: adapter.dedicatedSystemMemoryBytes,
        sharedTotalBytes: sharedLimit,
        sharedUsedBytes: sharedUsed,
      },
      io: {
        memoryUtilPct: null,
        pcieRxBps: null,
        pcieTxBps: null,
        pcieGenCurrent: null,
        pcieGenMax: null,
        pcieWidthCurrent: null,
        pcieWidthMax: null,
      },
      load: {
        processCount: null,
        processMemoryBytes: null,
        processes: [],
      },
      temperatureC: null,
      memoryTemperatureC: null,
      powerDrawW: null,
      powerLimitW: null,
      fanPct: null,
      pstate: null,
      computeMode: null,
      recoveryAction: null,
      clockGraphicsMHz: null,
      clockGraphicsMaxMHz: null,
      clockMemoryMHz: null,
      clockMemoryMaxMHz: null,
    })
  }

  if (!gpus.length) {
    // DXGI can be unavailable in locked-down PowerShell environments. Still
    // expose physical display adapters from WMI, without inventing telemetry.
    for (const raw of asArray(videoControllers)) {
      const vc = asObject(raw)
      if (vc.virtual || !text(vc.name)) continue
      const vendorText = `${text(vc.vendor) || ''} ${text(vc.name) || ''}`
      const vendor = /nvidia/i.test(vendorText)
        ? { id: 'nvidia', name: 'NVIDIA' }
        : /amd|advanced micro devices|radeon/i.test(vendorText)
          ? { id: 'amd', name: 'AMD' }
          : /intel/i.test(vendorText)
            ? { id: 'intel', name: 'Intel' }
            : { id: 'unknown', name: text(vc.vendor) || 'Unknown' }
      const index = gpus.length
      gpus.push({
        index,
        name: text(vc.name),
        vendor: vendor.id,
        vendorName: vendor.name,
        source: 'windows-video-controller',
        luid: null,
        pciBusId: null,
        uuid: null,
        driverVersion: text(vc.driverVersion),
        pnpDeviceId: text(vc.pnpDeviceId),
        usage: {
          gpuPct: null,
          memoryPct: null,
          encoderPct: null,
          decoderPct: null,
          jpegPct: null,
          ofaPct: null,
        },
        memory: {
          totalBytes: null,
          usedBytes: null,
          freeBytes: null,
          usagePct: null,
          integrated: false,
          memoryPool: null,
          dedicatedTotalBytes: null,
          dedicatedUsedBytes: null,
          dedicatedSystemBytes: null,
          sharedTotalBytes: null,
          sharedUsedBytes: null,
          adapterRamBytesReported: finite(vc.adapterRamBytes),
        },
        io: {
          memoryUtilPct: null,
          pcieRxBps: null,
          pcieTxBps: null,
          pcieGenCurrent: null,
          pcieGenMax: null,
          pcieWidthCurrent: null,
          pcieWidthMax: null,
        },
        load: { processCount: null, processMemoryBytes: null, processes: [] },
        temperatureC: null,
        memoryTemperatureC: null,
        powerDrawW: null,
        powerLimitW: null,
        fanPct: null,
        pstate: null,
        computeMode: null,
        recoveryAction: null,
        clockGraphicsMHz: null,
        clockGraphicsMaxMHz: null,
        clockMemoryMHz: null,
        clockMemoryMaxMHz: null,
      })
    }
  }
  return gpus
}

export function normalizeWindowsInventory(raw) {
  const source = asObject(raw)
  let smbios = null
  if (typeof source.smbiosBase64 === 'string' && source.smbiosBase64) {
    try {
      smbios = parseSmbios(source.smbiosBase64)
    } catch {
      smbios = null
    }
  }
  const src = smbios ? applySmbiosToInventory(source, smbios) : source
  const osRaw = asObject(src.os)
  const computerRaw = asObject(src.computer)
  const enclosureRaw = asObject(src.enclosure)
  const cpuRaw = asObject(src.cpu)
  const boardRaw = asObject(src.baseBoard)
  const biosRaw = asObject(src.bios)
  const errors = asArray(src.errors)
    .map((item) => text(item))
    .filter(Boolean)

  const processors = asArray(cpuRaw.processors).map((item) => {
    const p = asObject(item)
    return {
      name: text(p.name),
      manufacturer: text(p.manufacturer),
      description: text(p.description),
      socket: text(p.socket),
      physicalCores: finite(p.physicalCores),
      logicalProcessors: finite(p.logicalProcessors),
      maxClockMHz: finite(p.maxClockMHz),
      currentClockMHz: finite(p.currentClockMHz),
      l2CacheKB: finite(p.l2CacheKB),
      l3CacheKB: finite(p.l3CacheKB),
      architectureCode: finite(p.architecture),
      architecture: cpuArchitectureLabel(p.architecture),
      virtualizationFirmwareEnabled:
        typeof p.virtualizationFirmwareEnabled === 'boolean'
          ? p.virtualizationFirmwareEnabled
          : null,
    }
  })
  const cpu = {
    name: text(cpuRaw.name),
    manufacturer: text(cpuRaw.manufacturer),
    description: text(cpuRaw.description),
    sockets: finite(cpuRaw.sockets) ?? processors.length,
    physicalCores: finite(cpuRaw.physicalCores) ?? 0,
    logicalProcessors: finite(cpuRaw.logicalProcessors) ?? 0,
    maxClockMHz: finite(cpuRaw.maxClockMHz),
    currentClockMHz: processors[0]?.currentClockMHz ?? null,
    l2CacheKB: finite(cpuRaw.l2CacheKB),
    l3CacheKB: finite(cpuRaw.l3CacheKB),
    architectureCode: finite(cpuRaw.architectureCode),
    architecture: cpuArchitectureLabel(cpuRaw.architectureCode),
    virtualizationFirmwareEnabled:
      typeof cpuRaw.virtualizationFirmwareEnabled === 'boolean'
        ? cpuRaw.virtualizationFirmwareEnabled
        : null,
    processors,
  }

  const memoryModules = asArray(src.memoryModules).map((item) => {
    const m = asObject(item)
    const typeCode = finite(m.smbiosMemoryTypeCode) ?? finite(m.memoryTypeCode)
    return {
      bank: text(m.bank),
      locator: text(m.locator),
      manufacturer: text(m.manufacturer),
      partNumber: text(m.partNumber),
      serial: text(m.serial),
      capacityBytes: finite(m.capacityBytes),
      speedMHz: finite(m.speedMHz),
      configuredClockSpeedMHz: finite(m.configuredClockSpeedMHz),
      typeCode,
      type: memoryTypeLabel(typeCode),
      formFactorCode: finite(m.formFactorCode),
      formFactor: formFactorLabel(m.formFactorCode),
      dataWidthBits: finite(m.dataWidthBits),
      totalWidthBits: finite(m.totalWidthBits),
    }
  })
  const moduleTotal = memoryModules.reduce((sum, m) => sum + (m.capacityBytes || 0), 0)
  const memory = {
    totalBytes: finite(computerRaw.totalPhysicalMemoryBytes) ?? (moduleTotal > 0 ? moduleTotal : null),
    moduleCount: memoryModules.length,
    populatedSlots: memoryModules.filter((m) => (m.capacityBytes || 0) > 0).length,
    modules: memoryModules,
  }

  const videoControllers = asArray(src.videoControllers).map((item) => {
    const v = asObject(item)
    const physical = v.physical === true
    return {
      name: text(v.name),
      vendor: text(v.vendor),
      driverVersion: text(v.driverVersion),
      driverDate: text(v.driverDate),
      adapterRamBytes: finite(v.adapterRamBytes),
      pnpDeviceId: text(v.pnpDeviceId),
      status: text(v.status),
      videoProcessor: text(v.videoProcessor),
      currentHorizontalResolution: finite(v.currentHorizontalResolution),
      currentVerticalResolution: finite(v.currentVerticalResolution),
      currentRefreshRate: finite(v.currentRefreshRate),
      physical,
      virtual: !physical,
    }
  })
  const rawDxgi = asArray(src.dxgiAdapters)
  const selectedDxgi = selectDxgiAdapters(rawDxgi)
  const gpus = selectedDxgi.map((adapter, index) => {
    const vendor = gpuVendorInfo(adapter.vendorId)
    const vc = findVideoController(videoControllers, adapter.name)
    const dedicated = adapter.dedicatedVideoMemoryBytes
    const shared = adapter.sharedSystemMemoryBytes
    const integrated = shared > 0 && (dedicated <= INTEGRATED_DEDICATED_LIMIT || vendor.id === 'intel')
    return {
      index,
      name: adapter.name,
      vendor: vendor.id,
      vendorName: vendor.name,
      vendorId: adapter.vendorId,
      deviceId: adapter.deviceId,
      source: 'dxgi',
      luid: adapter.luid,
      pnpDeviceId: vc?.pnpDeviceId || null,
      driverVersion: vc?.driverVersion || null,
      driverDate: vc?.driverDate || null,
      integrated,
      memory: {
        dedicatedTotalBytes: dedicated,
        sharedLimitBytes: shared,
        totalBytes: dedicated + shared,
        integrated,
        memoryPool: integrated ? 'dedicated+shared' : 'dedicated',
      },
    }
  })
  if (!gpus.length) {
    for (const vc of videoControllers) {
      if (vc.virtual) continue
      const vendorText = `${vc.vendor || ''} ${vc.name || ''}`
      const vendor = /nvidia/i.test(vendorText)
        ? 'nvidia'
        : /amd|radeon|advanced micro devices/i.test(vendorText)
          ? 'amd'
          : /intel/i.test(vendorText)
            ? 'intel'
            : 'unknown'
      gpus.push({
        index: gpus.length,
        name: vc.name,
        vendor,
        vendorName: vendor === 'unknown' ? vc.vendor || 'Unknown' : vendor.toUpperCase(),
        source: 'windows-video-controller',
        luid: null,
        pnpDeviceId: vc.pnpDeviceId,
        driverVersion: vc.driverVersion,
        driverDate: vc.driverDate,
        integrated: false,
        memory: { dedicatedTotalBytes: null, sharedLimitBytes: null, totalBytes: null },
      })
    }
  }

  const disks = asArray(src.disks).map((item) => {
    const d = asObject(item)
    const index = finite(d.index) ?? 0
    const mounts = asArray(d.mounts).map((m) => {
      const mount = asObject(m)
      return {
        device: text(mount.device),
        mountPoint: text(mount.mountPoint),
        fsType: text(mount.fsType),
        volumeName: text(mount.volumeName),
      }
    })
    return {
      index,
      name: text(d.name) || `disk${index}`,
      model: text(d.model),
      serial: text(d.serial),
      firmware: text(d.firmware),
      busType: text(d.busType),
      mediaType: text(d.mediaType),
      type: text(d.type) || 'disk',
      rotational: typeof d.rotational === 'boolean' ? d.rotational : null,
      sizeBytes: finite(d.sizeBytes),
      health: text(d.health),
      healthStatus: text(d.healthStatus),
      operationalStatus: text(d.operationalStatus),
      temperatureC: finite(d.temperatureC),
      reliability: asObject(d.reliability),
      mounts,
    }
  }).sort((a, b) => a.index - b.index)

  const networkAdapters = asArray(src.networkAdapters).map((item) => {
    const n = asObject(item)
    const state = text(n.state) || 'unknown'
    const carrier = finite(n.carrier)
    return {
      name: text(n.name),
      description: text(n.description),
      driverDescription: text(n.driverDescription),
      driverVersion: text(n.driverVersion),
      mac: normalizeMac(n.mac),
      status: text(n.status),
      state,
      carrier: carrier === 0 || carrier === 1 ? carrier : null,
      speedMbps: finite(n.speedMbps) ?? parseLinkSpeedMbps(n.linkSpeedText),
      linkSpeedText: text(n.linkSpeedText),
      mtu: finite(n.mtu),
      ifIndex: finite(n.ifIndex),
      virtual: n.virtual === true,
      hidden: n.hidden === true,
      pnpDeviceId: text(n.pnpDeviceId),
      mediaType: text(n.mediaType),
      physicalMediaType: text(n.physicalMediaType),
    }
  })

  return {
    available: true,
    platform: 'win32',
    collectedAt: finite(src.collectedAt),
    os: {
      caption: text(osRaw.caption),
      version: text(osRaw.version),
      build: text(osRaw.build),
      architecture: text(osRaw.architecture),
      installDate: text(osRaw.installDate),
      lastBootUpTime: text(osRaw.lastBootUpTime),
      totalVisibleMemoryBytes: finite(osRaw.totalVisibleMemoryBytes),
      freePhysicalMemoryBytes: finite(osRaw.freePhysicalMemoryBytes),
      totalVirtualMemoryBytes: finite(osRaw.totalVirtualMemoryBytes),
      freeVirtualMemoryBytes: finite(osRaw.freeVirtualMemoryBytes),
    },
    system: {
      manufacturer: text(computerRaw.manufacturer),
      model: text(computerRaw.model),
      systemFamily: text(computerRaw.systemFamily),
      serialNumber: text(enclosureRaw.serialNumber),
      chassisTypes: asArray(enclosureRaw.chassisTypes)
        .map((code) => finite(code))
        .filter((code) => code != null),
      chassis: chassisTypeLabel(asArray(enclosureRaw.chassisTypes)[0]),
    },
    cpu,
    motherboard: {
      manufacturer: text(boardRaw.manufacturer),
      product: text(boardRaw.product),
      version: text(boardRaw.version),
      serialNumber: text(boardRaw.serialNumber),
    },
    bios: {
      manufacturer: text(biosRaw.manufacturer),
      smbiosVersion: text(biosRaw.smbiosVersion),
      version: text(biosRaw.version),
      releaseDate: text(biosRaw.releaseDate),
    },
    memory,
    memoryModules: memory.modules,
    gpus,
    videoControllers,
    disks,
    networkAdapters,
    errors,
  }
}

export function readWindowsCpuStats(cpus = os.cpus()) {
  const list = Array.isArray(cpus) ? cpus : []
  if (!list.length) return null
  const agg = {
    user: 0,
    nice: 0,
    system: 0,
    idle: 0,
    iowait: 0,
    irq: 0,
    softirq: 0,
    steal: 0,
    total: 0,
  }
  const cores = []
  for (let i = 0; i < list.length; i += 1) {
    const times = asObject(list[i]?.times)
    const rec = {
      user: finite(times.user) ?? 0,
      nice: finite(times.nice) ?? 0,
      system: finite(times.sys) ?? 0,
      idle: finite(times.idle) ?? 0,
      iowait: 0,
      irq: finite(times.irq) ?? 0,
      softirq: 0,
      steal: 0,
    }
    rec.total = rec.user + rec.nice + rec.system + rec.idle + rec.iowait + rec.irq + rec.softirq + rec.steal
    cores.push({ id: i, ...rec })
    for (const key of ['user', 'nice', 'system', 'idle', 'iowait', 'irq', 'softirq', 'steal', 'total']) {
      agg[key] += rec[key]
    }
  }
  return { agg, cores }
}

export function readWindowsCpuFreqMHz(cpus = os.cpus()) {
  const speeds = (Array.isArray(cpus) ? cpus : [])
    .map((cpu) => finite(cpu?.speed))
    .filter((speed) => speed != null && speed > 0)
  if (!speeds.length) return null
  return round(speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length, 0)
}

function collectWindowsNetworkAddresses(interfaces = os.networkInterfaces()) {
  const out = new Map()
  for (const [name, list] of Object.entries(asObject(interfaces))) {
    const addresses = []
    for (const item of asArray(list)) {
      if (!item || item.internal) continue
      addresses.push({ family: item.family, address: item.address })
      if (addresses.length >= 6) break
    }
    out.set(name, addresses)
  }
  return out
}

function readMountUsage(mountPoint) {
  try {
    const s = statfsSync(mountPoint)
    const bsize = finite(s.bsize)
    const blocks = finite(s.blocks)
    const bfree = finite(s.bfree)
    const bavail = finite(s.bavail)
    if (bsize == null || blocks == null || bfree == null) return null
    const totalBytes = blocks * bsize
    const usedBytes = Math.max(0, (blocks - bfree) * bsize)
    const availBytes = bavail != null ? Math.max(0, bavail * bsize) : Math.max(0, totalBytes - usedBytes)
    const denom = usedBytes + availBytes
    return {
      totalBytes,
      usedBytes,
      availBytes,
      usagePct: denom > 0 ? round((usedBytes / denom) * 100, 1) : null,
    }
  } catch {
    return null
  }
}

export function normalizeMountPoint(value) {
  let s = text(value)
  if (!s) return null
  s = s.replace(/\//g, '\\').toUpperCase()
  if (/^[A-Z]:$/.test(s)) return `${s}\\`
  if (/^[A-Z]:\\+$/.test(s)) return `${s.slice(0, 2)}\\`
  if (/^[A-Z]:\\/.test(s)) return s.replace(/\\+$/, '')
  return s.replace(/\\+$/, '')
}

export function selectWindowsMounts(hardware, cfg = {}) {
  const all = []
  for (const disk of asArray(hardware?.disks)) {
    for (const mount of asArray(disk.mounts)) {
      if (!mount.mountPoint) continue
      all.push({ disk, mount })
    }
  }
  if (!Array.isArray(cfg.mounts)) return all
  const wanted = new Set(cfg.mounts.map(normalizeMountPoint).filter(Boolean))
  return all.filter(({ mount }) => wanted.has(normalizeMountPoint(mount.mountPoint)))
}

export function selectWindowsNetNames(details, cfg = {}) {
  const names = [...details.keys()]
  const isLoopback = (name) => /^loopback/i.test(name) || name === 'lo'
  if (Array.isArray(cfg.interfaces)) {
    const wanted = new Set(cfg.interfaces)
    return names.filter((name) => wanted.has(name))
  }
  if (cfg.includeVirtualInterfaces) {
    return names.filter((name) => !isLoopback(name))
  }
  const physical = names.filter((name) => !isLoopback(name) && details.get(name)?.virtual !== true)
  const connected = physical.filter((name) => {
    const info = details.get(name) || {}
    return info.state === 'up' || info.carrier === 1
  })
  // Keep disconnected hardware in the inventory, but only alarm on it by
  // default when no physical adapter is connected (or when listed explicitly).
  return connected.length ? connected : physical
}

export function computeWindowsDiskIo(sample) {
  const out = new Map()
  for (const raw of asArray(asObject(sample).diskPerf)) {
    const p = asObject(raw)
    const index = finite(p.index)
    if (index == null) continue
    const name = `disk${index}`
    const readIops = finite(p.readIops)
    const writeIops = finite(p.writeIops)
    const readAwaitMs = finite(p.readAwaitMs)
    const writeAwaitMs = finite(p.writeAwaitMs)
    let awaitMs = null
    if (readAwaitMs != null || writeAwaitMs != null) {
      const r = readIops ?? 0
      const w = writeIops ?? 0
      const ops = r + w
      awaitMs =
        ops > 0
          ? round((r * (readAwaitMs ?? 0) + w * (writeAwaitMs ?? 0)) / ops, 2)
          : 0
    }
    out.set(name, {
      readBps: finite(p.readBps),
      writeBps: finite(p.writeBps),
      readIops,
      writeIops,
      awaitMs,
      utilPct: finite(p.utilPct),
      inflight: finite(p.queueLength),
    })
  }
  return out
}

export function buildWindowsRaw({
  now = Date.now(),
  sample,
  hardware,
  rawInventory,
  dxgiAdapters = rawInventory?.dxgiAdapters || [],
  config = {},
  cpus = os.cpus(),
  interfaces = os.networkInterfaces(),
  memory = { total: os.totalmem(), free: os.freemem() },
  uptimeSec = os.uptime(),
} = {}) {
  const sampleObj = asObject(sample)
  const hardwareObj = asObject(hardware)
  const memoryPerf = asObject(sampleObj.memoryPerf)
  const totalBytes = finite(memory?.total) ?? 0
  const nodeAvailableBytes = finite(memory?.free) ?? 0
  const availableBytes = finite(memoryPerf.availableBytes) ?? nodeAvailableBytes
  const freeBytes = finite(memoryPerf.freeAndZeroPageListBytes) ?? nodeAvailableBytes
  const meminfo = {
    Windows: true,
    MemTotal: totalBytes,
    MemAvailable: availableBytes,
    MemFree: freeBytes,
    MemCached: finite(memoryPerf.cacheBytes),
    Cached: finite(memoryPerf.cacheBytes) ?? 0,
    SReclaimable: 0,
    Shmem: 0,
    Buffers: 0,
    CommitLimitBytes: finite(memoryPerf.commitLimitBytes),
    CommittedBytes: finite(memoryPerf.committedBytes),
    StandbyCacheBytes: finite(memoryPerf.standbyCacheBytes),
    ModifiedPageListBytes: finite(memoryPerf.modifiedPageListBytes),
    FreeAndZeroPageListBytes: finite(memoryPerf.freeAndZeroPageListBytes),
  }

  const dh = asObject(hardwareObj)
  const rawDisks = asArray(dh.disks).map((disk) => ({
    ...disk,
    devicePath: null,
  }))
  const mounts = []
  for (const { disk, mount } of selectWindowsMounts(dh, config)) {
    const usage = readMountUsage(mount.mountPoint)
    if (!usage) continue
    mounts.push({
      parent: disk.name,
      device: mount.device,
      mountPoint: mount.mountPoint,
      fsType: mount.fsType,
      ...usage,
    })
  }

  const netDetails = new Map()
  for (const adapter of asArray(dh.networkAdapters)) {
    if (!adapter.name) continue
    netDetails.set(adapter.name, { ...adapter })
  }
  const netdev = new Map()
  for (const raw of asArray(sampleObj.netStats)) {
    const s = asObject(raw)
    const name = text(s.name)
    if (!name) continue
    netdev.set(name, {
      rxBytes: finite(s.rxBytes),
      txBytes: finite(s.txBytes),
      rxPackets: finite(s.rxPackets),
      txPackets: finite(s.txPackets),
      rxErrors: finite(s.rxErrors) ?? 0,
      txErrors: finite(s.txErrors) ?? 0,
      rxDrops: finite(s.rxDrops) ?? 0,
      txDrops: finite(s.txDrops) ?? 0,
    })
  }
  const netNames = selectWindowsNetNames(netDetails, config)
  const netAddrs = collectWindowsNetworkAddresses(interfaces)
  const hwmonTemps = asArray(sampleObj.thermal)
    .map((raw) => {
      const t = asObject(raw)
      const valueC = finite(t.valueC)
      if (valueC == null) return null
      return {
        chip: text(t.chip) || 'windows-thermal-zone',
        label: text(t.label) || 'Thermal zone',
        valueC,
        devicePath: null,
      }
    })
    .filter(Boolean)

  return {
    platform: 'win32',
    time: now,
    cpu: readWindowsCpuStats(cpus),
    freqMHz: readWindowsCpuFreqMHz(cpus),
    load: null,
    meminfo,
    vmstat: null,
    psi: { cpu: null, memory: null, io: null },
    hwmonTemps,
    disks: rawDisks,
    mounts,
    diskstats: new Map(),
    diskIo: computeWindowsDiskIo(sampleObj),
    netdev,
    netNames,
    netDetails,
    netAddrs,
    gpus: buildGenericGpus(dxgiAdapters, sampleObj, dh.videoControllers),
    windowsErrors: asArray(sampleObj.errors)
      .map((item) => text(item))
      .filter(Boolean),
    hardware: dh,
    uptimeSec: Math.round(finite(uptimeSec) ?? 0),
  }
}

export function defaultWindowsPowerShell(env = process.env) {
  const root = env.SystemRoot || env.windir || 'C:\\Windows'
  const full = path.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return existsSync(full) ? full : 'powershell.exe'
}

export class WindowsCollector {
  constructor(config = {}, options = {}) {
    this.config = config || {}
    this.scriptPath =
      options.scriptPath || fileURLToPath(new URL('./windows-collector.ps1', import.meta.url))
    this.spawnImpl = options.spawnImpl || spawn
    this.timeoutMs = options.timeoutMs ?? 20000
    this.child = null
    this.stopped = true
    this.stdoutBuffer = ''
    this.stderrBuffer = ''
    this.rawInventory = null
    this.hardware = null
    this.dxgiAdapters = []
    this.rawSample = null
    this.sampleSeq = 0
    this.consumedSeq = 0
    this.waiters = []
    this.lastError = null
  }

  ensureProcess() {
    if (this.child && !this.child.killed) return
    this.stopped = false
    this.stdoutBuffer = ''
    this.stderrBuffer = ''
    const command =
      text(this.config.windowsPowerShellCommand) || defaultWindowsPowerShell()
    const args = [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      this.scriptPath,
      '-IntervalMs',
      String(this.config.intervalMs ?? 2000),
      '-InventoryIntervalMs',
      String(this.config.inventoryIntervalMs ?? 60000),
    ]
    let child
    try {
      child = this.spawnImpl(command, args, {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: process.env,
      })
    } catch (error) {
      this.fail(new Error(`Unable to start Windows PowerShell collector: ${error?.message || error}`))
      return
    }
    this.child = child
    if (child.stdout) {
      child.stdout.setEncoding?.('utf8')
      child.stdout.on('data', (chunk) => this.handleStdout(chunk))
    }
    if (child.stderr) {
      child.stderr.setEncoding?.('utf8')
      child.stderr.on('data', (chunk) => {
        this.stderrBuffer = (this.stderrBuffer + String(chunk)).slice(-4000)
      })
    }
    child.on('error', (error) => {
      if (this.child === child) this.child = null
      if (!this.stopped) {
        this.fail(new Error(`Windows PowerShell collector error: ${error?.message || error}`))
      }
    })
    child.on('exit', (code, signal) => {
      if (this.child === child) this.child = null
      if (this.stopped) return
      const tail = text(this.stderrBuffer)?.slice(-500) || ''
      this.fail(
        new Error(
          `Windows PowerShell collector exited (${code ?? signal ?? 'unknown'})${tail ? `: ${tail}` : ''}`,
        ),
      )
    })
  }

  handleStdout(chunk) {
    this.stdoutBuffer += String(chunk)
    let newline
    while ((newline = this.stdoutBuffer.indexOf('\n')) >= 0) {
      const line = this.stdoutBuffer.slice(0, newline).replace(/\r$/, '')
      this.stdoutBuffer = this.stdoutBuffer.slice(newline + 1)
      const message = parseCollectorMessage(line)
      if (!message) continue
      if (message.type === 'inventory') {
        this.handleInventory(message.data)
      } else if (message.type === 'sample') {
        this.handleSample(message.data)
      }
    }
  }

  handleInventory(data) {
    try {
      this.rawInventory = asObject(data)
      this.dxgiAdapters = asArray(this.rawInventory.dxgiAdapters)
      this.hardware = normalizeWindowsInventory(this.rawInventory)
      this.lastError = null
    } catch (error) {
      this.fail(new Error(`Invalid Windows inventory payload: ${error?.message || error}`))
    }
  }

  handleSample(data) {
    this.rawSample = asObject(data)
    this.sampleSeq += 1
    const waiters = this.waiters.splice(0)
    for (const waiter of waiters) {
      clearTimeout(waiter.timer)
      waiter.resolve()
    }
  }

  fail(error) {
    this.lastError = error
    const waiters = this.waiters.splice(0)
    for (const waiter of waiters) {
      clearTimeout(waiter.timer)
      waiter.reject(error)
    }
  }

  waitForSample() {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const index = this.waiters.findIndex((waiter) => waiter.timer === timer)
        if (index >= 0) this.waiters.splice(index, 1)
        const error = new Error(`Windows hardware collector timed out after ${this.timeoutMs} ms`)
        error.code = 'collector-timeout'
        reject(error)
      }, this.timeoutMs)
      if (typeof timer.unref === 'function') timer.unref()
      this.waiters.push({ resolve, reject, timer })
    })
  }

  async nextRaw(now = Date.now()) {
    this.ensureProcess()
    if (this.consumedSeq >= this.sampleSeq) {
      try {
        await this.waitForSample()
      } catch (error) {
        if (error?.code === 'collector-timeout') this.killChild()
        throw error
      }
    }
    if (!this.hardware || !this.rawInventory || !this.rawSample) {
      throw new Error('Windows hardware collector has not produced a complete sample yet')
    }
    this.consumedSeq = this.sampleSeq
    return buildWindowsRaw({
      now,
      sample: this.rawSample,
      hardware: this.hardware,
      rawInventory: this.rawInventory,
      dxgiAdapters: this.dxgiAdapters,
      config: this.config,
    })
  }

  killChild() {
    const child = this.child
    this.child = null
    if (!child) return
    try {
      child.kill()
    } catch {
      // Process already exited.
    }
  }

  stop() {
    this.stopped = true
    this.killChild()
    const waiters = this.waiters.splice(0)
    for (const waiter of waiters) {
      clearTimeout(waiter.timer)
      const error = new Error('Windows hardware collector stopped')
      error.code = 'collector-stopped'
      waiter.reject(error)
    }
  }
}

export const internals = {
  MIB,
  GIB,
  INTEGRATED_DEDICATED_LIMIT,
  findVideoController,
  sumEngineKinds,
  normalizeDxgiEntry,
  readMountUsage,
}
