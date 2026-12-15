// src/presentation/http/controllers/article.controller.ts
import { Request, Response } from 'express';
import { ArticleService } from '../../../domain/services/article.service';
import { AppError } from '../../../domain/errors/app.error';
import { CreateArticleDto, UpdateArticleDto } from '../schemas/article.schema';

/**
 * Controller managing article CRUD operations, feeds, and favorites.
 */
export class ArticleController {
    constructor(private readonly articleService: ArticleService) {}

    /**
     * List articles with optional query filters (tag, author, favorited) and pagination.
     * GET /api/articles (Public Route)
     */
    public readonly listArticles = async (req: Request, res: Response): Promise<void> => {
        const tag = typeof req.query.tag === 'string' ? req.query.tag : undefined;
        const author = typeof req.query.author === 'string' ? req.query.author : undefined;
        const favorited = typeof req.query.favorited === 'string' ? req.query.favorited : undefined;
        const limit = req.query.limit ? Number(req.query.limit) : undefined;
        const offset = req.query.offset ? Number(req.query.offset) : undefined;

        const { articles, total } = await this.articleService.listArticles({
            tag,
            author,
            favorited,
            limit,
            offset,
        });

        res.status(200).json({ articles, articlesCount: total });
    };

    /**
     * Retrieve personalized feed of articles from followed users.
     * GET /api/articles/feed (Protected Route)
     */
    public readonly getFeed = async (req: Request, res: Response): Promise<void> => {
        if (!req.user) {
            throw AppError.unauthorized('Unauthorized');
        }

        const limit = Number(req.query.limit);
        const offset = Number(req.query.offset);


        const { articles, total } = await this.articleService.getFeed(req.user.id, {
            limit,
            offset,
        });

        res.status(200).json({ articles, articlesCount: total });
    };

    /**
     * Retrieve a single article by its slug.
     * GET /api/articles/:slug (Public Route)
     */
    public readonly getArticleBySlug = async (req: Request, res: Response): Promise<void> => {
        const { slug } = req.params;
        const article = await this.articleService.getArticleBySlug(slug);

        res.status(200).json({ article });
    };

    /**
     * Create a new article.
     * POST /api/articles (Protected Route)
     */
    public readonly createArticle = async (req: Request, res: Response): Promise<void> => {
        if (!req.user) {
            throw AppError.unauthorized('Unauthorized');
        }
        const authorId = req.user.id;
        const input: CreateArticleDto = req.body.article;

        const article = await this.articleService.createArticle(input, authorId);
        res.status(201).json({ article });
    };

    /**
     * Update an existing article.
     * PUT /api/articles/:id (Protected Route)
     */
    public readonly updateArticle = async (req: Request, res: Response): Promise<void> => {
        if (!req.user) {
            throw AppError.unauthorized('Unauthorized');
        }
        const authorId = req.user.id;
        const { id } = req.params;
        const input: UpdateArticleDto = req.body.article;

        const article = await this.articleService.updateArticle(id, input, authorId);
        res.status(200).json({ article });
    };

    /**
     * Delete an existing article.
     * DELETE /api/articles/:id (Protected Route)
     */
    public readonly deleteArticle = async (req: Request, res: Response): Promise<void> => {
        if (!req.user) {
            throw AppError.unauthorized('Unauthorized');
        }
        const authorId = req.user.id;
        const { id } = req.params;

        await this.articleService.deleteArticle(id, authorId);
        res.status(204).send();
    };

    /**
     * Favorite an article by its slug.
     * POST /api/articles/:slug/favorite (Protected Route)
     */
    public readonly favoriteArticle = async (req: Request, res: Response): Promise<void> => {
        if (!req.user) {
            throw AppError.unauthorized('Unauthorized');
        }

        const { slug } = req.params;
        const article = await this.articleService.favoriteArticle(slug, req.user.id);

        res.status(200).json({ article });
    };

    /**
     * Unfavorite an article by its slug.
     * DELETE /api/articles/:slug/favorite (Protected Route)
     */
    public readonly unfavoriteArticle = async (req: Request, res: Response): Promise<void> => {
        if (!req.user) {
            throw AppError.unauthorized('Unauthorized');
        }

        const { slug } = req.params;
        const article = await this.articleService.unfavoriteArticle(slug, req.user.id);

        res.status(200).json({ article });
    };
}
