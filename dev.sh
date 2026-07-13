#!/bin/bash

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

IP=$(hostname -I | awk '{print $1}')

echo ""
echo -e "  ➜  Local:   ${GREEN}http://localhost:5173/${NC}"
echo -e "  ➜  Network: ${YELLOW}http://${IP}:5173/${NC}"
echo ""

vite --clearScreen false 2>&1 | grep -v -E "Local:|Network:|press h"