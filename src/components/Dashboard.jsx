export default function Dashboard() {
  return (
    <div className="dashboard-container">

      {/* Your Goal section - moved to top */}
      <section className="goal-header">
        <h2>Your Goal</h2>
        <p>Select a goal to start tracking your progress!</p>
        <button className="goal-button">Choose Goal</button>
      </section>

      {/* Today's Action section */}
      <section className="todays-action">
        <h3>Today's Action</h3>

        {/* Mood Check-in */}
        <label htmlFor="mood-select">Mood Check-In</label>
        <select id="mood-select">
          <option>😊 Happy</option>
          <option>😐 Neutral</option>
          <option>😞 Stressed</option>
        </select>

        {/* Mark Complete / Skip Today */}
        <div className="action-buttons">
          <button className="complete-btn">Mark Complete</button>
          <button className="skip-btn">Skip Today</button>
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="footer">
        <button className="continue-btn">Continue Your Journey</button>
      </footer>
    </div>
  );
}