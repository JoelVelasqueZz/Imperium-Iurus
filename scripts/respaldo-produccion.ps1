# Respaldo de la base de PRODUCCION (solo lectura: no cambia nada en Supabase).
# Pide la contrasena de la base en esta ventana; no la guarda ni la muestra.
# Guarda la copia FUERA del proyecto: tiene datos personales y no se sube a GitHub.
$ErrorActionPreference = 'Stop'

$bin      = 'C:\Program Files\PostgreSQL\17\bin'
$conexion = 'host=aws-1-us-east-2.pooler.supabase.com port=5432 user=postgres.emqiriznxvimknjandgg dbname=postgres sslmode=require'
$carpeta  = Join-Path $HOME ('Respaldos-ImperiumIuris\' + (Get-Date -Format 'yyyy-MM-dd_HH-mm'))
$archivo  = Join-Path $carpeta 'produccion.dump'

if (-not (Test-Path "$bin\pg_dump.exe")) { Write-Host 'No encuentro PostgreSQL 17 en esta PC.' -ForegroundColor Red; exit 1 }

# Cuenta las filas de cada tabla dentro de la copia, sin mostrar su contenido.
function Get-FilasRespaldo([string]$ruta) {
  $filas = @{}; $tabla = $null
  & "$bin\pg_restore.exe" --data-only -f - $ruta | ForEach-Object {
    if ($null -eq $tabla) {
      if ($_ -match '^COPY (\S+) \(') { $tabla = $Matches[1].Replace('"', ''); $filas[$tabla] = 0 }
    } elseif ($_ -eq '\.') { $tabla = $null }
    else { $filas[$tabla]++ }
  }
  return $filas
}

Write-Host ''
Write-Host 'Respaldo de PRODUCCION (imperium-iuris). Solo lee, no cambia nada.'
$segura = Read-Host 'Contrasena de la base (no se ve al escribir)' -AsSecureString
$env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura))
$env:PGCLIENTENCODING = 'UTF8'

try {
  New-Item -ItemType Directory -Force $carpeta | Out-Null
  Write-Host 'Copiando...'
  & "$bin\pg_dump.exe" -d $conexion --format=custom --schema=public --schema=auth --no-owner -f $archivo
  if ($LASTEXITCODE -ne 0) { Write-Host 'NO se hizo el respaldo. Revise el mensaje de arriba.' -ForegroundColor Red; exit 1 }

  Write-Host 'Comprobando la copia contra la base...'
  $copia = Get-FilasRespaldo $archivo
  $tablas = & "$bin\psql.exe" -d $conexion -At -c "select schemaname || '.' || tablename from pg_tables where schemaname = 'public' or (schemaname = 'auth' and tablename in ('users', 'identities')) order by 1"
  if ($LASTEXITCODE -ne 0 -or -not $tablas) { Write-Host 'No se pudo comprobar la copia.' -ForegroundColor Red; exit 1 }

  $mal = 0
  foreach ($t in $tablas) {
    $base = [int](& "$bin\psql.exe" -d $conexion -At -c "select count(*) from $t")
    $esta = if ($copia.ContainsKey($t)) { $copia[$t] } else { -1 }
    if ($esta -eq $base) { $r = 'igual' } else { $r = 'DISTINTO'; $mal++ }
    Write-Host ('{0,-28} base {1,5}   copia {2,5}   {3}' -f $t, $base, $esta, $r)
  }
  Write-Host ''
  Write-Host ('Archivo: {0} ({1} KB)' -f $archivo, [math]::Round((Get-Item $archivo).Length / 1KB))
  if ($mal -eq 0) { Write-Host 'RESPALDO COMPROBADO' -ForegroundColor Green }
  else { Write-Host 'RESPALDO CON DIFERENCIAS: no siga con el SQL.' -ForegroundColor Red; exit 1 }
}
finally { Remove-Item Env:PGPASSWORD, Env:PGCLIENTENCODING -ErrorAction SilentlyContinue }
