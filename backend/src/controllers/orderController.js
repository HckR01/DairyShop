const Order = require('../models/Order');
const Cart = require('../models/Cart');
const User = require('../models/User');
const Offer = require('../models/Offer');
const { getLiveOfferQuery } = require('../utils/offerUtils');
const { notifyAdmins } = require('../services/notificationService');

const createOrder = async (req, res) => {
    try {
        const { shippingAddress, paymentMethod, offerCode } = req.body;

        // 1. Cart search
        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ message: "Cart khali hai" });
        }

        const itemsPrice = Number(cart.totalPrice);
        let appliedOffer = null;
        let discountAmount = 0;
        const normalizedOfferCode = String(offerCode || '').trim().toUpperCase();

        if (normalizedOfferCode) {
            appliedOffer = await Offer.findOne({
                ...getLiveOfferQuery(),
                code: normalizedOfferCode,
            });

            if (!appliedOffer) {
                return res.status(400).json({ message: "Offer code is invalid or has expired" });
            }

            if (itemsPrice < appliedOffer.minOrderAmount) {
                return res.status(400).json({
                    message: `This offer needs a minimum order of Rs.${appliedOffer.minOrderAmount}`,
                });
            }

            discountAmount = appliedOffer.discountType === 'percentage'
                ? Math.round((itemsPrice * appliedOffer.discountValue) / 100)
                : Number(appliedOffer.discountValue);
            discountAmount = Math.min(discountAmount, itemsPrice);
        }

        // 2. Order Create
        const deliveryFee = itemsPrice >= 300 ? 0 : 40;
        const order = new Order({
            user: req.user._id,
            orderItems: cart.items,
            shippingAddress,
            paymentMethod,
            itemsPrice,
            deliveryFee,
            discountAmount,
            offerCode: appliedOffer?.code,
            offer: appliedOffer?._id,
            totalPrice: Math.max(0, itemsPrice - discountAmount) + deliveryFee,
        });

        const createdOrder = await order.save();

        
        await User.findByIdAndUpdate(req.user._id, {
            address: `${shippingAddress.street}, ${shippingAddress.city} - ${shippingAddress.pincode}`
        });

        
        await Cart.findOneAndDelete({ user: req.user._id });

        notifyAdmins({
            title: `New order ORD${createdOrder._id.toString().slice(-6).toUpperCase()}`,
            message: `${req.user.name || 'A customer'} placed an order for Rs.${createdOrder.totalPrice}`,
            type: 'order',
            data: { order: createdOrder._id, url: '/admin' },
        }).catch((notificationError) => {
            console.error('Could not notify admins about new order', notificationError);
        });

        res.status(201).json({
            message: "Order successful aur address save ho gaya!",
            order: createdOrder
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getMyOrders = async (req, res) => {
    try {
        
        const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

const getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('user', 'name email');
        
        if (!order) {
            return res.status(404).json({ message: "Order nahi mila" });
        }

        // Ensuring that a user can only view their own order OR admin views it
        const orderUserId = order.user ? order.user._id.toString() : null;
        
        if (req.user.role !== 'admin' && orderUserId !== req.user._id.toString()) {
            return res.status(401).json({ message: "Unauthorised access" });
        }
        
        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createOrder,
    getMyOrders,
    getOrderById
};
