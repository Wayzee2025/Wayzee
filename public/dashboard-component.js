// Dashboard component as a JavaScript function for integration with Wayzee Navigator
function createDashboard() {
    return `
        <div class="dashboard-container">
            <!-- Your Goal section - moved to top -->
            <section class="goal-header">
                <h2>Your Goal</h2>
                <p>Select a goal to start tracking your progress!</p>
                <button class="goal-button" onclick="wayzeeNavigator.showGoalSelection()">Choose Goal</button>
            </section>

            <!-- Today's Action section -->
            <section class="todays-action">
                <h3>Today's Action</h3>

                <!-- Mood Check-in -->
                <label for="mood-select">Mood Check-In</label>
                <select id="mood-select" onchange="wayzeeNavigator.updateMood(this.value)">
                    <option value="happy">😊 Happy</option>
                    <option value="neutral">😐 Neutral</option>
                    <option value="stressed">😞 Stressed</option>
                </select>

                <!-- Mark Complete / Skip Today -->
                <div class="action-buttons">
                    <button class="complete-btn" onclick="wayzeeNavigator.markActionComplete()">Mark Complete</button>
                    <button class="skip-btn" onclick="wayzeeNavigator.skipTodaysAction()">Skip Today</button>
                </div>
            </section>

            <!-- Footer CTA -->
            <footer class="footer">
                <button class="continue-btn" onclick="wayzeeNavigator.showGoalDiscovery()">Continue Your Journey</button>
            </footer>
        </div>
    `;
}

// Add this to the global scope for Wayzee Navigator
window.createDashboard = createDashboard;