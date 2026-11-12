import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/socket.js';

/**
 * Creates notifications in DB and pushes them in real time.
 * The actor (person who did the action) never notifies themselves.
 * A notification problem must never fail the main request (task already saved),
 * so errors are logged and swallowed.
 */
export const notifyUsers = async (userIds, { type, message, link, actor }) => {
  try {
    const recipients = [...new Set(userIds.map(String))].filter((id) => id !== String(actor));
    if (!recipients.length) return;

    const docs = await Notification.insertMany(
      recipients.map((recipient) => ({ recipient, type, message, link }))
    );
    docs.forEach((doc) => emitToUser(doc.recipient, 'notification:new', doc));
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
};