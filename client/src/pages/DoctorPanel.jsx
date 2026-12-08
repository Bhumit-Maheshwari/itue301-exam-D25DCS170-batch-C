import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { user } = useAuth();

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="subtitle">
          Welcome, {user?.name || 'Doctor'}. Manage patient check-ins and consultation progress.
        </p>
      </div>

      <div className="card">
        <h2>Patient Status Updates</h2>
        <p className="subtitle">
          Placeholder for doctor consultation queue and status transitions (booked → checked-in →
          in-consultation → completed).
        </p>
      </div>
    </section>
  );
}
