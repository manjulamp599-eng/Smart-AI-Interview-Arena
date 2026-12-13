require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const prisma = require('../config/db');

async function main() {
  const problems = [
    ['Two Sum', 'Given an integer array and target, return indices of two numbers that add to the target.', 'Easy', 'Arrays', '[2,7,11,15]\n9', '[0,1]', 'Use each element once'],
    ['Valid Palindrome', 'Check whether a string reads the same forward and backward after removing non-alphanumeric characters.', 'Easy', 'Strings', '"A man, a plan, a canal: Panama"', 'true', 'Ignore case and symbols'],
    ['Binary Search', 'Find the index of a target value in a sorted array.', 'Medium', 'Searching', '[-1,0,3,5,9,12]\n9', '4', 'O(log n) expected'],
    ['Merge Intervals', 'Merge all overlapping intervals and return the merged intervals.', 'Medium', 'Sorting', '[[1,3],[2,6],[8,10]]', '[[1,6],[8,10]]', 'Intervals are integer pairs'],
    ['Second Highest Salary', 'Write a SQL query to return the second highest salary.', 'Medium', 'SQL', 'salaries table', 'second highest value', 'Return null if none exists']
  ];
  if (await prisma.codingProblem.count() === 0) {
    for (const [title, description, difficulty, topic, exampleInput, exampleOutput, constraints] of problems) {
      await prisma.codingProblem.create({ data: { title, description, difficulty, topic, exampleInput, exampleOutput, constraints } });
    }
  }
  const email = 'demo@aimockarena.local';
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: 'Demo Candidate', email, password: await bcrypt.hash('Demo@123', 12), targetRole: 'Full Stack Developer', experienceLevel: 'Intermediate', skills: ['JavaScript','React','Node.js','SQL'] }
  });
  console.log('Seed complete: demo account demo@aimockarena.local / Demo@123');
}

main().finally(() => prisma.$disconnect());
