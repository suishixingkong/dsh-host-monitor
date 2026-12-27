// Minimal, dependency-free SMBIOS structure-table parser.
// The Windows registry stores RawSMBIOSData (8-byte header + structures) at
// HKLM\SYSTEM\CurrentControlSet\Services\mssmbios\Data. The collector forwards
// that blob as base64 so Windows inventory can still be filled when the WMI
// repository is unavailable.

function asBytes(input) {
  if (Buffer.isBuffer(input)) return input
  if (input instanceof Uint8Array) return Buffer.from(input.buffer, input.byteOffset, input.byteLength)
  if (Array.isArray(input)) return Buffer.from(input)
  if (typeof input === 'string') {
    const clean = input.trim()
    if (!clean) return Buffer.alloc(0)
    try {
      return Buffer.from(clean, 'base64')
    } catch {
      return Buffer.alloc(0)
    }
  }
  return Buffer.alloc(0)
}

function u16(bytes, offset) {
  if (offset < 0 || offset + 2 > bytes.length) return null
  return bytes.readUInt16LE(offset)
}

function u32(bytes, offset) {
  if (offset < 0 || offset + 4 > bytes.length) return null
  return bytes.readUInt32LE(offset)
}

function u64(bytes, offset) {
  if (offset < 0 || offset + 8 > bytes.length) return null
  const value = bytes.readBigUInt64LE(offset)
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null
}

function trimmed(value) {
  if (value == null) return null
  const text = String(value).replace(/\0/g, '').trim()
  return text || null
}

function placeholder(value) {
  const text = trimmed(value)
  if (!text) return true
  return /^(default string|to be filled by o\.?e\.?m\.?|none|not specified|unknown|n\/a|system serial number|chassis serial number|base board serial number|xxxxxxxxxxxx)$/i.test(
    text,
  )
}

function serialText(value) {
  const text = trimmed(value)
  return !text || placeholder(text) ? null : text
}

function cacheSizeKb(raw) {
  if (raw == null || raw <= 0) return null
  return (raw & 0x8000) !== 0 ? (raw & 0x7fff) * 64 : raw
}

function memorySizeMb(raw, extendedMb) {
  if (extendedMb != null && extendedMb > 0) return extendedMb
  if (raw == null || raw === 0 || raw === 0xffff || raw === 0xfffe) return null
  if (raw === 0x7fff) return null
  if ((raw & 0x8000) !== 0) {
    const kb = raw & 0x7fff
    return kb > 0 ? kb / 1024 : null
  }
  return raw > 0 ? raw : null
}

/**
 * Parse a RawSMBIOSData blob or a raw structure table.
 * Returns null for invalid/empty input.
 */
