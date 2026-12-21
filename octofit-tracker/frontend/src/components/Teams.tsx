import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface Team {
  name: string;
  members: string[];
}

interface TeamsResponse {
  teams: Team[];
}

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<TeamsResponse>('/api/teams')
      .then(data => {
        setTeams(data.teams);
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
        <h2 className="h4">Teams</h2>
        {loading && <p role="status">Loading teams...</p>}
        {error && <div role="alert" className="alert alert-danger">Unable to load teams: {error}</div>}
        {!loading && !error && teams.length === 0 && <p>No teams yet.</p>}
        {!loading && !error && teams.length > 0 && (
          <div className="list-group">
            {teams.map((team, idx) => (
              <div key={idx} className="list-group-item">
                <strong>{team.name}</strong>
                {team.members && team.members.length > 0 && (
                  <div className="small text-muted mt-1">
                    Members: {team.members.join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
