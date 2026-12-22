param([switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$client = Join-Path $root 'client'
$server = Join-Path $root 'server'
$logs = Join-Path $root '.wa-remover'
$siteUrl = 'http://localhost:5173/'
$apiUrl = 'http://localhost:8000'
$started = @()
$ownsLock = $false
$exitCode = 0

Add-Type -AssemblyName System.Net.Http
$httpOptions = [System.Net.Http.HttpClientHandler]::new()
$httpOptions.UseProxy = $false
$http = [System.Net.Http.HttpClient]::new($httpOptions)
$http.Timeout = [TimeSpan]::FromSeconds(2)
$lock = [System.Threading.Mutex]::new($false, 'Local\WARemover.Start')

function Test-WARemoverService {
    param([string]$Name)

    $response = $null
    $content = $null
    try {
        if ($Name -eq 'API') {
            $content = [System.Net.Http.StringContent]::new('{}', [Text.Encoding]::UTF8, 'application/json')
            $response = $http.PostAsync("$apiUrl/image/remove", $content).GetAwaiter().GetResult()
            $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            return ([int]$response.StatusCode -eq 400 -and $body -match '"message"\s*:\s*"No image received"')
        }

        $response = $http.GetAsync($siteUrl).GetAwaiter().GetResult()
        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        return ($response.IsSuccessStatusCode -and $body.Contains('<title>WA Remover</title>') -and $body.Contains('/@vite/client'))
    } catch {
        return $false
    } finally {
        if ($response) { $response.Dispose() }
        if ($content) { $content.Dispose() }
    }
}

function Test-LocalPort {
    param([int]$Port)

    foreach ($address in @('127.0.0.1', '::1')) {
        $ip = [Net.IPAddress]::Parse($address)
        $connection = [Net.Sockets.TcpClient]::new($ip.AddressFamily)
        try {
            if ($connection.ConnectAsync($ip, $Port).Wait(400) -and $connection.Connected) {
                return $true
            }
        } catch {
            # A refused connection means this address is available.
        } finally {
            $connection.Dispose()
        }
    }
    return $false
}

try {
    try {
        $ownsLock = $lock.WaitOne([TimeSpan]::FromSeconds(50))
    } catch [System.Threading.AbandonedMutexException] {
        $ownsLock = $true
    }
    if (-not $ownsLock) { throw 'Another WA Remover launcher is still starting. Try again shortly.' }

    $apiReady = Test-WARemoverService 'API'
    $siteReady = Test-WARemoverService 'Vite'

    if (-not $apiReady -or -not $siteReady) {
        $node = Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source
        if (-not $node) {
            $node = Join-Path $env:ProgramFiles 'nodejs\node.exe'
        }
        if (-not (Test-Path -LiteralPath $node -PathType Leaf)) {
            throw 'Node.js is missing. Install Node.js 22 or 24, then follow the local setup in README.md.'
        }
        if (-not $apiReady) {
            if (Test-LocalPort 8000) { throw 'Port 8000 is already in use by another service. Close it and retry.' }
            if (-not (Test-Path -LiteralPath (Join-Path $server 'node_modules\express\package.json'))) {
                throw 'The server dependencies are missing. Run npm --prefix server ci from the project folder.'
            }
            if (-not (Test-Path -LiteralPath (Join-Path $root '.venv\Scripts\python.exe'))) {
                throw 'The project Python environment is missing. Create .venv using the instructions in README.md.'
            }
        }
        if (-not $siteReady) {
            if (Test-LocalPort 5173) { throw 'Port 5173 is already in use by another service. Close it and retry.' }
            if (-not (Test-Path -LiteralPath (Join-Path $client 'node_modules\vite\bin\vite.js'))) {
                throw 'The frontend dependencies are missing. Run npm --prefix client ci --include=optional from the project folder.'
            }
        }

        New-Item -ItemType Directory -Path $logs -Force | Out-Null
        if (-not $apiReady) {
            Write-Host 'Starting the image and account API...'
            $env:PORT = '8000'
            $started += Start-Process -FilePath $node -ArgumentList 'src/index.js' -WorkingDirectory $server -WindowStyle Hidden -PassThru `
                -RedirectStandardOutput (Join-Path $logs 'api.log') -RedirectStandardError (Join-Path $logs 'api-error.log')
        }
        if (-not $siteReady) {
            Write-Host 'Starting the Vite frontend...'
            $env:VITE_LINK = $apiUrl
            $started += Start-Process -FilePath $node -ArgumentList 'node_modules/vite/bin/vite.js', '--host', 'localhost', '--port', '5173', '--strictPort' `
                -WorkingDirectory $client -WindowStyle Hidden -PassThru `
                -RedirectStandardOutput (Join-Path $logs 'vite.log') -RedirectStandardError (Join-Path $logs 'vite-error.log')
        }

        $deadline = [DateTime]::UtcNow.AddSeconds(35)
        do {
            if (-not $apiReady) { $apiReady = Test-WARemoverService 'API' }
            if (-not $siteReady) { $siteReady = Test-WARemoverService 'Vite' }
            if ($apiReady -and $siteReady) { break }
            if ($started.Where({ $_.HasExited }).Count -gt 0) { break }
            Start-Sleep -Milliseconds 350
        } while ([DateTime]::UtcNow -lt $deadline)

        if (-not ($apiReady -and $siteReady)) { throw "Could not start WA Remover. See the logs in $logs." }
    } else {
        Write-Host 'WA Remover is already running.'
    }

    Write-Host "Ready at $siteUrl"
    if (-not $NoBrowser) {
        try {
            Start-Process $siteUrl
        } catch {
            Write-Host "Could not open the default browser. Open $siteUrl manually." -ForegroundColor Yellow
        }
    }
} catch {
    foreach ($process in $started) {
        if (-not $process.HasExited) { Stop-Process -InputObject $process -ErrorAction SilentlyContinue }
    }
    Write-Host $_.Exception.Message -ForegroundColor Red
    $exitCode = 1
} finally {
    if ($ownsLock) { $lock.ReleaseMutex() }
    $lock.Dispose()
    $http.Dispose()
}

exit $exitCode
