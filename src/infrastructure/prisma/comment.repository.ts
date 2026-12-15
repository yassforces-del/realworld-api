import { PrismaClient } from '@prisma/client';
import { CommentRepositoryPort, CreateCommentInput, UpdateCommentInput } from '../../domain/ports/comment-repository.port';
import { Comment } from '../../domain/models/comment';
import { commentSelectPayload, toComment } from '../mappers/comment.mapper';
import { handlePrismaError } from './prisma-error.handler';

export class CommentRepository implements CommentRepositoryPort {
  // Shared payload template specifying which fields and counts to retrieve from the database
  private readonly commentSelect = commentSelectPayload;

  constructor(private readonly prisma: PrismaClient) {}

  // Centralized wrapper to safely execute database queries and catch/format Prisma exceptions
  private async run<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      handlePrismaError(error, 'Comment');
    }
  }

  async findByArticleSlug(
    slug: string,
    limit: number = 20,
    cursorId?: string
  ): Promise<{ comments: Comment[]; hasNextPage: boolean; nextCursor: string | undefined }> {
    return this.run(async () => {
      // Secure the limit between 1 and 100 (DoS & invalid input prevention)
      const safeLimit = Math.min(Math.max(limit, 1), 100);

      const comments = await this.prisma.comment.findMany({
        take: safeLimit + 1, // Enforce a strict upper bound (+1 to check for next page)
        ...(cursorId && {
          cursor: { id: cursorId },
          skip: 1, // Skip the cursor item itself (which was the last item of the previous page)
        }),
        where: {
          article: {
            slug: slug,
          },
        },
        select: this.commentSelect,
        orderBy: [
          { createdAt: 'desc' },
          { id: 'desc' },
        ],
      });

      let hasNextPage = false;
      let nextCursor: string | undefined = undefined;

      // If Prisma returned an extra element, there is a next page
      if (comments.length > safeLimit) {
        hasNextPage = true;
        comments.pop(); // Remove the extra item
        nextCursor = comments[comments.length - 1]?.id; // Last visible item becomes the next cursor
      }

      return {
        comments: comments.map(toComment),
        hasNextPage,
        nextCursor,
      };
    });
  }

  async findById(id: string): Promise<Comment | null> {
    return this.run(async () => {
      const comment = await this.prisma.comment.findUnique({
        where: { id },
        select: this.commentSelect,
      });

      return comment ? toComment(comment) : null;
    });
  }

  async create(input: CreateCommentInput): Promise<Comment> {
    return this.run(async () => {
      // Connect the comment atomically to both its author (User) and target Article using relational links
      const comment = await this.prisma.comment.create({
        data: {
          body: input.body,
          author: { connect: { id: input.authorId } },
          article: { connect: { slug: input.articleSlug } },
        },
        select: this.commentSelect,
      });

      return toComment(comment);
    });
  }

  async update(id: string, input: UpdateCommentInput): Promise<Comment> {
    return this.run(async () => {
      const comment = await this.prisma.comment.update({
        where: { id },
        data: input,
        select: this.commentSelect,
      });

      return toComment(comment);
    });
  }

  async delete(id: string): Promise<void> {
    return this.run(async () => {
      await this.prisma.comment.delete({
        where: { id },
      });
    });
  }
}
