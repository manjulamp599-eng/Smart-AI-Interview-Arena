-- AlterTable
ALTER TABLE "Answer" ADD COLUMN     "evaluationSource" TEXT NOT NULL DEFAULT 'demo';

-- AlterTable
ALTER TABLE "Interview" ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "generationSource" TEXT NOT NULL DEFAULT 'demo';
