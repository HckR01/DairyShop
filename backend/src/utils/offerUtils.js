const getLiveOfferQuery = (now = new Date()) => ({
  isActive: true,
  startsAt: { $lte: now },
  $or: [{ endsAt: null }, { endsAt: { $gte: now } }],
});

const isOfferLive = (offer, now = new Date()) =>
  Boolean(
    offer &&
      offer.isActive &&
      new Date(offer.startsAt) <= now &&
      (!offer.endsAt || new Date(offer.endsAt) >= now),
  );

module.exports = { getLiveOfferQuery, isOfferLive };
