# Stellar Payment dApp

A simple Stellar Testnet payment dApp built with React. Connect with your Stellar secret key, view your XLM balance, and send payments on the Stellar Testnet.

## Features

- Wallet connect/disconnect with secret key
- XLM balance display
- Send XLM to any Stellar address
- Transaction feedback with success/error states

## Setup Instructions

1. **Get a testnet account**
   - Generate a keypair at [Stellar Lab](https://lab.stellar.org/account/fund)
   - Fund the account using Friendbot to get 10,000 free testnet XLM

2. **Run the app locally**

   ```bash
   cd stellar-payment-app
   npm install
   npm run dev
   ```

3. **Open in browser**
   - Navigate to `http://localhost:5173`
   - Enter your secret key (S...)
   - Click "Connect Wallet"

## Screenshots

### Wallet Connected & Balance Displayed

![Wallet Connected and Balance](screenshots/wallet-connected.PNG)

### Successful Testnet Transaction

![Transaction Result](screenshots/transaction-result.PNG)

## Tech Stack

- React 18
- Vite
- @stellar/stellar-sdk
- @stellar/freighter-api