export function parseSmbios(input) {
  const bytes = asBytes(input)
  if (bytes.length < 16) return null

  let offset = 0
  let header = null
  if (bytes.length >= 8) {
    const tableLength = u32(bytes, 4)
    const major = bytes[1]
    const minor = bytes[2]
    if (
      tableLength != null &&
      tableLength > 0 &&
      tableLength + 8 === bytes.length &&
      major >= 2 &&
      major <= 4 &&
      minor <= 9
    ) {
      header = {
        major,
        minor,
        revision: bytes[3],
        length: tableLength,
        version: `${major}.${minor}`,
      }
      offset = 8
    }
  }

  const result = {
    header,
    bios: null,
    system: null,
    baseBoard: null,
    enclosure: null,
    processors: [],
    caches: [],
    memoryArrays: [],
    memoryDevices: [],
  }
  const cacheByHandle = new Map()
  const processors = []
  const structures = []
  let guard = 0

  while (offset + 4 <= bytes.length && guard < 256) {
    guard += 1
    const type = bytes[offset]
    const length = bytes[offset + 1]
    const handle = u16(bytes, offset + 2)
    if (length < 4 || offset + length > bytes.length) break
    const data = bytes.subarray(offset, offset + length)

    let tableEnd = offset + length
    while (tableEnd + 1 < bytes.length && !(bytes[tableEnd] === 0 && bytes[tableEnd + 1] === 0)) {
      tableEnd += 1
    }
    if (tableEnd + 1 >= bytes.length) tableEnd = bytes.length
    const strings = []
    if (tableEnd > offset + length) {
      let start = offset + length
      // Include tableEnd: it is the NUL terminating the final string, while
      // tableEnd + 1 is the extra NUL terminating the whole string table.
      for (let i = offset + length; i <= tableEnd && i < bytes.length; i += 1) {
        if (bytes[i] === 0) {
          strings.push(bytes.subarray(start, i).toString('utf8'))
          start = i + 1
        }
      }
    }
    const nextOffset = Math.min(tableEnd + 2, bytes.length)
    const str = (index) => {
      if (!index || index < 1 || index > strings.length) return null
      return trimmed(strings[index - 1])
    }

    structures.push({ type, handle, length, data, strings })
    const iface = { type, handle, length, data, strings, str }

    if (type === 0 && length >= 0x12) {
      const biosMajor = length > 0x14 ? data[0x14] : null
      const biosMinor = length > 0x15 ? data[0x15] : null
      result.bios = {
        manufacturer: str(data[4]),
        version: str(data[5]),
        releaseDate: str(data[8]),
        majorRelease: biosMajor === 0xff ? null : biosMajor,
        minorRelease: biosMinor === 0xff ? null : biosMinor,
        characteristics: u64(data, 0x0a),
      }
    } else if (type === 1 && length >= 0x08) {
      result.system = {
        manufacturer: str(data[4]),
        product: str(data[5]),
        version: str(data[6]),
        serialNumber: serialText(str(data[7])),
        skuNumber: length > 0x19 ? str(data[0x19]) : null,
        family: length > 0x1a ? str(data[0x1a]) : null,
      }
    } else if (type === 2 && length >= 0x08) {
      result.baseBoard = {
        manufacturer: str(data[4]),
        product: str(data[5]),
        version: str(data[6]),
        serialNumber: serialText(str(data[7])),
      }
    } else if (type === 3 && length >= 0x08) {
      const chassisType = data[5] & 0x7f
      result.enclosure = {
        manufacturer: str(data[4]),
        chassisType: chassisType || null,
        chassisTypes: chassisType ? [chassisType] : [],
        version: str(data[6]),
        serialNumber: serialText(str(data[7])),
      }
    } else if (type === 4 && length >= 0x1a) {
      let coreCount = length > 0x23 ? data[0x23] : null
      let enabledCoreCount = length > 0x24 ? data[0x24] : null
      let threadCount = length > 0x25 ? data[0x25] : null
      if (coreCount === 0xff && length >= 0x2c) coreCount = u16(data, 0x2a)
      if (enabledCoreCount === 0xff && length >= 0x2e) enabledCoreCount = u16(data, 0x2c)
      if (threadCount === 0xff && length >= 0x30) threadCount = u16(data, 0x2e)
      const processor = {
        handle,
        socket: str(data[4]),
        manufacturer: str(data[7]),
        version: str(data[0x10]),
        maxClockMHz: u16(data, 0x14) || null,
        currentClockMHz: u16(data, 0x16) || null,
        externalClockMHz: u16(data, 0x12) || null,
        l1CacheHandle: u16(data, 0x1a),
        l2CacheHandle: u16(data, 0x1c),
        l3CacheHandle: u16(data, 0x1e),
        coreCount: coreCount && coreCount !== 0xff ? coreCount : null,
        enabledCoreCount: enabledCoreCount && enabledCoreCount !== 0xff ? enabledCoreCount : null,
        threadCount: threadCount && threadCount !== 0xff ? threadCount : null,
      }
      processors.push(processor)
      result.processors.push(processor)
    } else if (type === 7 && length >= 0x13) {
      const cache = {
        handle,
        socket: str(data[4]),
        level: data[5] & 0x7,
        installedSizeKb: cacheSizeKb(u16(data, 0x09)),
        maxSizeKb: cacheSizeKb(u16(data, 0x07)),
      }
      cacheByHandle.set(handle, cache)
      result.caches.push(cache)
    } else if (type === 16 && length >= 0x0f) {
      const capacityKb = u32(data, 0x07)
      const extended = u64(data, 0x0f)
      result.memoryArrays.push({
        handle,
        location: data[4],
        use: data[5],
        errorCorrection: data[6],
        maxCapacityBytes:
          capacityKb && capacityKb !== 0x80000000
            ? capacityKb * 1024
            : extended && extended !== 0
              ? extended
              : null,
      })
    } else if (type === 17 && length >= 0x15) {
      const rawSize = u16(data, 0x0c)
      const extendedMb = length >= 0x20 ? u32(data, 0x1c) : null
      const sizeMb = memorySizeMb(rawSize, extendedMb)
      if (sizeMb && sizeMb > 0) {
      const configuredSpeed = length >= 0x22 ? u16(data, 0x20) : null
      const memoryType = data[0x12] || null
      const smbiosFormFactor = data[0x0e] || null
      // Normalized output follows Win32_PhysicalMemory form-factor codes.
      const formFactorCode =
        smbiosFormFactor === 9 ? 8 : smbiosFormFactor === 12 ? 12 : smbiosFormFactor === 8 ? 6 : null
      const device = {
          handle,
          locator: str(data[0x10]),
          bank: str(data[0x11]),
          manufacturer: str(data[0x17]),
          partNumber: str(data[0x1a]),
          serial: serialText(str(data[0x18])),
          capacityBytes: Math.round(sizeMb * 1024 * 1024),
          speedMHz: u16(data, 0x15) || null,
          configuredClockSpeedMHz: configuredSpeed || null,
          smbiosMemoryTypeCode: memoryType,
          memoryTypeCode: memoryType,
        formFactorCode,
          dataWidthBits: u16(data, 0x0a) || null,
          totalWidthBits: u16(data, 0x08) || null,
          deviceSet: data[0x0f] || null,
          typeDetail: u16(data, 0x13),
        }
        result.memoryDevices.push(device)
      }
    }

    offset = nextOffset
  }

  for (const processor of result.processors) {
    processor.l1CacheKb = cacheByHandle.get(processor.l1CacheHandle)?.installedSizeKb ?? null
    processor.l2CacheKb = cacheByHandle.get(processor.l2CacheHandle)?.installedSizeKb ?? null
    processor.l3CacheKb = cacheByHandle.get(processor.l3CacheHandle)?.installedSizeKb ?? null
  }
  if (!result.bios && !result.system && !result.baseBoard && !result.processors.length) return null
  return result
}

