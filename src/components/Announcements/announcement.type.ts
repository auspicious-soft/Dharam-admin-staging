// src/components/Announcements/announcements.type.ts

export type AnnouncementType = {
  id: string;
  date: string;       // createdAt
  subject: string;    // title
  text: string;       // description
  isSent: boolean;
  sentOn: string;
};