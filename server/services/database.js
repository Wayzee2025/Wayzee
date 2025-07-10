const fs = require('fs').promises;
const path = require('path');

// Simple file-based database for development
const DB_PATH = path.join(__dirname, '../data');
const USERS_FILE = path.join(DB_PATH, 'users.json');
const GOALS_FILE = path.join(DB_PATH, 'goals.json');
const SUBGOALS_FILE = path.join(DB_PATH, 'subgoals.json');
const JOURNAL_ENTRIES_FILE = path.join(DB_PATH, 'journal_entries.json');

// Initialize database
async function initDatabase() {
  try {
    await fs.mkdir(DB_PATH, { recursive: true });
    
    // Initialize files if they don't exist
    const files = [USERS_FILE, GOALS_FILE, SUBGOALS_FILE, JOURNAL_ENTRIES_FILE];
    
    for (const file of files) {
      try {
        await fs.access(file);
      } catch (error) {
        await fs.writeFile(file, JSON.stringify([], null, 2));
      }
    }
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

// Helper functions to read/write JSON files
async function readJsonFile(filePath) {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
    return [];
  }
}

async function writeJsonFile(filePath, data) {
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
    throw error;
  }
}

// User operations
async function createUser(userData) {
  const users = await readJsonFile(USERS_FILE);
  users.push(userData);
  await writeJsonFile(USERS_FILE, users);
  return userData;
}

async function getUserByEmail(email) {
  const users = await readJsonFile(USERS_FILE);
  return users.find(user => user.email === email);
}

async function getUserById(id) {
  const users = await readJsonFile(USERS_FILE);
  return users.find(user => user.id === id);
}

async function updateUser(id, updates) {
  const users = await readJsonFile(USERS_FILE);
  const userIndex = users.findIndex(user => user.id === id);
  
  if (userIndex === -1) {
    throw new Error('User not found');
  }
  
  users[userIndex] = { ...users[userIndex], ...updates };
  await writeJsonFile(USERS_FILE, users);
  return users[userIndex];
}

// Goal operations
async function createGoal(goalData) {
  const goals = await readJsonFile(GOALS_FILE);
  goals.push(goalData);
  await writeJsonFile(GOALS_FILE, goals);
  return goalData;
}

async function getGoalsByUserId(userId) {
  const goals = await readJsonFile(GOALS_FILE);
  return goals.filter(goal => goal.userId === userId);
}

async function getGoalById(id) {
  const goals = await readJsonFile(GOALS_FILE);
  return goals.find(goal => goal.id === id);
}

async function updateGoal(id, updates) {
  const goals = await readJsonFile(GOALS_FILE);
  const goalIndex = goals.findIndex(goal => goal.id === id);
  
  if (goalIndex === -1) {
    throw new Error('Goal not found');
  }
  
  goals[goalIndex] = { ...goals[goalIndex], ...updates };
  await writeJsonFile(GOALS_FILE, goals);
  return goals[goalIndex];
}

// Sub-goal operations
async function createSubGoal(subGoalData) {
  const subGoals = await readJsonFile(SUBGOALS_FILE);
  subGoals.push(subGoalData);
  await writeJsonFile(SUBGOALS_FILE, subGoals);
  return subGoalData;
}

async function getSubGoalsByGoalId(goalId) {
  const subGoals = await readJsonFile(SUBGOALS_FILE);
  return subGoals.filter(subGoal => subGoal.goalId === goalId);
}

async function updateSubGoal(id, updates) {
  const subGoals = await readJsonFile(SUBGOALS_FILE);
  const subGoalIndex = subGoals.findIndex(subGoal => subGoal.id === id);
  
  if (subGoalIndex === -1) {
    throw new Error('Sub-goal not found');
  }
  
  subGoals[subGoalIndex] = { ...subGoals[subGoalIndex], ...updates };
  await writeJsonFile(SUBGOALS_FILE, subGoals);
  return subGoals[subGoalIndex];
}

// Journal entry operations
async function createJournalEntry(entryData) {
  const entries = await readJsonFile(JOURNAL_ENTRIES_FILE);
  entries.push(entryData);
  await writeJsonFile(JOURNAL_ENTRIES_FILE, entries);
  return entryData;
}

async function getJournalEntriesByUserId(userId, limit = 20, offset = 0) {
  const entries = await readJsonFile(JOURNAL_ENTRIES_FILE);
  const userEntries = entries
    .filter(entry => entry.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  return userEntries.slice(offset, offset + limit);
}

async function updateJournalEntry(id, updates) {
  const entries = await readJsonFile(JOURNAL_ENTRIES_FILE);
  const entryIndex = entries.findIndex(entry => entry.id === id);
  
  if (entryIndex === -1) {
    throw new Error('Journal entry not found');
  }
  
  entries[entryIndex] = { ...entries[entryIndex], ...updates };
  await writeJsonFile(JOURNAL_ENTRIES_FILE, entries);
  return entries[entryIndex];
}

module.exports = {
  initDatabase,
  createUser,
  getUserByEmail,
  getUserById,
  updateUser,
  createGoal,
  getGoalsByUserId,
  getGoalById,
  updateGoal,
  createSubGoal,
  getSubGoalsByGoalId,
  updateSubGoal,
  createJournalEntry,
  getJournalEntriesByUserId,
  updateJournalEntry
};
