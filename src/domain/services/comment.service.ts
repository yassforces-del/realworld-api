// src/domain/services/comment.service.ts
import { Comment } from '../models/comment';
import { CommentRepositoryPort, CreateCommentInput, UpdateCommentInput } from '../ports/comment-repository.port';
import { AppError } from '../errors/app.error';

export class CommentService {
  // The domain layer depends exclusively on the port interface (dependency inversion)
  constructor(
    private readonly commentRepository: CommentRepositoryPort
  ) {}

  /**
   * Create a new comment for a specific article
   */
  async createComment(input: { body: string; articleSlug: string }, authorId: string): Promise<Comment> {
    if (!input.body.trim()) {
      throw AppError.badRequest('Comment body cannot be empty.');
    }

    // Map incoming data to the strict CreateCommentInput required by the repository
    const repositoryInput: CreateCommentInput = {
      body: input.body,
      articleSlug: input.articleSlug,
      authorId: authorId,
    };

    return this.commentRepository.create(repositoryInput);
  }

  /**
   * Retrieve all comments associated with an article slug
   */
  async getCommentsByArticleSlug(
    slug: string,
    limit?: number,
    cursorId?: string
  ): Promise<{ comments: Comment[]; hasNextPage: boolean; nextCursor: string | undefined }> {
    if (!slug) {
      throw AppError.badRequest('Article slug is required.');
    }
    return this.commentRepository.findByArticleSlug(slug, limit, cursorId);
  }

  /**
   * Update an existing comment with strict ownership verification
   */
  async updateComment(id: string, input: UpdateCommentInput, authorId: string): Promise<Comment> {
    if (!id) {
      throw AppError.badRequest('Comment ID is required for update.');
    }

    if (!input || Object.keys(input).length === 0) {
      throw AppError.badRequest('Update payload cannot be empty. At least one field must be provided for update.');
    }

    // 1. Fetch the existing comment
    const comment = await this.commentRepository.findById(id);
    if (!comment) {
      throw AppError.notFound('Comment not found.');
    }

    // 2. Business rule: Only the author of the comment is allowed to update it
    const isAuthor = comment.author.id === authorId;
    if (!isAuthor) {
      throw AppError.forbidden('Unauthorized: You are not the author of this comment.');
    }

    return this.commentRepository.update(id, input);
  }

  /**
   * Delete a comment with strict ownership verification
   */
  async deleteComment(id: string, authorId: string): Promise<void> {
    // 1. Fetch the existing comment
    const comment = await this.commentRepository.findById(id);
    if (!comment) {
      throw AppError.notFound('Comment not found.');
    }

    // 2. Business rule: Only the author of the comment is allowed to delete it
    const isAuthor = comment.author.id === authorId;
    if (!isAuthor) {
      throw AppError.forbidden('Unauthorized: You are not the author of this comment.');
    }

    // 3. Delegate execution to the infrastructure repository
    await this.commentRepository.delete(id);
  }
}
