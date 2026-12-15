export interface Notification {
  id: string;
  userId: string;       // L'utilisateur qui reçoit la notification
  triggerId: string;    // L'utilisateur qui a déclenché l'action (follow, like, comment)
  type: 'FOLLOW' | 'LIKE' | 'COMMENT'; // En majuscules pour correspondre à l'enum Prisma
  message: string;
  isRead: boolean;
  createdAt: Date;
}
