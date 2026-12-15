// src/domain/services/tag.service.ts
import { ArticleRepositoryPort } from '../ports/article-repository.port';

export class TagService {
  constructor(private readonly articleRepository: ArticleRepositoryPort) {}

  async getAllTags(): Promise<string[]> {
    // the service now directly calls the repository method to fetch all tags
    return this.articleRepository.findAllTags();
  }
}
