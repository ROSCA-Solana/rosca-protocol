#!/bin/bash
# Generate a secure Solana keypair for production use.
# Usage:
#   ./scripts/generate-keypair.sh backend-authority
#   ./scripts/generate-keypair.sh crank-signer
#
# Output:
#   keys/<name>.json        — Full keypair (SECRET — never commit!)
#   keys/<name>.pubkey.txt  — Public key only (safe to share)

set -euo pipefail

NAME="${1:?Usage: $0 <keypair-name>}"
DIR="$(dirname "$0")/../keys"

mkdir -p "$DIR"

KEY_FILE="$DIR/$NAME.json"
PUB_FILE="$DIR/$NAME.pubkey.txt"

if [ -f "$KEY_FILE" ]; then
  echo "⚠️  Keypair already exists: $KEY_FILE"
  echo "    Delete it first if you want to regenerate."
  exit 1
fi

# Generate using Solana CLI
solana-keygen new --outfile "$KEY_FILE" --no-passphrase --silent

# Extract and save public key
PUBKEY=$(solana-keygen pubkey "$KEY_FILE")
echo "$PUBKEY" > "$PUB_FILE"

echo "✅ Keypair generated!"
echo "   Secret:  $KEY_FILE  (NEVER commit this)"
echo "   Pubkey:  $PUBKEY"
echo ""
echo "Next steps:"
echo "  1. Update constants.rs BACKEND_AUTHORITY_PUBKEY with: $PUBKEY"
echo "  2. Add 'keys/' to your .gitignore"
echo "  3. Back up $KEY_FILE securely (password manager, encrypted drive)"
