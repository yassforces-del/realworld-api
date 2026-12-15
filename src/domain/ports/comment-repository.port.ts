import { Comment } from '../models/comment';

export interface CreateCommentInput {
  body: string;
  articleSlug: string;
  authorId: string;
}

export interface UpdateCommentInput {
  body?: string;
}

export interface CommentRepositoryPort {
  findByArticleSlug(slug: string, limit?: number, cursorId?: string): Promise<{ 
    comments: Comment[]; 
    hasNextPage: boolean; 
    nextCursor: string | undefined 
  }>;
  findById(id: string): Promise<Comment | null>;
  create(input: CreateCommentInput): Promise<Comment>;
  update(id: string, input: UpdateCommentInput): Promise<Comment>;
  delete(id: string): Promise<void>;
}
