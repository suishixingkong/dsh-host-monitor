[CmdletBinding()]
param(
  [int]$IntervalMs = 2000,
  [int]$InventoryIntervalMs = 60000,
  [switch]$Once,
  [switch]$InventoryOnly
)

# Read-only Windows telemetry helper for dsh-host-monitor.
# Emits NDJSON on stdout: one "inventory" record, then "sample" records.
# No files are written and nothing is sent over the network.

$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
try {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
  $OutputEncoding = New-Object System.Text.UTF8Encoding($false)
} catch {}

$IntervalMs = [Math]::Max(500, [Math]::Min(60000, $IntervalMs))
$InventoryIntervalMs = [Math]::Max(5000, [Math]::Min(3600000, $InventoryIntervalMs))

$dxgiSource = @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class DshHostMonitorDxgi
{
    public sealed class AdapterInfo
    {
        public string Name;
        public uint VendorId;
        public uint DeviceId;
        public ulong DedicatedVideoMemory;
        public ulong DedicatedSystemMemory;
        public ulong SharedSystemMemory;
        public uint LuidLow;
        public int LuidHigh;
        public uint Flags;
    }

    [DllImport("dxgi.dll", ExactSpelling = true)]
    private static extern int CreateDXGIFactory1(ref Guid riid, [MarshalAs(UnmanagedType.Interface)] out IDXGIFactory1 factory);

    [ComImport, Guid("770aae78-f26f-4dba-a829-253c83d1b387"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IDXGIFactory1
    {
        [PreserveSig] int SetPrivateData(ref Guid a, uint b, uint c, IntPtr d);
        [PreserveSig] int SetPrivateDataInterface(ref Guid a, IntPtr b);
        [PreserveSig] int GetPrivateData(ref Guid a, ref uint b, IntPtr c);
        [PreserveSig] int GetParent(ref Guid a, out IntPtr b);
        [PreserveSig] int EnumAdapters(uint a, out IntPtr b);
        [PreserveSig] int MakeWindowAssociation(IntPtr a, uint b);
        [PreserveSig] int GetWindowAssociation(out IntPtr a);
        [PreserveSig] int CreateSwapChain(IntPtr a, IntPtr b, out IntPtr c);
        [PreserveSig] int CreateSoftwareAdapter(IntPtr a, out IntPtr b);
        [PreserveSig] int EnumAdapters1(uint a, [MarshalAs(UnmanagedType.Interface)] out IDXGIAdapter1 b);
        [PreserveSig] int IsCurrent();
    }

    [ComImport, Guid("29038f61-3839-4626-91fd-086879011a05"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IDXGIAdapter1
    {
        [PreserveSig] int SetPrivateData(ref Guid a, uint b, uint c, IntPtr d);
        [PreserveSig] int SetPrivateDataInterface(ref Guid a, IntPtr b);
        [PreserveSig] int GetPrivateData(ref Guid a, ref uint b, IntPtr c);
        [PreserveSig] int GetParent(ref Guid a, out IntPtr b);
        [PreserveSig] int EnumOutputs(uint a, out IntPtr b);
        [PreserveSig] int GetDesc(IntPtr a);
        [PreserveSig] int CheckInterfaceSupport(ref Guid a, out long b);
        [PreserveSig] int GetDesc1(out DXGI_ADAPTER_DESC1 a);
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct DXGI_ADAPTER_DESC1
    {
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Description;
        public uint VendorId;
        public uint DeviceId;
        public uint SubSysId;
        public uint Revision;
        public UIntPtr DedicatedVideoMemory;
        public UIntPtr DedicatedSystemMemory;
        public UIntPtr SharedSystemMemory;
        public uint LuidLow;
        public int LuidHigh;
        public uint Flags;
    }

    public static AdapterInfo[] List()
    {
        var result = new List<AdapterInfo>();
        Guid iid = new Guid("770aae78-f26f-4dba-a829-253c83d1b387");
        IDXGIFactory1 factory;
        if (CreateDXGIFactory1(ref iid, out factory) != 0) return result.ToArray();
        for (uint i = 0; i < 32; i++)
        {
            IDXGIAdapter1 adapter;
            if (factory.EnumAdapters1(i, out adapter) != 0) break;
            DXGI_ADAPTER_DESC1 desc;
            if (adapter.GetDesc1(out desc) != 0) continue;
            var item = new AdapterInfo();
            item.Name = desc.Description;
            item.VendorId = desc.VendorId;
            item.DeviceId = desc.DeviceId;
            item.DedicatedVideoMemory = desc.DedicatedVideoMemory.ToUInt64();
            item.DedicatedSystemMemory = desc.DedicatedSystemMemory.ToUInt64();
            item.SharedSystemMemory = desc.SharedSystemMemory.ToUInt64();
            item.LuidLow = desc.LuidLow;
            item.LuidHigh = desc.LuidHigh;
            item.Flags = desc.Flags;
            result.Add(item);
        }
        return result.ToArray();
    }
}
'@

function Write-JsonLine {
  param([string]$Type, $Data)
  $envelope = @{
    type = $Type
    ts = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    data = $Data
  }
  $json = $envelope | ConvertTo-Json -Depth 12 -Compress
  [Console]::Out.WriteLine($json)
  [Console]::Out.Flush()
}

function Get-TrimmedText {
  param($Value)
  if ($null -eq $Value) { return $null }
  $text = ([string]$Value).Trim()
  if ($text.Length -eq 0) { return $null }
  return $text
}

function ConvertTo-IsoDate {
  param($Value)
  if ($null -eq $Value) { return $null }
  try {
    if ($Value -is [DateTime]) { return $Value.ToUniversalTime().ToString('o') }
  } catch {}
  return (Get-TrimmedText $Value)
}

function ConvertTo-NullableUInt64 {
  param($Value)
  if ($null -eq $Value) { return $null }
  try { return [uint64]$Value } catch { return $null }
}

function ConvertTo-Number {
  param($Value)
  if ($null -eq $Value) { return $null }
  try {
    $n = [double]$Value
    if ([double]::IsNaN($n) -or [double]::IsInfinity($n)) { return $null }
    return $n
  } catch { return $null }
}

function Convert-LinkSpeedToMbps {
  param($Value)
  $text = Get-TrimmedText $Value
  if ($null -eq $text) { return $null }
  if ($text -match '^\s*([\d.]+)\s*([kmgt]?bps)\s*$') {
    $amount = 0.0
    if (-not [double]::TryParse($Matches[1], [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$amount)) { return $null }
    if ($amount -le 0) { return $null }
    switch ($Matches[2].ToLowerInvariant()) {
      'bps' { return [Math]::Round($amount / 1000000.0, 3) }
      'kbps' { return [Math]::Round($amount / 1000.0, 3) }
      'mbps' { return [Math]::Round($amount, 3) }
      'gbps' { return [Math]::Round($amount * 1000.0, 3) }
      'tbps' { return [Math]::Round($amount * 1000000.0, 3) }
    }
  }
  return $null
}

function Convert-NicStatus {
  param($Status)
  $text = (Get-TrimmedText $Status)
  if ($null -eq $text) { return 'unknown' }
  switch ($text.ToLowerInvariant()) {
    'up' { return 'up' }
    'disconnected' { return 'down' }
    'disabled' { return 'down' }
    'not present' { return 'down' }
    'notpresent' { return 'down' }
    'lower layer down' { return 'down' }
    default { return 'unknown' }
  }
}

function Convert-MacAddress {
  param($Value)
  $text = Get-TrimmedText $Value
  if ($null -eq $text) { return $null }
  return ($text.ToLowerInvariant() -replace '-', ':')
}

function Get-DxgiAdapters {
  $out = @()
  $errorText = $null
  try {
    if (-not ('DshHostMonitorDxgi' -as [type])) {
      Add-Type -TypeDefinition $dxgiSource -Language CSharp -ErrorAction Stop
    }
    $list = @([DshHostMonitorDxgi]::List())
    foreach ($a in $list) {
      $out += @{
        name = [string]$a.Name
        vendorId = [uint32]$a.VendorId
        deviceId = [uint32]$a.DeviceId
        dedicatedVideoMemoryBytes = [uint64]$a.DedicatedVideoMemory
        dedicatedSystemMemoryBytes = [uint64]$a.DedicatedSystemMemory
        sharedSystemMemoryBytes = [uint64]$a.SharedSystemMemory
        luid = ('0x{0:x8}_0x{1:x8}' -f [uint32]$a.LuidHigh, [uint32]$a.LuidLow)
        flags = [uint32]$a.Flags
      }
    }
  } catch {
    $errorText = $_.Exception.Message
  }
  return @{ adapters = $out; error = $errorText }
}

# Native fallbacks for hosts with a missing/broken WMI repository. Helpers
# above are reused by the fallback implementation.
. (Join-Path $PSScriptRoot 'windows-fallback.ps1')

function Get-Inventory {
  $cimAvailable = $true
  try { $null = Get-CimInstance -ClassName Win32_OperatingSystem -ErrorAction Stop } catch { $cimAvailable = $false }
  if (-not $cimAvailable) { return Get-NativeInventory }

  $errors = @()
  $now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

  $osList = @()
  try { $osList = @(Get-CimInstance -ClassName Win32_OperatingSystem -ErrorAction Stop) } catch { $errors += "inventory.os: $($_.Exception.Message)" }
  $os0 = if ($osList.Count -gt 0) { $osList[0] } else { $null }

  $computerList = @()
  try { $computerList = @(Get-CimInstance -ClassName Win32_ComputerSystem -ErrorAction Stop) } catch { $errors += "inventory.computer: $($_.Exception.Message)" }
  $computer0 = if ($computerList.Count -gt 0) { $computerList[0] } else { $null }

  $enclosureList = @()
  try { $enclosureList = @(Get-CimInstance -ClassName Win32_SystemEnclosure -ErrorAction Stop) } catch { $errors += "inventory.enclosure: $($_.Exception.Message)" }
  $enclosure0 = if ($enclosureList.Count -gt 0) { $enclosureList[0] } else { $null }

  $processorList = @()
  try { $processorList = @(Get-CimInstance -ClassName Win32_Processor -ErrorAction Stop) } catch { $errors += "inventory.cpu: $($_.Exception.Message)" }
  $processors = @()
  foreach ($p in $processorList) {
    $processors += @{
      name = Get-TrimmedText $p.Name
      manufacturer = Get-TrimmedText $p.Manufacturer
      description = Get-TrimmedText $p.Description
      socket = Get-TrimmedText $p.SocketDesignation
      physicalCores = [int]$p.NumberOfCores
      logicalProcessors = [int]$p.NumberOfLogicalProcessors
      maxClockMHz = ConvertTo-Number $p.MaxClockSpeed
      currentClockMHz = ConvertTo-Number $p.CurrentClockSpeed
      l2CacheKB = ConvertTo-Number $p.L2CacheSize
      l3CacheKB = ConvertTo-Number $p.L3CacheSize
      architecture = ConvertTo-Number $p.Architecture
      virtualizationFirmwareEnabled = $p.VirtualizationFirmwareEnabled
    }
  }
  $cpu0 = if ($processors.Count -gt 0) { $processors[0] } else { $null }
  $cpu = @{
    name = if ($cpu0) { $cpu0.name } else { $null }
    manufacturer = if ($cpu0) { $cpu0.manufacturer } else { $null }
    description = if ($cpu0) { $cpu0.description } else { $null }
    sockets = $processors.Count
    physicalCores = 0
    logicalProcessors = 0
    maxClockMHz = if ($cpu0) { $cpu0.maxClockMHz } else { $null }
    l2CacheKB = if ($cpu0) { $cpu0.l2CacheKB } else { $null }
    l3CacheKB = if ($cpu0) { $cpu0.l3CacheKB } else { $null }
    architectureCode = if ($cpu0) { $cpu0.architecture } else { $null }
    virtualizationFirmwareEnabled = if ($cpu0) { $cpu0.virtualizationFirmwareEnabled } else { $null }
    processors = $processors
  }
  foreach ($p in $processors) {
    $cpu.physicalCores += [int]$p.physicalCores
    $cpu.logicalProcessors += [int]$p.logicalProcessors
  }

  $baseBoardList = @()
  try { $baseBoardList = @(Get-CimInstance -ClassName Win32_BaseBoard -ErrorAction Stop) } catch { $errors += "inventory.baseboard: $($_.Exception.Message)" }
  $bb = if ($baseBoardList.Count -gt 0) { $baseBoardList[0] } else { $null }

  $biosList = @()
  try { $biosList = @(Get-CimInstance -ClassName Win32_BIOS -ErrorAction Stop) } catch { $errors += "inventory.bios: $($_.Exception.Message)" }
  $bios0 = if ($biosList.Count -gt 0) { $biosList[0] } else { $null }

  $memoryModules = @()
  try {
    foreach ($m in @(Get-CimInstance -ClassName Win32_PhysicalMemory -ErrorAction Stop)) {
      $memoryModules += @{
        bank = Get-TrimmedText $m.BankLabel
        locator = Get-TrimmedText $m.DeviceLocator
        manufacturer = Get-TrimmedText $m.Manufacturer
        partNumber = Get-TrimmedText $m.PartNumber
        serial = Get-TrimmedText $m.SerialNumber
        capacityBytes = ConvertTo-NullableUInt64 $m.Capacity
        speedMHz = ConvertTo-Number $m.Speed
        configuredClockSpeedMHz = ConvertTo-Number $m.ConfiguredClockSpeed
        smbiosMemoryTypeCode = ConvertTo-Number $m.SMBIOSMemoryType
        memoryTypeCode = ConvertTo-Number $m.MemoryType
        formFactorCode = ConvertTo-Number $m.FormFactor
        dataWidthBits = ConvertTo-Number $m.DataWidth
        totalWidthBits = ConvertTo-Number $m.TotalWidth
      }
    }
  } catch { $errors += "inventory.memoryModules: $($_.Exception.Message)" }

  $videoControllers = @()
  try {
    foreach ($v in @(Get-CimInstance -ClassName Win32_VideoController -ErrorAction Stop)) {
      $pnp = Get-TrimmedText $v.PNPDeviceID
      $physical = $false
      if ($pnp -and ($pnp -match '^PCI\\')) { $physical = $true }
      $videoControllers += @{
        name = Get-TrimmedText $v.Name
        vendor = Get-TrimmedText $v.AdapterCompatibility
        driverVersion = Get-TrimmedText $v.DriverVersion
        driverDate = ConvertTo-IsoDate $v.DriverDate
        adapterRamBytes = ConvertTo-NullableUInt64 $v.AdapterRAM
        pnpDeviceId = $pnp
        status = Get-TrimmedText $v.Status
        videoProcessor = Get-TrimmedText $v.VideoProcessor
        currentHorizontalResolution = ConvertTo-Number $v.CurrentHorizontalResolution
        currentVerticalResolution = ConvertTo-Number $v.CurrentVerticalResolution
        currentRefreshRate = ConvertTo-Number $v.CurrentRefreshRate
        physical = $physical
        virtual = (-not $physical)
      }
    }
  } catch { $errors += "inventory.videoControllers: $($_.Exception.Message)" }

  $dxgiResult = Get-DxgiAdapters
  if ($dxgiResult.error) { $errors += "inventory.dxgi: $($dxgiResult.error)" }

  $physicalDisks = @()
  try { $physicalDisks = @(Get-PhysicalDisk -ErrorAction Stop) } catch { $errors += "inventory.physicalDisks: $($_.Exception.Message)" }
  $physicalByIndex = @{}
  foreach ($pd in $physicalDisks) {
    $key = [int]$pd.DeviceId
    $physicalByIndex[$key] = $pd
  }
  $wmiDisks = @()
  try { $wmiDisks = @(Get-CimInstance -ClassName Win32_DiskDrive -ErrorAction Stop) } catch { $errors += "inventory.diskDrives: $($_.Exception.Message)" }
  $wmiByIndex = @{}
  foreach ($d in $wmiDisks) { $wmiByIndex[[int]$d.Index] = $d }

  $indexes = @()
  foreach ($k in $physicalByIndex.Keys) { $indexes += [int]$k }
  foreach ($k in $wmiByIndex.Keys) { if ($indexes -notcontains [int]$k) { $indexes += [int]$k } }
  $indexes = @($indexes | Sort-Object)
  $disks = @()
  foreach ($idx in $indexes) {
    $pd = $physicalByIndex[$idx]
    $wd = $wmiByIndex[$idx]
    $busType = $null
    $mediaType = $null
    $model = $null
    $firmware = $null
    $sizeBytes = $null
    $healthStatus = $null
    $serial = $null
    $operationalStatus = $null
    if ($pd) {
      $busType = Get-TrimmedText $pd.BusType
      $mediaType = Get-TrimmedText $pd.MediaType
      $model = Get-TrimmedText $pd.FriendlyName
      $firmware = Get-TrimmedText $pd.FirmwareVersion
      $sizeBytes = ConvertTo-NullableUInt64 $pd.Size
      $healthStatus = Get-TrimmedText $pd.HealthStatus
      $serial = Get-TrimmedText $pd.SerialNumber
      try { $operationalStatus = (@($pd.OperationalStatus | ForEach-Object { [string]$_ }) -join ', ') } catch {}
    }
    if ($wd) {
      if (-not $model) { $model = Get-TrimmedText $wd.Model }
      if (-not $firmware) { $firmware = Get-TrimmedText $wd.FirmwareRevision }
      if ($null -eq $sizeBytes -and $null -ne $wd.Size) { $sizeBytes = [uint64]$wd.Size }
      if (-not $serial) { $serial = Get-TrimmedText $wd.SerialNumber }
    }
    $type = 'disk'
    $rotational = $null
    if ($busType -and $busType.ToLowerInvariant() -eq 'nvme') {
      $type = 'nvme'; $rotational = $false
    } elseif ($mediaType -and $mediaType.ToLowerInvariant() -eq 'ssd') {
      $type = 'ssd'; $rotational = $false
    } elseif ($mediaType -and $mediaType.ToLowerInvariant() -eq 'hdd') {
      $type = 'hdd'; $rotational = $true
    } elseif ($wd -and ([string]$wd.MediaType) -match 'SSD') {
      $type = 'ssd'; $rotational = $false
    }
    $health = $null
    if ($healthStatus) {
      switch ($healthStatus.ToLowerInvariant()) {
        'healthy' { $health = 'passed' }
        'warning' { $health = 'warning' }
        'unhealthy' { $health = 'failed' }
      }
    }

    $reliability = @{}
    $temperatureC = $null
    if ($pd) {
      try {
        $r = $pd | Get-StorageReliabilityCounter -ErrorAction Stop
        if ($r) {
          $temp = ConvertTo-Number $r.Temperature
          if ($null -ne $temp -and $temp -gt 0 -and $temp -lt 150) {
            $temperatureC = [Math]::Round($temp, 1)
            $reliability.temperatureC = $temperatureC
          }
          foreach ($pair in @(
            @('wear', 'Wear'), @('powerOnHours', 'PowerOnHours'), @('readErrorsTotal', 'ReadErrorsTotal'),
            @('writeErrorsTotal', 'WriteErrorsTotal'), @('startStopCycleCount', 'StartStopCycleCount'),
            @('loadUnloadCycleCount', 'LoadUnloadCycleCount')
          )) {
            $val = ConvertTo-Number $r.($pair[1])
            if ($null -ne $val) { $reliability[$pair[0]] = $val }
          }
        }
      } catch {}
    }

    $mounts = @()
    if ($wd) {
      try {
        $parts = @(Get-CimAssociatedInstance -InputObject $wd -Association Win32_DiskDriveToDiskPartition -ErrorAction Stop)
        foreach ($part in $parts) {
          foreach ($ld in @(Get-CimAssociatedInstance -InputObject $part -Association Win32_LogicalDiskToPartition -ErrorAction Stop)) {
            if ([int]$ld.DriveType -eq 3 -and $ld.DeviceID) {
              $deviceId = [string]$ld.DeviceID
              $mounts += @{
                device = $deviceId
                mountPoint = ($deviceId + '\')
                fsType = Get-TrimmedText $ld.FileSystem
                volumeName = Get-TrimmedText $ld.VolumeName
              }
            }
          }
        }
      } catch {}
    }
    $mounts = @($mounts | Sort-Object { $_.mountPoint })

    $disks += @{
      index = $idx
      name = ('disk{0}' -f $idx)
      model = $model
      serial = $serial
      firmware = $firmware
      busType = $busType
      type = $type
      rotational = $rotational
      mediaType = $mediaType
      sizeBytes = $sizeBytes
      health = $health
      healthStatus = $healthStatus
      operationalStatus = $operationalStatus
      temperatureC = $temperatureC
      reliability = $reliability
      mounts = $mounts
    }
  }

  $networkAdapters = @()
  try {
    foreach ($n in @(Get-NetAdapter -ErrorAction Stop)) {
      $speedMbps = Convert-LinkSpeedToMbps $n.LinkSpeed
      $state = Convert-NicStatus $n.Status
      $carrier = $null
      if ($state -eq 'up') { $carrier = 1 } elseif ($state -eq 'down') { $carrier = 0 }
      $networkAdapters += @{
        name = Get-TrimmedText $n.Name
        description = Get-TrimmedText $n.InterfaceDescription
        driverDescription = Get-TrimmedText $n.DriverDescription
        driverVersion = Get-TrimmedText $n.DriverVersion
        mac = Convert-MacAddress $n.MacAddress
        status = Get-TrimmedText $n.Status
        state = $state
        carrier = $carrier
        speedMbps = $speedMbps
        linkSpeedText = Get-TrimmedText $n.LinkSpeed
        mtu = ConvertTo-Number $n.MtuSize
        ifIndex = ConvertTo-Number $n.ifIndex
        virtual = [bool]$n.Virtual
        hidden = [bool]$n.Hidden
        pnpDeviceId = Get-TrimmedText $n.PnpDeviceID
        mediaType = Get-TrimmedText $n.MediaType
        physicalMediaType = Get-TrimmedText $n.PhysicalMediaType
      }
    }
  } catch { $errors += "inventory.network: $($_.Exception.Message)" }
  $networkAdapters = @($networkAdapters | Sort-Object @{ Expression = { $_.virtual } }, @{ Expression = { $_.name } })

  $inventory = @{
    collectedAt = $now
    os = @{
      caption = Get-TrimmedText $os0.Caption
      version = Get-TrimmedText $os0.Version
      build = Get-TrimmedText $os0.BuildNumber
      architecture = Get-TrimmedText $os0.OSArchitecture
      installDate = ConvertTo-IsoDate $os0.InstallDate
      lastBootUpTime = ConvertTo-IsoDate $os0.LastBootUpTime
      totalVisibleMemoryBytes = if ($os0) { [uint64]$os0.TotalVisibleMemorySize * 1024 } else { $null }
      freePhysicalMemoryBytes = if ($os0) { [uint64]$os0.FreePhysicalMemory * 1024 } else { $null }
      totalVirtualMemoryBytes = if ($os0) { [uint64]$os0.TotalVirtualMemorySize * 1024 } else { $null }
      freeVirtualMemoryBytes = if ($os0) { [uint64]$os0.FreeVirtualMemory * 1024 } else { $null }
    }
    computer = @{
      manufacturer = Get-TrimmedText $computer0.Manufacturer
      model = Get-TrimmedText $computer0.Model
      systemFamily = Get-TrimmedText $computer0.SystemFamily
      totalPhysicalMemoryBytes = if ($computer0) { [uint64]$computer0.TotalPhysicalMemory } else { $null }
      processors = if ($computer0) { [int]$computer0.NumberOfProcessors } else { $null }
    }
    enclosure = @{
      serialNumber = Get-TrimmedText $enclosure0.SerialNumber
      chassisTypes = @($enclosure0.ChassisTypes | ForEach-Object { [int]$_ })
    }
    cpu = $cpu
    baseBoard = @{
      manufacturer = Get-TrimmedText $bb.Manufacturer
      product = Get-TrimmedText $bb.Product
      version = Get-TrimmedText $bb.Version
      serialNumber = Get-TrimmedText $bb.SerialNumber
    }
    bios = @{
      manufacturer = Get-TrimmedText $bios0.Manufacturer
      smbiosVersion = Get-TrimmedText $bios0.SMBIOSBIOSVersion
      version = Get-TrimmedText $bios0.Version
      releaseDate = ConvertTo-IsoDate $bios0.ReleaseDate
    }
    memoryModules = $memoryModules
    videoControllers = $videoControllers
    dxgiAdapters = $dxgiResult.adapters
    disks = $disks
    networkAdapters = $networkAdapters
    errors = $errors
  }
  return $inventory
}

function Get-CimSample {
  $errors = @()
  $diskPerf = @()
  try {
    foreach ($p in @(Get-CimInstance -ClassName Win32_PerfFormattedData_PerfDisk_PhysicalDisk -ErrorAction Stop)) {
      $name = [string]$p.Name
      if ($name -notmatch '^(\d+)\b') { continue }
      $readBps = ConvertTo-Number $p.DiskReadBytesPersec
      $writeBps = ConvertTo-Number $p.DiskWriteBytesPersec
      $readIops = ConvertTo-Number $p.DiskReadsPersec
      $writeIops = ConvertTo-Number $p.DiskWritesPersec
      $readAwaitSec = ConvertTo-Number $p.AvgDisksecPerRead
      $writeAwaitSec = ConvertTo-Number $p.AvgDisksecPerWrite
      $utilPct = ConvertTo-Number $p.PercentDiskTime
      $queueLength = ConvertTo-Number $p.CurrentDiskQueueLength
      $diskPerf += @{
        index = [int]$Matches[1]
        name = $name
        readBps = $readBps
        writeBps = $writeBps
        readIops = $readIops
        writeIops = $writeIops
        readAwaitMs = if ($null -ne $readAwaitSec) { [Math]::Round($readAwaitSec * 1000.0, 3) } else { $null }
        writeAwaitMs = if ($null -ne $writeAwaitSec) { [Math]::Round($writeAwaitSec * 1000.0, 3) } else { $null }
        utilPct = if ($null -ne $utilPct) { [Math]::Round([Math]::Max(0.0, [Math]::Min(100.0, $utilPct)), 1) } else { $null }
        queueLength = $queueLength
      }
    }
  } catch { $errors += "sample.diskPerf: $($_.Exception.Message)" }

  $netStats = @()
  try {
    foreach ($s in @(Get-NetAdapterStatistics -ErrorAction Stop)) {
      $rxPackets = 0.0
      $txPackets = 0.0
      foreach ($prop in @('ReceivedUnicastPackets', 'ReceivedMulticastPackets', 'ReceivedBroadcastPackets')) {
        $val = ConvertTo-Number $s.$prop
        if ($null -ne $val) { $rxPackets += $val }
      }
      foreach ($prop in @('SentUnicastPackets', 'SentMulticastPackets', 'SentBroadcastPackets')) {
        $val = ConvertTo-Number $s.$prop
        if ($null -ne $val) { $txPackets += $val }
      }
      $netStats += @{
        name = Get-TrimmedText $s.Name
        rxBytes = ConvertTo-NullableUInt64 $s.ReceivedBytes
        txBytes = ConvertTo-NullableUInt64 $s.SentBytes
        rxPackets = $rxPackets
        txPackets = $txPackets
        rxErrors = ConvertTo-NullableUInt64 $s.ReceivedPacketErrors
        txErrors = ConvertTo-NullableUInt64 $s.OutboundPacketErrors
        rxDrops = ConvertTo-NullableUInt64 $s.ReceivedDiscardedPackets
        txDrops = ConvertTo-NullableUInt64 $s.OutboundDiscardedPackets
      }
    }
  } catch { $errors += "sample.network: $($_.Exception.Message)" }

  $gpuAdapterMemory = @()
  try {
    foreach ($m in @(Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory -ErrorAction Stop)) {
      $gpuAdapterMemory += @{
        name = [string]$m.Name
        dedicatedUsedBytes = ConvertTo-NullableUInt64 $m.DedicatedUsage
        sharedUsedBytes = ConvertTo-NullableUInt64 $m.SharedUsage
        totalCommittedBytes = ConvertTo-NullableUInt64 $m.TotalCommitted
      }
    }
  } catch { $errors += "sample.gpuMemory: $($_.Exception.Message)" }

  $memoryPerf = @{}
  try {
    $mp = @(Get-CimInstance -ClassName Win32_PerfFormattedData_PerfOS_Memory -ErrorAction Stop)
    if ($mp.Count -gt 0) {
      $m0 = $mp[0]
      $memoryPerf = @{
        availableBytes = ConvertTo-NullableUInt64 $m0.AvailableBytes
        cacheBytes = ConvertTo-NullableUInt64 $m0.CacheBytes
        committedBytes = ConvertTo-NullableUInt64 $m0.CommittedBytes
        commitLimitBytes = ConvertTo-NullableUInt64 $m0.CommitLimit
        standbyCacheBytes = ConvertTo-NullableUInt64 ($m0.StandbyCacheCoreBytes + $m0.StandbyCacheNormalPriorityBytes + $m0.StandbyCacheReserveBytes)
        modifiedPageListBytes = ConvertTo-NullableUInt64 $m0.ModifiedPageListBytes
        freeAndZeroPageListBytes = ConvertTo-NullableUInt64 $m0.FreeAndZeroPageListBytes
      }
    }
  } catch { $errors += "sample.memoryPerf: $($_.Exception.Message)" }

  $gpuEngines = @()
  try {
    $totals = @{}
    foreach ($e in @(Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction Stop)) {
      $name = [string]$e.Name
      if ($name -notmatch '^pid_\d+_luid_(0x[0-9a-fA-F]+_0x[0-9a-fA-F]+)_phys_\d+_eng_\d+_engtype_(.*)$') { continue }
      $luid = $Matches[1].ToLowerInvariant()
      $kind = $Matches[2]
      if (-not $kind) { $kind = 'Other' }
      $util = ConvertTo-Number $e.UtilizationPercentage
      if ($null -eq $util) { continue }
      if (-not $totals.ContainsKey($luid)) { $totals[$luid] = @{} }
      if (-not $totals[$luid].ContainsKey($kind)) { $totals[$luid][$kind] = 0.0 }
      $totals[$luid][$kind] += [double]$util
    }
    foreach ($luid in $totals.Keys) {
      $engines = @{}
      $max = 0.0
      foreach ($kind in $totals[$luid].Keys) {
        $value = [Math]::Min(100.0, [double]$totals[$luid][$kind])
        $engines[$kind] = [Math]::Round($value, 1)
        if ($value -gt $max) { $max = $value }
      }
      $gpuEngines += @{
        luid = $luid
        utilizationPct = [Math]::Round($max, 1)
        engines = $engines
      }
    }
  } catch { $errors += "sample.gpuEngines: $($_.Exception.Message)" }

  $thermal = @()
  if (-not $script:ThermalDisabled) {
    try {
      foreach ($z in @(Get-CimInstance -Namespace 'root/wmi' -ClassName 'MSAcpi_ThermalZoneTemperature' -ErrorAction Stop)) {
        $rawTemp = ConvertTo-Number $z.CurrentTemperature
        if ($null -eq $rawTemp) { continue }
        $valueC = [Math]::Round(($rawTemp / 10.0) - 273.15, 1)
        if ($valueC -gt -50 -and $valueC -lt 200) {
          $thermal += @{
            chip = 'windows-thermal-zone'
            label = Get-TrimmedText $z.InstanceName
            valueC = $valueC
          }
        }
      }
    } catch { $script:ThermalDisabled = $true }
  }

  return @{
    diskPerf = $diskPerf
    netStats = $netStats
    gpuAdapterMemory = $gpuAdapterMemory
    gpuEngines = $gpuEngines
    memoryPerf = $memoryPerf
    thermal = $thermal
    errors = $errors
  }
}

function Get-Sample {
  $nativeSample = Get-NativeSample
  if ($null -ne $nativeSample) { return $nativeSample }
  return Get-CimSample
}

$script:ThermalDisabled = $false
$script:DxgiAdapterCount = 0
$cachedInventory = Get-Inventory
$script:DxgiAdapterCount = @($cachedInventory.dxgiAdapters | Where-Object { $_ }).Count
Write-JsonLine -Type 'inventory' -Data $cachedInventory
if ($InventoryOnly) { exit 0 }
$lastInventoryAt = [DateTime]::UtcNow
$nextSampleAt = [DateTime]::UtcNow

while ($true) {
  $now = [DateTime]::UtcNow
  if (($now - $lastInventoryAt).TotalMilliseconds -ge $InventoryIntervalMs) {
    $cachedInventory = Get-Inventory
    $script:DxgiAdapterCount = @($cachedInventory.dxgiAdapters | Where-Object { $_ }).Count
    Write-JsonLine -Type 'inventory' -Data $cachedInventory
    $lastInventoryAt = [DateTime]::UtcNow
  }
  $sample = Get-Sample
  Write-JsonLine -Type 'sample' -Data $sample
  if ($Once) { break }
  $nextSampleAt = $nextSampleAt.AddMilliseconds($IntervalMs)
  $delay = [int]($nextSampleAt - [DateTime]::UtcNow).TotalMilliseconds
  if ($delay -lt 50) {
    $delay = 50
    $nextSampleAt = [DateTime]::UtcNow
  }
  Start-Sleep -Milliseconds $delay
}
exit 0
