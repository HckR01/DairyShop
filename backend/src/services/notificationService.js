const Notification = require("../models/Notification");
const User = require("../models/User");

const createForRecipients = async (recipientIds, notification) => {
  const recipients = [...new Set(recipientIds.map((id) => id?.toString()).filter(Boolean))];
  if (!recipients.length) return [];

  return Notification.insertMany(
    recipients.map((recipient) => ({ recipient, ...notification })),
  );
};

const notifyUser = async (recipientId, notification) =>
  createForRecipients([recipientId], notification);

const notifyAdmins = async (notification) => {
  const admins = await User.find({ role: "admin", isActive: { $ne: false } }).select("_id");
  return createForRecipients(admins.map((admin) => admin._id), notification);
};

const notifyCustomers = async (notification) => {
  const customers = await User.find({ role: "customer", isActive: { $ne: false } }).select("_id");
  return createForRecipients(customers.map((customer) => customer._id), notification);
};

module.exports = { notifyUser, notifyAdmins, notifyCustomers };
