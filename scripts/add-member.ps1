# Asks for a name, email and password, then creates an active member with a login.
$project = Split-Path $PSScriptRoot -Parent

$env:MEMBER_NAME = Read-Host "Full name"
$env:MEMBER_EMAIL = Read-Host "Email"
$secure = Read-Host "Password (at least 8 characters, stays hidden)" -AsSecureString
$env:MEMBER_PASSWORD = (New-Object System.Net.NetworkCredential("", $secure)).Password

Push-Location $project
try {
  node --env-file=.env scripts/add-member.mjs
} finally {
  Pop-Location
  Remove-Item Env:MEMBER_NAME, Env:MEMBER_EMAIL, Env:MEMBER_PASSWORD -ErrorAction SilentlyContinue
}
