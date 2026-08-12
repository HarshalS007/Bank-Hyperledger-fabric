#!/usr/bin/env bash
BASE="http://localhost:3000"
set -euo pipefail
echo "--- HEALTH ---"
curl -sS "$BASE/health" | jq .

echo "--- INIT ---"
curl -sS -X POST "$BASE/api/assets/init" | jq .

echo "--- GET ALL ---"
curl -sS "$BASE/api/assets" | jq .

echo "--- CREATE DLR301 ---"
cat <<EOF > /tmp/asset.json
{
  "DEALERID": "DLR301",
  "MSISDN": "9009009005",
  "MPIN": "0000",
  "BALANCE": 250.75,
  "STATUS": "ACTIVE",
  "TRANSAMOUNT": 0,
  "TRANSTYPE": "INITIAL",
  "REMARKS": "smoke test"
}
EOF
curl -sS -X POST -H "Content-Type: application/json" -d @/tmp/asset.json "$BASE/api/assets" | jq .

echo "--- READ DLR301 ---"
curl -sS "$BASE/api/assets/DLR301" | jq .

echo "--- HISTORY DLR301 ---"
curl -sS "$BASE/api/assets/DLR301/history" | jq .
