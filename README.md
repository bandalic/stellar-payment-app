# Stellar Payment dApp

A simple Stellar Testnet payment dApp built with React. Connect with your Stellar secret key, view your XLM balance, and send payments on the Stellar Testnet.

## Features

- Wallet connect/disconnect (Freighter extension OR secret key)
- XLM balance display
- Send XLM to any Stellar address
- Transaction feedback with success/error states

## Setup Instructions

1. **Get a testnet account**
   - Option A: Install [Freighter wallet](https://freighter.app) extension and create an account, then switch to **Test Net** in settings
   - Option B: Generate a keypair at [Stellar Lab](https://lab.stellar.org/account/fund)

2. **Fund your account**
   - If using Freighter, copy your public key (G...) and visit:
     `https://friendbot.stellar.org?addr=YOUR_PUBLIC_KEY`

3. **Run the app locally**

   ```bash
   cd stellar-payment-app
   npm install
   npm run dev
   ```

4. **Open in browser**
   - Navigate to `http://localhost:5173`
   - Click **Connect with Freighter** (if using Freighter) OR paste your secret key
   - Select amount and destination, click **Send**

## Screenshots

### Wallet Connected — Balance Displayed (Freighter)

![Wallet Connected and Balance](screenshots/wallet-connected.PNG)

### Successful Testnet Transaction

![Transaction Result](screenshots/transaction-result.PNG)

## Tech Stack

- React 18
- Vite
- @stellar/stellar-sdk
- @stellar/freighter-api
