import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface WalletTransaction {
  id: string
  type: 'TOP_UP' | 'PAYMENT' | 'BONUS'
  method: 'BAKONG' | 'IN_APP' | 'ABA' | 'CARD'
  title: string
  amount: number
  bonus?: number
  status: 'COMPLETED' | 'PENDING'
  dateTime: string
}

export interface WalletStateStorage {
  balance: number
  loyaltyPoints: number
  walletId: string
  requirePinForPayment: boolean
  transactions: WalletTransaction[]
}

const STORAGE_KEY = 'shopkh_wallet_state_v1'

function formatNow(): string {
  return new Date().toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function loadInitialState(): WalletStateStorage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WalletStateStorage>
      return {
        balance: typeof parsed.balance === 'number' ? parsed.balance : 250.75,
        loyaltyPoints: typeof parsed.loyaltyPoints === 'number' ? parsed.loyaltyPoints : 1240,
        walletId: typeof parsed.walletId === 'string' ? parsed.walletId : '0887991349',
        requirePinForPayment: typeof parsed.requirePinForPayment === 'boolean' ? parsed.requirePinForPayment : true,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    balance: 250.75,
    loyaltyPoints: 1240,
    walletId: '0887991349',
    requirePinForPayment: true,
    transactions: [
      {
        id: 'TXN-88412-BK',
        type: 'TOP_UP',
        method: 'BAKONG',
        title: 'Bakong KHQR Top Up',
        amount: 50,
        status: 'COMPLETED',
        dateTime: 'Today • 09:30 AM',
      },
      {
        id: 'TXN-88309-APP',
        type: 'PAYMENT',
        method: 'IN_APP',
        title: 'Skincare Order Payment',
        amount: -24.5,
        status: 'COMPLETED',
        dateTime: 'Yesterday • 04:15 PM',
      },
    ],
  }
}

export const useWalletStore = defineStore('wallet', () => {
  const initial = loadInitialState()
  const balance = ref<number>(initial.balance)
  const loyaltyPoints = ref<number>(initial.loyaltyPoints)
  const walletId = ref<string>(initial.walletId)
  const requirePinForPayment = ref<boolean>(initial.requirePinForPayment)
  const transactions = ref<WalletTransaction[]>(initial.transactions)

  const persist = () => {
    try {
      const payload: WalletStateStorage = {
        balance: balance.value,
        loyaltyPoints: loyaltyPoints.value,
        walletId: walletId.value,
        requirePinForPayment: requirePinForPayment.value,
        transactions: transactions.value.slice(0, 25),
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // ignore storage errors
    }
  }

  const formattedBalance = computed(() =>
    balance.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  )

  function topUp(
    amount: number,
    method: 'BAKONG' | 'IN_APP' | 'ABA' | 'CARD',
    bonus: number = 0,
    txId?: string
  ): WalletTransaction {
    const cleanAmount = Math.max(0, Number(amount) || 0)
    const cleanBonus = Math.max(0, Number(bonus) || 0)
    const totalAdded = cleanAmount + cleanBonus
    balance.value = Number((balance.value + totalAdded).toFixed(2))
    loyaltyPoints.value += Math.round(cleanAmount * 2)

    const methodLabels: Record<WalletTransaction['method'], string> = {
      BAKONG: 'Bakong KHQR Top Up',
      IN_APP: 'In-App Instant Top Up',
      ABA: 'ABA Pay Top Up',
      CARD: 'Card Top Up',
    }

    const txn: WalletTransaction = {
      id: txId || `TXN-${Date.now().toString().slice(-6)}-BK`,
      type: 'TOP_UP',
      method,
      title: methodLabels[method],
      amount: totalAdded,
      bonus: cleanBonus > 0 ? cleanBonus : undefined,
      status: 'COMPLETED',
      dateTime: formatNow(),
    }
    transactions.value.unshift(txn)
    persist()
    return txn
  }

  function payFromWallet(amount: number, description: string = 'Order Payment'): WalletTransaction {
    const cleanAmount = Math.max(0, Number(amount) || 0)
    if (cleanAmount > balance.value) {
      throw new Error('Insufficient In-App Wallet balance. Please top up first.')
    }
    balance.value = Number((balance.value - cleanAmount).toFixed(2))
    const txn: WalletTransaction = {
      id: `PAY-${Date.now().toString().slice(-6)}-APP`,
      type: 'PAYMENT',
      method: 'IN_APP',
      title: description,
      amount: -cleanAmount,
      status: 'COMPLETED',
      dateTime: formatNow(),
    }
    transactions.value.unshift(txn)
    persist()
    return txn
  }

  function setRequirePinForPayment(enabled: boolean) {
    requirePinForPayment.value = enabled
    persist()
  }

  return {
    balance,
    loyaltyPoints,
    walletId,
    requirePinForPayment,
    transactions,
    formattedBalance,
    topUp,
    payFromWallet,
    setRequirePinForPayment,
  }
})
