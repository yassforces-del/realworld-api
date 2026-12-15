import { User } from './user';

export interface Article {
  id: string;
  slug: string;
  title: string;
  description: string;
  body: string;
  tagList: string[];
  author: User;
  createdAt: Date;
  updatedAt: Date;
  favoritesCount?: number;
  commentsCount?: number;
}
