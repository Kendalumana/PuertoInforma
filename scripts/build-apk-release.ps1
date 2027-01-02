[CmdletBinding()]
param(
    [switch]$InitKeystore,
    [switch]$SkipWebBuild,
    [string]$ReleaseBaseUrl = 'https://github.com/Kendalumana/PuertoInforma/releases/download'
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$androidDir = Join-Path $projectRoot 'android'
$buildGradlePath = Join-Path $androidDir 'app\build.gradle'
$keysDir = Join-Path $env:USERPROFILE '.meaple-keys'
$defaultKeystorePath = Join-Path $keysDir 'meaple-release.jks'
$homePropsPath = Join-Path $keysDir 'keystore.properties'
$localPropsPath = Join-Path $androidDir 'keystore.properties'

function Resolve-JavaHome {
    if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
        return $env:JAVA_HOME
    }
    $candidates = @(
        'C:\Program Files\Android\Android Studio\jbr',
        'C:\Program Files\Eclipse Adoptium\jdk-21*',
        'C:\Program Files\Java\jdk-21*'
    )
    foreach ($pattern in $candidates) {
        $match = Get-Item $pattern -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($match -and (Test-Path (Join-Path $match.FullName 'bin\java.exe'))) {
            return $match.FullName
        }
    }
    throw 'No se encontro Java 21 (JAVA_HOME o Android Studio JBR).'
}

function Resolve-AndroidHome {
    foreach ($candidate in @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, (Join-Path $env:LOCALAPPDATA 'Android\Sdk'))) {
        if ($candidate -and (Test-Path $candidate)) {
            return $candidate
        }
    }
    throw 'No se encontro el SDK de Android (ANDROID_HOME o LocalAppData\Android\Sdk).'
}

function New-RandomPassword([int]$Length = 32) {
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    } finally {
        $rng.Dispose()
    }
    $chars = for ($i = 0; $i -lt $Length; $i++) {
        $alphabet[$bytes[$i] % $alphabet.Length]
    }
    return (-join $chars)
}

$env:JAVA_HOME = Resolve-JavaHome
$env:ANDROID_HOME = Resolve-AndroidHome
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:PATH = "$(Join-Path $env:JAVA_HOME 'bin');$env:PATH"

$keytoolExe = Join-Path $env:JAVA_HOME 'bin\keytool.exe'

if ($InitKeystore) {
    if ((Test-Path $defaultKeystorePath) -or (Test-Path $homePropsPath)) {
        Write-Host "La firma ya existe en $keysDir. No se sobrescribe para conservar la compatibilidad de actualizaciones." -ForegroundColor Yellow
    } else {
        New-Item -ItemType Directory -Path $keysDir -Force | Out-Null
        $storePass = New-RandomPassword
        $keyPass = $storePass
        $alias = 'meaple'

        & $keytoolExe -genkeypair `
            -v `
            -keystore $defaultKeystorePath `
            -storetype PKCS12 `
            -alias $alias `
            -keyalg RSA `
            -keysize 2048 `
            -validity 10000 `
            -storepass $storePass `
            -keypass $keyPass `
            -dname 'CN=Meaple, OU=Mobile, O=Meaple, L=Puntarenas, ST=Puntarenas, C=CR'

        if ($LASTEXITCODE -ne 0) {
            throw 'keytool fallo al crear el keystore.'
        }

        $storeFilePosix = $defaultKeystorePath -replace '\\', '/'
        $propsContent = @(
            "storeFile=$storeFilePosix",
            "storePassword=$storePass",
            "keyAlias=$alias",
            "keyPassword=$keyPass"
        ) -join "`n"
        [System.IO.File]::WriteAllText($homePropsPath, "$propsContent`n", [System.Text.UTF8Encoding]::new($false))

        Write-Host "Keystore creado fuera del repositorio en: $defaultKeystorePath" -ForegroundColor Green
        Write-Host "Propiedades guardadas fuera del repositorio en: $homePropsPath" -ForegroundColor Green
        Write-Host 'IMPORTANTE: respalda esa carpeta en un lugar seguro. Si la perdes no podras actualizar la app instalada.' -ForegroundColor Cyan
    }
}

$hasEnvSigning = $env:MEAPLE_KEYSTORE_PATH -and $env:MEAPLE_KEYSTORE_PASSWORD -and $env:MEAPLE_KEY_ALIAS -and $env:MEAPLE_KEY_PASSWORD
if (-not ($hasEnvSigning -or (Test-Path $localPropsPath) -or (Test-Path $homePropsPath))) {
    throw "Falta configurar la firma release. Ejecuta primero con -InitKeystore o crea $homePropsPath."
}

