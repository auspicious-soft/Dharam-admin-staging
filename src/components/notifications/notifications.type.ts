export type NotificationsType = {
  id: string;
  date: string;       // createdAt — when notification was created
  subject: string;    // title
  text: string;       // description
  isSent: boolean;    // ✅ true = already sent, false = scheduled
  sentOn: string;     // ✅ scheduled send date (shown when isSent is false)
};