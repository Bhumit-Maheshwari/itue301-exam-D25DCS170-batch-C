import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../utils/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let cancelled = false;

    async function fetchAppointments() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_BASE}/api/v1/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error('Request failed');
        }

        const data = await res.json();
        const list = Array.isArray(data) ? data : data.appointments || data.data || [];
        if (!cancelled) {
          setAppointments(list);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load your appointments. Please try again.');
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
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setError('');

    const target = appointments.find((appt) => appt.appointmentNo === appointmentNo);
    const id = target?._id || appointmentNo;

    try {
      const res = await fetch(`${API_BASE}/api/v1/appointments/${id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Cancel failed (HTTP ${res.status})`);
      }

      const updated = data.appointment || data.data || data;

      setAppointments((prev) =>
        prev.map((appt) => {
          if (appt._id === updated._id || appt.appointmentNo === appointmentNo) {
            return {
              ...appt,
              ...updated,
              doctorName:
                updated.doctorName ||
                updated.doctorId?.name ||
                appt.doctorName ||
                appt.doctorId?.name,
            };
          }
          return appt;
        })
      );
    } catch (err) {
      setError(err.message || 'Could not cancel appointment.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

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

      <div className="card filters-bar">
        <label className="field filter-field">
          <span>Status</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <label className="field filter-field">
          <span>Visit Type</span>
          <select
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
            aria-label="Filter by visit type"
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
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
      ) : filteredAppointments.length === 0 ? (
        <div className="card empty-state">
          <p>No appointments match the selected filters.</p>
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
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
