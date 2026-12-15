import { User } from './user';
import { Article } from './article';

export interface Comment {
  id: string;
  body: string;  
  articleId: string;
  article?: Article;   
  authorId: string;
  author: User;     
  createdAt: Date;
  updatedAt: Date;
}
