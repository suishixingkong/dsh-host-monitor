import test from 'node:test'
import assert from 'node:assert/strict'
import { applySmbiosToInventory, parseSmbios } from '../lib/smbios.js'
import { buildSmbiosFixture } from '../test-support/smbios-fixture.js'

test('SMBIOS parser reads BIOS, board, chassis, CPU/cache and populated DIMMs', () => {
  const raw = buildSmbiosFixture()
  const parsed = parseSmbios(raw)
  assert.ok(parsed)
  assert.equal(parsed.header.version, '3.0')
  assert.equal(parsed.bios.manufacturer, 'Fixture BIOS Vendor')
  assert.equal(parsed.bios.version, '2.7.1')
  assert.equal(parsed.bios.releaseDate, '01/02/2025')
  assert.equal(parsed.system.manufacturer, 'Fixture OEM')
  assert.equal(parsed.system.product, 'Fixture Station')
  assert.equal(parsed.system.serialNumber, 'SYS-123')
  assert.equal(parsed.system.family, 'Fixture Family')
  assert.equal(parsed.baseBoard.manufacturer, 'Fixture Board Co')
  assert.equal(parsed.baseBoard.product, 'BOARD-X')
  assert.equal(parsed.baseBoard.serialNumber, 'BOARD-SERIAL')
  assert.deepEqual(parsed.enclosure.chassisTypes, [3])
  assert.equal(parsed.enclosure.serialNumber, 'CHASSIS-SERIAL')

  assert.equal(parsed.processors.length, 1)
  const cpu = parsed.processors[0]
  assert.equal(cpu.socket, 'SOCKET 0')
  assert.equal(cpu.manufacturer, 'GenuineIntel')
  assert.equal(cpu.coreCount, 8)
  assert.equal(cpu.threadCount, 16)
  assert.equal(cpu.maxClockMHz, 4000)
  assert.equal(cpu.currentClockMHz, 2500)
  assert.equal(cpu.l2CacheKb, 2048)
  assert.equal(cpu.l3CacheKb, 9216)

  // The 0xFFFE/unknown-size slot must be skipped.
  assert.equal(parsed.memoryDevices.length, 2)
  const module = parsed.memoryDevices[0]
  assert.equal(module.locator, 'DIMM_A1')
  assert.equal(module.bank, 'BANK 0')
  assert.equal(module.manufacturer, 'FixtureMem')
  assert.equal(module.partNumber, 'PART-16G')
  assert.equal(module.serial, 'SN-1')
  assert.equal(module.capacityBytes, 16 * 1024 ** 3)
  assert.equal(module.speedMHz, 3200)
  assert.equal(module.configuredClockSpeedMHz, 2933)
  assert.equal(module.smbiosMemoryTypeCode, 26)
  assert.equal(module.formFactorCode, 8)
  assert.equal(module.dataWidthBits, 72)
})

test('SMBIOS enrichment fills WMI-free CPU, board, chassis and DIMM inventory without overwriting good fields', () => {
  const parsed = parseSmbios(buildSmbiosFixture().toString('base64'))
  const raw = {
    os: { architecture: '64-bit' },
    computer: { manufacturer: 'Registry OEM', model: null, totalPhysicalMemoryBytes: null },
    enclosure: { serialNumber: null, chassisTypes: [0] },
    cpu: {
      name: 'Registry CPU Name',
      manufacturer: 'Intel',
      sockets: null,
      physicalCores: null,
      logicalProcessors: 16,
      maxClockMHz: null,
      currentClockMHz: 2499,
      l2CacheKB: null,
      l3CacheKB: null,
      architectureCode: null,
      processors: [
        {
          name: 'Registry CPU Name',
          manufacturer: 'Intel',
          currentClockMHz: 2499,
        },
      ],
    },
    baseBoard: { manufacturer: 'PANSHI', product: null, version: null, serialNumber: null },
    bios: { manufacturer: 'Registry BIOS', version: null, smbiosVersion: null, releaseDate: null },
    memoryModules: [],
  }
  const out = applySmbiosToInventory(raw, parsed)
  assert.equal(out.computer.manufacturer, 'Registry OEM')
  assert.equal(out.computer.model, 'Fixture Station')
  assert.equal(out.computer.totalPhysicalMemoryBytes, 32 * 1024 ** 3)
  assert.deepEqual(out.enclosure.chassisTypes, [3])
  assert.equal(out.enclosure.serialNumber, 'CHASSIS-SERIAL')
  assert.equal(out.baseBoard.manufacturer, 'PANSHI')
  assert.equal(out.baseBoard.product, 'BOARD-X')
  assert.equal(out.baseBoard.serialNumber, 'BOARD-SERIAL')
  assert.equal(out.bios.manufacturer, 'Registry BIOS')
  assert.equal(out.bios.version, '2.7.1')
  assert.equal(out.bios.smbiosVersion, '2.7.1')

  assert.equal(out.cpu.name, 'Registry CPU Name')
  assert.equal(out.cpu.sockets, 1)
  assert.equal(out.cpu.physicalCores, 8)
  assert.equal(out.cpu.logicalProcessors, 16)
  assert.equal(out.cpu.maxClockMHz, 4000)
  assert.equal(out.cpu.currentClockMHz, 2499)
  assert.equal(out.cpu.l2CacheKB, 2048)
  assert.equal(out.cpu.l3CacheKB, 9216)
  assert.equal(out.cpu.architectureCode, 9)
  assert.equal(out.cpu.processors.length, 1)
  assert.equal(out.cpu.processors[0].socket, 'SOCKET 0')
  assert.equal(out.cpu.processors[0].physicalCores, 8)
  assert.equal(out.cpu.processors[0].currentClockMHz, 2499)
  assert.equal(out.memoryModules.length, 2)
  assert.equal(out.memoryModules[0].locator, 'DIMM_A1')
  assert.equal(out.memoryModules[1].locator, 'DIMM_B1')
})

test('SMBIOS parser tolerates invalid or empty input', () => {
  assert.equal(parseSmbios(''), null)
  assert.equal(parseSmbios(Buffer.from([0, 1, 2])), null)
  assert.equal(parseSmbios(null), null)
  assert.equal(parseSmbios('not-base64-but-a-string'), null)
  assert.equal(parseSmbios(Buffer.alloc(64)), null)
  assert.equal(applySmbiosToInventory({}, null).cpu, undefined)
})