$gradleContent = Get-Content -Raw -Path $buildGradlePath
$appId = if ($gradleContent -match 'applicationId\s+"([^"]+)"') { $Matches[1] } else { 'com.meaple.app' }
$versionCode = if ($gradleContent -match 'versionCode\s+(\d+)') { [int]$Matches[1] } else { throw 'No se encontro versionCode en build.gradle' }
$versionName = if ($gradleContent -match 'versionName\s+"([^"]+)"') { $Matches[1] } else { throw 'No se encontro versionName en build.gradle' }

Push-Location $projectRoot
try {
    if (-not $SkipWebBuild) {
        Write-Host '1/3 Compilando bundle web y sincronizando Capacitor Android...' -ForegroundColor Cyan
        npm run build:apk
        if ($LASTEXITCODE -ne 0) {
            throw 'Fallo npm run build:apk.'
        }
    }

    Write-Host '2/3 Compilando APK release firmada con Gradle...' -ForegroundColor Cyan
    Push-Location $androidDir
    try {
        & .\gradlew.bat assembleRelease
        if ($LASTEXITCODE -ne 0) {
            throw 'Gradle assembleRelease fallo.'
        }
    } finally {
        Pop-Location
    }

    $releaseDir = Join-Path $androidDir 'app\build\outputs\apk\release'
    $rawApk = Join-Path $releaseDir 'app-release.apk'
    if (-not (Test-Path $rawApk)) {
        throw "No se genero $rawApk (verifica la configuracion de firma release)."
    }

    $namedApk = Join-Path $releaseDir "Meaple-$versionName.apk"
    Copy-Item -Path $rawApk -Destination $namedApk -Force

    $apksigner = Get-ChildItem (Join-Path $env:ANDROID_HOME 'build-tools') -Directory |
        Sort-Object Name -Descending |
        ForEach-Object { Join-Path $_.FullName 'apksigner.bat' } |
        Where-Object { Test-Path $_ } |
        Select-Object -First 1

    if (-not $apksigner) {
        throw 'No se encontro apksigner. Instala Android Build Tools antes de publicar la APK.'
    }
    Write-Host '3/3 Verificando firma APK con apksigner...' -ForegroundColor Cyan
    & $apksigner verify --print-certs $namedApk
    if ($LASTEXITCODE -ne 0) {
        throw 'La verificacion de firma con apksigner fallo.'
    }

    $hash = (Get-FileHash -Path $namedApk -Algorithm SHA256).Hash.ToLowerInvariant()
    $sizeBytes = (Get-Item $namedApk).Length
    $shaFile = "$namedApk.sha256"
    [System.IO.File]::WriteAllText($shaFile, "$hash  Meaple-$versionName.apk`n", [System.Text.UTF8Encoding]::new($false))

    $releaseJsonPath = Join-Path $projectRoot 'src\data\apkRelease.json'
    $base = $ReleaseBaseUrl.TrimEnd('/')
    $publicDir = Join-Path $projectRoot 'release-assets'
    New-Item -ItemType Directory -Path $publicDir -Force | Out-Null
    Copy-Item -LiteralPath $namedApk -Destination (Join-Path $publicDir "Meaple-$versionName.apk") -Force
    $metadata = [ordered]@{
        version     = $versionName
        versionCode = $versionCode
        packageId   = $appId
        fileName    = "Meaple-$versionName.apk"
        downloadUrl = "/downloads/Meaple-$versionName.apk"
        fallbackUrl = "$base/v$versionName/Meaple-$versionName.apk"
        releasesUrl = 'https://github.com/Kendalumana/PuertoInforma/releases'
        sha256      = $hash
        sizeBytes   = $sizeBytes
        builtAt     = (Get-Date -Format 'yyyy-MM-dd')
    }
    $jsonText = ($metadata | ConvertTo-Json -Depth 4) + "`n"
    [System.IO.File]::WriteAllText($releaseJsonPath, $jsonText, [System.Text.UTF8Encoding]::new($false))

    Write-Host ''
    Write-Host "APK release lista: $namedApk" -ForegroundColor Green
    Write-Host "Tamano: $([Math]::Round($sizeBytes / 1MB, 2)) MB ($sizeBytes bytes)"
    Write-Host "SHA-256: $hash"
    Write-Host "Metadatos actualizados en: $releaseJsonPath"
} finally {
    Pop-Location
}
