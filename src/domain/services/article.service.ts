import { Article } from '../../domain/models/article';
import { 
    ArticleRepositoryPort, 
    CreateArticleInput, 
    UpdateArticleInput,
    FindArticlesOptions,
} from '../../domain/ports/article-repository.port';
import { AppError } from '../../domain/errors/app.error';

/**
 * Command type representing the raw input received from the presentation layer,
 * omitting system-generated fields like slug and authorId.
 */
export type CreateArticleCommand = Omit<CreateArticleInput, 'slug' | 'authorId'>;

export class ArticleService {
    constructor(
        private readonly articleRepository: ArticleRepositoryPort
    ) {}

    /**
     * Generate a clean, URL-friendly slug from the article title.
     */
    private generateSlug(title: string): string {
        return title
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^[-]+|[-]+$/g, '');
    }

    /**
     * Retrieve a single article by its unique slug.
     */
    async getArticleBySlug(slug: string): Promise<Article> {
        const article = await this.articleRepository.findBySlug(slug);
        if (!article) {
            throw AppError.notFound('Article not found.');
        }
        return article;
    }

    /**
     * List articles with optional filters (tag, author, favorited) and pagination.
     */
    async listArticles(options?: FindArticlesOptions): Promise<{ articles: Article[]; total: number }> {
        return this.articleRepository.findMany(options);
    }

    /**
     * Retrieve the personalized feed of articles from followed authors.
     */
    async getFeed(userId: string, options?: FindArticlesOptions): Promise<{ articles: Article[]; total: number }> {
        return this.articleRepository.findFeed(userId, options);
    }

    /**
     * Create a new article for a verified author.
     */
    async createArticle(input: CreateArticleCommand, authorId: string): Promise<Article> {
        const slug = this.generateSlug(input.title);

        return this.articleRepository.create({
            ...input,
            slug,
            authorId,
        });
    }

    /**
     * Update an existing article after verifying ownership and existence.
     */
    async updateArticle(id: string, input: UpdateArticleInput, authorId: string): Promise<Article> {
        if (!input || Object.keys(input).length === 0) {
            throw AppError.badRequest('Update payload cannot be empty.');
        }

        const article = await this.articleRepository.findById(id);
        if (!article) {
            throw AppError.notFound('Article not found.');
        }

        const isAuthor = article.author.id === authorId;
        if (!isAuthor) {
            throw AppError.forbidden('Not authorized to update this article.');
        }

        const updateData: Partial<UpdateArticleInput> & { slug?: string } = { ...input };
        if (input.title) {
            updateData.slug = this.generateSlug(input.title);
        }

        return this.articleRepository.update(id, updateData);
    }

    /**
     * Delete an article after verifying ownership and existence.
     */
    async deleteArticle(id: string, authorId: string): Promise<void> {
        const article = await this.articleRepository.findById(id);
        if (!article) {
            throw AppError.notFound('Article not found.');
        }

        const isAuthor = article.author.id === authorId;
        if (!isAuthor) {
            throw AppError.forbidden('Not authorized to delete this article.');
        }

        await this.articleRepository.delete(id);
    }

    /**
     * Mark an article as favorite for the authenticated user.
     */
    async favoriteArticle(slug: string, userId: string): Promise<Article> {
        const article = await this.articleRepository.findBySlug(slug);
        if (!article) {
            throw AppError.notFound('Article not found.');
        }

        return this.articleRepository.favorite(article.id, userId);
    }

    /**
     * Remove an article from the authenticated user's favorites.
     */
    async unfavoriteArticle(slug: string, userId: string): Promise<Article> {
        const article = await this.articleRepository.findBySlug(slug);
        if (!article) {
            throw AppError.notFound('Article not found.');
        }

        return this.articleRepository.unfavorite(article.id, userId);
    }
}
