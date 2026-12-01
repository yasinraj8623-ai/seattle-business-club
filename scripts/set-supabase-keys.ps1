# Asks for the three Supabase values and saves them into .env. Nothing is sent anywhere.
param(
  [string]$EnvPath = (Join-Path $PSScriptRoot "..\.env"),
  [string]$Url,
  [string]$Publishable,
  [string]$Secret
)

function Read-Value($value, $prompt, $pattern, [switch]$Hidden) {
  while ($true) {
    if (-not $value) {
      if ($Hidden) {
        $secure = Read-Host $prompt -AsSecureString
        $value = (New-Object System.Net.NetworkCredential("", $secure)).Password
      } else {
        $value = Read-Host $prompt
      }
    }
    $value = $value.Trim().Trim('"').Trim("'").TrimEnd('/')
    if ($value -match $pattern) { return $value }
    Write-Host "That doesn't look right. Try again (Ctrl+C to quit)." -ForegroundColor Yellow
    $value = $null
  }
}

$values = [ordered]@{
  NEXT_PUBLIC_SUPABASE_URL             = Read-Value $Url "1/3 Project URL (https://xxxx.supabase.co)" '^https://[a-z0-9-]+\.supabase\.co$'
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = Read-Value $Publishable "2/3 Publishable key (sb_publishable_...)" '^sb_publishable_\S+$'
  SUPABASE_SECRET_KEY                  = Read-Value $Secret "3/3 Secret key (sb_secret_..., stays hidden)" '^sb_secret_\S+$' -Hidden
}

$path = (Resolve-Path $EnvPath).Path
$lines = @([System.IO.File]::ReadAllLines($path) | Where-Object { $_ -notmatch "^($($values.Keys -join '|'))=" })
$lines += $values.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)" }
[System.IO.File]::WriteAllLines($path, [string[]]$lines) # UTF-8 without BOM

Write-Host "Saved all three values to $path" -ForegroundColor Green
