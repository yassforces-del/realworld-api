import { Prisma } from '@prisma/client';
import { Comment } from '../../domain/models/comment';
import { publicUserSelectPayload, toUserWithCounts } from './user.mapper'; // 👈 Utiliser publicUserSelectPayload

export const commentSelectPayload = {
  id: true,
  body: true,
  articleId: true,
  authorId: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: publicUserSelectPayload, // 🌍 using payload public (without email)
  },
} as const;

export type PrismaCommentWithRelations = Prisma.CommentGetPayload<{
  select: typeof commentSelectPayload;
}>;

export function toComment(raw: PrismaCommentWithRelations): Comment {
  return {
    id: raw.id,
    body: raw.body,
    articleId: raw.articleId,
    authorId: raw.authorId,
    author: toUserWithCounts(raw.author),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}