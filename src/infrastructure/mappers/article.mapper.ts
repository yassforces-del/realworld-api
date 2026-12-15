import { Prisma } from '@prisma/client';
import { Article } from '../../domain/models/article';
import { publicUserSelectPayload, toUserWithCounts } from './user.mapper';

export const articleSelectPayload = {
    id: true,
    slug: true,
    title: true,
    description: true,
    body: true,
    tagList: true, 
    createdAt: true,
    updatedAt: true,
    author: {
        select: publicUserSelectPayload, // 🌍 use of the public selection (without email) for the author
    },
    _count: {
        select: {
            favoritedBy: true,
        },
    },
} as const;

export type PrismaArticleWithRelations = Prisma.ArticleGetPayload<{
    select: typeof articleSelectPayload;
}>;

export function toArticle(raw: PrismaArticleWithRelations): Article {
    return {
        id: raw.id,
        slug: raw.slug,
        title: raw.title,
        description: raw.description,
        body: raw.body,
        tagList: raw.tagList ?? [],
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
        author: toUserWithCounts(raw.author),
        favoritesCount: raw._count?.favoritedBy ?? 0,
    };
}