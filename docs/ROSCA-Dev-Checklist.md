# ROSCA Protocol — Development Checklist

> Colosseum Frontier Hackathon · April 6 – May 11, 2026  
> Track every task. Commit to GitHub daily. Post weekly updates on Colosseum.

---

## 🛠️ PHASE 0 — Tools Installation & Environment Setup

> Complete this before writing a single line of code. Do it in order.

### 0.1 Core System Tools

- [x] Install **Node.js 20 LTS** via nvm
- [x] Install **pnpm**
- [x] Install **Rust**
- [x] Install **Git** and configure
- [x] Install **VS Code**
- [x] Install VS Code extensions:
  - [x] `rust-analyzer`
  - [x] `Anchor`
  - [x] `Prettier`
  - [x] `ESLint`

---

### 0.2 Solana Toolchain

- [x] Install **Solana CLI**
- [x] Generate deployer keypair
- [x] Configure Solana for devnet
- [x] Airdrop devnet SOL

---

### 0.3 Anchor Framework

- [x] Install **avm** (Anchor Version Manager)
- [x] Install and activate Anchor
- [x] Verify Anchor builds correctly

---

### 0.4 Accounts & API Keys

> Apply for these immediately — some take 1-2 days to approve.

- [ ] **Helius** → https://helius.dev (instant, free tier)
  - [ ] Copy API key → save to password manager
- [ ] **Smile Identity** sandbox → https://smileidentity.com (may take 1-2 days)
  - [ ] Copy Partner ID and API key when approved
- [ ] **Railway** → https://railway.app (free tier)
- [ ] **Vercel** → https://vercel.com (free tier)
- [ ] **Firebase** → https://console.firebase.google.com
  - [ ] Enable Cloud Messaging (FCM)
  - [ ] Download service account JSON
- [ ] **GitHub** repo → create `rosca-protocol`, set to public
  - [ ] Push first commit today (even if empty README)

---

### 0.5 Wallet Setup for Testing

- [ ] Install **Phantom** browser extension → https://phantom.app
- [ ] Switch Phantom to **Devnet** mode (Settings → Developer Settings)
- [ ] Create a second test wallet in Phantom (to simulate second pod member)
- [ ] Airdrop devnet SOL to both wallets → https://faucet.solana.com

---

## 📦 PHASE 1 — Smart Contract Core (Week 1: Apr 6–12)

### 1.1 Repository Setup

- [x] Create monorepo root folder and initialize git
  ```bash
  mkdir rosca-protocol && cd rosca-protocol && git init
  ```
- [x] Create folder structure
  ```
  rosca-protocol/
  ├── programs/     ← Anchor smart contract
  ├── app/         ← Next.js frontend
  ├── api/         ← Node.js backend
  ├── shared/      ← shared TypeScript types + IDL
  └── README.md
  ```
- [x] Initialize Anchor inside `/programs`
- [x] Add dependencies to `programs/Cargo.toml` (anchor-lang 0.32.1, anchor-spl 0.32.1, spl-token ^7.0.0)
- [x] Create root `.gitignore`
- [x] Push initial commit to GitHub

---

### 1.2 Account Structs

