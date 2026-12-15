import { PrismaClient, Prisma } from '@prisma/client';

import { Article } from '../../domain/models/article';
import {
  ArticleRepositoryPort,
  CreateArticleInput,
  UpdateArticleInput,
  FindArticlesOptions,
} from '../../domain/ports/article-repository.port';
import {
  articleSelectPayload,
  toArticle,
} from '../mappers/article.mapper';
import { handlePrismaError } from './prisma-error.handler';

export class ArticleRepository implements ArticleRepositoryPort {
  // Standard PrismaClient injection decoupled from global logging event extensions
  constructor(private readonly prisma: PrismaClient) {}

  // Shared payload template specifying which fields and counts to retrieve from the database
  private readonly articleSelect = articleSelectPayload;

  // Centralized wrapper to safely execute database queries and catch/format Prisma exceptions
  private async run<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      handlePrismaError(error, 'Article');
    }
  }

  async findBySlug(slug: string): Promise<Article | null> {
    return this.run(async () => {
      const raw = await this.prisma.article.findUnique({
        where: { slug },
        select: this.articleSelect,
      });

      return raw ? toArticle(raw) : null;
    });
  }

  async findById(id: string): Promise<Article | null> {
    return this.run(async () => {
      const raw = await this.prisma.article.findUnique({
        where: { id },
        select: this.articleSelect,
      });

      return raw ? toArticle(raw) : null;
    });
  }

  async findMany(options?: FindArticlesOptions): Promise<{ articles: Article[]; total: number }> {
    return this.run(async () => {
      // 🔒 Security boundary: Cap the maximum query limit to 100 rows to prevent DoS memory starvation
      const limit = Math.min(options?.limit ?? 20, 100);
      const offset = options?.offset ?? 0;

      const where: Prisma.ArticleWhereInput = {};

      // Dynamic filtering based on specific tag presence
      if (options?.tag) {
        where.tagList = {
          has: options.tag,
        };
      }

      // Dynamic filtering based on relational author details
      if (options?.author) {
        where.author = {
          username: options.author,
        };
      }

      // Dynamic filtering based on users who favorited this article
      if (options?.favorited) {
        where.favoritedBy = {
          some: { username: options.favorited },
        };
      }

      // Execute both pagination and data counter in parallel to maximize performance and avoid N+1 query locks
      const [rawList, total] = await Promise.all([
        this.prisma.article.findMany({
          where,
          take: limit,
          skip: offset,
          select: this.articleSelect,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.article.count({ where }),
      ]);

      return {
        articles: rawList.map(toArticle),
        total,
      };
    });
  }

  async findFeed(userId: string, options?: FindArticlesOptions): Promise<{ articles: Article[]; total: number }> {
    return this.run(async () => {
      // 🔒 Security boundary: Cap the maximum query limit to 100 rows to prevent DoS memory starvation
      const limit = Math.min(options?.limit ?? 20, 100);
      const offset = options?.offset ?? 0;

      // Filter articles to only show authors followed by the current user
      const where: Prisma.ArticleWhereInput = {
        author: {
          followedBy: {
            some: { id: userId },
          },
        },
      };

      // Parallel execution for optimized timeline/feed generation
      const [rawList, total] = await Promise.all([
        this.prisma.article.findMany({
          where,
          take: limit,
          skip: offset,
          select: this.articleSelect,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.article.count({ where }),
      ]);

      return {
        articles: rawList.map(toArticle),
        total,
      };
    });
  }

  async create(input: CreateArticleInput): Promise<Article> {
    return this.run(async () => {
      const raw = await this.prisma.article.create({
        data: {
          title: input.title,
          slug: input.slug,
          description: input.description,
          body: input.body,
          tagList: input.tagList ?? [],
          author: { connect: { id: input.authorId } }, // Relate the article to an existing user via reference
        },
        select: this.articleSelect,
      });

      return toArticle(raw);
    });
  }

  async update(id: string, input: Partial<UpdateArticleInput>): Promise<Article> {
    return this.run(async () => {
      const data: Prisma.ArticleUpdateInput = {};

      // Safely map incoming updates without overwriting unprovided fields with undefined
      if (input.title !== undefined) data.title = input.title;
      if (input.slug !== undefined) data.slug = input.slug;
      if (input.description !== undefined) data.description = input.description;
      if (input.body !== undefined) data.body = input.body;
      if (input.tagList !== undefined) data.tagList = input.tagList;

      const raw = await this.prisma.article.update({
        where: { id },
        data,
        select: this.articleSelect,
      });

      return toArticle(raw);
    });
  }

  async delete(id: string): Promise<void> {
    return this.run(async () => {
      await this.prisma.article.delete({
        where: { id },
      });
    });
  }

  async favorite(articleId: string, userId: string): Promise<Article> {
    return this.run(async () => {
      // A single Prisma update with relational connect is already atomic
      const raw = await this.prisma.article.update({
        where: { id: articleId },
        data: {
          favoritedBy: { connect: { id: userId } },
        },
        select: this.articleSelect,
      });

      return toArticle(raw);
    });
  }

  async unfavorite(articleId: string, userId: string): Promise<Article> {
    return this.run(async () => {
      // A single Prisma update with relational disconnect is already atomic
      const raw = await this.prisma.article.update({
        where: { id: articleId },
        data: {
          favoritedBy: { disconnect: { id: userId } },
        },
        select: this.articleSelect,
      });

      return toArticle(raw);
    });
  }

  /**
   * Retrieves all unique tags across published articles,
   * deduplicated and sorted alphabetically.
   */
  async findAllTags(): Promise<string[]> {
    return this.run(async () => {
      const articles = await this.prisma.article.findMany({
        select: {
          tagList: true,
        },
      });

      const allTags = articles.flatMap((article) => article.tagList);

      return [...new Set(allTags)]
        .filter((tag) => tag !== null && tag.trim() !== '')
        .sort((a, b) => a.localeCompare(b));
    });
  }
}
