# ROSCA Protocol Technical Specification

The ROSCA (Rotating Savings and Credit Association) protocol is a decentralized, peer-to-peer savings and credit system built on Solana using the Anchor framework. It allows groups of individuals to pool funds and distribute the total pot to one member each cycle in a rotating fashion.

## 1. Architectural Overview

### The "Buffer Round" Model
To ensure protocol safety and Sybil resistance, ROSCA uses a **Buffer Round (Round 0)** system:
1. **Round 0**: Every member contributes the `contribution_amount` into the vault. No payout occurs.
2. **Round 1+**: Members contribute again. At the end of the round, the **previous round's pot** is paid to the current winner.
3. **Collateralization**: This ensures the vault always holds exactly one round's worth of total contributions as a security buffer. In the final round, this buffer is refunded to members (minus any slashes/fees).

### Identity & Reputation
Participation requires a one-time registration. The protocol tracks:
- **KYC Status**: Verified by an off-chain authority.
- **Reputation Score**: A dynamic score (0-100) that increases with on-time contributions and decreases significantly with misses.
- **Slashing**: Members missing 2 contributions in a single pod are ejected, and their security deposit is forfeited to the pod treasury.

---

## 2. Program State

### MemberAccount
Global profile for a single wallet.
- **Seeds**: `[b"member", wallet_pubkey]`
- **Fields**:
  - `wallet`: Member's public key.
  - `kyc_verified`: Boolean status.
  - `reputation_score`: Current score (Default: 50).
  - `missed_count`: Total misses across the protocol.
  - `identity_hash`: SHA-256 hash for Sybil resistance.

### PodAccount
The state for a specific savings circle.
- **Seeds**: `[b"pod", pod_id]`
- **Fields**:
  - `status`: `Forming`, `Active`, `Paused`, `Completed`, `Disputed`.
  - `members`: List of Public Keys (Max 50).
  - `rotation_order`: The order in which members receive the pot.
  - `contribution_amount`: USDC needed per round.
  - `cycle_duration_days`: Time between rotations.
  - `current_round`: Current iteration (0 = Buffer round).
  - `rotation_index`: Index of the current winner in `rotation_order`.

---

## 3. Instruction Reference

### `register_member`
Initializes a user's global profile.
- **Accounts**: `[signer] member`, `[init] member_account`, `system_program`.

### `create_pod`
Initializes a new savings circle.
- **Parameters**: `pod_id`, `contribution_amount`, `cycle_duration_days`, `max_members`, `is_private`, `yield_enabled`, `rotation_type`.
- **Logic**: Creator pays protocol fee, becomes Member #1. Pod enters `Forming` status.

### `join_pod`
Adds a member to a forming pod.
- **Accounts**: `[signer] member`, `[mut] pod_account`, `[optional, signer] creator_approval`.
- **Logic**: Member pays protocol fee. If `is_private` is true, creator must co-sign.

### `start_pod`
Moves the pod to `Active`.
- **Logic**: Only callable by the creator. Sets the first deadline (`cycle_end_timestamp`).

### `contribute`
Submits USDC for the current round.
- **Accounts**: `[signer] member`, `[mut] pod_account`, `[mut] vault`, `token_program`.
- **Logic**: Verifies member is not ejected and hasn't contributed this round. Transfers USDC to the vault. Updates reputation (+5).

### `trigger_rotation`
Processes the pot payout and advances the round.
- **Logic**:
  - Callable by anyone (crank) if deadline passed or all members contributed.
  - **Round 0**: No payout.
  - **Round 1+**: Transfers `vault_balance - current_round_deposits` to the winner.
  - Advances `rotation_index` and `current_round`.

### `claim_refund`
Refunds the security deposit after pod completion.
- **Logic**: Checks `pod.status == Completed`. Returns the original contribution to the member.

---

## 4. Real-World Example: "The Weekly Sol-Savers"

**Scenario**: 4 friends (Alice, Bob, Charlie, Dave) want to save $1,000 each over 4 weeks.

1. **Setup**:
   - Alice creates a Pod with `contribution_amount = 250 USDC` and `cycle_duration_days = 7`.
2. **Forming**:
   - Bob, Charlie, and Dave join. Everyone is KYC verified.
3. **Round 0 (Buffer)**:
   - All 4 contribute 250 USDC. Vault balance = 1,000 USDC. No payout.
4. **Round 1**:
   - Everyone contributes another 250 USDC. Vault = 2,000 USDC.
   - Alice (1st in rotation) receives 1,000 USDC (the Round 0 pool).
5. **Round 2-4**:
   - Process repeats for Bob, Charlie, and Dave.
6. **Completion**:
   - After Round 4, the vault still has 1,000 USDC (the Round 4 deposits).
   - Everyone calls `claim_refund` and gets their final 250 USDC back.

---

## 5. Integration Guide

### Sequential vs. Parallel Calls

| Action | Capability | Note |
| :--- | :--- | :--- |
| **Registration** | Parallel | Users can register independently of any pod. |
| **Joining** | Parallel | Multiple users can join a pod simultaneously (handled by Solana's queue). |
| **Contributions** | **Parallel Client-Side** | Members can submit contributions at any time during the cycle. |
| **Rotation** | **Sequential** | `trigger_rotation` can only be called once the preconditions are met and advances state. |

### Sequential Workflow Path
1. `register_member` (One-time)
2. `create_pod`
3. `join_pod` (Repeat for each member)
4. `start_pod` (Once full)
5. `contribute` (Every member, every round)
6. `trigger_rotation` (Once per round)
7. `claim_refund` (At the end)

---

## 6. Error Codes & Constraints

- **PodFull**: Exceeding `max_members` (Max 50).
- **NotKycVerified**: Action blocked by verification status.
- **MemberEjected**: Blocked after 2 missed contributions.
- **CycleNotEnded**: Attempting to rotate before the deadline or full contribution.
