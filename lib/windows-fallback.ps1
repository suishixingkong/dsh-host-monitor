# Native fallback collectors for Windows machines whose WMI/CIM repository is
# unavailable (Get-CimInstance reports "Invalid class" / "Invalid namespace").
# Everything here is read-only: registry reads, .NET BCL queries, WMI-free
# performance counters and DriveInfo/NetworkInterface data.

function Get-RegistryScalar {
  param([string]$Path, [string]$Name)
  try {
    $item = Get-ItemProperty -LiteralPath $Path -ErrorAction Stop
    $prop = $item.PSObject.Properties[$Name]
    if ($null -ne $prop) { return $prop.Value }
  } catch {}
  return $null
}

function Convert-RegistryDisplayText {
  param($Value)
  $text = Get-TrimmedText $Value
  if (-not $text) { return $null }
  if ($text.StartsWith('@')) {
    $index = $text.LastIndexOf(';')
    if ($index -ge 0 -and $index -lt ($text.Length - 1)) {
      $text = $text.Substring($index + 1).Trim()
    } else {
      return $null
    }
  }
  return $text
}

function Find-BytesSequence {
  param([byte[]]$Haystack, [byte[]]$Needle, [int]$Start = 0)
  if ($null -eq $Haystack -or $null -eq $Needle) { return -1 }
  if ($Haystack.Length -eq 0 -or $Needle.Length -eq 0 -or $Haystack.Length -lt $Needle.Length) { return -1 }
  $last = $Haystack.Length - $Needle.Length
  $from = [Math]::Max(0, $Start)
  for ($i = $from; $i -le $last; $i++) {
    $matched = $true
    for ($j = 0; $j -lt $Needle.Length; $j++) {
      if ($Haystack[$i + $j] -ne $Needle[$j]) { $matched = $false; break }
    }
    if ($matched) { return $i }
  }
  return -1
}

function Get-NativeVideoControllers {
  $result = @()
  $displayClassGuid = '{4d36e968-e325-11ce-bfc1-08002be10318}'
  $pciPath = 'HKLM:\SYSTEM\CurrentControlSet\Enum\PCI'
  $vendors = @()
  try { $vendors = @(Get-ChildItem -LiteralPath $pciPath -ErrorAction Stop) } catch { return @() }
  foreach ($vendor in $vendors) {
    $instances = @()
    try { $instances = @(Get-ChildItem -LiteralPath $vendor.PSPath -ErrorAction Stop) } catch { continue }
    foreach ($instance in $instances) {
      $props = $null
      try { $props = Get-ItemProperty -LiteralPath $instance.PSPath -ErrorAction Stop } catch { continue }
      $classGuid = Get-TrimmedText $props.ClassGuid
      if (-not $classGuid -or $classGuid.ToLowerInvariant() -ne $displayClassGuid) { continue }
      $name = Convert-RegistryDisplayText $props.DeviceDesc
      if (-not $name) { $name = Get-TrimmedText $props.FriendlyName }
      if (-not $name) { continue }
      $vendorName = Convert-RegistryDisplayText $props.Mfg
      if (-not $vendorName) { $vendorName = Get-TrimmedText $props.Manufacturer }
      $result += @{
        name = $name
        vendor = $vendorName
        driverVersion = $null
        driverDate = $null
        adapterRamBytes = $null
        pnpDeviceId = ("PCI\{0}\{1}" -f $vendor.PSChildName, $instance.PSChildName)
        status = $null
        videoProcessor = $null
        currentHorizontalResolution = $null
        currentVerticalResolution = $null
        currentRefreshRate = $null
        physical = $true
        virtual = $false
      }
    }
  }
  return @($result | Sort-Object { $_.name })
}

function Get-NetworkConnectionPnpMap {
  $map = @{}
  $root = 'HKLM:\SYSTEM\CurrentControlSet\Control\Network\{4D36E972-E325-11CE-BFC1-08002BE10318}'
  $keys = @()
  try { $keys = @(Get-ChildItem -LiteralPath $root -ErrorAction Stop) } catch { return $map }
  foreach ($key in $keys) {
    $connectionPath = Join-Path $key.PSPath 'Connection'
    $pnp = Get-RegistryScalar -Path $connectionPath -Name 'PnpInstanceID'
    if ($pnp) { $map[$key.PSChildName.ToLowerInvariant()] = [string]$pnp }
  }
  return $map
}

