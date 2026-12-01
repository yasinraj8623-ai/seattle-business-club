# Asks for the Stripe TEST values and saves them into .env. Nothing is sent anywhere.
# Press Enter on a question to keep what is already there.
param(
  [string]$EnvPath = (Join-Path $PSScriptRoot "..\.env"),
  [string]$Secret,
  [string]$Webhook,
  [string]$Shipping
)

function Read-Value($value, $prompt, $pattern, [switch]$Hidden) {
  $given = $PSBoundParameters.ContainsKey("value") -and $value
  while ($true) {
    if (-not $given) {
      if ($Hidden) {
        $secure = Read-Host $prompt -AsSecureString
        $value = (New-Object System.Net.NetworkCredential("", $secure)).Password
      } else {
        $value = Read-Host $prompt
      }
    }
    $value = "$value".Trim().Trim('"').Trim("'")
    if (-not $value -or $value -match $pattern) { return $value }
    Write-Host "That doesn't look right. Try again, or press Enter to skip." -ForegroundColor Yellow
    $given = $false
  }
}

$values = [ordered]@{
  STRIPE_SECRET_KEY     = Read-Value $Secret "1/3 Stripe TEST secret key (sk_test_..., stays hidden)" '^(sk|rk)_test_\S+$' -Hidden
  SHIPPING_CENTS        = Read-Value $Shipping "2/3 Shipping in cents (800 = `$8.00)" '^\d{1,5}$'
  STRIPE_WEBHOOK_SECRET = Read-Value $Webhook "3/3 Webhook secret from 'stripe listen' (whsec_..., Enter to skip)" '^whsec_\S+$' -Hidden
}

$names = @($values.Keys | Where-Object { $values[$_] })
if (-not $names) { Write-Host "Nothing entered, .env unchanged."; exit }

$path = (Resolve-Path $EnvPath).Path
$lines = @([System.IO.File]::ReadAllLines($path) | Where-Object { $_ -notmatch "^($($names -join '|'))=" })
$lines += $names | ForEach-Object { "$_=$($values[$_])" }
[System.IO.File]::WriteAllLines($path, [string[]]$lines) # UTF-8 without BOM

Write-Host "Saved: $($names -join ', ')" -ForegroundColor Green
