// Builds a small but realistic RawSMBIOSData blob (SMBIOS 3.0) for tests.

function structure(type, handle, body, strings = []) {
  const bytes = Buffer.alloc(4 + body.length)
  bytes[0] = type
  bytes[1] = bytes.length
  bytes.writeUInt16LE(handle, 2)
  Buffer.from(body).copy(bytes, 4)
  const table = strings.length ? Buffer.from(`${strings.join('\0')}\0\0`, 'latin1') : Buffer.from([0, 0])
  return Buffer.concat([bytes, table])
}

function memoryDevice(handle, { rawSize, locator, bank, manufacturer, partNumber, serial, strings }) {
  const body = Buffer.alloc(0x28 - 4)
  body.writeUInt16LE(0x0056, 0)
  body.writeUInt16LE(0xfffe, 2)
  body.writeUInt16LE(72, 4)
  body.writeUInt16LE(72, 6)
  body.writeUInt16LE(rawSize, 8)
  body[0x0a] = 9 // DIMM (SMBIOS form factor 9)
  body[0x0c] = locator
  body[0x0d] = bank
  body[0x0e] = 26 // DDR4
  body.writeUInt16LE(128, 0x0f)
  body.writeUInt16LE(3200, 0x11)
  body[0x13] = manufacturer
  body[0x14] = serial
  body[0x16] = partNumber
  body[0x17] = 2
  body.writeUInt16LE(2933, 0x1c)
  return structure(17, handle, body, strings)
}

export function buildSmbiosFixture() {
  const parts = []

  const biosBody = Buffer.alloc(0x18 - 4)
  biosBody[0] = 1
  biosBody[1] = 2
  biosBody[4] = 3
  parts.push(
    structure(0, 0, biosBody, ['Fixture BIOS Vendor', '2.7.1', '01/02/2025']),
  )

  const systemBody = Buffer.alloc(0x1b - 4)
  for (let i = 0; i < 4; i += 1) systemBody[i] = i + 1
  systemBody[0x15] = 6
  systemBody[0x16] = 5
  parts.push(
    structure(1, 1, systemBody, [
      'Fixture OEM',
      'Fixture Station',
      'Rev 1',
      'SYS-123',
      'Fixture Family',
      'SKU-1',
    ]),
  )

  const boardBody = Buffer.alloc(0x0f - 4)
  for (let i = 0; i < 4; i += 1) boardBody[i] = i + 1
  parts.push(
    structure(2, 2, boardBody, ['Fixture Board Co', 'BOARD-X', 'A1', 'BOARD-SERIAL']),
  )

  const enclosureBody = Buffer.alloc(0x16 - 4)
  enclosureBody[0] = 1
  enclosureBody[1] = 3 // Desktop
  enclosureBody[2] = 2
  enclosureBody[3] = 3
  parts.push(
    structure(3, 3, enclosureBody, ['Fixture OEM', 'Rev2', 'CHASSIS-SERIAL']),
  )

  const cpuBody = Buffer.alloc(0x30 - 4)
  cpuBody[0] = 1
  cpuBody[3] = 2
  cpuBody[0x0c] = 3
  cpuBody.writeUInt16LE(100, 0x0e)
  cpuBody.writeUInt16LE(4000, 0x10)
  cpuBody.writeUInt16LE(2500, 0x12)
  cpuBody.writeUInt16LE(0x005f, 0x16)
  cpuBody.writeUInt16LE(0x0060, 0x18)
  cpuBody.writeUInt16LE(0x0061, 0x1a)
  cpuBody[0x1f] = 8
  cpuBody[0x20] = 8
  cpuBody[0x21] = 16
  parts.push(
    structure(4, 0x62, cpuBody, ['SOCKET 0', 'GenuineIntel', 'Fixture CPU @ 2.50GHz']),
  )

  for (const [handle, raw, name] of [
    [0x005f, 0x8040, 'L1 Cache'],
    [0x0060, 0x8020, 'L2 Cache'],
    [0x0061, 0x8090, 'L3 Cache'],
  ]) {
    const cacheBody = Buffer.alloc(0x13 - 4)
    cacheBody[0] = 1
    cacheBody.writeUInt16LE(0x0180, 1)
    cacheBody.writeUInt16LE(raw, 3)
    cacheBody.writeUInt16LE(raw, 5)
    parts.push(structure(7, handle, cacheBody, ['CPU Socket', name]))
  }

  parts.push(
    memoryDevice(0x005b, {
      rawSize: 0x4000,
      locator: 1,
      bank: 2,
      manufacturer: 3,
      partNumber: 4,
      serial: 5,
      strings: ['DIMM_A1', 'BANK 0', 'FixtureMem', 'PART-16G', 'SN-1'],
    }),
  )
  parts.push(
    memoryDevice(0x005c, {
      rawSize: 0x4000,
      locator: 1,
      bank: 2,
      manufacturer: 3,
      partNumber: 4,
      serial: 5,
      strings: ['DIMM_B1', 'BANK 1', 'FixtureMem', 'PART-16G', 'SN-2'],
    }),
  )
  parts.push(
    memoryDevice(0x005d, {
      rawSize: 0xfffe,
      locator: 1,
      bank: 2,
      manufacturer: 3,
      partNumber: 4,
      serial: 5,
      strings: ['NO DIMM', 'NO DIMM', 'NO DIMM', 'NO DIMM', null],
    }),
  )

  const table = Buffer.concat(parts)
  const header = Buffer.alloc(8)
  header[0] = 0
  header[1] = 3
  header[2] = 0
  header[3] = 0
  header.writeUInt32LE(table.length, 4)
  return Buffer.concat([header, table])
}
