import { CategoryId, CategoryInfo, Difficulty, Question } from '../../types/game';
import { AppError } from '../middlewares/error.middleware';
import { repository } from '../prisma/repository';

export const questionService = {
  async getCategories(): Promise<CategoryInfo[]> {
    return repository.listCategories();
  },

  async getOfficialQuestions(filters?: {
    category?: CategoryId;
    difficulty?: Difficulty;
  }): Promise<Question[]> {
    return repository.listQuestions({ ...filters, isCustom: false });
  },

  async getCustomQuestions(authorId?: string): Promise<Question[]> {
    const allCustom = await repository.listQuestions({ isCustom: true });
    if (!authorId) return allCustom;
    return allCustom;
  },

  async saveCustomQuestion(
    userId: string,
    input: {
      id?: string;
      category: CategoryId;
      difficulty: Difficulty;
      prompt: string;
      options: [string, string, string, string];
      correctIndex: 0 | 1 | 2 | 3;
      explanation: string;
    },
  ): Promise<Question> {
    const user = await repository.getUserById(userId);
    if (!user) {
      throw new AppError(404, 'Utilisateur introuvable');
    }
    try {
      return await repository.createOrUpdateCustomQuestion(user.id, user.username, input);
    } catch (err) {
      if ((err as Error).message === 'FORBIDDEN_QUESTION') {
        throw new AppError(403, 'Vous ne pouvez modifier que vos propres questions');
      }
      throw err;
    }
  },

  async deleteCustomQuestion(questionId: string, userId: string): Promise<void> {
    try {
      const deleted = await repository.deleteCustomQuestion(questionId, userId);
      if (!deleted) {
        throw new AppError(404, 'Question personnalisée introuvable');
      }
    } catch (err) {
      if ((err as Error).message === 'FORBIDDEN_QUESTION') {
        throw new AppError(403, 'Vous ne pouvez supprimer que vos propres questions');
      }
      throw err;
    }
  },
};
