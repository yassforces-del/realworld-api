// src/presentation/http/controllers/comment.controller.ts
import { Request, Response } from 'express';
import { CommentService } from '../../../domain/services/comment.service';
import { AppError } from '../../../domain/errors/app.error';
import { CreateCommentDto, UpdateCommentDto } from '../schemas/comment.schema';

export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  /**
   * Create a new comment for a specific article
   * POST /api/articles/:slug/comments (Protected Route)
   */
  createComment = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const authorId = req.user.id;
    const { slug } = req.params;
    const dto: CreateCommentDto = req.body.comment;

    const input = {
      body: dto.body,
      articleSlug: slug,
    };

    const comment = await this.commentService.createComment(input, authorId);
    res.status(201).json({ comment });
  };

  /**
   * Retrieve all comments associated with an article
   * GET /api/articles/:slug/comments (Public Route)
   */
  getByArticleSlug = async (req: Request, res: Response): Promise<void> => {
    const { slug } = req.params;

    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const rawCursorId = req.query.cursorId;
    const cursorId = typeof rawCursorId === 'string' ? rawCursorId : undefined;

    const result = await this.commentService.getCommentsByArticleSlug(slug, limit, cursorId);
    res.status(200).json(result);
  };

  /**
   * Update an existing comment with strict ownership verification
   * PUT /api/comments/:id (Protected Route)
   */
  updateComment = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const { id } = req.params;
    const dto: UpdateCommentDto = req.body.comment;

    const updatedComment = await this.commentService.updateComment(id, dto, req.user.id);
    res.status(200).json({ comment: updatedComment });
  };

  /**
   * Delete a comment with strict ownership verification
   * DELETE /api/comments/:id (Protected Route)
   */
  deleteComment = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const authorId = req.user.id;
    const { id } = req.params;

    await this.commentService.deleteComment(id, authorId);
    res.status(204).send();
  };
}