- [x] Create `programs/src/state/mod.rs`
- [x] Register `state` and `errors` modules in `programs/src/lib.rs`
- [x] Create `programs/src/state/pod.rs` — `PodAccount` struct with:
  - [x] `pod_id: Pubkey`
  - [x] `creator: Pubkey`
  - [x] `members: Vec<Pubkey>` (max 50 — hard protocol cap)
  - [x] `contribution_amount: u64`
  - [x] `cycle_duration_days: u32`
  - [x] `current_round: u8`
  - [x] `rotation_index: u8`
  - [x] `cycle_end_timestamp: i64`
  - [x] `total_deposited: u64`
  - [x] `treasury_balance: u64`
  - [x] `status: PodStatus` enum (**Forming**, Active, Paused, Completed, Disputed)
  - [x] `max_members: u8`
  - [x] `is_private: bool` — **NEW**: If true, only creator can add members (invite-only). If false, any KYC-verified user can join. _Added to prevent unauthorized strangers from joining a pod and stealing funds._
  - [x] `yield_enabled: bool` — **NEW**: Creator opts in to DeFi yield at creation. If true, the security deposit buffer earns interest via Kamino Finance. _Added so pods can earn passive income on locked collateral._
  - [x] `rotation_type: RotationType` — **NEW**: enum (Sequential, MemberChoice, CreatorAssigned). _Added so the creator can choose how payout order is decided — automatic join order, member picks their slot, or creator assigns slots._
  - [x] `rotation_order: Vec<Pubkey>` — **NEW**: Payout order, separate from `members` (join order). `rotation_order[0]` gets the pot in Round 1, `rotation_order[1]` in Round 2, etc. _Added so slot selection is independent of when someone joined._
  - [x] `security_deposit_pool: u64` — **NEW**: Tracks locked funds from Round 0 (buffer round). Distributed equally to all members when pod completes + yield if enabled. _Added for the buffer round security model — ensures every member has skin in the game at all times._
  - [x] `yield_earned: u64` — **NEW**: Accumulated yield earned on the security deposit buffer. _Added to track DeFi earnings separately from the main treasury._
  - [x] `contributions_this_round: u8` — **NEW**: Tracks how many members have contributed in the current round. Resets each round. _Added to know when all members have paid and the round can close._
  - [x] Pre-calculated `SPACE` constant for Anchor account initialization
- [x] Create `PodStatus` enum: Forming, Active, Paused, Completed, Disputed
  - **NEW** `Forming` status: Pod is gathering members but hasn't started rounds yet. Creator must call `start_pod` to transition to Active. _Added so the creator controls when the clock starts ticking._
- [x] Create `RotationType` enum: Sequential, MemberChoice, CreatorAssigned — **NEW**
- [x] Create `programs/src/state/member.rs` — `MemberAccount` struct with:
  - [x] `wallet: Pubkey`
  - [x] `kyc_verified: bool`
  - [x] `reputation_score: u8`
  - [x] `contribution_count: u32`
  - [x] `missed_count: u8`
  - [x] `pods_completed: u16`
  - [x] `identity_hash: [u8; 32]`
  - [x] `created_at: i64`
  - [x] Pre-calculated `SPACE` constant for Anchor account initialization
- [x] Create `programs/src/errors.rs` with custom errors:
  - [x] `NotKycVerified`
  - [x] `PodFull`
  - [x] `AlreadyMember`
  - [x] `InvalidContributionAmount`
  - [x] `CycleNotEnded`
  - [x] `WrongMint`
  - [x] `UnauthorizedSigner`
  - [x] `PodNotActive`
  - [x] `MissedContribution`
  - [x] `NotPodCreator` — **NEW**: Only the creator can add members to a private pod or start the pod. _Added for creator-gated pod access control._
  - [x] `InsufficientProtocolFee` — **NEW**: Every member (including creator) pays a one-time protocol fee when joining/creating a pod. _Added as the protocol's revenue model._
  - [x] `PodNotForming` — **NEW**: Cannot join a pod after rounds have started. _Added to prevent late entries that could disrupt the rotation._
  - [x] `SecurityDepositIncomplete` — **NEW**: Buffer round (Round 0) must complete before any payouts begin. _Added for the buffer round security model._
  - [x] `YieldNotEnabled` — **NEW**: Guard for yield-related operations on non-yield pods.
  - [x] `InsufficientMembers` — **NEW**: Pod needs at least 2 members to start.
  - [x] `SlotAlreadyTaken` — **NEW**: Another member already claimed that rotation slot. _Added for MemberChoice rotation type._
  - [x] `InvalidSlotNumber` — **NEW**: Slot number is out of range (0 or > max_members).
  - [x] `RotationOrderIncomplete` — **NEW**: All rotation slots must be filled before `start_pod`. _Added to prevent starting with gaps in the payout order._
  - [x] `WrongRotationType` — **NEW**: Operation doesn't match the pod's rotation mode (e.g., picking a slot in Sequential mode).
- [x] Verify with `anchor build`

---

### 1.3 Instructions

