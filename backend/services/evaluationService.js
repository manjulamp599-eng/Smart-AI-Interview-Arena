const scores = [
  'overallScore',
  'technicalScore',
  'relevanceScore',
  'completenessScore',
  'clarityScore',
  'communicationScore'
];

function isStringArray(value) {
  return Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string' && item.trim().length > 0);
}

function validateEvaluation(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Groq returned an invalid evaluation object');
  }

  for (const key of scores) {
    if (!Number.isInteger(value[key]) || value[key] < 0 || value[key] > 100) {
      throw new Error(`Groq returned an invalid ${key}`);
    }
  }

  for (const key of ['strengths', 'weaknesses', 'suggestions']) {
    if (!isStringArray(value[key])) {
      throw new Error(`Groq returned an invalid ${key} list`);
    }
  }

  if (typeof value.feedback !== 'string' || !value.feedback.trim()) {
    throw new Error('Groq returned invalid feedback text');
  }

  return {
    overallScore: value.overallScore,
    technicalScore: value.technicalScore,
    relevanceScore: value.relevanceScore,
    completenessScore: value.completenessScore,
    clarityScore: value.clarityScore,
    communicationScore: value.communicationScore,
    strengths: value.strengths,
    weaknesses: value.weaknesses,
    suggestions: value.suggestions,
    feedback: value.feedback.trim()
  };
}

function validateQuestion(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Groq returned an invalid question object');
  }

  for (const key of ['questionText', 'topic', 'difficulty', 'context']) {
    if (typeof value[key] !== 'string' || !value[key].trim()) {
      throw new Error(`Groq returned invalid ${key}`);
    }
  }

  if (!['Beginner', 'Intermediate', 'Advanced'].includes(value.difficulty)) {
    throw new Error('Groq returned an unsupported question difficulty');
  }

  return {
    questionText: value.questionText.trim(),
    topic: value.topic.trim(),
    difficulty: value.difficulty,
    context: value.context.trim()
  };
}

function adaptiveDifficulty(currentDifficulty, lastScore) {
  const levels = ['Beginner', 'Intermediate', 'Advanced'];
  const currentIndex = levels.indexOf(currentDifficulty);
  if (currentIndex < 0 || typeof lastScore !== 'number') return currentDifficulty;
  if (lastScore >= 80) return levels[Math.min(currentIndex + 1, levels.length - 1)];
  if (lastScore < 50) return levels[Math.max(currentIndex - 1, 0)];
  return currentDifficulty;
}

module.exports = { validateEvaluation, validateQuestion, adaptiveDifficulty };