function vendorName(value) {
  const s = trimmed(value)
  if (!s) return null
  if (/genuineintel|intel/i.test(s)) return 'Intel'
  if (/authenticamd|amd/i.test(s)) return 'AMD'
  return s
}

function inferCpuArchitecture(osArchitecture) {
  if (/arm64|aarch64/i.test(String(osArchitecture || ''))) return 12
  if (/64/.test(String(osArchitecture || ''))) return 9
  if (/32|x86/i.test(String(osArchitecture || ''))) return 0
  return null
}

/**
 * Enrich the raw Windows inventory (already populated from registry/registry
 * fallbacks) with SMBIOS details. Values are only filled when missing or when
 * SMBIOS has the more specific structure-level data (cores, cache, DIMMs).
 */
export function applySmbiosToInventory(inventory, parsed) {
  const out = inventory && typeof inventory === 'object' ? inventory : {}
  if (!parsed) return out

  const bios = out.bios && typeof out.bios === 'object' ? out.bios : {}
  if (parsed.bios) {
    bios.manufacturer = trimmed(bios.manufacturer) || parsed.bios.manufacturer || null
    bios.smbiosVersion = trimmed(bios.smbiosVersion) || parsed.bios.version || null
    bios.version = trimmed(bios.version) || parsed.bios.version || null
    bios.releaseDate = trimmed(bios.releaseDate) || parsed.bios.releaseDate || null
  }
  out.bios = bios

  const computer = out.computer && typeof out.computer === 'object' ? out.computer : {}
  if (parsed.system) {
    computer.manufacturer = trimmed(computer.manufacturer) || parsed.system.manufacturer || null
    computer.model = trimmed(computer.model) || parsed.system.product || null
    computer.systemFamily = trimmed(computer.systemFamily) || parsed.system.family || null
  }
  const modules = parsed.memoryDevices || []
  const moduleTotal = modules.reduce((sum, item) => sum + (item.capacityBytes || 0), 0)
  if (computer.totalPhysicalMemoryBytes == null && moduleTotal > 0) {
    computer.totalPhysicalMemoryBytes = moduleTotal
  }
  out.computer = computer

  const enclosure = out.enclosure && typeof out.enclosure === 'object' ? out.enclosure : {}
  if (parsed.enclosure) {
    enclosure.serialNumber = serialText(enclosure.serialNumber) || parsed.enclosure.serialNumber || null
    const existing = Array.isArray(enclosure.chassisTypes)
      ? enclosure.chassisTypes.map((code) => Number(code)).filter((code) => Number.isFinite(code) && code > 0)
      : []
    if (!existing.length && parsed.enclosure.chassisTypes?.length) {
      enclosure.chassisTypes = parsed.enclosure.chassisTypes.slice()
    } else if (existing.length) {
      enclosure.chassisTypes = existing
    }
  }
  out.enclosure = enclosure

  const baseBoard = out.baseBoard && typeof out.baseBoard === 'object' ? out.baseBoard : {}
  if (parsed.baseBoard) {
    baseBoard.manufacturer = trimmed(baseBoard.manufacturer) || parsed.baseBoard.manufacturer || null
    baseBoard.product = trimmed(baseBoard.product) || parsed.baseBoard.product || null
    baseBoard.version = trimmed(baseBoard.version) || parsed.baseBoard.version || null
    baseBoard.serialNumber = serialText(baseBoard.serialNumber) || parsed.baseBoard.serialNumber || null
  }
  out.baseBoard = baseBoard

  const cpuRaw = out.cpu && typeof out.cpu === 'object' ? out.cpu : {}
  const existingProcessors = Array.isArray(cpuRaw.processors) ? cpuRaw.processors : []
  if (parsed.processors.length) {
    const smbiosProcessors = parsed.processors.map((proc, index) => {
      const previous = existingProcessors[index] && typeof existingProcessors[index] === 'object' ? existingProcessors[index] : {}
      const cores = proc.coreCount ?? proc.enabledCoreCount ?? null
      return {
        ...previous,
        name: previous.name || proc.version || null,
        manufacturer: previous.manufacturer || vendorName(proc.manufacturer) || null,
        description: previous.description || proc.version || null,
        socket: previous.socket || proc.socket || null,
        physicalCores: previous.physicalCores ?? cores ?? null,
        logicalProcessors: previous.logicalProcessors ?? proc.threadCount ?? cores ?? null,
        maxClockMHz: previous.maxClockMHz ?? proc.maxClockMHz ?? null,
        currentClockMHz: previous.currentClockMHz ?? proc.currentClockMHz ?? null,
        l2CacheKB: previous.l2CacheKB ?? proc.l2CacheKb ?? null,
        l3CacheKB: previous.l3CacheKB ?? proc.l3CacheKb ?? null,
      }
    })
    const first = smbiosProcessors[0]
    const physicalCores = smbiosProcessors.reduce((sum, p) => sum + (Number(p.physicalCores) || 0), 0)
    const logicalProcessors = smbiosProcessors.reduce(
      (sum, p) => sum + (Number(p.logicalProcessors) || 0),
      0,
    )
    cpuRaw.name = trimmed(cpuRaw.name) || first.name || null
    cpuRaw.manufacturer = trimmed(cpuRaw.manufacturer) || first.manufacturer || null
    cpuRaw.description = trimmed(cpuRaw.description) || first.description || null
    if (!(Number(cpuRaw.sockets) > 0)) cpuRaw.sockets = smbiosProcessors.length
    if (!(Number(cpuRaw.physicalCores) > 0) && physicalCores > 0) cpuRaw.physicalCores = physicalCores
    if (!(Number(cpuRaw.logicalProcessors) > 0) && logicalProcessors > 0) {
      cpuRaw.logicalProcessors = logicalProcessors
    }
    cpuRaw.maxClockMHz = cpuRaw.maxClockMHz ?? first.maxClockMHz ?? null
    cpuRaw.l2CacheKB = cpuRaw.l2CacheKB ?? first.l2CacheKB ?? null
    cpuRaw.l3CacheKB = cpuRaw.l3CacheKB ?? first.l3CacheKB ?? null
    if (!cpuRaw.architectureCode && cpuRaw.architectureCode !== 0) {
      cpuRaw.architectureCode = inferCpuArchitecture(out.os?.architecture)
    }
    cpuRaw.processors = smbiosProcessors
  }
  out.cpu = cpuRaw

  if (modules.length) {
    const previous = Array.isArray(out.memoryModules) ? out.memoryModules : []
    if (!previous.length) out.memoryModules = modules
  }
  return out
}
