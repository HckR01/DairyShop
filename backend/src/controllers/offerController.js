const Offer = require("../models/Offer");
const { notifyCustomers } = require("../services/notificationService");
const { getLiveOfferQuery, isOfferLive } = require("../utils/offerUtils");

const normalizeCode = (code = "") => String(code).trim().toUpperCase();

const parseDate = (value, fieldName) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const error = new Error(`${fieldName} must be a valid date`);
    error.statusCode = 400;
    throw error;
  }
  return date;
};

const validateOffer = (offer) => {
  if (!offer.title?.trim() || !offer.description?.trim()) {
    const error = new Error("Title and description are required");
    error.statusCode = 400;
    throw error;
  }

  if (!/^[A-Z0-9_-]{3,30}$/.test(offer.code)) {
    const error = new Error("Offer code must use 3-30 letters, numbers, hyphens, or underscores");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(Number(offer.discountValue)) || Number(offer.discountValue) <= 0) {
    const error = new Error("Discount value must be greater than 0");
    error.statusCode = 400;
    throw error;
  }

  if (offer.discountType === "percentage" && Number(offer.discountValue) > 100) {
    const error = new Error("Percentage discount cannot be more than 100");
    error.statusCode = 400;
    throw error;
  }

  if (Number(offer.minOrderAmount) < 0) {
    const error = new Error("Minimum order amount cannot be negative");
    error.statusCode = 400;
    throw error;
  }

  if (offer.endsAt && new Date(offer.endsAt) <= new Date(offer.startsAt)) {
    const error = new Error("End time must be after the start time");
    error.statusCode = 400;
    throw error;
  }
};

const getActiveOffers = async (_req, res) => {
  try {
    const offers = await Offer.find(getLiveOfferQuery())
      .sort({ startsAt: -1, createdAt: -1 })
      .select("title description code discountType discountValue minOrderAmount startsAt endsAt");
    res.json(offers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllOffers = async (_req, res) => {
  try {
    const offers = await Offer.find({}).sort({ createdAt: -1 });
    res.json(offers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createOffer = async (req, res) => {
  try {
    const startsAt = parseDate(req.body.startsAt, "Start time") || new Date();
    const endsAt = parseDate(req.body.endsAt, "End time");
    const offer = new Offer({
      title: String(req.body.title || "").trim(),
      description: String(req.body.description || "").trim(),
      code: normalizeCode(req.body.code),
      discountType: req.body.discountType === "fixed" ? "fixed" : "percentage",
      discountValue: Number(req.body.discountValue),
      minOrderAmount: Number(req.body.minOrderAmount || 0),
      startsAt,
      endsAt,
      isActive: req.body.isActive !== false,
      createdBy: req.user._id,
    });

    validateOffer(offer);
    const createdOffer = await offer.save();

    if (isOfferLive(createdOffer)) {
      notifyCustomers({
        title: "New offer is live",
        message: `${createdOffer.title}: use ${createdOffer.code}`,
        type: "offer",
        data: { offer: createdOffer._id, url: "/offers" },
      }).catch((error) => console.error("Could not notify customers about offer", error));
    }

    res.status(201).json(createdOffer);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "That offer code already exists" });
    }
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

const updateOffer = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ message: "Offer not found" });

    const wasLive = isOfferLive(offer);
    const fields = ["title", "description", "discountType", "discountValue", "minOrderAmount", "isActive"];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) offer[field] = req.body[field];
    });
    if (req.body.code !== undefined) offer.code = normalizeCode(req.body.code);
    if (req.body.startsAt !== undefined) offer.startsAt = parseDate(req.body.startsAt, "Start time") || new Date();
    if (req.body.endsAt !== undefined) offer.endsAt = parseDate(req.body.endsAt, "End time");

    offer.title = String(offer.title || "").trim();
    offer.description = String(offer.description || "").trim();
    offer.code = normalizeCode(offer.code);
    offer.discountType = offer.discountType === "fixed" ? "fixed" : "percentage";
    offer.discountValue = Number(offer.discountValue);
    offer.minOrderAmount = Number(offer.minOrderAmount || 0);
    validateOffer(offer);

    const updatedOffer = await offer.save();
    if (!wasLive && isOfferLive(updatedOffer)) {
      notifyCustomers({
        title: "Offer is now live",
        message: `${updatedOffer.title}: use ${updatedOffer.code}`,
        type: "offer",
        data: { offer: updatedOffer._id, url: "/offers" },
      }).catch((error) => console.error("Could not notify customers about offer", error));
    }

    res.json(updatedOffer);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "That offer code already exists" });
    }
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

module.exports = { getActiveOffers, getAllOffers, createOffer, updateOffer };
