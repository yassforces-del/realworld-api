import { ArticleService } from './article.service';
import { ArticleRepositoryPort } from '../ports/article-repository.port';
import { AppError } from '../errors/app.error';
import { Article } from '../models/article';

describe('ArticleService (Unit Tests)', () => {
  let articleService: ArticleService;
  let mockArticleRepository: jest.Mocked<ArticleRepositoryPort>;

  const fakeArticle: Article = {
    id: 'article-1',
    slug: 'mon-premier-article',
    title: 'Mon premier article',
    description: 'Description test',
    body: 'Contenu test',
    tagList: ['nodejs'],
    createdAt: new Date(),
    updatedAt: new Date(),
    favoritesCount: 0,
    author: {
      id: 'author-123',
      email: 'yassine@test.com',
      username: 'yassine',
      bio: undefined,
      image: undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  beforeEach(() => {
    mockArticleRepository = {
      findById: jest.fn(),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
      findFeed: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      favorite: jest.fn(),
      unfavorite: jest.fn(),
    } as unknown as jest.Mocked<ArticleRepositoryPort>;

    articleService = new ArticleService(mockArticleRepository);
  });

  it('should generate a clean URL slug when creating an article', async () => {
    const createSpy = jest
      .spyOn(mockArticleRepository, 'create')
      .mockResolvedValue(fakeArticle);

    await articleService.createArticle(
      {
        title: 'Mon Premier Article !',
        description: 'Desc',
        body: 'Body',
        tagList: ['nodejs'],
      },
      'author-123'
    );

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: 'mon-premier-article',
        authorId: 'author-123',
      })
    );
  });

  it('should throw 404 NotFound when article slug does not exist', async () => {
    jest.spyOn(mockArticleRepository, 'findBySlug').mockResolvedValue(null);

    await expect(articleService.getArticleBySlug('inexistant')).rejects.toThrow(
      AppError.notFound('Article not found.')
    );
  });

  it('should throw 403 Forbidden when a non-author tries to delete an article', async () => {
    jest.spyOn(mockArticleRepository, 'findById').mockResolvedValue(fakeArticle);
    const deleteSpy = jest.spyOn(mockArticleRepository, 'delete');

    await expect(
      articleService.deleteArticle('article-1', 'autre-utilisateur-999')
    ).rejects.toThrow(AppError.forbidden('Not authorized to delete this article.'));

    expect(deleteSpy).not.toHaveBeenCalled();
  });
});
