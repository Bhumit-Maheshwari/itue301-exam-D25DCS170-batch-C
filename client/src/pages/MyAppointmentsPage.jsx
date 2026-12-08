import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import {
  API_BASE,
  getDemoAppointments,
  isDemoToken,
  saveDemoAppointments,
} from '../utils/api';

export default function MyAppointmentsPage() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function fetchAppointments() {
      setLoading(true);
      setError('');

      if (isDemoToken(token)) {
        if (!cancelled) {
          setAppointments(getDemoAppointments());
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/api/v1/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `Failed to load appointments (HTTP ${res.status})`);
        }
        const list = Array.isArray(data) ? data : data.appointments || [];
        if (!cancelled) {
          setAppointments(list);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load appointments.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchAppointments();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleCancel = async (appointmentNo) => {
    setError('');

    if (isDemoToken(token)) {
      const updated = appointments.map((appt) =>
        appt.appointmentNo === appointmentNo ? { ...appt, status: 'cancelled' } : appt
      );
      setAppointments(updated);
      saveDemoAppointments(updated);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/v1/appointments/${appointmentNo}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Cancel failed (HTTP ${res.status})`);
      }

      setAppointments((prev) =>
        prev.map((appt) =>
          appt.appointmentNo === appointmentNo ? { ...appt, status: 'cancelled' } : appt
        )
      );
    } catch (err) {
      setError(err.message || 'Could not cancel appointment.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header page-header-row">
        <div>
          <h1>My Appointments</h1>
          <p className="subtitle">Track upcoming clinic visits, video consultations, and status updates.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + New Booking
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-state" role="status">
          Loading your appointments...
        </div>
      ) : appointments.length === 0 ? (
        <div className="card empty-state">
          <p>You have no appointments yet.</p>
          <Link to="/book" className="btn btn-primary">
            Book your first appointment
          </Link>
        </div>
      ) : (
        <div className="appointments-grid">
          {appointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorName || appt.doctorId?.name || 'Assigned Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
