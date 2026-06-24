# Stellar Payment dApp

A simple Stellar Testnet payment dApp built with React. Connect your Freighter wallet, view your XLM balance, and send payments on the Stellar Testnet.

## Features

- Freighter wallet connect/disconnect
- XLM balance display
- Send XLM to any Stellar address
- Transaction feedback with success/error states

## Setup Instructions

1. **Install Freighter Wallet**
   - Install the [Freighter browser extension](https://freighter.app)
   - Create a wallet and switch to **Testnet**

2. **Run the app locally**

   ```bash
   cd stellar-payment-app
   npm install
   npm run dev
   ```

3. **Open in browser**
   - Navigate to `http://localhost:5173`
   - Click "Connect Freighter Wallet" and approve the connection

4. **Get testnet XLM**
   - Visit the [Stellar Lab Friendbot](https://laboratory.stellar.org/#account-creator?network=testnet)
   - Enter your wallet address to receive free testnet XLM

## Screenshots

Take these 3 screenshots and add them below:

1. **Wallet Connected State** - Freighter cüzdan bağlandıktan sonraki ekran (cüzdan adresi görünüyor)
2. **Balance Displayed** - XLM bakiyesinin ekranda göründüğü an
3. **Transaction Result** - Başarılı bir testnet işlemi sonrası "Balance sent successfully." mesajı ve Transaction ID

Replace the `(screenshot)` placeholders below with your actual image files.

### Wallet Connected & Balance Displayed

![Wallet Connected](screenshots/wallet-connected.png)

### Successful Testnet Transaction

![Transaction Result](screenshots/transaction-result.png)

## Tech Stack

- React 18
- Vite
- @stellar/stellar-sdk
- @stellar/freighter-api
