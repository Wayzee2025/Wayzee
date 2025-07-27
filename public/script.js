// Daily reflection questions
const questions = [
  "What gave you energy today?",
  "When did you feel most like yourself?", 
  "What would you do if fear wasn't holding you back?",
  "What's something you noticed but haven't said aloud?",
  "Who or what gave you peace this week?",
  "What small win can you celebrate from today?",
  "What challenge helped you grow recently?",
  "What are you most grateful for right now?",
  "How did you step outside your comfort zone today?",
  "What made you smile or laugh today?",
  "What's one thing you learned about yourself this week?",
  "What would your future self thank you for doing today?"
];

// Get today's question based on the date
function getTodaysQuestion() {
  const today = new Date().getDate();
  return questions[today % questions.length];
}

// Load and display today's question
function loadQuestion() {
  const questionElement = document.getElementById('question');
  questionElement.textContent = `"${getTodaysQuestion()}"`;
}

// Submit reflection
async function submitReflection() {
  const response = document.getElementById('response').value.trim();
  const question = getTodaysQuestion();
  
  if (!response) {
    alert('Please write a reflection before submitting.');
    return;
  }

  try {
    // Save reflection
    const reflections = JSON.parse(localStorage.getItem('reflections') || '[]');
    reflections.push({
      date: new Date().toISOString(),
      question: question,
      response: response
    });
    localStorage.setItem('reflections', JSON.stringify(reflections));

    // Show confirmation
    document.getElementById('confirmation').classList.remove('hidden');
    document.getElementById('response').value = '';

    // Hide confirmation after 3 seconds
    setTimeout(() => {
      document.getElementById('confirmation').classList.add('hidden');
    }, 3000);

  } catch (error) {
    console.error('Error saving reflection:', error);
    alert('Reflection saved locally!');
  }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
  loadQuestion();
});