- [x] Create `programs/rosca/src/instructions/mod.rs`
- [x] Create `programs/rosca/src/constants.rs` — **NEW**: Central file for protocol parameters (fee, reputation values, cycle limits)
- [x] **`register_member`** — **NEW**: One-time member registration (not in original checklist)
  - [x] Create MemberAccount PDA seeded by wallet
  - [x] Set initial reputation to 50 (neutral), KYC = false
  - _Added because MemberAccount must exist before joining/creating pods. Separates registration from pod operations._
- [x] **`create_pod`**
  - [x] Validate `max_members` between 2–50 (hard protocol cap)
  - [x] Validate `contribution_amount > 0`
  - [x] Validate `cycle_duration_days` between 7–365
  - [x] Validate creator is KYC verified
  - [x] Pay protocol fee (0.01 SOL) to treasury — **NEW**
  - [x] Initialize PodAccount PDA seeded by pod_id
  - [x] Set creator as first member, status = **Forming** (not Active)
  - [x] Handle `rotation_order` based on `RotationType` (Sequential/MemberChoice/CreatorAssigned) — **NEW**
  - [x] Accept `creator_slot` parameter for MemberChoice/CreatorAssigned — **NEW**
- [x] **`join_pod`**
  - [x] Validate `kyc_verified == true`
  - [x] Validate pod status == **Forming** (not Active, since pod hasn't started yet)
  - [x] Validate pod not full, caller not already a member
  - [x] For **private pods**: validate creator co-signed the transaction (optional `creator_approval` account) — **NEW**
  - [x] Pay protocol fee (0.01 SOL) to treasury — **NEW**
  - [x] Add member to `members` vec
  - [x] Handle rotation slot based on `RotationType` — **NEW**:
    - Sequential: auto-append to `rotation_order`
    - MemberChoice: member picks `preferred_slot`, validate not taken
    - CreatorAssigned: slot specified via `preferred_slot`
- [x] **`start_pod`** — **NEW** instruction (not in original checklist)
  - [x] Validate signer == creator
  - [x] Validate status == Forming, members >= 2
  - [x] Validate `rotation_order` is complete (all slots filled)
  - [x] Create USDC vault PDA token account (pod_account is authority)
  - [x] Set status = Active, start cycle timer
  - _Added so the creator controls when rounds begin, and members can review who joined._
- [x] **`contribute`**
  - [x] Validate pod is Active, caller is a member, not ejected
  - [x] Validate member hasn't already contributed this round (via `contributions_bitmap`) — **NEW**
  - [x] Transfer USDC from member → PDA vault (SPL Token CPI)
  - [x] Increment `total_deposited`, `contributions_this_round`, set bitmap bit
  - [x] Update member reputation: +5 (capped at 100)
  - [x] Update member `contribution_count`
- [x] **`trigger_rotation`**
  - [x] Can fire when `deadline passed` OR `all active members contributed` (allows early completion) — **NEW**
  - [x] **Round 0 (buffer round)**: No payout, record `security_deposit_pool` — **NEW**
  - [x] **Round 1+**: Payout = `vault.amount - total_deposited` (previous round's buffer) → winner
  - [x] Winner determined by `rotation_order[rotation_index]`
  - [x] PDA-signed CPI transfer from vault to winner's USDC account
  - [x] Advance `rotation_index`, `current_round`, reset `contributions_bitmap`
  - [x] If final round: set `status = Completed`
  - [x] Else: set next `cycle_end_timestamp`
  - [x] Callable by anyone (designed for crank service)
- [x] **`slash_member`**
  - [x] Validate called after deadline, member missed contribution (not in bitmap)
  - [x] Reduce `reputation_score` by 10 (configurable in constants)
  - [x] Increment `missed_count`
  - [x] If `missed_count >= 2`: eject from pod (set bit in `ejected_bitmap`) — **NEW**: uses bitmap instead of removing from vec
  - [x] Callable by anyone (designed for crank service)
- [x] **`claim_refund`** — **NEW** instruction (not in original checklist)
  - [x] Validate `status == Completed`
  - [x] Validate caller is a member, not ejected, not already claimed
  - [x] Calculate equal share of remaining vault balance (security deposit + yield)
  - [x] PDA-signed CPI transfer from vault to member's USDC account
  - [x] Mark as claimed in `claims_bitmap`
  - [x] Increment member's `pods_completed`
  - _Added because distributing to all members in one transaction would exceed compute limits. Each member claims individually._
- [x] **`close_pod`**
  - [x] Validate `status == Completed`, all eligible members have claimed
  - [x] Close vault token account (CPI), return rent to creator
  - [x] Close pod PDA account (`#[account(close)]`), return rent to creator
- [x] **`update_kyc`**
  - [x] Backend authority signs (TODO: add pubkey constraint before deployment)
  - [x] Set `kyc_verified = true` and `identity_hash` on MemberAccount

---

### 1.4 Tests & Deployment

- [x] Write TypeScript test: `create_pod` happy path
- [x] Write TypeScript test: `create_pod` fails if `max_members > 50` (Modified from 20)
- [x] Write TypeScript test: `join_pod` fails if not KYC verified
- [x] Write TypeScript test: `contribute` happy path, correct amount
- [x] Write TypeScript test: `contribute` fails with wrong amount
- [x] Write TypeScript test: `trigger_rotation` fails before cycle ends
- [x] Write TypeScript test: `trigger_rotation` correct winner receives funds
- [/] Write TypeScript test: `close_pod` treasury distributed correctly (Partial logic in lifecycle test)
- [x] All tests passing
  ```bash
  anchor test
  ```
- [x] Deploy to devnet
  ```bash
  anchor deploy --provider.cluster devnet
  ```
- [x] **Note Program ID:** `2LD3NvMtTp8ccsqFTJvFcWRaqBLhAaFwB5nKwTezY9Yc`
- [ ] Publish IDL to devnet
  ```bash
  anchor idl init --filepath target/idl/rosca.json <PROGRAM_ID>
  ```
- [ ] Verify on Solana Explorer (devnet): https://explorer.solana.com/?cluster=devnet
- [ ] Commit and push everything to GitHub
- [ ] Post **Week 1 update** on Colosseum platform

---

## 💰 PHASE 2 — Yield Integration + Automation (Week 2: Apr 13–19)

### 2.1 Kamino Finance Integration

- [ ] Read Kamino lending SDK docs → https://github.com/Kamino-Finance/klend-sdk
- [ ] Add Kamino dependency to `Cargo.toml`
- [ ] Modify `contribute` instruction:
  - [ ] After receiving USDC in PDA vault — CPI call to Kamino deposit
  - [ ] Receive kUSDC receipt tokens back into PDA
  - [ ] Track kUSDC balance in `PodAccount`
- [ ] Modify `trigger_rotation` instruction:
  - [ ] CPI call to Kamino withdraw (redeem kUSDC → USDC + yield)
  - [ ] Calculate yield = withdrawn - total_deposited
  - [ ] Send `total_deposited` to winner, add yield to `treasury_balance`
- [ ] Test on devnet with real Kamino devnet vaults
- [ ] Verify yield accrual works (use 1-day cycle for speed)

---

### 2.2 Crank Service

- [x] Install deps in `/api`
- [x] Create `src/services/crank.ts` (Implementation moved to dedicated `/crank` folder):
  - [x] Every 10 minutes: query all active pods on-chain
  - [x] For each pod: check `cycle_end_timestamp <= now`
  - [x] If yes: build + send `trigger_rotation` transaction
  - [x] Sign with backend signer keypair
- [x] Test crank on devnet

---

### 2.3 Security Hardening

- [ ] PDA ownership check on every instruction touching vault funds
- [ ] Re-entrancy guard on `trigger_rotation`
- [ ] Canonical USDC mint validation in `contribute`
  - Mainnet: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`
  - Devnet: use devnet USDC mint address
- [ ] Emergency pause instruction (program authority only)
- [ ] Re-run all tests after changes
- [ ] Redeploy to devnet, commit and push
- [ ] Post **Week 2 update** on Colosseum platform

---

## 📱 PHASE 3 — Frontend (Week 3: Apr 20–26)

### 3.1 Vite + MWA Bootstrap

- [x] Create **Vite + Tailwind 4** app
- [x] Install Solana + MWA dependencies
  ```bash
  pnpm add @solana/web3.js @solana-mobile/mobile-wallet-adapter-protocol
  pnpm add @tailwindcss/vite tailwind-merge clsx lucide
  ```
- [x] Create `.env`
- [x] Integrated **Mobile Wallet Adapter (MWA)** for native Android signing
- [x] Copy IDL to `shared/idl/rosca.json`
- [x] Create `main.ts` entry point with global styles

---

### 3.2 Mobile-First Components

- [x] `StatusBadge` — reusable status indicators for pods/members
- [x] `style.css` — Tailwind 4 configuration
- [/] `RotationUI` — visual representation of the pod rotation
- [/] `MWA Connection Flow` — deep-linking from mobile browser to wallet app

---

### 3.3 Pages & Features

- [ ] `/` — Landing page (Pure MWA mobile-first view)
- [ ] `/pods` — Active pods listing
- [ ] `/pods/[id]` — Detailed pod interaction
- [/] Native Android testing with local MWA simulator
- [/] PWA Configuration for "Add to Home Screen"

---

## 🔌 PHASE 4 — KYC, Backend & Notifications (Week 4: Apr 27–May 3)

### 4.1 Backend API Setup

- [x] Init Node.js project in `/api`
- [x] Create `tsconfig.json` and `src/server.ts`
- [x] Set up **Fastify** with routes and services structure

---

### 4.2 Database (Prisma + PostgreSQL)

- [x] Install Prisma
- [x] Define schema in `prisma/schema.prisma`:
  - [x] `Member` model
  - [x] `Pod` model
  - [x] `Dispute` model
- [x] Run initial migrations

---

### 4.3 KYC & Services (Smile Identity)

- [x] Create `src/services/kyc.ts`
- [x] Create `src/services/notifications.ts` (Firebase Admin integration)
- [x] Route `auth.ts` for JWT-based session management
- [x] Route `disputes.ts` for handling pod conflicts
- [/] Full end-to-end integration mapping

- [ ] Install SDK: `pnpm add smile-identity-core`
- [ ] Create `src/services/kyc.ts`:
  - [ ] `initiateVerification(wallet, idType)` → returns session URL
  - [ ] `verifyWebhook(payload, signature)` → validates HMAC
  - [ ] `processResult(wallet, result)` → calls `update_kyc` on-chain
- [ ] Route `POST /kyc/initiate` — requires JWT, returns Smile Identity redirect URL
- [ ] Route `POST /kyc/webhook` — validates signature, fires `update_kyc` instruction
- [ ] Test full KYC flow end-to-end on devnet sandbox

---

### 4.4 Helius Webhooks

- [ ] Install: `pnpm add helius-sdk`
- [ ] Create webhook in Helius dashboard for your Program ID
- [ ] Route `POST /webhooks/helius`:
  - [ ] On contribution event: remind late members
  - [ ] On rotation event: notify winner + all members
- [ ] Test webhook delivery on devnet

---

### 4.5 Push Notifications (Firebase)

- [ ] Install: `pnpm add firebase-admin`
- [ ] Create `src/services/notifications.ts`:
  - [ ] `sendContributionReminder(wallet)` — 24h before deadline
  - [ ] `sendRotationAlert(wallet, amount)` — notify winner
  - [ ] `sendLateWarning(wallet)` — missed deadline warning
- [ ] Route `POST /notifications/register` — save FCM token to DB
- [ ] Test push notification on real mobile device
- [ ] Deploy API to Railway
- [ ] Post **Week 4 update** on Colosseum platform

---

## 🚀 PHASE 5 — Polish & Submission (Week 5: May 4–11)

### 5.1 End-to-End Testing

- [ ] Full pod lifecycle test on devnet with 2 real wallets:
  - [ ] Wallet A creates pod
  - [ ] Wallet B passes KYC and joins
  - [ ] Both contribute USDC
  - [ ] Crank triggers rotation automatically
  - [ ] Winner receives correct USDC amount
  - [ ] Yield appears in pod treasury
- [ ] Test KYC flow with Smile Identity sandbox
- [ ] Test push notifications on real device
- [ ] Test PWA install on Android and iOS
- [ ] Test on slow 3G (Chrome DevTools throttle)
- [ ] Fix all bugs found

---

### 5.2 Demo Video

- [ ] Record 3-minute video using **Loom** → https://loom.com
  - [ ] 0:00–0:30 — The problem: "Someone always runs with the pot"
  - [ ] 0:30–1:00 — The solution in one sentence
  - [ ] 1:00–2:00 — Live devnet demo (create → join → contribute → rotation → yield)
  - [ ] 2:00–2:30 — Global cultural angle + market size
  - [ ] 2:30–3:00 — Why now, traction, close
- [ ] Upload to YouTube (unlisted)
- [ ] **Video URL:** `_________________________________`

---

### 5.3 GitHub Polish

- [ ] Write full `README.md` (description, architecture, setup, live links)
- [ ] Verify all tests pass: `anchor test`
- [ ] Verify frontend builds: `pnpm build`
- [ ] Verify backend builds: `pnpm build`
- [ ] Repo is public with clean commit history from Day 1

---

### 5.4 Colosseum Submission

- [ ] Log in to arena.colosseum.org → Frontier Hackathon → Submit Project
- [ ] Project name: `ROSCA Protocol`
- [ ] Tagline: `The world's rotating savings circles, finally trustless and yield-bearing on Solana.`
- [ ] Track: `Consumer`
- [ ] GitHub repo URL: `_________________________________`
- [ ] Live demo URL (Vercel): `_________________________________`
- [ ] Demo video URL: `_________________________________`
- [ ] Project description pasted in full
- [ ] Confirm all 5 weekly progress updates were posted
- [ ] **Submit ✅**

---

## 📅 Weekly Colosseum Progress Updates

> Required. Judges dock teams that go silent.

- [ ] Week 1 post (by Apr 12) — Anchor program on devnet, all instructions tested
- [ ] Week 2 post (by Apr 19) — Kamino yield live, crank running
- [ ] Week 3 post (by Apr 26) — Frontend on Vercel, PWA installable
- [ ] Week 4 post (by May 3) — KYC + backend deployed on Railway
- [ ] Week 5 post (by May 11) — Demo recorded, submission filed

---

## 🔑 Environment Variables Tracker

> Fill in as you get each key. Never commit this to GitHub.

```bash
# Solana
HELIUS_API_KEY=
PROGRAM_ID=
BACKEND_SIGNER_KEYPAIR=        # JSON array of private key bytes

# Database
DATABASE_URL=                  # Railway PostgreSQL URL

# Cache / Queue
REDIS_URL=                     # Upstash Redis URL

# KYC
SMILE_IDENTITY_API_KEY=
SMILE_IDENTITY_PARTNER_ID=

# Notifications
FIREBASE_SERVICE_ACCOUNT=      # JSON string of service account

# Auth
JWT_SECRET=                    # random 32+ char string

# Frontend (NEXT_PUBLIC_ prefix required)
NEXT_PUBLIC_SOLANA_RPC=
NEXT_PUBLIC_PROGRAM_ID=
NEXT_PUBLIC_NETWORK=devnet
NEXT_PUBLIC_API_URL=
```

---

## 📌 Key Links

| Resource                 | URL                                         |
| ------------------------ | ------------------------------------------- |
| Colosseum Arena          | https://arena.colosseum.org                 |
| Helius RPC               | https://helius.dev                          |
| Smile Identity           | https://smileidentity.com                   |
| Kamino SDK               | https://github.com/Kamino-Finance/klend-sdk |
| Anchor Docs              | https://www.anchor-lang.com                 |
| Solana Docs              | https://docs.solana.com                     |
| Solana Explorer (devnet) | https://explorer.solana.com/?cluster=devnet |
| Solana Faucet            | https://faucet.solana.com                   |
| Railway                  | https://railway.app                         |
| Vercel                   | https://vercel.com                          |
| Firebase Console         | https://console.firebase.google.com         |
| Loom (demo video)        | https://loom.com                            |

---

_ROSCA Protocol · TechyTro Software · Colosseum Frontier 2026_
