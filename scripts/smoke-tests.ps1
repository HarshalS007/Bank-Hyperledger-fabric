$base = 'http://localhost:3000'
Write-Host "Health:"
try { Invoke-RestMethod "$base/health" | ConvertTo-Json -Depth 5 | Write-Host } catch { Write-Host "Health check failed: $_" }
Write-Host "\nInitLedger:"
try { Invoke-RestMethod -Method Post -Uri "$base/api/assets/init" | ConvertTo-Json -Depth 5 | Write-Host } catch { Write-Host "Init failed: $_" }
Write-Host "\nGetAllAssets:"
try { Invoke-RestMethod "$base/api/assets" | ConvertTo-Json -Depth 5 | Write-Host } catch { Write-Host "GetAll failed: $_" }
Write-Host "\nCreateAsset DLR300:"
$body = @{DEALERID='DLR300'; MSISDN='9009009004'; MPIN='0000'; BALANCE=100.5; STATUS='ACTIVE'; TRANSAMOUNT=0; TRANSTYPE='INITIAL'; REMARKS='smoke test'}
try { Invoke-RestMethod -Method Post -Uri "$base/api/assets" -Body ($body | ConvertTo-Json) -ContentType 'application/json' | ConvertTo-Json -Depth 5 | Write-Host } catch { Write-Host "Create failed: $_" }
Write-Host "\nReadAsset DLR300:"
try { Invoke-RestMethod "$base/api/assets/DLR300" | ConvertTo-Json -Depth 5 | Write-Host } catch { Write-Host "Read failed: $_" }
Write-Host "\nGetAssetHistory DLR300:"
try { Invoke-RestMethod "$base/api/assets/DLR300/history" | ConvertTo-Json -Depth 5 | Write-Host } catch { Write-Host "History failed: $_" }
