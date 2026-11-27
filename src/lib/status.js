export const STATUS = {
  en_attente: {
    label: 'À attribuer',
    label_en: 'Unassigned',
    hint: 'En attente d’un livreur',
    hint_en: 'Waiting for a courier',
    tone: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  acceptee: {
    label: 'Livreur assigné',
    label_en: 'Courier assigned',
    hint: 'Le livreur va au retrait',
    hint_en: 'The courier is heading to pickup',
    tone: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  retiree: {
    label: 'Colis retiré',
    label_en: 'Picked up',
    hint: 'Preuve de retrait enregistrée',
    hint_en: 'Pickup proof saved',
    tone: 'bg-indigo-100 text-indigo-900 border-indigo-200',
  },
  en_route: {
    label: 'En route',
    label_en: 'On the way',
    hint: 'Le livreur se dirige vers le client',
    hint_en: 'The courier is heading to the customer',
    tone: 'bg-primary/10 text-primary border-primary/20',
  },
  livree: {
    label: 'Livré',
    label_en: 'Delivered',
    hint: 'Remise validée par code',
    hint_en: 'Handover confirmed by code',
    tone: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  annulee: {
    label: 'Annulée',
    label_en: 'Cancelled',
    hint: 'Course annulée',
    hint_en: 'Delivery cancelled',
    tone: 'bg-neutral-200 text-neutral-700 border-neutral-300',
  },
};

export const PAYMENT_STATUS = {
  en_attente: { label: 'Paiement à la remise', label_en: 'Paid on delivery', tone: 'text-muted-foreground' },
  sequestre: { label: 'Montant sous séquestre', label_en: 'Amount in escrow', tone: 'text-secondary' },
  libere: { label: 'Payé au livreur', label_en: 'Paid to courier', tone: 'text-emerald-700' },
  rembourse: { label: 'Remboursé', label_en: 'Refunded', tone: 'text-muted-foreground' },
};

export const ACTIVE_STATUSES = ['en_attente', 'acceptee', 'retiree', 'en_route'];

export const TIMELINE_STEPS = [
  { key: 'en_attente', label: 'Course créée', label_en: 'Delivery created' },
  { key: 'acceptee', label: 'Livreur assigné', label_en: 'Courier assigned' },
  { key: 'retiree', label: 'Colis retiré', label_en: 'Package picked up' },
  { key: 'en_route', label: 'En route', label_en: 'On the way' },
  { key: 'livree', label: 'Livré', label_en: 'Delivered' },
];

export const stepIndex = (status) => {
  if (status === 'annulee') return -1;
  const i = TIMELINE_STEPS.findIndex((s) => s.key === status);
  return i < 0 ? 0 : i;
};

export const PAYMENT_LABEL = {
  mobile_money: 'Mobile Money',
  cash: 'Espèces à la remise',
};

export const PAYMENT_LABEL_EN = {
  mobile_money: 'Mobile Money',
  cash: 'Cash on delivery',
};