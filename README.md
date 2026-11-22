# Real-Time Cricket Player Auction & Drafting System (PlayerDraft)

A complete, production-ready, real-time **Cricket Player Auction & Drafting Web Application** built with **Laravel 11**, **Laravel Reverb (WebSockets)**, **React 18 (Inertia.js + Vite)**, **Tailwind CSS**, and **MySQL**.

Designed with a high-contrast monochrome dark broadcast aesthetic (`bg-black`, `zinc-950`, `zinc-900`, crisp white typography, projector-friendly live digits, and zero-latency real-time synchronization).

---

## 1. Tech Stack & Architecture
- **Backend:** Laravel 11 (PHP 8.3+)
- **Frontend:** React 18 via Inertia.js + Laravel Breeze + Tailwind CSS
- **Real-Time WebSockets Engine:** Laravel Reverb + Laravel Echo (`ShouldBroadcastNow` for zero-latency instant updates)
- **Database:** MySQL with strict ACID transactions and `SELECT ... FOR UPDATE` row-level locking to prevent concurrent bid race conditions
- **Audio Feedback:** Synthesized zero-dependency Web Audio API sound effects (gavel hammer clack, bid chimes, countdown warning ticks, buzzer) with mute toggle
- **Visuals:** Canvas Confetti on player hammer down

---

## 2. Business Rules & Domain Logic

### A. Structure & Entities
- **6 Teams**, each managed by a dedicated Team Manager (`MANAGER` role).
  1. **Dhaka Dynamites** (`DD`, `#3b82f6` - Blue)
  2. **Chittagong Vikings** (`CV`, `#ef4444` - Red)
  3. **Sylhet Strikers** (`SS`, `#10b981` - Green)
  4. **Khulna Titans** (`KT`, `#f59e0b` - Amber)
  5. **Rajshahi Royals** (`RR`, `#8b5cf6` - Violet)
  6. **Barisal Bulls** (`BB`, `#ec4899` - Pink)
- **1 Chief Auctioneer / Admin** (`ADMIN` role) who controls the auction block, countdown clock, hammer down, and passes.
- **9 Categories (`A` to `I`)** sorted strictly by player expertise (`sort_order` 1 to 9).
- **54 Players Total** (strictly **6 players per category**).
- Every team must draft strictly **9 players** (strictly **1 player from each category A through I**).

### B. Pricing & Bidding Rules
- **Base Prices (decreases by 50 TK per category):**
  - **Category A:** Base `500 TK` | Opening Bid `550 TK`
  - **Category B:** Base `450 TK` | Opening Bid `500 TK`
  - **Category C:** Base `400 TK` | Opening Bid `450 TK`
  - **Category D:** Base `350 TK` | Opening Bid `400 TK`
  - **Category E:** Base `300 TK` | Opening Bid `350 TK`
  - **Category F:** Base `250 TK` | Opening Bid `300 TK`
  - **Category G:** Base `200 TK` | Opening Bid `250 TK`
  - **Category H:** Base `150 TK` | Opening Bid `200 TK`
  - **Category I:** Base `100 TK` | Opening Bid `150 TK`
- **Bid Increment:** Strictly `+50 TK` per bid.
- **First Bid Rule:** For every player brought to stage, bidding opens at `base_price + 50` (`opening_bid`). Subsequent bids increment by `+50 TK`.
- **Self-Bid Prevention:** A team that currently holds the highest bid cannot bid against itself.
- **One Player Per Category Rule:** Once a team wins a player in a category, that team is immediately locked out from bidding on remaining players in that category.

### C. Dynamic Max-Bid Guard (Critical Domain Constraint)
- Every team starts with an identical budget of **5,000 TK** (hard cap).
- A team is NEVER allowed to overspend in an early category such that it cannot afford the base prices of remaining future categories.
- **Formula Enforced on Both Backend API & Frontend UI:**
  $$\text{Reserve} = \sum_{c \in \text{other unfilled categories}} \text{base\_price}(c)$$
  $$\text{MaxBid} = \text{Remaining Budget} - \text{Reserve}$$
- If the next required bid `B_next > MaxBid`, the bid is strictly rejected with a detailed explanation and the UI button is disabled.

---

## 3. Seeded Accounts & Instant Role Switcher

For seamless evaluation, use the **Instant Role Switcher dropdown** in the top navigation bar to switch identities in 1 click without re-logging in.

| Name | Role | Email | Password |
|---|---|---|---|
| **Chief Auctioneer** | `ADMIN` | `admin@auction.local` | `password` |
| **Dhaka Manager** | `MANAGER` | `dhaka@auction.local` | `password` |
| **Chittagong Manager** | `MANAGER` | `chittagong@auction.local` | `password` |
| **Sylhet Manager** | `MANAGER` | `sylhet@auction.local` | `password` |
| **Khulna Manager** | `MANAGER` | `khulna@auction.local` | `password` |
| **Rajshahi Manager** | `MANAGER` | `rajshahi@auction.local` | `password` |
| **Barisal Manager** | `MANAGER` | `barisal@auction.local` | `password` |

---

## 4. How to Run the Application

### 1. Start the Laravel HTTP Server
```powershell
php artisan serve
```
Accessible at: `http://localhost:8000`

### 2. Start the Laravel Reverb WebSockets Server
```powershell
php artisan reverb:start
```
Runs on `localhost:8080` (configured in `.env`).

### 3. Re-compiling Frontend (if needed)
```powershell
npm run build
# Or for live HMR:
npm run dev
```

### 4. Running the Test Suite
```powershell
php artisan test --filter=AuctionBiddingTest
```
All unit & feature tests verify the dynamic max-bid guard, self-bid prevention, opening bids, increments, and one-player-per-category rules.
