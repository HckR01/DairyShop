export interface Offer {
  _id: string
  title: string
  description: string
  code: string
  discountType: "percentage" | "fixed"
  discountValue: number
  minOrderAmount: number
  startsAt: string
  endsAt: string | null
  isActive?: boolean
  createdAt?: string
}

export const offerDiscountLabel = (offer: Offer) =>
  offer.discountType === "fixed"
    ? `Rs.${offer.discountValue} OFF`
    : `${offer.discountValue}% OFF`

export const offerValidityLabel = (offer: Offer) => {
  if (!offer.endsAt) return "Always available"

  return `Valid till ${new Date(offer.endsAt).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`
}