function Get-NativeNetworkAdapters {
  $pnpMap = Get-NetworkConnectionPnpMap
  $result = @()
  $nics = @()
  try { $nics = @([System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) } catch { return @() }
  foreach ($nic in $nics) {
    $typeText = [string]$nic.NetworkInterfaceType
    if ($typeText -eq 'Loopback') { continue }
    $description = Get-TrimmedText $nic.Description
    $name = Get-TrimmedText $nic.Name
    $id = [string]$nic.Id
    $pnp = $null
    if ($id -and $pnpMap.ContainsKey($id.ToLowerInvariant())) { $pnp = $pnpMap[$id.ToLowerInvariant()] }
    $haystack = (($name, $description, $pnp) -join ' ')
    $virtual = $false
    if ($pnp -and ($pnp -match '^(SWD|ROOT|BTH)\\' -or $pnp -match 'vwifimp|MSRRAS|MS_PPPOE|MS_NDISWAN')) { $virtual = $true }
    if ($haystack -match '(?i)virtual|pseudo|loopback|tunnel|miniport|vpn|teredo|isatap|wi-?fi direct|bluetooth device \(personal area network\)') { $virtual = $true }
    if ($description -match '(?i)Microsoft Wi-Fi Direct Virtual Adapter') { $virtual = $true }

    $status = [string]$nic.OperationalStatus
    $statusLower = $status.ToLowerInvariant()
    $state = 'unknown'
    $carrier = $null
    if ($statusLower -eq 'up') {
      $state = 'up'; $carrier = 1
    } elseif ($statusLower -in @('down', 'disabled', 'notpresent', 'lowerlayerdown', 'dormant')) {
      $state = 'down'; $carrier = 0
    }

    $speedMbps = $null
    $linkSpeedText = $null
    $speedBps = ConvertTo-Number $nic.Speed
    if ($null -ne $speedBps -and $speedBps -gt 0) {
      $speedMbps = [Math]::Round($speedBps / 1000000.0, 3)
      $linkSpeedText = ('{0} Mbps' -f $speedMbps)
    }

    $mac = $null
    try {
      $macHex = [string]$nic.GetPhysicalAddress().ToString()
      if ($macHex -match '^[0-9A-Fa-f]{12}$') {
        $parts = @()
        for ($i = 0; $i -lt 12; $i += 2) { $parts += $macHex.Substring($i, 2).ToLowerInvariant() }
        $mac = ($parts -join ':')
      }
    } catch {}

    $mtu = $null
    $ifIndex = $null
    try {
      $ipProps = $nic.GetIPProperties()
      $v4 = $ipProps.GetIPv4Properties()
      if ($v4) {
        $ifIndex = ConvertTo-Number $v4.Index
        $mtu = ConvertTo-Number $v4.Mtu
      }
    } catch {}

    $mediaType = $null
    $physicalMediaType = $null
    if ($typeText -eq 'Ethernet') {
      $mediaType = '802.3'; $physicalMediaType = '802.3'
    } elseif ($typeText -eq 'Wireless80211') {
      $mediaType = 'Native 802.11'; $physicalMediaType = 'Native 802.11'
    } elseif ($typeText) {
      $mediaType = $typeText
    }

    $result += @{
      name = $name
      description = $description
      driverDescription = $description
      driverVersion = $null
      mac = $mac
      status = $status
      state = $state
      carrier = $carrier
      speedMbps = $speedMbps
      linkSpeedText = $linkSpeedText
      mtu = $mtu
      ifIndex = $ifIndex
      virtual = $virtual
      hidden = $false
      pnpDeviceId = $pnp
      mediaType = $mediaType
      physicalMediaType = $physicalMediaType
    }
  }
  return @($result | Sort-Object @{ Expression = { $_.virtual } }, @{ Expression = { $_.name } })
}

function Get-NativeNetworkStats {
  $result = @()
  $nics = @()
  try { $nics = @([System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) } catch { return @() }
  foreach ($nic in $nics) {
    if ([string]$nic.NetworkInterfaceType -eq 'Loopback') { continue }
    try {
      $stats = $nic.GetIPStatistics()
      $rxPackets = (ConvertTo-Number $stats.UnicastPacketsReceived) + (ConvertTo-Number $stats.NonUnicastPacketsReceived)
      $txPackets = (ConvertTo-Number $stats.UnicastPacketsSent) + (ConvertTo-Number $stats.NonUnicastPacketsSent)
      $result += @{
        name = Get-TrimmedText $nic.Name
        rxBytes = ConvertTo-NullableUInt64 $stats.BytesReceived
        txBytes = ConvertTo-NullableUInt64 $stats.BytesSent
        rxPackets = if ($null -ne $rxPackets) { $rxPackets } else { 0 }
        txPackets = if ($null -ne $txPackets) { $txPackets } else { 0 }
        rxErrors = ConvertTo-NullableUInt64 $stats.IncomingPacketsWithErrors
        txErrors = ConvertTo-NullableUInt64 $stats.OutgoingPacketsWithErrors
        rxDrops = ConvertTo-NullableUInt64 $stats.IncomingPacketsDiscarded
        txDrops = ConvertTo-NullableUInt64 $stats.OutgoingPacketsDiscarded
      }
    } catch {}
  }
  return $result
}

function Get-NativeDisks {
  $drives = @()
  $driveByLetter = @{}
  try {
    foreach ($drive in @([System.IO.DriveInfo]::GetDrives())) {
      if (-not $drive.IsReady) { continue }
      $letter = $drive.Name.Substring(0, 1).ToUpperInvariant()
      $driveByLetter[$letter] = $drive
      $drives += $drive
    }
  } catch {}

  $volumeRaw = @{}
  try {
    $mounted = Get-ItemProperty -LiteralPath 'HKLM:\SYSTEM\MountedDevices' -ErrorAction Stop
    foreach ($prop in $mounted.PSObject.Properties) {
      if ($prop.Name -match '^\\DosDevices\\([A-Z]):$' -and $prop.Value -is [byte[]]) {
        $volumeRaw[$Matches[1]] = [byte[]]$prop.Value
      }
    }
  } catch {}

  $diskEntries = @()
  try {
    $enum = Get-ItemProperty -LiteralPath 'HKLM:\SYSTEM\CurrentControlSet\Services\disk\Enum' -ErrorAction Stop
    foreach ($prop in $enum.PSObject.Properties) {
      if ($prop.Name -match '^\d+$') {
        $diskEntries += [pscustomobject]@{ Index = [int]$prop.Name; Instance = [string]$prop.Value }
      }
    }
  } catch {}

  $disks = @()
  $assigned = @{}
  foreach ($entry in @($diskEntries | Sort-Object Index)) {
    $inst = $entry.Instance
    if (-not $inst) { continue }
    $base = Join-Path 'HKLM:\SYSTEM\CurrentControlSet\Enum' $inst
    $props = $null
    try { $props = Get-ItemProperty -LiteralPath $base -ErrorAction Stop } catch {}
    $model = $null
    if ($props) { $model = Convert-RegistryDisplayText $props.FriendlyName }
    if (-not $model -and $inst -match 'Disk&Ven_([^&\\]+)&Prod_([^&\\]+)') {
      $model = (($Matches[1] + ' ' + $Matches[2]) -replace '_', ' ').Trim()
    }

    $cache = @()
    $pmProps = $null
    try { $pmProps = Get-ItemProperty -LiteralPath (Join-Path $base 'Device Parameters\Partmgr') -ErrorAction Stop } catch {}
    if ($pmProps) {
      $pmCache = $pmProps.PSObject.Properties['PartitionTableCache']
      if ($pmCache -and $pmCache.Value -is [byte[]]) { $cache = [byte[]]$pmCache.Value }
    }

    $sizeBytes = [int64]0
    if ($cache.Length -ge 48) {
      $count = [BitConverter]::ToInt32($cache, 4)
      if ($count -gt 0 -and $count -le 128) {
        for ($k = 0; $k -lt $count; $k++) {
          $offset = 48 + ($k * 144)
          if (($offset + 24) -gt $cache.Length) { break }
          $start = [BitConverter]::ToInt64($cache, $offset + 8)
          $length = [BitConverter]::ToInt64($cache, $offset + 16)
          if ($start -ge 0 -and $length -gt 0 -and $start -lt 1125899906842624 -and $length -lt 1125899906842624) {
            $end = $start + $length
            if ($end -gt $sizeBytes) { $sizeBytes = $end }
          }
        }
      }
    }

    $mounts = @()
    $volumeBytes = [int64]0
    foreach ($letter in @($driveByLetter.Keys | Sort-Object)) {
      if ($assigned.ContainsKey($letter)) { continue }
      $drive = $driveByLetter[$letter]
      $raw = $volumeRaw[$letter]
      $matched = $false
      if ($raw -and $raw.Length -ge 24 -and [System.Text.Encoding]::ASCII.GetString($raw, 0, 8) -eq 'DMIO:ID:') {
        $guid = [guid]::new([byte[]]$raw[8..23])
        $needle = $guid.ToByteArray()
        if ((Find-BytesSequence -Haystack $cache -Needle $needle) -ge 0) { $matched = $true }
      } elseif ($raw -and $raw.Length -ge 4 -and $cache.Length -ge 12) {
        if ($cache[8] -eq $raw[0] -and $cache[9] -eq $raw[1] -and $cache[10] -eq $raw[2] -and $cache[11] -eq $raw[3]) {
          $matched = $true
        }
      }
      if (-not $matched) { continue }
      $assigned[$letter] = $true
      $label = $null
      $format = $null
      try { $label = Get-TrimmedText $drive.VolumeLabel } catch {}
      try { $format = Get-TrimmedText $drive.DriveFormat } catch {}
      try { $volumeBytes += [int64]$drive.TotalSize } catch {}
      $mounts += @{
        device = ($letter + ':')
        mountPoint = ($letter + ':\')
        fsType = $format
        volumeName = $label
      }
    }
    if ($sizeBytes -le 0 -and $volumeBytes -gt 0) { $sizeBytes = $volumeBytes }

    $busType = 'SATA'
    $type = 'disk'
    $rotational = $null
    if ($inst -match '(?i)nvme' -or ($model -and $model -match '(?i)nvme')) {
      $busType = 'NVMe'; $type = 'nvme'; $rotational = $false
    } elseif ($inst -match '(?i)^USBSTOR\\' -or $inst -match '(?i)\\USB') {
      $busType = 'USB'
    } elseif ($inst -match '(?i)^IDE\\') {
      $busType = 'IDE'
    }
    if ($type -eq 'disk' -and $model -and $model -match '(?i)\bSSD\b') {
      $type = 'ssd'; $rotational = $false
    }

    $disks += @{
      index = [int]$entry.Index
      name = ('disk{0}' -f $entry.Index)
      model = $model
      serial = $null
      firmware = $null
      busType = $busType
      type = $type
      rotational = $rotational
      mediaType = $null
      sizeBytes = if ($sizeBytes -gt 0) { [uint64]$sizeBytes } else { $null }
      health = $null
      healthStatus = $null
      operationalStatus = $null
      temperatureC = $null
      reliability = @{}
      mounts = @($mounts | Sort-Object { $_.mountPoint })
    }
  }

  if ($disks.Count -eq 0 -and $drives.Count -gt 0) {
    # Last-resort mapping when the disk Enum/Partmgr keys are unreadable: expose
    # mounted volumes so the monitor still has useful per-volume usage.
    $index = 0
    foreach ($drive in @($drives | Sort-Object Name)) {
      $letter = $drive.Name.Substring(0, 1).ToUpperInvariant()
      $label = $null
      $format = $null
      try { $label = Get-TrimmedText $drive.VolumeLabel } catch {}
      try { $format = Get-TrimmedText $drive.DriveFormat } catch {}
      $size = $null
      try { $size = [uint64]$drive.TotalSize } catch {}
      $disks += @{
        index = $index; name = ('disk{0}' -f $index); model = $null; serial = $null; firmware = $null
        busType = $null; type = 'disk'; rotational = $null; mediaType = $null; sizeBytes = $size
        health = $null; healthStatus = $null; operationalStatus = $null; temperatureC = $null; reliability = @{}
        mounts = @(@{ device = ($letter + ':'); mountPoint = ($letter + ':\'); fsType = $format; volumeName = $label })
      }
      $index += 1
    }
  }
  return @($disks | Sort-Object index)
}

function Get-NativeBaseInventory {
  $os = @{
    caption = $null; version = $null; build = $null; architecture = $null
    installDate = $null; lastBootUpTime = $null
    totalVisibleMemoryBytes = $null; freePhysicalMemoryBytes = $null
    totalVirtualMemoryBytes = $null; freeVirtualMemoryBytes = $null
  }
  try {
    $cv = Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -ErrorAction Stop
    $os.caption = Get-TrimmedText $cv.ProductName
    $build = Get-TrimmedText $cv.CurrentBuildNumber
    if (-not $build) { $build = Get-TrimmedText $cv.CurrentBuild }
    $major = Get-TrimmedText $cv.CurrentMajorVersionNumber
    if (-not $major) { $major = '10' }
    $minor = Get-TrimmedText $cv.CurrentMinorVersionNumber
    if (-not $minor) { $minor = '0' }
    $os.build = $build
    $os.version = if ($build) { ('{0}.{1}.{2}' -f $major, $minor, $build) } else { ('{0}.{1}' -f $major, $minor) }
    $os.architecture = if ([Environment]::Is64BitOperatingSystem) { '64-bit' } else { '32-bit' }
    $installTime = $cv.PSObject.Properties['InstallTime']
    if ($installTime -and $installTime.Value) {
      try { $os.installDate = [DateTime]::FromFileTimeUtc([int64]$installTime.Value).ToString('o') } catch {}
    }
    if (-not $os.installDate) {
      $installDate = $cv.PSObject.Properties['InstallDate']
      if ($installDate -and $installDate.Value) {
        try { $os.installDate = [DateTimeOffset]::FromUnixTimeSeconds([int64]$installDate.Value).UtcDateTime.ToString('o') } catch {}
      }
    }
  } catch {}
  try {
    $os.lastBootUpTime = [DateTime]::UtcNow.AddMilliseconds(-[Environment]::TickCount64).ToString('o')
  } catch {}

  $hwBios = $null
  try { $hwBios = Get-ItemProperty -LiteralPath 'HKLM:\HARDWARE\DESCRIPTION\System\BIOS' -ErrorAction Stop } catch {}
  $computer = @{
    manufacturer = if ($hwBios) { Get-TrimmedText $hwBios.SystemManufacturer } else { $null }
    model = if ($hwBios) { Get-TrimmedText $hwBios.SystemProductName } else { $null }
    systemFamily = if ($hwBios) { Get-TrimmedText $hwBios.SystemFamily } else { $null }
    totalPhysicalMemoryBytes = $null
    processors = $null
  }
  $enclosure = @{ serialNumber = $null; chassisTypes = @() }

  $cpuName = $null; $cpuManufacturer = $null; $cpuDescription = $null
  $cpuClockMHz = $null; $logical = [Environment]::ProcessorCount
  try {
    $cpuReg = Get-ItemProperty -LiteralPath 'HKLM:\HARDWARE\DESCRIPTION\System\CentralProcessor\0' -ErrorAction Stop
    $cpuName = Get-TrimmedText $cpuReg.ProcessorNameString
    $vendor = Get-TrimmedText $cpuReg.VendorIdentifier
    if ($vendor -match '(?i)genuineintel|intel') { $cpuManufacturer = 'Intel' }
    elseif ($vendor -match '(?i)authenticamd|amd') { $cpuManufacturer = 'AMD' }
    else { $cpuManufacturer = $vendor }
    $cpuDescription = Get-TrimmedText $cpuReg.Identifier
    $clockProp = $cpuReg.PSObject.Properties['~MHz']
    if ($clockProp) { $cpuClockMHz = ConvertTo-Number $clockProp.Value }
  } catch {}
  $archCode = if ([Environment]::Is64BitOperatingSystem) { 9 } else { 0 }
  $processors = @()
  if ($cpuName -or $cpuManufacturer) {
    $processors += @{
      name = $cpuName; manufacturer = $cpuManufacturer; description = $cpuDescription
      socket = $null; physicalCores = $null; logicalProcessors = $logical
      maxClockMHz = $null; currentClockMHz = $cpuClockMHz
      l2CacheKB = $null; l3CacheKB = $null; architecture = $archCode
      virtualizationFirmwareEnabled = $null
    }
  }
  $cpu = @{
    name = $cpuName; manufacturer = $cpuManufacturer; description = $cpuDescription
    sockets = $null; physicalCores = $null; logicalProcessors = $logical
    maxClockMHz = $null; l2CacheKB = $null; l3CacheKB = $null
    architectureCode = $archCode; virtualizationFirmwareEnabled = $null
    processors = $processors
  }

  $baseBoard = @{
    manufacturer = if ($hwBios) { Get-TrimmedText $hwBios.BaseBoardManufacturer } else { $null }
    product = if ($hwBios) { Get-TrimmedText $hwBios.BaseBoardProduct } else { $null }
    version = if ($hwBios) { Get-TrimmedText $hwBios.BaseBoardVersion } else { $null }
    serialNumber = $null
  }
  $biosVersion = if ($hwBios) { Get-TrimmedText $hwBios.BIOSVersion } else { $null }
  if (-not $biosVersion -and $hwBios) {
    $majorRel = Get-TrimmedText $hwBios.BiosMajorRelease
    $minorRel = Get-TrimmedText $hwBios.BiosMinorRelease
    if ($majorRel -and $minorRel) { $biosVersion = ('{0}.{1}' -f $majorRel, $minorRel) }
  }
  $bios = @{
    manufacturer = if ($hwBios) { Get-TrimmedText $hwBios.BIOSVendor } else { $null }
    smbiosVersion = $biosVersion
    version = $biosVersion
    releaseDate = if ($hwBios) { Get-TrimmedText $hwBios.BIOSReleaseDate } else { $null }
  }

  $videoControllers = @()
  try { $videoControllers = @(Get-NativeVideoControllers) } catch {}

  $smbiosBase64 = $null
  try {
    $smbiosKey = Get-ItemProperty -LiteralPath 'HKLM:\SYSTEM\CurrentControlSet\Services\mssmbios\Data' -ErrorAction Stop
    $smbiosData = $smbiosKey.PSObject.Properties['SMBiosData']
    if ($smbiosData -and $smbiosData.Value -is [byte[]] -and $smbiosData.Value.Length -gt 0) {
      $smbiosBase64 = [Convert]::ToBase64String([byte[]]$smbiosData.Value)
    }
  } catch {}

  return @{
    os = $os
    computer = $computer
    enclosure = $enclosure
    cpu = $cpu
    baseBoard = $baseBoard
    bios = $bios
    memoryModules = @()
    videoControllers = $videoControllers
    smbiosBase64 = $smbiosBase64
  }
}

function Get-NativeInventory {
  $errors = @()
  $now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $base = Get-NativeBaseInventory
  $disks = @()
  try { $disks = @(Get-NativeDisks) } catch { $errors += "inventory.physicalDisks: $($_.Exception.Message)" }
  $networkAdapters = @()
  try { $networkAdapters = @(Get-NativeNetworkAdapters) } catch { $errors += "inventory.network: $($_.Exception.Message)" }
  $dxgiAdapters = @()
  $dxgi = Get-DxgiAdapters
  if ($dxgi.error) {
    # DXGI is an optional generic-GPU enhancer (nvidia-smi still works without
    # it). Sandboxed hosts may deny Add-Type's temporary directory ACL; don't
    # surface that as a hardware-inventory failure.
    if ($dxgi.error -notmatch '(?i)privilege|not held|拒绝|access is denied') {
      $errors += "inventory.dxgi: $($dxgi.error)"
    }
  } else {
    $dxgiAdapters = @($dxgi.adapters)
  }
  return @{
    collectedAt = $now
    os = $base.os
    computer = $base.computer
    enclosure = $base.enclosure
    cpu = $base.cpu
    baseBoard = $base.baseBoard
    bios = $base.bios
    memoryModules = $base.memoryModules
    videoControllers = $base.videoControllers
    dxgiAdapters = $dxgiAdapters
    disks = $disks
    networkAdapters = $networkAdapters
    smbiosBase64 = $base.smbiosBase64
    errors = $errors
  }
}

function Get-CounterLeaf {
  param($Sample)
  $path = [string]$Sample.Path
  $index = $path.LastIndexOf('\')
  if ($index -ge 0 -and $index -lt ($path.Length - 1)) {
    return $path.Substring($index + 1).Trim().ToLowerInvariant()
  }
  return ([string]$Sample.CounterName).Trim().ToLowerInvariant()
}

function Get-NativeSample {
  $errors = @()
  $diskPerfByIndex = @{}
  $memory = @{}
  $gpuMemoryByName = @{}

  $basePaths = @(
    '\Memory\Available Bytes',
    '\Memory\Cache Bytes',
    '\Memory\Committed Bytes',
    '\Memory\Commit Limit',
    '\Memory\Standby Cache Core Bytes',
    '\Memory\Standby Cache Normal Priority Bytes',
    '\Memory\Standby Cache Reserve Bytes',
    '\Memory\Modified Page List Bytes',
    '\Memory\Free & Zero Page List Bytes',
    '\PhysicalDisk(*)\Disk Read Bytes/sec',
    '\PhysicalDisk(*)\Disk Write Bytes/sec',
    '\PhysicalDisk(*)\Disk Reads/sec',
    '\PhysicalDisk(*)\Disk Writes/sec',
    '\PhysicalDisk(*)\Avg. Disk sec/Read',
    '\PhysicalDisk(*)\Avg. Disk sec/Write',
    '\PhysicalDisk(*)\% Disk Time',
    '\PhysicalDisk(*)\Current Disk Queue Length',
    '\GPU Adapter Memory(*)\Dedicated Usage',
    '\GPU Adapter Memory(*)\Shared Usage',
    '\GPU Adapter Memory(*)\Total Committed'
  )
  $sets = @(Get-Counter -Counter $basePaths -ErrorAction SilentlyContinue)
  $counterSamples = @()
  foreach ($set in $sets) {
    if ($set -and $set.CounterSamples) { $counterSamples += @($set.CounterSamples) }
  }
  if ($counterSamples.Count -eq 0) { return $null }

  $memoryFields = @{
    'available bytes' = 'availableBytes'
    'cache bytes' = 'cacheBytes'
    'committed bytes' = 'committedBytes'
    'commit limit' = 'commitLimitBytes'
    'standby cache core bytes' = 'standbyCacheBytes'
    'standby cache normal priority bytes' = 'standbyCacheBytes'
    'standby cache reserve bytes' = 'standbyCacheBytes'
    'modified page list bytes' = 'modifiedPageListBytes'
    'free & zero page list bytes' = 'freeAndZeroPageListBytes'
  }
  $diskFields = @{
    'disk read bytes/sec' = 'readBps'
    'disk write bytes/sec' = 'writeBps'
    'disk reads/sec' = 'readIops'
    'disk writes/sec' = 'writeIops'
    'avg. disk sec/read' = 'readAwaitSec'
    'avg. disk sec/write' = 'writeAwaitSec'
    '% disk time' = 'utilPct'
    'current disk queue length' = 'queueLength'
  }
  $gpuMemoryFields = @{
    'dedicated usage' = 'dedicatedUsedBytes'
    'shared usage' = 'sharedUsedBytes'
    'total committed' = 'totalCommittedBytes'
  }

  foreach ($cs in $counterSamples) {
    $leaf = Get-CounterLeaf $cs
    $instance = [string]$cs.InstanceName
    $value = ConvertTo-Number $cs.CookedValue
    if ($null -eq $value) { continue }

    if ($memoryFields.ContainsKey($leaf)) {
      $field = $memoryFields[$leaf]
      if ($leaf -like 'standby cache *') {
        if ($memory.ContainsKey('standbyCacheBytes')) { $memory['standbyCacheBytes'] += $value }
        else { $memory['standbyCacheBytes'] = $value }
      } else {
        $memory[$field] = $value
      }
      continue
    }

    if ($diskFields.ContainsKey($leaf) -and $instance -match '^(\d+)\b') {
      $index = [int]$Matches[1]
      if (-not $diskPerfByIndex.ContainsKey($index)) {
        $diskPerfByIndex[$index] = @{
          index = $index; name = $instance
          readBps = $null; writeBps = $null; readIops = $null; writeIops = $null
          readAwaitMs = $null; writeAwaitMs = $null; utilPct = $null; queueLength = $null
        }
      }
      $entry = $diskPerfByIndex[$index]
      $field = $diskFields[$leaf]
      if ($field -eq 'readAwaitSec') {
        $entry['readAwaitMs'] = [Math]::Round($value * 1000.0, 3)
      } elseif ($field -eq 'writeAwaitSec') {
        $entry['writeAwaitMs'] = [Math]::Round($value * 1000.0, 3)
      } elseif ($field -eq 'utilPct') {
        $entry['utilPct'] = [Math]::Round([Math]::Max(0.0, [Math]::Min(100.0, $value)), 1)
      } else {
        $entry[$field] = $value
      }
      continue
    }

    if ($gpuMemoryFields.ContainsKey($leaf) -and $instance) {
      if (-not $gpuMemoryByName.ContainsKey($instance)) {
        $gpuMemoryByName[$instance] = @{
          name = $instance
          dedicatedUsedBytes = $null
          sharedUsedBytes = $null
          totalCommittedBytes = $null
        }
      }
      $gpuMemoryByName[$instance][$gpuMemoryFields[$leaf]] = $value
    }
  }

  $diskPerf = @($diskPerfByIndex.Values | Sort-Object index)
  $gpuAdapterMemory = @($gpuMemoryByName.Values | Sort-Object name)
  $memoryPerf = @{}
  foreach ($key in $memory.Keys) {
    $val = ConvertTo-Number $memory[$key]
    if ($null -ne $val) { $memoryPerf[$key] = [uint64]$val }
  }

  $netStats = @()
  try { $netStats = @(Get-NativeNetworkStats) } catch { $errors += "sample.network: $($_.Exception.Message)" }

  $gpuEngines = @()
  $dxgiCount = if ($null -ne $script:DxgiAdapterCount) { [int]$script:DxgiAdapterCount } else { 1 }
  if ($dxgiCount -gt 0) {
    try {
      $engineSets = @(Get-Counter -Counter '\GPU Engine(*)\Utilization Percentage' -ErrorAction SilentlyContinue)
      $totals = @{}
      foreach ($set in $engineSets) {
        if (-not $set -or -not $set.CounterSamples) { continue }
        foreach ($cs in @($set.CounterSamples)) {
          $name = [string]$cs.InstanceName
          if ($name -notmatch '^pid_\d+_luid_(0x[0-9a-fA-F]+_0x[0-9a-fA-F]+)_phys_\d+_eng_\d+_engtype_(.*)$') { continue }
          $luid = $Matches[1].ToLowerInvariant()
          $kind = $Matches[2]
          if (-not $kind) { $kind = 'Other' }
          $util = ConvertTo-Number $cs.CookedValue
          if ($null -eq $util) { continue }
          if (-not $totals.ContainsKey($luid)) { $totals[$luid] = @{} }
          if (-not $totals[$luid].ContainsKey($kind)) { $totals[$luid][$kind] = 0.0 }
          $totals[$luid][$kind] += [double]$util
        }
      }
      foreach ($luid in $totals.Keys) {
        $engines = @{}
        $max = 0.0
        foreach ($kind in $totals[$luid].Keys) {
          $value = [Math]::Min(100.0, [double]$totals[$luid][$kind])
          $engines[$kind] = [Math]::Round($value, 1)
          if ($value -gt $max) { $max = $value }
        }
        $gpuEngines += @{ luid = $luid; utilizationPct = [Math]::Round($max, 1); engines = $engines }
      }
    } catch {}
  }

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
