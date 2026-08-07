#!/bin/bash
# Test dashboard summary endpoint bypassing http_proxy (which causes 502 on localhost in this workspace)
# Usage: ./scripts/test-dashboard-summary.sh
set -e
export NO_PROXY=localhost,127.0.0.1
export no_proxy=localhost,127.0.0.1
# Also bypass for curl explicitly
echo "→ Testing http://localhost:8090/api/custom/health"
curl --noproxy "*" -s -i http://localhost:8090/api/custom/health | head -n 20
echo ""
echo "→ Testing http://localhost:8090/api/custom/dashboard/summary"
curl --noproxy "*" -s http://localhost:8090/api/custom/dashboard/summary | jq . 2>/dev/null || curl --noproxy "*" -s http://localhost:8090/api/custom/dashboard/summary
echo ""
echo "If you still get 502, ensure PocketBase is running:"
echo "  cd server && GOCACHE=/tmp/go-cache NO_PROXY=localhost,127.0.0.1 go run . serve --http=0.0.0.0:8090"
