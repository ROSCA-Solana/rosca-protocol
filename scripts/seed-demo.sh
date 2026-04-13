#!/bin/bash
export PATH=$PATH:/home/techytro/.local/share/solana/install/active_release/bin
source /home/techytro/.nvm/nvm.sh

echo "🛠️ Starting Solana Validator..."
(solana-test-validator --reset -q &)
sleep 15

echo "🌱 Seeding Demo Data..."
cd /home/techytro/projects/rosca-protocol
export ANCHOR_PROVIDER_URL=http://127.0.0.1:8899
export ANCHOR_WALLET=/home/techytro/.config/solana/id.json

npx ts-node --transpile-only scripts/bootstrap-demo.ts

echo "✅ Seeding Complete!"
