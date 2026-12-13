const { PrismaClient } = require('../backend/node_modules/@prisma/client');

const prisma = new PrismaClient();

Promise.all([
  prisma.user.count(),
  prisma.interview.count(),
  prisma.question.count(),
  prisma.answer.count(),
  prisma.codingProblem.count(),
  prisma.resume.count(),
  prisma.recommendation.count()
]).then(async (counts) => {
  console.log(JSON.stringify({
    users: counts[0],
    interviews: counts[1],
    questions: counts[2],
    answers: counts[3],
    codingProblems: counts[4],
    resumes: counts[5],
    recommendations: counts[6]
  }, null, 2));
  await prisma.$disconnect();
}).catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
