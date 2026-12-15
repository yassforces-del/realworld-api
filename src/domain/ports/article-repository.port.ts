// src/domain/ports/article-repository.port.ts
import { Article } from '../models/article';

export interface CreateArticleInput {
  title: string;
  slug: string;
  description: string;
  body: string;
  tagList?: string[];
  authorId: string;
}

export interface UpdateArticleInput {
  title?: string;
  slug?: string;
  description?: string;
  body?: string;
  tagList?: string[];
}

export interface FindArticlesOptions {
  tag?: string;
  author?: string;
  favorited?: string;
  limit?: number;
  offset?: number;
}

export interface ArticleRepositoryPort {
  findBySlug(slug: string): Promise<Article | null>;
  findById(id: string): Promise<Article | null>;
  findMany(options?: FindArticlesOptions): Promise<{ articles: Article[]; total: number }>;
  findFeed(userId: string, options?: FindArticlesOptions): Promise<{ articles: Article[]; total: number }>;
  create(input: CreateArticleInput): Promise<Article>;
  update(id: string, input: UpdateArticleInput): Promise<Article>;
  delete(id: string): Promise<void>;
  favorite(articleId: string, userId: string): Promise<Article>;
  unfavorite(articleId: string, userId: string): Promise<Article>;
  findAllTags(): Promise<string[]>
}
