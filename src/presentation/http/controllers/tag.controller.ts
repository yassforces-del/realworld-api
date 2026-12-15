// src/presentation/http/controllers/tag.controller.ts
import { Request, Response } from 'express';
import { TagService } from '../../../domain/services/tag.service';

export class TagController {
  constructor(private readonly tagService: TagService) {}

  /**
   * Retrieve the list of all available tags
   * GET /api/tags (Public Route)
   */
  getAllTags = async (_req: Request, res: Response): Promise<void> => {
    const tags = await this.tagService.getAllTags();
    res.status(200).json({ tags });
  };
}