import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface WorkoutSuggestion {
  title: string;
  reason: string;
}

interface WorkoutsResponse {
  suggestions: WorkoutSuggestion[];
}

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<WorkoutSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const userEmail = 'mona@example.com';
    getJson<WorkoutsResponse>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`)
      .then(data => {
        setSuggestions(data.suggestions);
        setError(null);
      })
      .catch(err => {
        setError((err as Error).message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {error && <div role="alert" className="alert alert-danger">Unable to load suggestions: {error}</div>}
        {!loading && !error && suggestions.length === 0 && <p>No workout suggestions available.</p>}
        {!loading && !error && suggestions.length > 0 && (
          <div className="list-group">
            {suggestions.map((suggestion, idx) => (
              <div key={idx} className="list-group-item">
                <strong>{suggestion.title}</strong>
                <div className="small text-muted mt-1">
                  {suggestion.reason}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
