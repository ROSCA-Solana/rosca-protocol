check program for syntax errors

cargo check -p rosca

node -e "const { Keypair } = require('@solana/web3.js'); const seed = new Uint8Array(32); for(let i=0;i<32;i++) seed[i]=i+1; const kp = Keypair.fromSeed(seed); console.log(kp.publicKey.toBase58());"
